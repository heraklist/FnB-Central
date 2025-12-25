pub mod commands;
pub mod db;
pub mod encryption;
mod models;

use db::{init_database, DbState};
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let conn = init_database(app.handle()).expect("Σφάλμα αρχικοποίησης βάσης δεδομένων");
            app.manage(DbState(Mutex::new(conn)));

            // Manage app data directory for encryption commands
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to get app data dir");
            app.manage(commands::encryption::AppDataDir(app_data_dir));

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Ingredients
            commands::get_ingredients,
            commands::get_ingredient,
            commands::create_ingredient,
            commands::update_ingredient,
            commands::delete_ingredient,
            commands::search_ingredients,
            // Recipes
            commands::get_recipes,
            commands::get_recipe,
            commands::create_recipe,
            commands::update_recipe,
            commands::delete_recipe,
            commands::duplicate_recipe,
            commands::scale_recipe,
            // Events
            commands::get_events,
            commands::get_event,
            commands::create_event,
            commands::update_event,
            commands::delete_event,
            commands::update_event_status,
            commands::duplicate_event,
            commands::export_event_pdf,
            // Settings
            commands::get_settings,
            commands::update_settings,
            // Encryption
            commands::get_encryption_status,
            commands::export_encryption_key,
            commands::import_encryption_key,
            commands::verify_encryption_key,
            commands::change_encryption_key,
            commands::needs_encryption_migration,
            // Price History
            commands::price_history::get_price_history,
            commands::price_history::add_price_history,
            commands::price_history::get_price_stats,
            // Backup (FnB Cost Calculator)
            commands::save_backup_to_file,
            commands::load_backup_from_file,
            // F&B Recipe Manager Pro Import
            commands::load_fnb_recipe_manager_json,
            commands::load_fnb_recipe_manager_csv,
            // Simple CSV
            commands::load_simple_csv,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
