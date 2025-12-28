use rusqlite::{Connection, OpenFlags};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

use crate::encryption::KeyManager;

pub struct DbState(pub Mutex<Connection>);

pub fn get_db_path(app: &AppHandle) -> PathBuf {
    let app_dir = app
        .path()
        .app_data_dir()
        .expect("Failed to get app data dir");
    fs::create_dir_all(&app_dir).ok();
    app_dir.join("fnb_cost.db")
}

pub fn init_database(app: &AppHandle) -> Result<Connection, String> {
    let db_path = get_db_path(app);
    let app_dir = db_path
        .parent()
        .unwrap_or_else(|| std::path::Path::new("."))
        .to_path_buf();
    let key_manager = KeyManager::new(app_dir.clone());
    let key = key_manager.get_or_create_key()?;
    let encrypted = key_manager.is_database_encrypted(&db_path);

    // If not encrypted, ask for confirmation and migrate to encrypted DB
    if !encrypted && db_path.exists() {
        // Confirmation dialog (console for now, replace with UI if needed)
        println!("\n==============================");
        println!("⚠️  Η βάση δεδομένων δεν είναι κρυπτογραφημένη.");
        println!("Θέλετε να γίνει ΜΕΤΑΤΡΟΠΗ και αυτόματο backup; (y/N)");
        println!("==============================");
        use std::io::{self, Write};
        print!("Συνέχεια; (y/N): ");
        io::stdout().flush().ok();
        let mut input = String::new();
        io::stdin().read_line(&mut input).ok();
        if input.trim().to_lowercase() != "y" {
            return Err("Η μετατροπή ακυρώθηκε από τον χρήστη.".to_string());
        }
        migrate_to_encrypted(&db_path, &key)?;
    }

    // Open encrypted DB
    let conn = Connection::open_with_flags(
        &db_path,
        OpenFlags::SQLITE_OPEN_CREATE | OpenFlags::SQLITE_OPEN_READ_WRITE,
    )
    .map_err(|e| format!("Αποτυχία ανοίγματος βάσης: {}", e))?;
    // Set encryption key
    conn.pragma_update(None, "key", format!("x'{}'", key))
        .map_err(|e| format!("Αποτυχία ορισμού κλειδιού κρυπτογράφησης: {}", e))?;
    // Verify connection works
    conn.query_row("SELECT 1", [], |_| Ok(()))
        .map_err(|e| format!("Αποτυχία ελέγχου βάσης (μήπως λάθος κλειδί;): {}", e))?;
    // Enable foreign keys
    conn.execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| format!("Αποτυχία ενεργοποίησης foreign keys: {}", e))?;
    // Run migrations
    run_migrations(&conn)?;
    Ok(conn)
}

fn migrate_to_encrypted(db_path: &PathBuf, key: &str) -> Result<(), String> {
    let backup_path = db_path.with_extension("db.unencrypted.backup");
    let temp_encrypted_path = db_path.with_extension("db.encrypted.temp");
    // Auto-backup
    fs::copy(db_path, &backup_path)
        .map_err(|e| format!("Αποτυχία δημιουργίας backup πριν το migration: {}", e))?;
    // Άνοιγμα αρχικής βάσης
    let conn = Connection::open(db_path)
        .map_err(|e| format!("Αποτυχία ανοίγματος αρχικής βάσης: {}", e))?;
    // Attach encrypted DB
    conn.execute(
        &format!(
            "ATTACH DATABASE '{}' AS encrypted KEY \"x'{}'\"",
            temp_encrypted_path.to_string_lossy(),
            key
        ),
        [],
    )
    .map_err(|e| format!("Αποτυχία σύνδεσης encrypted βάσης: {}", e))?;
    // Export schema/data
    conn.query_row("SELECT sqlcipher_export('encrypted')", [], |_| Ok(()))
        .map_err(|e| format!("Αποτυχία export στη νέα encrypted βάση: {}", e))?;
    // Detach
    conn.execute("DETACH DATABASE encrypted", [])
        .map_err(|e| format!("Αποτυχία αποσύνδεσης encrypted βάσης: {}", e))?;
    drop(conn);
    // Replace original with encrypted
    fs::rename(&temp_encrypted_path, db_path)
        .map_err(|e| format!("Αποτυχία αντικατάστασης αρχικής βάσης: {}", e))?;
    println!(
        "✅ Migration ολοκληρώθηκε. Backup: {}",
        backup_path.display()
    );
    Ok(())
}

fn run_migrations(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(include_str!("../../migrations/001_init.sql"))
        .map_err(|e| format!("Failed to run init migration: {}", e))?;

    conn.execute_batch(include_str!("../../migrations/003_events.sql"))
        .ok();
    conn.execute_batch(include_str!("../../migrations/004_price_history.sql"))
        .ok();
    conn.execute_batch(include_str!("../../migrations/005_indexes.sql"))
        .ok();

    add_settings_columns(conn)?;
    Ok(())
}

fn add_settings_columns(conn: &Connection) -> Result<(), String> {
    let columns = vec![
        ("mode", "TEXT DEFAULT 'restaurant'"),
        ("staff_hourly_rate", "REAL DEFAULT 15.0"),
        ("transport_cost_per_km", "REAL DEFAULT 0.50"),
        ("equipment_rental_default", "REAL DEFAULT 0.0"),
        ("disposables_per_person", "REAL DEFAULT 1.50"),
        ("catering_markup_percent", "REAL DEFAULT 30.0"),
        ("chef_fee_per_hour", "REAL DEFAULT 50.0"),
        ("assistant_fee_per_hour", "REAL DEFAULT 15.0"),
        ("food_markup_percent", "REAL DEFAULT 20.0"),
        ("fixed_costs_json", "TEXT"),
        ("staff_rate_type", "TEXT DEFAULT 'hourly'"),
        ("staff_daily_rate", "REAL DEFAULT 120.0"),
        ("chef_rate_type", "TEXT DEFAULT 'hourly'"),
        ("chef_daily_rate", "REAL DEFAULT 400.0"),
        ("assistant_rate_type", "TEXT DEFAULT 'hourly'"),
        ("assistant_daily_rate", "REAL DEFAULT 120.0"),
        ("company_name", "TEXT"),
        ("company_email", "TEXT"),
        ("company_phone", "TEXT"),
        ("company_address", "TEXT"),
        ("company_vat_number", "TEXT"),
        ("company_logo_path", "TEXT"),
    ];

    for (col, def) in columns {
        if conn
            .prepare(&format!("SELECT {} FROM settings LIMIT 1", col))
            .is_err()
        {
            conn.execute(
                &format!("ALTER TABLE settings ADD COLUMN {} {}", col, def),
                [],
            )
            .ok();
        }
    }
    Ok(())
}
