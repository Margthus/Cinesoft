use std::{
    collections::HashMap,
    fs,
    net::{Ipv6Addr, SocketAddr},
    num::NonZeroU32,
    path::{Component, Path, PathBuf},
    process::Command,
    sync::{Arc, RwLock},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use librqbit::{
    AddTorrent, AddTorrentOptions, AddTorrentResponse, ConnectionOptions, DhtSessionConfig,
    ListenerMode, ListenerOptions, Session, SessionOptions, SessionPersistenceConfig,
    TorrentStatsState, api::TorrentIdOrHash, limits::LimitsConfig,
};
use serde::{Deserialize, Serialize};
use tokio::sync::{Mutex, OnceCell};

const INSPECT_TIMEOUT_SECS: u64 = 30;
const CONFIG_FILE_NAME: &str = "torrent_config.json";
const META_FILE_NAME: &str = "torrent_meta.json";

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

pub struct TorrentEngine {
    app_data_dir: PathBuf,
    default_download_dir: PathBuf,
    settings: RwLock<TorrentSettings>,
    applied_startup: RwLock<Option<StartupSessionConfig>>,
    meta: RwLock<HashMap<String, TorrentMetaEntry>>,
    reconcile_lock: Mutex<()>,
    session: OnceCell<Arc<Session>>,
}

impl TorrentEngine {
    pub fn new(app_data_dir: PathBuf, default_download_dir: PathBuf) -> Self {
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
            settings: RwLock::new(loaded),
            applied_startup: RwLock::new(None),
            meta: RwLock::new(loaded_meta),
            reconcile_lock: Mutex::new(()),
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

    pub fn set_download_dir(&self, raw_path: &str) -> Result<String, String> {
        let validated = validate_and_prepare_dir(raw_path)?;
        let updated = {
            let mut guard = self.settings.write().unwrap_or_else(|e| e.into_inner());
            guard.download_dir = validated.clone();
            guard.clone()
        };
        save_persisted_settings(&self.app_data_dir, &updated)?;
        Ok(validated)
    }

    pub fn open_download_dir(&self) -> Result<(), String> {
        let dir = self.current_download_dir();
        if !dir.exists() {
            fs::create_dir_all(&dir)
                .map_err(|e| format!("Failed to create download folder '{}': {e}", dir.display()))?;
        }
        open_path_in_file_manager(&dir)
    }

    pub async fn update_settings(
        &self,
        mut incoming: TorrentSettings,
    ) -> Result<TorrentSettingsResponse, String> {
        // Validate download_dir
        let target_dir = if incoming.download_dir.trim().is_empty() {
            clean_windows_verbatim_prefix(&self.current_download_dir())
        } else {
            validate_and_prepare_dir(&incoming.download_dir)?
        };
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

        // Persist settings
        save_persisted_settings(&self.app_data_dir, &incoming)?;
        {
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

    pub async fn reset_settings(&self) -> Result<TorrentSettingsResponse, String> {
        let mut defaults = TorrentSettings::default();
        defaults.download_dir = clean_windows_verbatim_prefix(&self.default_download_dir);
        self.update_settings(defaults).await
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

    pub async fn add_download(
        &self,
        magnet: &str,
        output_folder: Option<String>,
        only_files: Option<Vec<usize>>,
        poster_url: Option<String>,
        display_title: Option<String>,
        media_type: Option<String>,
        torrent_name: Option<String>,
        is_multi_file: Option<bool>,
    ) -> Result<AddDownloadResult, String> {
        let trimmed_magnet = magnet.trim();
        if trimmed_magnet.is_empty() {
            return Err("Magnet link or infoHash is empty.".to_string());
        }

        if let Some(ref files) = only_files {
            if files.is_empty() {
                return Err("Please select at least one file to download.".to_string());
            }
        }

        let base_dir = match output_folder {
            Some(dir) if !dir.trim().is_empty() => PathBuf::from(dir.trim()),
            _ => self.current_download_dir(),
        };

        // Isolate multi-file torrents into a dedicated per-torrent subfolder
        // (Passing output_folder to librqbit bypasses its internal get_default_subfolder_for_torrent)
        let target_dir = if is_multi_file == Some(true) {
            let folder_label = torrent_name
                .as_deref()
                .or(display_title.as_deref())
                .map(sanitize_folder_name)
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| "Torrent".to_string());
            let incoming_hash = extract_info_hash_from_magnet(trimmed_magnet);
            resolve_unique_multi_file_dir(&base_dir, &folder_label, incoming_hash.as_deref(), &self.meta)
        } else {
            base_dir
        };

        fs::create_dir_all(&target_dir).map_err(|e| {
            format!(
                "Failed to prepare download folder '{}': {e}",
                target_dir.display()
            )
        })?;

        let target_dir_str = clean_windows_verbatim_prefix(&target_dir);
        let session = self.get_session().await?;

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
            overwrite: true,
            ..Default::default()
        };

        let response = session
            .add_torrent(AddTorrent::from_url(trimmed_magnet), Some(opts))
            .await
            .map_err(|e| format!("Failed to start torrent download: {e:#}"))?;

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
                Err("Unexpected list-only response when adding torrent.".to_string())
            }
        }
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

        // Step A: Handle auto_pause_on_complete and optional cleanup of unselected placeholders
        let mut to_auto_pause: Vec<(String, Arc<librqbit::ManagedTorrent>)> = Vec::new();
        let mut to_auto_clean: Vec<(String, Arc<librqbit::ManagedTorrent>, Vec<usize>)> = Vec::new();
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
        let is_finished = handle.stats().finished;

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

        if is_finished {
            session
                .unpause(&handle)
                .await
                .map_err(|e| format!("Failed to resume torrent: {e:#}"))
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

        // If any newly-added file was previously deleted (e.g. by Clean Unselected), recreate its parent dir & placeholder
        if !added_indices.is_empty() {
            let output_folder = handle.output_folder().to_path_buf();
            let added_set: std::collections::HashSet<usize> = added_indices.iter().copied().collect();
            for (idx, details) in meta_info.info.iter_file_details().enumerate() {
                if !added_set.contains(&idx) {
                    continue;
                }
                let rel = details.filename.to_pathbuf();
                let Some(full_path) = safe_join_torrent_path(&output_folder, &rel) else {
                    log::warn!(
                        "Skipped unsafe torrent file path during placeholder recreate: '{}'",
                        rel.display()
                    );
                    continue;
                };
                if !full_path.exists() {
                    if let Some(parent) = full_path.parent() {
                        let _ = fs::create_dir_all(parent);
                    }
                    let _ = fs::OpenOptions::new()
                        .create(true)
                        .write(true)
                        .open(&full_path);
                }
            }
        }

        drop(meta_guard);

        session
            .update_only_files(&handle, &new_set)
            .await
            .map_err(|e| format!("Failed to update selected files: {e:#}"))?;

        let hash = handle.info_hash().as_string().to_lowercase();
        let mut sorted_files: Vec<usize> = new_set.into_iter().collect();
        sorted_files.sort_unstable();

        let new_stats = handle.stats();
        let is_now_live = matches!(
            new_stats.state,
            TorrentStatsState::Live | TorrentStatsState::Initializing { paused: false }
        );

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
        let target = if folder.exists() {
            folder
        } else {
            let fallback = self.current_download_dir();
            if fallback.exists() {
                fallback
            } else {
                return Err(format!(
                    "Download folder does not exist yet: {}",
                    folder.display()
                ));
            }
        };

        open_path_in_file_manager(&target)
    }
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
    let meta_guard = handle.metadata.load();
    let Some(meta) = meta_guard.as_ref() else {
        return;
    };

    let mut candidate_dirs: std::collections::HashSet<PathBuf> = std::collections::HashSet::new();

    for (idx, details) in meta.info.iter_file_details().enumerate() {
        if selected_set.contains(&idx) {
            continue;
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

pub fn build_magnet_url(
    magnet_or_hash: &str,
    display_name: Option<&str>,
    sources: &[String],
) -> Result<String, String> {
    let raw = magnet_or_hash.trim();
    if raw.is_empty() {
        return Err("Missing torrent infoHash or magnet URI.".to_string());
    }

    let mut magnet = if raw.starts_with("magnet:?") {
        raw.to_string()
    } else {
        let clean_hash = raw
            .strip_prefix("urn:btih:")
            .unwrap_or(raw)
            .trim()
            .to_lowercase();
        if clean_hash.len() != 40 || !clean_hash.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(format!("Invalid torrent infoHash: {raw}"));
        }
        format!("magnet:?xt=urn:btih:{clean_hash}")
    };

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
    if let Some(stripped) = s.strip_prefix(r"\\?\") {
        return stripped.to_string();
    }
    s
}

fn write_file_atomic(path: &Path, content: &str) -> Result<(), String> {
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("data");
    let tmp_path = path.with_file_name(format!(".{file_name}.{}.tmp", now_unix_ms()));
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

fn open_path_in_file_manager(path: &Path) -> Result<(), String> {
    let clean = clean_windows_verbatim_prefix(path);

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open Explorer: {e}"))?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {e}"))?;
        Ok(())
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {e}"))?;
        Ok(())
    }
}
