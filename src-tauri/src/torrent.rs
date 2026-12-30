use std::{
    collections::{HashMap, VecDeque},
    fs,
    io::Read,
    net::{Ipv6Addr, SocketAddr},
    num::NonZeroU32,
    path::{Component, Path, PathBuf},
    process::Command,
    sync::{
        Arc, Mutex as StdMutex, RwLock,
        atomic::{AtomicBool, AtomicU64, Ordering},
    },
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use librqbit::{
    AddTorrent, AddTorrentOptions, AddTorrentResponse, ConnectionOptions, DhtSessionConfig,
    ListenerMode, ListenerOptions, Session, SessionOptions, SessionPersistenceConfig,
    TorrentStatsState, api::TorrentIdOrHash, limits::LimitsConfig,
};
use serde::{Deserialize, Serialize};
use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;
use tokio::sync::{Mutex, OnceCell};

const INSPECT_TIMEOUT_SECS: u64 = 30;
const MAX_TORRENT_FILE_BYTES: u64 = 50 * 1024 * 1024;
const MAX_PICKED_TORRENT_FILES: usize = 32;
const CONFIG_FILE_NAME: &str = "torrent_config.json";
const META_FILE_NAME: &str = "torrent_meta.json";
const LIBRARY_CACHE_FILE_NAME: &str = "library_cache.json";
const MAX_LIBRARY_TMDB_CONCURRENCY: usize = 5;
const LIBRARY_NEGATIVE_CACHE_TTL_MS: i64 = 24 * 60 * 60 * 1000;
static TMP_FILE_COUNTER: AtomicU64 = AtomicU64::new(0);

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default)]
pub struct TorrentSettings {
    // A. Storage & Workflow
    pub download_dir: String,
    pub auto_skip_junk_files: bool,
    pub confirm_single_file_download: bool,
    pub open_downloads_on_add: bool,

    // B. Active Queue & Seeding
    pub max_active_downloads: usize,
    pub auto_pause_on_complete: bool,
    pub clean_unselected_on_complete: bool,

    // C. Speed Limits (KB/s; None or 0 = Unlimited)
    pub download_limit_kbps: Option<u64>,
    pub upload_limit_kbps: Option<u64>,

    // D. Network, Discovery & Trackers
    pub enable_dht: bool,
    pub enable_trackers: bool,
    pub enable_lsd: bool,
    pub enable_listener: bool,
    pub listen_port: u16,
    pub enable_upnp: bool,
    pub enable_tcp: bool,
    pub proxy_url: Option<String>,
    pub extra_trackers: Vec<String>,

    // E. App Window Behavior
    pub close_to_tray: bool,
    pub notifications_enabled: bool,
}

