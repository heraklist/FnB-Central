use rusqlite::params;
use tauri::State;

use crate::db::DbState;
use crate::models::{Recipe, RecipeIngredient};

#[tauri::command]
pub fn get_recipes(state: State<DbState>) -> Result<Vec<Recipe>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT id, name, category, servings, prep_time_minutes, notes, created_at, updated_at 
             FROM recipes ORDER BY name COLLATE NOCASE",
        )
        .map_err(|e| e.to_string())?;

    let recipes: Vec<Recipe> = stmt
        .query_map([], |row| {
            Ok(Recipe {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                category: row.get(2)?,
                servings: row.get(3)?,
                prep_time_minutes: row.get(4)?,
                notes: row.get(5)?,
                ingredients: vec![],
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // Load ingredients for each recipe
    let mut result = Vec::new();
    for mut recipe in recipes {
        recipe.ingredients = get_recipe_ingredients_internal(&conn, recipe.id.unwrap())?;
        result.push(recipe);
    }

    Ok(result)
}

fn get_recipe_ingredients_internal(
    conn: &rusqlite::Connection,
    recipe_id: i64,
) -> Result<Vec<RecipeIngredient>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT ri.id, ri.ingredient_id, i.name, ri.quantity, ri.unit
             FROM recipe_ingredients ri
             JOIN ingredients i ON i.id = ri.ingredient_id
             WHERE ri.recipe_id = ?1",
        )
        .map_err(|e| e.to_string())?;

    let ingredients = stmt
        .query_map(params![recipe_id], |row| {
            Ok(RecipeIngredient {
                id: Some(row.get(0)?),
                ingredient_id: row.get(1)?,
                ingredient_name: Some(row.get(2)?),
                quantity: row.get(3)?,
                unit: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(ingredients)
}

#[tauri::command]
pub fn get_recipe(state: State<DbState>, id: i64) -> Result<Recipe, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut recipe = conn
        .query_row(
            "SELECT id, name, category, servings, prep_time_minutes, notes, created_at, updated_at 
             FROM recipes WHERE id = ?1",
            params![id],
            |row| {
                Ok(Recipe {
                    id: Some(row.get(0)?),
                    name: row.get(1)?,
                    category: row.get(2)?,
                    servings: row.get(3)?,
                    prep_time_minutes: row.get(4)?,
                    notes: row.get(5)?,
                    ingredients: vec![],
                    created_at: row.get(6)?,
                    updated_at: row.get(7)?,
                })
            },
        )
        .map_err(|e| format!("Η συνταγή δεν βρέθηκε: {}", e))?;

    recipe.ingredients = get_recipe_ingredients_internal(&conn, id)?;

    Ok(recipe)
}

#[tauri::command]
pub fn create_recipe(state: State<DbState>, recipe: Recipe) -> Result<i64, String> {
    // Backend validation: must have at least one ingredient
    if recipe.ingredients.is_empty() {
        return Err("Η συνταγή πρέπει να έχει τουλάχιστον ένα υλικό".to_string());
    }

    let mut conn = state.0.lock().map_err(|e| e.to_string())?;

    // Start transaction for atomicity
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    tx.execute(
        "INSERT INTO recipes (name, category, servings, prep_time_minutes, notes) 
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![
            recipe.name,
            recipe.category,
            recipe.servings,
            recipe.prep_time_minutes,
            recipe.notes,
        ],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE constraint failed") {
            format!("Υπάρχει ήδη συνταγή με το όνομα '{}'", recipe.name)
        } else {
            format!("Σφάλμα δημιουργίας: {}", e)
        }
    })?;

    let recipe_id = tx.last_insert_rowid();

    // Insert ingredients
    for ing in &recipe.ingredients {
        tx.execute(
            "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) 
             VALUES (?1, ?2, ?3, ?4)",
            params![recipe_id, ing.ingredient_id, ing.quantity, ing.unit],
        )
        .map_err(|e| format!("Σφάλμα προσθήκης υλικού: {}", e))?;
    }

    // Commit transaction
    tx.commit().map_err(|e| e.to_string())?;

    Ok(recipe_id)
}

#[tauri::command]
pub fn update_recipe(state: State<DbState>, recipe: Recipe) -> Result<(), String> {
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;
    let id = recipe.id.ok_or("Λείπει το ID της συνταγής")?;

    // Start transaction for atomicity
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    tx.execute(
        "UPDATE recipes 
         SET name = ?1, category = ?2, servings = ?3, prep_time_minutes = ?4, notes = ?5
         WHERE id = ?6",
        params![
            recipe.name,
            recipe.category,
            recipe.servings,
            recipe.prep_time_minutes,
            recipe.notes,
            id,
        ],
    )
    .map_err(|e| format!("Σφάλμα ενημέρωσης: {}", e))?;

    // Differential update των recipe_ingredients
    // 1. Φέρε τα υπάρχοντα ingredients για το recipe
    {
        let mut stmt = tx
            .prepare("SELECT ingredient_id FROM recipe_ingredients WHERE recipe_id = ?1")
            .map_err(|e| e.to_string())?;
        let existing: Vec<i64> = stmt
            .query_map(params![id], |row| row.get(0))
            .map_err(|e| e.to_string())?
            .filter_map(Result::ok)
            .collect();

        let new_ids: Vec<i64> = recipe
            .ingredients
            .iter()
            .map(|ri| ri.ingredient_id)
            .collect();

        // Ingredients που πρέπει να διαγραφούν
        for &old_id in existing.iter().filter(|id| !new_ids.contains(id)) {
            tx.execute(
                "DELETE FROM recipe_ingredients WHERE recipe_id = ?1 AND ingredient_id = ?2",
                params![id, old_id],
            )
            .map_err(|e| e.to_string())?;
        }

        // Ingredients που πρέπει να προστεθούν ή να ενημερωθούν
        for ing in &recipe.ingredients {
            if existing.contains(&ing.ingredient_id) {
                // UPDATE
                tx.execute(
                    "UPDATE recipe_ingredients SET quantity = ?1, unit = ?2 WHERE recipe_id = ?3 AND ingredient_id = ?4",
                    params![ing.quantity, ing.unit, id, ing.ingredient_id],
                ).map_err(|e| e.to_string())?;
            } else {
                // INSERT
                tx.execute(
                    "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES (?1, ?2, ?3, ?4)",
                    params![id, ing.ingredient_id, ing.quantity, ing.unit],
                ).map_err(|e| e.to_string())?;
            }
        }
    }

    // Commit transaction
    tx.commit().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn delete_recipe(state: State<DbState>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // recipe_ingredients deleted via CASCADE
    let affected = conn
        .execute("DELETE FROM recipes WHERE id = ?1", params![id])
        .map_err(|e| format!("Σφάλμα διαγραφής: {}", e))?;

    if affected == 0 {
        return Err("Η συνταγή δεν βρέθηκε".to_string());
    }

    Ok(())
}

#[tauri::command]
pub fn duplicate_recipe(state: State<DbState>, recipe_id: i64) -> Result<i64, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // Get original recipe
    let (name, category, servings, prep_time, notes): (String, String, i32, i32, Option<String>) =
        conn.query_row(
            "SELECT name, category, servings, prep_time_minutes, notes FROM recipes WHERE id = ?1",
            [recipe_id],
            |row| {
                Ok((
                    row.get(0)?,
                    row.get(1)?,
                    row.get(2)?,
                    row.get(3)?,
                    row.get(4)?,
                ))
            },
        )
        .map_err(|e| format!("Συνταγή δεν βρέθηκε: {}", e))?;

    // Create new name
    let new_name = format!("{} (αντίγραφο)", name);

    // Insert new recipe
    conn.execute(
        "INSERT INTO recipes (name, category, servings, prep_time_minutes, notes) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![new_name, category, servings, prep_time, notes]
    ).map_err(|e| format!("Σφάλμα δημιουργίας: {}", e))?;

    let new_id = conn.last_insert_rowid();

    // Copy ingredients
    conn.execute(
        "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
         SELECT ?1, ingredient_id, quantity, unit FROM recipe_ingredients WHERE recipe_id = ?2",
        rusqlite::params![new_id, recipe_id],
    )
    .map_err(|e| format!("Σφάλμα αντιγραφής υλικών: {}", e))?;

    Ok(new_id)
}

#[tauri::command]
pub fn scale_recipe(
    state: State<DbState>,
    recipe_id: i64,
    new_servings: i32,
) -> Result<(), String> {
    if new_servings <= 0 {
        return Err("Οι μερίδες πρέπει να είναι > 0".to_string());
    }

    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // Get current servings
    let current_servings: i32 = conn
        .query_row(
            "SELECT servings FROM recipes WHERE id = ?1",
            [recipe_id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Συνταγή δεν βρέθηκε: {}", e))?;

    if current_servings == 0 {
        return Err("Οι τρέχουσες μερίδες είναι 0".to_string());
    }

    let scale_factor = new_servings as f64 / current_servings as f64;

    // Update recipe servings
    conn.execute(
        "UPDATE recipes SET servings = ?1 WHERE id = ?2",
        rusqlite::params![new_servings, recipe_id],
    )
    .map_err(|e| e.to_string())?;

    // Scale all ingredient quantities
    conn.execute(
        "UPDATE recipe_ingredients SET quantity = quantity * ?1 WHERE recipe_id = ?2",
        rusqlite::params![scale_factor, recipe_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}
