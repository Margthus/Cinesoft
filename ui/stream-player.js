// Isolated Stream & Local Embedded Player + Custom WebView2 Hover HUD for Cinesoft.
// Intentionally separated from app.js download logic.

(() => {
  const invoke = (...args) => window.__TAURI__.core.invoke(...args);

  const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  const HUD_HIDE_DELAY_MS = 2800;

  const state = {
    isOpen: false,
    mode: "stream",      // "stream" | "local"
    isLoading: false,
    error: null,
    title: "",
    subtitle: "",
    meta: {
      videoPath: null,
      fileName: "",
      fileSize: 0,
      mediaType: "movie",
      season: null,
      episode: null,
      imdbId: null,
      tmdbId: null,
    },
    session: null,       // StreamSessionInfo from stream_start / stream_switch_file
    streamStats: null,   // StreamStatus from stream_status
    player: null,        // PlayerStateSnapshot from player_get_state
    isFullscreen: false,
    hudVisible: true,
    hudTimer: null,
    pollTimer: null,
    seeking: false,
    seekPreviewTime: 0,
    openMenu: null,      // "audio" | "subs" | "speed" | "files" | null
    lastVolume: 100,
    audioFeedback: null,
    audioError: null,
    subSearch: {
      loading: false,
      error: null,
      lang: "tr",
      results: null,     // SubtitleSearchResult | null
      listOpen: false,
      downloadingUrl: null,
      feedback: null,
    },
  };

  let overlayEl = null;
  let els = {};

  function formatTime(secs) {
    if (!Number.isFinite(secs) || secs < 0) return "00:00";
    const total = Math.floor(secs);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function formatSpeed(bytesPerSec) {
    if (!bytesPerSec || bytesPerSec <= 0) return "0 KB/s";
    if (bytesPerSec >= 1024 * 1024) {
      return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
    }
    return `${Math.round(bytesPerSec / 1024)} KB/s`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let val = bytes;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx++;
    }
    return `${val.toFixed(idx >= 2 ? 2 : 0)} ${units[idx]}`;
  }

  function formatDelay(delay) {
    const val = Number.isFinite(delay) ? delay : 0;
    if (Math.abs(val) < 0.005) return "0.0s";
    return `${val > 0 ? "+" : ""}${val.toFixed(1)}s`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function trackLabel(track, fallbackPrefix) {
    const parts = [];
    if (track.title) parts.push(track.title);
    if (track.lang) parts.push(track.lang.toUpperCase());
    if (track.codec) parts.push(track.codec.toUpperCase());
    if (parts.length === 0) return `${fallbackPrefix} #${track.id}`;
    return parts.join(" · ");
  }

  function extractBaseName(pathStr) {
    if (!pathStr) return "";
    const parts = String(pathStr).split(/[\\/]/);
    return parts[parts.length - 1] || pathStr;
  }

  function ensureOverlay() {
    if (overlayEl && els.hud) return;
    overlayEl = document.getElementById("stream-player-overlay");
    if (!overlayEl) return;

    overlayEl.innerHTML = `
      <div class="sp-backdrop" id="sp-backdrop"></div>

      <div class="sp-center-status" id="sp-center-status" hidden>
        <div class="sp-spinner" id="sp-spinner"></div>
        <div class="sp-status-title" id="sp-status-title">Starting stream...</div>
        <div class="sp-status-sub" id="sp-status-sub">Connecting to peers</div>
        <button type="button" class="btn btn-secondary btn-sm sp-error-close" id="sp-error-close" hidden>Close</button>
      </div>

      <div class="sp-hud" id="sp-hud">
        <!-- Top Bar -->
        <div class="sp-top-bar">
          <div class="sp-top-left">
            <button type="button" class="sp-icon-btn sp-back-btn" id="sp-close-btn" title="Close Player (Esc)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="sp-title-group">
              <div class="sp-title" id="sp-title"></div>
              <div class="sp-subtitle" id="sp-subtitle"></div>
            </div>
          </div>

          <div class="sp-top-right" id="sp-top-stats">
            <div class="sp-stat-pill" id="sp-stat-speed" title="Download Speed">0 KB/s</div>
            <div class="sp-stat-pill" id="sp-stat-peers" title="Connected Peers">0 peers</div>
            <div class="sp-stat-pill" id="sp-stat-buffer" title="Buffered">0%</div>
          </div>
        </div>

        <!-- Middle Click Surface -->
        <div class="sp-click-surface" id="sp-click-surface"></div>

        <!-- Bottom Control Bar -->
        <div class="sp-bottom-bar">
          <!-- Timeline / Seekbar -->
          <div class="sp-timeline-wrap" id="sp-timeline-wrap">
            <div class="sp-timeline-tooltip" id="sp-timeline-tooltip" hidden>00:00</div>
            <div class="sp-timeline-track" id="sp-timeline-track">
              <div class="sp-timeline-buffer" id="sp-timeline-buffer"></div>
              <div class="sp-timeline-progress" id="sp-timeline-progress"></div>
              <div class="sp-timeline-thumb" id="sp-timeline-thumb"></div>
            </div>
          </div>

          <div class="sp-controls-row">
            <div class="sp-controls-left">
              <button type="button" class="sp-icon-btn sp-play-btn" id="sp-play-btn" title="Play / Pause (Space)">
                <svg class="sp-ico-play sp-hidden" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                <svg class="sp-ico-pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>
              </button>

              <button type="button" class="sp-icon-btn" id="sp-back10-btn" title="-10s (Left Arrow)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
                  <path d="M3 3v5h5"></path>
                </svg>
              </button>

              <button type="button" class="sp-icon-btn" id="sp-fwd10-btn" title="+10s (Right Arrow)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 12a9 9 0 1 1-3-6.7L21 8"></path>
                  <path d="M21 3v5h-5"></path>
                </svg>
              </button>

              <div class="sp-volume-group">
                <button type="button" class="sp-icon-btn" id="sp-mute-btn" title="Mute (M)">
                  <svg class="sp-ico-vol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                  </svg>
                  <svg class="sp-ico-muted sp-hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <line x1="23" y1="9" x2="17" y2="15"></line>
                    <line x1="17" y1="9" x2="23" y2="15"></line>
                  </svg>
                </button>
                <input type="range" class="sp-volume-slider" id="sp-volume-slider" min="0" max="150" step="1" value="100" aria-label="Volume" />
              </div>

              <div class="sp-time-display">
                <span id="sp-time-current">00:00</span>
                <span class="sp-time-sep">/</span>
                <span id="sp-time-duration">00:00</span>
              </div>
            </div>

            <div class="sp-controls-right">
              <div class="sp-menu-anchor">
                <button type="button" class="sp-pill-btn" id="sp-files-btn" title="Files / Episodes" hidden>Files</button>
                <div class="sp-popover" id="sp-files-menu" hidden></div>
              </div>

              <div class="sp-menu-anchor">
                <button type="button" class="sp-pill-btn" id="sp-audio-btn" title="Audio Track & Sync">Audio</button>
                <div class="sp-popover sp-popover-audio" id="sp-audio-menu" hidden></div>
              </div>

              <div class="sp-menu-anchor">
                <button type="button" class="sp-pill-btn" id="sp-subs-btn" title="Subtitles & Sync (G / H)">Subtitles</button>
                <div class="sp-popover sp-popover-subs" id="sp-subs-menu" hidden></div>
              </div>

              <div class="sp-menu-anchor">
                <button type="button" class="sp-pill-btn" id="sp-speed-btn" title="Playback Speed">1x</button>
                <div class="sp-popover" id="sp-speed-menu" hidden></div>
              </div>

              <button type="button" class="sp-icon-btn" id="sp-fullscreen-btn" title="Fullscreen (F)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <polyline points="9 21 3 21 3 15"></polyline>
                  <line x1="21" y1="3" x2="14" y2="10"></line>
                  <line x1="3" y1="21" x2="10" y2="14"></line>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    els = {
      backdrop: overlayEl.querySelector("#sp-backdrop"),
      centerStatus: overlayEl.querySelector("#sp-center-status"),
      spinner: overlayEl.querySelector("#sp-spinner"),
      statusTitle: overlayEl.querySelector("#sp-status-title"),
      statusSub: overlayEl.querySelector("#sp-status-sub"),
      errorClose: overlayEl.querySelector("#sp-error-close"),
      hud: overlayEl.querySelector("#sp-hud"),
      closeBtn: overlayEl.querySelector("#sp-close-btn"),
      title: overlayEl.querySelector("#sp-title"),
      subtitle: overlayEl.querySelector("#sp-subtitle"),
      topStats: overlayEl.querySelector("#sp-top-stats"),
      statSpeed: overlayEl.querySelector("#sp-stat-speed"),
      statPeers: overlayEl.querySelector("#sp-stat-peers"),
      statBuffer: overlayEl.querySelector("#sp-stat-buffer"),
      clickSurface: overlayEl.querySelector("#sp-click-surface"),
      timelineWrap: overlayEl.querySelector("#sp-timeline-wrap"),
      timelineTrack: overlayEl.querySelector("#sp-timeline-track"),
      timelineBuffer: overlayEl.querySelector("#sp-timeline-buffer"),
      timelineProgress: overlayEl.querySelector("#sp-timeline-progress"),
      timelineThumb: overlayEl.querySelector("#sp-timeline-thumb"),
      timelineTooltip: overlayEl.querySelector("#sp-timeline-tooltip"),
      playBtn: overlayEl.querySelector("#sp-play-btn"),
      icoPlay: overlayEl.querySelector(".sp-ico-play"),
      icoPause: overlayEl.querySelector(".sp-ico-pause"),
      back10Btn: overlayEl.querySelector("#sp-back10-btn"),
      fwd10Btn: overlayEl.querySelector("#sp-fwd10-btn"),
      muteBtn: overlayEl.querySelector("#sp-mute-btn"),
      icoVol: overlayEl.querySelector(".sp-ico-vol"),
      icoMuted: overlayEl.querySelector(".sp-ico-muted"),
      volumeSlider: overlayEl.querySelector("#sp-volume-slider"),
      timeCurrent: overlayEl.querySelector("#sp-time-current"),
      timeDuration: overlayEl.querySelector("#sp-time-duration"),
      filesBtn: overlayEl.querySelector("#sp-files-btn"),
      filesMenu: overlayEl.querySelector("#sp-files-menu"),
      audioBtn: overlayEl.querySelector("#sp-audio-btn"),
      audioMenu: overlayEl.querySelector("#sp-audio-menu"),
      subsBtn: overlayEl.querySelector("#sp-subs-btn"),
      subsMenu: overlayEl.querySelector("#sp-subs-menu"),
      speedBtn: overlayEl.querySelector("#sp-speed-btn"),
      speedMenu: overlayEl.querySelector("#sp-speed-menu"),
      fullscreenBtn: overlayEl.querySelector("#sp-fullscreen-btn"),
    };

    bindOverlayEvents();
  }

  function showHud(autoHide = true) {
    state.hudVisible = true;
    if (overlayEl) overlayEl.classList.remove("sp-hud-hidden");
    clearTimeout(state.hudTimer);
    if (autoHide && state.isOpen && !state.isLoading && !state.openMenu) {
      const isPaused = state.player ? state.player.paused : false;
      if (!isPaused) {
        state.hudTimer = setTimeout(() => {
          if (state.isOpen && !state.isLoading && !state.openMenu && !state.seeking) {
            const p = state.player ? state.player.paused : false;
            if (!p) {
              state.hudVisible = false;
              if (overlayEl) overlayEl.classList.add("sp-hud-hidden");
            }
          }
        }, HUD_HIDE_DELAY_MS);
      }
    }
  }

  function closeMenus() {
    state.openMenu = null;
    if (!els.audioMenu) return;
    els.filesMenu.hidden = true;
    els.audioMenu.hidden = true;
    els.subsMenu.hidden = true;
    els.speedMenu.hidden = true;
  }

  function toggleMenu(name) {
    const next = state.openMenu === name ? null : name;
    closeMenus();
    state.openMenu = next;
    if (!next) {
      showHud(true);
      return;
    }
    showHud(false);
    renderMenus();
    if (next === "files") els.filesMenu.hidden = false;
    if (next === "audio") els.audioMenu.hidden = false;
    if (next === "subs") els.subsMenu.hidden = false;
    if (next === "speed") els.speedMenu.hidden = false;
  }

  async function adjustAudioDelay(delta) {
    const current = state.player ? Number(state.player.audio_delay || 0) : 0;
    const next = Math.round((current + delta) * 10) / 10;
    await setAudioDelay(next);
  }

  async function setAudioDelay(delay) {
    const clamped = Math.max(-120, Math.min(120, Math.round(delay * 10) / 10));
    try {
      await invoke("player_set_audio_delay", { delay: clamped });
      if (state.player) state.player.audio_delay = clamped;
      if (state.openMenu === "audio") renderAudioMenu();
    } catch (err) {
      console.error("Audio delay update failed:", err);
    }
  }

  async function pickAndAddExternalAudio() {
    state.audioError = null;
    state.audioFeedback = null;
    try {
      const addedName = await invoke("player_pick_and_add_audio");
      if (!addedName) return;
      state.audioFeedback = `Loaded: ${addedName}`;
      try {
        state.player = await invoke("player_get_state");
      } catch (_) {}
    } catch (err) {
      state.audioError = String(err);
    }
    if (state.openMenu === "audio") renderAudioMenu();
  }

  function renderAudioMenu() {
    if (!els.audioMenu) return;

    const audioDelay = state.player ? Number(state.player.audio_delay || 0) : 0;
    const audioTracks = state.player?.audio_tracks || [];

    const feedbackHtml = state.audioFeedback
      ? `<div class="sp-popover-success">${escapeHtml(state.audioFeedback)}</div>`
      : "";
    const errorHtml = state.audioError
      ? `<div class="sp-popover-error">${escapeHtml(state.audioError)}</div>`
      : "";

    els.audioMenu.innerHTML = `
      <div class="sp-popover-title">Audio Sync (seconds)</div>
      <div class="sp-sync-row">
        <button type="button" class="sp-sync-step-btn" id="sp-audio-sync-minus" title="-0.5s">−</button>
        <div class="sp-sync-input-wrap">
          <input
            type="text"
            inputmode="decimal"
            class="sp-sync-input"
            id="sp-audio-sync-input"
            value="${escapeHtml(audioDelay.toFixed(1))}"
            aria-label="Audio delay in seconds"
          />
          <span class="sp-sync-unit">s</span>
        </div>
        <button type="button" class="sp-sync-step-btn" id="sp-audio-sync-plus" title="+0.5s">+</button>
      </div>

      <div class="sp-popover-divider"></div>
      <div class="sp-popover-title">Audio Tracks</div>
      <div class="sp-tracks-list">
        ${
          audioTracks.length === 0
            ? `<div class="sp-popover-empty">Default audio</div>`
            : audioTracks
                .map((tr) => {
                  const active = tr.selected || tr.id === state.player?.current_aid ? "active" : "";
                  return `<button type="button" class="sp-popover-item ${active}" data-aid="${tr.id}">
                    <span class="sp-popover-label">${escapeHtml(trackLabel(tr, "Audio"))}</span>
                  </button>`;
                })
                .join("")
        }
      </div>

      <div class="sp-popover-divider"></div>
      <button type="button" class="sp-add-audio-btn" id="sp-add-audio-btn">+ Add External Audio File</button>
      ${feedbackHtml}
      ${errorHtml}
    `;

    els.audioMenu.querySelector("#sp-audio-sync-minus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      adjustAudioDelay(-0.5);
    });

    els.audioMenu.querySelector("#sp-audio-sync-plus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      adjustAudioDelay(0.5);
    });

    const syncInput = els.audioMenu.querySelector("#sp-audio-sync-input");
    if (syncInput) {
      const commitSyncInput = () => {
        const raw = syncInput.value.trim().replace(",", ".");
        if (raw === "" || raw === "-" || raw === "+") {
          setAudioDelay(0);
          return;
        }
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          setAudioDelay(parsed);
        } else {
          syncInput.value = audioDelay.toFixed(1);
        }
      };
      syncInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          commitSyncInput();
        }
      });
      syncInput.addEventListener("change", commitSyncInput);
      syncInput.addEventListener("click", (e) => e.stopPropagation());
    }

    els.audioMenu.querySelectorAll("[data-aid]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = Number(btn.getAttribute("data-aid"));
        try {
          await invoke("player_set_audio_track", { trackId: id });
          if (state.player) state.player.current_aid = id;
          renderAudioMenu();
        } catch (err) {
          console.error("Audio track switch failed:", err);
        }
      });
    });

    els.audioMenu.querySelector("#sp-add-audio-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      pickAndAddExternalAudio();
    });
  }

  async function adjustSubDelay(delta) {
    const current = state.player ? Number(state.player.sub_delay || 0) : 0;
    const next = Math.round((current + delta) * 10) / 10;
    await setSubDelay(next);
  }

  async function setSubDelay(delay) {
    const clamped = Math.max(-120, Math.min(120, Math.round(delay * 10) / 10));
    try {
      await invoke("player_set_sub_delay", { delay: clamped });
      if (state.player) state.player.sub_delay = clamped;
      if (state.openMenu === "subs") renderSubtitlesMenu();
    } catch (err) {
      console.error("Sub delay update failed:", err);
    }
  }

  async function searchOnlineSubtitles() {
    state.subSearch.loading = true;
    state.subSearch.error = null;
    state.subSearch.feedback = null;
    state.subSearch.listOpen = true;
    renderSubtitlesMenu();

    try {
      const result = await invoke("player_search_subtitles", {
        videoPath: state.mode === "local" ? state.meta.videoPath : null,
        fileName: state.meta.fileName || state.subtitle || "video.mkv",
        videoSize: state.meta.fileSize || 0,
        title: state.title || state.meta.fileName || "Video",
        mediaType: state.meta.mediaType || "movie",
        season: state.meta.season,
        episode: state.meta.episode,
        imdbId: state.meta.imdbId,
        tmdbId: state.meta.tmdbId,
      });
      state.subSearch.results = result;
      state.subSearch.loading = false;
      state.subSearch.listOpen = true;
    } catch (err) {
      state.subSearch.loading = false;
      state.subSearch.error = String(err);
    }
    renderSubtitlesMenu();
  }

  async function downloadAndLoadSubtitle(candidate) {
    if (!candidate?.url) return;
    state.subSearch.downloadingUrl = candidate.url;
    state.subSearch.error = null;
    state.subSearch.feedback = null;
    renderSubtitlesMenu();

    try {
      const saved = await invoke("player_download_and_load_subtitle", {
        videoPath: state.mode === "local" ? state.meta.videoPath : null,
        subtitleUrl: candidate.url,
        langCode: candidate.lang_code || "en",
      });
      state.subSearch.downloadingUrl = null;
      state.subSearch.listOpen = false;
      state.subSearch.feedback = `Loaded: ${saved.file_name}`;
      // Refresh player state immediately so the newly loaded track appears in Tracks
      try {
        state.player = await invoke("player_get_state");
      } catch (_) {}
    } catch (err) {
      state.subSearch.downloadingUrl = null;
      state.subSearch.error = String(err);
    }
    renderSubtitlesMenu();
  }

  function renderSubtitlesMenu() {
    if (!els.subsMenu) return;

    const subDelay = state.player ? Number(state.player.sub_delay || 0) : 0;
    const subTracks = state.player?.subtitle_tracks || [];
    const subOffActive = !state.player?.current_sid ? "active" : "";

    const langOptions = [
      { code: "tr", label: "Türkçe" },
      { code: "en", label: "English" },
      { code: "es", label: "Español" },
      { code: "de", label: "Deutsch" },
      { code: "fr", label: "Français" },
      { code: "all", label: "All Languages" },
    ];

    let onlineBodyHtml = "";
    const showList = state.subSearch.loading || Boolean(state.subSearch.error) || state.subSearch.listOpen;
    if (state.subSearch.loading) {
      onlineBodyHtml = `<div class="sp-popover-empty">Searching OpenSubtitles...</div>`;
    } else if (state.subSearch.error) {
      onlineBodyHtml = `<div class="sp-popover-error">${escapeHtml(state.subSearch.error)}</div>`;
    } else if (state.subSearch.listOpen && state.subSearch.results) {
      const allSubs = state.subSearch.results.candidates || [];
      const filtered =
        state.subSearch.lang === "all"
          ? allSubs
          : allSubs.filter((s) => (s.lang_code || "").toLowerCase() === state.subSearch.lang);

      if (filtered.length === 0) {
        onlineBodyHtml = `<div class="sp-popover-empty">No subtitles found for this language.</div>`;
      } else {
        onlineBodyHtml = filtered
          .slice(0, 25)
          .map((sub, idx) => {
            const isBusy = state.subSearch.downloadingUrl === sub.url;
            const mq = (sub.match_quality || "").toLowerCase();
            const badge =
              mq === "exact"
                ? `<span class="sp-sub-badge exact">Match</span>`
                : mq === "high"
                  ? `<span class="sp-sub-badge">Sync</span>`
                  : "";
            const label =
              sub.file_name ||
              sub.source_label ||
              `${sub.lang_label || sub.lang_code} #${idx + 1}`;
            return `<button type="button" class="sp-popover-item sp-online-sub-item" data-sub-idx="${idx}" ${isBusy ? "disabled" : ""}>
              <span class="sp-popover-label" title="${escapeHtml(label)}">${isBusy ? "Loading..." : escapeHtml(label)}</span>
              <span class="sp-popover-meta">${badge}${escapeHtml((sub.lang_code || "").toUpperCase())}</span>
            </button>`;
          })
          .join("");
      }
    }

    const feedbackHtml = state.subSearch.feedback
      ? `<div class="sp-popover-success">${escapeHtml(state.subSearch.feedback)}</div>`
      : "";

    els.subsMenu.innerHTML = `
      <div class="sp-popover-title">Subtitle Sync (seconds)</div>
      <div class="sp-sync-row">
        <button type="button" class="sp-sync-step-btn" id="sp-sync-minus" title="-0.5s (G)">−</button>
        <div class="sp-sync-input-wrap">
          <input
            type="text"
            inputmode="decimal"
            class="sp-sync-input"
            id="sp-sync-input"
            value="${escapeHtml(subDelay.toFixed(1))}"
            aria-label="Subtitle delay in seconds"
          />
          <span class="sp-sync-unit">s</span>
        </div>
        <button type="button" class="sp-sync-step-btn" id="sp-sync-plus" title="+0.5s (H)">+</button>
      </div>

      <div class="sp-popover-divider"></div>
      <div class="sp-popover-title">Tracks</div>
      <div class="sp-tracks-list">
        <button type="button" class="sp-popover-item ${subOffActive}" data-sid="0">
          <span class="sp-popover-label">Off</span>
        </button>
        ${subTracks
          .map((tr) => {
            const active = tr.selected || tr.id === state.player?.current_sid ? "active" : "";
            return `<button type="button" class="sp-popover-item ${active}" data-sid="${tr.id}">
              <span class="sp-popover-label">${escapeHtml(trackLabel(tr, "Subtitle"))}</span>
            </button>`;
          })
          .join("")}
      </div>

      <div class="sp-popover-divider"></div>
      <div class="sp-popover-title">Download Subtitle (OpenSubtitles)</div>
      <div class="sp-sub-search-bar">
        <select class="sp-sub-lang-select" id="sp-sub-lang-select">
          ${langOptions
            .map(
              (o) =>
                `<option value="${o.code}" ${state.subSearch.lang === o.code ? "selected" : ""}>${escapeHtml(o.label)}</option>`
            )
            .join("")}
        </select>
        <button type="button" class="sp-sub-search-btn" id="sp-sub-search-btn" ${state.subSearch.loading ? "disabled" : ""}>
          ${state.subSearch.loading ? "..." : "Search"}
        </button>
      </div>
      ${feedbackHtml}
      ${showList ? `<div class="sp-online-subs-list">${onlineBodyHtml}</div>` : ""}
    `;

    els.subsMenu.querySelector("#sp-sync-minus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      adjustSubDelay(-0.5);
    });

    els.subsMenu.querySelector("#sp-sync-plus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      adjustSubDelay(0.5);
    });

    const syncInput = els.subsMenu.querySelector("#sp-sync-input");
    if (syncInput) {
      const commitSyncInput = () => {
        const raw = syncInput.value.trim().replace(",", ".");
        if (raw === "" || raw === "-" || raw === "+") {
          setSubDelay(0);
          return;
        }
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          setSubDelay(parsed);
        } else {
          syncInput.value = subDelay.toFixed(1);
        }
      };
      syncInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          commitSyncInput();
        }
      });
      syncInput.addEventListener("change", commitSyncInput);
      syncInput.addEventListener("click", (e) => e.stopPropagation());
    }

    els.subsMenu.querySelectorAll("[data-sid]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = Number(btn.getAttribute("data-sid"));
        try {
          await invoke("player_set_subtitle_track", { trackId: id > 0 ? id : null });
          if (state.player) state.player.current_sid = id > 0 ? id : null;
          renderSubtitlesMenu();
        } catch (err) {
          console.error("Subtitle track switch failed:", err);
        }
      });
    });

    els.subsMenu.querySelector("#sp-sub-lang-select")?.addEventListener("change", (e) => {
      e.stopPropagation();
      state.subSearch.lang = e.target.value;
      if (state.subSearch.results) {
        state.subSearch.listOpen = true;
      }
      renderSubtitlesMenu();
    });

    els.subsMenu.querySelector("#sp-sub-search-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      searchOnlineSubtitles();
    });

    if (state.subSearch.results) {
      const allSubs = state.subSearch.results.candidates || [];
      const filtered =
        state.subSearch.lang === "all"
          ? allSubs
          : allSubs.filter((s) => (s.lang_code || "").toLowerCase() === state.subSearch.lang);

      els.subsMenu.querySelectorAll("[data-sub-idx]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const idx = Number(btn.getAttribute("data-sub-idx"));
          const sub = filtered[idx];
          if (sub) downloadAndLoadSubtitle(sub);
        });
      });
    }
  }

  function renderMenus() {
    // Files / Episodes menu (only in stream mode with multi-file torrents)
    if (state.mode === "stream" && state.session && state.session.files) {
      const videoFiles = state.session.files.filter((f) => f.is_video);
      const list = videoFiles.length > 0 ? videoFiles : state.session.files;
      els.filesBtn.hidden = list.length <= 1;
      els.filesMenu.innerHTML =
        `<div class="sp-popover-title">Files</div>` +
        list
          .map((f) => {
            const active = f.idx === state.session.file_idx ? "active" : "";
            return `<button type="button" class="sp-popover-item ${active}" data-file-idx="${f.idx}">
              <span class="sp-popover-label">${escapeHtml(f.name)}</span>
              <span class="sp-popover-meta">${escapeHtml(formatBytes(f.size))}</span>
            </button>`;
          })
          .join("");
      els.filesMenu.querySelectorAll("[data-file-idx]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const idx = Number(btn.getAttribute("data-file-idx"));
          closeMenus();
          await switchStreamFile(idx);
        });
      });
    } else {
      els.filesBtn.hidden = true;
    }

    // Audio tracks + Sync + External Audio menu
    renderAudioMenu();

    // Subtitles + Sync + OpenSubtitles menu
    renderSubtitlesMenu();

    // Speed menu
    const curSpeed = state.player?.speed || 1.0;
    els.speedMenu.innerHTML =
      `<div class="sp-popover-title">Playback Speed</div>` +
      SPEED_OPTIONS.map((sp) => {
        const active = Math.abs(curSpeed - sp) < 0.05 ? "active" : "";
        return `<button type="button" class="sp-popover-item ${active}" data-speed="${sp}">
          <span class="sp-popover-label">${sp}x</span>
        </button>`;
      }).join("");
    els.speedMenu.querySelectorAll("[data-speed]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sp = Number(btn.getAttribute("data-speed"));
        closeMenus();
        try {
          await invoke("player_set_speed", { speed: sp });
          els.speedBtn.textContent = `${sp}x`;
        } catch (err) {
          console.error("Speed change failed:", err);
        }
      });
    });
  }

  function bindOverlayEvents() {
    overlayEl.addEventListener("mousemove", () => showHud(true));
    overlayEl.addEventListener("mousedown", () => showHud(true));

    els.closeBtn.addEventListener("click", () => closePlayer());
    els.errorClose.addEventListener("click", () => closePlayer());

    els.clickSurface.addEventListener("click", () => {
      if (state.openMenu) {
        closeMenus();
        return;
      }
      togglePlayPause();
    });

    els.clickSurface.addEventListener("dblclick", () => {
      toggleFullscreen();
    });

    els.playBtn.addEventListener("click", () => togglePlayPause());
    els.back10Btn.addEventListener("click", () => seekRelative(-10));
    els.fwd10Btn.addEventListener("click", () => seekRelative(10));
    els.fullscreenBtn.addEventListener("click", () => toggleFullscreen());

    els.muteBtn.addEventListener("click", async () => {
      const nextMute = !(state.player?.muted);
      try {
        await invoke("player_set_mute", { muted: nextMute });
      } catch (err) {
        console.error(err);
      }
    });

    els.volumeSlider.addEventListener("input", async (e) => {
      const vol = Number(e.target.value);
      state.lastVolume = vol;
      try {
        await invoke("player_set_volume", { volume: vol });
        if (vol > 0 && state.player?.muted) {
          await invoke("player_set_mute", { muted: false });
        }
      } catch (err) {
        console.error(err);
      }
    });

    els.filesBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("files");
    });
    els.audioBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("audio");
    });
    els.subsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("subs");
    });
    els.speedBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("speed");
    });

    // Prevent clicks inside popovers from closing the menu
    [els.filesMenu, els.audioMenu, els.subsMenu, els.speedMenu].forEach((menu) => {
      menu.addEventListener("click", (e) => e.stopPropagation());
    });

    // Timeline seeking (click + drag + hover preview)
    const calcTimeFromEvent = (clientX) => {
      const rect = els.timelineTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const dur = state.player?.duration || 0;
      return { ratio, seconds: ratio * dur };
    };

    els.timelineWrap.addEventListener("mousemove", (e) => {
      const dur = state.player?.duration || 0;
      if (dur <= 0) return;
      const { ratio, seconds } = calcTimeFromEvent(e.clientX);
      els.timelineTooltip.hidden = false;
      els.timelineTooltip.textContent = formatTime(seconds);
      els.timelineTooltip.style.left = `${(ratio * 100).toFixed(2)}%`;
      if (state.seeking) {
        state.seekPreviewTime = seconds;
        updateTimelineVisuals(seconds, dur, state.player?.demuxer_cache_time || 0);
      }
    });

    els.timelineWrap.addEventListener("mouseleave", () => {
      if (!state.seeking) {
        els.timelineTooltip.hidden = true;
      }
    });

    els.timelineWrap.addEventListener("mousedown", (e) => {
      const dur = state.player?.duration || 0;
      if (dur <= 0) return;
      state.seeking = true;
      const { seconds } = calcTimeFromEvent(e.clientX);
      state.seekPreviewTime = seconds;
      updateTimelineVisuals(seconds, dur, state.player?.demuxer_cache_time || 0);

      const onMove = (ev) => {
        const res = calcTimeFromEvent(ev.clientX);
        state.seekPreviewTime = res.seconds;
        updateTimelineVisuals(res.seconds, dur, state.player?.demuxer_cache_time || 0);
      };

      const onUp = async (ev) => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        const res = calcTimeFromEvent(ev.clientX);
        state.seeking = false;
        els.timelineTooltip.hidden = true;
        try {
          await invoke("player_seek", { seconds: res.seconds, relative: false });
        } catch (err) {
          console.error("Seek failed:", err);
        }
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });

    window.addEventListener("keydown", handleKeyDown);
  }

  function handleKeyDown(e) {
    if (!state.isOpen) return;
    if (
      e.target &&
      (e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.tagName === "SELECT")
    ) {
      if (e.target.id !== "sp-volume-slider") return;
    }

    switch (e.code) {
      case "Space":
      case "KeyK":
        e.preventDefault();
        showHud(true);
        togglePlayPause();
        break;
      case "ArrowLeft":
        e.preventDefault();
        showHud(true);
        seekRelative(-10);
        break;
      case "ArrowRight":
        e.preventDefault();
        showHud(true);
        seekRelative(10);
        break;
      case "ArrowUp":
        e.preventDefault();
        showHud(true);
        adjustVolume(5);
        break;
      case "ArrowDown":
        e.preventDefault();
        showHud(true);
        adjustVolume(-5);
        break;
      case "KeyM":
        e.preventDefault();
        showHud(true);
        invoke("player_set_mute", { muted: !(state.player?.muted) }).catch(console.error);
        break;
      case "KeyG":
        e.preventDefault();
        showHud(true);
        adjustSubDelay(-0.5);
        break;
      case "KeyH":
        e.preventDefault();
        showHud(true);
        adjustSubDelay(0.5);
        break;
      case "KeyF":
        e.preventDefault();
        showHud(true);
        toggleFullscreen();
        break;
      case "Escape":
        e.preventDefault();
        if (state.openMenu) {
          closeMenus();
        } else if (state.isFullscreen) {
          toggleFullscreen();
        } else {
          closePlayer();
        }
        break;
      default:
        break;
    }
  }

  async function togglePlayPause() {
    if (state.isLoading || state.error) return;
    try {
      const paused = await invoke("player_toggle_pause");
      if (state.player) state.player.paused = paused;
      updatePlayButton(paused);
      showHud(!paused);
    } catch (err) {
      console.error("Toggle pause failed:", err);
    }
  }

  async function seekRelative(delta) {
    if (state.isLoading || state.error) return;
    try {
      await invoke("player_seek", { seconds: delta, relative: true });
    } catch (err) {
      console.error("Seek failed:", err);
    }
  }

  async function adjustVolume(delta) {
    const cur = state.player ? state.player.volume : state.lastVolume;
    const next = Math.max(0, Math.min(150, Math.round(cur + delta)));
    state.lastVolume = next;
    if (els.volumeSlider) els.volumeSlider.value = String(next);
    try {
      await invoke("player_set_volume", { volume: next });
    } catch (err) {
      console.error(err);
    }
  }

  async function toggleFullscreen() {
    try {
      state.isFullscreen = await invoke("player_toggle_fullscreen");
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  }

  function updatePlayButton(paused) {
    if (!els.icoPlay) return;
    els.icoPlay.classList.toggle("sp-hidden", !paused);
    els.icoPause.classList.toggle("sp-hidden", paused);
  }

  function updateTimelineVisuals(timePos, duration, cacheTime) {
    if (!els.timelineProgress) return;
    const pct = duration > 0 ? Math.max(0, Math.min(100, (timePos / duration) * 100)) : 0;
    const bufPct =
      duration > 0 ? Math.max(pct, Math.min(100, (cacheTime / duration) * 100)) : 0;
    els.timelineProgress.style.width = `${pct.toFixed(2)}%`;
    els.timelineThumb.style.left = `${pct.toFixed(2)}%`;
    els.timelineBuffer.style.width = `${bufPct.toFixed(2)}%`;
    els.timeCurrent.textContent = formatTime(timePos);
    els.timeDuration.textContent = formatTime(duration);
  }

  function renderTelemetryAndPlayer() {
    if (!state.isOpen || !els.hud) return;

    const st = state.streamStats;
    if (state.mode === "stream" && st && st.active) {
      els.statSpeed.textContent = formatSpeed(st.download_speed_bytes);
      els.statPeers.textContent = `${st.peers_live} peers`;
      els.statBuffer.textContent = `${st.progress_percent.toFixed(1)}%`;
    }

    const p = state.player;
    if (p && p.open) {
      updatePlayButton(p.paused);
      if (!state.seeking) {
        updateTimelineVisuals(p.time_pos, p.duration, p.demuxer_cache_time);
      }

      const muted = p.muted || p.volume <= 0.1;
      els.icoVol.classList.toggle("sp-hidden", muted);
      els.icoMuted.classList.toggle("sp-hidden", !muted);
      if (document.activeElement !== els.volumeSlider) {
        els.volumeSlider.value = String(Math.round(p.volume));
      }

      els.speedBtn.textContent = `${Number(p.speed.toFixed(2))}x`;

      const showBuffering =
        !state.isLoading &&
        !state.error &&
        (p.buffering || (p.duration <= 0 && !p.eof_reached));
      if (showBuffering) {
        els.centerStatus.hidden = false;
        els.spinner.hidden = false;
        els.errorClose.hidden = true;
        els.statusTitle.textContent =
          state.mode === "stream" ? "Buffering..." : "Loading video...";
        if (state.mode === "stream") {
          const spd = st ? formatSpeed(st.download_speed_bytes) : "0 KB/s";
          const peers = st ? st.peers_live : 0;
          els.statusSub.textContent = `${spd} · ${peers} peers`;
        } else {
          els.statusSub.textContent = state.subtitle;
        }
      } else if (!state.isLoading && !state.error) {
        els.centerStatus.hidden = true;
      }

      if ((p.duration > 0 || p.time_pos > 0) && !state.isLoading && !state.error) {
        els.backdrop.classList.add("sp-backdrop-transparent");
      }
    }
  }

  function startPolling() {
    stopPolling();
    state.pollTimer = setInterval(async () => {
      if (!state.isOpen) return;
      try {
        if (state.mode === "stream") {
          const [streamStats, playerState] = await Promise.all([
            invoke("stream_status"),
            invoke("player_get_state"),
          ]);
          state.streamStats = streamStats;
          state.player = playerState;
        } else {
          state.player = await invoke("player_get_state");
        }
        renderTelemetryAndPlayer();
      } catch (err) {
        console.warn("Player poll warning:", err);
      }
    }, 300);
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function switchStreamFile(fileIdx) {
    if (!state.isOpen || state.mode !== "stream") return;
    state.isLoading = true;
    state.error = null;
    state.subSearch.results = null;
    state.subSearch.feedback = null;
    els.backdrop.classList.remove("sp-backdrop-transparent");
    els.centerStatus.hidden = false;
    els.spinner.hidden = false;
    els.errorClose.hidden = true;
    els.statusTitle.textContent = "Switching file...";
    els.statusSub.textContent = "Preparing stream";
    showHud(false);

    try {
      const session = await invoke("stream_switch_file", { fileIdx });
      state.session = session;
      state.meta.fileName = session.file_name;
      state.meta.fileSize = session.file_size;
      els.subtitle.textContent = session.file_name;
      await invoke("player_open", { url: session.stream_url });
      state.isLoading = false;
      renderMenus();
      showHud(true);
    } catch (err) {
      state.isLoading = false;
      state.error = String(err);
      els.spinner.hidden = true;
      els.statusTitle.textContent = "Stream Error";
      els.statusSub.textContent = state.error;
      els.errorClose.hidden = false;
    }
  }

  function resetSubSearch(preferredLang) {
    state.audioFeedback = null;
    state.audioError = null;
    const lang = (preferredLang || "tr").toLowerCase();
    const supported = ["tr", "en", "es", "de", "fr"];
    state.subSearch = {
      loading: false,
      error: null,
      lang: supported.includes(lang) ? lang : "en",
      results: null,
      listOpen: false,
      downloadingUrl: null,
      feedback: null,
    };
  }

  async function startFromSource(streamSource, opts = {}) {
    ensureOverlay();
    if (!overlayEl) return;

    if (typeof opts.closeSourcesModal === "function") {
      opts.closeSourcesModal();
    }

    state.isOpen = true;
    state.mode = "stream";
    state.isLoading = true;
    state.error = null;
    state.session = null;
    state.streamStats = null;
    state.player = null;
    state.isFullscreen = false;
    resetSubSearch(opts.preferredLang);
    closeMenus();

    const displayTitle = opts.displayTitle || streamSource.title || "Stream";
    state.title = displayTitle;
    state.subtitle = streamSource.filename || streamSource.title || "";
    state.meta = {
      videoPath: null,
      fileName: streamSource.filename || streamSource.title || "video.mkv",
      fileSize: streamSource.video_size || 0,
      mediaType: opts.mediaType || "movie",
      season: opts.isEpisodic ? (opts.selectedSeason ?? null) : null,
      episode: opts.isEpisodic ? (opts.selectedEpisode ?? null) : null,
      imdbId: opts.imdbId || null,
      tmdbId: opts.tmdbId || null,
    };

    els.title.textContent = state.title;
    els.subtitle.textContent = state.subtitle;
    els.topStats.hidden = false;
    els.statSpeed.textContent = "0 KB/s";
    els.statPeers.textContent = "0 peers";
    els.statBuffer.textContent = "0%";
    els.filesBtn.hidden = true;
    updateTimelineVisuals(0, 0, 0);

    els.backdrop.classList.remove("sp-backdrop-transparent");
    els.centerStatus.hidden = false;
    els.spinner.hidden = false;
    els.errorClose.hidden = true;
    els.statusTitle.textContent = "Starting stream...";
    els.statusSub.textContent = "Fetching torrent metadata & connecting to peers";

    document.body.classList.add("player-active");
    overlayEl.hidden = false;
    showHud(false);
    startPolling();

    try {
      const fileIdx =
        typeof streamSource.file_idx === "number" && Number.isInteger(streamSource.file_idx)
          ? streamSource.file_idx
          : null;

      const session = await invoke("stream_start", {
        magnetOrHash: streamSource.info_hash,
        displayName: displayTitle,
        sources: Array.isArray(streamSource.sources) ? streamSource.sources : [],
        fileIdx,
      });

      if (!state.isOpen) {
        await invoke("stream_stop").catch(() => {});
        return;
      }

      state.session = session;
      state.meta.fileName = session.file_name || state.meta.fileName;
      state.meta.fileSize = session.file_size || state.meta.fileSize;
      els.subtitle.textContent = session.file_name || state.subtitle;
      els.statusTitle.textContent = "Opening video...";
      els.statusSub.textContent = session.file_name;

      const videoFiles = (session.files || []).filter((f) => f.is_video);
      els.filesBtn.hidden = videoFiles.length <= 1;

      await invoke("player_open", { url: session.stream_url });

      if (!state.isOpen) {
        await invoke("player_close").catch(() => {});
        await invoke("stream_stop").catch(() => {});
        return;
      }

      state.isLoading = false;
      showHud(true);
    } catch (err) {
      if (!state.isOpen) return;
      state.isLoading = false;
      state.error = String(err);
      els.spinner.hidden = true;
      els.statusTitle.textContent = "Could not start stream";
      els.statusSub.textContent = state.error;
      els.errorClose.hidden = false;
      showHud(false);
    }
  }

  async function startFromLocalFile(filePath, opts = {}) {
    ensureOverlay();
    if (!overlayEl || !filePath) return;

    if (typeof opts.onBeforeOpen === "function") {
      opts.onBeforeOpen();
    }

    state.isOpen = true;
    state.mode = "local";
    state.isLoading = true;
    state.error = null;
    state.session = null;
    state.streamStats = null;
    state.player = null;
    state.isFullscreen = false;
    resetSubSearch(opts.preferredLang);
    closeMenus();

    const fileName = opts.fileName || extractBaseName(filePath);
    state.title = opts.title || fileName;
    state.subtitle = fileName;
    state.meta = {
      videoPath: filePath,
      fileName,
      fileSize: opts.fileSize || 0,
      mediaType: opts.mediaType || "movie",
      season: opts.season ?? null,
      episode: opts.episode ?? null,
      imdbId: opts.imdbId || null,
      tmdbId: opts.tmdbId || null,
    };

    els.title.textContent = state.title;
    els.subtitle.textContent = state.subtitle;
    els.topStats.hidden = true;
    els.filesBtn.hidden = true;
    updateTimelineVisuals(0, 0, 0);

    els.backdrop.classList.remove("sp-backdrop-transparent");
    els.centerStatus.hidden = false;
    els.spinner.hidden = false;
    els.errorClose.hidden = true;
    els.statusTitle.textContent = "Opening video...";
    els.statusSub.textContent = fileName;

    document.body.classList.add("player-active");
    overlayEl.hidden = false;
    showHud(false);
    startPolling();

    try {
      await invoke("player_open", { url: filePath });

      if (!state.isOpen) {
        await invoke("player_close").catch(() => {});
        return;
      }

      state.isLoading = false;
      showHud(true);
    } catch (err) {
      if (!state.isOpen) return;
      state.isLoading = false;
      state.error = String(err);
      els.spinner.hidden = true;
      els.statusTitle.textContent = "Could not open video";
      els.statusSub.textContent = state.error;
      els.errorClose.hidden = false;
      showHud(false);
    }
  }

  async function closePlayer() {
    if (!state.isOpen) return;
    const wasStream = state.mode === "stream";
    state.isOpen = false;
    state.isLoading = false;
    state.error = null;
    state.isFullscreen = false;
    clearTimeout(state.hudTimer);
    stopPolling();
    closeMenus();

    document.body.classList.remove("player-active");
    if (overlayEl) {
      overlayEl.hidden = true;
      overlayEl.classList.remove("sp-hud-hidden");
    }

    try {
      await invoke("player_close");
    } catch (err) {
      console.warn("player_close warning:", err);
    }

    if (wasStream) {
      try {
        await invoke("stream_stop");
      } catch (err) {
        console.warn("stream_stop warning:", err);
      }
    }
  }

  if (window.__TAURI__?.event?.listen) {
    window.__TAURI__.event.listen("player:force-close", () => {
      closePlayer();
    });
  }

  window.CinesoftStreamPlayer = {
    startFromSource,
    startFromLocalFile,
    close: closePlayer,
    isOpen: () => state.isOpen,
  };
})();