impl Default for TorrentSettings {
    fn default() -> Self {
        Self {
            download_dir: String::new(),
            auto_skip_junk_files: true,
            confirm_single_file_download: true,
            open_downloads_on_add: true,
            max_active_downloads: 2,
            auto_pause_on_complete: true,
            clean_unselected_on_complete: true,
            download_limit_kbps: None,
            upload_limit_kbps: None,
            enable_dht: true,
            enable_trackers: true,
            enable_lsd: true,
            enable_listener: false,
            listen_port: 4240,
            enable_upnp: true,
            enable_tcp: true,
            proxy_url: None,
            extra_trackers: Vec::new(),
            close_to_tray: true,
            notifications_enabled: true,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct StartupSessionConfig {
    enable_dht: bool,
    enable_trackers: bool,
    enable_lsd: bool,
    enable_listener: bool,
    listen_port: u16,
    enable_upnp: bool,
    enable_tcp: bool,
    proxy_url: Option<String>,
}

impl From<&TorrentSettings> for StartupSessionConfig {
    fn from(s: &TorrentSettings) -> Self {
        Self {
            enable_dht: s.enable_dht,
            enable_trackers: s.enable_trackers,
            enable_lsd: s.enable_lsd,
            enable_listener: s.enable_listener,
            listen_port: s.listen_port,
            enable_upnp: s.enable_upnp,
            enable_tcp: s.enable_tcp,
            proxy_url: s.proxy_url.clone(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TorrentSettingsResponse {
    #[serde(flatten)]
    pub settings: TorrentSettings,
    pub requires_restart: bool,
}

fn default_missing_sort_order() -> i64 {
    i64::MIN
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct TorrentMetaEntry {
    pub poster_url: Option<String>,
    pub display_title: Option<String>,
    pub media_type: Option<String>,
    pub added_at: i64,
    #[serde(default = "default_missing_sort_order")]
    pub sort_order: i64,
    pub user_paused: bool,
    pub queued: bool,
    pub auto_paused_on_complete: bool,
    pub selected_files: Vec<usize>,
    pub output_folder: Option<String>,
    pub unselected_cleaned: bool,
    pub notified_complete: bool,
}

impl Default for TorrentMetaEntry {
    fn default() -> Self {
        Self {
            poster_url: None,
            display_title: None,
            media_type: None,
            added_at: 0,
            sort_order: 0,
            user_paused: false,
            queued: false,
            auto_paused_on_complete: false,
            selected_files: Vec::new(),
            output_folder: None,
            unselected_cleaned: false,
            notified_complete: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TorrentFileInfo {
    pub idx: usize,
    pub path: String,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ManagedTorrentFileInfo {
    pub idx: usize,
    pub path: String,
    pub size: u64,
    pub selected: bool,
    pub progress_bytes: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TorrentFilesResult {
    pub info_hash: String,
    pub name: String,
    pub total_bytes: u64,
    pub state: String,
    pub is_initializing: bool,
    pub files: Vec<ManagedTorrentFileInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TorrentInspectResult {
    pub info_hash: String,
    pub name: String,
    pub total_bytes: u64,
    pub files: Vec<TorrentFileInfo>,
    pub magnet: String,
    pub already_added: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AddDownloadResult {
    pub id: usize,
    pub info_hash: String,
    pub name: String,
    pub already_added: bool,
    pub queued: bool,
    pub output_folder: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TorrentSnapshot {
    pub id: usize,
    pub info_hash: String,
    pub name: String,
    pub display_title: Option<String>,
    pub poster_url: Option<String>,
    pub media_type: Option<String>,
    pub added_at: i64,
    pub sort_order: i64,
    pub user_paused: bool,
    pub queued: bool,
    pub state: String,
    pub error: Option<String>,
    pub progress_bytes: u64,
    pub total_bytes: u64,
    pub download_speed_bytes: u64,
    pub upload_speed_bytes: u64,
    pub eta: Option<String>,
    pub peers_live: u32,
    pub peers_seen: u32,
    pub output_folder: String,
    pub selected_file_count: usize,
    pub total_file_count: usize,
    pub finished: bool,
    pub is_live: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct LibraryMetaCacheEntry {
    #[serde(default)]
    title: String,
    #[serde(default)]
    poster_url: Option<String>,
    #[serde(default)]
    tmdb_id: Option<u64>,
    #[serde(default)]
    tmdb_media_type: Option<String>,
    #[serde(default)]
    imdb_id: Option<String>,
    #[serde(default)]
    not_found: bool,
    #[serde(default)]
    cached_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryVideoFile {
    pub path: String,
    pub file_name: String,
    pub size: u64,
    pub season: Option<u32>,
    pub episode: Option<u32>,
    pub output_folder: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryItem {
    pub id: String,
    pub title: String,
    pub media_type: String,
    pub poster_url: Option<String>,
    pub output_folder: String,
    pub added_at: i64,
    pub total_size: u64,
    #[serde(default)]
    pub tmdb_id: Option<u64>,
    #[serde(default)]
    pub imdb_id: Option<String>,
    pub files: Vec<LibraryVideoFile>,
}

pub struct TorrentEngine {
    app_data_dir: PathBuf,
    default_download_dir: PathBuf,
    app_handle: Option<AppHandle>,
    settings: RwLock<TorrentSettings>,
    applied_startup: RwLock<Option<StartupSessionConfig>>,
    meta: RwLock<HashMap<String, TorrentMetaEntry>>,
    picked_torrent_files: RwLock<VecDeque<PathBuf>>,
    settings_persist_lock: StdMutex<()>,
    reconcile_lock: Mutex<()>,
    initial_reconcile_done: AtomicBool,
    session: OnceCell<Arc<Session>>,
}

impl TorrentEngine {
    pub fn new(
        app_data_dir: PathBuf,
        default_download_dir: PathBuf,
        app_handle: Option<AppHandle>,
    ) -> Self {
        let _ = fs::create_dir_all(&app_data_dir);
        let default_dir_str = clean_windows_verbatim_prefix(&default_download_dir);

        let mut loaded = load_persisted_settings(&app_data_dir).unwrap_or_default();
        if loaded.download_dir.trim().is_empty() {
            loaded.download_dir = default_dir_str;
        }
        loaded.download_limit_kbps = normalize_limit_kbps(loaded.download_limit_kbps);
        loaded.upload_limit_kbps = normalize_limit_kbps(loaded.upload_limit_kbps);
        loaded.proxy_url = normalize_optional_str(loaded.proxy_url);

        let mut loaded_meta = load_persisted_meta(&app_data_dir).unwrap_or_default();
        if initialize_missing_sort_orders(&mut loaded_meta) {
            let _ = save_persisted_meta(&app_data_dir, &loaded_meta);
        }

        Self {
            app_data_dir,
            default_download_dir,
            app_handle,
            settings: RwLock::new(loaded),
            applied_startup: RwLock::new(None),
            meta: RwLock::new(loaded_meta),
            picked_torrent_files: RwLock::new(VecDeque::new()),
            settings_persist_lock: StdMutex::new(()),
            reconcile_lock: Mutex::new(()),
            initial_reconcile_done: AtomicBool::new(false),
            session: OnceCell::new(),
        }
    }

    pub fn get_settings(&self) -> TorrentSettingsResponse {
        let settings = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone();
        let requires_restart = self.compute_requires_restart(&settings);
        TorrentSettingsResponse {
            settings,
            requires_restart,
        }
    }

    fn compute_requires_restart(&self, current: &TorrentSettings) -> bool {
        let applied = self
            .applied_startup
            .read()
            .unwrap_or_else(|e| e.into_inner());
        match applied.as_ref() {
            Some(startup) => *startup != StartupSessionConfig::from(current),
            None => false,
        }
    }

    pub fn current_download_dir(&self) -> PathBuf {
        let s = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner());
        let trimmed = s.download_dir.trim();
        if trimmed.is_empty() {
            self.default_download_dir.clone()
        } else {
            PathBuf::from(trimmed)
        }
    }

    pub fn allowed_media_roots(&self) -> Vec<PathBuf> {
        let mut candidates = vec![self.current_download_dir(), self.default_download_dir.clone()];
        {
            let meta = self.meta.read().unwrap_or_else(|e| e.into_inner());
            for entry in meta.values() {
                if let Some(folder) = entry.output_folder.as_deref() {
                    let trimmed = folder.trim();
                    if !trimmed.is_empty() {
                        candidates.push(PathBuf::from(trimmed));
                    }
                }
            }
        }
        let mut roots = Vec::new();
        for p in candidates {
            if let Ok(canon) = fs::canonicalize(&p) {
                if !roots.contains(&canon) {
                    roots.push(canon);
                }
            }
        }
        roots
    }

    pub fn set_download_dir(&self, raw_path: &str) -> Result<String, String> {
        let validated = validate_and_prepare_dir(raw_path)?;
        let _persist_guard = self
            .settings_persist_lock
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let updated = {
            let guard = self.settings.read().unwrap_or_else(|e| e.into_inner());
            let mut next = guard.clone();
            next.download_dir = validated.clone();
            next
        };
        save_persisted_settings(&self.app_data_dir, &updated)?;
        {
            let mut guard = self.settings.write().unwrap_or_else(|e| e.into_inner());
            *guard = updated;
        }
        Ok(validated)
    }

    pub fn close_to_tray(&self) -> bool {
        self.settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .close_to_tray
    }

    pub fn set_close_to_tray(&self, enabled: bool) -> Result<bool, String> {
        let _persist_guard = self
            .settings_persist_lock
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let updated = {
            let guard = self.settings.read().unwrap_or_else(|e| e.into_inner());
            let mut next = guard.clone();
            next.close_to_tray = enabled;
            next
        };
        save_persisted_settings(&self.app_data_dir, &updated)?;
        {
            let mut guard = self.settings.write().unwrap_or_else(|e| e.into_inner());
            *guard = updated;
        }
        Ok(enabled)
    }

    pub fn notifications_enabled(&self) -> bool {
        self.settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .notifications_enabled
    }

    pub fn set_notifications_enabled(&self, enabled: bool) -> Result<bool, String> {
        let _persist_guard = self
            .settings_persist_lock
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let updated = {
            let guard = self.settings.read().unwrap_or_else(|e| e.into_inner());
            let mut next = guard.clone();
            next.notifications_enabled = enabled;
            next
        };
        save_persisted_settings(&self.app_data_dir, &updated)?;
        {
            let mut guard = self.settings.write().unwrap_or_else(|e| e.into_inner());
            *guard = updated;
        }
        Ok(enabled)
    }

    pub fn open_download_dir(&self) -> Result<(), String> {
        let dir = self.current_download_dir();
        if !dir.exists() {
            fs::create_dir_all(&dir)
                .map_err(|e| format!("Failed to create download folder '{}': {e}", dir.display()))?;
        }
        if !dir.is_dir() {
            return Err("Download path is not a directory.".to_string());
        }
        let canonical = fs::canonicalize(&dir)
            .map_err(|e| format!("Failed to resolve download folder '{}': {e}", dir.display()))?;
        open_path_in_file_manager(&canonical)
    }

    async fn apply_settings(
        &self,
        mut incoming: TorrentSettings,
        target_dir: String,
    ) -> Result<TorrentSettingsResponse, String> {
        incoming.download_dir = target_dir;

        // Normalize speed limits
        incoming.download_limit_kbps = normalize_limit_kbps(incoming.download_limit_kbps);
        incoming.upload_limit_kbps = normalize_limit_kbps(incoming.upload_limit_kbps);

        // Validate proxy URL (librqbit 9.1.0 SocksProxyConfig only supports socks5:// and socks5h://)
        incoming.proxy_url = normalize_optional_str(incoming.proxy_url);
        if let Some(ref proxy) = incoming.proxy_url {
            validate_proxy_url(proxy)?;
        }

        // librqbit 9.1.0 StreamConnector::new bails if TCP is disabled with no SOCKS proxy and no uTP
        if !incoming.enable_tcp && incoming.proxy_url.is_none() {
            return Err(
                "TCP cannot be disabled unless a SOCKS5 proxy (socks5:// or socks5h://) is configured."
                    .to_string(),
            );
        }

        // Validate & deduplicate extra trackers
        incoming.extra_trackers = validate_extra_trackers(&incoming.extra_trackers)?;

        // Persist settings under a dedicated lock (released before any .await)
        {
            let _persist_guard = self
                .settings_persist_lock
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            save_persisted_settings(&self.app_data_dir, &incoming)?;
            let mut guard = self.settings.write().unwrap_or_else(|e| e.into_inner());
            *guard = incoming.clone();
        }

        // Apply live settings to the running session if initialized
        if let Some(session) = self.session.get() {
            session
                .ratelimits
                .set_download_bps(kbps_to_bps(incoming.download_limit_kbps));
            session
                .ratelimits
                .set_upload_bps(kbps_to_bps(incoming.upload_limit_kbps));
        }

        // Reconcile queue immediately for max_active_downloads / auto_pause_on_complete changes
        self.reconcile_queue().await;

        let requires_restart = self.compute_requires_restart(&incoming);
        Ok(TorrentSettingsResponse {
            settings: incoming,
            requires_restart,
        })
    }

    pub async fn update_settings(
        &self,
        incoming: TorrentSettings,
    ) -> Result<TorrentSettingsResponse, String> {
        let current_dir = clean_windows_verbatim_prefix(&self.current_download_dir());
        self.apply_settings(incoming, current_dir).await
    }

    pub async fn reset_settings(&self) -> Result<TorrentSettingsResponse, String> {
        let mut defaults = TorrentSettings::default();
        let default_dir =
            validate_and_prepare_dir(&clean_windows_verbatim_prefix(&self.default_download_dir))?;
        defaults.close_to_tray = self.close_to_tray();
        defaults.notifications_enabled = self.notifications_enabled();
        self.apply_settings(defaults, default_dir).await
    }

    pub async fn get_session(&self) -> Result<Arc<Session>, String> {
        let session = self
            .session
            .get_or_try_init(|| async {
                let cfg = self
                    .settings
                    .read()
                    .unwrap_or_else(|e| e.into_inner())
                    .clone();
                let default_out = self.current_download_dir();
                let _ = fs::create_dir_all(&default_out);

                let persistence_dir = self.app_data_dir.join("librqbit_session");
                let _ = fs::create_dir_all(&persistence_dir);

                let listen = if cfg.enable_listener {
                    Some(ListenerOptions {
                        mode: ListenerMode::TcpOnly,
                        listen_addr: SocketAddr::from((Ipv6Addr::UNSPECIFIED, cfg.listen_port)),
                        enable_upnp_port_forwarding: cfg.enable_upnp,
                        ..ListenerOptions::default()
                    })
                } else {
                    None
                };

                let connect = Some(ConnectionOptions {
                    proxy_url: cfg.proxy_url.clone(),
                    enable_tcp: cfg.enable_tcp,
                    peer_opts: None,
                });

                let ratelimits = LimitsConfig {
                    download_bps: kbps_to_bps(cfg.download_limit_kbps),
                    upload_bps: kbps_to_bps(cfg.upload_limit_kbps),
                };

                let opts = SessionOptions {
                    dht: if cfg.enable_dht {
                        Some(DhtSessionConfig::default())
                    } else {
                        None
                    },
                    disable_trackers: !cfg.enable_trackers,
                    disable_local_service_discovery: !cfg.enable_lsd,
                    persistence: Some(SessionPersistenceConfig::Json {
                        folder: Some(persistence_dir),
                    }),
                    fastresume: true,
                    listen,
                    connect,
                    ratelimits,
                    ..Default::default()
                };

                let created = Session::new_with_opts(default_out, opts)
                    .await
                    .map_err(|e| {
                        let mut msg = format!("Failed to initialize torrent session: {e:#}");
                        if let Some(ref proxy) = cfg.proxy_url {
                            msg = msg.replace(proxy, &redact_proxy_url(proxy));
                        }
                        msg
                    })?;

                {
                    let mut applied = self
                        .applied_startup
                        .write()
                        .unwrap_or_else(|e| e.into_inner());
                    *applied = Some(StartupSessionConfig::from(&cfg));
                }

                Ok::<Arc<Session>, String>(created)
            })
            .await?;

        Ok(Arc::clone(session))
    }

    pub async fn inspect_magnet(
        &self,
        magnet_or_hash: &str,
        display_name: Option<&str>,
        sources: &[String],
    ) -> Result<TorrentInspectResult, String> {
        let extra_trackers = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .extra_trackers
            .clone();

        let mut all_sources = sources.to_vec();
        all_sources.extend(extra_trackers);

        let magnet = build_magnet_url(magnet_or_hash, display_name, &all_sources)?;
        let session = self.get_session().await?;

        let opts = AddTorrentOptions {
            list_only: true,
            ..Default::default()
        };

        let add_fut = session.add_torrent(AddTorrent::from_url(&magnet), Some(opts));
        let response = tokio::time::timeout(Duration::from_secs(INSPECT_TIMEOUT_SECS), add_fut)
            .await
            .map_err(|_| {
                format!(
                    "Timed out after {INSPECT_TIMEOUT_SECS}s while fetching torrent metadata. The torrent may have no active peers."
                )
            })?
            .map_err(|e| format!("Failed to inspect torrent metadata: {e:#}"))?;

        match response {
            AddTorrentResponse::ListOnly(resp) => {
                let info_hash_str = resp.info_hash.as_string();
                let already_added = session.get(TorrentIdOrHash::Hash(resp.info_hash)).is_some();
                let name = resp
                    .info
                    .name()
                    .map(|n| n.into_owned())
                    .filter(|n| !n.trim().is_empty())
                    .or_else(|| display_name.map(|s| s.to_string()))
                    .unwrap_or_else(|| info_hash_str.clone());

                let mut files = Vec::new();
                let mut total_bytes: u64 = 0;
                for (idx, details) in resp.info.iter_file_details().enumerate() {
                    total_bytes = total_bytes.saturating_add(details.len);
                    files.push(TorrentFileInfo {
                        idx,
                        path: details.filename.to_string(),
                        size: details.len,
                    });
                }

                Ok(TorrentInspectResult {
                    info_hash: info_hash_str,
                    name,
                    total_bytes,
                    files,
                    magnet,
                    already_added,
                })
            }
            AddTorrentResponse::AlreadyManaged(_, handle) => {
                let info_hash_str = handle.info_hash().as_string();
                let name = handle
                    .name()
                    .filter(|n| !n.trim().is_empty())
                    .or_else(|| display_name.map(|s| s.to_string()))
                    .unwrap_or_else(|| info_hash_str.clone());

                let mut files = Vec::new();
                let mut total_bytes: u64 = 0;
                if let Some(meta) = handle.metadata.load().as_ref() {
                    for (idx, details) in meta.info.iter_file_details().enumerate() {
                        total_bytes = total_bytes.saturating_add(details.len);
                        files.push(TorrentFileInfo {
                            idx,
                            path: details.filename.to_string(),
                            size: details.len,
                        });
                    }
                }

                Ok(TorrentInspectResult {
                    info_hash: info_hash_str,
                    name,
                    total_bytes,
                    files,
                    magnet,
                    already_added: true,
                })
            }
            AddTorrentResponse::Added(_, handle) => {
                let info_hash_str = handle.info_hash().as_string();
                let name = handle.name().unwrap_or_else(|| info_hash_str.clone());
                Ok(TorrentInspectResult {
                    info_hash: info_hash_str,
                    name,
                    total_bytes: 0,
                    files: Vec::new(),
                    magnet,
                    already_added: true,
                })
            }
        }
    }

    pub fn get_managed_total_size(&self, info_hash: &str) -> Option<(u64, usize)> {
        let session = self.session.get()?;
        let tid = TorrentIdOrHash::parse(info_hash.trim()).ok()?;
        let handle = session.get(tid)?;
        let meta = handle.metadata.load();
        let meta = meta.as_ref()?;
        let mut total_bytes: u64 = 0;
        let mut file_count: usize = 0;
        for details in meta.info.iter_file_details() {
            total_bytes = total_bytes.saturating_add(details.len);
            file_count += 1;
        }
        if total_bytes > 0 {
            Some((total_bytes, file_count))
        } else {
            None
        }
    }

    pub async fn inspect_magnet_total_size(
        &self,
        info_hash: &str,
        sources: &[String],
        timeout: Duration,
    ) -> Option<(u64, usize)> {
        if let Some(cached) = self.get_managed_total_size(info_hash) {
            return Some(cached);
        }

        let extra_trackers = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .extra_trackers
            .clone();

        let mut all_sources = sources.to_vec();
        all_sources.extend(extra_trackers);

        let magnet = build_magnet_url(info_hash, None, &all_sources).ok()?;
        let session = self.get_session().await.ok()?;

        let opts = AddTorrentOptions {
            list_only: true,
            ..Default::default()
        };

        let add_fut = session.add_torrent(AddTorrent::from_url(&magnet), Some(opts));
        let response = tokio::time::timeout(timeout, add_fut).await.ok()?.ok()?;

        match response {
            AddTorrentResponse::ListOnly(resp) => {
                let mut total_bytes: u64 = 0;
                let mut file_count: usize = 0;
                for details in resp.info.iter_file_details() {
                    total_bytes = total_bytes.saturating_add(details.len);
                    file_count += 1;
                }
                if total_bytes > 0 {
                    Some((total_bytes, file_count))
                } else {
                    None
                }
            }
            AddTorrentResponse::AlreadyManaged(_, handle) => {
                let meta = handle.metadata.load();
                let meta = meta.as_ref()?;
                let mut total_bytes: u64 = 0;
                let mut file_count: usize = 0;
                for details in meta.info.iter_file_details() {
                    total_bytes = total_bytes.saturating_add(details.len);
                    file_count += 1;
                }
                if total_bytes > 0 {
                    Some((total_bytes, file_count))
                } else {
                    None
                }
            }
            AddTorrentResponse::Added(_, _) => None,
        }
    }

    fn validate_torrent_file_metadata(path: &Path) -> Result<PathBuf, String> {
        let canonical = fs::canonicalize(path)
            .map_err(|e| format!("Could not resolve torrent file '{}': {e}", path.display()))?;
        if !canonical.is_file() {
            return Err("The selected path is not a file.".to_string());
        }
        let is_torrent = canonical
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("torrent"))
            .unwrap_or(false);
        if !is_torrent {
            return Err("Only .torrent files are supported.".to_string());
        }
        let meta = fs::metadata(&canonical)
            .map_err(|e| format!("Could not read torrent file '{}': {e}", path.display()))?;
        if meta.len() == 0 {
            return Err("The selected .torrent file is empty.".to_string());
        }
        if meta.len() > MAX_TORRENT_FILE_BYTES {
            return Err("The selected file is too large to be a valid .torrent file.".to_string());
        }
        Ok(canonical)
    }

    pub fn register_picked_torrent_file(&self, path: &Path) -> Result<String, String> {
        let canonical = Self::validate_torrent_file_metadata(path)?;
        {
            let mut guard = self
                .picked_torrent_files
                .write()
                .unwrap_or_else(|e| e.into_inner());
            if let Some(pos) = guard.iter().position(|p| p == &canonical) {
                guard.remove(pos);
            }
            guard.push_back(canonical.clone());
            while guard.len() > MAX_PICKED_TORRENT_FILES {
                guard.pop_front();
            }
        }
        Ok(clean_windows_verbatim_prefix(&canonical))
    }

    fn read_authorized_torrent_file(&self, raw_path: &str) -> Result<(PathBuf, Vec<u8>), String> {
        let trimmed = raw_path.trim();
        if trimmed.is_empty() {
            return Err("Torrent file path is empty.".to_string());
        }
        let canonical = fs::canonicalize(Path::new(trimmed))
            .map_err(|e| format!("Could not read torrent file '{trimmed}': {e}"))?;
        let authorized = {
            let guard = self
                .picked_torrent_files
                .read()
                .unwrap_or_else(|e| e.into_inner());
            guard.iter().any(|p| p == &canonical)
        };
        if !authorized {
            return Err("Access denied: torrent file must be selected via the file picker.".to_string());
        }
        let canonical = Self::validate_torrent_file_metadata(&canonical)?;
        let file = fs::File::open(&canonical)
            .map_err(|e| format!("Failed to read torrent file '{}': {e}", canonical.display()))?;
        let mut bytes = Vec::new();
        file.take(MAX_TORRENT_FILE_BYTES + 1)
            .read_to_end(&mut bytes)
            .map_err(|e| format!("Failed to read torrent file '{}': {e}", canonical.display()))?;
        if bytes.is_empty() {
            return Err("The selected .torrent file is empty.".to_string());
        }
        if (bytes.len() as u64) > MAX_TORRENT_FILE_BYTES {
            return Err("The selected file is too large to be a valid .torrent file.".to_string());
        }
        Ok((canonical, bytes))
    }

    pub async fn inspect_torrent_file(
        &self,
        file_path: &str,
    ) -> Result<TorrentInspectResult, String> {
        let (path, bytes) = self.read_authorized_torrent_file(file_path)?;
        let fallback_name = path
            .file_stem()
            .and_then(|s| s.to_str())
            .map(|s| s.to_string());

        let session = self.get_session().await?;
        let opts = AddTorrentOptions {
            list_only: true,
            ..Default::default()
        };

        let response = session
            .add_torrent(AddTorrent::from_bytes(bytes), Some(opts))
            .await
            .map_err(|e| format!("Invalid or unreadable .torrent file: {e:#}"))?;

        match response {
            AddTorrentResponse::ListOnly(resp) => {
                let info_hash_str = resp.info_hash.as_string();
                let already_added = session.get(TorrentIdOrHash::Hash(resp.info_hash)).is_some();
                let name = resp
                    .info
                    .name()
                    .map(|n| n.into_owned())
                    .filter(|n| !n.trim().is_empty())
                    .or(fallback_name)
                    .unwrap_or_else(|| info_hash_str.clone());

                let mut files = Vec::new();
                let mut total_bytes: u64 = 0;
                for (idx, details) in resp.info.iter_file_details().enumerate() {
                    total_bytes = total_bytes.saturating_add(details.len);
                    files.push(TorrentFileInfo {
                        idx,
                        path: details.filename.to_string(),
                        size: details.len,
                    });
                }

                Ok(TorrentInspectResult {
                    magnet: format!("magnet:?xt=urn:btih:{info_hash_str}"),
                    info_hash: info_hash_str,
                    name,
                    total_bytes,
                    files,
                    already_added,
                })
            }
            AddTorrentResponse::AlreadyManaged(_, handle) => {
                let info_hash_str = handle.info_hash().as_string();
                let name = handle
                    .name()
                    .filter(|n| !n.trim().is_empty())
                    .or(fallback_name)
                    .unwrap_or_else(|| info_hash_str.clone());

                let mut files = Vec::new();
                let mut total_bytes: u64 = 0;
                if let Some(meta) = handle.metadata.load().as_ref() {
                    for (idx, details) in meta.info.iter_file_details().enumerate() {
                        total_bytes = total_bytes.saturating_add(details.len);
                        files.push(TorrentFileInfo {
                            idx,
                            path: details.filename.to_string(),
                            size: details.len,
                        });
                    }
                }

                Ok(TorrentInspectResult {
                    magnet: format!("magnet:?xt=urn:btih:{info_hash_str}"),
                    info_hash: info_hash_str,
                    name,
                    total_bytes,
                    files,
                    already_added: true,
                })
            }
            AddTorrentResponse::Added(_, handle) => {
                let info_hash_str = handle.info_hash().as_string();
                let name = handle.name().unwrap_or_else(|| info_hash_str.clone());
                Ok(TorrentInspectResult {
                    magnet: format!("magnet:?xt=urn:btih:{info_hash_str}"),
                    info_hash: info_hash_str,
                    name,
                    total_bytes: 0,
                    files: Vec::new(),
                    already_added: true,
                })
            }
        }
    }

    pub async fn add_download(
        &self,
        magnet: &str,
        only_files: Option<Vec<usize>>,
        poster_url: Option<String>,
        display_title: Option<String>,
        media_type: Option<String>,
        torrent_name: Option<String>,
        is_multi_file: Option<bool>,
    ) -> Result<AddDownloadResult, String> {
        let validated_magnet = validate_magnet_input(magnet)?;
        let incoming_hash = extract_info_hash_from_magnet(&validated_magnet);
        self.add_download_source(
            AddTorrent::from_url(&validated_magnet),
            incoming_hash,
            only_files,
            poster_url,
            display_title,
            media_type,
            torrent_name,
            is_multi_file,
        )
        .await
    }

    pub async fn add_download_from_file(
        &self,
        file_path: &str,
        only_files: Option<Vec<usize>>,
        poster_url: Option<String>,
        display_title: Option<String>,
        media_type: Option<String>,
        torrent_name: Option<String>,
        is_multi_file: Option<bool>,
        info_hash: Option<String>,
    ) -> Result<AddDownloadResult, String> {
        let (_path, bytes) = self.read_authorized_torrent_file(file_path)?;
        self.add_download_source(
            AddTorrent::from_bytes(bytes),
            info_hash.map(|h| h.trim().to_lowercase()).filter(|h| !h.is_empty()),
            only_files,
            poster_url,
            display_title,
            media_type,
            torrent_name,
            is_multi_file,
        )
        .await
    }

    async fn add_download_source(
        &self,
        source: AddTorrent<'_>,
        incoming_hash: Option<String>,
        only_files: Option<Vec<usize>>,
        poster_url: Option<String>,
        display_title: Option<String>,
        media_type: Option<String>,
        torrent_name: Option<String>,
        is_multi_file: Option<bool>,
    ) -> Result<AddDownloadResult, String> {
        if let Some(ref files) = only_files {
            if files.is_empty() {
                return Err("Please select at least one file to download.".to_string());
            }
        }

        let base_dir = self.current_download_dir();

        // Isolate multi-file torrents, unknown-layout torrents, or single-file torrents
        // whose filename already exists in base_dir into a dedicated per-torrent subfolder
        // so we never overwrite/corrupt an existing same-named file.
        // (Passing output_folder to librqbit bypasses its internal get_default_subfolder_for_torrent)
        let single_file_conflict = if is_multi_file == Some(false) {
            match torrent_name.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
                Some(raw_name) => {
                    let base_norm = clean_windows_verbatim_prefix(&base_dir).to_lowercase();
                    let belongs_to_same = incoming_hash
                        .as_deref()
                        .and_then(|ih| {
                            let guard = self.meta.read().unwrap_or_else(|e| e.into_inner());
                            guard.get(ih).and_then(|e| e.output_folder.as_deref()).map(|f| f.to_lowercase() == base_norm)
                        })
                        .unwrap_or(false);
                    if belongs_to_same {
                        false
                    } else {
                        match safe_join_torrent_path(&base_dir, Path::new(raw_name)) {
                            Some(existing_path) => fs::symlink_metadata(&existing_path).is_ok(),
                            None => true,
                        }
                    }
                }
                None => true,
            }
        } else {
            false
        };

        let use_subfolder = is_multi_file != Some(false) || single_file_conflict;

        let target_dir = if use_subfolder {
            let raw_label = if is_multi_file == Some(false) {
                torrent_name
                    .as_deref()
                    .and_then(|n| Path::new(n).file_stem().and_then(|s| s.to_str()))
                    .filter(|s| !s.trim().is_empty())
                    .or(torrent_name.as_deref())
                    .or(display_title.as_deref())
            } else {
                torrent_name.as_deref().or(display_title.as_deref())
            };
            let folder_label = raw_label
                .map(sanitize_folder_name)
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| "Torrent".to_string());
            resolve_unique_multi_file_dir(&base_dir, &folder_label, incoming_hash.as_deref(), &self.meta)
        } else {
            base_dir
        };

        let created_multi_file_dir = use_subfolder && !target_dir.exists();
        fs::create_dir_all(&target_dir).map_err(|e| {
            format!(
                "Failed to prepare download folder '{}': {e}",
                target_dir.display()
            )
        })?;

        let target_dir_str = clean_windows_verbatim_prefix(&target_dir);
        let session = match self.get_session().await {
            Ok(s) => s,
            Err(e) => {
                if created_multi_file_dir {
                    let _ = fs::remove_dir(&target_dir);
                }
                return Err(e);
            }
        };

        let max_active = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .max_active_downloads;

        let active_count = count_active_incomplete(&session);
        let should_queue = max_active > 0 && active_count >= max_active;
        let selected_files_persisted = only_files.clone().unwrap_or_default();

        let opts = AddTorrentOptions {
            paused: should_queue,
            only_files,
            output_folder: Some(target_dir_str),
            overwrite: use_subfolder,
            ..Default::default()
        };

        let response = match session.add_torrent(source, Some(opts)).await {
            Ok(r) => r,
            Err(e) => {
                if created_multi_file_dir {
                    let _ = fs::remove_dir(&target_dir);
                }
                return Err(format!("Failed to start torrent download: {e:#}"));
            }
        };

        match response {
            AddTorrentResponse::Added(id, handle) => {
                let info_hash = handle.info_hash().as_string().to_lowercase();
                let name = handle.name().unwrap_or_else(|| info_hash.clone());
                let folder = clean_windows_verbatim_prefix(handle.output_folder());

                {
                    let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
                    let next_order = next_sort_order(&guard);
                    guard.insert(
                        info_hash.clone(),
                        TorrentMetaEntry {
                            poster_url: normalize_optional_str(poster_url),
                            display_title: normalize_optional_str(display_title),
                            media_type: normalize_optional_str(media_type),
                            added_at: now_unix_ms(),
                            sort_order: next_order,
                            user_paused: false,
                            queued: should_queue,
                            auto_paused_on_complete: false,
                            selected_files: selected_files_persisted,
                            output_folder: Some(folder.clone()),
                            unselected_cleaned: false,
                            notified_complete: false,
                        },
                    );
                    let _ = save_persisted_meta(&self.app_data_dir, &guard);
                }

                self.reconcile_queue().await;

                let is_queued = self
                    .meta
                    .read()
                    .unwrap_or_else(|e| e.into_inner())
                    .get(&info_hash)
                    .map(|m| m.queued)
                    .unwrap_or(should_queue);

                Ok(AddDownloadResult {
                    id,
                    info_hash,
                    name,
                    already_added: false,
                    queued: is_queued,
                    output_folder: folder,
                })
            }
            AddTorrentResponse::AlreadyManaged(id, handle) => {
                if created_multi_file_dir && handle.output_folder() != target_dir {
                    let _ = fs::remove_dir(&target_dir);
                }
                let info_hash = handle.info_hash().as_string().to_lowercase();
                let name = handle.name().unwrap_or_else(|| info_hash.clone());
                let folder = clean_windows_verbatim_prefix(handle.output_folder());

                // Backfill poster/title/folder metadata if missing
                {
                    let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
                    let next_order = next_sort_order(&guard);
                    let entry = guard.entry(info_hash.clone()).or_insert_with(|| TorrentMetaEntry {
                        added_at: now_unix_ms(),
                        sort_order: next_order,
                        ..Default::default()
                    });
                    if entry.poster_url.is_none() {
                        entry.poster_url = normalize_optional_str(poster_url);
                    }
                    if entry.display_title.is_none() {
                        entry.display_title = normalize_optional_str(display_title);
                    }
                    if entry.media_type.is_none() {
                        entry.media_type = normalize_optional_str(media_type);
                    }
                    if entry.output_folder.is_none() {
                        entry.output_folder = Some(folder.clone());
                    }
                    let _ = save_persisted_meta(&self.app_data_dir, &guard);
                }

                Ok(AddDownloadResult {
                    id,
                    info_hash,
                    name,
                    already_added: true,
                    queued: false,
                    output_folder: folder,
                })
            }
            AddTorrentResponse::ListOnly(_) => {
                if created_multi_file_dir {
                    let _ = fs::remove_dir(&target_dir);
                }
                Err("Unexpected list-only response when adding torrent.".to_string())
            }
        }
    }

    pub fn has_active_downloads(&self) -> bool {
        let Some(session) = self.session.get() else {
            return false;
        };
        let meta_map = self.meta.read().unwrap_or_else(|e| e.into_inner());
        session.with_torrents(|torrents| {
            for (_, h) in torrents {
                let stats = h.stats();
                if stats.finished {
                    continue;
                }
                let is_active = matches!(
                    stats.state,
                    TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                );
                if is_active {
                    return true;
                }
                let hash = h.info_hash().as_string().to_lowercase();
                if meta_map.get(&hash).map(|e| e.queued).unwrap_or(false) {
                    return true;
                }
            }
            false
        })
    }

    pub fn has_reconcile_work(&self) -> bool {
        let Some(session) = self.session.get() else {
            return false;
        };
        let (auto_pause, clean_unselected) = {
            let s = self.settings.read().unwrap_or_else(|e| e.into_inner());
            (s.auto_pause_on_complete, s.clean_unselected_on_complete)
        };
        let meta_map = self.meta.read().unwrap_or_else(|e| e.into_inner());

        session.with_torrents(|torrents| {
            for (_, h) in torrents {
                let stats = h.stats();
                let hash = h.info_hash().as_string().to_lowercase();
                let entry = meta_map.get(&hash);

                if !stats.finished {
                    let is_active = matches!(
                        stats.state,
                        TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                    );
                    let is_queued = entry.map(|e| e.queued).unwrap_or(false);
                    if is_active || is_queued {
                        return true;
                    }
                } else {
                    if !entry.map(|e| e.notified_complete).unwrap_or(false) {
                        return true;
                    }
                    if auto_pause
                        && matches!(stats.state, TorrentStatsState::Live)
                        && !entry.map(|e| e.auto_paused_on_complete).unwrap_or(false)
                    {
                        return true;
                    }
                    if clean_unselected && !entry.map(|e| e.unselected_cleaned).unwrap_or(false) {
                        let has_selected = h
                            .only_files()
                            .map(|v| !v.is_empty())
                            .unwrap_or_else(|| {
                                entry.map(|e| !e.selected_files.is_empty()).unwrap_or(false)
                            });
                        if has_selected {
                            return true;
                        }
                    }
                }
            }
            false
        })
    }

    pub async fn reconcile_queue(&self) {
        let Some(session) = self.session.get() else {
            return;
        };
        let _guard = self.reconcile_lock.lock().await;

        let (max_active, auto_pause_on_complete, clean_unselected_on_complete) = {
            let s = self.settings.read().unwrap_or_else(|e| e.into_inner());
            (
                s.max_active_downloads,
                s.auto_pause_on_complete,
                s.clean_unselected_on_complete,
            )
        };

        let items: Vec<(String, Arc<librqbit::ManagedTorrent>, librqbit::TorrentStats)> =
            session.with_torrents(|torrents| {
                torrents
                    .map(|(_, h)| {
                        (
                            h.info_hash().as_string().to_lowercase(),
                            Arc::clone(h),
                            h.stats(),
                        )
                    })
                    .collect()
            });

        if items.is_empty() {
            return;
        }

        let mut meta_dirty = false;
        let is_initial_pass = !self.initial_reconcile_done.swap(true, Ordering::AcqRel);

        // Step A: Handle completion notification, auto_pause_on_complete, and optional cleanup of unselected placeholders
        let mut to_auto_pause: Vec<(String, Arc<librqbit::ManagedTorrent>)> = Vec::new();
        let mut to_auto_clean: Vec<(String, Arc<librqbit::ManagedTorrent>, Vec<usize>)> = Vec::new();
        let mut to_notify: Vec<String> = Vec::new();
        {
            let mut meta_map = self.meta.write().unwrap_or_else(|e| e.into_inner());
            for (hash, handle, stats) in &items {
                if stats.finished {
                    let next_order = next_sort_order(&meta_map);
                    let entry = meta_map.entry(hash.clone()).or_insert_with(|| TorrentMetaEntry {
                        added_at: now_unix_ms(),
                        sort_order: next_order,
                        ..Default::default()
                    });
                    if !entry.notified_complete {
                        entry.notified_complete = true;
                        meta_dirty = true;
                        if !is_initial_pass {
                            let label = entry
                                .display_title
                                .clone()
                                .filter(|t| !t.trim().is_empty())
                                .or_else(|| handle.name().filter(|n| !n.trim().is_empty()))
                                .unwrap_or_else(|| hash.clone());
                            to_notify.push(label);
                        }
                    }
                    if entry.queued {
                        entry.queued = false;
                        meta_dirty = true;
                    }
                    let will_be_paused = if auto_pause_on_complete
                        && matches!(stats.state, TorrentStatsState::Live)
                        && !entry.auto_paused_on_complete
                    {
                        entry.auto_paused_on_complete = true;
                        meta_dirty = true;
                        to_auto_pause.push((hash.clone(), Arc::clone(handle)));
                        true
                    } else {
                        matches!(stats.state, TorrentStatsState::Paused)
                    };

                    if clean_unselected_on_complete && will_be_paused && !entry.unselected_cleaned {
                        let sel = handle
                            .only_files()
                            .filter(|v| !v.is_empty())
                            .unwrap_or_else(|| entry.selected_files.clone());
                        if !sel.is_empty() {
                            to_auto_clean.push((hash.clone(), Arc::clone(handle), sel));
                        }
                    }
                }
            }
        }

        for (_, handle) in &to_auto_pause {
            let _ = session.pause(handle).await;
        }

        if self.notifications_enabled() {
            if let Some(ref app) = self.app_handle {
                for title in to_notify {
                    let body = format!("{title} — Download completed");
                    if let Err(err) = app.notification().builder().title("Cinesoft").body(body).show() {
                        log::warn!("Download completion notification failed: {err}");
                    }
                }
            }
        }

        if !to_auto_clean.is_empty() {
            let root_download_dir = self.current_download_dir();
            for (hash, handle, sel) in to_auto_clean {
                // Only clean if handle is actually paused now
                if matches!(handle.stats().state, TorrentStatsState::Paused) {
                    clean_unselected_files_for_handle(&handle, &sel, &root_download_dir);
                    let mut meta_map = self.meta.write().unwrap_or_else(|e| e.into_inner());
                    if let Some(entry) = meta_map.get_mut(&hash) {
                        entry.unselected_cleaned = true;
                        meta_dirty = true;
                    }
                }
            }
        }

        // Step B: Strict priority-based preemption among eligible incomplete torrents (!finished && !user_paused)
        // Tuple: (sort_order, added_at, hash, handle, is_currently_active)
        let mut eligible: Vec<(i64, i64, String, Arc<librqbit::ManagedTorrent>, bool)> = Vec::new();
        {
            let meta_map = self.meta.read().unwrap_or_else(|e| e.into_inner());
            for (hash, handle, _) in &items {
                let stats = handle.stats();
                if stats.finished || matches!(stats.state, TorrentStatsState::Error) {
                    continue;
                }
                let entry = meta_map.get(hash);
                let user_paused = entry.map(|e| e.user_paused).unwrap_or(false);
                if user_paused {
                    continue;
                }

                let added_at = entry.map(|e| e.added_at).unwrap_or(0);
                let sort_order = entry
                    .map(|e| e.sort_order)
                    .filter(|&o| o != i64::MIN)
                    .unwrap_or(i64::MAX);
                let is_currently_active = matches!(
                    stats.state,
                    TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                );

                eligible.push((sort_order, added_at, hash.clone(), Arc::clone(handle), is_currently_active));
            }
        }

        eligible.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));

        let active_limit = if max_active == 0 {
            eligible.len()
        } else {
            max_active.min(eligible.len())
        };

        // 1. Pause displaced torrents FIRST so active count never briefly spikes above max_active
        let mut to_mark_queued: Vec<String> = Vec::new();
        for (_, _, hash, handle, is_currently_active) in &eligible[active_limit..] {
            if *is_currently_active {
                if session.pause(handle).await.is_ok() {
                    to_mark_queued.push(hash.clone());
                }
            } else {
                to_mark_queued.push(hash.clone());
            }
        }

        // 2. Unpause promoted torrents SECOND
        let mut to_mark_active: Vec<String> = Vec::new();
        for (_, _, hash, handle, is_currently_active) in &eligible[..active_limit] {
            if !*is_currently_active {
                if session.unpause(handle).await.is_ok() {
                    to_mark_active.push(hash.clone());
                }
            } else {
                to_mark_active.push(hash.clone());
            }
        }

        {
            let mut meta_map = self.meta.write().unwrap_or_else(|e| e.into_inner());
            for hash in to_mark_queued {
                let next_order = next_sort_order(&meta_map);
                let entry = meta_map.entry(hash).or_insert_with(|| TorrentMetaEntry {
                    added_at: now_unix_ms(),
                    sort_order: next_order,
                    ..Default::default()
                });
                if !entry.queued || entry.user_paused {
                    entry.queued = true;
                    entry.user_paused = false;
                    meta_dirty = true;
                }
            }
            for hash in to_mark_active {
                if let Some(entry) = meta_map.get_mut(&hash) {
                    if entry.queued || entry.user_paused {
                        entry.queued = false;
                        entry.user_paused = false;
                        meta_dirty = true;
                    }
                }
            }

            if meta_dirty {
                let _ = save_persisted_meta(&self.app_data_dir, &meta_map);
            }
        }
    }

    pub async fn list_torrents(&self) -> Result<Vec<TorrentSnapshot>, String> {
        let session = self.get_session().await?;

        // Run queue/completion reconciliation on active list ticks (no busy loop when idle)
        self.reconcile_queue().await;

        Ok(self.snapshot_torrents(&session))
    }

    fn snapshot_torrents(&self, session: &Session) -> Vec<TorrentSnapshot> {
        let meta_snapshot = self.meta.read().unwrap_or_else(|e| e.into_inner()).clone();

        let mut snapshots: Vec<TorrentSnapshot> = session.with_torrents(|torrents| {
            torrents
                .map(|(id, handle)| {
                    let stats = handle.stats();
                    let info_hash = handle.info_hash().as_string().to_lowercase();
                    let meta = meta_snapshot.get(&info_hash);

                    let name = handle
                        .name()
                        .filter(|n| !n.trim().is_empty())
                        .or_else(|| meta.and_then(|m| m.display_title.clone()))
                        .unwrap_or_else(|| info_hash.clone());

                    let output_folder = clean_windows_verbatim_prefix(handle.output_folder());

                    let only_files = handle.only_files();
                    let meta_guard = handle.metadata.load();
                    let total_file_count = meta_guard
                        .as_ref()
                        .map(|m| m.info.iter_file_lengths().count())
                        .unwrap_or(0);
                    let selected_file_count = only_files
                        .as_ref()
                        .map(|f| f.len())
                        .unwrap_or(total_file_count);

                    let mut total_bytes = stats.total_bytes;
                    if matches!(stats.state, TorrentStatsState::Initializing { .. }) {
                        if let (Some(sel), Some(meta_info)) =
                            (only_files.as_ref(), meta_guard.as_ref())
                        {
                            let selected_sum: u64 = meta_info
                                .info
                                .iter_file_lengths()
                                .enumerate()
                                .filter(|(idx, _)| sel.contains(idx))
                                .map(|(_, len)| len)
                                .sum();
                            if selected_sum > 0 {
                                total_bytes = selected_sum;
                            }
                        }
                    }

                    let user_paused = meta.map(|m| m.user_paused).unwrap_or(false);
                    let queued = meta.map(|m| m.queued).unwrap_or(false) && !stats.finished;

                    let state_str = match stats.state {
                        TorrentStatsState::Error => "error",
                        TorrentStatsState::Initializing { paused: true } => {
                            if queued {
                                "queued"
                            } else {
                                "paused"
                            }
                        }
                        TorrentStatsState::Initializing { paused: false } => "initializing",
                        TorrentStatsState::Paused => {
                            if stats.finished {
                                "completed"
                            } else if queued {
                                "queued"
                            } else {
                                "paused"
                            }
                        }
                        TorrentStatsState::Live => {
                            if stats.finished {
                                "completed"
                            } else {
                                "downloading"
                            }
                        }
                    }
                    .to_string();

                    let (download_speed_bytes, upload_speed_bytes, eta, peers_live, peers_seen) =
                        if let Some(live) = &stats.live {
                            (
                                live.download_speed.as_bytes(),
                                live.upload_speed.as_bytes(),
                                live.time_remaining.as_ref().map(|d| d.to_string()),
                                live.snapshot.peer_stats.live,
                                live.snapshot.peer_stats.seen,
                            )
                        } else {
                            (0, 0, None, 0, 0)
                        };

                    let is_live = matches!(
                        stats.state,
                        TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                    );

                    TorrentSnapshot {
                        id,
                        info_hash,
                        name,
                        display_title: meta.and_then(|m| m.display_title.clone()),
                        poster_url: meta.and_then(|m| m.poster_url.clone()),
                        media_type: meta.and_then(|m| m.media_type.clone()),
                        added_at: meta.map(|m| m.added_at).unwrap_or(0),
                        sort_order: meta
                            .map(|m| m.sort_order)
                            .filter(|&o| o != i64::MIN)
                            .unwrap_or(id as i64),
                        user_paused,
                        queued,
                        state: state_str,
                        error: stats.error,
                        progress_bytes: stats.progress_bytes,
                        total_bytes,
                        download_speed_bytes,
                        upload_speed_bytes,
                        eta,
                        peers_live,
                        peers_seen,
                        output_folder,
                        selected_file_count,
                        total_file_count,
                        finished: stats.finished,
                        is_live,
                    }
                })
                .collect()
        });

        snapshots.sort_by(|a, b| {
            a.sort_order
                .cmp(&b.sort_order)
                .then_with(|| a.added_at.cmp(&b.added_at))
                .then_with(|| a.id.cmp(&b.id))
        });
        snapshots
    }

    pub async fn pause(&self, id: &str) -> Result<(), String> {
        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(id.trim())
            .map_err(|e| format!("Invalid torrent ID '{id}': {e:#}"))?;
        let handle = session
            .get(tid)
            .ok_or_else(|| format!("Torrent '{id}' not found."))?;
        let hash = handle.info_hash().as_string().to_lowercase();

        session
            .pause(&handle)
            .await
            .map_err(|e| format!("Failed to pause torrent: {e:#}"))?;

        {
            let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
            let entry = guard.entry(hash).or_insert_with(|| TorrentMetaEntry {
                added_at: now_unix_ms(),
                ..Default::default()
            });
            entry.user_paused = true;
            entry.queued = false;
            let _ = save_persisted_meta(&self.app_data_dir, &guard);
        }

        self.reconcile_queue().await;
        Ok(())
    }

    pub async fn resume(&self, id: &str) -> Result<(), String> {
        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(id.trim())
            .map_err(|e| format!("Invalid torrent ID '{id}': {e:#}"))?;
        let handle = session
            .get(tid)
            .ok_or_else(|| format!("Torrent '{id}' not found."))?;
        let hash = handle.info_hash().as_string().to_lowercase();
        let stats = handle.stats();
        let is_finished = stats.finished;
        let is_error = matches!(stats.state, TorrentStatsState::Error);

        let max_active = self
            .settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .max_active_downloads;
        let active_count = count_active_incomplete(&session);

        {
            let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
            let min_order = guard
                .values()
                .filter(|m| m.sort_order != i64::MIN)
                .map(|m| m.sort_order)
                .min()
                .unwrap_or(0);
            let next_order = next_sort_order(&guard);

            let entry = guard.entry(hash).or_insert_with(|| TorrentMetaEntry {
                added_at: now_unix_ms(),
                sort_order: next_order,
                ..Default::default()
            });
            entry.user_paused = false;
            entry.queued = false;

            // If queue is full, promote explicitly resumed incomplete torrent to top priority
            // so reconcile_queue starts it immediately instead of pushing it back to queued.
            if !is_finished && max_active > 0 && active_count >= max_active {
                entry.sort_order = min_order.saturating_sub(1);
            }
            let _ = save_persisted_meta(&self.app_data_dir, &guard);
        }

        if is_finished || is_error {
            session
                .unpause(&handle)
                .await
                .map_err(|e| format!("Failed to resume torrent: {e:#}"))?;
            if is_error {
                self.reconcile_queue().await;
            }
            Ok(())
        } else {
            self.reconcile_queue().await;
            Ok(())
        }
    }

    pub async fn delete(&self, id: &str, delete_files: bool) -> Result<(), String> {
        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(id.trim())
            .map_err(|e| format!("Invalid torrent ID '{id}': {e:#}"))?;

        let hash_opt = session
            .get(tid)
            .map(|h| h.info_hash().as_string().to_lowercase());

        session
            .delete(tid, delete_files)
            .await
            .map_err(|e| format!("Failed to remove torrent: {e:#}"))?;

        if let Some(hash) = hash_opt {
            let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
            if guard.remove(&hash).is_some() {
                let _ = save_persisted_meta(&self.app_data_dir, &guard);
            }
        }

        self.reconcile_queue().await;
        Ok(())
    }

    pub async fn reorder(&self, ordered_hashes: Vec<String>) -> Result<Vec<TorrentSnapshot>, String> {
        let mut seen = std::collections::HashSet::new();
        let mut clean_order = Vec::with_capacity(ordered_hashes.len());
        for raw in ordered_hashes {
            let h = raw.trim().to_lowercase();
            if !h.is_empty() && seen.insert(h.clone()) {
                clean_order.push(h);
            }
        }

        {
            let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
            let mut next_idx: i64 = 0;

            for hash in &clean_order {
                let entry = guard.entry(hash.clone()).or_insert_with(|| TorrentMetaEntry {
                    added_at: now_unix_ms(),
                    sort_order: next_idx,
                    ..Default::default()
                });
                entry.sort_order = next_idx;
                next_idx += 1;
            }

            // Append any remaining hashes deterministically after the supplied order
            let mut remaining: Vec<(i64, i64, String)> = guard
                .iter()
                .filter(|(k, _)| !seen.contains(*k))
                .map(|(k, v)| (v.sort_order, v.added_at, k.clone()))
                .collect();
            remaining.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| b.1.cmp(&a.1)));

            for (_, _, hash) in remaining {
                if let Some(entry) = guard.get_mut(&hash) {
                    entry.sort_order = next_idx;
                    next_idx += 1;
                }
            }

            save_persisted_meta(&self.app_data_dir, &guard)?;
        }

        let session = self.get_session().await?;
        // Invoke preemptive queue reconciler once after updating sort_order
        self.reconcile_queue().await;
        Ok(self.snapshot_torrents(&session))
    }

    pub async fn get_files(&self, info_hash: &str) -> Result<TorrentFilesResult, String> {
        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(info_hash.trim())
            .map_err(|e| format!("Invalid torrent ID '{info_hash}': {e:#}"))?;
        let handle = session
            .get(tid)
            .ok_or_else(|| format!("Torrent '{info_hash}' not found."))?;

        let stats = handle.stats();
        let hash = handle.info_hash().as_string().to_lowercase();
        let meta_entry = self
            .meta
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .get(&hash)
            .cloned();

        let name = handle
            .name()
            .filter(|n| !n.trim().is_empty())
            .or_else(|| meta_entry.as_ref().and_then(|m| m.display_title.clone()))
            .unwrap_or_else(|| hash.clone());

        let is_initializing = matches!(stats.state, TorrentStatsState::Initializing { .. });
        let state_str = match stats.state {
            TorrentStatsState::Error => "error",
            TorrentStatsState::Initializing { paused: true } => {
                if meta_entry.as_ref().map(|m| m.queued).unwrap_or(false) {
                    "queued"
                } else {
                    "paused"
                }
            }
            TorrentStatsState::Initializing { paused: false } => "initializing",
            TorrentStatsState::Paused => {
                if stats.finished {
                    "completed"
                } else if meta_entry.as_ref().map(|m| m.queued).unwrap_or(false) {
                    "queued"
                } else {
                    "paused"
                }
            }
            TorrentStatsState::Live => {
                if stats.finished {
                    "completed"
                } else {
                    "downloading"
                }
            }
        }
        .to_string();

        let handle_only = handle.only_files();
        let selected_set: Option<std::collections::HashSet<usize>> = handle_only
            .map(|v| v.into_iter().collect())
            .or_else(|| {
                meta_entry
                    .as_ref()
                    .map(|m| &m.selected_files)
                    .filter(|v| !v.is_empty())
                    .map(|v| v.iter().copied().collect())
            });

        let meta_guard = handle.metadata.load();
        let Some(meta) = meta_guard.as_ref() else {
            return Err("Torrent metadata is not ready yet. Please try again in a moment.".to_string());
        };

        let mut files = Vec::new();
        let mut total_bytes = 0u64;
        for (idx, details) in meta.info.iter_file_details().enumerate() {
            total_bytes = total_bytes.saturating_add(details.len);
            let selected = selected_set
                .as_ref()
                .map(|s| s.contains(&idx))
                .unwrap_or(true);
            let progress_bytes = stats.file_progress.get(idx).copied();
            files.push(ManagedTorrentFileInfo {
                idx,
                path: details.filename.to_string(),
                size: details.len,
                selected,
                progress_bytes,
            });
        }

        Ok(TorrentFilesResult {
            info_hash: hash,
            name,
            total_bytes,
            state: state_str,
            is_initializing,
            files,
        })
    }

    pub async fn update_files(
        &self,
        info_hash: &str,
        only_files: Vec<usize>,
    ) -> Result<Vec<TorrentSnapshot>, String> {
        if only_files.is_empty() {
            return Err("Please select at least one file to download.".to_string());
        }

        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(info_hash.trim())
            .map_err(|e| format!("Invalid torrent ID '{info_hash}': {e:#}"))?;
        let handle = session
            .get(tid)
            .ok_or_else(|| format!("Torrent '{info_hash}' not found."))?;

        let old_stats = handle.stats();
        if matches!(old_stats.state, TorrentStatsState::Initializing { .. }) {
            return Err("Checking files, try again in a moment.".to_string());
        }

        let meta_guard = handle.metadata.load();
        let Some(meta_info) = meta_guard.as_ref() else {
            return Err("Torrent metadata is not ready yet. Please try again in a moment.".to_string());
        };

        let file_count = meta_info.info.iter_file_lengths().count();
        let mut new_set = std::collections::HashSet::with_capacity(only_files.len());
        for idx in only_files {
            if idx >= file_count {
                return Err(format!(
                    "Invalid file index {idx} (torrent has {file_count} files)."
                ));
            }
            new_set.insert(idx);
        }

        let old_set: std::collections::HashSet<usize> = handle
            .only_files()
            .map(|v| v.into_iter().collect())
            .unwrap_or_else(|| (0..file_count).collect());

        if new_set == old_set {
            return Ok(self.snapshot_torrents(&session));
        }

        let added_indices: Vec<usize> = new_set.difference(&old_set).copied().collect();
        let hash = handle.info_hash().as_string().to_lowercase();
        let mut sorted_files: Vec<usize> = new_set.iter().copied().collect();
        sorted_files.sort_unstable();

        // Check whether any newly-added file was previously deleted (e.g. by Clean Unselected).
        // librqbit's FilesystemStorage keeps open OS file handles for the lifetime of ManagedTorrent
        // and does not reopen them on update_only_files(), so writes to a previously unlinked file
        // would go to the deleted handle while a newly created file stays 0 bytes.
        // To safely reopen fresh file handles, we detach (delete without deleting files) and re-add
        // from the in-memory torrent_bytes when needed.
        let was_cleaned = self
            .meta
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .get(&hash)
            .map(|e| e.unselected_cleaned)
            .unwrap_or(false);

        let mut any_added_missing = false;
        if !added_indices.is_empty() {
            let output_folder = handle.output_folder().to_path_buf();
            let added_set: std::collections::HashSet<usize> = added_indices.iter().copied().collect();
            for (idx, details) in meta_info.info.iter_file_details().enumerate() {
                if !added_set.contains(&idx) {
                    continue;
                }
                let rel = details.filename.to_pathbuf();
                if let Some(full_path) = safe_join_torrent_path(&output_folder, &rel) {
                    if !full_path.exists() {
                        any_added_missing = true;
                        break;
                    }
                }
            }
        }

        let needs_reopen = !added_indices.is_empty() && (was_cleaned || any_added_missing);

        let (new_stats, is_now_live) = if needs_reopen {
            let torrent_bytes = meta_info.torrent_bytes.clone();
            let output_folder_str = clean_windows_verbatim_prefix(handle.output_folder());
            let (was_user_paused, was_auto_paused) = {
                let guard = self.meta.read().unwrap_or_else(|e| e.into_inner());
                guard
                    .get(&hash)
                    .map(|e| (e.user_paused, e.auto_paused_on_complete))
                    .unwrap_or((false, false))
            };
            drop(meta_guard);
            drop(handle);

            // Detach torrent (delete_files = false) so librqbit drops its FilesystemStorage
            // and closes all stale OS file handles (including any delete-pending handles).
            session
                .delete(tid, false)
                .await
                .map_err(|e| format!("Failed to reopen torrent storage: {e:#}"))?;

            let max_active = self
                .settings
                .read()
                .unwrap_or_else(|e| e.into_inner())
                .max_active_downloads;
            let active_count = count_active_incomplete(&session);
            let should_queue = max_active > 0 && active_count >= max_active;
            let reenable_from_complete = old_stats.finished || was_auto_paused;
            let start_paused = if reenable_from_complete {
                should_queue
            } else {
                was_user_paused || should_queue
            };

            let opts = AddTorrentOptions {
                paused: start_paused,
                only_files: Some(sorted_files.clone()),
                output_folder: Some(output_folder_str),
                overwrite: true,
                ..Default::default()
            };

            let added_handle = match session
                .add_torrent(AddTorrent::from_bytes(torrent_bytes), Some(opts))
                .await
                .map_err(|e| format!("Failed to reload torrent with updated files: {e:#}"))?
            {
                AddTorrentResponse::Added(_, h) | AddTorrentResponse::AlreadyManaged(_, h) => h,
                AddTorrentResponse::ListOnly(_) => {
                    return Err("Unexpected list-only response when reloading torrent.".to_string());
                }
            };

            let stats = added_handle.stats();
            let live = matches!(
                stats.state,
                TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
            );
            (stats, live)
        } else {
            drop(meta_guard);

            session
                .update_only_files(&handle, &new_set)
                .await
                .map_err(|e| format!("Failed to update selected files: {e:#}"))?;

            let stats = handle.stats();
            let live = matches!(
                stats.state,
                TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
            );
            (stats, live)
        };

        {
            let mut guard = self.meta.write().unwrap_or_else(|e| e.into_inner());
            let next_order = next_sort_order(&guard);
            let entry = guard.entry(hash).or_insert_with(|| TorrentMetaEntry {
                added_at: now_unix_ms(),
                sort_order: next_order,
                ..Default::default()
            });

            entry.selected_files = sorted_files;
            if !added_indices.is_empty() {
                entry.unselected_cleaned = false;
            }

            if new_stats.finished {
                entry.queued = false;
            } else if !added_indices.is_empty() && (old_stats.finished || entry.auto_paused_on_complete) {
                // Re-enable torrent for download queue when adding incomplete files to a completed/auto-paused torrent
                entry.auto_paused_on_complete = false;
                entry.notified_complete = false;
                entry.user_paused = false;
                if !is_now_live {
                    entry.queued = true;
                }
            }

            save_persisted_meta(&self.app_data_dir, &guard)?;
        }

        self.reconcile_queue().await;
        Ok(self.snapshot_torrents(&session))
    }

    pub async fn pause_all(&self) -> Result<(), String> {
        let session = self.get_session().await?;
        let _guard = self.reconcile_lock.lock().await;

        let items: Vec<(String, Arc<librqbit::ManagedTorrent>, librqbit::TorrentStats)> =
            session.with_torrents(|torrents| {
                torrents
                    .map(|(_, h)| {
                        (
                            h.info_hash().as_string().to_lowercase(),
                            Arc::clone(h),
                            h.stats(),
                        )
                    })
                    .collect()
            });

        if items.is_empty() {
            return Ok(());
        }

        let mut last_err: Option<String> = None;
        for (_, handle, stats) in &items {
            if matches!(
                stats.state,
                TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
            ) {
                if let Err(e) = session.pause(handle).await {
                    last_err = Some(format!("Failed to pause torrent: {e:#}"));
                }
            }
        }

        {
            let mut meta_map = self.meta.write().unwrap_or_else(|e| e.into_inner());
            for (hash, _, stats) in &items {
                let next_order = next_sort_order(&meta_map);
                let entry = meta_map.entry(hash.clone()).or_insert_with(|| TorrentMetaEntry {
                    added_at: now_unix_ms(),
                    sort_order: next_order,
                    ..Default::default()
                });
                entry.queued = false;
                if !stats.finished {
                    entry.user_paused = true;
                }
            }
            save_persisted_meta(&self.app_data_dir, &meta_map)?;
        }

        if let Some(err) = last_err {
            return Err(err);
        }
        Ok(())
    }

    pub async fn resume_all(&self) -> Result<(), String> {
        let session = self.get_session().await?;

        {
            let _guard = self.reconcile_lock.lock().await;
            let items: Vec<(String, librqbit::TorrentStats)> = session.with_torrents(|torrents| {
                torrents
                    .map(|(_, h)| (h.info_hash().as_string().to_lowercase(), h.stats()))
                    .collect()
            });

            if items.is_empty() {
                return Ok(());
            }

            let mut meta_map = self.meta.write().unwrap_or_else(|e| e.into_inner());
            for (hash, stats) in &items {
                if stats.finished {
                    continue;
                }
                let next_order = next_sort_order(&meta_map);
                let entry = meta_map.entry(hash.clone()).or_insert_with(|| TorrentMetaEntry {
                    added_at: now_unix_ms(),
                    sort_order: next_order,
                    ..Default::default()
                });
                entry.user_paused = false;
                let is_live = matches!(
                    stats.state,
                    TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                );
                if !is_live {
                    entry.queued = true;
                }
            }
            save_persisted_meta(&self.app_data_dir, &meta_map)?;
        }

        // Promote queued incomplete torrents in ascending sort_order up to max_active_downloads
        self.reconcile_queue().await;
        Ok(())
    }

    pub async fn open_folder(&self, id: &str) -> Result<(), String> {
        let session = self.get_session().await?;
        let tid = TorrentIdOrHash::parse(id.trim())
            .map_err(|e| format!("Invalid torrent ID '{id}': {e:#}"))?;
        let handle = session
            .get(tid)
            .ok_or_else(|| format!("Torrent '{id}' not found."))?;

        let folder = handle.output_folder().to_path_buf();
        let target = if folder.is_dir() {
            folder
        } else {
            let fallback = self.current_download_dir();
            if fallback.is_dir() {
                fallback
            } else {
                return Err(format!(
                    "Download folder does not exist yet: {}",
                    folder.display()
                ));
            }
        };

        let canonical = fs::canonicalize(&target)
            .map_err(|e| format!("Failed to resolve download folder '{}': {e}", target.display()))?;
        open_path_in_file_manager(&canonical)
    }

    fn is_path_within_allowed_roots(&self, canonical_target: &Path) -> bool {
        let mut roots: Vec<PathBuf> = vec![
            self.current_download_dir(),
            self.default_download_dir.clone(),
        ];

        {
            let meta_map = self.meta.read().unwrap_or_else(|e| e.into_inner());
            for entry in meta_map.values() {
                if let Some(ref folder) = entry.output_folder {
                    if !folder.trim().is_empty() {
                        roots.push(PathBuf::from(folder));
                    }
                }
            }
        }

        if let Some(session) = self.session.get() {
            let session_roots: Vec<PathBuf> = session.with_torrents(|torrents| {
                torrents
                    .map(|(_, h)| h.output_folder().to_path_buf())
                    .collect()
            });
            roots.extend(session_roots);
        }

        roots.into_iter().any(|root| {
            fs::canonicalize(&root)
                .map(|c| canonical_target.starts_with(&c))
                .unwrap_or(false)
        })
    }

    pub async fn library_list(
        &self,
        http: &reqwest::Client,
        language: Option<String>,
    ) -> Result<Vec<LibraryItem>, String> {
        let session = self.get_session().await?;
        let meta_snapshot = self.meta.read().unwrap_or_else(|e| e.into_inner()).clone();
        let download_dir = self.current_download_dir();
        let app_data_dir = self.app_data_dir.clone();

        let torrent_handles: Vec<(String, Arc<librqbit::ManagedTorrent>)> =
            session.with_torrents(|torrents| {
                torrents
                    .map(|(_, h)| (h.info_hash().as_string().to_lowercase(), Arc::clone(h)))
                    .collect()
            });

        let (mut items, mut cache) = tokio::task::spawn_blocking(move || {
        let mut grouped: HashMap<String, LibraryItem> = HashMap::new();
        let mut seen_paths: std::collections::HashSet<String> = std::collections::HashSet::new();
        let mut incomplete_paths: std::collections::HashSet<String> =
            std::collections::HashSet::new();

        // First collect file paths belonging to incomplete torrents so half-downloaded files are excluded
        for (_, handle) in &torrent_handles {
            let stats = handle.stats();
            if stats.finished {
                continue;
            }
            let output_folder = handle.output_folder().to_path_buf();
            let meta_guard = handle.metadata.load();
            if let Some(meta_info) = meta_guard.as_ref() {
                for details in meta_info.info.iter_file_details() {
                    let rel = details.filename.to_pathbuf();
                    if let Some(full_path) = safe_join_torrent_path(&output_folder, &rel) {
                        incomplete_paths
                            .insert(clean_windows_verbatim_prefix(&full_path).to_lowercase());
                    }
                }
            }
        }

        for (hash, handle) in torrent_handles {
            let stats = handle.stats();
            if !stats.finished {
                continue;
            }

            let meta_guard = handle.metadata.load();
            let Some(meta_info) = meta_guard.as_ref() else {
                continue;
            };

            let entry = meta_snapshot.get(&hash);
            let output_folder = handle.output_folder().to_path_buf();
            let output_folder_str = clean_windows_verbatim_prefix(&output_folder);

            let selected_set: Option<std::collections::HashSet<usize>> = handle
                .only_files()
                .filter(|v| !v.is_empty())
                .map(|v| v.into_iter().collect())
                .or_else(|| {
                    entry
                        .map(|e| &e.selected_files)
                        .filter(|v| !v.is_empty())
                        .map(|v| v.iter().copied().collect())
                });

            let mut video_files: Vec<LibraryVideoFile> = Vec::new();
            for (idx, details) in meta_info.info.iter_file_details().enumerate() {
                if let Some(ref sel) = selected_set {
                    if !sel.contains(&idx) {
                        continue;
                    }
                }
                let rel = details.filename.to_pathbuf();
                if !is_video_file(&rel) || is_sample_video(&rel) {
                    continue;
                }
                let Some(full_path) = safe_join_torrent_path(&output_folder, &rel) else {
                    continue;
                };
                let Ok(file_meta) = fs::metadata(&full_path) else {
                    continue;
                };
                if !file_meta.is_file() || file_meta.len() == 0 {
                    continue;
                }

                let full_str = clean_windows_verbatim_prefix(&full_path);
                let dedup_key = full_str.to_lowercase();
                if !seen_paths.insert(dedup_key) {
                    continue;
                }

                let file_name = full_path
                    .file_name()
                    .map(|n| n.to_string_lossy().into_owned())
                    .unwrap_or_else(|| details.filename.to_string());
                let (season, episode) = parse_episode_info(&file_name);

                video_files.push(LibraryVideoFile {
                    path: full_str,
                    file_name,
                    size: file_meta.len(),
                    season,
                    episode,
                    output_folder: output_folder_str.clone(),
                });
            }

            if video_files.is_empty() {
                continue;
            }

            let raw_media_type = entry
                .and_then(|e| e.media_type.as_deref())
                .map(str::trim)
                .filter(|s| !s.is_empty());

            let media_type = match raw_media_type {
                Some("anime") => "anime".to_string(),
                Some("tv") | Some("series") => "tv".to_string(),
                Some("movie") => {
                    if video_files.len() > 1 {
                        "tv".to_string()
                    } else {
                        "movie".to_string()
                    }
                }
                _ => {
                    if video_files.len() > 1
                        || video_files
                            .iter()
                            .any(|f| f.season.is_some() || f.episode.is_some())
                    {
                        "tv".to_string()
                    } else {
                        "movie".to_string()
                    }
                }
            };

            let title = entry
                .and_then(|e| e.display_title.clone())
                .filter(|t| !t.trim().is_empty())
                .or_else(|| handle.name().filter(|n| !n.trim().is_empty()))
                .unwrap_or_else(|| video_files[0].file_name.clone());

            let poster_url = entry.and_then(|e| e.poster_url.clone());
            let added_at = entry.map(|e| e.added_at).unwrap_or(0);

            let is_episodic = media_type == "tv" || media_type == "anime";
            let group_key = if is_episodic {
                format!("{}:{}", media_type, title.trim().to_lowercase())
            } else {
                format!("movie:{hash}")
            };

            let added_size: u64 = video_files.iter().map(|f| f.size).sum();

            let item = grouped.entry(group_key.clone()).or_insert_with(|| LibraryItem {
                id: group_key,
                title: title.clone(),
                media_type: media_type.clone(),
                poster_url: poster_url.clone(),
                output_folder: output_folder_str.clone(),
                added_at,
                total_size: 0,
                tmdb_id: None,
                imdb_id: None,
                files: Vec::new(),
            });

            if item.poster_url.is_none() && poster_url.is_some() {
                item.poster_url = poster_url;
            }
            if added_at > item.added_at {
                item.added_at = added_at;
            }
            item.total_size = item.total_size.saturating_add(added_size);
            item.files.extend(video_files);
        }

        // Also scan the user's configured download folder directly on disk
        // so completed movies/series already in the folder (or removed from Downloads list) appear automatically.
        if download_dir.is_dir() {
            scan_download_dir_into_library(
                &download_dir,
                &mut grouped,
                &mut seen_paths,
                &incomplete_paths,
            );
        }

        let cache = load_library_cache(&app_data_dir).unwrap_or_default();
        let items: Vec<LibraryItem> = grouped.into_values().collect();
        (items, cache)
        })
        .await
        .map_err(|_| "Library scan task failed.".to_string())?;

        // Enrich/localize library items per language using a persistent TMDB cache (title + poster + IDs)
        let lang_key = language
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or("en-US");
        let now_ms = now_unix_ms();
        let mut cache_dirty = false;
        let mut pending_lookups: Vec<(usize, String, String, Option<String>, bool)> = Vec::new();

        for (idx, item) in items.iter_mut().enumerate() {
            if item.media_type == "anime" && item.poster_url.is_some() {
                continue;
            }
            let cache_key = format!("{lang_key}:{}", item.id);
            if let Some(cached) = cache.get(&cache_key) {
                if !cached.not_found {
                    if !cached.title.trim().is_empty() {
                        item.title = cached.title.clone();
                    }
                    if cached.poster_url.is_some() {
                        item.poster_url = cached.poster_url.clone();
                    }
                    if cached.tmdb_id.is_some() {
                        item.tmdb_id = cached.tmdb_id;
                    }
                    if cached.imdb_id.is_some() {
                        item.imdb_id = cached.imdb_id.clone();
                    }
                    continue;
                } else if now_ms.saturating_sub(cached.cached_at) < LIBRARY_NEGATIVE_CACHE_TTL_MS {
                    let (clean_title, _) = parse_clean_media_title(&item.title);
                    if !clean_title.is_empty() && clean_title == cached.title {
                        item.title = clean_title;
                        continue;
                    }
                }
            }

            let (clean_title, mut year_opt) = parse_clean_media_title(&item.title);
            if year_opt.is_none()
                && let Some(first_file) = item.files.first()
            {
                year_opt = parse_clean_media_title(&first_file.file_name).1;
            }
            if !clean_title.is_empty() {
                item.title = clean_title.clone();
            }

            let want_tv = item.media_type == "tv" || item.media_type == "anime";
            pending_lookups.push((idx, cache_key, clean_title, year_opt, want_tv));
        }

        if !pending_lookups.is_empty() {
            let sem = Arc::new(tokio::sync::Semaphore::new(MAX_LIBRARY_TMDB_CONCURRENCY));
            let mut join_set = tokio::task::JoinSet::new();

            for (idx, cache_key, clean_title, year_opt, want_tv) in pending_lookups {
                let http_cloned = http.clone();
                let lang_cloned = language.clone();
                let sem_cloned = Arc::clone(&sem);

                join_set.spawn(async move {
                    let Ok(_permit) = sem_cloned.acquire_owned().await else {
                        return (idx, cache_key, None);
                    };
                    let Ok(search_res) =
                        crate::tmdb::search_media(&http_cloned, clean_title, Some(1), lang_cloned)
                            .await
                    else {
                        // Do not negative-cache transient network failures
                        return (idx, cache_key, None);
                    };

                    let type_matches = |r: &crate::models::MediaItem| {
                        if want_tv {
                            r.media_type.as_deref() == Some("tv")
                        } else {
                            r.media_type.as_deref() == Some("movie")
                        }
                    };
                    let year_matches = |r: &crate::models::MediaItem| {
                        year_opt.as_deref().is_some_and(|y| {
                            r.release_date
                                .as_deref()
                                .or(r.first_air_date.as_deref())
                                .map(|d| d.starts_with(y))
                                .unwrap_or(false)
                        })
                    };

                    let picked = search_res
                        .results
                        .iter()
                        .find(|r| type_matches(r) && year_matches(r) && r.poster_path.is_some())
                        .or_else(|| {
                            search_res
                                .results
                                .iter()
                                .find(|r| type_matches(r) && year_matches(r))
                        })
                        .or_else(|| {
                            search_res
                                .results
                                .iter()
                                .find(|r| type_matches(r) && r.poster_path.is_some())
                        })
                        .or_else(|| search_res.results.iter().find(|r| type_matches(r)))
                        .or_else(|| {
                            if year_opt.is_some() {
                                search_res
                                    .results
                                    .iter()
                                    .find(|r| year_matches(r) && r.poster_path.is_some())
                            } else {
                                None
                            }
                        });

                    if let Some(matched) = picked {
                        let matched_title = matched
                            .title
                            .as_deref()
                            .or(matched.name.as_deref())
                            .map(str::trim)
                            .filter(|s| !s.is_empty())
                            .map(str::to_string);
                        let poster_url = matched
                            .poster_path
                            .as_deref()
                            .map(str::trim)
                            .filter(|s| !s.is_empty())
                            .map(|pp| format!("https://image.tmdb.org/t/p/w342{pp}"));
                        (
                            idx,
                            cache_key,
                            Some(Ok((
                                matched_title,
                                poster_url,
                                matched.id,
                                matched.media_type.clone(),
                            ))),
                        )
                    } else {
                        (idx, cache_key, Some(Err(())))
                    }
                });
            }

            while let Some(joined) = join_set.join_next().await {
                if let Ok((idx, cache_key, outcome)) = joined {
                    match outcome {
                        Some(Ok((matched_title, poster_url, tmdb_id, tmdb_media_type))) => {
                            if let Some(t) = matched_title {
                                items[idx].title = t;
                            }
                            if poster_url.is_some() {
                                items[idx].poster_url = poster_url;
                            }
                            items[idx].tmdb_id = Some(tmdb_id);
                            cache.insert(
                                cache_key,
                                LibraryMetaCacheEntry {
                                    title: items[idx].title.clone(),
                                    poster_url: items[idx].poster_url.clone(),
                                    tmdb_id: Some(tmdb_id),
                                    tmdb_media_type,
                                    imdb_id: items[idx].imdb_id.clone(),
                                    not_found: false,
                                    cached_at: now_unix_ms(),
                                },
                            );
                            cache_dirty = true;
                        }
                        Some(Err(())) => {
                            cache.insert(
                                cache_key,
                                LibraryMetaCacheEntry {
                                    title: items[idx].title.clone(),
                                    poster_url: None,
                                    tmdb_id: None,
                                    tmdb_media_type: None,
                                    imdb_id: None,
                                    not_found: true,
                                    cached_at: now_unix_ms(),
                                },
                            );
                            cache_dirty = true;
                        }
                        None => {}
                    }
                }
            }
        }

        if cache_dirty {
            let app_data_dir_save = self.app_data_dir.clone();
            let _ = tokio::task::spawn_blocking(move || {
                save_library_cache(&app_data_dir_save, &cache)
            })
            .await;
        }

        // Final merge pass: combine episodic items (TV / Anime) that resolved to the same series title
        // even when individual episodes were downloaded from different sources or folders.
        let mut merged_map: HashMap<String, LibraryItem> = HashMap::new();
        for item in items {
            let is_episodic = item.media_type == "tv"
                || item.media_type == "anime"
                || item.files.len() > 1
                || item
                    .files
                    .iter()
                    .any(|f| f.season.is_some() || f.episode.is_some());

            let merge_key = if is_episodic {
                format!("series:{}", normalize_series_merge_key(&item.title))
            } else {
                item.id.clone()
            };

            if let Some(existing) = merged_map.get_mut(&merge_key) {
                if existing.poster_url.is_none() && item.poster_url.is_some() {
                    existing.poster_url = item.poster_url;
                }
                if existing.tmdb_id.is_none() && item.tmdb_id.is_some() {
                    existing.tmdb_id = item.tmdb_id;
                }
                if existing.imdb_id.is_none() && item.imdb_id.is_some() {
                    existing.imdb_id = item.imdb_id;
                }
                if item.added_at > existing.added_at {
                    existing.added_at = item.added_at;
                }
                // Prefer the richer/punctuation-preserved title (e.g. "Dexter: Resurrection")
                if item.title.len() > existing.title.len() {
                    existing.title = item.title;
                }
                let mut existing_paths: std::collections::HashSet<String> = existing
                    .files
                    .iter()
                    .map(|f| f.path.to_lowercase())
                    .collect();
                for f in item.files {
                    if existing_paths.insert(f.path.to_lowercase()) {
                        existing.total_size = existing.total_size.saturating_add(f.size);
                        existing.files.push(f);
                    }
                }
            } else {
                merged_map.insert(merge_key.clone(), LibraryItem {
                    id: merge_key,
                    ..item
                });
            }
        }

        let mut items: Vec<LibraryItem> = merged_map.into_values().collect();
        for item in &mut items {
            item.files.sort_by(|a, b| {
                let ka = (a.season.unwrap_or(u32::MAX), a.episode.unwrap_or(u32::MAX));
                let kb = (b.season.unwrap_or(u32::MAX), b.episode.unwrap_or(u32::MAX));
                ka.cmp(&kb)
                    .then_with(|| natural_cmp(&a.file_name, &b.file_name))
            });
        }
        items.sort_by(|a, b| b.added_at.cmp(&a.added_at).then_with(|| natural_cmp(&a.title, &b.title)));

        Ok(items)
    }

    pub fn validate_library_video_path(&self, raw_path: &str) -> Result<PathBuf, String> {
        let trimmed = raw_path.trim();
        if trimmed.is_empty() {
            return Err("File path is empty.".to_string());
        }
        let path = PathBuf::from(trimmed);
        if !path.is_file() {
            return Err(format!("File does not exist on disk: {trimmed}"));
        }
        if !is_video_file(&path) {
            return Err("Only video files are supported.".to_string());
        }
        let canonical = fs::canonicalize(&path)
            .map_err(|e| format!("Failed to resolve file path: {e}"))?;
        if !self.is_path_within_allowed_roots(&canonical) {
            return Err("Access denied: file is outside configured download folders.".to_string());
        }
        Ok(canonical)
    }

    pub fn open_library_file(&self, raw_path: &str) -> Result<(), String> {
        let canonical = self.validate_library_video_path(raw_path)?;
        open_path_in_file_manager(&canonical)
    }

    pub fn open_library_folder(&self, raw_path: &str) -> Result<(), String> {
        let trimmed = raw_path.trim();
        if trimmed.is_empty() {
            return Err("Folder path is empty.".to_string());
        }
        let path = PathBuf::from(trimmed);
        let dir = if path.is_file() {
            path.parent().map(Path::to_path_buf).unwrap_or(path)
        } else {
            path
        };
        if !dir.is_dir() {
            return Err(format!("Folder does not exist on disk: {}", dir.display()));
        }
        let canonical = fs::canonicalize(&dir)
            .map_err(|e| format!("Failed to resolve folder path: {e}"))?;
        if !self.is_path_within_allowed_roots(&canonical) {
            return Err("Access denied: folder is outside configured download folders.".to_string());
        }
        open_path_in_file_manager(&canonical)
    }
}

fn file_modified_ms(meta: &fs::Metadata) -> i64 {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn parse_year_token(tok: &str) -> Option<u32> {
    if tok.len() == 4 && tok.bytes().all(|b| b.is_ascii_digit()) {
        let y = tok.parse::<u32>().ok()?;
        if (1920..=2099).contains(&y) {
            return Some(y);
        }
    }
    None
}

fn is_season_episode_token(lower: &str) -> bool {
    let bytes = lower.as_bytes();
    if bytes.len() < 2 || bytes[0] != b's' || !bytes[1].is_ascii_digit() {
        return false;
    }
    let mut i = 1;
    while i < bytes.len() && bytes[i].is_ascii_digit() && i <= 2 {
        i += 1;
    }
    if i == bytes.len() {
        return true;
    }
    match bytes[i] {
        b'e' => i + 1 < bytes.len() && bytes[i + 1].is_ascii_digit(),
        b'-' | b'~' => {
            let rest = &bytes[i + 1..];
            (!rest.is_empty() && rest[0].is_ascii_digit())
                || (rest.len() >= 2 && rest[0] == b's' && rest[1].is_ascii_digit())
        }
        b'+' => i + 1 == bytes.len(),
        _ => false,
    }
}

fn parse_clean_media_title(raw: &str) -> (String, Option<String>) {
    let mut s = raw.trim().to_string();

    // Strip leading [Group] or (Group) tags
    loop {
        let trimmed = s.trim_start();
        if trimmed.starts_with('[') {
            if let Some(end) = trimmed.find(']') {
                s = trimmed[end + 1..].to_string();
                continue;
            }
        } else if trimmed.starts_with('(') {
            if let Some(end) = trimmed.find(')') {
                s = trimmed[end + 1..].to_string();
                continue;
            }
        }
        break;
    }

    // Strip leading site prefix like "www.UIndex.org - " or "www UIndex org - "
    if let Some(dash_pos) = s.find(" - ") {
        let prefix = s[..dash_pos].trim().to_ascii_lowercase();
        if prefix.starts_with("www")
            || prefix.contains(".org")
            || prefix.contains(".com")
            || prefix.contains(".net")
            || prefix.contains(".to")
            || prefix.contains(" org")
            || prefix.contains(" com")
        {
            s = s[dash_pos + 3..].to_string();
        }
    }

    // Normalize dots/underscores to spaces
    let normalized: String = s
        .chars()
        .map(|c| if c == '.' || c == '_' { ' ' } else { c })
        .collect();

    let stop_tokens = [
        "2160p", "1080p", "1080i", "720p", "576p", "480p", "360p", "4k", "uhd", "web-dl", "webdl",
        "webrip", "web-rip", "web", "bluray", "blu-ray", "bdrip", "brrip", "hdrip", "dvdrip",
        "hdtv", "remux", "x264", "x265", "h264", "h265", "hevc", "av1", "nvenc", "xvid", "divx",
        "10bit", "8bit", "hdr", "hdr10", "dv", "ddp5", "ddp", "dd5", "dd", "aac", "ac3", "eac3",
        "dts", "atmos", "truehd", "dsnp", "nf", "amzn", "atvp", "hmax", "proper", "repack",
        "extended", "unrated", "remastered", "complete", "season", "dual", "multi", "turkish",
        "dubbed", "subbed", "cam", "hdcam", "ts", "hdts",
    ];

    let raw_tokens: Vec<&str> = normalized.split_whitespace().collect();
    let mut tokens: Vec<(&str, bool)> = Vec::new();

    for (idx, token) in raw_tokens.iter().enumerate() {
        let is_parenthesized = token.starts_with('(') && token.ends_with(')');
        let clean_tok = token.trim_matches(|c: char| matches!(c, '(' | ')' | '[' | ']' | '-' | ','));
        if clean_tok.is_empty() {
            continue;
        }
        let lower = clean_tok.to_ascii_lowercase();

        // Stop at S01 / S1 / S01E01 / S01-S19 / S01-19 patterns
        if !tokens.is_empty() && is_season_episode_token(&lower) {
            break;
        }

        // Stop at plural "Seasons" when followed by a non-year token (e.g. "Seasons 1 to 19", "Seasons 1-8")
        // while keeping titles like "The Four Seasons (2025)" intact.
        if !tokens.is_empty() && lower == "seasons" {
            let next_clean = raw_tokens
                .get(idx + 1)
                .map(|t| t.trim_matches(|c: char| matches!(c, '(' | ')' | '[' | ']' | '-' | ',')));
            if let Some(next_tok) = next_clean {
                if !next_tok.is_empty() && parse_year_token(next_tok).is_none() {
                    break;
                }
            }
        }

        // Stop at quality/release tokens
        if !tokens.is_empty()
            && (stop_tokens.contains(&lower.as_str())
                || lower.starts_with("h264")
                || lower.starts_with("x264")
                || lower.starts_with("h265")
                || lower.starts_with("x265")
                || lower.starts_with("web-"))
        {
            break;
        }

        tokens.push((clean_tok, is_parenthesized));
    }

    // Choose the release year carefully so titles containing years (e.g. "Blade Runner 2049 2017",
    // "Wonder Woman 1984 2020", "2001 A Space Odyssey 1968", "1917 2019") stay intact.
    let plausible_year_indices: Vec<usize> = tokens
        .iter()
        .enumerate()
        .skip(1)
        .filter_map(|(idx, (tok, _))| {
            parse_year_token(tok)
                .filter(|&y| (1920..=2035).contains(&y))
                .map(|_| idx)
        })
        .collect();

    let year_idx = plausible_year_indices.iter().copied().rev().find(|&idx| {
        let (_, is_paren) = tokens[idx];
        let is_last = idx + 1 == tokens.len();
        let has_earlier_year = tokens[..idx]
            .iter()
            .any(|(tok, _)| parse_year_token(tok).is_some());
        is_paren || is_last || has_earlier_year
    });

    let (title_tokens, found_year) = if let Some(yi) = year_idx {
        (&tokens[..yi], Some(tokens[yi].0.to_string()))
    } else {
        (&tokens[..], None)
    };

    let title = title_tokens
        .iter()
        .map(|(tok, _)| *tok)
        .collect::<Vec<_>>()
        .join(" ")
        .trim()
        .to_string();
    if title.is_empty() {
        (raw.trim().to_string(), found_year)
    } else {
        (title, found_year)
    }
}

fn normalize_series_merge_key(title: &str) -> String {
    title
        .chars()
        .map(|c| {
            if c.is_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                ' '
            }
        })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn clean_disk_title(raw: &str) -> String {
    parse_clean_media_title(raw).0
}

fn collect_videos_in_dir(
    dir: &Path,
    depth: usize,
    out: &mut Vec<(PathBuf, fs::Metadata)>,
) {
    if depth == 0 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if meta.is_dir() {
            collect_videos_in_dir(&path, depth - 1, out);
        } else if meta.is_file() && meta.len() > 0 && is_video_file(&path) && !is_sample_video(&path)
        {
            out.push((path, meta));
        }
    }
}

fn scan_download_dir_into_library(
    download_dir: &Path,
    grouped: &mut HashMap<String, LibraryItem>,
    seen_paths: &mut std::collections::HashSet<String>,
    incomplete_paths: &std::collections::HashSet<String>,
) {
    let Ok(entries) = fs::read_dir(download_dir) else {
        return;
    };
    let root_folder_str = clean_windows_verbatim_prefix(download_dir);

    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(meta) = entry.metadata() else {
            continue;
        };

        if meta.is_file() {
            if meta.len() == 0 || !is_video_file(&path) || is_sample_video(&path) {
                continue;
            }
            let full_str = clean_windows_verbatim_prefix(&path);
            let key = full_str.to_lowercase();
            if incomplete_paths.contains(&key) || !seen_paths.insert(key.clone()) {
                continue;
            }

            let file_name = path
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default();
            let stem = path
                .file_stem()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_else(|| file_name.clone());
            let (season, episode) = parse_episode_info(&file_name);
            let is_episodic = season.is_some() || episode.is_some();
            let title = clean_disk_title(&stem);
            let added_at = file_modified_ms(&meta);

            let group_key = format!("disk-file:{key}");
            grouped.insert(
                group_key.clone(),
                LibraryItem {
                    id: group_key,
                    title,
                    media_type: if is_episodic {
                        "tv".to_string()
                    } else {
                        "movie".to_string()
                    },
                    poster_url: None,
                    output_folder: root_folder_str.clone(),
                    added_at,
                    total_size: meta.len(),
                    tmdb_id: None,
                    imdb_id: None,
                    files: vec![LibraryVideoFile {
                        path: full_str,
                        file_name,
                        size: meta.len(),
                        season,
                        episode,
                        output_folder: root_folder_str.clone(),
                    }],
                },
            );
        } else if meta.is_dir() {
            let mut found: Vec<(PathBuf, fs::Metadata)> = Vec::new();
            collect_videos_in_dir(&path, 4, &mut found);
            if found.is_empty() {
                continue;
            }

            let folder_str = clean_windows_verbatim_prefix(&path);
            let folder_name = path
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_else(|| "Media".to_string());

            let mut video_files: Vec<LibraryVideoFile> = Vec::new();
            let mut newest_ts: i64 = 0;

            for (vpath, vmeta) in found {
                let full_str = clean_windows_verbatim_prefix(&vpath);
                let key = full_str.to_lowercase();
                if incomplete_paths.contains(&key) || !seen_paths.insert(key) {
                    continue;
                }
                let file_name = vpath
                    .file_name()
                    .map(|n| n.to_string_lossy().into_owned())
                    .unwrap_or_default();
                let (season, episode) = parse_episode_info(&file_name);
                newest_ts = newest_ts.max(file_modified_ms(&vmeta));
                video_files.push(LibraryVideoFile {
                    path: full_str,
                    file_name,
                    size: vmeta.len(),
                    season,
                    episode,
                    output_folder: folder_str.clone(),
                });
            }

            if video_files.is_empty() {
                continue;
            }

            let is_episodic = video_files.len() > 1
                || video_files
                    .iter()
                    .any(|f| f.season.is_some() || f.episode.is_some());
            let total_size: u64 = video_files.iter().map(|f| f.size).sum();
            let title = clean_disk_title(&folder_name);
            let group_key = format!("disk-dir:{}", folder_str.to_lowercase());

            grouped.insert(
                group_key.clone(),
                LibraryItem {
                    id: group_key,
                    title,
                    media_type: if is_episodic {
                        "tv".to_string()
                    } else {
                        "movie".to_string()
                    },
                    poster_url: None,
                    output_folder: folder_str,
                    added_at: newest_ts,
                    total_size,
                    tmdb_id: None,
                    imdb_id: None,
                    files: video_files,
                },
            );
        }
    }
}

fn is_video_file(path: &Path) -> bool {
    let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
        return false;
    };
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "mkv" | "mp4" | "avi" | "mov" | "wmv" | "flv" | "webm" | "m4v" | "ts" | "m2ts" | "mpg" | "mpeg" | "ogv"
    )
}

fn is_sample_video(path: &Path) -> bool {
    let lower = path.to_string_lossy().to_ascii_lowercase();
    let bytes = lower.as_bytes();
    let needle = b"sample";
    if bytes.len() < needle.len() {
        return false;
    }
    for i in 0..=bytes.len() - needle.len() {
        if &bytes[i..i + needle.len()] == needle {
            let before_ok = i == 0 || !bytes[i - 1].is_ascii_alphanumeric();
            let after_ok = i + needle.len() == bytes.len()
                || !bytes[i + needle.len()].is_ascii_alphanumeric();
            if before_ok && after_ok {
                return true;
            }
        }
    }
    false
}

fn parse_episode_info(file_name: &str) -> (Option<u32>, Option<u32>) {
    let stem = Path::new(file_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(file_name);
    let lower = stem.to_ascii_lowercase();
    let bytes = lower.as_bytes();
    let len = bytes.len();

    let is_sep = |b: u8| matches!(b, b' ' | b'.' | b'_' | b'-' | b'[' | b']' | b'(' | b')');

    // 1. S01E02 / s1.e02 / S01_E12 / S01 E05
    let mut i = 0;
    while i + 3 < len {
        if bytes[i] == b's' && (i == 0 || !bytes[i - 1].is_ascii_alphanumeric()) {
            let s_start = i + 1;
            let mut s_end = s_start;
            while s_end < len && bytes[s_end].is_ascii_digit() && s_end - s_start < 2 {
                s_end += 1;
            }
            if s_end > s_start {
                let mut e_pos = s_end;
                while e_pos < len && matches!(bytes[e_pos], b' ' | b'.' | b'_' | b'-') {
                    e_pos += 1;
                }
                if e_pos < len && bytes[e_pos] == b'e' {
                    let e_start = e_pos + 1;
                    let mut e_end = e_start;
                    while e_end < len && bytes[e_end].is_ascii_digit() && e_end - e_start < 4 {
                        e_end += 1;
                    }
                    if e_end > e_start && (e_end == len || !bytes[e_end].is_ascii_alphanumeric()) {
                        if let (Ok(s), Ok(e)) = (
                            lower[s_start..s_end].parse::<u32>(),
                            lower[e_start..e_end].parse::<u32>(),
                        ) {
                            return (Some(s), Some(e));
                        }
                    }
                }
            }
        }
        i += 1;
    }

    // 2. 1x02 / 02x14
    let mut i = 0;
    while i + 2 < len {
        if bytes[i].is_ascii_digit() && (i == 0 || !bytes[i - 1].is_ascii_alphanumeric()) {
            let s_start = i;
            let mut s_end = s_start;
            while s_end < len && bytes[s_end].is_ascii_digit() && s_end - s_start < 2 {
                s_end += 1;
            }
            if s_end < len && bytes[s_end] == b'x' {
                let e_start = s_end + 1;
                let mut e_end = e_start;
                while e_end < len && bytes[e_end].is_ascii_digit() && e_end - e_start < 4 {
                    e_end += 1;
                }
                if e_end > e_start && (e_end == len || !bytes[e_end].is_ascii_alphanumeric()) {
                    if let (Ok(s), Ok(e)) = (
                        lower[s_start..s_end].parse::<u32>(),
                        lower[e_start..e_end].parse::<u32>(),
                    ) {
                        if s > 0 && s <= 50 {
                            return (Some(s), Some(e));
                        }
                    }
                }
            }
        }
        i += 1;
    }

    // 3. "Episode 01" / "Ep 01" / "Ep.01" / "E01"
    let mut i = 0;
    while i < len {
        if i == 0 || !bytes[i - 1].is_ascii_alphanumeric() {
            let prefix_len = if bytes[i..].starts_with(b"episode") {
                Some(7)
            } else if bytes[i..].starts_with(b"ep") {
                Some(2)
            } else if bytes[i] == b'e' && i + 2 < len && bytes[i + 1].is_ascii_digit() {
                Some(1)
            } else {
                None
            };
            if let Some(plen) = prefix_len {
                let mut d_start = i + plen;
                while d_start < len && matches!(bytes[d_start], b' ' | b'.' | b'_' | b'-') {
                    d_start += 1;
                }
                let mut d_end = d_start;
                while d_end < len && bytes[d_end].is_ascii_digit() && d_end - d_start < 4 {
                    d_end += 1;
                }
                if d_end > d_start && (d_end == len || !bytes[d_end].is_ascii_alphanumeric()) {
                    if let Ok(e) = lower[d_start..d_end].parse::<u32>() {
                        if e < 1900 {
                            return (None, Some(e));
                        }
                    }
                }
            }
        }
        i += 1;
    }

    // 4. Anime fansub dash pattern: " - 01 " / " - 04v2 " / " - 12["
    let mut i = 0;
    while i + 3 < len {
        if bytes[i] == b' ' && bytes[i + 1] == b'-' && bytes[i + 2] == b' ' {
            let d_start = i + 3;
            let mut d_end = d_start;
            while d_end < len && bytes[d_end].is_ascii_digit() && d_end - d_start < 4 {
                d_end += 1;
            }
            if d_end > d_start {
                let after = if d_end < len && bytes[d_end] == b'v' && d_end + 1 < len && bytes[d_end + 1].is_ascii_digit() {
                    d_end + 2
                } else {
                    d_end
                };
                if after == len || is_sep(bytes[after]) {
                    if let Ok(e) = lower[d_start..d_end].parse::<u32>() {
                        if e < 1900 {
                            return (None, Some(e));
                        }
                    }
                }
            }
        }
        i += 1;
    }

    (None, None)
}

fn natural_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    let mut ia = a.chars().peekable();
    let mut ib = b.chars().peekable();

    while let (Some(&ca), Some(&cb)) = (ia.peek(), ib.peek()) {
        if ca.is_ascii_digit() && cb.is_ascii_digit() {
            let mut na = String::new();
            while let Some(&c) = ia.peek() {
                if c.is_ascii_digit() {
                    na.push(c);
                    ia.next();
                } else {
                    break;
                }
            }
            let mut nb = String::new();
            while let Some(&c) = ib.peek() {
                if c.is_ascii_digit() {
                    nb.push(c);
                    ib.next();
                } else {
                    break;
                }
            }
            let va = na.trim_start_matches('0');
            let vb = nb.trim_start_matches('0');
            let ord = va
                .len()
                .cmp(&vb.len())
                .then_with(|| va.cmp(vb))
                .then_with(|| na.len().cmp(&nb.len()));
            if ord != std::cmp::Ordering::Equal {
                return ord;
            }
        } else {
            let ord = ca.to_ascii_lowercase().cmp(&cb.to_ascii_lowercase());
            if ord != std::cmp::Ordering::Equal {
                return ord;
            }
            ia.next();
            ib.next();
        }
    }

    ia.next().is_some().cmp(&ib.next().is_some())
}

fn count_active_incomplete(session: &Session) -> usize {
    session.with_torrents(|torrents| {
        torrents
            .filter(|(_, h)| {
                let st = h.stats();
                !st.finished
                    && matches!(
                        st.state,
                        TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
                    )
            })
            .count()
    })
}

fn extract_info_hash_from_magnet(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.len() == 40 && trimmed.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Some(trimmed.to_lowercase());
    }
    let lower = trimmed.to_lowercase();
    let marker = "urn:btih:";
    let pos = lower.find(marker)?;
    let after = &lower[pos + marker.len()..];
    let token: String = after
        .chars()
        .take_while(|c| *c != '&' && *c != '#' && !c.is_whitespace())
        .collect();
    if token.len() == 40 && token.bytes().all(|b| b.is_ascii_hexdigit()) {
        Some(token)
    } else if token.len() == 32 && token.bytes().all(|b| b.is_ascii_alphanumeric()) {
        Some(token)
    } else {
        None
    }
}

fn resolve_unique_multi_file_dir(
    base_dir: &Path,
    folder_label: &str,
    incoming_hash: Option<&str>,
    meta: &RwLock<HashMap<String, TorrentMetaEntry>>,
) -> PathBuf {
    let candidate = base_dir.join(folder_label);
    let candidate_norm = clean_windows_verbatim_prefix(&candidate).to_lowercase();

    let (belongs_to_same, belongs_to_other) = {
        let guard = meta.read().unwrap_or_else(|e| e.into_inner());
        let mut same = false;
        let mut other = false;
        for (h, entry) in guard.iter() {
            if let Some(ref folder) = entry.output_folder {
                if folder.to_lowercase() == candidate_norm {
                    if incoming_hash.map(|ih| ih == h).unwrap_or(false) {
                        same = true;
                    } else {
                        other = true;
                    }
                }
            }
        }
        (same, other)
    };

    if belongs_to_same || (!belongs_to_other && !candidate.exists()) {
        return candidate;
    }

    if let Some(hash) = incoming_hash {
        let short_hash: String = hash.chars().take(8).collect();
        let with_hash = base_dir.join(format!("{folder_label} [{short_hash}]"));
        if !with_hash.exists() {
            return with_hash;
        }
    }

    for n in 2..=999 {
        let numbered = base_dir.join(format!("{folder_label} ({n})"));
        if !numbered.exists() {
            return numbered;
        }
    }

    candidate
}

fn sanitize_folder_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
            c if c.is_control() => '_',
            other => other,
        })
        .collect();
    let trimmed = cleaned.trim().trim_end_matches(|c| c == '.' || c == ' ');
    if trimmed.is_empty() {
        "Torrent".to_string()
    } else {
        trimmed.chars().take(160).collect()
    }
}

fn clean_unselected_files_for_handle(
    handle: &librqbit::ManagedTorrent,
    selected_files: &[usize],
    root_download_dir: &Path,
) {
    let selected_set: std::collections::HashSet<usize> = selected_files.iter().copied().collect();
    if selected_set.is_empty() {
        return;
    }

    let output_folder = handle.output_folder().to_path_buf();
    let stats = handle.stats();
    let meta_guard = handle.metadata.load();
    let Some(meta) = meta_guard.as_ref() else {
        return;
    };

    let mut candidate_dirs: std::collections::HashSet<PathBuf> = std::collections::HashSet::new();

    for (idx, details) in meta.info.iter_file_details().enumerate() {
        if selected_set.contains(&idx) {
            continue;
        }
        // Never delete a file that already has downloaded bytes (e.g., an episode
        // that finished earlier and was later unchecked by the user).
        // Fail safe if file_progress does not contain an entry for this index.
        match stats.file_progress.get(idx).copied() {
            Some(0) => {}
            _ => continue,
        }
        let rel_path = details.filename.to_pathbuf();
        let Some(full_path) = safe_join_torrent_path(&output_folder, &rel_path) else {
            log::warn!(
                "Skipped unsafe torrent file path during cleanup: '{}'",
                rel_path.display()
            );
            continue;
        };

        if full_path.is_file() {
            if let Err(e) = fs::remove_file(&full_path) {
                log::warn!("Skipped cleaning unselected file '{}': {e}", full_path.display());
            }
        }

        // Collect ancestor directories strictly inside output_folder for empty-dir pruning
        let mut cur = full_path.parent();
        while let Some(dir) = cur {
            if dir == output_folder || dir == root_download_dir || !dir.starts_with(&output_folder) {
                break;
            }
            candidate_dirs.insert(dir.to_path_buf());
            cur = dir.parent();
        }
    }

    // Prune empty directories deepest-first
    let mut dirs_vec: Vec<PathBuf> = candidate_dirs.into_iter().collect();
    dirs_vec.sort_by(|a, b| b.components().count().cmp(&a.components().count()));

    for dir in dirs_vec {
        if let Ok(mut entries) = fs::read_dir(&dir) {
            if entries.next().is_none() {
                let _ = fs::remove_dir(&dir);
            }
        }
    }
}

fn next_sort_order(meta: &HashMap<String, TorrentMetaEntry>) -> i64 {
    meta.values()
        .filter(|m| m.sort_order != i64::MIN)
        .map(|m| m.sort_order)
        .max()
        .map(|m| m + 1)
        .unwrap_or(0)
}

fn initialize_missing_sort_orders(meta: &mut HashMap<String, TorrentMetaEntry>) -> bool {
    let mut missing: Vec<(i64, String)> = meta
        .iter()
        .filter(|(_, v)| v.sort_order == i64::MIN)
        .map(|(k, v)| (v.added_at, k.clone()))
        .collect();

    if missing.is_empty() {
        return false;
    }

    // Preserve default Newest Added order (descending added_at)
    missing.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));
    let mut next_order = next_sort_order(meta);
    for (_, hash) in missing {
        if let Some(entry) = meta.get_mut(&hash) {
            entry.sort_order = next_order;
            next_order += 1;
        }
    }
    true
}

fn now_unix_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn normalize_limit_kbps(val: Option<u64>) -> Option<u64> {
    val.filter(|&v| v > 0)
}

fn kbps_to_bps(kbps: Option<u64>) -> Option<NonZeroU32> {
    let k = kbps.filter(|&v| v > 0)?;
    let bps = k.saturating_mul(1024).min(u32::MAX as u64) as u32;
    NonZeroU32::new(bps)
}

fn normalize_optional_str(val: Option<String>) -> Option<String> {
    val.map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn validate_and_prepare_dir(raw_path: &str) -> Result<String, String> {
    let trimmed = raw_path.trim();
    if trimmed.is_empty() {
        return Err("Download directory path cannot be empty.".to_string());
    }

    let path = PathBuf::from(trimmed);
    if path.exists() {
        if !path.is_dir() {
            return Err("Selected path is not a directory.".to_string());
        }
    } else {
        fs::create_dir_all(&path)
            .map_err(|e| format!("Failed to create directory '{}': {e}", path.display()))?;
    }

    let canonical = fs::canonicalize(&path).unwrap_or(path);
    Ok(clean_windows_verbatim_prefix(&canonical))
}

fn safe_join_torrent_path(base: &Path, rel: &Path) -> Option<PathBuf> {
    if rel.as_os_str().is_empty() || rel.as_os_str().as_encoded_bytes().contains(&0) {
        return None;
    }

    let mut has_component = false;
    for comp in rel.components() {
        match comp {
            Component::Normal(part) => {
                if part.is_empty() || part.as_encoded_bytes().contains(&0) {
                    return None;
                }
                has_component = true;
            }
            Component::CurDir
            | Component::ParentDir
            | Component::RootDir
            | Component::Prefix(_) => return None,
        }
    }

    if !has_component {
        return None;
    }

    Some(base.join(rel))
}

fn redact_proxy_url(raw: &str) -> String {
    let Some(scheme_pos) = raw.find("://") else {
        return raw.to_string();
    };
    let auth_start = scheme_pos + 3;
    let rest = &raw[auth_start..];
    let auth_end_rel = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let authority = &rest[..auth_end_rel];

    let Some(at_rel) = authority.rfind('@') else {
        return raw.to_string();
    };

    let userinfo = &authority[..at_rel];
    let hostport = &authority[at_rel + 1..];
    let masked = if userinfo.contains(':') {
        "***:***"
    } else {
        "***"
    };

    format!(
        "{}{masked}@{hostport}{}",
        &raw[..auth_start],
        &rest[auth_end_rel..]
    )
}

fn validate_proxy_url(raw: &str) -> Result<(), String> {
    let safe_raw = redact_proxy_url(raw);
    let parsed =
        reqwest::Url::parse(raw).map_err(|e| format!("Invalid proxy URL '{safe_raw}': {e}"))?;
    match parsed.scheme() {
        "socks5" | "socks5h" => {}
        other => {
            return Err(format!(
                "Unsupported proxy scheme '{other}'. librqbit supports socks5:// or socks5h:// (e.g. socks5://127.0.0.1:1080)."
            ));
        }
    }
    if parsed.host_str().is_none() {
        return Err("Proxy URL must include a host (e.g. socks5://127.0.0.1:1080).".to_string());
    }
    if parsed.port().is_none() {
        return Err("Proxy URL must include a port (e.g. socks5://127.0.0.1:1080).".to_string());
    }
    Ok(())
}

fn validate_extra_trackers(raw_list: &[String]) -> Result<Vec<String>, String> {
    let mut out = Vec::new();
    for item in raw_list {
        let trimmed = item.trim();
        if trimmed.is_empty() {
            continue;
        }
        let valid_scheme = trimmed.starts_with("udp://")
            || trimmed.starts_with("http://")
            || trimmed.starts_with("https://");
        if !valid_scheme {
            return Err(format!(
                "Invalid tracker URL '{trimmed}'. Trackers must start with udp://, http://, or https://."
            ));
        }
        if !out.iter().any(|existing: &String| existing == trimmed) {
            out.push(trimmed.to_string());
        }
    }
    Ok(out)
}

pub fn validate_magnet_input(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Missing torrent infoHash or magnet URI.".to_string());
    }
    if trimmed.bytes().any(|b| b < 0x20 || b == 0x7f) {
        return Err("Invalid magnet link or infoHash: contains control characters.".to_string());
    }

    if trimmed
        .get(..8)
        .is_some_and(|prefix| prefix.eq_ignore_ascii_case("magnet:?"))
    {
        let normalized = format!("magnet:?{}", &trimmed[8..]);
        if extract_info_hash_from_magnet(&normalized).is_none() {
            return Err("Invalid magnet URI: missing a valid BitTorrent infoHash.".to_string());
        }
        return Ok(normalized);
    }

    let stripped = if trimmed
        .get(..9)
        .is_some_and(|prefix| prefix.eq_ignore_ascii_case("urn:btih:"))
    {
        trimmed[9..].trim()
    } else {
        trimmed
    };
    let is_hex40 = stripped.len() == 40 && stripped.bytes().all(|b| b.is_ascii_hexdigit());
    let is_base32_32 = stripped.len() == 32
        && stripped
            .bytes()
            .all(|b| b.is_ascii_alphabetic() || (b'2'..=b'7').contains(&b));
    if is_hex40 || is_base32_32 {
        return Ok(format!("magnet:?xt=urn:btih:{}", stripped.to_lowercase()));
    }

    Err(
        "Invalid magnet link or infoHash. Only magnet:? URIs and BitTorrent infoHashes are supported."
            .to_string(),
    )
}

pub fn build_magnet_url(
    magnet_or_hash: &str,
    display_name: Option<&str>,
    sources: &[String],
) -> Result<String, String> {
    let mut magnet = validate_magnet_input(magnet_or_hash)?;

    if let Some(dn) = display_name.map(str::trim).filter(|s| !s.is_empty()) {
        if !magnet.contains("&dn=") && !magnet.contains("?dn=") {
            magnet.push_str("&dn=");
            magnet.push_str(&percent_encode(dn));
        }
    }

    for src in sources {
        let trimmed = src.trim();
        let tracker = if let Some(rest) = trimmed.strip_prefix("tracker:") {
            rest.trim()
        } else if trimmed.starts_with("udp://")
            || trimmed.starts_with("http://")
            || trimmed.starts_with("https://")
            || trimmed.starts_with("wss://")
        {
            trimmed
        } else {
            continue;
        };

        if !tracker.is_empty() {
            let encoded = percent_encode(tracker);
            let param = format!("&tr={encoded}");
            if !magnet.contains(&param) {
                magnet.push_str(&param);
            }
        }
    }

    Ok(magnet)
}

fn percent_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 16);
    for &b in input.as_bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            use std::fmt::Write;
            let _ = write!(out, "%{b:02X}");
        }
    }
    out
}

