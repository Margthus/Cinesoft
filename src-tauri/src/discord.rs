//! Non-blocking Discord Rich Presence (IPC) manager for Cinesoft.
//!
//! Runs Discord IPC communication on a dedicated background thread so it never
//! blocks the Tokio runtime or Tauri UI thread, and degrades silently if
//! Discord is not running.

use std::{
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
        mpsc::{self, Sender},
    },
    thread,
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};

use discord_rich_presence::{DiscordIpc, DiscordIpcClient, activity};
use serde::{Deserialize, Serialize};

/// Discord Application ID for Cinesoft.
/// Create an application named "Cinesoft" at https://discord.com/developers/applications
/// and set `CINESOFT_DISCORD_CLIENT_ID` at build/run time (or replace DEFAULT_DISCORD_CLIENT_ID).
const PLACEHOLDER_DISCORD_CLIENT_ID: &str = "1358123456789012345";
const DEFAULT_DISCORD_CLIENT_ID: &str = "";
const RECONNECT_BACKOFF_SECS: u64 = 15;

fn resolve_discord_client_id() -> Option<String> {
    let candidate = std::env::var("CINESOFT_DISCORD_CLIENT_ID")
        .ok()
        .or_else(|| option_env!("CINESOFT_DISCORD_CLIENT_ID").map(str::to_string))
        .unwrap_or_else(|| DEFAULT_DISCORD_CLIENT_ID.to_string());
    let trimmed = candidate.trim();
    if trimmed.is_empty()
        || trimmed == PLACEHOLDER_DISCORD_CLIENT_ID
        || !trimmed.chars().all(|c| c.is_ascii_digit())
    {
        None
    } else {
        Some(trimmed.to_string())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiscordPresencePayload {
    pub title: String,
    #[serde(default)]
    pub subtitle: Option<String>,
    #[serde(default)]
    pub media_type: Option<String>,
    #[serde(default)]
    pub paused: bool,
    #[serde(default)]
    pub time_pos: f64,
    #[serde(default)]
    pub duration: f64,
}

enum DiscordCommand {
    SetEnabled(bool),
    Update(DiscordPresencePayload),
    Clear,
    Shutdown,
}

pub struct DiscordRpcManager {
    tx: Sender<DiscordCommand>,
    enabled: Arc<AtomicBool>,
}

impl DiscordRpcManager {
    pub fn new(initial_enabled: bool) -> Self {
        let (tx, rx) = mpsc::channel::<DiscordCommand>();
        let enabled = Arc::new(AtomicBool::new(initial_enabled));
        let enabled_thread = Arc::clone(&enabled);

        thread::Builder::new()
            .name("cinesoft-discord-rpc".to_string())
            .spawn(move || {
                let client_id = resolve_discord_client_id();
                if client_id.is_none() {
                    log::info!(
                        "Discord Rich Presence inactive: no real Discord Application ID configured (set CINESOFT_DISCORD_CLIENT_ID)."
                    );
                }

                let mut client: Option<DiscordIpcClient> = None;
                let mut connected = false;
                let mut last_connect_attempt: Option<Instant> = None;
                let mut last_payload: Option<DiscordPresencePayload> = None;

                let disconnect = |client: &mut Option<DiscordIpcClient>, connected: &mut bool| {
                    if let Some(mut c) = client.take() {
                        let _ = c.clear_activity();
                        let _ = c.close();
                    }
                    *connected = false;
                };

                let ensure_connected = |client: &mut Option<DiscordIpcClient>,
                                        connected: &mut bool,
                                        last_attempt: &mut Option<Instant>|
                 -> bool {
                    let Some(ref app_id) = client_id else {
                        return false;
                    };
                    if *connected && client.is_some() {
                        return true;
                    }
                    if let Some(prev) = last_attempt {
                        if prev.elapsed() < Duration::from_secs(RECONNECT_BACKOFF_SECS) {
                            return false;
                        }
                    }
                    *last_attempt = Some(Instant::now());

                    let mut c = DiscordIpcClient::new(app_id);
                    match c.connect() {
                        Ok(()) => {
                            *client = Some(c);
                            *connected = true;
                            true
                        }
                        Err(err) => {
                            log::debug!("Discord RPC connect skipped: {err}");
                            *client = None;
                            *connected = false;
                            false
                        }
                    }
                };

                let apply_payload = |client: &mut Option<DiscordIpcClient>,
                                     connected: &mut bool,
                                     payload: &DiscordPresencePayload| {
                    let Some(c) = client.as_mut() else {
                        return;
                    };

                    let details_text = truncate_rpc(&payload.title, 128);
                    let state_text = build_state_text(payload);

                    let mut act = activity::Activity::new()
                        .activity_type(activity::ActivityType::Watching)
                        .details(&details_text)
                        .state(&state_text)
                        .assets(
                            activity::Assets::new()
                                .large_image("cinesoft")
                                .large_text("Cinesoft"),
                        );

                    if !payload.paused && payload.duration > 10.0 && payload.time_pos >= 0.0 {
                        if let Ok(now) = SystemTime::now().duration_since(UNIX_EPOCH) {
                            let now_secs = now.as_secs() as i64;
                            let start = now_secs - (payload.time_pos as i64);
                            let remaining = (payload.duration - payload.time_pos).max(0.0) as i64;
                            let end = now_secs + remaining;
                            act = act.timestamps(activity::Timestamps::new().start(start).end(end));
                        }
                    }

                    if let Err(err) = c.set_activity(act) {
                        log::debug!("Discord RPC set_activity failed: {err}");
                        let _ = c.close();
                        *client = None;
                        *connected = false;
                    }
                };

                while let Ok(cmd) = rx.recv() {
                    match cmd {
                        DiscordCommand::SetEnabled(flag) => {
                            enabled_thread.store(flag, Ordering::SeqCst);
                            if !flag {
                                disconnect(&mut client, &mut connected);
                            } else if let Some(ref payload) = last_payload {
                                last_connect_attempt = None;
                                if ensure_connected(
                                    &mut client,
                                    &mut connected,
                                    &mut last_connect_attempt,
                                ) {
                                    apply_payload(&mut client, &mut connected, payload);
                                }
                            }
                        }
                        DiscordCommand::Update(payload) => {
                            last_payload = Some(payload.clone());
                            if !enabled_thread.load(Ordering::SeqCst) {
                                continue;
                            }
                            if ensure_connected(
                                &mut client,
                                &mut connected,
                                &mut last_connect_attempt,
                            ) {
                                apply_payload(&mut client, &mut connected, &payload);
                            }
                        }
                        DiscordCommand::Clear => {
                            last_payload = None;
                            if connected {
                                if let Some(c) = client.as_mut() {
                                    if c.clear_activity().is_err() {
                                        let _ = c.close();
                                        client = None;
                                        connected = false;
                                    }
                                }
                            }
                        }
                        DiscordCommand::Shutdown => {
                            disconnect(&mut client, &mut connected);
                            break;
                        }
                    }
                }
            })
            .expect("Failed to spawn Discord RPC thread");

        Self { tx, enabled }
    }

    pub fn set_enabled(&self, enabled: bool) {
        self.enabled.store(enabled, Ordering::SeqCst);
        let _ = self.tx.send(DiscordCommand::SetEnabled(enabled));
    }

    pub fn update(&self, payload: DiscordPresencePayload) {
        let _ = self.tx.send(DiscordCommand::Update(payload));
    }

    pub fn clear(&self) {
        let _ = self.tx.send(DiscordCommand::Clear);
    }

    pub fn shutdown(&self) {
        let _ = self.tx.send(DiscordCommand::Shutdown);
    }
}

fn build_state_text(payload: &DiscordPresencePayload) -> String {
    let sub = payload
        .subtitle
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let raw = match (payload.paused, sub) {
        (true, Some(s)) => format!("Paused · {s}"),
        (true, None) => "Paused · Cinesoft".to_string(),
        (false, Some(s)) => s.to_string(),
        (false, None) => match payload.media_type.as_deref() {
            Some("anime") => "Watching Anime · Cinesoft".to_string(),
            Some("tv") | Some("series") => "Watching Series · Cinesoft".to_string(),
            _ => "Watching Movie · Cinesoft".to_string(),
        },
    };
    truncate_rpc(&raw, 128)
}

fn truncate_rpc(s: &str, max_chars: usize) -> String {
    let trimmed = s.trim();
    if trimmed.chars().count() <= max_chars {
        return trimmed.to_string();
    }
    let mut out: String = trimmed.chars().take(max_chars.saturating_sub(1)).collect();
    out.push('…');
    out
}
