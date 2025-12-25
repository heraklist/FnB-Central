use rusqlite::params;
use tauri::State;

use crate::db::DbState;
use crate::models::Ingredient;

#[tauri::command]
pub fn get_ingredients(state: State<DbState>) -> Result<Vec<Ingredient>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT id, name, category, unit, price, supplier, waste_percent, notes, created_at, updated_at 
             FROM ingredients ORDER BY name COLLATE NOCASE"
        )
        .map_err(|e| e.to_string())?;

    let ingredients = stmt
        .query_map([], |row| {
            Ok(Ingredient {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                category: row.get(2)?,
                unit: row.get(3)?,
                price: row.get(4)?,
                supplier: row.get(5)?,
                waste_percent: row.get(6)?,
                notes: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(ingredients)
}

#[tauri::command]
pub fn get_ingredient(state: State<DbState>, id: i64) -> Result<Ingredient, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    conn.query_row(
        "SELECT id, name, category, unit, price, supplier, waste_percent, notes, created_at, updated_at 
         FROM ingredients WHERE id = ?1",
        params![id],
        |row| {
            Ok(Ingredient {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                category: row.get(2)?,
                unit: row.get(3)?,
                price: row.get(4)?,
                supplier: row.get(5)?,
                waste_percent: row.get(6)?,
                notes: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        },
    )
    .map_err(|e| format!("Το υλικό δεν βρέθηκε: {}", e))
}

#[tauri::command]
pub fn create_ingredient(state: State<DbState>, ingredient: Ingredient) -> Result<i64, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT INTO ingredients (name, category, unit, price, supplier, waste_percent, notes) 
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            ingredient.name,
            ingredient.category,
            ingredient.unit,
            ingredient.price,
            ingredient.supplier,
            ingredient.waste_percent,
            ingredient.notes,
        ],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE constraint failed") {
            format!("Υπάρχει ήδη υλικό με το όνομα '{}'", ingredient.name)
        } else {
            format!("Σφάλμα δημιουργίας: {}", e)
        }
    })?;

    Ok(conn.last_insert_rowid())
}

#[tauri::command]
pub fn update_ingredient(state: State<DbState>, ingredient: Ingredient) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    let id = ingredient.id.ok_or("Λείπει το ID του υλικού")?;

    // Record price history if price changed
    let old_price: f64 =
        match conn.query_row("SELECT price FROM ingredients WHERE id = ?1", [id], |row| {
            row.get(0)
        }) {
            Ok(val) => val,
            Err(rusqlite::Error::QueryReturnedNoRows) => 0.0,
            Err(e) => {
                eprintln!(
                    "Warning: Αποτυχία ανάκτησης προηγούμενης τιμής υλικού: {}",
                    e
                );
                0.0
            }
        };

    let affected = conn
        .execute(
            "UPDATE ingredients 
             SET name = ?1, category = ?2, unit = ?3, price = ?4, supplier = ?5, waste_percent = ?6, notes = ?7
             WHERE id = ?8",
            params![
                ingredient.name,
                ingredient.category,
                ingredient.unit,
                ingredient.price,
                ingredient.supplier,
                ingredient.waste_percent,
                ingredient.notes,
                id,
            ],
        )
        .map_err(|e| {
            if e.to_string().contains("UNIQUE constraint failed") {
                format!("Υπάρχει ήδη υλικό με το όνομα '{}'", ingredient.name)
            } else {
                format!("Σφάλμα ενημέρωσης: {}", e)
            }
        })?;

    if affected == 0 {
        return Err("Το υλικό δεν βρέθηκε".to_string());
    }

    // Record price change if different
    if (old_price - ingredient.price).abs() > 0.001 {
        if let Err(e) = conn.execute(
            "INSERT INTO ingredient_price_history (ingredient_id, price, notes) VALUES (?1, ?2, ?3)",
            params![id, ingredient.price, "Αυτόματη καταγραφή"]
        ) {
            eprintln!("Warning: Αποτυχία καταγραφής ιστορικού τιμών: {}", e);
        }
    }

    Ok(())
}

#[tauri::command]
pub fn delete_ingredient(state: State<DbState>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let affected = conn
        .execute("DELETE FROM ingredients WHERE id = ?1", params![id])
        .map_err(|e| {
            if e.to_string().contains("FOREIGN KEY constraint failed") {
                "Δεν μπορεί να διαγραφεί - χρησιμοποιείται σε συνταγές".to_string()
            } else {
                format!("Σφάλμα διαγραφής: {}", e)
            }
        })?;

    if affected == 0 {
        return Err("Το υλικό δεν βρέθηκε".to_string());
    }

    Ok(())
}

#[tauri::command]
pub fn search_ingredients(state: State<DbState>, query: String) -> Result<Vec<Ingredient>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let search_pattern = format!("%{}%", query);

    let mut stmt = conn
        .prepare(
            "SELECT id, name, category, unit, price, supplier, waste_percent, notes, created_at, updated_at 
             FROM ingredients 
             WHERE name LIKE ?1 OR category LIKE ?1 OR supplier LIKE ?1
             ORDER BY name COLLATE NOCASE"
        )
        .map_err(|e| e.to_string())?;

    let ingredients = stmt
        .query_map(params![search_pattern], |row| {
            Ok(Ingredient {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                category: row.get(2)?,
                unit: row.get(3)?,
                price: row.get(4)?,
                supplier: row.get(5)?,
                waste_percent: row.get(6)?,
                notes: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(ingredients)
}
