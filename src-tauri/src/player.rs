//! Embedded `libmpv` video player backend for Cinesoft.
//!
//! Dynamically loads `libmpv-2.dll` (bundled in `resources/lib/libmpv-2.dll`)
//! and renders GPU-accelerated video into a disabled Win32 child `HWND` placed
//! strictly underneath Tauri's transparent WebView2 (`HWND_BOTTOM`), allowing
//! our custom HTML/CSS/JS hover HUD to render cleanly on top of the video.

use std::{
    ffi::{CStr, CString, c_char, c_int, c_void},
    path::PathBuf,
    ptr,
    sync::Mutex,
};

use libloading::Library;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

const MPV_FORMAT_INT64: c_int = 4;

// ---------------------------------------------------------------------------
// Public DTOs (returned to frontend HUD)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerTrack {
    pub id: i64,
    pub track_type: String,
    pub title: Option<String>,
    pub lang: Option<String>,
    pub codec: Option<String>,
    pub selected: bool,
    pub default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerChapter {
    pub title: String,
    pub time: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerStateSnapshot {
    pub open: bool,
    pub paused: bool,
    pub buffering: bool,
    pub eof_reached: bool,
    pub time_pos: f64,
    pub duration: f64,
    pub demuxer_cache_time: f64,
    pub volume: f64,
    pub muted: bool,
    pub speed: f64,
    pub sub_delay: f64,
    pub sub_scale: f64,
    pub sub_pos: i64,
    pub audio_delay: f64,
    pub current_aid: Option<i64>,
    pub current_sid: Option<i64>,
    pub audio_tracks: Vec<PlayerTrack>,
    pub subtitle_tracks: Vec<PlayerTrack>,
    pub chapters: Vec<PlayerChapter>,
    pub anime4k_mode: String,
}

impl PlayerStateSnapshot {
    fn closed() -> Self {
        Self {
            open: false,
            paused: true,
            buffering: false,
            eof_reached: false,
            time_pos: 0.0,
            duration: 0.0,
            demuxer_cache_time: 0.0,
            volume: 100.0,
            muted: false,
            speed: 1.0,
            sub_delay: 0.0,
            sub_scale: 1.0,
            sub_pos: 100,
            audio_delay: 0.0,
            current_aid: None,
            current_sid: None,
            audio_tracks: Vec::new(),
            subtitle_tracks: Vec::new(),
            chapters: Vec::new(),
            anime4k_mode: "off".to_string(),
        }
    }
}

// ---------------------------------------------------------------------------
// Raw libmpv C API FFI bindings (loaded dynamically via libloading)
// ---------------------------------------------------------------------------

type MpvCreateFn = unsafe extern "C" fn() -> *mut c_void;
type MpvInitializeFn = unsafe extern "C" fn(*mut c_void) -> c_int;
type MpvSetOptionStringFn =
    unsafe extern "C" fn(*mut c_void, *const c_char, *const c_char) -> c_int;
type MpvSetOptionFn =
    unsafe extern "C" fn(*mut c_void, *const c_char, c_int, *mut c_void) -> c_int;
type MpvCommandFn = unsafe extern "C" fn(*mut c_void, *const *const c_char) -> c_int;
type MpvSetPropertyStringFn =
    unsafe extern "C" fn(*mut c_void, *const c_char, *const c_char) -> c_int;
type MpvGetPropertyStringFn =
    unsafe extern "C" fn(*mut c_void, *const c_char) -> *mut c_char;
type MpvFreeFn = unsafe extern "C" fn(*mut c_void);
type MpvTerminateDestroyFn = unsafe extern "C" fn(*mut c_void);
type MpvWaitEventFn = unsafe extern "C" fn(*mut c_void, f64) -> *const MpvEventHeader;

#[repr(C)]
struct MpvEventHeader {
    event_id: c_int,
}

struct MpvApi {
    _lib: Library,
    create: MpvCreateFn,
    initialize: MpvInitializeFn,
    set_option_string: MpvSetOptionStringFn,
    set_option: MpvSetOptionFn,
    command: MpvCommandFn,
    set_property_string: MpvSetPropertyStringFn,
    get_property_string: MpvGetPropertyStringFn,
    free: MpvFreeFn,
    terminate_destroy: MpvTerminateDestroyFn,
    wait_event: MpvWaitEventFn,
}

// SAFETY: libmpv handle is guarded by a Mutex inside PlayerEngine.
unsafe impl Send for MpvApi {}

impl MpvApi {
    fn load(app: &AppHandle) -> Result<Self, String> {
        let candidates = collect_libmpv_candidates(app);
        let mut last_err = String::new();

        for path in &candidates {
            if !path.exists() {
                continue;
            }
            match unsafe { Library::new(path) } {
                Ok(lib) => {
                    log::info!("Loaded libmpv from '{}'", path.display());
                    return Self::from_library(lib);
                }
                Err(err) => {
                    last_err = format!("{} ({err})", path.display());
                }
            }
        }

        // Final fallback: system library search path
        #[cfg(windows)]
        let default_name = "libmpv-2.dll";
        #[cfg(target_os = "macos")]
        let default_name = "libmpv.2.dylib";
        #[cfg(all(unix, not(target_os = "macos")))]
        let default_name = "libmpv.so.2";

        match unsafe { Library::new(default_name) } {
            Ok(lib) => {
                log::info!("Loaded libmpv from system path ({default_name})");
                Self::from_library(lib)
            }
            Err(err) => Err(format!(
                "Could not load libmpv ({default_name}). Last error: {last_err}; system fallback: {err}"
            )),
        }
    }

    fn from_library(lib: Library) -> Result<Self, String> {
        unsafe {
            let create: MpvCreateFn = *lib
                .get(b"mpv_create\0")
                .map_err(|e| format!("Missing symbol mpv_create: {e}"))?;
            let initialize: MpvInitializeFn = *lib
                .get(b"mpv_initialize\0")
                .map_err(|e| format!("Missing symbol mpv_initialize: {e}"))?;
            let set_option_string: MpvSetOptionStringFn = *lib
                .get(b"mpv_set_option_string\0")
                .map_err(|e| format!("Missing symbol mpv_set_option_string: {e}"))?;
            let set_option: MpvSetOptionFn = *lib
                .get(b"mpv_set_option\0")
                .map_err(|e| format!("Missing symbol mpv_set_option: {e}"))?;
            let command: MpvCommandFn = *lib
                .get(b"mpv_command\0")
                .map_err(|e| format!("Missing symbol mpv_command: {e}"))?;
            let set_property_string: MpvSetPropertyStringFn = *lib
                .get(b"mpv_set_property_string\0")
                .map_err(|e| format!("Missing symbol mpv_set_property_string: {e}"))?;
            let get_property_string: MpvGetPropertyStringFn = *lib
                .get(b"mpv_get_property_string\0")
                .map_err(|e| format!("Missing symbol mpv_get_property_string: {e}"))?;
            let free: MpvFreeFn = *lib
                .get(b"mpv_free\0")
                .map_err(|e| format!("Missing symbol mpv_free: {e}"))?;
            let terminate_destroy: MpvTerminateDestroyFn = *lib
                .get(b"mpv_terminate_destroy\0")
                .map_err(|e| format!("Missing symbol mpv_terminate_destroy: {e}"))?;
            let wait_event: MpvWaitEventFn = *lib
                .get(b"mpv_wait_event\0")
                .map_err(|e| format!("Missing symbol mpv_wait_event: {e}"))?;

            Ok(Self {
                _lib: lib,
                create,
                initialize,
                set_option_string,
                set_option,
                command,
                set_property_string,
                get_property_string,
                free,
                terminate_destroy,
                wait_event,
            })
        }
    }
}

fn collect_libmpv_candidates(app: &AppHandle) -> Vec<PathBuf> {
    let mut out = Vec::new();
    #[cfg(windows)]
    let lib_name = "libmpv-2.dll";
    #[cfg(target_os = "macos")]
    let lib_name = "libmpv.2.dylib";
    #[cfg(all(unix, not(target_os = "macos")))]
    let lib_name = "libmpv.so.2";

    if let Ok(res_dir) = app.path().resource_dir() {
        out.push(res_dir.join("lib").join(lib_name));
        out.push(res_dir.join(lib_name));
    }

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            out.push(exe_dir.join("lib").join(lib_name));
            out.push(exe_dir.join(lib_name));
        }
    }

    // Development fallback: src-tauri/lib/libmpv-2.dll
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    out.push(manifest_dir.join("lib").join(lib_name));

    out
}

