use rusqlite::{Connection, Result};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

pub struct DbState(pub Mutex<Connection>);

pub fn get_db_path(app: &AppHandle) -> PathBuf {
    let app_dir = app
        .path()
        .app_data_dir()
        .expect("Failed to get app data dir");
    fs::create_dir_all(&app_dir).ok();
    app_dir.join("fnb_cost.db")
}

pub fn init_database(app: &AppHandle) -> Result<Connection> {
    let db_path = get_db_path(app);
    let conn = Connection::open(&db_path)?;
    
    // Enable foreign keys
    conn.execute_batch("PRAGMA foreign_keys = ON;")?;
    
    // Run migrations
    let schema = include_str!("../../migrations/001_init.sql");
    conn.execute_batch(schema)?;
    
    // Run events migration
    let events_sql = include_str!("../../migrations/003_events.sql");
    conn.execute_batch(events_sql).ok();

    // Run 004_price_history migration
    conn.execute_batch(include_str!("../../migrations/004_price_history.sql"))
        .map_err(|e| format!("Failed to run price history migration: {}", e)).ok();

    // Run 005_indexes migration
    conn.execute_batch(include_str!("../../migrations/005_indexes.sql"))
        .map_err(|e| format!("Failed to run indexes migration: {}", e)).ok();

    // Check and add new columns
    let columns_to_add = vec![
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
        ("company_name", "TEXT DEFAULT 'My Company'"),
        ("company_email", "TEXT"),
        ("company_phone", "TEXT"),
        ("company_address", "TEXT"),
        ("company_vat_number", "TEXT"),
        ("company_logo_path", "TEXT"),
    ];
    
    for (col_name, col_def) in columns_to_add {
        let check_sql = format!("SELECT {} FROM settings LIMIT 1", col_name);
        if conn.prepare(&check_sql).is_err() {
            let alter_sql = format!("ALTER TABLE settings ADD COLUMN {} {}", col_name, col_def);
            conn.execute(&alter_sql, []).ok();
        }
    }
    
    Ok(conn)
}
