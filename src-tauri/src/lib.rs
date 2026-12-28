mod anilist;
mod bridge;
mod discord;
mod models;
mod player;
mod stream;
mod subtitles;
mod tmdb;
mod torrent;
mod torrentio;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use reqwest::Client;
use serde::Serialize;
#[cfg(desktop)]
use tauri::menu::MenuBuilder;
#[cfg(desktop)]
use tauri::menu::MenuItemBuilder;
#[cfg(desktop)]
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_notification::NotificationExt;
#[cfg(desktop)]
use tauri_plugin_updater::UpdaterExt;

use bridge::{BridgeManager, BridgePushJob, BridgeStatus};
use discord::{DiscordPresencePayload, DiscordRpcManager};
use models::{
    CollectionDetails, HomeData, MediaDetails, PersonDetails, SeasonInfo, SkipSegment,
    TmdbListResponse, TorrentStream,
};
use player::{PlayerEngine, PlayerStateSnapshot};
use stream::{StreamEngine, StreamSessionInfo, StreamStatus};
use subtitles::{LocalSubtitleInfo, SubtitleDownloadResult, SubtitleSearchResult};
use torrent::{
    AddDownloadResult, LibraryItem, TorrentEngine, TorrentFilesResult, TorrentInspectResult,
    TorrentSettings, TorrentSettingsResponse, TorrentSnapshot,
};

struct AppState {
    http: Client,
    subtitle_urls: subtitles::SubtitleUrlRegistry,
}

struct QuittingState(AtomicBool);

#[derive(Serialize)]
struct UpdateInfo {
    version: String,
    current_version: String,
    body: Option<String>,
}

#[cfg(desktop)]
fn restore_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

#[tauri::command]
async fn bridge_get_status(bridge: State<'_, Arc<BridgeManager>>) -> Result<BridgeStatus, String> {
    Ok(bridge.get_status())
}

#[tauri::command]
async fn bridge_start(bridge: State<'_, Arc<BridgeManager>>) -> Result<BridgeStatus, String> {
    bridge.inner().start().await
}

#[tauri::command]
async fn bridge_stop(bridge: State<'_, Arc<BridgeManager>>) -> Result<BridgeStatus, String> {
    Ok(bridge.stop())
}

#[tauri::command]
async fn bridge_regenerate_pin(
    bridge: State<'_, Arc<BridgeManager>>,
) -> Result<BridgeStatus, String> {
    Ok(bridge.regenerate_pin())
}

#[tauri::command]
async fn bridge_clear_devices(
    bridge: State<'_, Arc<BridgeManager>>,
) -> Result<BridgeStatus, String> {
    Ok(bridge.clear_paired_devices())
}

#[tauri::command]
async fn bridge_push_to_mobile(
    bridge: State<'_, Arc<BridgeManager>>,
    title: String,
    media_type: String,
    file_paths: Vec<String>,
    target_device_id: Option<String>,
) -> Result<BridgePushJob, String> {
    bridge.push_files_to_mobile(title, media_type, file_paths, target_device_id)
}

#[tauri::command]
async fn get_home_data(
    state: State<'_, AppState>,
    language: Option<String>,
) -> Result<HomeData, String> {
    tmdb::get_home_data(&state.http, language).await
}

#[tauri::command]
async fn discover_media(
    state: State<'_, AppState>,
    media_type: String,
    genre_id: Option<u32>,
    keyword_id: Option<u32>,
    sort_by: Option<String>,
    page: u32,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    tmdb::discover_media(
        &state.http,
        media_type,
        genre_id,
        keyword_id,
        sort_by,
        page,
        language,
    )
    .await
}

#[tauri::command]
async fn discover_anime(
    state: State<'_, AppState>,
    genre: Option<String>,
    tag: Option<String>,
    sort_by: Option<String>,
    page: u32,
) -> Result<TmdbListResponse, String> {
    anilist::discover_anime(&state.http, genre, tag, sort_by, page).await
}

