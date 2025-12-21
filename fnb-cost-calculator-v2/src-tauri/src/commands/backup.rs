use serde::{Deserialize, Serialize};
use std::fs;
use tauri::State;
use tauri_plugin_dialog::DialogExt;

use crate::db::DbState;
use crate::models::{Ingredient, Settings};

#[derive(Debug, Serialize, Deserialize)]
pub struct BackupData {
    pub version: String,
    pub exported_at: String,
    pub ingredients: Vec<Ingredient>,
    pub recipes: Vec<RecipeWithIngredients>,
    pub settings: Settings,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RecipeWithIngredients {
    pub id: Option<i64>,
    pub name: String,
    pub category: String,
    pub servings: i32,
    pub prep_time_minutes: i32,
    pub notes: Option<String>,
    pub ingredients: Vec<RecipeIngredientExport>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RecipeIngredientExport {
    pub ingredient_name: String,
    pub quantity: f64,
    pub unit: String,
}

#[allow(dead_code)]
#[tauri::command]
pub fn export_backup(state: State<DbState>) -> Result<String, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // Get all ingredients
    let mut stmt = conn.prepare(
        "SELECT id, name, category, unit, price, supplier, waste_percent, notes FROM ingredients"
    ).map_err(|e| e.to_string())?;

    let ingredients: Vec<Ingredient> = stmt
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
                created_at: None,
                updated_at: None,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // Get all recipes with ingredients
    let mut stmt = conn
        .prepare("SELECT id, name, category, servings, prep_time_minutes, notes FROM recipes")
        .map_err(|e| e.to_string())?;

    let recipe_rows: Vec<(i64, String, String, i32, i32, Option<String>)> = stmt
        .query_map([], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
            ))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut recipes = Vec::new();
    for (id, name, category, servings, prep_time, notes) in recipe_rows {
        let mut ing_stmt = conn
            .prepare(
                "SELECT i.name, ri.quantity, ri.unit 
             FROM recipe_ingredients ri 
             JOIN ingredients i ON i.id = ri.ingredient_id 
             WHERE ri.recipe_id = ?1",
            )
            .map_err(|e| e.to_string())?;

        let recipe_ings: Vec<RecipeIngredientExport> = ing_stmt
            .query_map([id], |row| {
                Ok(RecipeIngredientExport {
                    ingredient_name: row.get(0)?,
                    quantity: row.get(1)?,
                    unit: row.get(2)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        recipes.push(RecipeWithIngredients {
            id: Some(id),
            name,
            category,
            servings,
            prep_time_minutes: prep_time,
            notes,
            ingredients: recipe_ings,
        });
    }

    // Get settings
    let settings = conn.query_row(
        "SELECT COALESCE(mode, 'restaurant'), vat_rate, labour_cost_per_hour, overhead_monthly, portions_per_month, 
                packaging_per_portion, target_food_cost_percent, COALESCE(staff_hourly_rate, 15.0),
                COALESCE(transport_cost_per_km, 0.50), COALESCE(equipment_rental_default, 0.0),
                COALESCE(disposables_per_person, 1.50), COALESCE(catering_markup_percent, 30.0),
                COALESCE(chef_fee_per_hour, 50.0), COALESCE(assistant_fee_per_hour, 15.0),
                COALESCE(food_markup_percent, 20.0), fixed_costs_json,
                COALESCE(staff_rate_type, 'hourly'), COALESCE(staff_daily_rate, 120.0),
                COALESCE(chef_rate_type, 'hourly'), COALESCE(chef_daily_rate, 400.0),
                COALESCE(assistant_rate_type, 'hourly'), COALESCE(assistant_daily_rate, 120.0),
                company_name, company_email, company_phone, company_address, company_vat_number, company_logo_path
         FROM settings WHERE id = 1",
        [],
        |row| Ok(Settings {
            mode: row.get(0)?,
            vat_rate: row.get(1)?,
            labour_cost_per_hour: row.get(2)?,
            overhead_monthly: row.get(3)?,
            portions_per_month: row.get(4)?,
            packaging_per_portion: row.get(5)?,
            target_food_cost_percent: row.get(6)?,
            staff_hourly_rate: row.get(7)?,
            transport_cost_per_km: row.get(8)?,
            equipment_rental_default: row.get(9)?,
            disposables_per_person: row.get(10)?,
            catering_markup_percent: row.get(11)?,
            chef_fee_per_hour: row.get(12)?,
            assistant_fee_per_hour: row.get(13)?,
            food_markup_percent: row.get(14)?,
            fixed_costs_json: row.get(15)?,
            staff_rate_type: row.get(16)?,
            staff_daily_rate: row.get(17)?,
            chef_rate_type: row.get(18)?,
            chef_daily_rate: row.get(19)?,
            assistant_rate_type: row.get(20)?,
            assistant_daily_rate: row.get(21)?,
            company_name: row.get(22)?,
            company_email: row.get(23)?,
            company_phone: row.get(24)?,
            company_address: row.get(25)?,
            company_vat_number: row.get(26)?,
            company_logo_path: row.get(27)?,
        })
    ).map_err(|e| e.to_string())?;

    let backup = BackupData {
        version: "1.0".to_string(),
        exported_at: chrono::Utc::now().to_rfc3339(),
        ingredients,
        recipes,
        settings,
    };

    serde_json::to_string_pretty(&backup).map_err(|e| e.to_string())
}

#[allow(dead_code)]
#[tauri::command]
pub fn import_backup(state: State<DbState>, json_data: String) -> Result<String, String> {
    let backup: BackupData =
        serde_json::from_str(&json_data).map_err(|e| format!("JSON read error: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut imported_ingredients = 0;
    let mut imported_recipes = 0;

    // Import ingredients
    for ing in &backup.ingredients {
        let result = conn.execute(
            "INSERT OR REPLACE INTO ingredients (name, category, unit, price, supplier, waste_percent, notes) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            rusqlite::params![
                ing.name, ing.category, ing.unit, ing.price, ing.supplier, ing.waste_percent, ing.notes
            ]
        );
        if result.is_ok() {
            imported_ingredients += 1;
        }
    }

    // Import recipes
    for recipe in &backup.recipes {
        // Insert recipe
        let result = conn.execute(
            "INSERT OR REPLACE INTO recipes (name, category, servings, prep_time_minutes, notes) 
             VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![
                recipe.name,
                recipe.category,
                recipe.servings,
                recipe.prep_time_minutes,
                recipe.notes
            ],
        );

        if result.is_ok() {
            // Get recipe id
            let recipe_id: i64 = conn
                .query_row(
                    "SELECT id FROM recipes WHERE name = ?1",
                    [&recipe.name],
                    |row| row.get(0),
                )
                .unwrap_or(0);

            if recipe_id > 0 {
                // Delete old ingredients
                conn.execute(
                    "DELETE FROM recipe_ingredients WHERE recipe_id = ?1",
                    [recipe_id],
                )
                .ok();

                // Insert ingredients
                for ri in &recipe.ingredients {
                    // Find ingredient id by name
                    if let Ok(ing_id) = conn.query_row::<i64, _, _>(
                        "SELECT id FROM ingredients WHERE name = ?1",
                        [&ri.ingredient_name],
                        |row| row.get(0),
                    ) {
                        conn.execute(
                            "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) 
                             VALUES (?1, ?2, ?3, ?4)",
                            rusqlite::params![recipe_id, ing_id, ri.quantity, ri.unit]
                        ).ok();
                    }
                }
                imported_recipes += 1;
            }
        }
    }

    // Import settings
    conn.execute(
        "UPDATE settings SET 
            labour_cost_per_hour = ?1, overhead_monthly = ?2, portions_per_month = ?3,
            packaging_per_portion = ?4, target_food_cost_percent = ?5, vat_rate = ?6
         WHERE id = 1",
        rusqlite::params![
            backup.settings.labour_cost_per_hour,
            backup.settings.overhead_monthly,
            backup.settings.portions_per_month,
            backup.settings.packaging_per_portion,
            backup.settings.target_food_cost_percent,
            backup.settings.vat_rate
        ],
    )
    .ok();

    Ok(format!(
        "Imported {} ingredients and {} recipes",
        imported_ingredients, imported_recipes
    ))
}

#[allow(dead_code)]
#[tauri::command]
pub fn import_csv_ingredients(
    state: State<DbState>,
    csv_content: String,
) -> Result<String, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut imported = 0;
    let mut errors = Vec::new();

    // Detect delimiter
    let first_line = csv_content.lines().next().unwrap_or("");
    let delimiter = if first_line.contains(';') { ';' } else { ',' };

    let lines: Vec<&str> = csv_content.lines().collect();
    if lines.is_empty() {
        return Err("Το αρχείο είναι κενό".to_string());
    }

    // Parse header
    let headers: Vec<&str> = lines[0].split(delimiter).map(|s| s.trim()).collect();

    // Find column indices
    let name_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("όνομα")
            || h.to_lowercase().contains("onoma")
            || h.to_lowercase().contains("name")
            || h.to_lowercase().contains("υλικό")
            || h.to_lowercase().contains("yliko")
    });
    let category_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("κατηγορία")
            || h.to_lowercase().contains("katigoria")
            || h.to_lowercase().contains("category")
    });
    let price_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("τιμή")
            || h.to_lowercase().contains("timi")
            || h.to_lowercase().contains("price")
            || h.to_lowercase().contains("κόστος")
            || h.to_lowercase().contains("kostos")
    });
    let unit_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("μονάδα")
            || h.to_lowercase().contains("monada")
            || h.to_lowercase().contains("unit")
    });
    let waste_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("απώλεια")
            || h.to_lowercase().contains("apoleia")
            || h.to_lowercase().contains("waste")
    });
    let supplier_idx = headers.iter().position(|h| {
        h.to_lowercase().contains("προμηθευτής")
            || h.to_lowercase().contains("promitheutis")
            || h.to_lowercase().contains("supplier")
    });

    let name_idx = name_idx.ok_or("Δεν βρέθηκε στήλη 'Όνομα' ή 'Υλικό'")?;

    // Parse rows
    for (line_num, line) in lines.iter().skip(1).enumerate() {
        if line.trim().is_empty() {
            continue;
        }

        let cols: Vec<&str> = line.split(delimiter).map(|s| s.trim()).collect();

        if cols.len() <= name_idx {
            errors.push(format!("Line {}: Missing columns", line_num + 2));
            continue;
        }

        let name = cols[name_idx].to_string();
        if name.is_empty() {
            continue;
        }

        let category = category_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("Άλλα".to_string());
        let unit = unit_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("kg".to_string());
        let supplier = supplier_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string());

        let price: f64 = price_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.replace(',', ".").parse().unwrap_or(0.0))
            .unwrap_or(0.0);

        let waste: f64 = waste_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.replace(',', ".").replace('%', "").parse().unwrap_or(0.0))
            .unwrap_or(0.0);

        let result = conn.execute(
            "INSERT OR REPLACE INTO ingredients (name, category, unit, price, supplier, waste_percent) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            rusqlite::params![name, category, unit, price, supplier, waste]
        );

        match result {
            Ok(_) => imported += 1,
            Err(e) => errors.push(format!("Line {}: {}", line_num + 2, e)),
        }
    }

    let mut result = format!("Imported {} ingredients", imported);
    if !errors.is_empty() {
        result.push_str(&format!(
            "\n\nErrors ({}):\n{}",
            errors.len(),
            errors.join("\n")
        ));
    }

    Ok(result)
}