// ---------------------------------------------------------------------------
// Platform Child Window Surface (Windows Win32 HWND underneath WebView2)
// ---------------------------------------------------------------------------

#[cfg(windows)]
mod win_surface {
    use std::ptr;
    use windows_sys::Win32::{
        Foundation::{HWND, POINT, RECT},
        Graphics::Gdi::{BLACK_BRUSH, ClientToScreen, GetStockObject},
        System::LibraryLoader::GetModuleHandleW,
        UI::WindowsAndMessaging::{
            CreateWindowExW, DestroyWindow, GetClientRect, IsIconic, IsWindowVisible,
            RegisterClassW, SW_HIDE, SWP_NOACTIVATE, SWP_SHOWWINDOW, SetWindowPos, ShowWindow,
            WNDCLASSW, WS_CLIPCHILDREN, WS_CLIPSIBLINGS, WS_DISABLED, WS_EX_NOACTIVATE,
            WS_EX_TOOLWINDOW, WS_POPUP,
        },
    };

    const CLASS_NAME: &[u16] = &[
        b'C' as u16, b'i' as u16, b'n' as u16, b'e' as u16, b's' as u16, b'o' as u16,
        b'f' as u16, b't' as u16, b'M' as u16, b'p' as u16, b'v' as u16, b'S' as u16,
        b'u' as u16, b'r' as u16, b'f' as u16, b'a' as u16, b'c' as u16, b'e' as u16, 0,
    ];