#[tauri::command]
async fn search_media(
    state: State<'_, AppState>,
    query: String,
    page: Option<u32>,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    let trimmed = query.trim().to_string();
    let page_num = page.unwrap_or(1).max(1);
    if trimmed.is_empty() {
        return Ok(TmdbListResponse {
            page: 1,
            total_pages: 1,
            total_results: 0,
            results: vec![],
        });
    }

    let (tmdb_res, anime_res) = tokio::join!(
        tmdb::search_media(&state.http, trimmed.clone(), Some(page_num), language),
        anilist::search_anime(&state.http, &trimmed, page_num),
    );

    match (tmdb_res, anime_res) {
        (Ok(mut tmdb_data), Ok(anime_data)) => {
            // Avoid duplicate cards when AniList returns matching anime entries
            if !anime_data.results.is_empty() {
                tmdb_data.results.retain(|item| {
                    !(item.original_language.as_deref() == Some("ja")
                        && item.genre_ids.contains(&16))
                });
            }
            let total_pages = tmdb_data.total_pages.max(anime_data.total_pages).max(1);
            let total_results = tmdb_data.total_results.saturating_add(anime_data.total_results);

            // Interleave TMDB and AniList results so anime is immediately visible alongside movies/TV
            let mut merged = Vec::with_capacity(tmdb_data.results.len() + anime_data.results.len());
            let mut t_iter = tmdb_data.results.into_iter();
            let mut a_iter = anime_data.results.into_iter();
            loop {
                let mut pushed = false;
                for _ in 0..2 {
                    if let Some(item) = t_iter.next() {
                        merged.push(item);
                        pushed = true;
                    }
                }
                if let Some(item) = a_iter.next() {
                    merged.push(item);
                    pushed = true;
                }
                if !pushed {
                    break;
                }
            }

            Ok(TmdbListResponse {
                page: page_num,
                total_pages,
                total_results,
                results: merged,
            })
        }
        (Ok(tmdb_data), Err(_)) => Ok(tmdb_data),
        (Err(_), Ok(anime_data)) => Ok(anime_data),
        (Err(e), Err(_)) => Err(e),
    }
}

#[tauri::command]
async fn get_details(
    state: State<'_, AppState>,
    media_type: String,
    id: u64,
    language: Option<String>,
) -> Result<MediaDetails, String> {
    if media_type == "anime" {
        anilist::get_anime_details(&state.http, id).await
    } else {
        tmdb::get_details(&state.http, media_type, id, language).await
    }
}

#[tauri::command]
async fn get_collection(
    state: State<'_, AppState>,
    collection_id: u64,
    language: Option<String>,
) -> Result<CollectionDetails, String> {
    tmdb::get_collection(&state.http, collection_id, language).await
}

#[tauri::command]
async fn get_person_details(
    state: State<'_, AppState>,
    person_id: u64,
    language: Option<String>,
) -> Result<PersonDetails, String> {
    tmdb::get_person_details(&state.http, person_id, language).await
}

#[tauri::command]
async fn resolve_anime_seasons(
    state: State<'_, AppState>,
    imdb_id: Option<String>,
    title: Option<String>,
    year: Option<String>,
) -> Result<Vec<SeasonInfo>, String> {
    tmdb::resolve_anime_seasons(&state.http, imdb_id, title, year).await
}

#[tauri::command]
async fn get_torrents(
    state: State<'_, AppState>,
    imdb_id: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
) -> Result<Vec<TorrentStream>, String> {
    torrentio::get_torrents(&state.http, imdb_id, media_type, season, episode).await
}

#[tauri::command]
async fn resolve_torrent_size(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    info_hash: String,
    sources: Option<Vec<String>>,
) -> Result<Option<torrentio::TorrentTotalSize>, String> {
    Ok(torrentio::resolve_torrent_size(
        &state.http,
        engine.inner(),
        info_hash,
        sources.unwrap_or_default(),
    )
    .await)
}

#[tauri::command]
async fn torrent_inspect_magnet(
    engine: State<'_, Arc<TorrentEngine>>,
    magnet_or_hash: String,
    display_name: Option<String>,
    sources: Option<Vec<String>>,
) -> Result<TorrentInspectResult, String> {
    engine
        .inspect_magnet(
            &magnet_or_hash,
            display_name.as_deref(),
            sources.as_deref().unwrap_or(&[]),
        )
        .await
}

