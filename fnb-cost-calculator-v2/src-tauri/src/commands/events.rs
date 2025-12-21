use printpdf::*;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::fs::File;
use std::io::BufWriter;
use tauri::State;
use tauri_plugin_dialog::DialogExt;

use crate::db::DbState;
use crate::models::{Event, EventRecipe};

#[tauri::command]
pub fn get_events(state: State<DbState>) -> Result<Vec<Event>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT id, name, client_name, client_email, client_phone, event_date, event_location,
                guests, pricing_mode, staff_count, staff_hours, include_staff_in_price,
                transport_km, equipment_cost, equipment_notes, notes, status, created_at, updated_at
         FROM events ORDER BY event_date DESC, created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let events: Vec<Event> = stmt
        .query_map([], |row| {
            Ok(Event {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                client_name: row.get(2)?,
                client_email: row.get(3)?,
                client_phone: row.get(4)?,
                event_date: row.get(5)?,
                event_location: row.get(6)?,
                guests: row.get(7)?,
                pricing_mode: row.get(8)?,
                staff_count: row.get(9)?,
                staff_hours: row.get(10)?,
                include_staff_in_price: row.get::<_, i32>(11)? == 1,
                transport_km: row.get(12)?,
                equipment_cost: row.get(13)?,
                equipment_notes: row.get(14)?,
                notes: row.get(15)?,
                status: row.get(16)?,
                created_at: row.get(17)?,
                updated_at: row.get(18)?,
                recipes: vec![],
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // Load recipes for each event
    let mut result = Vec::new();
    for mut event in events {
        let mut recipe_stmt = conn
            .prepare(
                "SELECT er.id, er.event_id, er.recipe_id, r.name, er.servings, er.price_override
             FROM event_recipes er
             JOIN recipes r ON r.id = er.recipe_id
             WHERE er.event_id = ?1",
            )
            .map_err(|e| e.to_string())?;

        event.recipes = recipe_stmt
            .query_map([event.id.unwrap()], |row| {
                Ok(EventRecipe {
                    id: Some(row.get(0)?),
                    event_id: Some(row.get(1)?),
                    recipe_id: row.get(2)?,
                    recipe_name: Some(row.get(3)?),
                    servings: row.get(4)?,
                    price_override: row.get(5)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        result.push(event);
    }

    Ok(result)
}

#[tauri::command]
pub fn get_event(state: State<DbState>, event_id: i64) -> Result<Event, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    let mut event: Event = conn
        .query_row(
            "SELECT id, name, client_name, client_email, client_phone, event_date, event_location,
                guests, pricing_mode, staff_count, staff_hours, include_staff_in_price,
                transport_km, equipment_cost, equipment_notes, notes, status, created_at, updated_at
         FROM events WHERE id = ?1",
            [event_id],
            |row| {
                Ok(Event {
                    id: Some(row.get(0)?),
                    name: row.get(1)?,
                    client_name: row.get(2)?,
                    client_email: row.get(3)?,
                    client_phone: row.get(4)?,
                    event_date: row.get(5)?,
                    event_location: row.get(6)?,
                    guests: row.get(7)?,
                    pricing_mode: row.get(8)?,
                    staff_count: row.get(9)?,
                    staff_hours: row.get(10)?,
                    include_staff_in_price: row.get::<_, i32>(11)? == 1,
                    transport_km: row.get(12)?,
                    equipment_cost: row.get(13)?,
                    equipment_notes: row.get(14)?,
                    notes: row.get(15)?,
                    status: row.get(16)?,
                    created_at: row.get(17)?,
                    updated_at: row.get(18)?,
                    recipes: vec![],
                })
            },
        )
        .map_err(|e| format!("Event not found: {}", e))?;

    // Load recipes
    let mut recipe_stmt = conn
        .prepare(
            "SELECT er.id, er.event_id, er.recipe_id, r.name, er.servings, er.price_override
         FROM event_recipes er
         JOIN recipes r ON r.id = er.recipe_id
         WHERE er.event_id = ?1",
        )
        .map_err(|e| e.to_string())?;

    event.recipes = recipe_stmt
        .query_map([event_id], |row| {
            Ok(EventRecipe {
                id: Some(row.get(0)?),
                event_id: Some(row.get(1)?),
                recipe_id: row.get(2)?,
                recipe_name: Some(row.get(3)?),
                servings: row.get(4)?,
                price_override: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(event)
}

#[tauri::command]
pub fn create_event(state: State<DbState>, event: Event) -> Result<i64, String> {
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;

    // Start transaction for atomicity
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    tx.execute(
        "INSERT INTO events (name, client_name, client_email, client_phone, event_date, event_location,
                            guests, pricing_mode, staff_count, staff_hours, include_staff_in_price,
                            transport_km, equipment_cost, equipment_notes, notes, status)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
        params![
            event.name, event.client_name, event.client_email, event.client_phone,
            event.event_date, event.event_location, event.guests, event.pricing_mode,
            event.staff_count, event.staff_hours, event.include_staff_in_price as i32,
            event.transport_km, event.equipment_cost, event.equipment_notes, event.notes, event.status
        ]
    ).map_err(|e| format!("Failed to create event: {}", e))?;

    let event_id = tx.last_insert_rowid();

    // Insert recipes
    for recipe in &event.recipes {
        tx.execute(
            "INSERT INTO event_recipes (event_id, recipe_id, servings, price_override)
             VALUES (?1, ?2, ?3, ?4)",
            params![
                event_id,
                recipe.recipe_id,
                recipe.servings,
                recipe.price_override
            ],
        )
        .map_err(|e| format!("Failed to add recipe: {}", e))?;
    }

    // Commit transaction
    tx.commit().map_err(|e| e.to_string())?;

    Ok(event_id)
}

#[tauri::command]
pub fn update_event(state: State<DbState>, event: Event) -> Result<(), String> {
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;
    let event_id = event.id.ok_or("Event ID required")?;

    // Start transaction for atomicity
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    tx.execute(
        "UPDATE events SET name=?1, client_name=?2, client_email=?3, client_phone=?4,
                          event_date=?5, event_location=?6, guests=?7, pricing_mode=?8,
                          staff_count=?9, staff_hours=?10, include_staff_in_price=?11,
                          transport_km=?12, equipment_cost=?13, equipment_notes=?14,
                          notes=?15, status=?16, updated_at=CURRENT_TIMESTAMP
         WHERE id=?17",
        params![
            event.name,
            event.client_name,
            event.client_email,
            event.client_phone,
            event.event_date,
            event.event_location,
            event.guests,
            event.pricing_mode,
            event.staff_count,
            event.staff_hours,
            event.include_staff_in_price as i32,
            event.transport_km,
            event.equipment_cost,
            event.equipment_notes,
            event.notes,
            event.status,
            event_id
        ],
    )
    .map_err(|e| e.to_string())?;

    // Update recipes - delete and re-insert
    tx.execute("DELETE FROM event_recipes WHERE event_id = ?1", [event_id])
        .map_err(|e| e.to_string())?;

    for recipe in &event.recipes {
        tx.execute(
            "INSERT INTO event_recipes (event_id, recipe_id, servings, price_override)
             VALUES (?1, ?2, ?3, ?4)",
            params![
                event_id,
                recipe.recipe_id,
                recipe.servings,
                recipe.price_override
            ],
        )
        .map_err(|e| format!("Failed to add recipe: {}", e))?;
    }

    // Commit transaction
    tx.commit().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn delete_event(state: State<DbState>, event_id: i64) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    conn.execute("DELETE FROM event_recipes WHERE event_id = ?1", [event_id])
        .ok();
    conn.execute("DELETE FROM events WHERE id = ?1", [event_id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn update_event_status(
    state: State<DbState>,
    event_id: i64,
    status: String,
) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    conn.execute(
        "UPDATE events SET status = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2",
        params![status, event_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn duplicate_event(state: State<DbState>, event_id: i64) -> Result<i64, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;

    // Get original event
    let event: Event = conn
        .query_row(
            "SELECT id, name, client_name, client_email, client_phone, event_date, event_location,
                guests, pricing_mode, staff_count, staff_hours, include_staff_in_price,
                transport_km, equipment_cost, equipment_notes, notes, status, created_at, updated_at
         FROM events WHERE id = ?1",
            [event_id],
            |row| {
                Ok(Event {
                    id: Some(row.get(0)?),
                    name: row.get(1)?,
                    client_name: row.get(2)?,
                    client_email: row.get(3)?,
                    client_phone: row.get(4)?,
                    event_date: row.get(5)?,
                    event_location: row.get(6)?,
                    guests: row.get(7)?,
                    pricing_mode: row.get(8)?,
                    staff_count: row.get(9)?,
                    staff_hours: row.get(10)?,
                    include_staff_in_price: row.get::<_, i32>(11)? == 1,
                    transport_km: row.get(12)?,
                    equipment_cost: row.get(13)?,
                    equipment_notes: row.get(14)?,
                    notes: row.get(15)?,
                    status: "draft".to_string(), // Always draft for copy
                    created_at: None,
                    updated_at: None,
                    recipes: vec![],
                })
            },
        )
        .map_err(|e| format!("Event not found: {}", e))?;

    // Create new name
    let new_name = format!("{} (αντίγραφο)", event.name);

    // Insert new event
    conn.execute(
        "INSERT INTO events (name, client_name, client_email, client_phone, event_date, event_location,
                            guests, pricing_mode, staff_count, staff_hours, include_staff_in_price,
                            transport_km, equipment_cost, equipment_notes, notes, status)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, 'draft')",
        params![
            new_name, event.client_name, event.client_email, event.client_phone,
            event.event_date, event.event_location, event.guests, event.pricing_mode,
            event.staff_count, event.staff_hours, event.include_staff_in_price as i32,
            event.transport_km, event.equipment_cost, event.equipment_notes, event.notes
        ]
    ).map_err(|e| format!("Failed to duplicate: {}", e))?;

    let new_id = conn.last_insert_rowid();

    // Copy recipes
    conn.execute(
        "INSERT INTO event_recipes (event_id, recipe_id, servings, price_override)
         SELECT ?1, recipe_id, servings, price_override FROM event_recipes WHERE event_id = ?2",
        params![new_id, event_id],
    )
    .ok();

    Ok(new_id)
}

#[derive(Debug, Serialize, Deserialize)]
pub struct QuotePdfData {
    pub event_name: String,
    pub event_date: Option<String>,
    pub event_location: Option<String>,
    pub client_name: Option<String>,
    pub client_email: Option<String>,
    pub client_phone: Option<String>,
    pub guests: i32,
    pub menu_items: Vec<QuoteMenuItem>,
    pub food_cost: f64,
    pub staff_cost: f64,
    pub transport_cost: f64,
    pub equipment_cost: f64,
    pub subtotal: f64,
    pub vat_percent: f64,
    pub vat_amount: f64,
    pub total: f64,
    pub price_per_person: f64,
    pub notes: Option<String>,
    pub company_name: String,
    pub company_info: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct QuoteMenuItem {
    pub name: String,
    pub servings: i32,
    pub price: f64,
}

#[tauri::command]
pub async fn export_event_pdf(
    app: tauri::AppHandle,
    quote_data: QuotePdfData,
) -> Result<String, String> {
    // Create PDF document
    let (doc, page1, layer1) = PdfDocument::new(
        format!("Quote - {}", quote_data.event_name),
        Mm(210.0), // A4 width
        Mm(297.0), // A4 height
        "Layer 1",
    );

    let current_layer = doc.get_page(page1).get_layer(layer1);

    // Load custom fonts with Greek support
    let font_data = include_bytes!("../../fonts/Roboto-Regular.ttf");
    let font_bold_data = include_bytes!("../../fonts/Roboto-Bold.ttf");

    let font = doc
        .add_external_font(font_data.as_ref())
        .map_err(|e| format!("Font error: {}", e))?;
    let font_bold = doc
        .add_external_font(font_bold_data.as_ref())
        .map_err(|e| format!("Bold font error: {}", e))?;

    let mut y_pos = 270.0;

    // Header - Company Name
    current_layer.use_text(
        &quote_data.company_name,
        24.0,
        Mm(20.0),
        Mm(y_pos),
        &font_bold,
    );
    y_pos -= 8.0;

    // Company Info
    if !quote_data.company_info.is_empty() {
        current_layer.use_text(&quote_data.company_info, 10.0, Mm(20.0), Mm(y_pos), &font);
    }
    y_pos -= 15.0;

    // Title
    current_layer.use_text("ΠΡΟΣΦΟΡΑ", 18.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 12.0;

    // Event Info
    current_layer.use_text(
        format!("Εκδήλωση: {}", quote_data.event_name),
        12.0,
        Mm(20.0),
        Mm(y_pos),
        &font_bold,
    );
    y_pos -= 6.0;

    if let Some(date) = &quote_data.event_date {
        current_layer.use_text(
            format!("Ημερομηνία: {}", date),
            10.0,
            Mm(20.0),
            Mm(y_pos),
            &font,
        );
        y_pos -= 5.0;
    }

    if let Some(location) = &quote_data.event_location {
        current_layer.use_text(
            format!("Τοποθεσία: {}", location),
            10.0,
            Mm(20.0),
            Mm(y_pos),
            &font,
        );
        y_pos -= 5.0;
    }

    current_layer.use_text(
        format!("Άτομα: {}", quote_data.guests),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 10.0;

    // Client Info (right side)
    if let Some(client) = &quote_data.client_name {
        current_layer.use_text("ΠΕΛΑΤΗΣ:", 10.0, Mm(120.0), Mm(250.0), &font_bold);
        current_layer.use_text(client, 10.0, Mm(120.0), Mm(245.0), &font);

        if let Some(email) = &quote_data.client_email {
            current_layer.use_text(email, 9.0, Mm(120.0), Mm(240.0), &font);
        }
        if let Some(phone) = &quote_data.client_phone {
            current_layer.use_text(phone, 9.0, Mm(120.0), Mm(235.0), &font);
        }
    }

    // Menu Section
    y_pos -= 5.0;
    current_layer.use_text("ΜΕΝΟΥ", 12.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 2.0;

    // Draw line
    let line = Line {
        points: vec![
            (Point::new(Mm(20.0), Mm(y_pos)), false),
            (Point::new(Mm(190.0), Mm(y_pos)), false),
        ],
        is_closed: false,
    };
    current_layer.add_line(line);
    y_pos -= 6.0;

    // Menu items
    for item in &quote_data.menu_items {
        current_layer.use_text(&item.name, 10.0, Mm(20.0), Mm(y_pos), &font);
        current_layer.use_text(
            format!("x{}", item.servings),
            10.0,
            Mm(120.0),
            Mm(y_pos),
            &font,
        );
        current_layer.use_text(
            format!("{:.2} €", item.price),
            10.0,
            Mm(160.0),
            Mm(y_pos),
            &font,
        );
        y_pos -= 5.0;
    }

    y_pos -= 5.0;

    // Costs breakdown
    current_layer.use_text("ΑΝΑΛΥΣΗ ΚΟΣΤΟΥΣ", 12.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 6.0;

    let costs = vec![
        ("Φαγητό & Ποτά", quote_data.food_cost),
        ("Προσωπικό", quote_data.staff_cost),
        ("Μεταφορά", quote_data.transport_cost),
        ("Εξοπλισμός", quote_data.equipment_cost),
    ];

    for (label, amount) in costs {
        if amount > 0.0 {
            current_layer.use_text(label, 10.0, Mm(20.0), Mm(y_pos), &font);
            current_layer.use_text(
                format!("{:.2} €", amount),
                10.0,
                Mm(160.0),
                Mm(y_pos),
                &font,
            );
            y_pos -= 5.0;
        }
    }

    y_pos -= 3.0;

    // Subtotal
    current_layer.use_text("Υποσύνολο", 10.0, Mm(20.0), Mm(y_pos), &font_bold);
    current_layer.use_text(
        format!("{:.2} €", quote_data.subtotal),
        10.0,
        Mm(160.0),
        Mm(y_pos),
        &font_bold,
    );
    y_pos -= 5.0;

    // VAT
    current_layer.use_text(
        format!("ΦΠΑ ({:.0}%)", quote_data.vat_percent),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    current_layer.use_text(
        format!("{:.2} €", quote_data.vat_amount),
        10.0,
        Mm(160.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 6.0;

    // Total line
    let line2 = Line {
        points: vec![
            (Point::new(Mm(20.0), Mm(y_pos + 2.0)), false),
            (Point::new(Mm(190.0), Mm(y_pos + 2.0)), false),
        ],
        is_closed: false,
    };
    current_layer.add_line(line2);

    current_layer.use_text("ΣΥΝΟΛΟ", 14.0, Mm(20.0), Mm(y_pos - 4.0), &font_bold);
    current_layer.use_text(
        format!("{:.2} €", quote_data.total),
        14.0,
        Mm(155.0),
        Mm(y_pos - 4.0),
        &font_bold,
    );
    y_pos -= 10.0;

    // Price per person
    current_layer.use_text(
        format!("Τιμή ανά άτομο: {:.2} €", quote_data.price_per_person),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 10.0;

    // Notes
    if let Some(notes) = &quote_data.notes {
        if !notes.is_empty() {
            current_layer.use_text("Σημειώσεις:", 10.0, Mm(20.0), Mm(y_pos), &font_bold);
            y_pos -= 5.0;
            current_layer.use_text(notes, 9.0, Mm(20.0), Mm(y_pos), &font);
            // Final decrement not needed; footer uses fixed positions
        }
    }

    // Footer
    current_layer.use_text(
        "Ευχαριστούμε για την προτίμησή σας!",
        10.0,
        Mm(20.0),
        Mm(30.0),
        &font,
    );
    current_layer.use_text(
        format!(
            "Ημερομηνία έκδοσης: {}",
            chrono::Local::now().format("%d/%m/%Y %H:%M")
        ),
        8.0,
        Mm(20.0),
        Mm(20.0),
        &font,
    );

    // Save dialog
    let file_name = format!(
        "Προσφορά-{}-{}.pdf",
        quote_data.event_name.replace(" ", "_"),
        chrono::Local::now().format("%Y%m%d")
    );

    let file_path = app
        .dialog()
        .file()
        .set_title("Αποθήκευση Προσφοράς PDF")
        .set_file_name(file_name)
        .add_filter("PDF Files", &["pdf"])
        .blocking_save_file();

    match file_path {
        Some(path) => {
            let path_buf = path.as_path().expect("Invalid path");
            let file =
                File::create(path_buf).map_err(|e| format!("Σφάλμα δημιουργίας αρχείου: {}", e))?;
            let mut writer = BufWriter::new(file);
            doc.save(&mut writer)
                .map_err(|e| format!("Σφάλμα αποθήκευσης PDF: {}", e))?;
            Ok(format!("PDF αποθηκεύτηκε: {}", path_buf.to_string_lossy()))
        }
        None => Err("Ακυρώθηκε".to_string()),
    }
}