    unsafe extern "system" fn surface_wnd_proc(
        hwnd: HWND,
        msg: u32,
        wparam: usize,
        lparam: isize,
    ) -> isize {
        unsafe {
            windows_sys::Win32::UI::WindowsAndMessaging::DefWindowProcW(hwnd, msg, wparam, lparam)
        }
    }

    fn client_screen_rect(main_hwnd: HWND) -> Option<(i32, i32, i32, i32)> {
        unsafe {
            let mut rect = RECT {
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
            };
            if GetClientRect(main_hwnd, &mut rect) == 0 {
                return None;
            }
            let mut top_left = POINT {
                x: rect.left,
                y: rect.top,
            };
            if ClientToScreen(main_hwnd, &mut top_left) == 0 {
                return None;
            }
            let width = (rect.right - rect.left).max(1);
            let height = (rect.bottom - rect.top).max(1);
            Some((top_left.x, top_left.y, width, height))
        }
    }

    /// Create a borderless top-level popup window that sits strictly behind
    /// the transparent Tauri WebView2 window (`hWndInsertAfter = main_hwnd`).
    /// Using a top-level popup instead of WS_CHILD ensures Windows DWM /
    /// DirectComposition does not clip or hide libmpv's D3D11 swapchain.
    pub fn create_child_surface(parent_hwnd: isize) -> Result<isize, String> {
        unsafe {
            let main = parent_hwnd as HWND;
            let hinstance = GetModuleHandleW(ptr::null());

            let wc = WNDCLASSW {
                style: 0,
                lpfnWndProc: Some(surface_wnd_proc),
                cbClsExtra: 0,
                cbWndExtra: 0,
                hInstance: hinstance,
                hIcon: ptr::null_mut(),
                hCursor: ptr::null_mut(),
                hbrBackground: GetStockObject(BLACK_BRUSH),
                lpszMenuName: ptr::null(),
                lpszClassName: CLASS_NAME.as_ptr(),
            };
            RegisterClassW(&wc);

            let (x, y, width, height) = client_screen_rect(main).unwrap_or((0, 0, 1280, 720));

            let ex_style = WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE;
            let style = WS_POPUP | WS_CLIPSIBLINGS | WS_CLIPCHILDREN | WS_DISABLED;
            let video_hwnd = CreateWindowExW(
                ex_style,
                CLASS_NAME.as_ptr(),
                ptr::null(),
                style,
                x,
                y,
                width,
                height,
                ptr::null_mut(),
                ptr::null_mut(),
                hinstance,
                ptr::null(),
            );

            if video_hwnd.is_null() {
                return Err("Failed to create Win32 video surface for libmpv.".to_string());
            }

            SetWindowPos(video_hwnd, main, x, y, width, height, SWP_NOACTIVATE);

            Ok(video_hwnd as isize)
        }
    }