fn clean_windows_verbatim_prefix(path: &Path) -> String {
    let s = path.to_string_lossy().into_owned();
    #[cfg(target_os = "windows")]
    {
        if let Some(stripped) = s.strip_prefix(r"\\?\UNC\") {
            return format!(r"\\{stripped}");
        }
        if let Some(stripped) = s.strip_prefix(r"\\?\") {
            return stripped.to_string();
        }
    }
    s
}

fn write_file_atomic(path: &Path, content: &str) -> Result<(), String> {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("data");
    let seq = TMP_FILE_COUNTER.fetch_add(1, Ordering::Relaxed);
    let tmp_path = path.with_file_name(format!(
        ".{file_name}.{}.{}.{seq}.tmp",
        std::process::id(),
        now_unix_ms()
    ));
    fs::write(&tmp_path, content)
        .map_err(|e| format!("Failed to write temporary file '{}': {e}", tmp_path.display()))?;
    if let Err(e) = fs::rename(&tmp_path, path) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Failed to finalize '{}': {e}", path.display()));
    }
    Ok(())
}

fn load_persisted_settings(app_data_dir: &Path) -> Option<TorrentSettings> {
    let cfg_path = app_data_dir.join(CONFIG_FILE_NAME);
    let content = fs::read_to_string(cfg_path).ok()?;
    serde_json::from_str::<TorrentSettings>(&content).ok()
}

