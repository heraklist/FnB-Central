//! Database Encryption Key Management
//! 
//! Handles secure generation, storage, and retrieval of the database encryption key.

use std::path::PathBuf;
use std::fs;

/// Key length for SQLCipher (256-bit AES)
const KEY_LENGTH: usize = 32;

/// Encryption key manager
pub struct KeyManager {
    app_data_dir: PathBuf,
}

impl KeyManager {
    /// Create a new KeyManager instance
    pub fn new(app_data_dir: PathBuf) -> Self {
        Self { app_data_dir }
    }

    /// Get or create the encryption key
    pub fn get_or_create_key(&self) -> Result<String, String> {
        let key_file = self.app_data_dir.join(".db_key");
        
        if key_file.exists() {
            // Load existing key
            fs::read_to_string(&key_file)
                .map(|k| k.trim().to_string())
                .map_err(|e| format!("Failed to read encryption key: {}", e))
        } else {
            // Generate new key
            let key = self.generate_key();
            
            // Ensure directory exists
            if let Some(parent) = key_file.parent() {
                fs::create_dir_all(parent)
                    .map_err(|e| format!("Failed to create key directory: {}", e))?;
            }
            
            // Save key
            fs::write(&key_file, &key)
                .map_err(|e| format!("Failed to save encryption key: {}", e))?;
            
            Ok(key)
        }
    }

    /// Generate a new random encryption key (hex-encoded)
    fn generate_key(&self) -> String {
        use rand::Rng;

        let mut rng = rand::thread_rng();
        let key_bytes: Vec<u8> = (0..KEY_LENGTH).map(|_| rng.gen()).collect();

        // Convert to hex string for SQLCipher
        key_bytes.iter()
            .map(|b| format!("{:02x}", b))
            .collect()
    }

    /// Check if database is encrypted
    pub fn is_database_encrypted(&self, db_path: &PathBuf) -> bool {
        if !db_path.exists() {
            return false;
        }
        
        // Try to read first 16 bytes - SQLCipher encrypted DBs don't start with "SQLite format 3"
        if let Ok(bytes) = fs::read(db_path) {
            if bytes.len() >= 16 {
                let header = &bytes[0..16];
                let sqlite_header = b"SQLite format 3\0";
                return header != sqlite_header;
            }
        }
        false
    }

    /// Get the path to the encryption key file
    pub fn key_file_path(&self) -> PathBuf {
        self.app_data_dir.join(".db_key")
    }

    /// Delete the encryption key (use with caution!)
    pub fn delete_key(&self) -> Result<(), String> {
        let key_file = self.key_file_path();
        if key_file.exists() {
            fs::remove_file(&key_file)
                .map_err(|e| format!("Failed to delete key: {}", e))?;
        }
        Ok(())
    }

    /// Export key for backup
    pub fn export_key(&self) -> Result<String, String> {
        self.get_or_create_key()
    }

    /// Import a key (for recovery)
    pub fn import_key(&self, key: &str) -> Result<(), String> {
        // Validate key format (should be 64 hex characters for 256-bit key)
        if key.len() != KEY_LENGTH * 2 {
            return Err(format!("Invalid key length. Expected {} characters, got {}", 
                KEY_LENGTH * 2, key.len()));
        }
        
        if !key.chars().all(|c| c.is_ascii_hexdigit()) {
            return Err("Key must contain only hexadecimal characters".to_string());
        }
        
        let key_file = self.key_file_path();
        
        if let Some(parent) = key_file.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create key directory: {}", e))?;
        }
        
        fs::write(&key_file, key)
            .map_err(|e| format!("Failed to save imported key: {}", e))?;
        
        Ok(())
    }
}

/// Encryption status information
#[derive(serde::Serialize, Clone)]
pub struct EncryptionStatus {
    pub is_encrypted: bool,
    pub key_exists: bool,
    pub database_exists: bool,
    pub can_migrate: bool,
}

impl EncryptionStatus {
    pub fn new(key_manager: &KeyManager, db_path: &PathBuf) -> Self {
        let key_exists = key_manager.key_file_path().exists();
        let database_exists = db_path.exists();
        let is_encrypted = key_manager.is_database_encrypted(db_path);
        
        Self {
            is_encrypted,
            key_exists,
            database_exists,
            can_migrate: database_exists && !is_encrypted,
        }
    }
}