    pub fn show_and_fit(parent_hwnd: isize, video_hwnd: isize) {
        sync_bounds(parent_hwnd, video_hwnd);
    }

    pub fn sync_bounds(parent_hwnd: isize, video_hwnd: isize) {
        unsafe {
            let main = parent_hwnd as HWND;
            let video = video_hwnd as HWND;

            if IsWindowVisible(main) == 0 || IsIconic(main) != 0 {
                ShowWindow(video, SW_HIDE);
                return;
            }

            if let Some((x, y, width, height)) = client_screen_rect(main) {
                SetWindowPos(
                    video,
                    main,
                    x,
                    y,
                    width,
                    height,
                    SWP_NOACTIVATE | SWP_SHOWWINDOW,
                );
            }
        }
    }

    pub fn hide_surface(video_hwnd: isize) {
        unsafe {
            ShowWindow(video_hwnd as HWND, SW_HIDE);
        }
    }

    pub fn destroy_surface(video_hwnd: isize) {
        unsafe {
            DestroyWindow(video_hwnd as HWND);
        }
    }
}

// ---------------------------------------------------------------------------
// PlayerEngine
// ---------------------------------------------------------------------------

struct MpvInstance {
    api: MpvApi,
    ctx: *mut c_void,
    parent_hwnd: isize,
    video_hwnd: isize,
    is_open: bool,
    anime4k_mode: String,
}

// SAFETY: Access is strictly serialized through `PlayerEngine`'s Mutex.
unsafe impl Send for MpvInstance {}

impl MpvInstance {
    fn set_option_str(&self, key: &str, value: &str) -> Result<(), String> {
        let k = CString::new(key).map_err(|e| e.to_string())?;
        let v = CString::new(value).map_err(|e| e.to_string())?;
        let rc = unsafe { (self.api.set_option_string)(self.ctx, k.as_ptr(), v.as_ptr()) };
        if rc < 0 {
            return Err(format!("mpv_set_option_string({key}={value}) failed with code {rc}"));
        }
        Ok(())
    }

    fn set_option_i64(&self, key: &str, mut value: i64) -> Result<(), String> {
        let k = CString::new(key).map_err(|e| e.to_string())?;
        let rc = unsafe {
            (self.api.set_option)(
                self.ctx,
                k.as_ptr(),
                MPV_FORMAT_INT64,
                (&mut value as *mut i64).cast::<c_void>(),
            )
        };
        if rc < 0 {
            return Err(format!("mpv_set_option({key}) failed with code {rc}"));
        }
        Ok(())
    }

    fn command(&self, args: &[&str]) -> Result<(), String> {
        let c_args: Vec<CString> = args
            .iter()
            .map(|a| CString::new(*a).map_err(|e| e.to_string()))
            .collect::<Result<Vec<_>, _>>()?;
        let mut ptrs: Vec<*const c_char> = c_args.iter().map(|s| s.as_ptr()).collect();
        ptrs.push(ptr::null());
        let rc = unsafe { (self.api.command)(self.ctx, ptrs.as_ptr()) };
        if rc < 0 {
            return Err(format!("mpv_command({args:?}) failed with code {rc}"));
        }
        Ok(())
    }

    fn set_property(&self, name: &str, value: &str) -> Result<(), String> {
        let k = CString::new(name).map_err(|e| e.to_string())?;
        let v = CString::new(value).map_err(|e| e.to_string())?;
        let rc = unsafe { (self.api.set_property_string)(self.ctx, k.as_ptr(), v.as_ptr()) };
        if rc < 0 {
            return Err(format!("mpv_set_property_string({name}={value}) failed with code {rc}"));
        }
        Ok(())
    }