fn save_persisted_settings(app_data_dir: &Path, settings: &TorrentSettings) -> Result<(), String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {e}"))?;
    let cfg_path = app_data_dir.join(CONFIG_FILE_NAME);
    let json = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize torrent settings: {e}"))?;
    write_file_atomic(&cfg_path, &json)
        .map_err(|e| format!("Failed to save torrent settings: {e}"))
}

fn load_library_cache(
    app_data_dir: &Path,
) -> Option<HashMap<String, LibraryMetaCacheEntry>> {
    let path = app_data_dir.join(LIBRARY_CACHE_FILE_NAME);
    let content = fs::read_to_string(path).ok()?;
    serde_json::from_str(&content).ok()
}

fn save_library_cache(
    app_data_dir: &Path,
    cache: &HashMap<String, LibraryMetaCacheEntry>,
) -> Result<(), String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {e}"))?;
    let path = app_data_dir.join(LIBRARY_CACHE_FILE_NAME);
    let json = serde_json::to_string_pretty(cache)
        .map_err(|e| format!("Failed to serialize library cache: {e}"))?;
    write_file_atomic(&path, &json).map_err(|e| format!("Failed to save library cache: {e}"))
}

fn load_persisted_meta(app_data_dir: &Path) -> Option<HashMap<String, TorrentMetaEntry>> {
    let path = app_data_dir.join(META_FILE_NAME);
    let content = fs::read_to_string(path).ok()?;
    serde_json::from_str(&content).ok()
}

