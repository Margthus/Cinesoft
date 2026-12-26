//! Isolated BitTorrent streaming engine for Cinesoft.
//!
//! This module is intentionally decoupled from `torrent.rs` (the persistent
//! download manager). It manages its own ephemeral `librqbit::Session` backed
//! by a temporary cache directory and exposes a loopback-only HTTP server with
//! `206 Partial Content` byte-range streaming for embedded playback (`libmpv`).

use std::{
    collections::HashSet,
    fs,
    io::SeekFrom,
    net::SocketAddr,
    path::{Path, PathBuf},
    sync::{
        Arc, RwLock,
        atomic::{AtomicU64, Ordering},
    },
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use axum::{
    Router,
    body::Body,
    extract::{Path as AxumPath, State},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    response::IntoResponse,
    routing::get,
};
use librqbit::{
    AddTorrent, AddTorrentOptions, AddTorrentResponse, DhtSessionConfig, ManagedTorrent, Session,
    SessionOptions, TorrentStatsState, api::TorrentIdOrHash,
};
use serde::{Deserialize, Serialize};
use tokio::{
    io::{AsyncRead, AsyncReadExt, AsyncSeekExt},
    net::TcpListener,
    sync::{Mutex, OnceCell},
};
use tokio_util::io::ReaderStream;

const STREAM_METADATA_TIMEOUT_SECS: u64 = 45;
const STREAM_CHUNK_CAPACITY: usize = 64 * 1024;

const DEFAULT_STREAM_TRACKERS: &[&str] = &[
    "udp://tracker.opentrackr.org:1337/announce",
    "udp://open.stealth.si:80/announce",
    "udp://tracker.torrent.eu.org:451/announce",
    "udp://exodus.desync.com:6969/announce",
    "udp://tracker.moeking.me:6969/announce",
    "udp://explodie.org:6969/announce",
];

const VIDEO_EXTENSIONS: &[&str] = &[
    "mkv", "mp4", "webm", "avi", "mov", "m4v", "ts", "m2ts", "mpg", "mpeg", "flv", "wmv", "ogv",
];

static SESSION_TOKEN_SEQ: AtomicU64 = AtomicU64::new(1);

// ---------------------------------------------------------------------------
// Public DTOs (returned to frontend via Tauri commands)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamFileInfo {
    pub idx: usize,
    pub path: String,
    pub name: String,
    pub size: u64,
    pub is_video: bool,
    pub mime_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamInspectResult {
    pub info_hash: String,
    pub name: String,
    pub total_bytes: u64,
    pub files: Vec<StreamFileInfo>,
    pub recommended_file_idx: Option<usize>,
    pub magnet: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamSessionInfo {
    pub session_token: String,
    pub stream_url: String,
    pub info_hash: String,
    pub torrent_name: String,
    pub file_idx: usize,
    pub file_name: String,
    pub file_path: String,
    pub file_size: u64,
    pub mime_type: String,
    pub files: Vec<StreamFileInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StreamStatus {
    pub active: bool,
    pub session_token: Option<String>,
    pub stream_url: Option<String>,
    pub info_hash: Option<String>,
    pub torrent_name: Option<String>,
    pub file_idx: Option<usize>,
    pub file_name: Option<String>,
    pub file_path: Option<String>,
    pub file_size: u64,
    pub downloaded_bytes: u64,
    pub progress_percent: f64,
    pub download_speed_bytes: u64,
    pub upload_speed_bytes: u64,
    pub peers_live: u32,
    pub peers_seen: u32,
    pub state: String,
    pub is_live: bool,
    pub error: Option<String>,
}

impl StreamStatus {
    fn inactive() -> Self {
        Self {
            active: false,
            session_token: None,
            stream_url: None,
            info_hash: None,
            torrent_name: None,
            file_idx: None,
            file_name: None,
            file_path: None,
            file_size: 0,
            downloaded_bytes: 0,
            progress_percent: 0.0,
            download_speed_bytes: 0,
            upload_speed_bytes: 0,
            peers_live: 0,
            peers_seen: 0,
            state: "idle".to_string(),
            is_live: false,
            error: None,
        }
    }
}

// ---------------------------------------------------------------------------
// Internal State
// ---------------------------------------------------------------------------

#[derive(Clone)]
struct ActiveStream {
    token: String,
    torrent_id: usize,
    handle: Arc<ManagedTorrent>,
    info_hash: String,
    torrent_name: String,
    file_idx: usize,
    file_name: String,
    file_path: String,
    file_size: u64,
    mime_type: String,
    files: Vec<StreamFileInfo>,
    stream_url: String,
}

#[derive(Clone)]
struct HttpServerState {
    active: Arc<RwLock<Option<ActiveStream>>>,
}

pub struct StreamEngine {
    cache_dir: PathBuf,
    session: OnceCell<Arc<Session>>,
    server_addr: OnceCell<SocketAddr>,
    active: Arc<RwLock<Option<ActiveStream>>>,
    op_lock: Mutex<()>,
}

impl StreamEngine {
    pub fn new(app_data_dir: PathBuf) -> Self {
        let cache_dir = app_data_dir.join("stream_cache");
        // Clean up any leftover cache from a previous crash/unclean shutdown.
        cleanup_dir_contents(&cache_dir);
        let _ = fs::create_dir_all(&cache_dir);

        Self {
            cache_dir,
            session: OnceCell::new(),
            server_addr: OnceCell::new(),
            active: Arc::new(RwLock::new(None)),
            op_lock: Mutex::new(()),
        }
    }

    async fn get_session(&self) -> Result<Arc<Session>, String> {
        let session = self
            .session
            .get_or_try_init(|| async {
                fs::create_dir_all(&self.cache_dir).map_err(|e| {
                    format!(
                        "Failed to create stream cache directory '{}': {e}",
                        self.cache_dir.display()
                    )
                })?;

                // Ephemeral session: no persistence, no fastresume, no incoming listener,
                // and non-persistent DHT (random UDP port) so it never conflicts with
                // the download manager's persisted DHT port or state.
                let opts = SessionOptions {
                    dht: Some(DhtSessionConfig {
                        bootstrap_addrs: None,
                        port: None,
                        persistence: None,
                    }),
                    disable_trackers: false,
                    disable_local_service_discovery: false,
                    persistence: None,
                    fastresume: false,
                    listen: None,
                    ..Default::default()
                };

                Session::new_with_opts(self.cache_dir.clone(), opts)
                    .await
                    .map_err(|e| format!("Failed to initialize stream session: {e:#}"))
            })
            .await?;

        Ok(Arc::clone(session))
    }

    async fn ensure_http_server(&self) -> Result<SocketAddr, String> {
        let addr = self
            .server_addr
            .get_or_try_init(|| async {
                let listener = TcpListener::bind("127.0.0.1:0")
                    .await
                    .map_err(|e| format!("Failed to bind local stream server: {e}"))?;
                let local_addr = listener
                    .local_addr()
                    .map_err(|e| format!("Failed to read local stream server address: {e}"))?;

                let state = HttpServerState {
                    active: Arc::clone(&self.active),
                };

                let router = Router::new()
                    .route(
                        "/stream/{token}/{file_id}/{filename}",
                        get(handle_stream_request).head(handle_stream_request),
                    )
                    .route(
                        "/stream/{token}/{file_id}",
                        get(handle_stream_request).head(handle_stream_request),
                    )
                    .with_state(state);

                tokio::spawn(async move {
                    if let Err(err) = axum::serve(listener, router).await {
                        log::error!("Local stream HTTP server exited with error: {err}");
                    }
                });

                log::info!("Cinesoft local stream HTTP server listening on http://{local_addr}");
                Ok::<SocketAddr, String>(local_addr)
            })
            .await?;

        Ok(*addr)
    }

    /// Inspect a magnet link or info hash for streamable video files without
    /// touching the download manager.
    pub async fn inspect_magnet(
        &self,
        magnet_or_hash: &str,
        display_name: Option<&str>,
        sources: &[String],
    ) -> Result<StreamInspectResult, String> {
        let magnet = build_stream_magnet(magnet_or_hash, display_name, sources)?;
        let session = self.get_session().await?;

        let opts = AddTorrentOptions {
            list_only: true,
            ..Default::default()
        };

        let add_fut = session.add_torrent(AddTorrent::from_url(&magnet), Some(opts));
        let response =
            tokio::time::timeout(Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS), add_fut)
                .await
                .map_err(|_| {
                    format!(
                        "Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while fetching stream metadata."
                    )
                })?
                .map_err(|e| format!("Failed to inspect stream torrent: {e:#}"))?;

        let list_only = match response {
            AddTorrentResponse::ListOnly(resp) => resp,
            _ => return Err("Unexpected response while inspecting stream torrent.".to_string()),
        };

        let info_hash = list_only.info_hash.as_string();
        let name = list_only
            .info
            .name()
            .map(|n| n.to_string())
            .filter(|s| !s.trim().is_empty())
            .or_else(|| display_name.map(|s| s.to_string()))
            .unwrap_or_else(|| info_hash.clone());

        let mut files = Vec::new();
        let mut total_bytes = 0u64;

        for (idx, details) in list_only.info.iter_file_details().enumerate() {
            let rel_path = details.filename.to_string();
            let file_name = extract_file_name(&rel_path);
            let size = details.len;
            total_bytes = total_bytes.saturating_add(size);

            files.push(StreamFileInfo {
                idx,
                path: rel_path,
                name: file_name.clone(),
                size,
                is_video: is_video_filename(&file_name),
                mime_type: detect_video_mime(&file_name).to_string(),
            });
        }

        let recommended_file_idx = pick_default_video_file(&files);

        Ok(StreamInspectResult {
            info_hash,
            name,
            total_bytes,
            files,
            recommended_file_idx,
            magnet,
        })
    }

    /// Start streaming a torrent file over localhost HTTP.
    /// Automatically stops and cleans up any previously active stream.
    pub async fn start_stream(
        &self,
        magnet_or_hash: &str,
        display_name: Option<&str>,
        sources: &[String],
        requested_file_idx: Option<usize>,
    ) -> Result<StreamSessionInfo, String> {
        let _guard = self.op_lock.lock().await;

        let magnet = build_stream_magnet(magnet_or_hash, display_name, sources)?;
        let addr = self.ensure_http_server().await?;
        let session = self.get_session().await?;

        // Cleanly stop any existing stream before starting a new one.
        self.stop_active_locked(&session).await;

        // First inspect metadata (list_only) so we can pick the exact video file
        // before downloading any bytes to disk.
        let list_opts = AddTorrentOptions {
            list_only: true,
            ..Default::default()
        };
        let inspect_fut = session.add_torrent(AddTorrent::from_url(&magnet), Some(list_opts));
        let inspect_resp = tokio::time::timeout(
            Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
            inspect_fut,
        )
        .await
        .map_err(|_| {
            format!(
                "Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while resolving torrent metadata."
            )
        })?
        .map_err(|e| format!("Failed to resolve stream metadata: {e:#}"))?;

        let list_only = match inspect_resp {
            AddTorrentResponse::ListOnly(resp) => resp,
            _ => return Err("Unexpected metadata response while starting stream.".to_string()),
        };

        let mut files = Vec::new();
        for (idx, details) in list_only.info.iter_file_details().enumerate() {
            let rel_path = details.filename.to_string();
            let file_name = extract_file_name(&rel_path);
            files.push(StreamFileInfo {
                idx,
                path: rel_path,
                name: file_name.clone(),
                size: details.len,
                is_video: is_video_filename(&file_name),
                mime_type: detect_video_mime(&file_name).to_string(),
            });
        }

        if files.is_empty() {
            return Err("Torrent contains no files to stream.".to_string());
        }

        let selected_idx = match requested_file_idx {
            Some(idx) if idx < files.len() => idx,
            _ => pick_default_video_file(&files)
                .ok_or_else(|| "No playable file found in torrent.".to_string())?,
        };

        let token = next_session_token();
        let sub_folder = format!("s_{token}");

        let add_opts = AddTorrentOptions {
            overwrite: true,
            only_files: Some(vec![selected_idx]),
            sub_folder: Some(sub_folder),
            ..Default::default()
        };

        let add_fut = session.add_torrent(AddTorrent::from_url(&magnet), Some(add_opts));
        let added = tokio::time::timeout(
            Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
            add_fut,
        )
        .await
        .map_err(|_| {
            format!("Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while starting stream.")
        })?
        .map_err(|e| format!("Failed to add stream torrent: {e:#}"))?;

        let (torrent_id, handle) = match added {
            AddTorrentResponse::Added(id, h) | AddTorrentResponse::AlreadyManaged(id, h) => (id, h),
            AddTorrentResponse::ListOnly(_) => {
                return Err("Torrent was unexpectedly added in list-only mode.".to_string());
            }
        };

        // Ensure metadata is ready on the managed torrent handle before returning the URL.
        tokio::time::timeout(
            Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
            handle.wait_until_initialized(),
        )
        .await
        .map_err(|_| "Timed out while initializing stream torrent.".to_string())?
        .map_err(|e| format!("Stream torrent initialization failed: {e:#}"))?;

        // Extract authoritative metadata from the live handle.
        let ih = handle.info_hash().as_string();
        let (info_hash, torrent_name, live_files) = handle
            .with_metadata(|meta| {
                let tname = meta
                    .info
                    .name()
                    .map(|s| s.to_string())
                    .filter(|s| !s.trim().is_empty())
                    .or_else(|| display_name.map(|s| s.to_string()))
                    .unwrap_or_else(|| ih.clone());

                let mut parsed = Vec::with_capacity(meta.file_infos.len());
                for (idx, fi) in meta.file_infos.iter().enumerate() {
                    let rel_path = fi.relative_filename.to_string_lossy().into_owned();
                    let fname = extract_file_name(&rel_path);
                    parsed.push(StreamFileInfo {
                        idx,
                        path: rel_path,
                        name: fname.clone(),
                        size: fi.len,
                        is_video: is_video_filename(&fname),
                        mime_type: detect_video_mime(&fname).to_string(),
                    });
                }
                (ih.clone(), tname, parsed)
            })
            .map_err(|e| format!("Failed to read initialized stream metadata: {e:#}"))?;

        let final_files = if live_files.is_empty() {
            files
        } else {
            live_files
        };

        let chosen = final_files
            .get(selected_idx)
            .cloned()
            .ok_or_else(|| format!("Selected file index {selected_idx} is out of range."))?;

        let stream_url = build_stream_url(addr, &token, chosen.idx, &chosen.name);

        let active = ActiveStream {
            token: token.clone(),
            torrent_id,
            handle,
            info_hash: info_hash.clone(),
            torrent_name: torrent_name.clone(),
            file_idx: chosen.idx,
            file_name: chosen.name.clone(),
            file_path: chosen.path.clone(),
            file_size: chosen.size,
            mime_type: chosen.mime_type.clone(),
            files: final_files.clone(),
            stream_url: stream_url.clone(),
        };

        {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            *slot = Some(active);
        }

        log::info!(
            "Started torrent stream: '{}' (file #{}: '{}', {} bytes) -> {}",
            torrent_name,
            chosen.idx,
            chosen.name,
            chosen.size,
            stream_url
        );

        Ok(StreamSessionInfo {
            session_token: token,
            stream_url,
            info_hash,
            torrent_name,
            file_idx: chosen.idx,
            file_name: chosen.name,
            file_path: chosen.path,
            file_size: chosen.size,
            mime_type: chosen.mime_type,
            files: final_files,
        })
    }

    /// Switch to another file inside the currently active torrent (e.g. next episode
    /// in a season pack) without re-fetching metadata.
    pub async fn switch_file(&self, new_file_idx: usize) -> Result<StreamSessionInfo, String> {
        let _guard = self.op_lock.lock().await;

        let addr = self.ensure_http_server().await?;
        let session = self.get_session().await?;

        let current = {
            let slot = self.active.read().unwrap_or_else(|e| e.into_inner());
            slot.clone()
        }
        .ok_or_else(|| "No active stream session.".to_string())?;

        let chosen = current
            .files
            .get(new_file_idx)
            .cloned()
            .ok_or_else(|| format!("File index {new_file_idx} is out of range."))?;

        let mut only = HashSet::new();
        only.insert(new_file_idx);

        session
            .update_only_files(&current.handle, &only)
            .await
            .map_err(|e| format!("Failed to switch stream file: {e:#}"))?;

        let new_token = next_session_token();
        let new_url = build_stream_url(addr, &new_token, chosen.idx, &chosen.name);

        let updated = ActiveStream {
            token: new_token.clone(),
            torrent_id: current.torrent_id,
            handle: current.handle,
            info_hash: current.info_hash.clone(),
            torrent_name: current.torrent_name.clone(),
            file_idx: chosen.idx,
            file_name: chosen.name.clone(),
            file_path: chosen.path.clone(),
            file_size: chosen.size,
            mime_type: chosen.mime_type.clone(),
            files: current.files.clone(),
            stream_url: new_url.clone(),
        };

        {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            *slot = Some(updated);
        }

        Ok(StreamSessionInfo {
            session_token: new_token,
            stream_url: new_url,
            info_hash: current.info_hash,
            torrent_name: current.torrent_name,
            file_idx: chosen.idx,
            file_name: chosen.name,
            file_path: chosen.path,
            file_size: chosen.size,
            mime_type: chosen.mime_type,
            files: current.files,
        })
    }

    /// Return live telemetry for the active stream (used by the player HUD).
    pub fn get_status(&self) -> StreamStatus {
        let current = {
            let slot = self.active.read().unwrap_or_else(|e| e.into_inner());
            slot.clone()
        };

        let Some(active) = current else {
            return StreamStatus::inactive();
        };

        let stats = active.handle.stats();
        let downloaded_bytes = stats
            .file_progress
            .get(active.file_idx)
            .copied()
            .unwrap_or(stats.progress_bytes);

        let progress_percent = if active.file_size > 0 {
            ((downloaded_bytes as f64 / active.file_size as f64) * 100.0).clamp(0.0, 100.0)
        } else {
            0.0
        };

        let (download_speed_bytes, upload_speed_bytes, peers_live, peers_seen, is_live) =
            if let Some(live) = &stats.live {
                (
                    live.download_speed.as_bytes(),
                    live.upload_speed.as_bytes(),
                    live.snapshot.peer_stats.live,
                    live.snapshot.peer_stats.seen,
                    true,
                )
            } else {
                (0, 0, 0, 0, false)
            };

        let state = match stats.state {
            TorrentStatsState::Initializing { .. } => "initializing",
            TorrentStatsState::Live => "live",
            TorrentStatsState::Paused => "paused",
            TorrentStatsState::Error => "error",
        }
        .to_string();

        StreamStatus {
            active: true,
            session_token: Some(active.token),
            stream_url: Some(active.stream_url),
            info_hash: Some(active.info_hash),
            torrent_name: Some(active.torrent_name),
            file_idx: Some(active.file_idx),
            file_name: Some(active.file_name),
            file_path: Some(active.file_path),
            file_size: active.file_size,
            downloaded_bytes,
            progress_percent,
            download_speed_bytes,
            upload_speed_bytes,
            peers_live,
            peers_seen,
            state,
            is_live,
            error: stats.error,
        }
    }

    /// Stop the active stream and remove temporary cache files.
    pub async fn stop_stream(&self) -> Result<(), String> {
        let _guard = self.op_lock.lock().await;

        if let Some(session) = self.session.get() {
            self.stop_active_locked(session).await;
        } else {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            *slot = None;
        }

        cleanup_dir_contents(&self.cache_dir);
        Ok(())
    }

    /// Best-effort synchronous cleanup invoked on application exit.
    pub fn cleanup_on_exit(&self) {
        {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            *slot = None;
        }
        cleanup_dir_contents(&self.cache_dir);
    }

    /// Temporary directory inside `stream_cache` for downloaded stream subtitles.
    pub fn subtitle_cache_dir(&self) -> PathBuf {
        let dir = self.cache_dir.join("subs");
        let _ = fs::create_dir_all(&dir);
        dir
    }

    async fn stop_active_locked(&self, session: &Arc<Session>) {
        let prev = {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            slot.take()
        };

        if let Some(active) = prev {
            if let Err(err) = session
                .delete(TorrentIdOrHash::Id(active.torrent_id), true)
                .await
            {
                log::warn!(
                    "Failed to delete previous stream torrent #{}: {err:#}",
                    active.torrent_id
                );
            }
            cleanup_dir_contents(&self.cache_dir);
        }
    }
}

// ---------------------------------------------------------------------------
// Localhost HTTP Range Streaming Handler
// ---------------------------------------------------------------------------

#[derive(Deserialize)]
struct StreamRouteParams {
    token: String,
    file_id: usize,
    #[serde(default)]
    _filename: Option<String>,
}

async fn handle_stream_request(
    State(state): State<HttpServerState>,
    method: Method,
    AxumPath(params): AxumPath<StreamRouteParams>,
    headers: HeaderMap,
) -> impl IntoResponse {
    let active = {
        let slot = state.active.read().unwrap_or_else(|e| e.into_inner());
        slot.clone()
    };

    let Some(active) = active else {
        return (StatusCode::NOT_FOUND, "No active stream").into_response();
    };

    if active.token != params.token || active.file_idx != params.file_id {
        return (StatusCode::NOT_FOUND, "Stream session expired or invalid").into_response();
    }

    let mut file_stream = match Arc::clone(&active.handle).stream(params.file_id).await {
        Ok(s) => s,
        Err(err) => {
            log::warn!("Failed to open librqbit file stream: {err:#}");
            return (
                StatusCode::SERVICE_UNAVAILABLE,
                format!("Stream unavailable: {err}"),
            )
                .into_response();
        }
    };

    let total_len = file_stream.len();

    let mut out_headers = HeaderMap::new();
    out_headers.insert(header::ACCEPT_RANGES, HeaderValue::from_static("bytes"));
    out_headers.insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("no-store, no-cache"),
    );
    if let Ok(mime_val) = HeaderValue::from_str(&active.mime_type) {
        out_headers.insert(header::CONTENT_TYPE, mime_val);
    }

    // Handle HEAD requests cleanly so players immediately discover length & range support.
    if method == Method::HEAD {
        out_headers.insert(
            header::CONTENT_LENGTH,
            HeaderValue::from_str(&total_len.to_string()).unwrap(),
        );
        return (StatusCode::OK, out_headers, Body::empty()).into_response();
    }

    if total_len == 0 {
        out_headers.insert(header::CONTENT_LENGTH, HeaderValue::from_static("0"));
        return (StatusCode::OK, out_headers, Body::empty()).into_response();
    }

    let range_header = headers
        .get(header::RANGE)
        .and_then(|v| v.to_str().ok());

    let (status, reader): (StatusCode, Box<dyn AsyncRead + Send + Unpin>) =
        if let Some(raw_range) = range_header {
            match parse_byte_range(raw_range, total_len) {
                Some((start, end_inclusive)) => {
                    let content_len = end_inclusive - start + 1;
                    if let Err(err) = file_stream.seek(SeekFrom::Start(start)).await {
                        log::warn!("Stream seek to {start} failed: {err}");
                        return (
                            StatusCode::INTERNAL_SERVER_ERROR,
                            "Failed to seek stream",
                        )
                            .into_response();
                    }

                    out_headers.insert(
                        header::CONTENT_LENGTH,
                        HeaderValue::from_str(&content_len.to_string()).unwrap(),
                    );
                    out_headers.insert(
                        header::CONTENT_RANGE,
                        HeaderValue::from_str(&format!(
                            "bytes {start}-{end_inclusive}/{total_len}"
                        ))
                        .unwrap(),
                    );

                    (
                        StatusCode::PARTIAL_CONTENT,
                        Box::new(file_stream.take(content_len)),
                    )
                }
                None => {
                    out_headers.insert(
                        header::CONTENT_RANGE,
                        HeaderValue::from_str(&format!("bytes */{total_len}")).unwrap(),
                    );
                    return (
                        StatusCode::RANGE_NOT_SATISFIABLE,
                        out_headers,
                        Body::empty(),
                    )
                        .into_response();
                }
            }
        } else {
            out_headers.insert(
                header::CONTENT_LENGTH,
                HeaderValue::from_str(&total_len.to_string()).unwrap(),
            );
            (StatusCode::OK, Box::new(file_stream))
        };

    let body_stream = ReaderStream::with_capacity(reader, STREAM_CHUNK_CAPACITY);
    (status, out_headers, Body::from_stream(body_stream)).into_response()
}

// ---------------------------------------------------------------------------
// Pure Helper Functions (self-contained, no dependency on torrent.rs)
// ---------------------------------------------------------------------------

fn next_session_token() -> String {
    let seq = SESSION_TOKEN_SEQ.fetch_add(1, Ordering::Relaxed);
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    format!("{nanos:x}_{seq:x}")
}

fn build_stream_url(addr: SocketAddr, token: &str, file_idx: usize, file_name: &str) -> String {
    let safe_name = percent_encode_path_segment(file_name);
    format!("http://{addr}/stream/{token}/{file_idx}/{safe_name}")
}

fn percent_encode_path_segment(input: &str) -> String {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return "video.mkv".to_string();
    }
    let mut out = String::with_capacity(trimmed.len() + 16);
    for b in trimmed.as_bytes() {
        let ch = *b as char;
        if ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_' | '.' | '~') {
            out.push(ch);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn percent_encode_query(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 16);
    for b in input.as_bytes() {
        let ch = *b as char;
        if ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_' | '.' | '~') {
            out.push(ch);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

/// Parse an HTTP `Range: bytes=...` header into `(start, end_inclusive)`.
fn parse_byte_range(header_val: &str, total_len: u64) -> Option<(u64, u64)> {
    if total_len == 0 {
        return None;
    }
    let spec = header_val.trim().strip_prefix("bytes=")?;
    // Only single-range requests are supported; ignore multi-range lists by taking first or rejecting.
    if spec.contains(',') {
        return None;
    }
    let (start_str, end_str) = spec.split_once('-')?;
    let start_str = start_str.trim();
    let end_str = end_str.trim();

    if start_str.is_empty() {
        // Suffix range: bytes=-N (last N bytes)
        let suffix_len = end_str.parse::<u64>().ok()?;
        if suffix_len == 0 {
            return None;
        }
        let start = total_len.saturating_sub(suffix_len);
        Some((start, total_len - 1))
    } else {
        let start = start_str.parse::<u64>().ok()?;
        if start >= total_len {
            return None;
        }
        let end_inclusive = if end_str.is_empty() {
            total_len - 1
        } else {
            let parsed_end = end_str.parse::<u64>().ok()?;
            if parsed_end < start {
                return None;
            }
            parsed_end.min(total_len - 1)
        };
        Some((start, end_inclusive))
    }
}

fn build_stream_magnet(
    magnet_or_hash: &str,
    display_name: Option<&str>,
    sources: &[String],
) -> Result<String, String> {
    let raw = magnet_or_hash.trim();
    if raw.is_empty() {
        return Err("Empty magnet link or info hash.".to_string());
    }

    let mut magnet = if raw.to_ascii_lowercase().starts_with("magnet:?") {
        raw.to_string()
    } else {
        let is_hex_v1 = raw.len() == 40 && raw.chars().all(|c| c.is_ascii_hexdigit());
        let is_base32_v1 = raw.len() == 32
            && raw
                .chars()
                .all(|c| matches!(c.to_ascii_uppercase(), 'A'..='Z' | '2'..='7'));
        if !is_hex_v1 && !is_base32_v1 {
            return Err("Invalid magnet link or BitTorrent info hash.".to_string());
        }
        let mut url = format!("magnet:?xt=urn:btih:{}", raw.to_ascii_lowercase());
        if let Some(dn) = display_name.map(str::trim).filter(|s| !s.is_empty()) {
            url.push_str("&dn=");
            url.push_str(&percent_encode_query(dn));
        }
        url
    };

    let mut seen_trackers = HashSet::new();
    let mut append_tracker = |tr: &str| {
        let cleaned = tr.trim().strip_prefix("tracker:").unwrap_or(tr.trim()).trim();
        if cleaned.is_empty() {
            return;
        }
        let lower = cleaned.to_ascii_lowercase();
        if !(lower.starts_with("udp://")
            || lower.starts_with("http://")
            || lower.starts_with("https://")
            || lower.starts_with("ws://")
            || lower.starts_with("wss://"))
        {
            return;
        }
        if seen_trackers.insert(lower) {
            magnet.push_str("&tr=");
            magnet.push_str(&percent_encode_query(cleaned));
        }
    };

    for src in sources {
        append_tracker(src);
    }
    for tr in DEFAULT_STREAM_TRACKERS {
        append_tracker(tr);
    }

    Ok(magnet)
}

fn extract_file_name(path: &str) -> String {
    Path::new(path)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(path)
        .to_string()
}

fn is_video_filename(name: &str) -> bool {
    let ext = Path::new(name)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase());
    matches!(ext.as_deref(), Some(e) if VIDEO_EXTENSIONS.contains(&e))
}

fn is_sample_video(path_or_name: &str) -> bool {
    let lower = path_or_name.to_ascii_lowercase();
    lower.contains("sample") || lower.contains("trailer")
}

fn detect_video_mime(name: &str) -> &'static str {
    let ext = Path::new(name)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase());
    match ext.as_deref() {
        Some("mkv") => "video/x-matroska",
        Some("mp4") | Some("m4v") => "video/mp4",
        Some("webm") => "video/webm",
        Some("avi") => "video/x-msvideo",
        Some("mov") => "video/quicktime",
        Some("ts") | Some("m2ts") => "video/mp2t",
        Some("mpg") | Some("mpeg") => "video/mpeg",
        Some("flv") => "video/x-flv",
        Some("wmv") => "video/x-ms-wmv",
        Some("ogv") => "video/ogg",
        _ => "application/octet-stream",
    }
}

