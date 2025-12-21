use crate::db::DbState;
use crate::models::PriceHistory;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::State;

#[tauri::command]
pub fn get_price_history(
    state: State<DbState>,
    ingredient_id: i64,
) -> Result<Vec<PriceHistory>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT id, ingredient_id, price, recorded_at, notes 
         FROM ingredient_price_history 
         WHERE ingredient_id = ?1 
         ORDER BY recorded_at DESC 
         LIMIT 50",
        )
        .map_err(|e| e.to_string())?;

    let history = stmt
        .query_map([ingredient_id], |row| {
            Ok(PriceHistory {
                id: row.get(0)?,
                ingredient_id: row.get(1)?,
                price: row.get(2)?,
                recorded_at: row.get(3)?,
                notes: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(history)
}

#[tauri::command]
pub fn add_price_history(
    state: State<DbState>,
    ingredient_id: i64,
    price: f64,
    notes: Option<String>,
) -> Result<i64, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT INTO ingredient_price_history (ingredient_id, price, notes) VALUES (?1, ?2, ?3)",
        params![ingredient_id, price, notes],
    )
    .map_err(|e| format!("Σφάλμα καταγραφής τιμής: {}", e))?;

    Ok(conn.last_insert_rowid())
}

#[tauri::command]
pub fn get_price_stats(state: State<DbState>, ingredient_id: i64) -> Result<PriceStats, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let stats: PriceStats = conn.query_row(
        "SELECT 
            MIN(price) as min_price,
            MAX(price) as max_price,
            AVG(price) as avg_price,
            COUNT(*) as record_count,
            (SELECT price FROM ingredient_price_history WHERE ingredient_id = ?1 ORDER BY recorded_at DESC LIMIT 1) as current_price,
            (SELECT price FROM ingredient_price_history WHERE ingredient_id = ?1 ORDER BY recorded_at DESC LIMIT 1 OFFSET 1) as previous_price
         FROM ingredient_price_history 
         WHERE ingredient_id = ?1",
        [ingredient_id],
        |row| {
            Ok(PriceStats {
                min_price: row.get(0).unwrap_or(0.0),
                max_price: row.get(1).unwrap_or(0.0),
                avg_price: row.get(2).unwrap_or(0.0),
                record_count: row.get(3).unwrap_or(0),
                current_price: row.get(4).unwrap_or(0.0),
                previous_price: row.get(5).ok(),
            })
        }
    ).unwrap_or(PriceStats::default());

    Ok(stats)
}

#[derive(Debug, Serialize, Deserialize, Default)]
pub struct PriceStats {
    pub min_price: f64,
    pub max_price: f64,
    pub avg_price: f64,
    pub record_count: i32,
    pub current_price: f64,
    pub previous_price: Option<f64>,
}