#[tauri::command]
pub async fn save_backup_to_file(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    // Get backup data
    let json = {
        let conn = state.0.lock().map_err(|e| e.to_string())?;

        // Get all ingredients
        let mut stmt = conn.prepare(
            "SELECT id, name, category, unit, price, supplier, waste_percent, notes FROM ingredients"
        ).map_err(|e| e.to_string())?;

        let ingredients: Vec<Ingredient> = stmt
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
                    created_at: None,
                    updated_at: None,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        // Get all recipes
        let mut stmt = conn
            .prepare("SELECT id, name, category, servings, prep_time_minutes, notes FROM recipes")
            .map_err(|e| e.to_string())?;

        let recipe_rows: Vec<(i64, String, String, i32, i32, Option<String>)> = stmt
            .query_map([], |row| {
                Ok((
                    row.get(0)?,
                    row.get(1)?,
                    row.get(2)?,
                    row.get(3)?,
                    row.get(4)?,
                    row.get(5)?,
                ))
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let mut recipes = Vec::new();
        for (id, name, category, servings, prep_time, notes) in recipe_rows {
            let mut ing_stmt = conn
                .prepare(
                    "SELECT i.name, ri.quantity, ri.unit 
                 FROM recipe_ingredients ri 
                 JOIN ingredients i ON i.id = ri.ingredient_id 
                 WHERE ri.recipe_id = ?1",
                )
                .map_err(|e| e.to_string())?;

            let recipe_ings: Vec<RecipeIngredientExport> = ing_stmt
                .query_map([id], |row| {
                    Ok(RecipeIngredientExport {
                        ingredient_name: row.get(0)?,
                        quantity: row.get(1)?,
                        unit: row.get(2)?,
                    })
                })
                .map_err(|e| e.to_string())?
                .collect::<Result<Vec<_>, _>>()
                .map_err(|e| e.to_string())?;

            recipes.push(RecipeWithIngredients {
                id: Some(id),
                name,
                category,
                servings,
                prep_time_minutes: prep_time,
                notes,
                ingredients: recipe_ings,
            });
        }

        let settings = conn.query_row(
            "SELECT COALESCE(mode, 'restaurant'), vat_rate, labour_cost_per_hour, overhead_monthly, portions_per_month, 
                    packaging_per_portion, target_food_cost_percent, COALESCE(staff_hourly_rate, 15.0),
                    COALESCE(transport_cost_per_km, 0.50), COALESCE(equipment_rental_default, 0.0),
                    COALESCE(disposables_per_person, 1.50), COALESCE(catering_markup_percent, 30.0),
                    COALESCE(chef_fee_per_hour, 50.0), COALESCE(assistant_fee_per_hour, 15.0),
                    COALESCE(food_markup_percent, 20.0), fixed_costs_json,
                    COALESCE(staff_rate_type, 'hourly'), COALESCE(staff_daily_rate, 120.0),
                    COALESCE(chef_rate_type, 'hourly'), COALESCE(chef_daily_rate, 400.0),
                    COALESCE(assistant_rate_type, 'hourly'), COALESCE(assistant_daily_rate, 120.0),
                    company_name, company_email, company_phone, company_address, company_vat_number, company_logo_path
             FROM settings WHERE id = 1",
            [],
            |row| Ok(Settings {
                mode: row.get(0)?,
                vat_rate: row.get(1)?,
                labour_cost_per_hour: row.get(2)?,
                overhead_monthly: row.get(3)?,
                portions_per_month: row.get(4)?,
                packaging_per_portion: row.get(5)?,
                target_food_cost_percent: row.get(6)?,
                staff_hourly_rate: row.get(7)?,
                transport_cost_per_km: row.get(8)?,
                equipment_rental_default: row.get(9)?,
                disposables_per_person: row.get(10)?,
                catering_markup_percent: row.get(11)?,
                chef_fee_per_hour: row.get(12)?,
                assistant_fee_per_hour: row.get(13)?,
                food_markup_percent: row.get(14)?,
                fixed_costs_json: row.get(15)?,
                staff_rate_type: row.get(16)?,
                staff_daily_rate: row.get(17)?,
                chef_rate_type: row.get(18)?,
                chef_daily_rate: row.get(19)?,
                assistant_rate_type: row.get(20)?,
                assistant_daily_rate: row.get(21)?,
                company_name: row.get(22)?,
                company_email: row.get(23)?,
                company_phone: row.get(24)?,
                company_address: row.get(25)?,
                company_vat_number: row.get(26)?,
                company_logo_path: row.get(27)?,
            })
        ).map_err(|e| e.to_string())?;

        let backup = BackupData {
            version: "1.0".to_string(),
            exported_at: chrono::Utc::now().to_rfc3339(),
            ingredients,
            recipes,
            settings,
        };

        serde_json::to_string_pretty(&backup).map_err(|e| e.to_string())?
    };

    // Show save dialog
    let file_path = app
        .dialog()
        .file()
        .set_title("Save Backup")
        .set_file_name(format!(
            "fnb-backup-{}.json",
            chrono::Local::now().format("%Y-%m-%d")
        ))
        .add_filter("JSON Files", &["json"])
        .blocking_save_file();

    match file_path {
        Some(path) => {
            let path_buf = path.as_path().expect("Invalid path");
            fs::write(path_buf, json).map_err(|e| format!("Write error: {}", e))?;
            Ok(format!("Backup saved: {}", path_buf.to_string_lossy()))
        }
        None => Err("Cancelled".to_string()),
    }
}

#[tauri::command]
pub async fn load_backup_from_file(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    // Show open dialog
    let file_path = app
        .dialog()
        .file()
        .set_title("Open Backup")
        .add_filter("JSON Files", &["json"])
        .blocking_pick_file();

    let path = match file_path {
        Some(p) => p.as_path().expect("Invalid path").to_path_buf(),
        None => return Err("Cancelled".to_string()),
    };

    // Read file
    let json_data = fs::read_to_string(&path).map_err(|e| format!("Σφάλμα ανάγνωσης: {}", e))?;

    // Parse and import
    let backup: BackupData =
        serde_json::from_str(&json_data).map_err(|e| format!("Σφάλμα JSON: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut imported_ingredients = 0;
    let mut imported_recipes = 0;

    // Import ingredients
    for ing in &backup.ingredients {
        if conn.execute(
            "INSERT OR REPLACE INTO ingredients (name, category, unit, price, supplier, waste_percent, notes) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            rusqlite::params![ing.name, ing.category, ing.unit, ing.price, ing.supplier, ing.waste_percent, ing.notes]
        ).is_ok() {
            imported_ingredients += 1;
        }
    }

    // Import recipes
    for recipe in &backup.recipes {
        if conn
            .execute(
                "INSERT OR REPLACE INTO recipes (name, category, servings, prep_time_minutes, notes)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                rusqlite::params![recipe.name, recipe.category, recipe.servings, recipe.prep_time_minutes, recipe.notes],
            )
            .is_ok()
        {
            if let Ok(recipe_id) = conn.query_row::<i64, _, _>(
                "SELECT id FROM recipes WHERE name = ?1", [&recipe.name], |row| row.get(0)
            ) {
                conn.execute("DELETE FROM recipe_ingredients WHERE recipe_id = ?1", [recipe_id]).ok();

                for ri in &recipe.ingredients {
                    if let Ok(ing_id) = conn.query_row::<i64, _, _>(
                        "SELECT id FROM ingredients WHERE name = ?1", [&ri.ingredient_name], |row| row.get(0)
                    ) {
                        conn.execute(
                            "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES (?1, ?2, ?3, ?4)",
                            rusqlite::params![recipe_id, ing_id, ri.quantity, ri.unit]
                        ).ok();
                    }
                }
                imported_recipes += 1;
            }
        }
    }

    // Import settings
    conn.execute(
        "UPDATE settings SET labour_cost_per_hour=?1, overhead_monthly=?2, portions_per_month=?3,
         packaging_per_portion=?4, target_food_cost_percent=?5, vat_rate=?6 WHERE id=1",
        rusqlite::params![
            backup.settings.labour_cost_per_hour,
            backup.settings.overhead_monthly,
            backup.settings.portions_per_month,
            backup.settings.packaging_per_portion,
            backup.settings.target_food_cost_percent,
            backup.settings.vat_rate
        ],
    )
    .ok();

    Ok(format!(
        "Εισήχθησαν {} υλικά και {} συνταγές",
        imported_ingredients, imported_recipes
    ))
}

#[allow(dead_code)]
#[tauri::command]
pub async fn load_csv_from_file(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    // Show open dialog
    let file_path = app
        .dialog()
        .file()
        .set_title("Επιλογή CSV Υλικών")
        .add_filter("CSV Files", &["csv", "txt"])
        .blocking_pick_file();

    let path = match file_path {
        Some(p) => p.as_path().expect("Invalid path").to_path_buf(),
        None => return Err("Ακυρώθηκε".to_string()),
    };

    // Read file
    let csv_content = fs::read_to_string(&path).map_err(|e| format!("Σφάλμα ανάγνωσης: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut imported = 0;
    let mut errors = Vec::new();

    let first_line = csv_content.lines().next().unwrap_or("");
    let delimiter = if first_line.contains(';') { ';' } else { ',' };

    let lines: Vec<&str> = csv_content.lines().collect();
    if lines.is_empty() {
        return Err("Το αρχείο είναι κενό".to_string());
    }

    let headers: Vec<String> = lines[0]
        .split(delimiter)
        .map(|s| s.trim().to_lowercase())
        .collect();

    // Find columns - flexible matching
    let name_idx = headers.iter().position(|h| {
        h.contains("όνομα")
            || h.contains("ονομα")
            || h.contains("name")
            || h.contains("υλικό")
            || h.contains("υλικο")
            || h.contains("ingredient")
    });
    let category_idx = headers
        .iter()
        .position(|h| h.contains("κατηγορία") || h.contains("κατηγορια") || h.contains("category"));
    let price_idx = headers.iter().position(|h| {
        h.contains("τιμή")
            || h.contains("τιμη")
            || h.contains("price")
            || h.contains("κόστος")
            || h.contains("κοστος")
            || h.contains("cost")
    });
    let unit_idx = headers
        .iter()
        .position(|h| h.contains("μονάδα") || h.contains("μοναδα") || h.contains("unit"));
    let waste_idx = headers.iter().position(|h| {
        h.contains("απώλεια") || h.contains("απωλεια") || h.contains("waste") || h.contains("loss")
    });
    let supplier_idx = headers.iter().position(|h| {
        h.contains("προμηθευτής") || h.contains("προμηθευτης") || h.contains("supplier")
    });
    let name_idx = name_idx.ok_or("Δεν βρέθηκε στήλη με όνομα υλικού (Όνομα, Υλικό, Name, κλπ)")?;

    for (line_num, line) in lines.iter().skip(1).enumerate() {
        if line.trim().is_empty() {
            continue;
        }

        let cols: Vec<&str> = line.split(delimiter).map(|s| s.trim()).collect();

        if cols.len() <= name_idx {
            continue;
        }

        let name = cols[name_idx].to_string();
        if name.is_empty() {
            continue;
        }

        let category = category_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("Άλλα".to_string());
        let unit = unit_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("kg".to_string());
        let supplier = supplier_idx.and_then(|i| cols.get(i)).and_then(|s| {
            if s.is_empty() {
                None
            } else {
                Some(s.to_string())
            }
        });

        let price: f64 = price_idx
            .and_then(|i| cols.get(i))
            .map(|s| {
                s.replace(',', ".")
                    .replace('€', "")
                    .trim()
                    .parse()
                    .unwrap_or(0.0)
            })
            .unwrap_or(0.0);

        let waste: f64 = waste_idx
            .and_then(|i| cols.get(i))
            .map(|s| {
                s.replace(',', ".")
                    .replace('%', "")
                    .trim()
                    .parse()
                    .unwrap_or(0.0)
            })
            .unwrap_or(0.0);

        match conn.execute(
            "INSERT OR REPLACE INTO ingredients (name, category, unit, price, supplier, waste_percent) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            rusqlite::params![name, category, unit, price, supplier, waste]
        ) {
            Ok(_) => imported += 1,
            Err(e) => errors.push(format!("Γραμμή {}: {}", line_num + 2, e)),
        }
    }

    let mut result = format!("✅ Imported {} ingredients", imported);
    if !errors.is_empty() {
        result.push_str(&format!(
            "\n\n⚠️ Errors ({}):\n{}",
            errors.len(),
            errors.join("\n")
        ));
    }

    Ok(result)
}

// ============ F&B RECIPE MANAGER PRO IMPORT ============

fn import_costing_csv(conn: &rusqlite::Connection, content: &str) -> Result<String, String> {
    // Remove BOM if present
    let content = content.trim_start_matches('\u{feff}');

    let delimiter = if content.contains(';') { ';' } else { ',' };
    let lines: Vec<&str> = content.lines().collect();

    if lines.is_empty() {
        return Err("Το αρχείο είναι κενό".to_string());
    }

    // Parse header section
    let mut recipe_name = String::new();
    let mut servings = 1;
    let mut data_start = 0;

    for (i, line) in lines.iter().enumerate() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }

        let parts: Vec<&str> = line.split(delimiter).collect();
        if parts.len() >= 2 {
            let key = parts[0].trim();
            let value = parts[1].trim();

            if key == "Συνταγή" {
                recipe_name = value.to_string();
            } else if key == "Μερίδες" {
                servings = value.replace(',', ".").parse().unwrap_or(1);
            }
        }

        // Check if this is the header row of the data table
        let first_col = parts
            .first()
            .map(|s| s.trim().to_lowercase())
            .unwrap_or_default();
        if first_col == "υλικό" || first_col.contains("υλικό") {
            data_start = i;
            break;
        }
    }

    if recipe_name.is_empty() {
        return Err("Δεν βρέθηκε όνομα συνταγής (Συνταγή;Όνομα)".to_string());
    }

    if data_start == 0 {
        return Err("Δεν βρέθηκε η γραμμή headers (Υλικό;Κατηγορία;...)".to_string());
    }

    // Parse headers
    let headers: Vec<String> = lines[data_start]
        .split(delimiter)
        .map(|s| s.trim().to_lowercase())
        .collect();

    // Find column indices based on actual headers
    let name_idx = headers.iter().position(|h| h == "υλικό");
    let cat_idx = headers.iter().position(|h| h == "κατηγορία");
    let qty_idx = headers.iter().position(|h| h == "ποσότητα");
    let unit_idx = headers.iter().position(|h| h == "μονάδα");
    let yield_idx = headers.iter().position(|h| h.contains("απόδοση"));
    let price_idx = headers
        .iter()
        .position(|h| h.contains("τιμή") && h.contains("αγορ"));

    let name_idx = name_idx.ok_or("Δεν βρέθηκε στήλη 'Υλικό'")?;

    // Create or update recipe
    conn.execute(
        "INSERT OR REPLACE INTO recipes (name, category, servings, prep_time_minutes, notes) 
         VALUES (?1, 'Άλλο', ?2, 0, NULL)",
        rusqlite::params![recipe_name, servings],
    )
    .map_err(|e| format!("Σφάλμα δημιουργίας συνταγής: {}", e))?;

    let recipe_id = conn
        .query_row::<i64, _, _>(
            "SELECT id FROM recipes WHERE name = ?1",
            [&recipe_name],
            |row| row.get(0),
        )
        .map_err(|e| format!("Δεν βρέθηκε η συνταγή: {}", e))?;

    // Clear existing recipe ingredients
    conn.execute(
        "DELETE FROM recipe_ingredients WHERE recipe_id = ?1",
        [recipe_id],
    )
    .map_err(|e| e.to_string())?;

    let mut imported_ingredients = 0;
    let mut recipe_ingredients_added = 0;

    // Parse data rows (skip header row)
    for line in lines.iter().skip(data_start + 1) {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }

        let cols: Vec<&str> = line.split(delimiter).map(|s| s.trim()).collect();

        // Skip if not enough columns
        if cols.len() <= name_idx {
            continue;
        }

        let name = cols[name_idx].to_string();
        if name.is_empty() {
            continue;
        }

        // Get values with defaults
        let category = cat_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or_else(|| "Άλλα".to_string());

        let unit = unit_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or_else(|| "g".to_string());

        let qty: f64 = qty_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.replace(',', ".").parse().unwrap_or(0.0))
            .unwrap_or(0.0);

        let yield_pct: f64 = yield_idx
            .and_then(|i| cols.get(i))
            .map(|s| {
                s.replace(',', ".")
                    .replace('%', "")
                    .parse()
                    .unwrap_or(100.0)
            })
            .unwrap_or(100.0);

        let price: f64 = price_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.replace(',', ".").parse().unwrap_or(0.0))
            .unwrap_or(0.0);

        // Convert yield to waste: waste = 100 - yield
        let waste_percent = 100.0 - yield_pct;

        // Στο F&B Recipe Manager Pro οι τιμές είναι ΠΑΝΤΑ ανά kg ή L
        let stored_unit = match unit.as_str() {
            "g" => "kg".to_string(),
            "ml" => "L".to_string(),
            _ => unit.clone(),
        };

        // Insert or update ingredient
        conn.execute(
            "INSERT OR IGNORE INTO ingredients (name, category, unit, price, waste_percent) 
             VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![name, category, stored_unit, price, waste_percent],
        )
        .ok();

        // Update existing ingredient with new price/waste
        conn.execute(
            "UPDATE ingredients SET price = ?1, waste_percent = ?2, category = ?3, unit = ?4 WHERE name = ?5",
            rusqlite::params![price, waste_percent, category, stored_unit, name]
        ).ok();

        imported_ingredients += 1;

        // Get ingredient ID and add to recipe
        if let Ok(ing_id) = conn.query_row::<i64, _, _>(
            "SELECT id FROM ingredients WHERE name = ?1",
            [&name],
            |row| row.get(0),
        ) {
            conn.execute(
                "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) 
                 VALUES (?1, ?2, ?3, ?4)",
                rusqlite::params![recipe_id, ing_id, qty, unit],
            )
            .ok();
            recipe_ingredients_added += 1;
        }
    }

    Ok(format!(
        "✅ Συνταγή '{}' ({} μερίδες)\n   {} υλικά εισήχθησαν\n   {} υλικά προστέθηκαν στη συνταγή",
        recipe_name, servings, imported_ingredients, recipe_ingredients_added
    ))
}

#[tauri::command]
pub async fn load_fnb_recipe_manager_json(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    let file_path = app
        .dialog()
        .file()
        .set_title("Import από F&B Recipe Manager Pro (JSON)")
        .add_filter("JSON Files", &["json"])
        .blocking_pick_file();

    let path = match file_path {
        Some(p) => p.as_path().expect("Invalid path").to_path_buf(),
        None => return Err("Ακυρώθηκε".to_string()),
    };

    let json_data = fs::read_to_string(&path).map_err(|e| format!("Σφάλμα ανάγνωσης: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // Parse F&B Recipe Manager Pro format
    let recipes: Vec<serde_json::Value> =
        serde_json::from_str(&json_data).map_err(|e| format!("Μη έγκυρο JSON: {}", e))?;

    let mut imported_recipes = 0;
    let mut imported_ingredients = 0;
    let mut linked_ingredients = 0;

    for recipe_json in recipes.iter() {
        // Get recipe name
        let recipe_name = recipe_json
            .get("name")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string())
            .unwrap_or_else(|| "Unnamed Recipe".to_string());

        // Get servings (portionCount in F&B format)
        let servings = recipe_json
            .get("portionCount")
            .and_then(|v| v.as_i64())
            .unwrap_or(1) as i32;

        // Get notes
        let notes = recipe_json
            .get("notes")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());

        // Get target percent and vat for settings update
        if let Some(target) = recipe_json.get("targetPercent").and_then(|v| v.as_str()) {
            if let Ok(target_val) = target.parse::<f64>() {
                conn.execute(
                    "UPDATE settings SET target_food_cost_percent = ?1 WHERE id = 1",
                    [target_val],
                )
                .ok();
            }
        }
        if let Some(vat) = recipe_json.get("vatRate").and_then(|v| v.as_str()) {
            if let Ok(vat_val) = vat.parse::<f64>() {
                conn.execute("UPDATE settings SET vat_rate = ?1 WHERE id = 1", [vat_val])
                    .ok();
            }
        }

        // Insert recipe
        if conn.execute(
            "INSERT OR REPLACE INTO recipes (name, category, servings, prep_time_minutes, notes) 
             VALUES (?1, 'Άλλο', ?2, 0, ?3)",
            rusqlite::params![recipe_name, servings, notes]
        ).is_err() {
            continue;
        }

        // Get recipe ID
        let recipe_id = match conn.query_row::<i64, _, _>(
            "SELECT id FROM recipes WHERE name = ?1",
            [&recipe_name],
            |row| row.get(0),
        ) {
            Ok(id) => id,
            Err(_) => continue,
        };

        // Clear existing recipe ingredients
        conn.execute(
            "DELETE FROM recipe_ingredients WHERE recipe_id = ?1",
            [recipe_id],
        )
        .ok();

        // Process ingredients array
        if let Some(ingredients_array) = recipe_json.get("ingredients").and_then(|v| v.as_array()) {
            for ing_json in ingredients_array {
                // Get ingredient data
                let ing_name = match ing_json.get("name").and_then(|v| v.as_str()) {
                    Some(n) => n.to_string(),
                    None => continue,
                };

                let ing_category = ing_json
                    .get("category")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Άλλα")
                    .to_string();

                let qty = ing_json.get("qty").and_then(|v| v.as_f64()).unwrap_or(0.0);

                let unit = ing_json
                    .get("unit")
                    .and_then(|v| v.as_str())
                    .unwrap_or("g")
                    .to_string();

                let price = ing_json
                    .get("price")
                    .and_then(|v| v.as_f64())
                    .unwrap_or(0.0);

                // yield in F&B format (100 = no waste, 90 = 10% waste)
                let yield_pct = ing_json
                    .get("yield")
                    .and_then(|v| v.as_f64())
                    .unwrap_or(100.0);
                let waste_percent = 100.0 - yield_pct;

                // Convert unit for storage (prices are per kg/L in F&B format)
                let stored_unit = match unit.as_str() {
                    "g" => "kg".to_string(),
                    "ml" => "L".to_string(),
                    _ => unit.clone(),
                };

                // Insert or update ingredient
                conn.execute(
                    "INSERT OR IGNORE INTO ingredients (name, category, unit, price, waste_percent) 
                     VALUES (?1, ?2, ?3, ?4, ?5)",
                    rusqlite::params![ing_name, ing_category, stored_unit, price, waste_percent]
                ).ok();

                // Update if exists (to get latest price)
                conn.execute(
                    "UPDATE ingredients SET price = ?1, waste_percent = ?2, category = ?3, unit = ?4 
                     WHERE name = ?5",
                    rusqlite::params![price, waste_percent, ing_category, stored_unit, ing_name]
                ).ok();

                imported_ingredients += 1;

                // Get ingredient ID and link to recipe
                if let Ok(ing_id) = conn.query_row::<i64, _, _>(
                    "SELECT id FROM ingredients WHERE name = ?1",
                    [&ing_name],
                    |row| row.get(0),
                ) {
                    // Insert recipe_ingredient link (keep original unit for quantity)
                    if conn.execute(
                        "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) 
                         VALUES (?1, ?2, ?3, ?4)",
                        rusqlite::params![recipe_id, ing_id, qty, unit]
                    ).is_ok() {
                        linked_ingredients += 1;
                    }
                }
            }
        }

        imported_recipes += 1;
    }

    Ok(format!(
        "✅ F&B Recipe Manager Import:\n   {} συνταγές\n   {} υλικά\n   {} συνδέσεις υλικών-συνταγών",
        imported_recipes, imported_ingredients, linked_ingredients
    ))
}

#[tauri::command]
pub async fn load_fnb_recipe_manager_csv(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    let file_path = app
        .dialog()
        .file()
        .set_title("Import Costing CSV από F&B Recipe Manager Pro")
        .add_filter("CSV Files", &["csv", "txt"])
        .blocking_pick_file();

    let path = match file_path {
        Some(p) => p.as_path().expect("Invalid path").to_path_buf(),
        None => return Err("Ακυρώθηκε".to_string()),
    };

    let content = fs::read_to_string(&path).map_err(|e| format!("Σφάλμα ανάγνωσης: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    import_costing_csv(&conn, &content)
}

#[tauri::command]
pub async fn load_simple_csv(
    app: tauri::AppHandle,
    state: State<'_, DbState>,
) -> Result<String, String> {
    let file_path = app
        .dialog()
        .file()
        .set_title("Import Υλικών από CSV")
        .add_filter("CSV Files", &["csv", "txt"])
        .blocking_pick_file();

    let path = match file_path {
        Some(p) => p.as_path().expect("Invalid path").to_path_buf(),
        None => return Err("Ακυρώθηκε".to_string()),
    };

    let content = fs::read_to_string(&path).map_err(|e| format!("Σφάλμα ανάγνωσης: {}", e))?;

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut imported = 0;
    let mut errors = Vec::new();

    let first_line = content.lines().next().unwrap_or("");
    let delimiter = if first_line.contains(';') { ';' } else { ',' };

    let lines: Vec<&str> = content.lines().collect();
    if lines.is_empty() {
        return Err("Το αρχείο είναι κενό".to_string());
    }

    let headers: Vec<String> = lines[0]
        .split(delimiter)
        .map(|s| s.trim().to_lowercase())
        .collect();

    // Find columns - flexible matching
    let name_idx = headers.iter().position(|h| {
        h.contains("όνομα")
            || h.contains("ονομα")
            || h.contains("name")
            || h.contains("υλικό")
            || h.contains("υλικο")
            || h.contains("ingredient")
    });
    let category_idx = headers
        .iter()
        .position(|h| h.contains("κατηγορία") || h.contains("κατηγορια") || h.contains("category"));
    let price_idx = headers.iter().position(|h| {
        h.contains("τιμή")
            || h.contains("τιμη")
            || h.contains("price")
            || h.contains("κόστος")
            || h.contains("κοστος")
            || h.contains("cost")
    });
    let unit_idx = headers
        .iter()
        .position(|h| h.contains("μονάδα") || h.contains("μοναδα") || h.contains("unit"));
    let waste_idx = headers.iter().position(|h| {
        h.contains("απώλεια") || h.contains("απωλεια") || h.contains("waste") || h.contains("loss")
    });
    let supplier_idx = headers.iter().position(|h| {
        h.contains("προμηθευτής") || h.contains("προμηθευτης") || h.contains("supplier")
    });

    let name_idx = name_idx.ok_or("Δεν βρέθηκε στήλη με όνομα υλικού (Όνομα, Υλικό, Name, κλπ)")?;

    for (line_num, line) in lines.iter().skip(1).enumerate() {
        if line.trim().is_empty() {
            continue;
        }

        let cols: Vec<&str> = line.split(delimiter).map(|s| s.trim()).collect();

        if cols.len() <= name_idx {
            continue;
        }

        let name = cols[name_idx].to_string();
        if name.is_empty() {
            continue;
        }

        let category = category_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("Άλλα".to_string());
        let unit = unit_idx
            .and_then(|i| cols.get(i))
            .map(|s| s.to_string())
            .unwrap_or("kg".to_string());
        let supplier = supplier_idx.and_then(|i| cols.get(i)).and_then(|s| {
            if s.is_empty() {
                None
            } else {
                Some(s.to_string())
            }
        });

        let price: f64 = price_idx
            .and_then(|i| cols.get(i))
            .map(|s| {
                s.replace(',', ".")
                    .replace('€', "")
                    .trim()
                    .parse()
                    .unwrap_or(0.0)
            })
            .unwrap_or(0.0);

        let waste: f64 = waste_idx
            .and_then(|i| cols.get(i))
            .map(|s| {
                s.replace(',', ".")
                    .replace('%', "")
                    .trim()
                    .parse()
                    .unwrap_or(0.0)
            })
            .unwrap_or(0.0);

        match conn.execute(
            "INSERT OR REPLACE INTO ingredients (name, category, unit, price, supplier, waste_percent) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            rusqlite::params![name, category, unit, price, supplier, waste]
        ) {
            Ok(_) => imported += 1,
            Err(e) => errors.push(format!("Γραμμή {}: {}", line_num + 2, e)),
        }
    }

    let mut result = format!("✅ Εισήχθησαν {} υλικά", imported);
    if !errors.is_empty() {
        result.push_str(&format!(
            "\n\n⚠️ Σφάλματα ({}):\n{}",
            errors.len(),
            errors.join("\n")
        ));
    }

    Ok(result)
}