#[tauri::command]
async fn torrent_pick_file(
    app: AppHandle,
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<Option<String>, String> {
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog()
        .file()
        .add_filter("Torrent Files", &["torrent"])
        .pick_file(move |file_path| {
            let _ = tx.send(file_path);
        });

    let picked = rx
        .await
        .map_err(|_| "File picker closed unexpectedly.".to_string())?;

    if let Some(fp) = picked {
        let path_buf = fp
            .into_path()
            .map_err(|e| format!("Invalid file path selected: {e}"))?;
        let registered = engine.register_picked_torrent_file(&path_buf)?;
        return Ok(Some(registered));
    }

    Ok(None)
}

#[tauri::command]
async fn torrent_inspect_file(
    engine: State<'_, Arc<TorrentEngine>>,
    file_path: String,
) -> Result<TorrentInspectResult, String> {
    engine.inspect_torrent_file(&file_path).await
}

#[tauri::command]
async fn torrent_add_download(
    engine: State<'_, Arc<TorrentEngine>>,
    magnet: String,
    only_files: Option<Vec<usize>>,
    poster_url: Option<String>,
    display_title: Option<String>,
    media_type: Option<String>,
    torrent_name: Option<String>,
    is_multi_file: Option<bool>,
) -> Result<AddDownloadResult, String> {
    engine
        .add_download(
            &magnet,
            only_files,
            poster_url,
            display_title,
            media_type,
            torrent_name,
            is_multi_file,
        )
        .await
}

#[tauri::command]
async fn torrent_add_file(
    engine: State<'_, Arc<TorrentEngine>>,
    file_path: String,
    only_files: Option<Vec<usize>>,
    poster_url: Option<String>,
    display_title: Option<String>,
    media_type: Option<String>,
    torrent_name: Option<String>,
    is_multi_file: Option<bool>,
    info_hash: Option<String>,
) -> Result<AddDownloadResult, String> {
    engine
        .add_download_from_file(
            &file_path,
            only_files,
            poster_url,
            display_title,
            media_type,
            torrent_name,
            is_multi_file,
            info_hash,
        )
        .await
}

#[tauri::command]
async fn torrent_list(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.list_torrents().await
}

#[tauri::command]
async fn torrent_pause(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.pause(&id).await
}

#[tauri::command]
async fn torrent_resume(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.resume(&id).await
}

#[tauri::command]
async fn torrent_delete(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
    delete_files: bool,
) -> Result<(), String> {
    engine.delete(&id, delete_files).await
}

#[tauri::command]
async fn torrent_reorder(
    engine: State<'_, Arc<TorrentEngine>>,
    ordered_hashes: Vec<String>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.reorder(ordered_hashes).await
}

#[tauri::command]
async fn torrent_get_files(
    engine: State<'_, Arc<TorrentEngine>>,
    info_hash: String,
) -> Result<TorrentFilesResult, String> {
    engine.get_files(&info_hash).await
}

#[tauri::command]
async fn torrent_update_files(
    engine: State<'_, Arc<TorrentEngine>>,
    info_hash: String,
    only_files: Vec<usize>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.update_files(&info_hash, only_files).await
}

#[tauri::command]
async fn torrent_pause_all(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.pause_all().await
}

#[tauri::command]
async fn torrent_resume_all(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.resume_all().await
}

#[tauri::command]
async fn torrent_open_folder(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.open_folder(&id).await
}

#[tauri::command]
async fn torrent_get_download_dir(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<String, String> {
    Ok(engine.current_download_dir().to_string_lossy().into_owned())
}

#[tauri::command]
async fn torrent_pick_download_dir(
    app: AppHandle,
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    let current = engine.current_download_dir();
    if current.exists() {
        builder = builder.set_directory(current);
    }

    let (tx, rx) = tokio::sync::oneshot::channel();
    builder.pick_folder(move |folder_path| {
        let _ = tx.send(folder_path);
    });

    let picked = rx
        .await
        .map_err(|_| "Folder picker closed unexpectedly.".to_string())?;

    if let Some(fp) = picked {
        let path_buf = fp
            .into_path()
            .map_err(|e| format!("Invalid folder path selected: {e}"))?;
        let saved = engine.set_download_dir(&path_buf.to_string_lossy())?;
        return Ok(Some(saved));
    }

    Ok(None)
}

#[tauri::command]
async fn torrent_open_download_dir(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.open_download_dir()
}

#[tauri::command]
async fn torrent_get_settings(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<TorrentSettingsResponse, String> {
    Ok(engine.get_settings())
}

#[tauri::command]
async fn torrent_update_settings(
    engine: State<'_, Arc<TorrentEngine>>,
    settings: TorrentSettings,
) -> Result<TorrentSettingsResponse, String> {
    engine.update_settings(settings).await
}

#[tauri::command]
async fn torrent_reset_settings(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<TorrentSettingsResponse, String> {
    engine.reset_settings().await
}

#[tauri::command]
async fn app_set_close_to_tray(
    engine: State<'_, Arc<TorrentEngine>>,
    enabled: bool,
) -> Result<bool, String> {
    engine.set_close_to_tray(enabled)
}

#[tauri::command]
async fn app_set_notifications_enabled(
    engine: State<'_, Arc<TorrentEngine>>,
    enabled: bool,
) -> Result<bool, String> {
    engine.set_notifications_enabled(enabled)
}

#[tauri::command]
fn app_confirm_quit(app: AppHandle) {
    if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
        player_engine.shutdown();
    }
    if let Some(stream_engine) = app.try_state::<Arc<StreamEngine>>() {
        stream_engine.cleanup_on_exit();
    }
    if let Some(quitting) = app.try_state::<QuittingState>() {
        quitting.0.store(true, Ordering::SeqCst);
    }
    app.exit(0);
}

#[tauri::command]
fn app_send_notification(app: AppHandle, title: String, body: String) {
    if let Err(err) = app.notification().builder().title(title).body(body).show() {
        log::warn!("Native notification failed: {err}");
    }
}

#[tauri::command]
fn app_get_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
async fn app_check_update(app: AppHandle) -> Result<Option<UpdateInfo>, String> {
    #[cfg(desktop)]
    {
        let current_version = app.package_info().version.to_string();
        let updater = app
            .updater()
            .map_err(|e| format!("Updater unavailable: {e}"))?;
        let update = updater
            .check()
            .await
            .map_err(|e| format!("Update check failed: {e}"))?;
        Ok(update.map(|u| UpdateInfo {
            version: u.version,
            current_version,
            body: u.body,
        }))
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Ok(None)
    }
}

#[tauri::command]
async fn app_install_update(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        let updater = app
            .updater()
            .map_err(|e| format!("Updater unavailable: {e}"))?;
        let Some(update) = updater
            .check()
            .await
            .map_err(|e| format!("Update check failed: {e}"))?
        else {
            return Err("No update available.".to_string());
        };

        let bytes = update
            .download(|_chunk_len, _content_len| {}, || {})
            .await
            .map_err(|e| format!("Failed to download update: {e}"))?;

        // Allow the installer/restart to close the window cleanly without CloseRequested blocking it.
        if let Some(quitting) = app.try_state::<QuittingState>() {
            quitting.0.store(true, Ordering::SeqCst);
        }

        if let Err(err) = update.install(bytes) {
            if let Some(quitting) = app.try_state::<QuittingState>() {
                quitting.0.store(false, Ordering::SeqCst);
            }
            return Err(format!("Failed to install update: {err}"));
        }

        if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
            let pe = Arc::clone(player_engine.inner());
            let (tx, rx) = tokio::sync::oneshot::channel();
            if app
                .run_on_main_thread(move || {
                    pe.shutdown();
                    let _ = tx.send(());
                })
                .is_ok()
            {
                let _ = rx.await;
            }
        }
        if let Some(stream_engine) = app.try_state::<Arc<StreamEngine>>() {
            let _ = stream_engine.stop_stream().await;
        }

        app.restart();
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Err("Updates are only supported on desktop.".to_string())
    }
}

#[tauri::command]
async fn library_list(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    language: Option<String>,
) -> Result<Vec<LibraryItem>, String> {
    engine.library_list(&state.http, language).await
}

#[tauri::command]
async fn library_open_file(
    engine: State<'_, Arc<TorrentEngine>>,
    path: String,
) -> Result<(), String> {
    engine.open_library_file(&path)
}

#[tauri::command]
async fn library_open_folder(
    engine: State<'_, Arc<TorrentEngine>>,
    path: String,
) -> Result<(), String> {
    engine.open_library_folder(&path)
}

#[tauri::command]
async fn library_list_local_subtitles(
    engine: State<'_, Arc<TorrentEngine>>,
    video_path: String,
) -> Result<Vec<LocalSubtitleInfo>, String> {
    let canonical = engine.validate_library_video_path(&video_path)?;
    Ok(subtitles::list_local_subtitles_for_video(&canonical))
}

#[tauri::command]
async fn library_search_subtitles(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    video_path: String,
    title: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
    imdb_id: Option<String>,
    tmdb_id: Option<u64>,
) -> Result<SubtitleSearchResult, String> {
    let canonical = engine.validate_library_video_path(&video_path)?;
    subtitles::search_subtitles(
        &state.http,
        &state.subtitle_urls,
        &canonical,
        &title,
        &media_type,
        season,
        episode,
        imdb_id.as_deref(),
        tmdb_id,
    )
    .await
}

#[tauri::command]
async fn library_download_subtitle(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    video_path: String,
    subtitle_url: String,
    lang_code: String,
) -> Result<SubtitleDownloadResult, String> {
    let canonical = engine.validate_library_video_path(&video_path)?;
    subtitles::download_and_save_subtitle(
        &state.subtitle_urls,
        &canonical,
        &subtitle_url,
        &lang_code,
    )
    .await
}

#[tauri::command]
async fn stream_start(
    stream_engine: State<'_, Arc<StreamEngine>>,
    magnet_or_hash: String,
    display_name: Option<String>,
    sources: Option<Vec<String>>,
    file_idx: Option<usize>,
) -> Result<StreamSessionInfo, String> {
    let source_list = sources.unwrap_or_default();
    stream_engine
        .start_stream(
            &magnet_or_hash,
            display_name.as_deref(),
            &source_list,
            file_idx,
        )
        .await
}

#[tauri::command]
async fn stream_switch_file(
    stream_engine: State<'_, Arc<StreamEngine>>,
    player_engine: State<'_, Arc<PlayerEngine>>,
    file_idx: usize,
) -> Result<StreamSessionInfo, String> {
    player_engine.stop_playback();
    stream_engine.switch_file(file_idx).await
}

#[tauri::command]
fn stream_status(stream_engine: State<'_, Arc<StreamEngine>>) -> StreamStatus {
    stream_engine.get_status()
}

#[tauri::command]
async fn stream_stop(stream_engine: State<'_, Arc<StreamEngine>>) -> Result<(), String> {
    stream_engine.stop_stream().await
}

#[tauri::command]
async fn player_open(
    app: AppHandle,
    player_engine: State<'_, Arc<PlayerEngine>>,
    url: String,
) -> Result<(), String> {
    let engine = Arc::clone(player_engine.inner());
    let app_clone = app.clone();
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.run_on_main_thread(move || {
        let res = engine.open_media(&app_clone, &url);
        let _ = tx.send(res);
    })
    .map_err(|e| format!("Failed to dispatch player_open to main thread: {e}"))?;
    rx.await
        .map_err(|_| "Player main-thread task cancelled.".to_string())?
}

#[tauri::command]
async fn player_close(
    app: AppHandle,
    player_engine: State<'_, Arc<PlayerEngine>>,
) -> Result<(), String> {
    let engine = Arc::clone(player_engine.inner());
    let app_clone = app.clone();
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.run_on_main_thread(move || {
        if let Some(win) = app_clone.get_webview_window("main") {
            let _ = win.set_fullscreen(false);
        }
        let res = engine.close_media();
        let _ = tx.send(res);
    })
    .map_err(|e| format!("Failed to dispatch player_close to main thread: {e}"))?;
    rx.await
        .map_err(|_| "Player close task cancelled.".to_string())?
}

#[tauri::command]
fn player_toggle_pause(player_engine: State<'_, Arc<PlayerEngine>>) -> Result<bool, String> {
    player_engine.toggle_pause()
}

#[tauri::command]
fn player_set_pause(
    player_engine: State<'_, Arc<PlayerEngine>>,
    paused: bool,
) -> Result<(), String> {
    player_engine.set_pause(paused)
}

#[tauri::command]
fn player_seek(
    player_engine: State<'_, Arc<PlayerEngine>>,
    seconds: f64,
    relative: Option<bool>,
) -> Result<(), String> {
    player_engine.seek(seconds, relative.unwrap_or(false))
}

#[tauri::command]
fn player_set_volume(
    player_engine: State<'_, Arc<PlayerEngine>>,
    volume: f64,
) -> Result<(), String> {
    player_engine.set_volume(volume)
}

#[tauri::command]
fn player_set_mute(
    player_engine: State<'_, Arc<PlayerEngine>>,
    muted: bool,
) -> Result<(), String> {
    player_engine.set_mute(muted)
}

#[tauri::command]
fn player_set_speed(
    player_engine: State<'_, Arc<PlayerEngine>>,
    speed: f64,
) -> Result<(), String> {
    player_engine.set_speed(speed)
}

#[tauri::command]
fn player_set_audio_track(
    player_engine: State<'_, Arc<PlayerEngine>>,
    track_id: Option<i64>,
) -> Result<(), String> {
    player_engine.set_audio_track(track_id)
}

#[tauri::command]
fn player_set_subtitle_track(
    player_engine: State<'_, Arc<PlayerEngine>>,
    track_id: Option<i64>,
) -> Result<(), String> {
    player_engine.set_subtitle_track(track_id)
}

#[tauri::command]
fn player_add_subtitle(
    player_engine: State<'_, Arc<PlayerEngine>>,
    path_or_url: String,
) -> Result<(), String> {
    player_engine.add_subtitle(&path_or_url)
}

#[tauri::command]
fn player_set_sub_delay(
    player_engine: State<'_, Arc<PlayerEngine>>,
    delay: f64,
) -> Result<(), String> {
    player_engine.set_sub_delay(delay)
}

#[tauri::command]
fn player_set_sub_scale(
    player_engine: State<'_, Arc<PlayerEngine>>,
    scale: f64,
) -> Result<(), String> {
    player_engine.set_sub_scale(scale)
}

#[tauri::command]
fn player_set_sub_pos(
    player_engine: State<'_, Arc<PlayerEngine>>,
    pos: i64,
) -> Result<(), String> {
    player_engine.set_sub_pos(pos)
}

#[tauri::command]
async fn player_pick_and_add_subtitle(
    app: AppHandle,
    player_engine: State<'_, Arc<PlayerEngine>>,
) -> Result<Option<String>, String> {
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog()
        .file()
        .add_filter(
            "Subtitle Files",
            &["srt", "ass", "ssa", "vtt", "sub", "idx", "sup"],
        )
        .pick_file(move |file_path| {
            let _ = tx.send(file_path);
        });

    let picked = rx
        .await
        .map_err(|_| "Subtitle file picker closed unexpectedly.".to_string())?;

    let Some(fp) = picked else {
        return Ok(None);
    };

    let path_buf = fp
        .into_path()
        .map_err(|e| format!("Invalid subtitle file path: {e}"))?;
    if !path_buf.is_file() {
        return Err("Selected subtitle path is not a valid file.".to_string());
    }

    let path_str = path_buf.to_string_lossy().into_owned();
    let file_name = path_buf
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("External Subtitle")
        .to_string();

    player_engine.add_subtitle(&path_str)?;
    Ok(Some(file_name))
}

#[tauri::command]
fn player_set_audio_delay(
    player_engine: State<'_, Arc<PlayerEngine>>,
    delay: f64,
) -> Result<(), String> {
    player_engine.set_audio_delay(delay)
}

#[tauri::command]
async fn player_pick_and_add_audio(
    app: AppHandle,
    player_engine: State<'_, Arc<PlayerEngine>>,
) -> Result<Option<String>, String> {
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog()
        .file()
        .add_filter(
            "Audio Files",
            &[
                "mp3", "aac", "ac3", "eac3", "dts", "mka", "ogg", "opus", "flac", "wav", "m4a",
                "wma",
            ],
        )
        .pick_file(move |file_path| {
            let _ = tx.send(file_path);
        });

    let picked = rx
        .await
        .map_err(|_| "Audio file picker closed unexpectedly.".to_string())?;

    let Some(fp) = picked else {
        return Ok(None);
    };

    let path_buf = fp
        .into_path()
        .map_err(|e| format!("Invalid audio file path: {e}"))?;
    if !path_buf.is_file() {
        return Err("Selected audio path is not a valid file.".to_string());
    }

    let path_str = path_buf.to_string_lossy().into_owned();
    let file_name = path_buf
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("External Audio")
        .to_string();

    player_engine.add_audio(&path_str)?;
    Ok(Some(file_name))
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn player_search_subtitles(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    video_path: Option<String>,
    file_name: Option<String>,
    video_size: Option<u64>,
    title: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
    imdb_id: Option<String>,
    tmdb_id: Option<u64>,
) -> Result<SubtitleSearchResult, String> {
    if let Some(vp) = video_path.filter(|s| !s.trim().is_empty()) {
        let canonical = engine.validate_library_video_path(&vp)?;
        return subtitles::search_subtitles(
            &state.http,
            &state.subtitle_urls,
            &canonical,
            &title,
            &media_type,
            season,
            episode,
            imdb_id.as_deref(),
            tmdb_id,
        )
        .await;
    }

    let fname = file_name.unwrap_or_else(|| "video.mkv".to_string());
    subtitles::search_subtitles_for_stream(
        &state.http,
        &state.subtitle_urls,
        &fname,
        video_size.unwrap_or(0),
        &title,
        &media_type,
        season,
        episode,
        imdb_id.as_deref(),
        tmdb_id,
    )
    .await
}

#[tauri::command]
async fn player_download_and_load_subtitle(
    state: State<'_, AppState>,
    engine: State<'_, Arc<TorrentEngine>>,
    stream_engine: State<'_, Arc<StreamEngine>>,
    player_engine: State<'_, Arc<PlayerEngine>>,
    video_path: Option<String>,
    subtitle_url: String,
    lang_code: String,
) -> Result<SubtitleDownloadResult, String> {
    let saved = if let Some(vp) = video_path.filter(|s| !s.trim().is_empty()) {
        let canonical = engine.validate_library_video_path(&vp)?;
        subtitles::download_and_save_subtitle(
            &state.subtitle_urls,
            &canonical,
            &subtitle_url,
            &lang_code,
        )
        .await?
    } else {
        let sub_dir = stream_engine.subtitle_cache_dir();
        let unique_stem = format!(
            "stream_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0)
        );
        subtitles::download_subtitle_to_dir(
            &state.subtitle_urls,
            &sub_dir,
            &unique_stem,
            &subtitle_url,
            &lang_code,
        )
        .await?
    };

    player_engine.add_subtitle(&saved.saved_path)?;
    Ok(saved)
}

#[tauri::command]
fn player_get_state(player_engine: State<'_, Arc<PlayerEngine>>) -> PlayerStateSnapshot {
    player_engine.get_state()
}

#[tauri::command]
fn player_set_anime4k(
    app: AppHandle,
    player_engine: State<'_, Arc<PlayerEngine>>,
    mode: String,
) -> Result<String, String> {
    player_engine.set_anime4k_mode(&app, &mode)
}

#[tauri::command]
async fn player_get_skip_segments(
    state: State<'_, AppState>,
    mal_id: Option<u64>,
    episode: Option<u32>,
    episode_length: Option<f64>,
) -> Result<Vec<SkipSegment>, String> {
    let (Some(mid), Some(ep)) = (mal_id, episode) else {
        return Ok(vec![]);
    };
    anilist::get_aniskip_segments(&state.http, mid, ep, episode_length).await
}

#[tauri::command]
fn discord_update_presence(
    discord: State<'_, Arc<DiscordRpcManager>>,
    payload: DiscordPresencePayload,
) {
    discord.update(payload);
}

#[tauri::command]
fn discord_clear_presence(discord: State<'_, Arc<DiscordRpcManager>>) {
    discord.clear();
}

#[tauri::command]
fn app_set_discord_rpc_enabled(
    discord: State<'_, Arc<DiscordRpcManager>>,
    enabled: bool,
) {
    discord.set_enabled(enabled);
}

#[tauri::command]
fn player_toggle_fullscreen(app: AppHandle) -> Result<bool, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found.".to_string())?;
    let current = win.is_fullscreen().unwrap_or(false);
    let next = !current;
    win.set_fullscreen(next)
        .map_err(|e| format!("Failed to toggle fullscreen: {e}"))?;
    if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
        player_engine.sync_bounds();
    }
    Ok(next)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let http = Client::builder()
        .user_agent(concat!("Cinesoft/", env!("CARGO_PKG_VERSION"), " (Tauri)"))
        .timeout(Duration::from_secs(15))
        .build()
        .expect("failed to build reqwest client");

    let builder = tauri::Builder::default();

    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            restore_main_window(app);
        }))
        .plugin(tauri_plugin_updater::Builder::new().build());

    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .manage(AppState {
            http,
            subtitle_urls: subtitles::SubtitleUrlRegistry::new(),
        })
        .manage(QuittingState(AtomicBool::new(false)))
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            if let WindowEvent::Resized(_)
            | WindowEvent::Moved(_)
            | WindowEvent::ScaleFactorChanged { .. }
            | WindowEvent::Focused(_) = event
            {
                if let Some(player_engine) = window.app_handle().try_state::<Arc<PlayerEngine>>() {
                    player_engine.sync_bounds();
                }
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                let is_quitting = app
                    .try_state::<QuittingState>()
                    .map(|s| s.0.load(Ordering::SeqCst))
                    .unwrap_or(false);
                if is_quitting {
                    return;
                }

                let engine = app.try_state::<Arc<TorrentEngine>>();
                let close_to_tray = engine.as_ref().map(|e| e.close_to_tray()).unwrap_or(false);
                let has_active = engine
                    .as_ref()
                    .map(|e| e.has_active_downloads())
                    .unwrap_or(false);

                if close_to_tray {
                    api.prevent_close();
                    if let Some(discord) = app.try_state::<Arc<DiscordRpcManager>>() {
                        discord.clear();
                    }
                    if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
                        let _ = player_engine.close_media();
                    }
                    if let Some(stream_engine) = app.try_state::<Arc<StreamEngine>>() {
                        let se = Arc::clone(stream_engine.inner());
                        tauri::async_runtime::spawn(async move {
                            let _ = se.stop_stream().await;
                        });
                    }
                    let _ = app.emit("player:force-close", ());
                    let _ = window.hide();
                    if has_active {
                        let _ = app.emit("app:closed-to-tray-downloading", ());
                    }
                } else if has_active {
                    api.prevent_close();
                    #[cfg(desktop)]
                    restore_main_window(app);
                    let _ = app.emit("app:confirm-quit", ());
                } else {
                    if let Some(discord) = app.try_state::<Arc<DiscordRpcManager>>() {
                        discord.shutdown();
                    }
                    if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
                        player_engine.shutdown();
                    }
                    if let Some(stream_engine) = app.try_state::<Arc<StreamEngine>>() {
                        stream_engine.cleanup_on_exit();
                    }
                }
            }
        })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let app_data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("cinesoft"));
            let default_download_dir = app
                .path()
                .download_dir()
                .map(|d| d.join("Cinesoft"))
                .unwrap_or_else(|_| app_data_dir.join("Downloads"));

            let discord_rpc = Arc::new(DiscordRpcManager::new(true));
            app.manage(discord_rpc);

            let player_engine = Arc::new(PlayerEngine::new());
            app.manage(player_engine);

            let stream_engine = Arc::new(StreamEngine::new(app_data_dir.clone()));
            app.manage(stream_engine);

            let engine = Arc::new(TorrentEngine::new(
                app_data_dir.clone(),
                default_download_dir,
                Some(app.handle().clone()),
            ));
            app.manage(Arc::clone(&engine));

            let bridge_http = app.state::<AppState>().http.clone();
            let bridge = BridgeManager::new(app_data_dir, bridge_http, Arc::clone(&engine));
            app.manage(Arc::clone(&bridge));
            if bridge.should_autostart() {
                let bridge_bg = Arc::clone(&bridge);
                tauri::async_runtime::spawn(async move {
                    if let Err(err) = bridge_bg.start().await {
                        log::warn!("Mobile bridge autostart failed: {err}");
                    }
                });
            }

            #[cfg(desktop)]
            {
                let show_item =
                    MenuItemBuilder::with_id("tray_show", "Show Cinesoft").build(app)?;
                let pause_all_item =
                    MenuItemBuilder::with_id("tray_pause_all", "Pause All").build(app)?;
                let resume_all_item =
                    MenuItemBuilder::with_id("tray_resume_all", "Resume All").build(app)?;
                let quit_item = MenuItemBuilder::with_id("tray_quit", "Quit").build(app)?;

                let tray_menu = MenuBuilder::new(app)
                    .item(&show_item)
                    .item(&pause_all_item)
                    .item(&resume_all_item)
                    .separator()
                    .item(&quit_item)
                    .build()?;

                let mut tray_builder = TrayIconBuilder::with_id("cinesoft-tray")
                    .menu(&tray_menu)
                    .tooltip("Cinesoft")
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id().as_ref() {
                        "tray_show" => {
                            restore_main_window(app);
                        }
                        "tray_pause_all" => {
                            let engine = Arc::clone(app.state::<Arc<TorrentEngine>>().inner());
                            tauri::async_runtime::spawn(async move {
                                if let Err(err) = engine.pause_all().await {
                                    log::warn!("Tray Pause All failed: {err}");
                                }
                            });
                        }
                        "tray_resume_all" => {
                            let engine = Arc::clone(app.state::<Arc<TorrentEngine>>().inner());
                            tauri::async_runtime::spawn(async move {
                                if let Err(err) = engine.resume_all().await {
                                    log::warn!("Tray Resume All failed: {err}");
                                }
                            });
                        }
                        "tray_quit" => {
                            let has_active = app
                                .try_state::<Arc<TorrentEngine>>()
                                .map(|e| e.has_active_downloads())
                                .unwrap_or(false);
                            if has_active {
                                restore_main_window(app);
                                let _ = app.emit("app:confirm-quit", ());
                            } else {
                                if let Some(discord) = app.try_state::<Arc<DiscordRpcManager>>() {
                                    discord.shutdown();
                                }
                                if let Some(player_engine) = app.try_state::<Arc<PlayerEngine>>() {
                                    player_engine.shutdown();
                                }
                                if let Some(stream_engine) = app.try_state::<Arc<StreamEngine>>() {
                                    stream_engine.cleanup_on_exit();
                                }
                                let quitting = app.state::<QuittingState>();
                                quitting.0.store(true, Ordering::SeqCst);
                                app.exit(0);
                            }
                        }
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            restore_main_window(tray.app_handle());
                        }
                    });

                if let Some(icon) = app.default_window_icon() {
                    tray_builder = tray_builder.icon(icon.clone());
                }

                tray_builder.build(app)?;
            }

            // Warm up librqbit session asynchronously so persisted torrents restore without blocking UI startup,
            // then run a lightweight background reconciler so auto-pause, cleanup, and queue promotion
            // continue working even when the user leaves the Downloads view.
            tauri::async_runtime::spawn(async move {
                if let Err(err) = engine.get_session().await {
                    log::warn!("Torrent session background init failed: {err}");
                }
                let mut ticker = tokio::time::interval(Duration::from_secs(3));
                ticker.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
                loop {
                    ticker.tick().await;
                    if engine.has_reconcile_work() {
                        engine.reconcile_queue().await;
                    }
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_home_data,
            discover_media,
            discover_anime,
            search_media,
            get_details,
            get_collection,
            get_person_details,
            resolve_anime_seasons,
            get_torrents,
            resolve_torrent_size,
            torrent_inspect_magnet,
            torrent_pick_file,
            torrent_inspect_file,
            torrent_add_download,
            torrent_add_file,
            torrent_list,
            torrent_pause,
            torrent_resume,
            torrent_delete,
            torrent_reorder,
            torrent_get_files,
            torrent_update_files,
            torrent_pause_all,
            torrent_resume_all,
            torrent_open_folder,
            torrent_get_download_dir,
            torrent_pick_download_dir,
            torrent_open_download_dir,
            torrent_get_settings,
            torrent_update_settings,
            torrent_reset_settings,
            app_set_close_to_tray,
            app_set_notifications_enabled,
            app_confirm_quit,
            app_send_notification,
            app_get_version,
            app_check_update,
            app_install_update,
            library_list,
            library_open_file,
            library_open_folder,
            library_list_local_subtitles,
            library_search_subtitles,
            library_download_subtitle,
            stream_start,
            stream_switch_file,
            stream_status,
            stream_stop,
            player_open,
            player_close,
            player_toggle_pause,
            player_set_pause,
            player_seek,
            player_set_volume,
            player_set_mute,
            player_set_speed,
            player_set_audio_track,
            player_set_subtitle_track,
            player_add_subtitle,
            player_set_sub_delay,
            player_set_sub_scale,
            player_set_sub_pos,
            player_pick_and_add_subtitle,
            player_set_audio_delay,
            player_pick_and_add_audio,
            player_search_subtitles,
            player_download_and_load_subtitle,
            player_get_state,
            player_set_anime4k,
            player_get_skip_segments,
            player_toggle_fullscreen,
            discord_update_presence,
            discord_clear_presence,
            app_set_discord_rpc_enabled,
            bridge_get_status,
            bridge_start,
            bridge_stop,
            bridge_regenerate_pin,
            bridge_clear_devices,
            bridge_push_to_mobile,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
