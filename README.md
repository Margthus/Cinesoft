> [!TIP]
> **Looking for the Android companion app?** Check out [**Cinesoft Mobile**](https://github.com/Margthus/cinesoft-mobile) — an offline-first Android media center with a built-in `libmpv` player, multi-language TMDB library, OpenSubtitles support, and **Wi-Fi LAN Bridge** to transfer downloaded movies, TV episodes, and subtitles directly from Cinesoft Desktop to your phone or tablet with one tap.

<div align="center">
  <h1>Cinesoft</h1>
  <p><strong>A fast, all-in-one desktop hub to discover, stream, and download movies, TV shows, and anime — with a built-in BitTorrent client, embedded <code>libmpv</code> video player, and local media library.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-v2-24C8D8?logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Rust-Edition%202024-000000?logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/Engine-librqbit-orange" alt="librqbit" />
    <img src="https://img.shields.io/badge/Player-libmpv-6C3483" alt="libmpv" />
    <img src="https://img.shields.io/badge/Platform-Windows-0078D6?logo=windows&logoColor=white" alt="Windows" />
  </p>
</div>

---

## Overview

**Cinesoft** is a lightweight desktop application built with **Tauri v2**, **Rust**, and vanilla **HTML/CSS/JavaScript**. It brings media discovery, torrent source browsing, instant torrent streaming with an embedded **`libmpv`** player, native BitTorrent downloading, and local library management together in a single clean interface — without requiring any external torrent client, streaming server, or media player.

## Screenshots

<p align="center">
  <img src="screenshots/home.webp" alt="Home" width="100%" /><img src="screenshots/catalog.webp" alt="Catalog &amp; Discovery" width="100%" /><img src="screenshots/video-player.webp" alt="Embedded Video Player &amp; Torrent Streaming" width="100%" /><img src="screenshots/download.webp" alt="Built-in Downloads" width="100%" /><img src="screenshots/library.webp" alt="Local Library" width="100%" /><img src="screenshots/settings.webp" alt="Settings" width="100%" />
</p>

---

## Features

### Discovery & Search
- **Movies, TV Shows & Anime**: Browse trending titles, popular movies, popular TV shows, and anime in one place.
- **Unified Search**: Search across **TMDB** and **AniList** simultaneously with automatic deduplication so anime and movies/TV appear cleanly side by side.
- **Filtering & Sorting**: Filter by genre, category, or tags and sort by popularity, rating, release date, or vote count.
- **Rich Detail Pages**: View synopses, ratings, cast/characters, backdrop photo galleries, YouTube trailers, and full season/episode lists (including automatic anime season resolution).

### Torrent Source Explorer
- **Integrated Source Lookup**: Automatically fetches available torrent releases via **Torrentio** (with **TorrentsDB** fallback) for movies, TV episodes, and anime.
- **Total & Episode Size Display**: Resolves and displays the full torrent size alongside the individual episode size for season packs and episodic torrents without slowing down source listing.
- **Smart Filtering & Sorting**: Filter releases by name, quality, or season packs; hide low-quality rips (`CAM / TS / SCR`); and sort by seeders or file size.

### Built-in Torrent Streaming & Embedded Player (`libmpv`)
- **Zero External Setup**: Stream torrents instantly from the **Sources** modal via the **Stream** button — powered by a completely isolated ephemeral `librqbit` session with head/tail piece pre-warming for fast startup and a local HTTP `206 Partial Content` byte-range server (`axum`) that automatically cleans up temporary cache files on close without interfering with your Downloads queue.
- **Native `libmpv` Playback**: `libmpv-2.dll` is bundled directly in the Windows installer, delivering GPU-accelerated playback (`d3d11` / `hwdec=auto-safe`) for MKV, HEVC/H.265 10-bit, AV1, HDR, multi-channel audio, and styled `.ass`/`.ssa` anime subtitles.
- **Custom Fullscreen Hover HUD**: Transparent WebView2 overlay with auto-hiding controls, interactive timeline & buffer bar, play/pause, ±10s seek, volume/mute, playback speed (`0.5x–2x`), multi-file season pack switcher, live stream telemetry (speed, peers, buffer `%`), and keyboard shortcuts (`Space`, `←/→`, `↑/↓`, `M`, `F`, `G`/`H`, `Esc`).
- **In-Player Subtitles & Sync**: Search and download subtitles from **OpenSubtitles** directly inside the player (for both streams and Local Library videos), switch tracks on the fly, and fine-tune subtitle delay (`±0.5s` or manual input).
- **External Audio / Dubbing & Audio Sync**: Switch embedded audio tracks, load external dubbing/audio files (`.mp3`, `.aac`, `.ac3`, `.dts`, `.mka`, `.flac`, etc.) live from the **Audio** menu, and adjust audio delay (`±0.5s` or manual input).
- **Local Library Integration**: Play downloaded Library videos inside the embedded player by default, or toggle back to your system’s default media player anytime in **Settings → General → Built-in Video Player**.

### Built-in BitTorrent Client (`librqbit`)
- **No External Client Needed**: Download torrents natively inside Cinesoft with session persistence and fast-resume across restarts.
- **Pre-Download Inspection & File Selection**: Inspect magnet metadata before starting, pick specific files/episodes, and automatically skip junk files (`.txt`, `.nfo`, images, executables, and sample videos).
- **Live File Editing & Cleanup**: Modify selected files on active downloads, isolate multi-file torrents into dedicated subfolders, and automatically clean up unselected placeholder files upon completion.
- **Queue Management**: Configure max concurrent active downloads, reorder the queue via drag-and-drop, pause/resume individually or all at once, and optionally auto-pause at 100% to stop background seeding.
- **Advanced Network & Speed Controls**:
  - Live download and upload speed limits (KB/s).
  - Configurable **DHT**, **Trackers**, **Local Service Discovery (LSD)**, and **Outgoing TCP**.
  - Optional incoming TCP listener with custom port and **UPnP** port forwarding.
  - **SOCKS5 / SOCKS5h** proxy support and custom extra tracker lists.

### Personal Library & Watchlist
- **My List & Watched Tracking**: Bookmark titles to your watchlist and keep track of what you have already watched.
- **Automatic Local Library**: Completed video downloads on disk are automatically organized into your Library with season/episode detection, watched progress tracking, and one-click playback in your system's default media player or file manager.
- **Built-in Subtitle Downloader**: Download subtitles directly from Library cards and episode lists via **OpenSubtitles**, with 64-bit `moviehash` & release-source compatibility scoring, automatic UTF-8 encoding conversion, and auto-renaming to match your video file (`<video>.<lang>.srt`).
- **Cinesoft Mobile Wi-Fi Bridge**: Pair with [**Cinesoft Mobile**](https://github.com/Margthus/cinesoft-mobile) over LAN using single-use PIN pairing with brute-force protection, privacy-blurred connection address toggle, and a live connected-device picker to push movies, episodes, and subtitles directly to a chosen phone or tablet.

### Desktop Experience
- **System Tray Support**: Minimize to the system tray when closing the window so downloads continue in the background, with quick tray actions (*Show*, *Pause All*, *Resume All*, *Quit*).
- **Single-Instance & Safe Quit**: Prevents duplicate app instances and warns you before quitting while downloads are active.
- **Native Notifications**: System notifications and in-app toasts for download events and list updates.
- **Built-in Auto-Updater**: Check for, download, and install new releases directly from the Settings page.
- **Multi-Language Support**: Full UI and metadata localization in **English**, **Turkish**, **Spanish**, **German**, and **French**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Desktop Framework** | [Tauri v2](https://v2.tauri.app/) |
| **Backend** | Rust (Edition 2024), `tokio`, `reqwest`, `serde` |
| **BitTorrent Engine** | [`librqbit`](https://github.com/ikatson/rqbit) (separate Download & Stream sessions) |
| **Local Stream Server** | [`axum`](https://github.com/tokio-rs/axum) (loopback HTTP `206 Partial Content` range streaming) |
| **Embedded Video Player** | [`libmpv`](https://mpv.io/) (bundled `libmpv-2.dll`, GPU hardware decoding) |
| **Frontend** | Vanilla HTML5, CSS3, JavaScript (zero framework bloat) |
| **Metadata & Sources** | TMDB, AniList GraphQL API, ARM ID Mapper, Torrentio, OpenSubtitles |
| **Updates & Packaging** | `tauri-plugin-updater`, GitHub Actions (`tauri-apps/tauri-action`) |

---

## Installation

### Download Installer (Windows)
1. Go to the [**Releases**](https://github.com/Margthus/Cinesoft/releases) page.
2. Download the latest Windows installer (`.exe` / `.msi`).
3. Run the installer and launch **Cinesoft**. Future updates can be installed directly from **Settings → Updates**.

### Build from Source

#### Prerequisites
- [Rust](https://www.rust-lang.org/tools/install) (1.92+)
- [Tauri v2 Prerequisites](https://v2.tauri.app/start/prerequisites/) (WebView2 & MSVC Build Tools on Windows)
- Tauri CLI:
  ```bash
  cargo install tauri-cli
  ```
- Windows `libmpv-2.dll` (placed at `src-tauri/lib/libmpv-2.dll` — automatically downloaded during GitHub Actions releases from `zhongfly/mpv-winbuild`)

#### Run in Development Mode
```bash
git clone https://github.com/Margthus/Cinesoft.git
cd Cinesoft
cargo tauri dev
```

#### Build for Production
```bash
cargo tauri build
```

---

## Project Structure

```text
Cinesoft/
├── .github/workflows/
│   └── release.yml          # Automated Windows release & updater build
├── screenshots/             # App screenshots for README
├── src-tauri/
│   ├── src/
│   │   ├── main.rs          # Application entry point
│   │   ├── lib.rs           # Tauri commands, system tray, updater & lifecycle
│   │   ├── tmdb.rs          # TMDB discovery, search & metadata client
│   │   ├── anilist.rs       # AniList GraphQL client & ID resolution
│   │   ├── torrentio.rs     # Torrentio stream fetcher & parser
│   │   ├── torrent.rs       # librqbit download engine, queue, settings & local library
│   │   ├── stream.rs        # Isolated ephemeral torrent streaming & local HTTP range server
│   │   ├── player.rs        # Embedded libmpv FFI & Win32 video surface manager
│   │   ├── subtitles.rs     # OpenSubtitles hash matching, search & auto-renaming download
│   │   ├── bridge.rs        # Cinesoft Mobile LAN Bridge server, PIN pairing & targeted push queue
│   │   └── models.rs        # Shared data structures
│   ├── Cargo.toml
│   └── tauri.conf.json
└── ui/
    ├── index.html           # Application shell & fullscreen player overlay mount
    ├── style.css            # Styling, themes & transparent player HUD styles
    ├── stream-player.js     # Isolated embedded player & hover HUD controller
    └── app.js               # Views, state management & i18n
```

---

## Disclaimer

Cinesoft does not host, store, or distribute any media files or torrent content. It acts purely as a metadata browser and BitTorrent client interface. Users are solely responsible for complying with their local laws and copyright regulations.