    fn get_property(&self, name: &str) -> Option<String> {
        let k = CString::new(name).ok()?;
        let raw = unsafe { (self.api.get_property_string)(self.ctx, k.as_ptr()) };
        if raw.is_null() {
            return None;
        }
        let result = unsafe { CStr::from_ptr(raw).to_string_lossy().into_owned() };
        unsafe { (self.api.free)(raw.cast::<c_void>()) };
        Some(result)
    }

    fn get_f64(&self, name: &str, default: f64) -> f64 {
        self.get_property(name)
            .and_then(|s| s.parse::<f64>().ok())
            .unwrap_or(default)
    }

    fn get_bool(&self, name: &str, default: bool) -> bool {
        match self.get_property(name).as_deref() {
            Some("yes") | Some("true") | Some("1") => true,
            Some("no") | Some("false") | Some("0") => false,
            _ => default,
        }
    }

    fn get_i64(&self, name: &str) -> Option<i64> {
        self.get_property(name).and_then(|s| s.parse::<i64>().ok())
    }

    /// Drain pending libmpv events non-blockingly so the internal event queue
    /// never overflows during long playback sessions.
    fn drain_events(&self) {
        for _ in 0..64 {
            let ev = unsafe { (self.api.wait_event)(self.ctx, 0.0) };
            if ev.is_null() {
                break;
            }
            let event_id = unsafe { (*ev).event_id };
            if event_id == 0 {
                break;
            }
        }
    }
}

impl Drop for MpvInstance {
    fn drop(&mut self) {
        if !self.ctx.is_null() {
            unsafe { (self.api.terminate_destroy)(self.ctx) };
            self.ctx = ptr::null_mut();
        }
        #[cfg(windows)]
        if self.video_hwnd != 0 {
            win_surface::destroy_surface(self.video_hwnd);
            self.video_hwnd = 0;
        }
    }
}

pub struct PlayerEngine {
    inner: Mutex<Option<MpvInstance>>,
}

