use fnb_cost_calculator::commands::encryption::{
    change_encryption_key, export_encryption_key_inner, get_encryption_status_inner,
    import_encryption_key_inner, needs_encryption_migration_inner, verify_encryption_key_inner,
    AppDataDir,
};
use fnb_cost_calculator::db::DbState;
use fnb_cost_calculator::encryption::{EncryptionStatus, KeyManager};
use std::path::PathBuf;
use tauri::State;

#[test]
fn test_get_encryption_status() {
    let temp_dir = tempfile::tempdir().unwrap();
    let app_data_dir = AppDataDir(temp_dir.path().to_path_buf());
    // Ensure key is created
    let key_manager = fnb_cost_calculator::encryption::KeyManager::new(app_data_dir.0.clone());
    let _ = key_manager.get_or_create_key();
    let result = get_encryption_status_inner(&app_data_dir);
    assert!(result.is_ok());
    let status = result.unwrap();
    assert!(!status.is_encrypted);
    assert!(status.key_exists);
    assert!(!status.database_exists);
}

#[test]
fn test_export_import_verify_key() {
    let temp_dir = tempfile::tempdir().unwrap();
    let app_data_dir = AppDataDir(temp_dir.path().to_path_buf());
    // Export
    let key = export_encryption_key_inner(&app_data_dir).unwrap();
    assert_eq!(key.len(), 64);
    // Import
    let import_result = import_encryption_key_inner(&app_data_dir, &key);
    assert!(import_result.is_ok());
    // Verify
    let verify_result = verify_encryption_key_inner(&app_data_dir, &key);
    // No DB yet, should error
    assert!(verify_result.is_err() || verify_result == Ok(false));
}

#[test]
fn test_needs_encryption_migration() {
    let temp_dir = tempfile::tempdir().unwrap();
    let app_data_dir = AppDataDir(temp_dir.path().to_path_buf());
    let result = needs_encryption_migration_inner(&app_data_dir);
    assert!(result.is_ok());
    assert_eq!(result.unwrap(), false);
}
