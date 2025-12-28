#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use tempfile::tempdir;

    #[test]
    fn test_key_generation() {
        let temp_dir = tempdir().unwrap();
        let key_manager = KeyManager::new(temp_dir.path().to_path_buf());
        let key = key_manager.get_or_create_key().unwrap();
        assert_eq!(key.len(), 64);
        assert!(key.chars().all(|c| c.is_ascii_hexdigit()));
    }

    #[test]
    fn test_key_persistence() {
        let temp_dir = tempdir().unwrap();
        let key_manager = KeyManager::new(temp_dir.path().to_path_buf());
        let key1 = key_manager.get_or_create_key().unwrap();
        let key2 = key_manager.get_or_create_key().unwrap();
        assert_eq!(key1, key2);
    }

    #[test]
    fn test_key_import_validation() {
        let temp_dir = tempdir().unwrap();
        let key_manager = KeyManager::new(temp_dir.path().to_path_buf());
        assert!(key_manager.import_key("abc").is_err());
        let invalid_key = "g".repeat(64);
        assert!(key_manager.import_key(&invalid_key).is_err());
        let valid_key = "a".repeat(64);
        assert!(key_manager.import_key(&valid_key).is_ok());
    }

    #[test]
    fn test_encryption_detection() {
        let temp_dir = tempdir().unwrap();
        let key_manager = KeyManager::new(temp_dir.path().to_path_buf());
        let db_path = temp_dir.path().join("test.db");
        let conn = rusqlite::Connection::open(&db_path).unwrap();
        conn.execute("CREATE TABLE test (id INTEGER)", []).unwrap();
        drop(conn);
        assert!(!key_manager.is_database_encrypted(&db_path));
    }

    #[test]
    fn test_key_export_import() {
        let temp_dir = tempdir().unwrap();
        let key_manager = KeyManager::new(temp_dir.path().to_path_buf());
        let exported = key_manager.export_key().unwrap();
        key_manager.delete_key().unwrap();
        assert!(!key_manager.key_file_path().exists());
        key_manager.import_key(&exported).unwrap();
        let reimported = key_manager.get_or_create_key().unwrap();
        assert_eq!(exported, reimported);
    }
}
