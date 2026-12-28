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
    sync::{Arc, RwLock},
    time::Duration,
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
    SessionOptions, TorrentStatsState, api::TorrentIdOrHash, http_api_types::PeerStatsFilter,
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
const MIN_FREE_DISK_BYTES: u64 = 256 * 1024 * 1024; // 256 MiB minimum free space floor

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
    torrent_bytes: Vec<u8>,
    trackers: Vec<String>,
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
    expected_host: String,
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
                    expected_host: local_addr.to_string(),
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

        let (magnet, trackers) =
            build_stream_magnet_and_trackers(magnet_or_hash, display_name, sources)?;
        let addr = self.ensure_http_server().await?;
        let session = self.get_session().await?;

        // Cleanly stop any existing stream before starting a new one so old cache is freed first.
        self.stop_active_locked(&session).await;
        check_cache_disk_space(&self.cache_dir, 0)?;

        let token = next_session_token()?;
        let sub_folder = format!("s_{token}");

        // Avoid double peer metadata resolution:
        // - If `requested_file_idx` is already known (e.g. from Torrentio), add directly once.
        // - Otherwise resolve metadata once with `list_only: true`, pick the default video file,
        //   and add immediately from cached `torrent_bytes` + `seen_peers` (no second peer fetch).
        let (mut selected_idx, fallback_files, cached_torrent_bytes, torrent_id, handle) =
            if let Some(req_idx) = requested_file_idx {
                let add_opts = AddTorrentOptions {
                    overwrite: true,
                    only_files: Some(vec![req_idx]),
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
                    format!(
                        "Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while starting stream."
                    )
                })?
                .map_err(|e| format!("Failed to add stream torrent: {e:#}"))?;

                let (tid, h) = match added {
                    AddTorrentResponse::Added(id, h)
                    | AddTorrentResponse::AlreadyManaged(id, h) => (id, h),
                    AddTorrentResponse::ListOnly(_) => {
                        return Err("Torrent was unexpectedly added in list-only mode.".to_string());
                    }
                };

                (req_idx, Vec::new(), Vec::new(), tid, h)
            } else {
                let list_opts = AddTorrentOptions {
                    list_only: true,
                    ..Default::default()
                };
                let inspect_fut =
                    session.add_torrent(AddTorrent::from_url(&magnet), Some(list_opts));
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
                    _ => {
                        return Err(
                            "Unexpected metadata response while starting stream.".to_string()
                        );
                    }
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

                let picked_idx = pick_default_video_file(&files)
                    .ok_or_else(|| "No playable file found in torrent.".to_string())?;

                check_cache_disk_space(&self.cache_dir, files[picked_idx].size)?;

                let raw_bytes = list_only.torrent_bytes.to_vec();
                let add_opts = AddTorrentOptions {
                    overwrite: true,
                    only_files: Some(vec![picked_idx]),
                    sub_folder: Some(sub_folder),
                    initial_peers: (!list_only.seen_peers.is_empty())
                        .then_some(list_only.seen_peers),
                    trackers: (!trackers.is_empty()).then_some(trackers.clone()),
                    ..Default::default()
                };

                let add_source = if !raw_bytes.is_empty() {
                    AddTorrent::from_bytes(list_only.torrent_bytes)
                } else {
                    AddTorrent::from_url(&magnet)
                };

                let add_fut = session.add_torrent(add_source, Some(add_opts));
                let added = tokio::time::timeout(
                    Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
                    add_fut,
                )
                .await
                .map_err(|_| {
                    format!(
                        "Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while starting stream."
                    )
                })?
                .map_err(|e| format!("Failed to add stream torrent: {e:#}"))?;

                let (tid, h) = match added {
                    AddTorrentResponse::Added(id, h)
                    | AddTorrentResponse::AlreadyManaged(id, h) => (id, h),
                    AddTorrentResponse::ListOnly(_) => {
                        return Err("Torrent was unexpectedly added in list-only mode.".to_string());
                    }
                };

                (picked_idx, files, raw_bytes, tid, h)
            };

        // Ensure metadata is ready on the managed torrent handle before returning the URL.
        if let Err(err) = tokio::time::timeout(
            Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
            handle.wait_until_initialized(),
        )
        .await
        .map_err(|_| "Timed out while initializing stream torrent.".to_string())
        .and_then(|r| r.map_err(|e| format!("Stream torrent initialization failed: {e:#}")))
        {
            let _ = session.delete(TorrentIdOrHash::Id(torrent_id), true).await;
            cleanup_stream_subfolders(&self.cache_dir);
            return Err(err);
        }

        // Extract authoritative metadata and cached torrent bytes from the live handle.
        let ih = handle.info_hash().as_string();
        let (info_hash, torrent_name, live_files, live_torrent_bytes) = handle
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
                (ih.clone(), tname, parsed, meta.torrent_bytes.to_vec())
            })
            .map_err(|e| format!("Failed to read initialized stream metadata: {e:#}"))?;

        let final_files = if live_files.is_empty() {
            fallback_files
        } else {
            live_files
        };

        if final_files.is_empty() {
            let _ = session.delete(TorrentIdOrHash::Id(torrent_id), true).await;
            cleanup_stream_subfolders(&self.cache_dir);
            return Err("Torrent contains no files to stream.".to_string());
        }

        // If a caller-supplied file_idx turned out to be out of range, gracefully fall back
        // to the best video file and update librqbit's selection without failing the stream.
        if selected_idx >= final_files.len() {
            let fallback_idx = pick_default_video_file(&final_files)
                .ok_or_else(|| "No playable file found in torrent.".to_string())?;
            let mut only = HashSet::new();
            only.insert(fallback_idx);
            session
                .update_only_files(&handle, &only)
                .await
                .map_err(|e| format!("Failed to select fallback video file: {e:#}"))?;
            selected_idx = fallback_idx;
        }

        let chosen = final_files
            .get(selected_idx)
            .cloned()
            .ok_or_else(|| format!("Selected file index {selected_idx} is out of range."))?;

        if let Err(err) = check_cache_disk_space(&self.cache_dir, chosen.size) {
            let _ = session.delete(TorrentIdOrHash::Id(torrent_id), true).await;
            cleanup_stream_subfolders(&self.cache_dir);
            return Err(err);
        }

        let torrent_bytes = if !live_torrent_bytes.is_empty() {
            live_torrent_bytes
        } else {
            cached_torrent_bytes
        };

        let stream_url = build_stream_url(addr, &token, chosen.idx, &chosen.name);

        let prewarm_handle = Arc::clone(&handle);
        let prewarm_idx = chosen.idx;
        let prewarm_size = chosen.size;

        let active = ActiveStream {
            token: token.clone(),
            torrent_id,
            handle,
            torrent_bytes,
            trackers,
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

        prewarm_stream_edges(prewarm_handle, prewarm_idx, prewarm_size);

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
    /// in a season pack) without re-fetching metadata, reclaiming the previous file's
    /// cached disk space.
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

        let new_token = next_session_token()?;
        let new_url = build_stream_url(addr, &new_token, chosen.idx, &chosen.name);

        // If switching to the exact same file, keep existing cached bytes and just rotate token.
        if new_file_idx == current.file_idx {
            let updated = ActiveStream {
                token: new_token.clone(),
                stream_url: new_url.clone(),
                ..current.clone()
            };
            {
                let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
                *slot = Some(updated);
            }
            return Ok(StreamSessionInfo {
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
            });
        }

        // Reclaim the previous episode's temporary cache by deleting the old torrent instance
        // (releasing file handles on Windows) and immediately re-adding from cached `torrent_bytes`
        // + already-connected peers + trackers so metadata resolution takes ~0ms.
        let (torrent_id, handle) = if !current.torrent_bytes.is_empty() {
            let live_peers = collect_live_peers(&current.handle);

            // Clear active slot first so no new HTTP requests touch the outgoing torrent.
            {
                let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
                *slot = None;
            }

            // Drop our local clone of `current.handle` after deleting so handles release cleanly.
            let old_torrent_id = current.torrent_id;
            let torrent_bytes = current.torrent_bytes.clone();
            let trackers = current.trackers.clone();
            drop(current.handle);

            if let Err(err) = session
                .delete(TorrentIdOrHash::Id(old_torrent_id), true)
                .await
            {
                log::warn!(
                    "Failed to delete previous stream torrent #{old_torrent_id} while switching file: {err:#}"
                );
            }
            cleanup_stream_subfolders(&self.cache_dir);
            check_cache_disk_space(&self.cache_dir, chosen.size)?;

            let sub_folder = format!("s_{new_token}");
            let add_opts = AddTorrentOptions {
                overwrite: true,
                only_files: Some(vec![new_file_idx]),
                sub_folder: Some(sub_folder),
                initial_peers: (!live_peers.is_empty()).then_some(live_peers),
                trackers: (!trackers.is_empty()).then_some(trackers),
                ..Default::default()
            };

            let add_fut =
                session.add_torrent(AddTorrent::from_bytes(torrent_bytes), Some(add_opts));
            let added = tokio::time::timeout(
                Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
                add_fut,
            )
            .await
            .map_err(|_| {
                format!(
                    "Timed out after {STREAM_METADATA_TIMEOUT_SECS}s while switching stream file."
                )
            })?
            .map_err(|e| format!("Failed to switch stream file: {e:#}"))?;

            let (tid, h) = match added {
                AddTorrentResponse::Added(id, h) | AddTorrentResponse::AlreadyManaged(id, h) => {
                    (id, h)
                }
                AddTorrentResponse::ListOnly(_) => {
                    return Err("Torrent was unexpectedly added in list-only mode.".to_string());
                }
            };

            tokio::time::timeout(
                Duration::from_secs(STREAM_METADATA_TIMEOUT_SECS),
                h.wait_until_initialized(),
            )
            .await
            .map_err(|_| "Timed out while initializing switched stream file.".to_string())?
            .map_err(|e| format!("Switched stream file initialization failed: {e:#}"))?;

            (tid, h)
        } else {
            check_cache_disk_space(&self.cache_dir, chosen.size)?;
            let mut only = HashSet::new();
            only.insert(new_file_idx);

            session
                .update_only_files(&current.handle, &only)
                .await
                .map_err(|e| format!("Failed to switch stream file: {e:#}"))?;

            (current.torrent_id, current.handle)
        };

        let prewarm_handle = Arc::clone(&handle);
        let prewarm_idx = chosen.idx;
        let prewarm_size = chosen.size;

        let updated = ActiveStream {
            token: new_token.clone(),
            torrent_id,
            handle,
            torrent_bytes: current.torrent_bytes,
            trackers: current.trackers,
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

        prewarm_stream_edges(prewarm_handle, prewarm_idx, prewarm_size);

        log::info!(
            "Switched torrent stream to file #{}: '{}' ({} bytes) -> {}",
            chosen.idx,
            chosen.name,
            chosen.size,
            new_url
        );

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
        let prev = {
            let mut slot = self.active.write().unwrap_or_else(|e| e.into_inner());
            slot.take()
        };

        // Release librqbit file handles before deleting temporary cache files
        // (critical on Windows where open handles prevent directory deletion).
        if let (Some(active), Some(session)) = (prev, self.session.get()) {
            if tokio::runtime::Handle::try_current().is_err() {
                let session = Arc::clone(session);
                let torrent_id = active.torrent_id;
                let _ = tauri::async_runtime::block_on(async move {
                    let _ = tokio::time::timeout(
                        Duration::from_secs(2),
                        session.delete(TorrentIdOrHash::Id(torrent_id), true),
                    )
                    .await;
                });
            }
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
// Stream Edge Pre-warmer (prioritizes head & tail pieces for fast playback)
// ---------------------------------------------------------------------------

/// Immediately prioritizes the first piece (container header) and the last piece
/// (MKV Cues / MP4 moov atom) in `librqbit` so `libmpv` can parse metadata and
/// start playback without stalling while random middle pieces download.
fn prewarm_stream_edges(handle: Arc<ManagedTorrent>, file_idx: usize, file_size: u64) {
    if file_size == 0 {
        return;
    }

    // Prioritize start of file (offset 0)
    let head_handle = Arc::clone(&handle);
    tokio::spawn(async move {
        let fut = async {
            if let Ok(mut s) = head_handle.stream(file_idx).await {
                let mut buf = [0u8; 1];
                let _ = s.read(&mut buf).await;
            }
        };
        let _ = tokio::time::timeout(Duration::from_secs(20), fut).await;
    });

    // Prioritize end of file (MKV Cues / MP4 moov atom)
    if file_size > 64 * 1024 {
        let tail_handle = Arc::clone(&handle);
        let tail_pos = file_size.saturating_sub(1);
        tokio::spawn(async move {
            let fut = async {
                if let Ok(mut s) = tail_handle.stream(file_idx).await {
                    if s.seek(SeekFrom::Start(tail_pos)).await.is_ok() {
                        let mut buf = [0u8; 1];
                        let _ = s.read(&mut buf).await;
                    }
                }
            };
            let _ = tokio::time::timeout(Duration::from_secs(20), fut).await;
        });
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
    // Reject DNS rebinding attempts by requiring an exact loopback Host header.
    let host_ok = headers
        .get(header::HOST)
        .and_then(|v| v.to_str().ok())
        .map(|h| h.eq_ignore_ascii_case(&state.expected_host))
        .unwrap_or(false);
    if !host_ok {
        return (StatusCode::FORBIDDEN, "Invalid Host header").into_response();
    }

    let active = {
        let slot = state.active.read().unwrap_or_else(|e| e.into_inner());
        slot.clone()
    };

    let Some(active) = active else {
        return (StatusCode::NOT_FOUND, "No active stream").into_response();
    };

    if !constant_time_eq(active.token.as_bytes(), params.token.as_bytes())
        || active.file_idx != params.file_id
    {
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

fn next_session_token() -> Result<String, String> {
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes)
        .map_err(|e| format!("Failed to generate secure stream session token: {e}"))?;
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(&mut out, "{b:02x}");
    }
    Ok(out)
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

fn percent_decode_query(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%'
            && i + 2 < bytes.len()
            && let (Some(hi), Some(lo)) = (hex_val(bytes[i + 1]), hex_val(bytes[i + 2]))
        {
            out.push((hi << 4) | lo);
            i += 3;
            continue;
        }
        out.push(if bytes[i] == b'+' { b' ' } else { bytes[i] });
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn is_valid_tracker_url(url: &str) -> bool {
    let lower = url.to_ascii_lowercase();
    lower.starts_with("udp://")
        || lower.starts_with("http://")
        || lower.starts_with("https://")
        || lower.starts_with("ws://")
        || lower.starts_with("wss://")
}

fn build_stream_magnet_and_trackers(
    magnet_or_hash: &str,
    display_name: Option<&str>,
    sources: &[String],
) -> Result<(String, Vec<String>), String> {
    let raw = magnet_or_hash.trim();
    if raw.is_empty() {
        return Err("Empty magnet link or info hash.".to_string());
    }

    let mut seen_trackers = HashSet::new();
    let mut trackers = Vec::new();

    let mut magnet = if raw.to_ascii_lowercase().starts_with("magnet:?") {
        if let Some((_, query)) = raw.split_once('?') {
            for pair in query.split('&') {
                if let Some((k, v)) = pair.split_once('=')
                    && k.eq_ignore_ascii_case("tr")
                {
                    let decoded = percent_decode_query(v);
                    let cleaned = decoded.trim();
                    if !cleaned.is_empty()
                        && is_valid_tracker_url(cleaned)
                        && seen_trackers.insert(cleaned.to_ascii_lowercase())
                    {
                        trackers.push(cleaned.to_string());
                    }
                }
            }
        }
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

    let mut append_tracker = |tr: &str| {
        let cleaned = tr.trim().strip_prefix("tracker:").unwrap_or(tr.trim()).trim();
        if cleaned.is_empty() || !is_valid_tracker_url(cleaned) {
            return;
        }
        let lower = cleaned.to_ascii_lowercase();
        if seen_trackers.insert(lower) {
            trackers.push(cleaned.to_string());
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

    Ok((magnet, trackers))
}

fn collect_live_peers(handle: &ManagedTorrent) -> Vec<SocketAddr> {
    let Some(live) = handle.live() else {
        return Vec::new();
    };
    let snapshot = live.per_peer_stats_snapshot(PeerStatsFilter::default());
    snapshot
        .peers
        .keys()
        .filter_map(|addr_str| addr_str.parse::<SocketAddr>().ok())
        .collect()
}

#[cfg(windows)]
fn available_disk_space(dir: &Path) -> Option<u64> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;

    let _ = fs::create_dir_all(dir);
    let mut wide: Vec<u16> = dir.as_os_str().encode_wide().collect();
    wide.push(0);

    let mut free_bytes_available = 0u64;
    let ok = unsafe {
        GetDiskFreeSpaceExW(
            wide.as_ptr(),
            &mut free_bytes_available,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    };
    if ok != 0 {
        Some(free_bytes_available)
    } else {
        None
    }
}

#[cfg(not(windows))]
fn available_disk_space(_dir: &Path) -> Option<u64> {
    None
}

fn check_cache_disk_space(cache_dir: &Path, expected_file_bytes: u64) -> Result<(), String> {
    let Some(free_bytes) = available_disk_space(cache_dir) else {
        return Ok(());
    };
    if free_bytes < MIN_FREE_DISK_BYTES {
        let free_mb = free_bytes / (1024 * 1024);
        return Err(format!(
            "Not enough free disk space in stream cache ({free_mb} MB available). Please free up space and try again."
        ));
    }
    if expected_file_bytes > 0 && free_bytes < expected_file_bytes {
        log::warn!(
            "Low free disk space in stream cache '{}': {} MB available for {} MB file",
            cache_dir.display(),
            free_bytes / (1024 * 1024),
            expected_file_bytes / (1024 * 1024)
        );
    }
    Ok(())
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

/// Remove only ephemeral stream session subfolders (`s_*`), preserving `subs/`.
fn cleanup_stream_subfolders(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir()
            && entry
                .file_name()
                .to_str()
                .map(|n| n.starts_with("s_"))
                .unwrap_or(false)
        {
            let _ = fs::remove_dir_all(&path);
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
        let (magnet, trackers) =
            build_stream_magnet_and_trackers(hash, Some("My Movie 2026"), &sources).unwrap();
        assert!(magnet.starts_with(&format!("magnet:?xt=urn:btih:{hash}")));
        assert!(magnet.contains("&dn=My%20Movie%202026"));
        assert!(magnet.contains("custom.example"));
        assert!(magnet.contains("tracker.opentrackr.org"));
        assert!(trackers.iter().any(|t| t == "udp://custom.example:80/announce"));
        assert!(trackers.len() >= DEFAULT_STREAM_TRACKERS.len() + 1);
    }

    #[test]
    fn test_build_stream_magnet_preserves_existing_trackers() {
        let raw = "magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567&tr=udp%3A%2F%2Fembedded.example%3A1337%2Fannounce";
        let (magnet, trackers) = build_stream_magnet_and_trackers(raw, None, &[]).unwrap();
        assert!(magnet.contains("embedded.example"));
        assert!(trackers.iter().any(|t| t == "udp://embedded.example:1337/announce"));
    }

    #[test]
    fn test_cleanup_stream_subfolders_preserves_subs() {
        let base = std::env::temp_dir().join(format!("cinesoft_test_{}", next_session_token().unwrap()));
        let s_dir = base.join("s_abc123");
        let subs_dir = base.join("subs");
        fs::create_dir_all(&s_dir).unwrap();
        fs::create_dir_all(&subs_dir).unwrap();
        fs::write(s_dir.join("ep1.mkv"), b"dummy").unwrap();
        fs::write(subs_dir.join("ep1.tr.srt"), b"sub").unwrap();

        cleanup_stream_subfolders(&base);

        assert!(!s_dir.exists());
        assert!(subs_dir.join("ep1.tr.srt").exists());
        let _ = fs::remove_dir_all(&base);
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

    #[test]
    fn test_next_session_token_is_random_hex() {
        let t1 = next_session_token().unwrap();
        let t2 = next_session_token().unwrap();
        assert_eq!(t1.len(), 32);
        assert_eq!(t2.len(), 32);
        assert!(t1.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(t1, t2);
        assert!(constant_time_eq(t1.as_bytes(), t1.as_bytes()));
        assert!(!constant_time_eq(t1.as_bytes(), t2.as_bytes()));
        assert!(!constant_time_eq(b"short", b"longer"));
    }
}
