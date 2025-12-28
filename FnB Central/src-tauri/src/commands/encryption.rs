//! Encryption management commands for the frontend

use crate::db::DbState;
use crate::encryption::{EncryptionStatus, KeyManager};
use std::path::PathBuf;
use tauri::State;

/// App data directory state
#[derive(Clone)]
pub struct AppDataDir(pub PathBuf);

/// Pure function for getting encryption status (for tests and internal use)
pub fn get_encryption_status_inner(app_data_dir: &AppDataDir) -> Result<EncryptionStatus, String> {
    let key_manager = KeyManager::new(app_data_dir.0.clone());
    let db_path = app_data_dir.0.join("fnb_cost.db");
    Ok(EncryptionStatus::new(&key_manager, &db_path))
}

/// Tauri command wrapper
#[tauri::command]
pub fn get_encryption_status(app_data_dir: State<AppDataDir>) -> Result<EncryptionStatus, String> {
    get_encryption_status_inner(&app_data_dir)
}

/// Pure function for exporting encryption key (for tests and internal use)
pub fn export_encryption_key_inner(app_data_dir: &AppDataDir) -> Result<String, String> {
    let key_manager = KeyManager::new(app_data_dir.0.clone());
    key_manager.export_key()
}

/// Tauri command wrapper
#[tauri::command]
pub fn export_encryption_key(app_data_dir: State<AppDataDir>) -> Result<String, String> {
    export_encryption_key_inner(&app_data_dir)
}

/// Pure function for importing encryption key (for tests and internal use)
pub fn import_encryption_key_inner(app_data_dir: &AppDataDir, key: &str) -> Result<(), String> {
    let key_manager = KeyManager::new(app_data_dir.0.clone());
    key_manager.import_key(key)
}

/// Tauri command wrapper
#[tauri::command]
pub fn import_encryption_key(app_data_dir: State<AppDataDir>, key: String) -> Result<(), String> {
    import_encryption_key_inner(&app_data_dir, &key)
}

/// Pure function for verifying encryption key (for tests and internal use)
pub fn verify_encryption_key_inner(app_data_dir: &AppDataDir, key: &str) -> Result<bool, String> {
    let db_path = app_data_dir.0.join("fnb_cost.db");
    if !db_path.exists() {
        return Err("Database does not exist".to_string());
    }
    let conn = rusqlite::Connection::open(&db_path)
        .map_err(|e| format!("Failed to open database: {}", e))?;
    conn.pragma_update(None, "key", format!("x'{}'", key))
        .map_err(|e| format!("Failed to set key: {}", e))?;
    match conn.execute("SELECT 1", []) {
        Ok(_) => Ok(true),
        Err(_) => Ok(false),
    }
}

/// Tauri command wrapper
#[tauri::command]
pub fn verify_encryption_key(app_data_dir: State<AppDataDir>, key: String) -> Result<bool, String> {
    verify_encryption_key_inner(&app_data_dir, &key)
}

/// Change encryption key (re-encrypts the database)
#[tauri::command]
pub fn change_encryption_key(
    app_data_dir: State<AppDataDir>,
    db_state: State<DbState>,
    new_key: String,
) -> Result<(), String> {
    if new_key.len() != 64 || !new_key.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("Invalid key format. Must be 64 hexadecimal characters.".to_string());
    }
    let conn = db_state.0.lock().map_err(|e| e.to_string())?;
    conn.pragma_update(None, "rekey", format!("x'{}'", new_key))
        .map_err(|e| format!("Failed to change encryption key: {}", e))?;
    let key_manager = KeyManager::new(app_data_dir.0.clone());
    key_manager.import_key(&new_key)?;
    Ok(())
}

/// Pure function for checking if database needs migration (for tests and internal use)
pub fn needs_encryption_migration_inner(app_data_dir: &AppDataDir) -> Result<bool, String> {
    let key_manager = KeyManager::new(app_data_dir.0.clone());
    let db_path = app_data_dir.0.join("fnb_cost.db");
    if !db_path.exists() {
        return Ok(false);
    }
    Ok(!key_manager.is_database_encrypted(&db_path))
}

/// Tauri command wrapper
#[tauri::command]
pub fn needs_encryption_migration(app_data_dir: State<AppDataDir>) -> Result<bool, String> {
    needs_encryption_migration_inner(&app_data_dir)
}
