use std::{
    collections::HashMap,
    fs,
    net::{SocketAddr, UdpSocket as StdUdpSocket},
    path::{Path, PathBuf},
    sync::{
        Arc, Mutex as StdMutex, RwLock,
        atomic::{AtomicBool, Ordering},
    },
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use axum::{
    Json, Router,
    body::Body,
    extract::{Path as AxumPath, Query, State},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use tokio::{
    fs::File,
    io::{AsyncReadExt, AsyncSeekExt, SeekFrom},
    net::{TcpListener, UdpSocket},
    sync::oneshot,
};
use tokio_util::io::ReaderStream;

use crate::torrent::TorrentEngine;

pub const DEFAULT_BRIDGE_PORT: u16 = 48290;
pub const BRIDGE_DISCOVERY_PORT: u16 = 48291;
const BRIDGE_CONFIG_FILE: &str = "mobile_bridge.json";
const DEVICE_ONLINE_THRESHOLD_SECS: u64 = 15;
const PAIR_MAX_FAILED_ATTEMPTS: u32 = 5;
const PAIR_LOCKOUT_SECS: u64 = 60;
const PAIR_FAILURE_DELAY_MS: u64 = 450;
const PUSH_QUEUE_MAX_JOBS: usize = 50;
const PUSH_QUEUE_TTL_SECS: u64 = 24 * 60 * 60;
const PAIRING_WINDOW_SECS: u64 = 3 * 60;
const ALLOWED_BRIDGE_VIDEO_EXTS: &[&str] = &[
    "mkv", "mp4", "m4v", "webm", "avi", "mov", "ts", "m2ts", "mpg", "mpeg", "flv", "wmv", "ogv",
];

#[derive(Default)]
struct PairRateLimiter {
    failed_attempts: u32,
    locked_until: Option<u64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeDeviceInfo {
    pub id: String,
    pub name: String,
    pub paired_at: u64,
    pub last_seen: Option<u64>,
    pub online: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PairedDevice {
    pub name: String,
    pub token: String,
    pub paired_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct BridgePersistedConfig {
    pub enabled: bool,
    pub port: u16,
    pub pin: String,
    pub paired_devices: Vec<PairedDevice>,
}

impl Default for BridgePersistedConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            port: DEFAULT_BRIDGE_PORT,
            pin: generate_pin(),
            paired_devices: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeStatus {
    pub running: bool,
    pub enabled: bool,
    pub pc_name: String,
    pub ip: String,
    pub port: u16,
    pub pin: String,
    pub pairing_active: bool,
    pub pairing_expires_in_secs: u64,
    pub paired_devices_count: usize,
    pub pending_pushes_count: usize,
    pub devices: Vec<BridgeDeviceInfo>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeSubtitleEntry {
    pub file_id: String,
    pub file_name: String,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeFileEntry {
    pub file_id: String,
    pub file_name: String,
    pub size: u64,
    pub season: Option<u32>,
    pub episode: Option<u32>,
    pub subtitles: Vec<BridgeSubtitleEntry>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeLibraryItem {
    pub id: String,
    pub title: String,
    pub media_type: String,
    pub poster_url: Option<String>,
    pub total_size: u64,
    pub tmdb_id: Option<u64>,
    pub added_at: i64,
    pub files: Vec<BridgeFileEntry>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgePushJob {
    pub push_id: String,
    pub title: String,
    pub media_type: String,
    pub created_at: u64,
    pub files: Vec<BridgeFileEntry>,
    #[serde(skip_serializing)]
    pub target_device_id: Option<String>,
}

#[derive(Deserialize)]
struct PairRequest {
    pin: String,
    device_name: Option<String>,
}

#[derive(Serialize)]
struct PairResponse {
    token: String,
    pc_name: String,
    port: u16,
}

#[derive(Deserialize)]
struct TokenQuery {
    token: Option<String>,
}

#[derive(Clone)]
struct BridgeHttpState {
    manager: Arc<BridgeManager>,
}

pub struct BridgeManager {
    config_path: PathBuf,
    http_client: Client,
    torrent_engine: Arc<TorrentEngine>,
    config: RwLock<BridgePersistedConfig>,
    file_registry: RwLock<HashMap<String, PathBuf>>,
    push_queue: RwLock<Vec<BridgePushJob>>,
    device_last_seen: RwLock<HashMap<String, u64>>,
    pair_limiter: StdMutex<PairRateLimiter>,
    pairing_expires_at: StdMutex<Option<u64>>,
    running: AtomicBool,
    shutdown_tx: StdMutex<Option<oneshot::Sender<()>>>,
}

impl BridgeManager {
    pub fn new(
        app_data_dir: PathBuf,
        http_client: Client,
        torrent_engine: Arc<TorrentEngine>,
    ) -> Arc<Self> {
        let config_path = app_data_dir.join(BRIDGE_CONFIG_FILE);
        let config = load_config(&config_path);
        save_config(&config_path, &config);

        Arc::new(Self {
            config_path,
            http_client,
            torrent_engine,
            config: RwLock::new(config),
            file_registry: RwLock::new(HashMap::new()),
            push_queue: RwLock::new(Vec::new()),
            device_last_seen: RwLock::new(HashMap::new()),
            pair_limiter: StdMutex::new(PairRateLimiter::default()),
            pairing_expires_at: StdMutex::new(None),
            running: AtomicBool::new(false),
            shutdown_tx: StdMutex::new(None),
        })
    }

    pub fn pc_name() -> String {
        std::env::var("COMPUTERNAME")
            .or_else(|_| std::env::var("HOSTNAME"))
            .unwrap_or_else(|_| "Cinesoft PC".to_string())
    }

    pub fn local_lan_ip() -> String {
        if let Ok(sock) = StdUdpSocket::bind("0.0.0.0:0") {
            if sock.connect("8.8.8.8:80").is_ok() {
                if let Ok(addr) = sock.local_addr() {
                    return addr.ip().to_string();
                }
            }
        }
        "127.0.0.1".to_string()
    }

    fn device_id_for_token(token: &str) -> String {
        stable_file_id(token)
    }

    pub fn get_status(&self) -> BridgeStatus {
        let cfg = self.config.read().unwrap_or_else(|e| e.into_inner());
        let pushes = self.push_queue.read().unwrap_or_else(|e| e.into_inner()).len();
        let seen_map = self.device_last_seen.read().unwrap_or_else(|e| e.into_inner());
        let now = now_secs();
        let is_running = self.running.load(Ordering::SeqCst);

        let mut devices: Vec<BridgeDeviceInfo> = cfg
            .paired_devices
            .iter()
            .map(|d| {
                let id = Self::device_id_for_token(&d.token);
                let last_seen = seen_map.get(&d.token).copied();
                let online = is_running
                    && last_seen
                        .map(|ts| now.saturating_sub(ts) <= DEVICE_ONLINE_THRESHOLD_SECS)
                        .unwrap_or(false);
                BridgeDeviceInfo {
                    id,
                    name: d.name.clone(),
                    paired_at: d.paired_at,
                    last_seen,
                    online,
                }
            })
            .collect();

        devices.sort_by(|a, b| {
            b.online
                .cmp(&a.online)
                .then_with(|| b.last_seen.unwrap_or(0).cmp(&a.last_seen.unwrap_or(0)))
                .then_with(|| b.paired_at.cmp(&a.paired_at))
        });

        let pairing_expires_in_secs = if is_running {
            let mut guard = self
                .pairing_expires_at
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            match *guard {
                Some(until) if now < until => until.saturating_sub(now),
                Some(_) => {
                    *guard = None;
                    0
                }
                None => 0,
            }
        } else {
            0
        };
        let pairing_active = pairing_expires_in_secs > 0;

        BridgeStatus {
            running: is_running,
            enabled: cfg.enabled,
            pc_name: Self::pc_name(),
            ip: Self::local_lan_ip(),
            port: cfg.port,
            pin: if pairing_active {
                cfg.pin.clone()
            } else {
                String::new()
            },
            pairing_active,
            pairing_expires_in_secs,
            paired_devices_count: cfg.paired_devices.len(),
            pending_pushes_count: pushes,
            devices,
        }
    }

    pub fn regenerate_pin(&self) -> BridgeStatus {
        {
            let mut cfg = self.config.write().unwrap_or_else(|e| e.into_inner());
            cfg.pin = generate_pin();
            save_config(&self.config_path, &cfg);
        }
        {
            let mut limiter = self.pair_limiter.lock().unwrap_or_else(|e| e.into_inner());
            limiter.failed_attempts = 0;
            limiter.locked_until = None;
        }
        if self.running.load(Ordering::SeqCst) {
            let mut guard = self
                .pairing_expires_at
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            *guard = Some(now_secs().saturating_add(PAIRING_WINDOW_SECS));
        }
        self.get_status()
    }

    pub fn clear_paired_devices(&self) -> BridgeStatus {
        {
            let mut cfg = self.config.write().unwrap_or_else(|e| e.into_inner());
            cfg.paired_devices.clear();
            cfg.pin = generate_pin();
            save_config(&self.config_path, &cfg);
        }
        {
            let mut guard = self
                .pairing_expires_at
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            *guard = None;
        }
        self.device_last_seen
            .write()
            .unwrap_or_else(|e| e.into_inner())
            .clear();
        self.get_status()
    }

    pub async fn start(self: &Arc<Self>) -> Result<BridgeStatus, String> {
        if self.running.load(Ordering::SeqCst) {
            return Ok(self.get_status());
        }

        let (port, has_paired_devices) = {
            let mut cfg = self.config.write().unwrap_or_else(|e| e.into_inner());
            cfg.enabled = true;
            save_config(&self.config_path, &cfg);
            (cfg.port, !cfg.paired_devices.is_empty())
        };

        let addr = SocketAddr::from(([0, 0, 0, 0], port));
        let listener = TcpListener::bind(addr)
            .await
            .map_err(|e| format!("Bridge sunucusu {port} portunda başlatılamadı: {e}"))?;

        let (tx, rx) = oneshot::channel::<()>();
        {
            let mut guard = self.shutdown_tx.lock().unwrap_or_else(|e| e.into_inner());
            *guard = Some(tx);
        }
        self.running.store(true, Ordering::SeqCst);

        // Open a short pairing window automatically on first-time start (when no device is paired yet);
        // otherwise keep pairing closed until the user explicitly requests a new PIN.
        if !has_paired_devices {
            let mut guard = self
                .pairing_expires_at
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            *guard = Some(now_secs().saturating_add(PAIRING_WINDOW_SECS));
        }

        let state = BridgeHttpState {
            manager: Arc::clone(self),
        };
        let router = Router::new()
            .route("/bridge/ping", get(handle_ping))
            .route("/bridge/pair", post(handle_pair))
            .route("/bridge/unpair", post(handle_unpair))
            .route("/bridge/library", get(handle_library))
            .route("/bridge/file/{file_id}", get(handle_file))
            .route("/bridge/queue", get(handle_queue))
            .route("/bridge/queue/{push_id}/ack", post(handle_queue_ack))
            .with_state(state);

        // Spawn Axum HTTP server
        let mgr_http = Arc::clone(self);
        tokio::spawn(async move {
            let server = axum::serve(listener, router).with_graceful_shutdown(async move {
                let _ = rx.await;
            });
            if let Err(err) = server.await {
                log::warn!("Mobile bridge HTTP server error: {err}");
            }
            mgr_http.running.store(false, Ordering::SeqCst);
        });

        // Spawn UDP LAN discovery responder/broadcaster
        let mgr_udp = Arc::clone(self);
        tokio::spawn(async move {
            run_udp_discovery(mgr_udp).await;
        });

        log::info!(
            "Cinesoft Mobile Bridge listening on http://{}:{}",
            Self::local_lan_ip(),
            port
        );
        Ok(self.get_status())
    }

    pub fn stop(&self) -> BridgeStatus {
        {
            let mut cfg = self.config.write().unwrap_or_else(|e| e.into_inner());
            cfg.enabled = false;
            save_config(&self.config_path, &cfg);
        }
        if let Some(tx) = self
            .shutdown_tx
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .take()
        {
            let _ = tx.send(());
        }
        {
            let mut guard = self
                .pairing_expires_at
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            *guard = None;
        }
        self.running.store(false, Ordering::SeqCst);
        self.get_status()
    }

    pub fn should_autostart(&self) -> bool {
        self.config
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .enabled
    }

    fn authenticate_device(&self, headers: &HeaderMap, query: &TokenQuery) -> Option<String> {
        let candidate = headers
            .get("x-bridge-token")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .or(query.token.as_deref().map(str::trim))?;

        if candidate.is_empty() {
            return None;
        }
        let valid = self
            .config
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .paired_devices
            .iter()
            .any(|d| constant_time_eq(d.token.as_bytes(), candidate.as_bytes()));
        if !valid {
            return None;
        }
        self.device_last_seen
            .write()
            .unwrap_or_else(|e| e.into_inner())
            .insert(candidate.to_string(), now_secs());
        Some(Self::device_id_for_token(candidate))
    }

    fn verify_token(&self, headers: &HeaderMap, query: &TokenQuery) -> bool {
        self.authenticate_device(headers, query).is_some()
    }

    fn register_file(&self, path: &Path) -> String {
        let canonical = path.to_string_lossy().to_string();
        let id = stable_file_id(&canonical);
        self.file_registry
            .write()
            .unwrap_or_else(|e| e.into_inner())
            .insert(id.clone(), path.to_path_buf());
        id
    }

    fn build_file_entry(
        &self,
        path_str: &str,
        file_name: String,
        size: u64,
        season: Option<u32>,
        episode: Option<u32>,
    ) -> Option<BridgeFileEntry> {
        let path = PathBuf::from(path_str);
        if !path.is_file() {
            return None;
        }
        let actual_size = fs::metadata(&path).map(|m| m.len()).unwrap_or(size);
        let file_id = self.register_file(&path);
        let subtitles = self.discover_sibling_subtitles(&path);

        Some(BridgeFileEntry {
            file_id,
            file_name,
            size: actual_size,
            season,
            episode,
            subtitles,
        })
    }

    fn discover_sibling_subtitles(&self, video_path: &Path) -> Vec<BridgeSubtitleEntry> {
        let Some(parent) = video_path.parent() else {
            return Vec::new();
        };
        let stem = video_path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_lowercase();

        let mut subs = Vec::new();
        let mut scan_dir = |dir: &Path, require_stem: bool| {
            let Ok(entries) = fs::read_dir(dir) else {
                return;
            };
            for entry in entries.flatten() {
                let p = entry.path();
                if !p.is_file() {
                    continue;
                }
                let ext = p
                    .extension()
                    .and_then(|e| e.to_str())
                    .unwrap_or("")
                    .to_lowercase();
                if !matches!(ext.as_str(), "srt" | "ass" | "ssa" | "vtt") {
                    continue;
                }
                let fname = p
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("")
                    .to_string();
                if require_stem && !fname.to_lowercase().starts_with(&stem) {
                    continue;
                }
                let size = fs::metadata(&p).map(|m| m.len()).unwrap_or(0);
                let fid = self.register_file(&p);
                subs.push(BridgeSubtitleEntry {
                    file_id: fid,
                    file_name: fname,
                    size,
                });
            }
        };

        scan_dir(parent, true);
        for sub_dir_name in ["Subs", "subs", "Subtitles", "subtitles"] {
            let sub_dir = parent.join(sub_dir_name);
            if sub_dir.is_dir() {
                scan_dir(&sub_dir, false);
            }
        }
        subs
    }

    pub async fn get_bridge_library(&self) -> Result<Vec<BridgeLibraryItem>, String> {
        let items = self.torrent_engine.library_list(&self.http_client, None).await?;
        let mut out = Vec::with_capacity(items.len());
        for item in items {
            let mut files = Vec::new();
            for f in item.files {
                if let Some(entry) =
                    self.build_file_entry(&f.path, f.file_name, f.size, f.season, f.episode)
                {
                    files.push(entry);
                }
            }
            if files.is_empty() {
                continue;
            }
            out.push(BridgeLibraryItem {
                id: item.id,
                title: item.title,
                media_type: item.media_type,
                poster_url: item.poster_url,
                total_size: item.total_size,
                tmdb_id: item.tmdb_id,
                added_at: item.added_at,
                files,
            });
        }
        Ok(out)
    }

    fn is_allowed_push_video(&self, raw_path: &str, allowed_roots: &[PathBuf]) -> Option<PathBuf> {
        let path = PathBuf::from(raw_path);
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.to_ascii_lowercase())?;
        if !ALLOWED_BRIDGE_VIDEO_EXTS.contains(&ext.as_str()) {
            return None;
        }
        let canonical = fs::canonicalize(&path).ok()?;
        if !canonical.is_file() {
            return None;
        }
        let within_root = allowed_roots.iter().any(|root| canonical.starts_with(root));
        if !within_root {
            return None;
        }
        Some(canonical)
    }

    fn prune_push_queue(queue: &mut Vec<BridgePushJob>, now: u64) {
        queue.retain(|j| now.saturating_sub(j.created_at) <= PUSH_QUEUE_TTL_SECS);
        if queue.len() > PUSH_QUEUE_MAX_JOBS {
            let excess = queue.len() - PUSH_QUEUE_MAX_JOBS;
            queue.drain(0..excess);
        }
    }

    /// Queues a local media item (1+ video files + sibling subtitles) to be pulled by Android.
    pub fn push_files_to_mobile(
        &self,
        title: String,
        media_type: String,
        file_paths: Vec<String>,
        target_device_id: Option<String>,
    ) -> Result<BridgePushJob, String> {
        let allowed_roots = self.torrent_engine.allowed_media_roots();
        let mut files = Vec::new();
        for fp in file_paths {
            let Some(canonical) = self.is_allowed_push_video(&fp, &allowed_roots) else {
                log::warn!("Rejected unauthorized or non-video bridge push path: {fp}");
                continue;
            };
            let fname = canonical
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("video.mkv")
                .to_string();
            let canon_str = canonical.to_string_lossy().to_string();
            if let Some(entry) = self.build_file_entry(&canon_str, fname, 0, None, None) {
                files.push(entry);
            }
        }
        if files.is_empty() {
            return Err("Gönderilecek geçerli video dosyası bulunamadı.".to_string());
        }

        let target = target_device_id
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let now = now_secs();
        let job = BridgePushJob {
            push_id: format!("push_{now}_{}", generate_hex(4)),
            title,
            media_type,
            created_at: now,
            files,
            target_device_id: target,
        };

        {
            let mut q = self.push_queue.write().unwrap_or_else(|e| e.into_inner());
            Self::prune_push_queue(&mut q, now);
            q.push(job.clone());
        }
        Ok(job)
    }
}

// -----------------------------------------------------------------------------
// HTTP Handlers
// -----------------------------------------------------------------------------

async fn handle_ping(State(state): State<BridgeHttpState>) -> impl IntoResponse {
    let status = state.manager.get_status();
    Json(serde_json::json!({
        "app": "cinesoft-bridge",
        "version": "1",
        "pc_name": status.pc_name,
        "ip": status.ip,
        "port": status.port,
    }))
}

async fn handle_pair(
    State(state): State<BridgeHttpState>,
    Json(payload): Json<PairRequest>,
) -> Response {
    let now = now_secs();

    // Reject pairing attempts unless a short-lived pairing window is currently active
    {
        let mut window = state
            .manager
            .pairing_expires_at
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let active = match *window {
            Some(until) if now < until => true,
            Some(_) => {
                *window = None;
                false
            }
            None => false,
        };
        if !active {
            return (
                StatusCode::FORBIDDEN,
                Json(serde_json::json!({ "error": "pairing_closed" })),
            )
                .into_response();
        }
    }

    // Check brute-force lockout before validating PIN
    {
        let mut limiter = state
            .manager
            .pair_limiter
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        if let Some(until) = limiter.locked_until {
            if now < until {
                let retry_after = until.saturating_sub(now);
                return (
                    StatusCode::TOO_MANY_REQUESTS,
                    Json(serde_json::json!({
                        "error": "too_many_attempts",
                        "retry_after": retry_after,
                    })),
                )
                    .into_response();
            }
            limiter.locked_until = None;
            limiter.failed_attempts = 0;
        }
    }

    let pin_ok = {
        let cfg = state
            .manager
            .config
            .read()
            .unwrap_or_else(|e| e.into_inner());
        constant_time_eq(payload.pin.trim().as_bytes(), cfg.pin.as_bytes())
    };

    if !pin_ok {
        {
            let mut limiter = state
                .manager
                .pair_limiter
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            limiter.failed_attempts = limiter.failed_attempts.saturating_add(1);
            if limiter.failed_attempts >= PAIR_MAX_FAILED_ATTEMPTS {
                limiter.locked_until = Some(now_secs().saturating_add(PAIR_LOCKOUT_SECS));
                limiter.failed_attempts = 0;
            }
        }
        tokio::time::sleep(Duration::from_millis(PAIR_FAILURE_DELAY_MS)).await;
        return (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": "invalid_pin" })),
        )
            .into_response();
    }

    // Valid PIN: reset rate limiter
    {
        let mut limiter = state
            .manager
            .pair_limiter
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        limiter.failed_attempts = 0;
        limiter.locked_until = None;
    }

    let token = generate_hex(24);
    let device_name = payload
        .device_name
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Android Device".to_string());

    let port = {
        let mut cfg = state
            .manager
            .config
            .write()
            .unwrap_or_else(|e| e.into_inner());
        let mut seen = state
            .manager
            .device_last_seen
            .write()
            .unwrap_or_else(|e| e.into_inner());

        // Deduplicate: replace any previous entry with the same device name
        let name_lower = device_name.to_lowercase();
        cfg.paired_devices.retain(|d| {
            if d.name.to_lowercase() == name_lower {
                seen.remove(&d.token);
                false
            } else {
                true
            }
        });

        let ts = now_secs();
        cfg.paired_devices.push(PairedDevice {
            name: device_name,
            token: token.clone(),
            paired_at: ts,
        });
        // Rotate PIN and close pairing window after successful pairing (single-use PIN)
        cfg.pin = generate_pin();
        save_config(&state.manager.config_path, &cfg);
        seen.insert(token.clone(), ts);
        cfg.port
    };
    {
        let mut window = state
            .manager
            .pairing_expires_at
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        *window = None;
    }

    Json(PairResponse {
        token,
        pc_name: BridgeManager::pc_name(),
        port,
    })
    .into_response()
}

async fn handle_unpair(
    State(state): State<BridgeHttpState>,
    headers: HeaderMap,
    Query(query): Query<TokenQuery>,
) -> Response {
    let candidate = headers
        .get("x-bridge-token")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .or(query.token.as_deref().map(str::trim));

    if let Some(token) = candidate {
        if !token.is_empty() {
            let mut cfg = state
                .manager
                .config
                .write()
                .unwrap_or_else(|e| e.into_inner());
            let before = cfg.paired_devices.len();
            cfg.paired_devices
                .retain(|d| !constant_time_eq(d.token.as_bytes(), token.as_bytes()));
            if cfg.paired_devices.len() != before {
                save_config(&state.manager.config_path, &cfg);
            }
            state
                .manager
                .device_last_seen
                .write()
                .unwrap_or_else(|e| e.into_inner())
                .remove(token);
        }
    }
    Json(serde_json::json!({ "ok": true })).into_response()
}

async fn handle_library(
    State(state): State<BridgeHttpState>,
    headers: HeaderMap,
    Query(query): Query<TokenQuery>,
) -> Response {
    if !state.manager.verify_token(&headers, &query) {
        return (StatusCode::UNAUTHORIZED, "unauthorized").into_response();
    }
    match state.manager.get_bridge_library().await {
        Ok(items) => Json(serde_json::json!({ "items": items })).into_response(),
        Err(err) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": err })),
        )
            .into_response(),
    }
}

async fn handle_queue(
    State(state): State<BridgeHttpState>,
    headers: HeaderMap,
    Query(query): Query<TokenQuery>,
) -> Response {
    let Some(device_id) = state.manager.authenticate_device(&headers, &query) else {
        return (StatusCode::UNAUTHORIZED, "unauthorized").into_response();
    };
    let jobs: Vec<BridgePushJob> = {
        let mut q = state
            .manager
            .push_queue
            .write()
            .unwrap_or_else(|e| e.into_inner());
        BridgeManager::prune_push_queue(&mut q, now_secs());
        q.iter()
            .filter(|j| {
                j.target_device_id.is_none() || j.target_device_id.as_deref() == Some(&device_id)
            })
            .cloned()
            .collect()
    };
    Json(serde_json::json!({ "jobs": jobs })).into_response()
}

async fn handle_queue_ack(
    State(state): State<BridgeHttpState>,
    headers: HeaderMap,
    Query(query): Query<TokenQuery>,
    AxumPath(push_id): AxumPath<String>,
) -> Response {
    let Some(device_id) = state.manager.authenticate_device(&headers, &query) else {
        return (StatusCode::UNAUTHORIZED, "unauthorized").into_response();
    };
    let mut q = state
        .manager
        .push_queue
        .write()
        .unwrap_or_else(|e| e.into_inner());
    q.retain(|j| {
        if j.push_id != push_id {
            return true;
        }
        // Only remove if targeted to this device or untargeted
        match j.target_device_id.as_deref() {
            Some(target) => target != device_id,
            None => false,
        }
    });
    Json(serde_json::json!({ "ok": true })).into_response()
}

/// Streams a registered video or subtitle file with full HTTP Range support
/// for high-speed resumable downloads and direct Wi-Fi streaming.
async fn handle_file(
    State(state): State<BridgeHttpState>,
    headers: HeaderMap,
    Query(query): Query<TokenQuery>,
    AxumPath(file_id): AxumPath<String>,
) -> Response {
    if !state.manager.verify_token(&headers, &query) {
        return (StatusCode::UNAUTHORIZED, "unauthorized").into_response();
    }

    let path = {
        let reg = state
            .manager
            .file_registry
            .read()
            .unwrap_or_else(|e| e.into_inner());
        reg.get(&file_id).cloned()
    };

    let Some(file_path) = path else {
        return (StatusCode::NOT_FOUND, "file not found").into_response();
    };

    let Ok(mut file) = File::open(&file_path).await else {
        return (StatusCode::NOT_FOUND, "cannot open file").into_response();
    };
    let Ok(meta) = file.metadata().await else {
        return (StatusCode::INTERNAL_SERVER_ERROR, "metadata error").into_response();
    };
    let total_len = meta.len();

    let content_type = guess_content_type(&file_path);

    // Parse optional Range header: "bytes=start-end"
    if let Some(range_val) = headers.get(header::RANGE).and_then(|v| v.to_str().ok()) {
        if let Some((start, end)) = parse_byte_range(range_val, total_len) {
            let chunk_len = end - start + 1;
            if file.seek(SeekFrom::Start(start)).await.is_err() {
                return (StatusCode::RANGE_NOT_SATISFIABLE, "seek failed").into_response();
            }
            let limited = file.take(chunk_len);
            let stream = ReaderStream::with_capacity(limited, 256 * 1024);
            let body = Body::from_stream(stream);

            let mut resp = Response::new(body);
            *resp.status_mut() = StatusCode::PARTIAL_CONTENT;
            let h = resp.headers_mut();
            h.insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
            h.insert(header::ACCEPT_RANGES, HeaderValue::from_static("bytes"));
            if let Ok(v) = HeaderValue::from_str(&chunk_len.to_string()) {
                h.insert(header::CONTENT_LENGTH, v);
            }
            if let Ok(v) = HeaderValue::from_str(&format!("bytes {start}-{end}/{total_len}")) {
                h.insert(header::CONTENT_RANGE, v);
            }
            return resp;
        }
    }

    let stream = ReaderStream::with_capacity(file, 256 * 1024);
    let body = Body::from_stream(stream);
    let mut resp = Response::new(body);
    *resp.status_mut() = StatusCode::OK;
    let h = resp.headers_mut();
    h.insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
    h.insert(header::ACCEPT_RANGES, HeaderValue::from_static("bytes"));
    if let Ok(v) = HeaderValue::from_str(&total_len.to_string()) {
        h.insert(header::CONTENT_LENGTH, v);
    }
    resp
}

// -----------------------------------------------------------------------------
// UDP LAN Discovery
// -----------------------------------------------------------------------------

async fn run_udp_discovery(manager: Arc<BridgeManager>) {
    let Ok(socket) = UdpSocket::bind(format!("0.0.0.0:{BRIDGE_DISCOVERY_PORT}")).await else {
        log::warn!("Bridge UDP discovery could not bind port {BRIDGE_DISCOVERY_PORT}");
        return;
    };
    let _ = socket.set_broadcast(true);

    let mut buf = [0u8; 512];
    let mut interval = tokio::time::interval(Duration::from_secs(3));

    while manager.running.load(Ordering::SeqCst) {
        let status = manager.get_status();
        let payload = serde_json::json!({
            "app": "cinesoft-bridge",
            "version": "1",
            "pc_name": status.pc_name,
            "ip": status.ip,
            "port": status.port,
        })
        .to_string();

        tokio::select! {
            _ = interval.tick() => {
                let _ = socket.send_to(payload.as_bytes(), format!("255.255.255.255:{BRIDGE_DISCOVERY_PORT}")).await;
            }
            res = socket.recv_from(&mut buf) => {
                if let Ok((len, peer)) = res {
                    let msg = String::from_utf8_lossy(&buf[..len]);
                    if msg.contains("CINESOFT_DISCOVER") {
                        let _ = socket.send_to(payload.as_bytes(), peer).await;
                    }
                }
            }
        }
    }
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

fn parse_byte_range(header_val: &str, total_len: u64) -> Option<(u64, u64)> {
    if total_len == 0 {
        return None;
    }
    let raw = header_val.strip_prefix("bytes=")?.split(',').next()?.trim();
    let (start_str, end_str) = raw.split_once('-')?;
    let start = if start_str.is_empty() {
        let suffix: u64 = end_str.parse().ok()?;
        total_len.saturating_sub(suffix)
    } else {
        start_str.parse().ok()?
    };
    let end = if end_str.is_empty() {
        total_len - 1
    } else {
        end_str.parse::<u64>().ok()?.min(total_len - 1)
    };
    if start > end || start >= total_len {
        return None;
    }
    Some((start, end))
}

fn guess_content_type(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase()
        .as_str()
    {
        "mp4" | "m4v" => "video/mp4",
        "mkv" => "video/x-matroska",
        "webm" => "video/webm",
        "avi" => "video/x-msvideo",
        "srt" => "application/x-subrip; charset=utf-8",
        "vtt" => "text/vtt; charset=utf-8",
        "ass" | "ssa" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

fn stable_file_id(input: &str) -> String {
    // 64-bit FNV-1a hash formatted as 16 hex chars
    let mut hash: u64 = 0xcbf29ce484222325;
    for b in input.as_bytes() {
        hash ^= *b as u64;
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("{hash:016x}")
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn generate_hex(byte_len: usize) -> String {
    let mut bytes = vec![0u8; byte_len];
    getrandom::fill(&mut bytes).expect("OS CSPRNG unavailable");
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn generate_pin() -> String {
    let mut bytes = [0u8; 4];
    getrandom::fill(&mut bytes).expect("OS CSPRNG unavailable");
    let num = u32::from_le_bytes(bytes) % 1_000_000;
    format!("{num:06}")
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn load_config(path: &Path) -> BridgePersistedConfig {
    if let Ok(text) = fs::read_to_string(path) {
        if let Ok(cfg) = serde_json::from_str::<BridgePersistedConfig>(&text) {
            return cfg;
        }
    }
    BridgePersistedConfig::default()
}

fn save_config(path: &Path, cfg: &BridgePersistedConfig) {
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(text) = serde_json::to_string_pretty(cfg) {
        let _ = fs::write(path, text);
    }
}