impl PlayerEngine {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(None),
        }
    }

    #[cfg(windows)]
    fn ensure_instance<'a>(
        slot: &'a mut Option<MpvInstance>,
        app: &AppHandle,
    ) -> Result<&'a mut MpvInstance, String> {
        if slot.is_none() {
            let window = app
                .get_webview_window("main")
                .ok_or_else(|| "Main window not found.".to_string())?;
            let hwnd = window
                .hwnd()
                .map_err(|e| format!("Failed to get main window HWND: {e}"))?;
            let parent_hwnd = hwnd.0 as isize;

            let video_hwnd = win_surface::create_child_surface(parent_hwnd)?;
            let api = match MpvApi::load(app) {
                Ok(a) => a,
                Err(err) => {
                    win_surface::destroy_surface(video_hwnd);
                    return Err(err);
                }
            };

            let ctx = unsafe { (api.create)() };
            if ctx.is_null() {
                win_surface::destroy_surface(video_hwnd);
                return Err("mpv_create() returned null.".to_string());
            }

            let inst = MpvInstance {
                api,
                ctx,
                parent_hwnd,
                video_hwnd,
                is_open: false,
                anime4k_mode: "off".to_string(),
            };

            // Configure libmpv for embedded playback underneath transparent WebView2.
            inst.set_option_i64("wid", video_hwnd as i64)?;
            let _ = inst.set_option_str("vo", "gpu");
            let _ = inst.set_option_str("gpu-api", "d3d11");
            let _ = inst.set_option_str("hwdec", "auto-safe");
            let _ = inst.set_option_str("osc", "no");
            let _ = inst.set_option_str("osd-level", "0");
            let _ = inst.set_option_str("input-default-bindings", "no");
            let _ = inst.set_option_str("input-vo-keyboard", "no");
            let _ = inst.set_option_str("keep-open", "yes");
            let _ = inst.set_option_str("idle", "yes");
            let _ = inst.set_option_str("cache", "yes");
            let _ = inst.set_option_str("cache-pause-initial", "no");
            let _ = inst.set_option_str("cache-pause-wait", "0.5");
            let _ = inst.set_option_str("hr-seek", "no");
            let _ = inst.set_option_str("demuxer-max-bytes", "150MiB");
            let _ = inst.set_option_str("demuxer-readahead-secs", "20");
            let _ = inst.set_option_str("demuxer-mkv-probe-start-time", "no");
            let _ = inst.set_option_str("stream-lavf-o", "reconnect=1,reconnect_streamed=1,reconnect_delay_max=2");
            let _ = inst.set_option_str("sub-auto", "fuzzy");
            let _ = inst.set_option_str("slang", "tr,tur,en,eng");

            let init_rc = unsafe { (inst.api.initialize)(inst.ctx) };
            if init_rc < 0 {
                return Err(format!("mpv_initialize() failed with code {init_rc}"));
            }

            *slot = Some(inst);
        }

        Ok(slot.as_mut().unwrap())
    }

    #[cfg(not(windows))]
    fn ensure_instance<'a>(
        _slot: &'a mut Option<MpvInstance>,
        _app: &AppHandle,
    ) -> Result<&'a mut MpvInstance, String> {
        Err("Embedded libmpv player is currently configured for Windows.".to_string())
    }

    /// Open a media URL (e.g. `http://127.0.0.1:<port>/stream/...`) in the embedded player.
    pub fn open_media(&self, app: &AppHandle, url: &str) -> Result<(), String> {
        let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = Self::ensure_instance(&mut guard, app)?;

        #[cfg(windows)]
        win_surface::show_and_fit(inst.parent_hwnd, inst.video_hwnd);

        // Reset per-file sync offsets so delays from a previous video don't carry over.
        let _ = inst.set_property("sub-delay", "0");
        let _ = inst.set_property("audio-delay", "0");

        inst.command(&["loadfile", url, "replace"])?;
        let _ = inst.set_property("pause", "no");
        inst.is_open = true;
        Ok(())
    }

    /// Stop active media playback without hiding the video surface or exiting fullscreen.
    /// Used before switching stream files so HTTP/file handles on the old file close promptly.
    pub fn stop_playback(&self) {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(inst) = guard.as_ref() {
            if inst.is_open {
                let _ = inst.command(&["stop"]);
            }
        }
    }

    /// Stop playback and hide the embedded video surface.
    pub fn close_media(&self) -> Result<(), String> {
        let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(inst) = guard.as_mut() {
            let _ = inst.command(&["stop"]);
            inst.is_open = false;
            #[cfg(windows)]
            win_surface::hide_surface(inst.video_hwnd);
        }
        Ok(())
    }

    /// Sync the embedded video surface bounds whenever the main window resizes.
    pub fn sync_bounds(&self) {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(inst) = guard.as_ref() {
            if inst.is_open {
                #[cfg(windows)]
                win_surface::sync_bounds(inst.parent_hwnd, inst.video_hwnd);
            }
        }
    }

    pub fn set_pause(&self, paused: bool) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        inst.set_property("pause", if paused { "yes" } else { "no" })
    }

    pub fn toggle_pause(&self) -> Result<bool, String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let currently_paused = inst.get_bool("pause", false);
        let next = !currently_paused;
        inst.set_property("pause", if next { "yes" } else { "no" })?;
        Ok(next)
    }

    pub fn seek(&self, seconds: f64, relative: bool) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let val = format!("{seconds:.3}");
        let mode = if relative { "relative" } else { "absolute" };
        inst.command(&["seek", &val, mode])
    }

    pub fn set_volume(&self, volume: f64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = volume.clamp(0.0, 150.0);
        inst.set_property("volume", &format!("{clamped:.1}"))
    }

    pub fn set_mute(&self, muted: bool) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        inst.set_property("mute", if muted { "yes" } else { "no" })
    }

    pub fn set_speed(&self, speed: f64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = speed.clamp(0.25, 4.0);
        inst.set_property("speed", &format!("{clamped:.2}"))
    }

    pub fn set_audio_track(&self, track_id: Option<i64>) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        match track_id {
            Some(id) if id > 0 => inst.set_property("aid", &id.to_string()),
            _ => inst.set_property("aid", "no"),
        }
    }

    pub fn set_subtitle_track(&self, track_id: Option<i64>) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        match track_id {
            Some(id) if id > 0 => inst.set_property("sid", &id.to_string()),
            _ => inst.set_property("sid", "no"),
        }
    }

    pub fn set_audio_delay(&self, delay: f64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = delay.clamp(-120.0, 120.0);
        inst.set_property("audio-delay", &format!("{clamped:.2}"))
    }

    pub fn add_audio(&self, path: &str) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        inst.command(&["audio-add", path, "select"])
    }

    pub fn set_sub_delay(&self, delay: f64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = delay.clamp(-120.0, 120.0);
        inst.set_property("sub-delay", &format!("{clamped:.2}"))
    }

    pub fn set_sub_scale(&self, scale: f64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = scale.clamp(0.4, 2.5);
        inst.set_property("sub-scale", &format!("{clamped:.2}"))
    }

    pub fn set_sub_pos(&self, pos: i64) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        let clamped = pos.clamp(10, 100);
        inst.set_property("sub-pos", &clamped.to_string())
    }

    pub fn add_subtitle(&self, path_or_url: &str) -> Result<(), String> {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_ref()
            .ok_or_else(|| "Player is not initialized.".to_string())?;
        inst.command(&["sub-add", path_or_url, "select"])
    }

    /// Apply or clear official Anime4K v4 GLSL shader pipelines in libmpv.
    /// Supported modes: "off", "mode_a" (Crisp), "mode_b" (Soft), "mode_c" (Denoise).
    pub fn set_anime4k_mode(&self, app: &AppHandle, mode: &str) -> Result<String, String> {
        let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let inst = guard
            .as_mut()
            .ok_or_else(|| "Player is not initialized.".to_string())?;

        let normalized = match mode.trim().to_ascii_lowercase().as_str() {
            "mode_a" | "a" => "mode_a",
            "mode_b" | "b" => "mode_b",
            "mode_c" | "c" => "mode_c",
            _ => "off",
        };

        inst.command(&["change-list", "glsl-shaders", "clr", ""])?;

        if normalized != "off" {
            let shader_dir = find_shaders_dir(app).ok_or_else(|| {
                "Anime4K shader files could not be found in application resources.".to_string()
            })?;

            let files: &[&str] = match normalized {
                "mode_a" => &[
                    "Anime4K_Clamp_Highlights.glsl",
                    "Anime4K_Restore_CNN_M.glsl",
                    "Anime4K_Upscale_CNN_x2_M.glsl",
                    "Anime4K_AutoDownscalePre_x2.glsl",
                    "Anime4K_AutoDownscalePre_x4.glsl",
                    "Anime4K_Upscale_CNN_x2_S.glsl",
                ],
                "mode_b" => &[
                    "Anime4K_Clamp_Highlights.glsl",
                    "Anime4K_Restore_CNN_Soft_M.glsl",
                    "Anime4K_Upscale_CNN_x2_M.glsl",
                    "Anime4K_AutoDownscalePre_x2.glsl",
                    "Anime4K_AutoDownscalePre_x4.glsl",
                    "Anime4K_Upscale_CNN_x2_S.glsl",
                ],
                "mode_c" => &[
                    "Anime4K_Clamp_Highlights.glsl",
                    "Anime4K_Upscale_Denoise_CNN_x2_M.glsl",
                    "Anime4K_AutoDownscalePre_x2.glsl",
                    "Anime4K_AutoDownscalePre_x4.glsl",
                    "Anime4K_Upscale_CNN_x2_S.glsl",
                ],
                _ => &[],
            };

            for fname in files {
                let full_path = shader_dir.join(fname);
                if !full_path.is_file() {
                    let _ = inst.command(&["change-list", "glsl-shaders", "clr", ""]);
                    inst.anime4k_mode = "off".to_string();
                    return Err(format!("Missing Anime4K shader file: {fname}"));
                }
                let path_str = full_path.to_string_lossy().into_owned();
                inst.command(&["change-list", "glsl-shaders", "append", &path_str])?;
            }
        }

        inst.anime4k_mode = normalized.to_string();
        log::info!("Anime4K shader mode set to '{normalized}'");
        Ok(inst.anime4k_mode.clone())
    }

    pub fn get_state(&self) -> PlayerStateSnapshot {
        let guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        let Some(inst) = guard.as_ref() else {
            return PlayerStateSnapshot::closed();
        };
        if !inst.is_open {
            return PlayerStateSnapshot::closed();
        }

        inst.drain_events();

        let paused = inst.get_bool("pause", false);
        let buffering = inst.get_bool("paused-for-cache", false)
            || inst.get_bool("seeking", false);
        let eof_reached = inst.get_bool("eof-reached", false);
        let time_pos = inst.get_f64("time-pos", 0.0).max(0.0);
        let duration = inst.get_f64("duration", 0.0).max(0.0);
        let demuxer_cache_time = inst.get_f64("demuxer-cache-time", 0.0).max(0.0);
        let volume = inst.get_f64("volume", 100.0);
        let muted = inst.get_bool("mute", false);
        let speed = inst.get_f64("speed", 1.0);
        let sub_delay = inst.get_f64("sub-delay", 0.0);
        let sub_scale = inst.get_f64("sub-scale", 1.0).clamp(0.4, 2.5);
        let sub_pos = inst.get_i64("sub-pos").unwrap_or(100).clamp(10, 100);
        let audio_delay = inst.get_f64("audio-delay", 0.0);
        let current_aid = inst.get_i64("aid");
        let current_sid = inst.get_i64("sid");

        let (audio_tracks, subtitle_tracks) = inst
            .get_property("track-list")
            .map(|raw| parse_track_list_json(&raw))
            .unwrap_or_default();

        let chapters = inst
            .get_property("chapter-list")
            .map(|raw| parse_chapter_list_json(&raw))
            .unwrap_or_default();

        PlayerStateSnapshot {
            open: true,
            paused,
            buffering,
            eof_reached,
            time_pos,
            duration,
            demuxer_cache_time,
            volume,
            muted,
            speed,
            sub_delay,
            sub_scale,
            sub_pos,
            audio_delay,
            current_aid,
            current_sid,
            audio_tracks,
            subtitle_tracks,
            chapters,
            anime4k_mode: inst.anime4k_mode.clone(),
        }
    }

    /// Destroy the libmpv instance cleanly on app exit.
    pub fn shutdown(&self) {
        let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        *guard = None;
    }
}