fn pick_default_video_file(files: &[StreamFileInfo]) -> Option<usize> {
    // 1. Prefer the largest non-sample video file.
    if let Some(best) = files
        .iter()
        .filter(|f| f.is_video && !is_sample_video(&f.path))
        .max_by_key(|f| f.size)
    {
        return Some(best.idx);
    }
    // 2. Fallback to any largest video file.
    if let Some(best) = files.iter().filter(|f| f.is_video).max_by_key(|f| f.size) {
        return Some(best.idx);
    }
    // 3. Final fallback to largest file overall.
    files.iter().max_by_key(|f| f.size).map(|f| f.idx)
}

fn cleanup_dir_contents(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            let _ = fs::remove_dir_all(&path);
        } else {
            let _ = fs::remove_file(&path);
        }
    }
}

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_byte_range_variants() {
        assert_eq!(parse_byte_range("bytes=0-99", 1000), Some((0, 99)));
        assert_eq!(parse_byte_range("bytes=500-", 1000), Some((500, 999)));
        assert_eq!(parse_byte_range("bytes=0-9999", 1000), Some((0, 999)));
        assert_eq!(parse_byte_range("bytes=-200", 1000), Some((800, 999)));
        assert_eq!(parse_byte_range("bytes=-5000", 1000), Some((0, 999)));
        assert_eq!(parse_byte_range("bytes=1000-", 1000), None);
        assert_eq!(parse_byte_range("bytes=500-400", 1000), None);
        assert_eq!(parse_byte_range("bytes=-0", 1000), None);
        assert_eq!(parse_byte_range("bytes=0-10, 20-30", 1000), None);
    }

    #[test]
    fn test_build_stream_magnet_from_hash() {
        let hash = "0123456789abcdef0123456789abcdef01234567";
        let sources = vec!["tracker:udp://custom.example:80/announce".to_string()];
        let magnet = build_stream_magnet(hash, Some("My Movie 2026"), &sources).unwrap();
        assert!(magnet.starts_with(&format!("magnet:?xt=urn:btih:{hash}")));
        assert!(magnet.contains("&dn=My%20Movie%202026"));
        assert!(magnet.contains("custom.example"));
        assert!(magnet.contains("tracker.opentrackr.org"));
    }

    #[test]
    fn test_pick_default_video_file_skips_sample() {
        let files = vec![
            StreamFileInfo {
                idx: 0,
                path: "Movie/Sample.mkv".into(),
                name: "Sample.mkv".into(),
                size: 50_000_000,
                is_video: true,
                mime_type: "video/x-matroska".into(),
            },
            StreamFileInfo {
                idx: 1,
                path: "Movie/Feature.mkv".into(),
                name: "Feature.mkv".into(),
                size: 2_000_000_000,
                is_video: true,
                mime_type: "video/x-matroska".into(),
            },
            StreamFileInfo {
                idx: 2,
                path: "Movie/readme.txt".into(),
                name: "readme.txt".into(),
                size: 1024,
                is_video: false,
                mime_type: "application/octet-stream".into(),
            },
        ];
        assert_eq!(pick_default_video_file(&files), Some(1));
    }

    #[test]
    fn test_detect_video_mime() {
        assert_eq!(detect_video_mime("episode01.MKV"), "video/x-matroska");
        assert_eq!(detect_video_mime("movie.mp4"), "video/mp4");
        assert_eq!(detect_video_mime("clip.webm"), "video/webm");
        assert_eq!(detect_video_mime("notes.txt"), "application/octet-stream");
    }
}
