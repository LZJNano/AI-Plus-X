use std::process::{Command, Child};
use std::sync::Mutex;
use tauri::Manager;

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn start_scrcpy() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        Command::new("cmd")
            .args(["/C", "start", "scrcpy"])
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        Command::new("scrcpy")
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok("scrcpy started".into())
}

struct BackendChild(Mutex<Option<Child>>);

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![greet, start_scrcpy])
        .setup(|app| {
            // Always register the state, even if sidecar fails
            app.manage(BackendChild(Mutex::new(None)));

            // Get the directory where the main exe is located
            let exe_dir = match std::env::current_exe() {
                Ok(exe_path) => exe_path.parent().unwrap().to_path_buf(),
                Err(e) => {
                    eprintln!("Failed to get exe path: {}", e);
                    return Ok(());
                }
            };

            #[cfg(target_os = "windows")]
            let backend_name = "ai-plus-x-backend.exe";
            #[cfg(not(target_os = "windows"))]
            let backend_name = "ai-plus-x-backend";

            let backend_path = exe_dir.join(backend_name);

            if !backend_path.exists() {
                eprintln!("Backend not found at: {:?}", backend_path);
                eprintln!("Expected alongside exe at: {:?}", exe_dir);
                if let Ok(entries) = std::fs::read_dir(&exe_dir) {
                    for entry in entries.flatten() {
                        eprintln!("  - {:?}", entry.path());
                    }
                }
                return Ok(());
            }

            // Spawn the backend process
            let child = match Command::new(&backend_path)
                .current_dir(&exe_dir)
                .spawn()
            {
                Ok(child) => child,
                Err(e) => {
                    eprintln!("Failed to start backend: {}", e);
                    return Ok(());
                }
            };

            if let Some(state) = app.try_state::<BackendChild>() {
                *state.0.lock().unwrap() = Some(child);
            }
            println!("Backend started from: {:?}", backend_path);
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            if let tauri::RunEvent::ExitRequested { .. } = event {
                if let Some(state) = app_handle.try_state::<BackendChild>() {
                    if let Some(mut child) = state.0.lock().unwrap().take() {
                        let _ = child.kill();
                    }
                }
            }
        });
}