#[derive(Deserialize)]
struct RawMpvTrack {
    id: i64,
    #[serde(rename = "type")]
    track_type: String,
    #[serde(default)]
    title: Option<String>,
    #[serde(default)]
    lang: Option<String>,
    #[serde(default)]
    codec: Option<String>,
    #[serde(default)]
    selected: bool,
    #[serde(default)]
    default: bool,
}

fn parse_track_list_json(raw: &str) -> (Vec<PlayerTrack>, Vec<PlayerTrack>) {
    let Ok(items) = serde_json::from_str::<Vec<RawMpvTrack>>(raw) else {
        return (Vec::new(), Vec::new());
    };

    let mut audio = Vec::new();
    let mut subs = Vec::new();

    for item in items {
        let track = PlayerTrack {
            id: item.id,
            track_type: item.track_type.clone(),
            title: item.title,
            lang: item.lang,
            codec: item.codec,
            selected: item.selected,
            default: item.default,
        };
        match item.track_type.as_str() {
            "audio" => audio.push(track),
            "sub" => subs.push(track),
            _ => {}
        }
    }

    (audio, subs)
}

#[derive(Deserialize)]
struct RawMpvChapter {
    #[serde(default)]
    title: Option<String>,
    #[serde(default)]
    time: f64,
}

fn parse_chapter_list_json(raw: &str) -> Vec<PlayerChapter> {
    let Ok(items) = serde_json::from_str::<Vec<RawMpvChapter>>(raw) else {
        return Vec::new();
    };
    items
        .into_iter()
        .filter(|c| c.time.is_finite() && c.time >= 0.0)
        .map(|c| PlayerChapter {
            title: c.title.unwrap_or_default(),
            time: c.time,
        })
        .collect()
}

fn find_shaders_dir(app: &AppHandle) -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Ok(res_dir) = app.path().resource_dir() {
        candidates.push(res_dir.join("shaders"));
    }
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidates.push(exe_dir.join("shaders"));
        }
    }
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    candidates.push(manifest_dir.join("shaders"));

    candidates
        .into_iter()
        .find(|dir| dir.join("Anime4K_Clamp_Highlights.glsl").is_file())
}