fn save_persisted_meta(
    app_data_dir: &Path,
    meta: &HashMap<String, TorrentMetaEntry>,
) -> Result<(), String> {
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {e}"))?;
    let path = app_data_dir.join(META_FILE_NAME);
    let json = serde_json::to_string_pretty(meta)
        .map_err(|e| format!("Failed to serialize torrent metadata: {e}"))?;
    write_file_atomic(&path, &json)
        .map_err(|e| format!("Failed to save torrent metadata: {e}"))
}

#[cfg(target_os = "windows")]
fn resolve_windows_explorer_path() -> Result<PathBuf, String> {
    let candidates = [
        std::env::var_os("SystemRoot").map(PathBuf::from),
        std::env::var_os("WINDIR").map(PathBuf::from),
        Some(PathBuf::from(r"C:\Windows")),
    ];
    for base in candidates.into_iter().flatten() {
        if !base.is_absolute() {
            continue;
        }
        let exe = base.join("explorer.exe");
        if exe.is_file() {
            return Ok(exe);
        }
    }
    Err("Could not locate Windows Explorer executable.".to_string())
}

fn open_path_in_file_manager(path: &Path) -> Result<(), String> {
    let clean = clean_windows_verbatim_prefix(path);
    if clean.is_empty() || clean.contains('\0') || !path.is_absolute() {
        return Err("Invalid path for file manager.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        if clean.starts_with('/') || clean.starts_with('-') {
            return Err("Invalid path for file manager.".to_string());
        }
        let explorer = resolve_windows_explorer_path()?;
        Command::new(explorer)
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open Explorer: {e}"))?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("/usr/bin/open")
            .arg("--")
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {e}"))?;
        Ok(())
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let bin = ["/usr/bin/xdg-open", "/bin/xdg-open"]
            .into_iter()
            .map(Path::new)
            .find(|p| p.is_file())
            .ok_or_else(|| "Could not locate xdg-open executable.".to_string())?;
        Command::new(bin)
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {e}"))?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_temp_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "cinesoft_torrent_test_{label}_{}_{}",
            std::process::id(),
            now_unix_ms()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn magnet_validation_accepts_magnets_and_hashes_only() {
        let hex = "0123456789abcdef0123456789abcdef01234567";
        let b32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

        assert_eq!(
            validate_magnet_input(&format!("magnet:?xt=urn:btih:{hex}")).unwrap(),
            format!("magnet:?xt=urn:btih:{hex}")
        );
        assert_eq!(
            validate_magnet_input(&format!("magnet:?xt=urn:btih:{hex}\n")).unwrap(),
            format!("magnet:?xt=urn:btih:{hex}")
        );
        assert_eq!(
            validate_magnet_input(&format!("MAGNET:?xt=urn:btih:{hex}&dn=Test")).unwrap(),
            format!("magnet:?xt=urn:btih:{hex}&dn=Test")
        );
        assert_eq!(
            validate_magnet_input(hex).unwrap(),
            format!("magnet:?xt=urn:btih:{hex}")
        );
        assert_eq!(
            validate_magnet_input(&format!("urn:btih:{hex}")).unwrap(),
            format!("magnet:?xt=urn:btih:{hex}")
        );
        assert_eq!(
            validate_magnet_input(b32).unwrap(),
            format!("magnet:?xt=urn:btih:{}", b32.to_lowercase())
        );

        let rejected = [
            "".to_string(),
            "http://127.0.0.1/a.torrent".to_string(),
            "https://example.com/a.torrent".to_string(),
            "file:///C:/a.torrent".to_string(),
            "magnet:?dn=nohash".to_string(),
            format!("magnet:?xt=urn:btih:{hex}&dn=a\nb"),
            format!("magnet:?xt=urn:btih:{hex}&dn=a\rb"),
            format!("magnet:?xt=urn:btih:{hex}&dn=a\0b"),
            "not-a-hash".to_string(),
        ];
        for bad in rejected {
            assert!(
                validate_magnet_input(&bad).is_err(),
                "expected magnet input to be rejected: {bad:?}"
            );
        }
    }

    #[test]
    fn torrent_file_picker_authorization_and_validation() {
        let root = make_temp_dir("picker");
        let app_data = root.join("appdata");
        let dl_dir = root.join("downloads");
        let engine = TorrentEngine::new(app_data, dl_dir, None);

        let valid = root.join("valid.torrent");
        let empty = root.join("empty.torrent");
        let not_torrent = root.join("notes.txt");
        fs::write(&valid, b"d8:announce10:http://a/be").unwrap();
        fs::write(&empty, b"").unwrap();
        fs::write(&not_torrent, b"hello").unwrap();

        // Unpicked existing .torrent file must be rejected
        assert!(engine.read_authorized_torrent_file(&valid.to_string_lossy()).is_err());
        // Non-.torrent and empty .torrent files must be rejected by registration
        assert!(engine.register_picked_torrent_file(&not_torrent).is_err());
        assert!(engine.register_picked_torrent_file(&empty).is_err());

        // Registered valid .torrent file must succeed
        let registered = engine.register_picked_torrent_file(&valid).unwrap();
        let (_, bytes) = engine.read_authorized_torrent_file(&registered).unwrap();
        assert_eq!(bytes, b"d8:announce10:http://a/be");

        let _ = fs::remove_dir_all(&root);
    }

    #[tokio::test]
    async fn update_settings_preserves_download_dir() {
        let root = make_temp_dir("settings");
        let app_data = root.join("appdata");
        let dl_dir = root.join("downloads");
        let attacker_dir = root.join("outside");
        let engine = TorrentEngine::new(app_data, dl_dir.clone(), None);

        let expected_dir = clean_windows_verbatim_prefix(&dl_dir);
        let mut incoming = engine.get_settings().settings;
        incoming.download_dir = attacker_dir.to_string_lossy().into_owned();
        incoming.max_active_downloads = 3;

        let resp = engine.update_settings(incoming).await.unwrap();
        assert_eq!(resp.settings.download_dir, expected_dir);
        assert_eq!(resp.settings.max_active_downloads, 3);
        assert!(!attacker_dir.exists());

        let _ = fs::remove_dir_all(&root);
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn windows_explorer_path_is_absolute_and_exists() {
        let exe = resolve_windows_explorer_path().unwrap();
        assert!(exe.is_absolute());
        assert!(exe.is_file());
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn windows_verbatim_prefix_preserves_unc_shares() {
        assert_eq!(
            clean_windows_verbatim_prefix(Path::new(r"\\?\C:\foo\bar")),
            r"C:\foo\bar"
        );
        assert_eq!(
            clean_windows_verbatim_prefix(Path::new(r"\\?\UNC\server\share\foo")),
            r"\\server\share\foo"
        );
    }

    #[test]
    fn parse_clean_media_title_preserves_years_in_titles() {
        assert_eq!(
            parse_clean_media_title("Inception.2010.1080p.BluRay.x264"),
            ("Inception".to_string(), Some("2010".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("Blade.Runner.2049.2017.2160p.WEB-DL"),
            ("Blade Runner 2049".to_string(), Some("2017".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("Blade.Runner.2049.1080p.BluRay"),
            ("Blade Runner 2049".to_string(), None)
        );
        assert_eq!(
            parse_clean_media_title("Wonder.Woman.1984.2020.1080p.HMAX.WEB-DL"),
            ("Wonder Woman 1984".to_string(), Some("2020".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("2001.A.Space.Odyssey.1968.BluRay"),
            ("2001 A Space Odyssey".to_string(), Some("1968".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("1917.2019.1080p.BluRay"),
            ("1917".to_string(), Some("2019".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("The.Matrix.(1999).Remastered"),
            ("The Matrix".to_string(), Some("1999".to_string()))
        );
        assert_eq!(
            parse_clean_media_title("Dexter.Resurrection.S01E01.1080p"),
            ("Dexter Resurrection".to_string(), None)
        );
        assert_eq!(
            parse_clean_media_title(
                "Family Guy Seasons 1 to 19 S01-S19 Collectors Edition The Harvest and the Movies NVEnc"
            ),
            ("Family Guy".to_string(), None)
        );
        assert_eq!(
            parse_clean_media_title("Family.Guy.S01-S19.1080p.NVEnc"),
            ("Family Guy".to_string(), None)
        );
        assert_eq!(
            parse_clean_media_title("Game.of.Thrones.S1-8.Complete"),
            ("Game of Thrones".to_string(), None)
        );
        assert_eq!(
            parse_clean_media_title("The.Four.Seasons.(2025).1080p"),
            ("The Four Seasons".to_string(), Some("2025".to_string()))
        );
    }

    #[tokio::test]
    async fn notifications_setting_persists_across_reset() {
        let root = make_temp_dir("notifications");
        let app_data = root.join("appdata");
        let dl_dir = root.join("downloads");
        let engine = TorrentEngine::new(app_data.clone(), dl_dir.clone(), None);

        assert!(engine.notifications_enabled());
        engine.set_notifications_enabled(false).unwrap();
        assert!(!engine.notifications_enabled());

        let reloaded = TorrentEngine::new(app_data, dl_dir, None);
        assert!(!reloaded.notifications_enabled());

        let resp = reloaded.reset_settings().await.unwrap();
        assert!(!resp.settings.notifications_enabled);

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn write_file_atomic_handles_concurrent_writes() {
        let root = make_temp_dir("atomic");
        let target = Arc::new(root.join("state.json"));
        let mut handles = Vec::new();
        for i in 0..8 {
            let p = Arc::clone(&target);
            handles.push(std::thread::spawn(move || {
                for j in 0..10 {
                    write_file_atomic(&p, &format!("{{\"t\":{i},\"j\":{j}}}")).unwrap();
                }
            }));
        }
        for h in handles {
            h.join().unwrap();
        }
        let content = fs::read_to_string(&*target).unwrap();
        assert!(content.starts_with("{\"t\":") && content.ends_with('}'));
        let _ = fs::remove_dir_all(&root);
    }
}
