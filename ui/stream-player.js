// Isolated Stream & Local Embedded Player + Custom WebView2 Hover HUD for Cinesoft.
// Intentionally separated from app.js download logic.

(() => {
  const invoke = (...args) => window.__TAURI__.core.invoke(...args);

  const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  const ANIME4K_OPTIONS = [
    { id: "off", label: "Off", desc: "Original video" },
    { id: "mode_a", label: "Mode A (Fast)", desc: "Crisp 1080p restoration" },
    { id: "mode_b", label: "Mode B (Soft)", desc: "Softer anti-aliasing & restore" },
    { id: "mode_c", label: "Mode C (Upscale)", desc: "Low-res upscale + denoise" },
  ];
  const HUD_HIDE_DELAY_MS = 2800;
  const CLICK_DEBOUNCE_MS = 220;
  const WATCH_PROGRESS_STORAGE_KEY = "cinesoft_watch_progress_v1";

  function pt(key, params, fallback) {
    const fn = window.CinesoftI18n?.t;
    if (typeof fn === "function") {
      const translated = fn(key, params);
      if (translated && translated !== key) return translated;
    }
    let out = fallback || key;
    if (params && typeof params === "object") {
      out = out.replace(/\{(\w+)\}/g, (m, name) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m
      );
    }
    return out;
  }
  const WATCH_PROGRESS_MAX_ITEMS = 200;
  const SUB_PREFS_STORAGE_KEY = "cinesoft_player_sub_prefs_v1";
  const ANIME4K_PREF_STORAGE_KEY = "cinesoft_player_anime4k_v1";
  const NEXT_EP_COUNTDOWN_SECS = 8;

  function loadAnime4kPref() {
    try {
      const val = localStorage.getItem(ANIME4K_PREF_STORAGE_KEY);
      if (val && ANIME4K_OPTIONS.some((o) => o.id === val)) return val;
    } catch (_) {}
    return "off";
  }

  function saveAnime4kPref(mode) {
    try {
      localStorage.setItem(ANIME4K_PREF_STORAGE_KEY, mode);
    } catch (_) {}
  }

  function loadSubPrefs() {
    try {
      const raw = localStorage.getItem(SUB_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const scale = Number(parsed?.scale);
        const pos = Number(parsed?.pos);
        return {
          scale: Number.isFinite(scale) ? Math.max(0.4, Math.min(2.5, scale)) : 1.0,
          pos: Number.isFinite(pos) ? Math.max(10, Math.min(100, Math.round(pos))) : 100,
        };
      }
    } catch (_) {}
    return { scale: 1.0, pos: 100 };
  }

  function saveSubPrefs(prefs) {
    try {
      localStorage.setItem(SUB_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  const state = {
    isOpen: false,
    requestSeq: 0,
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
      anilistId: null,
      malId: null,
      posterUrl: "",
      backdropUrl: "",
      infoHash: null,
      fileIdx: null,
      sources: [],
    },
    session: null,       // StreamSessionInfo from stream_start / stream_switch_file
    streamStats: null,   // StreamStatus from stream_status
    player: null,        // PlayerStateSnapshot from player_get_state
    isFullscreen: false,
    hudVisible: true,
    hudTimer: null,
    clickTimer: null,
    osdTimer: null,
    resumeTimer: null,
    resumeChecked: false,
    resumeTargetTime: 0,
    resumeProtectedTime: 0,
    finishedEmitted: false,
    lastProgressSaveAt: 0,
    nextEpTimer: null,
    nextEpCountdown: 0,
    nextEpTargetIdx: null,
    nextEpDismissedForIdx: null,
    subPrefs: loadSubPrefs(),
    anime4kMode: loadAnime4kPref(),
    aniskipSegments: [],
    aniskipFetchedKey: null,
    activeSkipSegment: null,
    dismissedSkipIds: new Set(),
    renderedChaptersSig: "",
    lastDiscordSyncAt: 0,
    lastDiscordSig: "",
    pollTimer: null,
    pollSeq: 0,
    seeking: false,
    seekPreviewTime: 0,
    openMenu: null,      // "audio" | "subs" | "speed" | "files" | "anime4k" | null
    filesSearchQuery: "",
    lastVolume: 100,
    audioFeedback: null,
    audioError: null,
    subSearchSeq: 0,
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

  function parseSeasonEpisodeFromName(fileName, filePath, fallbackSeason = null) {
    const candidates = [fileName, filePath].filter(Boolean).map(String);
    for (const raw of candidates) {
      // Standard S01E02 / S1.E2 / S01 - E02
      let m = raw.match(/(?:^|[\s._\-\[\(])S(\d{1,2})[\s._\-]*E(\d{1,4})(?=$|[\s._\-\]\)]|E\d)/i);
      if (m) {
        return { season: Number(m[1]), episode: Number(m[2]) };
      }
      // Alternate 1x02 / 01x02
      m = raw.match(/(?:^|[\s._\-\[\(])(\d{1,2})x(\d{1,3})(?=$|[\s._\-\]\)])/i);
      if (m) {
        return { season: Number(m[1]), episode: Number(m[2]) };
      }
      // Verbose "Season 1 Episode 2"
      m = raw.match(/Season[\s._\-]*(\d{1,2})[\s._\-]*Episode[\s._\-]*(\d{1,4})/i);
      if (m) {
        return { season: Number(m[1]), episode: Number(m[2]) };
      }
    }

    // Fallback: folder has Season X and filename has E02 / EP02 / " - 02 "
    let season = fallbackSeason;
    if (filePath) {
      const folderSeason = String(filePath).match(/(?:Season|S)[\s._\-]*(\d{1,2})(?:[\\/]|$)/i);
      if (folderSeason) {
        season = Number(folderSeason[1]);
      }
    }

    if (season != null && fileName) {
      const epMatch =
        String(fileName).match(/(?:^|[\s._\-\[\(])(?:EP?|Episode)[\s._\-]*(\d{1,4})(?=$|[\s._\-\]\)])/i) ||
        String(fileName).match(/\s-\s(\d{1,4})(?=$|[\s._\-\[\(])/);
      if (epMatch) {
        const epNum = Number(epMatch[1]);
        if (epNum > 0 && epNum < 1900) {
          return { season, episode: epNum };
        }
      }
    }

    return null;
  }

  function loadWatchProgressMap() {
    try {
      const raw = localStorage.getItem(WATCH_PROGRESS_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function persistWatchProgressMap(map) {
    try {
      const entries = Object.entries(map);
      if (entries.length > WATCH_PROGRESS_MAX_ITEMS) {
        entries.sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));
        map = Object.fromEntries(entries.slice(0, WATCH_PROGRESS_MAX_ITEMS));
      }
      localStorage.setItem(WATCH_PROGRESS_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function getWatchProgressKey() {
    if (state.mode === "local" && state.meta.videoPath) {
      return `local:${String(state.meta.videoPath).toLowerCase()}`;
    }
    if (state.mode === "stream") {
      if (state.meta.imdbId) {
        if (state.meta.season != null && state.meta.episode != null) {
          return `ep:${state.meta.imdbId}:S${state.meta.season}E${state.meta.episode}`;
        }
        const vidCount = state.session?.files
          ? state.session.files.filter((f) => f.is_video).length
          : 0;
        if (vidCount <= 1) {
          return `movie:${state.meta.imdbId}`;
        }
      }
      if (state.session?.info_hash) {
        return `stream:${state.session.info_hash}:${state.session.file_idx}`;
      }
    }
    return null;
  }

  function saveWatchProgress(force = false) {
    const p = state.player;
    if (!p || !p.open || !Number.isFinite(p.duration) || p.duration <= 60) return;
    const key = getWatchProgressKey();
    if (!key) return;

    // Protect a saved resume position from being overwritten if the user opened
    // the video from the beginning without clicking Resume or explicitly dismissing it.
    if (state.resumeProtectedTime > 0) {
      if (p.time_pos >= state.resumeProtectedTime - 10) {
        state.resumeProtectedTime = 0;
      } else {
        return;
      }
    }

    const now = Date.now();
    if (!force && now - state.lastProgressSaveAt < 5000) return;
    state.lastProgressSaveAt = now;

    const map = loadWatchProgressMap();
    const ratio = p.time_pos / p.duration;
    const remaining = p.duration - p.time_pos;

    if (p.eof_reached || (ratio >= 0.93 && remaining < 180)) {
      if (key in map) {
        delete map[key];
        persistWatchProgressMap(map);
        window.dispatchEvent(new CustomEvent("cinesoft:watch-progress-updated"));
      }
      if (!state.finishedEmitted) {
        state.finishedEmitted = true;
        window.dispatchEvent(
          new CustomEvent("cinesoft:media-finished", {
            detail: {
              mode: state.mode,
              videoPath: state.mode === "local" ? state.meta.videoPath || null : null,
              mediaType: state.meta.mediaType || null,
              tmdbId: state.meta.tmdbId ?? null,
              anilistId: state.meta.anilistId ?? null,
            },
          })
        );
      }
      return;
    }

    if (p.time_pos >= 15) {
      map[key] = {
        timePos: Math.floor(p.time_pos),
        duration: Math.floor(p.duration),
        updatedAt: now,
        mode: state.mode,
        title: state.title || state.meta.fileName || "Untitled",
        mediaType: state.meta.mediaType || "movie",
        tmdbId: state.meta.tmdbId ?? null,
        anilistId: state.meta.anilistId ?? null,
        imdbId: state.meta.imdbId || null,
        malId: state.meta.malId ?? null,
        posterUrl: state.meta.posterUrl || "",
        backdropUrl: state.meta.backdropUrl || "",
        season: state.meta.season ?? null,
        episode: state.meta.episode ?? null,
        videoPath: state.mode === "local" ? state.meta.videoPath : null,
        fileName: state.meta.fileName || "",
        fileSize: state.meta.fileSize || 0,
        infoHash: state.session?.info_hash || state.meta.infoHash || null,
        fileIdx: state.session?.file_idx ?? state.meta.fileIdx ?? null,
        sources: Array.isArray(state.meta.sources) ? state.meta.sources : [],
      };
      persistWatchProgressMap(map);
      if (force) {
        window.dispatchEvent(new CustomEvent("cinesoft:watch-progress-updated"));
      }
    }
  }

  function extractChapterSkipSegments(chapters, duration) {
    if (!Array.isArray(chapters) || chapters.length === 0 || !Number.isFinite(duration) || duration <= 60) {
      return [];
    }
    const introRe = /^(?:op|opening|intro|theme(?:\s+song)?|title\s+sequence|main\s+title)\b/i;
    const outroRe = /^(?:ed|ending|outro|credits|end\s+credits|preview|next\s+episode)\b/i;
    const recapRe = /^(?:recap|previously(?:\s+on)?|summary)\b/i;

    const segments = [];
    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      const title = String(ch.title || "").trim();
      if (!title) continue;
      let skipType = null;
      if (introRe.test(title)) skipType = "op";
      else if (outroRe.test(title)) skipType = "ed";
      else if (recapRe.test(title)) skipType = "recap";
      if (!skipType) continue;

      const start = Number(ch.time);
      const nextTime = i + 1 < chapters.length ? Number(chapters[i + 1].time) : duration;
      const end = Number.isFinite(nextTime) && nextTime > start ? nextTime : duration;
      const len = end - start;
      if (len >= 12 && len <= 260) {
        segments.push({
          id: `ch:${i}:${Math.round(start)}`,
          skip_type: skipType,
          start_time: start,
          end_time: end,
          source: "chapter",
        });
      }
    }
    return segments;
  }

  function formatSkipLabel(skipType) {
    switch (skipType) {
      case "ed":
      case "mixed-ed":
        return pt("playerSkipOutro", null, "Skip Outro");
      case "recap":
        return "Skip Recap";
      default:
        return pt("playerSkipIntro", null, "Skip Intro");
    }
  }

  function maybeFetchAniSkip(duration) {
    if (!state.meta.malId || !state.meta.episode || duration <= 60) return;
    const key = `${state.meta.malId}:${state.meta.episode}`;
    if (state.aniskipFetchedKey === key) return;
    state.aniskipFetchedKey = key;

    invoke("player_get_skip_segments", {
      malId: state.meta.malId,
      episode: state.meta.episode,
      episodeLength: duration,
    })
      .then((segs) => {
        if (!state.isOpen || state.aniskipFetchedKey !== key) return;
        if (Array.isArray(segs)) {
          state.aniskipSegments = segs.map((s, idx) => ({
            ...s,
            id: `as:${idx}:${Math.round(s.start_time)}`,
          }));
        }
      })
      .catch(() => {});
  }

  function updateSkipButton(playerState) {
    if (!els.skipBtn || !playerState || !playerState.open || state.isLoading || state.error) {
      if (els.skipBtn) els.skipBtn.hidden = true;
      state.activeSkipSegment = null;
      return;
    }

    const pos = playerState.time_pos;
    const dur = playerState.duration;
    const chapterSegs = extractChapterSkipSegments(playerState.chapters, dur);
    const allSegs =
      state.aniskipSegments.length > 0 ? state.aniskipSegments : chapterSegs;

    const match = allSegs.find(
      (s) =>
        !state.dismissedSkipIds.has(s.id) &&
        pos >= s.start_time &&
        pos < s.end_time - 1.5
    );

    if (match) {
      state.activeSkipSegment = match;
      if (els.skipLabel) els.skipLabel.textContent = formatSkipLabel(match.skip_type);
      els.skipBtn.hidden = false;
    } else {
      state.activeSkipSegment = null;
      els.skipBtn.hidden = true;
    }
  }

  async function triggerActiveSkip() {
    const seg = state.activeSkipSegment;
    if (!seg || !state.isOpen) return;
    state.dismissedSkipIds.add(seg.id);
    state.activeSkipSegment = null;
    if (els.skipBtn) els.skipBtn.hidden = true;
    try {
      await invoke("player_seek", { seconds: seg.end_time, relative: false });
      showOsd(`Skipped to ${formatTime(seg.end_time)}`);
    } catch (err) {
      console.error("Skip seek failed:", err);
    }
  }

  function renderChapterMarkers(chapters, duration) {
    if (!els.timelineChapters) return;
    if (!Array.isArray(chapters) || chapters.length <= 1 || duration <= 0) {
      if (state.renderedChaptersSig !== "") {
        state.renderedChaptersSig = "";
        els.timelineChapters.innerHTML = "";
      }
      return;
    }
    const sig = `${Math.round(duration)}:${chapters.map((c) => Math.round(c.time)).join(",")}`;
    if (sig === state.renderedChaptersSig) return;
    state.renderedChaptersSig = sig;

    els.timelineChapters.innerHTML = chapters
      .filter((c) => c.time > 2 && c.time < duration - 2)
      .map((c) => {
        const pct = ((c.time / duration) * 100).toFixed(2);
        return `<span class="sp-chapter-tick" style="left:${pct}%" title="${escapeHtml(c.title || "")}"></span>`;
      })
      .join("");
  }

  function syncDiscordPresence(playerState, force = false) {
    if (!state.isOpen || !playerState || !playerState.open || state.isLoading || state.error) {
      return;
    }
    const now = Date.now();
    const epBadge =
      state.meta.season != null && state.meta.episode != null
        ? `S${String(state.meta.season).padStart(2, "0")}E${String(state.meta.episode).padStart(2, "0")}`
        : state.meta.episode != null
        ? `Episode ${state.meta.episode}`
        : null;
    const sig = `${state.title}|${epBadge || ""}|${playerState.paused ? 1 : 0}`;
    if (!force && sig === state.lastDiscordSig && now - state.lastDiscordSyncAt < 15000) {
      return;
    }
    state.lastDiscordSig = sig;
    state.lastDiscordSyncAt = now;

    invoke("discord_update_presence", {
      payload: {
        title: state.title || "Cinesoft",
        subtitle: epBadge,
        media_type: state.meta.mediaType || "movie",
        paused: Boolean(playerState.paused),
        time_pos: Number(playerState.time_pos || 0),
        duration: Number(playerState.duration || 0),
      },
    }).catch(() => {});
  }

  function clearDiscordPresence() {
    state.lastDiscordSig = "";
    state.lastDiscordSyncAt = 0;
    invoke("discord_clear_presence").catch(() => {});
  }

  function updateAnime4kButton() {
    if (!els.anime4kBtn) return;
    const active = state.anime4kMode && state.anime4kMode !== "off";
    els.anime4kBtn.classList.toggle("sp-pill-accent", active);
    const shortMap = {
      off: "A4K",
      mode_a: "A4K · A",
      mode_b: "A4K · B",
      mode_c: "A4K · C",
    };
    els.anime4kBtn.textContent = shortMap[state.anime4kMode] || "A4K";
  }

  async function setAnime4kMode(mode, silent = false) {
    try {
      const applied = await invoke("player_set_anime4k", { mode });
      state.anime4kMode = applied || "off";
      saveAnime4kPref(state.anime4kMode);
      updateAnime4kButton();
      if (!silent) {
        const opt = ANIME4K_OPTIONS.find((o) => o.id === state.anime4kMode);
        showOsd(`Anime4K: ${opt ? opt.label : state.anime4kMode}`);
      }
      if (state.openMenu === "anime4k") renderAnime4kMenu();
    } catch (err) {
      console.error("Anime4K update failed:", err);
      if (!silent) showOsd("Anime4K shader error");
    }
  }

  function renderAnime4kMenu() {
    if (!els.anime4kMenu) return;
    els.anime4kMenu.innerHTML =
      `<div class="sp-popover-title">Anime4K Upscaler (GPU)</div>` +
      ANIME4K_OPTIONS.map((opt) => {
        const active = state.anime4kMode === opt.id ? "active" : "";
        return `<button type="button" class="sp-popover-item sp-a4k-item ${active}" data-a4k="${opt.id}">
          <span class="sp-popover-label">${escapeHtml(opt.label)}</span>
          <span class="sp-a4k-desc">${escapeHtml(opt.desc)}</span>
        </button>`;
      }).join("");

    els.anime4kMenu.querySelectorAll("[data-a4k]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const mode = btn.getAttribute("data-a4k");
        closeMenus();
        await setAnime4kMode(mode, false);
      });
    });
  }

  function hideResumeBanner() {
    clearTimeout(state.resumeTimer);
    state.resumeTimer = null;
    state.resumeTargetTime = 0;
    if (els.resumeBanner) els.resumeBanner.hidden = true;
  }

  function maybeShowResumeBanner(playerState) {
    if (state.resumeChecked || state.isLoading || state.error) return;
    if (!playerState || !playerState.open || playerState.duration <= 60) return;

    state.resumeChecked = true;
    const key = getWatchProgressKey();
    if (!key) return;

    const saved = loadWatchProgressMap()[key];
    if (
      !saved ||
      !Number.isFinite(saved.timePos) ||
      saved.timePos < 15 ||
      saved.timePos >= playerState.duration - 25 ||
      Math.abs(playerState.time_pos - saved.timePos) < 10
    ) {
      return;
    }

    state.resumeTargetTime = saved.timePos;
    if (playerState.time_pos < saved.timePos - 10) {
      state.resumeProtectedTime = saved.timePos;
    }
    if (els.resumeText) {
      els.resumeText.textContent = pt("playerResumePrompt", { time: formatTime(saved.timePos) }, `Resume from ${formatTime(saved.timePos)}?`);
    }
    if (els.resumeBanner) {
      els.resumeBanner.hidden = false;
    }
    clearTimeout(state.resumeTimer);
    state.resumeTimer = setTimeout(() => {
      hideResumeBanner();
    }, 12000);
  }

  function showOsd(text, durationMs = 1100) {
    if (!els.osd || !state.isOpen) return;
    els.osd.textContent = text;
    els.osd.hidden = false;
    els.osd.classList.add("sp-osd-visible");
    clearTimeout(state.osdTimer);
    state.osdTimer = setTimeout(() => {
      if (!els.osd) return;
      els.osd.classList.remove("sp-osd-visible");
      setTimeout(() => {
        if (els.osd && !els.osd.classList.contains("sp-osd-visible")) {
          els.osd.hidden = true;
        }
      }, 180);
    }, durationMs);
  }

  function getOrderedStreamVideoFiles() {
    if (state.mode !== "stream" || !state.session || !Array.isArray(state.session.files)) {
      return [];
    }
    const videos = state.session.files.filter((f) => f.is_video);
    const list = videos.length > 0 ? [...videos] : [...state.session.files];
    list.sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
    return list;
  }

  function getNextStreamFile() {
    if (state.mode !== "stream" || !state.session) return null;
    const list = getOrderedStreamVideoFiles();
    if (list.length <= 1) return null;
    const pos = list.findIndex((f) => f.idx === state.session.file_idx);
    if (pos === -1 || pos >= list.length - 1) return null;
    return list[pos + 1];
  }

  function updateNextEpisodeButton() {
    if (!els.nextEpBtn) return;
    const nextFile = getNextStreamFile();
    if (nextFile) {
      els.nextEpBtn.hidden = false;
      els.nextEpBtn.title = `Next: ${nextFile.name}`;
    } else {
      els.nextEpBtn.hidden = true;
    }
  }

  function hideNextEpisodeCard() {
    if (state.nextEpTimer) {
      clearInterval(state.nextEpTimer);
      state.nextEpTimer = null;
    }
    state.nextEpCountdown = 0;
    state.nextEpTargetIdx = null;
    if (els.nextEpCard) els.nextEpCard.hidden = true;
  }

  function startNextEpisodeCountdown(nextFile) {
    if (!nextFile || !els.nextEpCard) return;
    if (state.nextEpTimer && state.nextEpTargetIdx === nextFile.idx) return;

    hideNextEpisodeCard();
    state.nextEpTargetIdx = nextFile.idx;
    state.nextEpCountdown = NEXT_EP_COUNTDOWN_SECS;
    els.nextEpName.textContent = nextFile.name;
    els.nextEpCountdownEl.textContent = `Playing in ${state.nextEpCountdown}s...`;
    els.nextEpCard.hidden = false;
    showHud(false);

    state.nextEpTimer = setInterval(() => {
      if (!state.isOpen || state.mode !== "stream") {
        hideNextEpisodeCard();
        return;
      }
      state.nextEpCountdown -= 1;
      if (state.nextEpCountdown <= 0) {
        const targetIdx = state.nextEpTargetIdx;
        hideNextEpisodeCard();
        if (targetIdx != null) {
          switchStreamFile(targetIdx);
        }
        return;
      }
      if (els.nextEpCountdownEl) {
        els.nextEpCountdownEl.textContent = pt("playerPlayingIn", { sec: state.nextEpCountdown }, `Playing in ${state.nextEpCountdown}s...`);
      }
    }, 1000);
  }

  async function applySavedSubPrefs() {
    try {
      await Promise.all([
        invoke("player_set_sub_scale", { scale: state.subPrefs.scale }),
        invoke("player_set_sub_pos", { pos: state.subPrefs.pos }),
      ]);
    } catch (err) {
      console.warn("Could not apply saved subtitle preferences:", err);
    }
  }

  function applyPlayerTranslations() {
    if (!overlayEl || !els.hud) return;
    if (els.resumeBtn) els.resumeBtn.textContent = pt("playerResumeBtn", null, "Resume");
    if (els.resumeDismiss) els.resumeDismiss.title = pt("playerDismiss", null, "Dismiss");
    const kicker = overlayEl.querySelector(".sp-next-ep-kicker");
    if (kicker) kicker.textContent = pt("playerUpNext", null, "Up Next");
    if (els.nextEpPlayNow) els.nextEpPlayNow.textContent = pt("playerPlayNow", null, "Play Now");
    if (els.nextEpCancel) els.nextEpCancel.textContent = pt("playerCancel", null, "Cancel");
    if (els.errorClose) els.errorClose.textContent = pt("playerClose", null, "Close");
    if (els.closeBtn) els.closeBtn.title = pt("playerCloseTitle", null, "Close Player (Esc)");
    if (els.playBtn) els.playBtn.title = pt("playerPlayPauseTitle", null, "Play / Pause (Space)");
    if (els.nextEpBtn) els.nextEpBtn.title = pt("playerNextEpTitle", null, "Next Episode");
    if (els.muteBtn) els.muteBtn.title = pt("playerMuteTitle", null, "Mute (M)");
    if (els.filesBtn) {
      els.filesBtn.textContent = pt("playerFiles", null, "Files");
      els.filesBtn.title = pt("playerFilesTitle", null, "Files / Episodes");
    }
    if (els.audioBtn) {
      els.audioBtn.textContent = pt("playerAudio", null, "Audio");
      els.audioBtn.title = pt("playerAudioTitle", null, "Audio Track & Sync");
    }
    if (els.subsBtn) {
      els.subsBtn.textContent = pt("playerSubtitles", null, "Subtitles");
      els.subsBtn.title = pt("playerSubtitlesTitle", null, "Subtitles & Sync (G / H)");
    }
    if (els.speedBtn) els.speedBtn.title = pt("playerSpeedTitle", null, "Playback Speed");
    if (els.fullscreenBtn) els.fullscreenBtn.title = pt("playerFullscreenTitle", null, "Fullscreen (F)");
  }

  function ensureOverlay() {
    if (overlayEl && els.hud) {
      applyPlayerTranslations();
      return;
    }
    overlayEl = document.getElementById("stream-player-overlay");
    if (!overlayEl) return;

    overlayEl.innerHTML = `
      <div class="sp-backdrop" id="sp-backdrop"></div>

      <div class="sp-osd" id="sp-osd" hidden></div>

      <div class="sp-resume-banner" id="sp-resume-banner" hidden>
        <span class="sp-resume-text" id="sp-resume-text">Resume from 00:00?</span>
        <button type="button" class="sp-resume-action" id="sp-resume-btn">Resume</button>
        <button type="button" class="sp-resume-dismiss" id="sp-resume-dismiss" title="Dismiss">×</button>
      </div>

      <div class="sp-next-ep-card" id="sp-next-ep-card" hidden>
        <div class="sp-next-ep-kicker">Up Next</div>
        <div class="sp-next-ep-name" id="sp-next-ep-name"></div>
        <div class="sp-next-ep-countdown" id="sp-next-ep-countdown">Playing in 8s...</div>
        <div class="sp-next-ep-actions">
          <button type="button" class="sp-next-ep-play" id="sp-next-ep-play-now">Play Now</button>
          <button type="button" class="sp-next-ep-cancel" id="sp-next-ep-cancel">Cancel</button>
        </div>
      </div>

      <button type="button" class="sp-skip-btn" id="sp-skip-btn" hidden>
        <span id="sp-skip-label">Skip Intro</span>
        <span class="sp-skip-key">S</span>
      </button>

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
              <div class="sp-timeline-chapters" id="sp-timeline-chapters"></div>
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

              <button type="button" class="sp-icon-btn" id="sp-next-ep-btn" title="Next Episode" hidden>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 4 15 12 5 20 5 4"></polygon>
                  <rect x="17" y="5" width="2.5" height="14" rx="1"></rect>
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
                <div class="sp-popover sp-popover-files" id="sp-files-menu" hidden></div>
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
                <button type="button" class="sp-pill-btn" id="sp-anime4k-btn" title="Anime4K GPU Upscaler">A4K</button>
                <div class="sp-popover sp-popover-a4k" id="sp-anime4k-menu" hidden></div>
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
      osd: overlayEl.querySelector("#sp-osd"),
      resumeBanner: overlayEl.querySelector("#sp-resume-banner"),
      resumeText: overlayEl.querySelector("#sp-resume-text"),
      resumeBtn: overlayEl.querySelector("#sp-resume-btn"),
      resumeDismiss: overlayEl.querySelector("#sp-resume-dismiss"),
      nextEpCard: overlayEl.querySelector("#sp-next-ep-card"),
      nextEpName: overlayEl.querySelector("#sp-next-ep-name"),
      nextEpCountdownEl: overlayEl.querySelector("#sp-next-ep-countdown"),
      nextEpPlayNow: overlayEl.querySelector("#sp-next-ep-play-now"),
      nextEpCancel: overlayEl.querySelector("#sp-next-ep-cancel"),
      skipBtn: overlayEl.querySelector("#sp-skip-btn"),
      skipLabel: overlayEl.querySelector("#sp-skip-label"),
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
      timelineChapters: overlayEl.querySelector("#sp-timeline-chapters"),
      timelineThumb: overlayEl.querySelector("#sp-timeline-thumb"),
      timelineTooltip: overlayEl.querySelector("#sp-timeline-tooltip"),
      playBtn: overlayEl.querySelector("#sp-play-btn"),
      icoPlay: overlayEl.querySelector(".sp-ico-play"),
      icoPause: overlayEl.querySelector(".sp-ico-pause"),
      back10Btn: overlayEl.querySelector("#sp-back10-btn"),
      fwd10Btn: overlayEl.querySelector("#sp-fwd10-btn"),
      nextEpBtn: overlayEl.querySelector("#sp-next-ep-btn"),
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
      anime4kBtn: overlayEl.querySelector("#sp-anime4k-btn"),
      anime4kMenu: overlayEl.querySelector("#sp-anime4k-menu"),
      speedBtn: overlayEl.querySelector("#sp-speed-btn"),
      speedMenu: overlayEl.querySelector("#sp-speed-menu"),
      fullscreenBtn: overlayEl.querySelector("#sp-fullscreen-btn"),
    };

    applyPlayerTranslations();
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
    state.filesSearchQuery = "";
    if (!els.audioMenu) return;
    els.filesMenu.hidden = true;
    els.audioMenu.hidden = true;
    els.subsMenu.hidden = true;
    els.anime4kMenu.hidden = true;
    els.speedMenu.hidden = true;
    els.filesBtn?.classList.remove("sp-pill-active");
    els.audioBtn?.classList.remove("sp-pill-active");
    els.subsBtn?.classList.remove("sp-pill-active");
    els.anime4kBtn?.classList.remove("sp-pill-active");
    els.speedBtn?.classList.remove("sp-pill-active");
  }

  function toggleMenu(name) {
    const next = state.openMenu === name ? null : name;
    closeMenus();
    state.openMenu = next;
    if (!next) {
      showHud(true);
      return;
    }
    hideNextEpisodeCard();
    showHud(false);
    renderMenus();
    if (next === "files") {
      els.filesMenu.hidden = false;
      els.filesBtn?.classList.add("sp-pill-active");
      requestAnimationFrame(() => {
        const activeItem = els.filesMenu.querySelector(".sp-file-item.active");
        activeItem?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    }
    if (next === "audio") {
      els.audioMenu.hidden = false;
      els.audioBtn?.classList.add("sp-pill-active");
    }
    if (next === "subs") {
      els.subsMenu.hidden = false;
      els.subsBtn?.classList.add("sp-pill-active");
    }
    if (next === "anime4k") {
      els.anime4kMenu.hidden = false;
      els.anime4kBtn?.classList.add("sp-pill-active");
    }
    if (next === "speed") {
      els.speedMenu.hidden = false;
      els.speedBtn?.classList.add("sp-pill-active");
    }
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
      showOsd(`Audio Delay: ${formatDelay(clamped)}`);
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
      showOsd(`Sub Delay: ${formatDelay(clamped)}`);
      if (state.openMenu === "subs") renderSubtitlesMenu();
    } catch (err) {
      console.error("Sub delay update failed:", err);
    }
  }

  async function setSubScale(scale) {
    const clamped = Math.max(0.4, Math.min(2.5, Math.round(scale * 20) / 20));
    try {
      await invoke("player_set_sub_scale", { scale: clamped });
      state.subPrefs.scale = clamped;
      saveSubPrefs(state.subPrefs);
      if (state.player) state.player.sub_scale = clamped;
      showOsd(`Subtitle Size: ${Math.round(clamped * 100)}%`);
      if (state.openMenu === "subs") renderSubtitlesMenu();
    } catch (err) {
      console.error("Sub scale update failed:", err);
    }
  }

  async function setSubPos(pos) {
    const clamped = Math.max(10, Math.min(100, Math.round(pos)));
    try {
      await invoke("player_set_sub_pos", { pos: clamped });
      state.subPrefs.pos = clamped;
      saveSubPrefs(state.subPrefs);
      if (state.player) state.player.sub_pos = clamped;
      showOsd(`Subtitle Position: ${clamped}%`);
      if (state.openMenu === "subs") renderSubtitlesMenu();
    } catch (err) {
      console.error("Sub position update failed:", err);
    }
  }

  async function pickAndAddLocalSubtitle() {
    state.subSearch.error = null;
    state.subSearch.feedback = null;
    try {
      const addedName = await invoke("player_pick_and_add_subtitle");
      if (!addedName) return;
      state.subSearch.feedback = `Loaded: ${addedName}`;
      showOsd(pt("playerSubtitleLoaded", null, "Subtitle Loaded"));
      try {
        state.player = await invoke("player_get_state");
      } catch (_) {}
    } catch (err) {
      state.subSearch.error = String(err);
    }
    if (state.openMenu === "subs") renderSubtitlesMenu();
  }

  async function searchOnlineSubtitles() {
    const reqSeq = state.requestSeq;
    const searchSeq = ++state.subSearchSeq;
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
      if (!state.isOpen || state.requestSeq !== reqSeq || state.subSearchSeq !== searchSeq) {
        return;
      }
      state.subSearch.results = result;
      state.subSearch.loading = false;
      state.subSearch.listOpen = true;
    } catch (err) {
      if (!state.isOpen || state.requestSeq !== reqSeq || state.subSearchSeq !== searchSeq) {
        return;
      }
      state.subSearch.loading = false;
      state.subSearch.error = String(err);
    }
    renderSubtitlesMenu();
  }

  async function downloadAndLoadSubtitle(candidate) {
    if (!candidate?.url) return;
    const reqSeq = state.requestSeq;
    const searchSeq = state.subSearchSeq;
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
      if (!state.isOpen || state.requestSeq !== reqSeq || state.subSearchSeq !== searchSeq) {
        return;
      }
      state.subSearch.downloadingUrl = null;
      state.subSearch.listOpen = false;
      state.subSearch.feedback = `Loaded: ${saved.file_name}`;
      // Refresh player state immediately so the newly loaded track appears in Tracks
      try {
        const nextPlayer = await invoke("player_get_state");
        if (!state.isOpen || state.requestSeq !== reqSeq) return;
        state.player = nextPlayer;
      } catch (_) {}
    } catch (err) {
      if (!state.isOpen || state.requestSeq !== reqSeq || state.subSearchSeq !== searchSeq) {
        return;
      }
      state.subSearch.downloadingUrl = null;
      state.subSearch.error = String(err);
    }
    renderSubtitlesMenu();
  }

  function renderSubtitlesMenu() {
    if (!els.subsMenu) return;

    const subDelay = state.player ? Number(state.player.sub_delay || 0) : 0;
    const subScale = state.player?.sub_scale ?? state.subPrefs.scale;
    const subPos = state.player?.sub_pos ?? state.subPrefs.pos;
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
      <div class="sp-popover-title">Appearance</div>
      <div class="sp-sub-style-grid">
        <div class="sp-sub-style-row">
          <span class="sp-sub-style-label">Size</span>
          <div class="sp-sub-style-controls">
            <button type="button" class="sp-sync-step-btn sp-style-step-btn" id="sp-sub-scale-minus" title="Smaller">−</button>
            <button type="button" class="sp-style-val-btn" id="sp-sub-scale-reset" title="Reset size to 100%">${Math.round(subScale * 100)}%</button>
            <button type="button" class="sp-sync-step-btn sp-style-step-btn" id="sp-sub-scale-plus" title="Larger">+</button>
          </div>
        </div>
        <div class="sp-sub-style-row">
          <span class="sp-sub-style-label">Position</span>
          <div class="sp-sub-style-controls">
            <button type="button" class="sp-sync-step-btn sp-style-step-btn" id="sp-sub-pos-up" title="Move higher">↑</button>
            <button type="button" class="sp-style-val-btn" id="sp-sub-pos-reset" title="Reset position to 100%">${Math.round(subPos)}%</button>
            <button type="button" class="sp-sync-step-btn sp-style-step-btn" id="sp-sub-pos-down" title="Move lower">↓</button>
          </div>
        </div>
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
      <button type="button" class="sp-add-audio-btn sp-add-sub-btn" id="sp-add-local-sub-btn">+ Add Local Subtitle File</button>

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

    els.subsMenu.querySelector("#sp-sub-scale-minus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubScale(subScale - 0.1);
    });

    els.subsMenu.querySelector("#sp-sub-scale-plus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubScale(subScale + 0.1);
    });

    els.subsMenu.querySelector("#sp-sub-scale-reset")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubScale(1.0);
    });

    els.subsMenu.querySelector("#sp-sub-pos-up")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubPos(subPos - 5);
    });

    els.subsMenu.querySelector("#sp-sub-pos-down")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubPos(subPos + 5);
    });

    els.subsMenu.querySelector("#sp-sub-pos-reset")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setSubPos(100);
    });

    els.subsMenu.querySelector("#sp-add-local-sub-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      pickAndAddLocalSubtitle();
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

  function getFileExtension(name) {
    if (!name) return "";
    const m = String(name).match(/\.([a-z0-9]{2,5})$/i);
    return m ? m[1].toUpperCase() : "";
  }

  function getCommonRootFolder(files) {
    if (!Array.isArray(files) || files.length === 0) return null;
    let root = null;
    for (const f of files) {
      const parts = String(f.path || "").split(/[\\/]/).filter(Boolean);
      if (parts.length < 2) return null;
      if (root === null) {
        root = parts[0];
      } else if (parts[0] !== root) {
        return null;
      }
    }
    return root;
  }

  function getDisplaySubfolder(filePath, commonRoot) {
    if (!filePath) return "";
    const parts = String(filePath).split(/[\\/]/).filter(Boolean);
    if (parts.length <= 1) return "";
    parts.pop(); // remove filename
    if (commonRoot && parts[0] === commonRoot) {
      parts.shift();
    }
    return parts.join(" / ");
  }

  function formatEpisodeBadge(parsed) {
    if (!parsed) return "";
    const s = String(parsed.season).padStart(2, "0");
    const e = String(parsed.episode).padStart(2, "0");
    return `S${s}E${e}`;
  }

  function buildFilesListHtml(list, query) {
    const q = (query || "").trim().toLowerCase();
    const commonRoot = getCommonRootFolder(list);
    const activeIdx = state.session?.file_idx;

    const indexed = list.map((f, i) => ({ file: f, orderNum: i + 1 }));
    const filtered = q
      ? indexed.filter(({ file }) => {
          const name = String(file.name || "").toLowerCase();
          const path = String(file.path || "").toLowerCase();
          return name.includes(q) || path.includes(q);
        })
      : indexed;

    if (filtered.length === 0) {
      return {
        count: 0,
        html: `<div class="sp-files-empty">No files matching "${escapeHtml(query.trim())}"</div>`,
      };
    }

    const html = filtered
      .map(({ file, orderNum }) => {
        const isActive = file.idx === activeIdx;
        const parsedEp = parseSeasonEpisodeFromName(file.name, file.path, null);
        const epBadge = formatEpisodeBadge(parsedEp);
        const folder = getDisplaySubfolder(file.path, commonRoot);
        const ext = getFileExtension(file.name);
        const numLabel = String(orderNum).padStart(2, "0");

        return `<button type="button" class="sp-file-item ${isActive ? "active" : ""}" data-file-idx="${file.idx}">
          <span class="sp-file-index" aria-hidden="true">
            ${
              isActive
                ? `<span class="sp-file-eq"><span></span><span></span><span></span></span>`
                : `<span class="sp-file-num">${numLabel}</span>
                   <svg class="sp-file-play-ico" viewBox="0 0 24 24" fill="currentColor"><polygon points="7 5 19 12 7 19 7 5"></polygon></svg>`
            }
          </span>
          <span class="sp-file-body">
            <span class="sp-file-name">${escapeHtml(file.name)}</span>
            <span class="sp-file-meta-row">
              ${isActive ? `<span class="sp-file-badge sp-file-badge-playing">Playing</span>` : ""}
              ${epBadge ? `<span class="sp-file-badge sp-file-badge-ep">${escapeHtml(epBadge)}</span>` : ""}
              ${folder ? `<span class="sp-file-folder" title="${escapeHtml(folder)}">${escapeHtml(folder)}</span>` : ""}
              <span class="sp-file-meta-right">
                ${ext ? `<span class="sp-file-ext">${escapeHtml(ext)}</span>` : ""}
                <span class="sp-file-size">${escapeHtml(formatBytes(file.size))}</span>
              </span>
            </span>
          </span>
        </button>`;
      })
      .join("");

    return { count: filtered.length, html };
  }

  function renderFilesMenu() {
    if (!els.filesMenu) return;
    if (state.mode !== "stream" || !state.session || !state.session.files) {
      els.filesBtn.hidden = true;
      return;
    }

    const list = getOrderedStreamVideoFiles();
    els.filesBtn.hidden = list.length <= 1;
    if (list.length <= 1) return;

    const showSearch = list.length > 6;
    const { count, html } = buildFilesListHtml(list, state.filesSearchQuery);
    const countLabel =
      state.filesSearchQuery.trim() && count !== list.length
        ? `${count} / ${list.length}`
        : `${list.length} files`;

    els.filesMenu.innerHTML = `
      <div class="sp-files-header">
        <div class="sp-files-header-left">
          <svg class="sp-files-header-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <line x1="7" y1="4" x2="7" y2="20"></line>
            <line x1="17" y1="4" x2="17" y2="20"></line>
            <line x1="2" y1="12" x2="22" y2="12"></line>
          </svg>
          <span class="sp-files-title">Files</span>
          <span class="sp-files-count" id="sp-files-count">${escapeHtml(countLabel)}</span>
        </div>
        <button type="button" class="sp-files-close" id="sp-files-close" title="Close">×</button>
      </div>
      ${
        showSearch
          ? `<div class="sp-files-search-wrap">
              <svg class="sp-files-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="7"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="text"
                class="sp-files-search-input"
                id="sp-files-search-input"
                placeholder="Search episodes or files..."
                value="${escapeHtml(state.filesSearchQuery)}"
                autocomplete="off"
                spellcheck="false"
              />
              <button type="button" class="sp-files-search-clear" id="sp-files-search-clear" title="Clear" ${state.filesSearchQuery ? "" : "hidden"}>×</button>
            </div>`
          : ""
      }
      <div class="sp-files-list" id="sp-files-list">${html}</div>
    `;

    const bindFileItemClicks = () => {
      els.filesMenu.querySelectorAll("[data-file-idx]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const idx = Number(btn.getAttribute("data-file-idx"));
          closeMenus();
          if (state.session && idx === state.session.file_idx) return;
          await switchStreamFile(idx);
        });
      });
    };

    bindFileItemClicks();

    els.filesMenu.querySelector("#sp-files-close")?.addEventListener("click", (e) => {
      e.stopPropagation();
      closeMenus();
    });

    const searchInput = els.filesMenu.querySelector("#sp-files-search-input");
    const searchClear = els.filesMenu.querySelector("#sp-files-search-clear");
    const listEl = els.filesMenu.querySelector("#sp-files-list");
    const countEl = els.filesMenu.querySelector("#sp-files-count");

    const applyFilter = (val) => {
      state.filesSearchQuery = val;
      if (searchClear) searchClear.hidden = !val;
      const res = buildFilesListHtml(list, val);
      if (listEl) listEl.innerHTML = res.html;
      if (countEl) {
        countEl.textContent =
          val.trim() && res.count !== list.length
            ? `${res.count} / ${list.length}`
            : `${list.length} files`;
      }
      bindFileItemClicks();
    };

    if (searchInput) {
      searchInput.addEventListener("click", (e) => e.stopPropagation());
      searchInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          e.preventDefault();
          if (searchInput.value) {
            searchInput.value = "";
            applyFilter("");
          } else {
            closeMenus();
          }
        }
      });
      searchInput.addEventListener("input", (e) => {
        applyFilter(e.target.value);
      });
    }

    if (searchClear) {
      searchClear.addEventListener("click", (e) => {
        e.stopPropagation();
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        applyFilter("");
      });
    }
  }

  function renderMenus() {
    // Files / Episodes menu (only in stream mode with multi-file torrents)
    renderFilesMenu();

    // Audio tracks + Sync + External Audio menu
    renderAudioMenu();

    // Subtitles + Sync + OpenSubtitles menu
    renderSubtitlesMenu();

    // Anime4K menu
    renderAnime4kMenu();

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
          showOsd(`Speed: ${sp}x`);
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

    els.clickSurface.addEventListener("click", (e) => {
      if (state.openMenu) {
        clearTimeout(state.clickTimer);
        state.clickTimer = null;
        closeMenus();
        return;
      }
      if (e.detail > 1) {
        clearTimeout(state.clickTimer);
        state.clickTimer = null;
        return;
      }
      clearTimeout(state.clickTimer);
      state.clickTimer = setTimeout(() => {
        state.clickTimer = null;
        togglePlayPause();
      }, CLICK_DEBOUNCE_MS);
    });

    els.clickSurface.addEventListener("dblclick", () => {
      clearTimeout(state.clickTimer);
      state.clickTimer = null;
      toggleFullscreen();
    });

    els.playBtn.addEventListener("click", () => togglePlayPause());
    els.back10Btn.addEventListener("click", () => seekRelative(-10));
    els.fwd10Btn.addEventListener("click", () => seekRelative(10));
    els.nextEpBtn.addEventListener("click", () => {
      const nextFile = getNextStreamFile();
      if (nextFile) {
        hideNextEpisodeCard();
        switchStreamFile(nextFile.idx);
      }
    });
    els.fullscreenBtn.addEventListener("click", () => toggleFullscreen());

    els.resumeBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const target = state.resumeTargetTime;
      hideResumeBanner();
      if (target > 0) {
        try {
          await invoke("player_seek", { seconds: target, relative: false });
          if (state.player) state.player.time_pos = target;
          state.resumeProtectedTime = 0;
          showOsd(pt("playerResumedAt", { time: formatTime(target) }, `Resumed at ${formatTime(target)}`));
        } catch (err) {
          console.error("Resume seek failed:", err);
        }
      }
    });

    els.resumeDismiss.addEventListener("click", (e) => {
      e.stopPropagation();
      state.resumeProtectedTime = 0;
      hideResumeBanner();
    });

    els.nextEpPlayNow.addEventListener("click", (e) => {
      e.stopPropagation();
      const targetIdx = state.nextEpTargetIdx ?? getNextStreamFile()?.idx;
      hideNextEpisodeCard();
      if (targetIdx != null) {
        switchStreamFile(targetIdx);
      }
    });

    els.nextEpCancel.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.session) {
        state.nextEpDismissedForIdx = state.session.file_idx;
      }
      hideNextEpisodeCard();
    });

    els.skipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      triggerActiveSkip();
    });

    els.muteBtn.addEventListener("click", async () => {
      const nextMute = !(state.player?.muted);
      try {
        await invoke("player_set_mute", { muted: nextMute });
        if (state.player) state.player.muted = nextMute;
        showOsd(nextMute ? pt("playerMuted", null, "Muted") : pt("playerUnmuted", null, "Unmuted"));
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
    els.anime4kBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("anime4k");
    });
    els.speedBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMenu("speed");
    });

    // Prevent clicks inside popovers from closing the menu
    [els.filesMenu, els.audioMenu, els.subsMenu, els.anime4kMenu, els.speedMenu].forEach((menu) => {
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
          state.resumeProtectedTime = 0;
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
      case "KeyM": {
        e.preventDefault();
        showHud(true);
        const nextMute = !(state.player?.muted);
        invoke("player_set_mute", { muted: nextMute })
          .then(() => {
            if (state.player) state.player.muted = nextMute;
            showOsd(nextMute ? pt("playerMuted", null, "Muted") : pt("playerUnmuted", null, "Unmuted"));
          })
          .catch(console.error);
        break;
      }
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
      case "KeyS":
        if (state.activeSkipSegment) {
          e.preventDefault();
          triggerActiveSkip();
        }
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
      showOsd(paused ? "Paused" : "Playing", 800);
    } catch (err) {
      console.error("Toggle pause failed:", err);
    }
  }

  async function seekRelative(delta) {
    if (state.isLoading || state.error) return;
    try {
      await invoke("player_seek", { seconds: delta, relative: true });
      showOsd(`${delta > 0 ? "+" : ""}${delta}s`, 850);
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
      if (state.player) state.player.volume = next;
      showOsd(`Volume: ${next}%`);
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

      if ((st.state === "error" || st.error) && !state.error) {
        state.error = st.error || "Stream encountered an unexpected error.";
        els.centerStatus.hidden = false;
        els.spinner.hidden = true;
        els.statusTitle.textContent = "Stream Error";
        els.statusSub.textContent = state.error;
        els.errorClose.hidden = false;
        showHud(false);
      }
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

      if (!state.isLoading && !state.error) {
        maybeShowResumeBanner(p);
        saveWatchProgress(false);
        maybeFetchAniSkip(p.duration);
        renderChapterMarkers(p.chapters, p.duration);
        updateSkipButton(p);
        syncDiscordPresence(p, false);

        if (state.mode === "stream") {
          const nextFile = getNextStreamFile();
          if (
            p.eof_reached &&
            !state.openMenu &&
            nextFile &&
            state.nextEpDismissedForIdx !== state.session?.file_idx
          ) {
            startNextEpisodeCountdown(nextFile);
          } else if (!p.eof_reached && state.nextEpTimer) {
            hideNextEpisodeCard();
          }
        }
      }
    }
  }

  function startPolling() {
    stopPolling();
    const pollSeq = ++state.pollSeq;

    const tick = async () => {
      if (!state.isOpen || state.pollSeq !== pollSeq) return;
      try {
        if (state.mode === "stream") {
          const [streamStats, playerState] = await Promise.all([
            invoke("stream_status"),
            invoke("player_get_state"),
          ]);
          if (!state.isOpen || state.pollSeq !== pollSeq) return;
          state.streamStats = streamStats;
          state.player = playerState;
        } else {
          const playerState = await invoke("player_get_state");
          if (!state.isOpen || state.pollSeq !== pollSeq) return;
          state.player = playerState;
        }
        renderTelemetryAndPlayer();
      } catch (err) {
        console.warn("Player poll warning:", err);
      }

      if (state.isOpen && state.pollSeq === pollSeq) {
        state.pollTimer = setTimeout(tick, 300);
      }
    };

    state.pollTimer = setTimeout(tick, 300);
  }

  function stopPolling() {
    state.pollSeq++;
    if (state.pollTimer) {
      clearTimeout(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function switchStreamFile(fileIdx) {
    if (!state.isOpen || state.mode !== "stream") return;
    saveWatchProgress(true);
    const seq = ++state.requestSeq;
    state.isLoading = true;
    state.error = null;
    state.resumeChecked = false;
    state.resumeProtectedTime = 0;
    state.finishedEmitted = false;
    state.nextEpDismissedForIdx = null;
    state.aniskipSegments = [];
    state.aniskipFetchedKey = null;
    state.activeSkipSegment = null;
    state.dismissedSkipIds = new Set();
    state.renderedChaptersSig = "";
    if (els.skipBtn) els.skipBtn.hidden = true;
    if (els.timelineChapters) els.timelineChapters.innerHTML = "";
    hideResumeBanner();
    hideNextEpisodeCard();
    state.audioFeedback = null;
    state.audioError = null;
    state.subSearchSeq++;
    state.subSearch.loading = false;
    state.subSearch.results = null;
    state.subSearch.feedback = null;
    state.subSearch.error = null;
    state.subSearch.listOpen = false;
    state.subSearch.downloadingUrl = null;
    els.backdrop.classList.remove("sp-backdrop-transparent");
    els.centerStatus.hidden = false;
    els.spinner.hidden = false;
    els.errorClose.hidden = true;
    els.statusTitle.textContent = pt("playerSwitchingFile", null, "Switching file...");
    els.statusSub.textContent = pt("playerPreparingStream", null, "Preparing stream");
    showHud(false);

    try {
      const session = await invoke("stream_switch_file", { fileIdx });
      if (!state.isOpen || state.requestSeq !== seq) return;

      state.session = session;
      state.meta.fileName = session.file_name;
      state.meta.fileSize = session.file_size;
      const parsedEp = parseSeasonEpisodeFromName(
        session.file_name,
        session.file_path,
        state.meta.season
      );
      if (parsedEp) {
        state.meta.season = parsedEp.season;
        state.meta.episode = parsedEp.episode;
      }
      els.subtitle.textContent = session.file_name;
      updateNextEpisodeButton();
      await invoke("player_open", { url: session.stream_url });
      if (!state.isOpen || state.requestSeq !== seq) return;
      await applySavedSubPrefs();
      if (!state.isOpen || state.requestSeq !== seq) return;

      state.isLoading = false;
      renderMenus();
      showHud(true);
    } catch (err) {
      if (!state.isOpen || state.requestSeq !== seq) return;
      state.isLoading = false;
      state.error = String(err);
      els.spinner.hidden = true;
      els.statusTitle.textContent = "Stream Error";
      els.statusSub.textContent = state.error;
      els.errorClose.hidden = false;
    }
  }

  function resetSubSearch(preferredLang) {
    state.subSearchSeq++;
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

    const seq = ++state.requestSeq;
    state.isOpen = true;
    state.mode = "stream";
    state.isLoading = true;
    state.error = null;
    state.session = null;
    state.streamStats = null;
    state.player = null;
    state.isFullscreen = false;
    state.resumeChecked = false;
    state.resumeProtectedTime = 0;
    state.finishedEmitted = false;
    state.lastProgressSaveAt = 0;
    state.nextEpDismissedForIdx = null;
    state.aniskipSegments = [];
    state.aniskipFetchedKey = null;
    state.activeSkipSegment = null;
    state.dismissedSkipIds = new Set();
    state.renderedChaptersSig = "";
    if (els.skipBtn) els.skipBtn.hidden = true;
    if (els.timelineChapters) els.timelineChapters.innerHTML = "";
    hideResumeBanner();
    hideNextEpisodeCard();
    resetSubSearch(opts.preferredLang);
    closeMenus();
    updateAnime4kButton();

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
      tmdbId: opts.tmdbId ?? null,
      anilistId: opts.anilistId ?? null,
      malId: opts.malId ?? null,
      posterUrl: opts.posterUrl || "",
      backdropUrl: opts.backdropUrl || "",
      infoHash: streamSource.info_hash || null,
      fileIdx:
        typeof streamSource.file_idx === "number" && Number.isInteger(streamSource.file_idx)
          ? streamSource.file_idx
          : null,
      sources: Array.isArray(streamSource.sources) ? streamSource.sources : [],
    };

    els.title.textContent = state.title;
    els.subtitle.textContent = state.subtitle;
    els.topStats.hidden = false;
    els.statSpeed.textContent = "0 KB/s";
    els.statPeers.textContent = "0 peers";
    els.statBuffer.textContent = "0%";
    els.filesBtn.hidden = true;
    els.nextEpBtn.hidden = true;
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

      if (!state.isOpen || state.requestSeq !== seq) {
        if (!state.isOpen || state.mode !== "stream") {
          await invoke("stream_stop").catch(() => {});
        }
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
      updateNextEpisodeButton();

      await invoke("player_open", { url: session.stream_url });

      if (!state.isOpen || state.requestSeq !== seq) {
        if (!state.isOpen) {
          await invoke("player_close").catch(() => {});
          await invoke("stream_stop").catch(() => {});
        } else if (state.mode !== "stream") {
          await invoke("stream_stop").catch(() => {});
        }
        return;
      }

      await applySavedSubPrefs();
      if (!state.isOpen || state.requestSeq !== seq) return;
      if (state.anime4kMode && state.anime4kMode !== "off") {
        await setAnime4kMode(state.anime4kMode, true);
      }
      if (!state.isOpen || state.requestSeq !== seq) return;

      state.isLoading = false;
      showHud(true);
    } catch (err) {
      if (!state.isOpen || state.requestSeq !== seq) return;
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

    const seq = ++state.requestSeq;
    state.isOpen = true;
    state.mode = "local";
    state.isLoading = true;
    state.error = null;
    state.session = null;
    state.streamStats = null;
    state.player = null;
    state.isFullscreen = false;
    state.resumeChecked = false;
    state.resumeProtectedTime = 0;
    state.finishedEmitted = false;
    state.lastProgressSaveAt = 0;
    state.nextEpDismissedForIdx = null;
    state.aniskipSegments = [];
    state.aniskipFetchedKey = null;
    state.activeSkipSegment = null;
    state.dismissedSkipIds = new Set();
    state.renderedChaptersSig = "";
    if (els.skipBtn) els.skipBtn.hidden = true;
    if (els.timelineChapters) els.timelineChapters.innerHTML = "";
    hideResumeBanner();
    hideNextEpisodeCard();
    resetSubSearch(opts.preferredLang);
    closeMenus();
    updateAnime4kButton();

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
      tmdbId: opts.tmdbId ?? null,
      anilistId: opts.anilistId ?? null,
      malId: opts.malId ?? null,
      posterUrl: opts.posterUrl || "",
      backdropUrl: opts.backdropUrl || "",
      infoHash: null,
      fileIdx: null,
      sources: [],
    };

    els.title.textContent = state.title;
    els.subtitle.textContent = state.subtitle;
    els.topStats.hidden = true;
    els.filesBtn.hidden = true;
    els.nextEpBtn.hidden = true;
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

      if (!state.isOpen || state.requestSeq !== seq) {
        if (!state.isOpen) {
          await invoke("player_close").catch(() => {});
        }
        return;
      }

      await applySavedSubPrefs();
      if (!state.isOpen || state.requestSeq !== seq) return;
      if (state.anime4kMode && state.anime4kMode !== "off") {
        await setAnime4kMode(state.anime4kMode, true);
      }
      if (!state.isOpen || state.requestSeq !== seq) return;

      state.isLoading = false;
      showHud(true);
    } catch (err) {
      if (!state.isOpen || state.requestSeq !== seq) return;
      state.isLoading = false;
      state.error = String(err);
      els.spinner.hidden = true;
      els.statusTitle.textContent = pt("playerCouldNotOpen", null, "Could not open video");
      els.statusSub.textContent = state.error;
      els.errorClose.hidden = false;
      showHud(false);
    }
  }

  async function closePlayer() {
    if (!state.isOpen) return;
    saveWatchProgress(true);
    clearDiscordPresence();
    const wasStream = state.mode === "stream";
    state.requestSeq++;
    state.subSearchSeq++;
    state.isOpen = false;
    state.isLoading = false;
    state.error = null;
    state.isFullscreen = false;
    state.resumeChecked = false;
    state.resumeProtectedTime = 0;
    state.finishedEmitted = false;
    state.nextEpDismissedForIdx = null;
    state.activeSkipSegment = null;
    state.aniskipSegments = [];
    state.aniskipFetchedKey = null;
    if (els.skipBtn) els.skipBtn.hidden = true;
    clearTimeout(state.hudTimer);
    clearTimeout(state.clickTimer);
    clearTimeout(state.osdTimer);
    state.clickTimer = null;
    state.osdTimer = null;
    hideResumeBanner();
    hideNextEpisodeCard();
    if (els.osd) {
      els.osd.classList.remove("sp-osd-visible");
      els.osd.hidden = true;
    }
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

    window.dispatchEvent(new CustomEvent("cinesoft:player-closed"));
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
