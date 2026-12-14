/// MathLab Tauri 2 desktop entry point.
/// All mathematics, curriculum, visualizations and UI are bundled offline in `dist/`.
/// Local progress is persisted inside the application's WebView2 user-data directory.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running MathLab desktop application");
}
