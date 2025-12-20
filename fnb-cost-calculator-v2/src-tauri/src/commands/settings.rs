use rusqlite::params;
use tauri::State;

use crate::db::DbState;
use crate::models::Settings;

#[tauri::command]
pub fn get_settings(state: State<DbState>) -> Result<Settings, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    
    conn.query_row(
        "SELECT 
            COALESCE(mode, 'restaurant'),
            vat_rate,
            labour_cost_per_hour, 
            overhead_monthly, 
            portions_per_month, 
            packaging_per_portion, 
            target_food_cost_percent,
            COALESCE(staff_hourly_rate, 15.0),
            COALESCE(transport_cost_per_km, 0.50),
            COALESCE(equipment_rental_default, 0.0),
            COALESCE(disposables_per_person, 1.50),
            COALESCE(catering_markup_percent, 30.0),
            COALESCE(chef_fee_per_hour, 50.0),
            COALESCE(assistant_fee_per_hour, 15.0),
            COALESCE(food_markup_percent, 20.0),
            fixed_costs_json,
            COALESCE(staff_rate_type, 'hourly'),
            COALESCE(staff_daily_rate, 120.0),
            COALESCE(chef_rate_type, 'hourly'),
            COALESCE(chef_daily_rate, 400.0),
            COALESCE(assistant_rate_type, 'hourly'),
            COALESCE(assistant_daily_rate, 120.0),
            company_name,
            company_email,
            company_phone,
            company_address,
            company_vat_number,
            company_logo_path
         FROM settings WHERE id = 1",
        [],
        |row| {
            Ok(Settings {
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
        },
    )
    .map_err(|e| format!("Σφάλμα ανάγνωσης ρυθμίσεων: {}", e))
}

#[tauri::command]
pub fn update_settings(state: State<DbState>, settings: Settings) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    
    conn.execute(
        "UPDATE settings SET 
            mode = ?1,
            vat_rate = ?2,
            labour_cost_per_hour = ?3,
            overhead_monthly = ?4,
            portions_per_month = ?5,
            packaging_per_portion = ?6,
            target_food_cost_percent = ?7,
            staff_hourly_rate = ?8,
            transport_cost_per_km = ?9,
            equipment_rental_default = ?10,
            disposables_per_person = ?11,
            catering_markup_percent = ?12,
            chef_fee_per_hour = ?13,
            assistant_fee_per_hour = ?14,
            food_markup_percent = ?15,
            fixed_costs_json = ?16,
            staff_rate_type = ?17,
            staff_daily_rate = ?18,
            chef_rate_type = ?19,
            chef_daily_rate = ?20,
            assistant_rate_type = ?21,
            assistant_daily_rate = ?22,
            company_name = ?23,
            company_email = ?24,
            company_phone = ?25,
            company_address = ?26,
            company_vat_number = ?27,
            company_logo_path = ?28
         WHERE id = 1",
        params![
            settings.mode,
            settings.vat_rate,
            settings.labour_cost_per_hour,
            settings.overhead_monthly,
            settings.portions_per_month,
            settings.packaging_per_portion,
            settings.target_food_cost_percent,
            settings.staff_hourly_rate,
            settings.transport_cost_per_km,
            settings.equipment_rental_default,
            settings.disposables_per_person,
            settings.catering_markup_percent,
            settings.chef_fee_per_hour,
            settings.assistant_fee_per_hour,
            settings.food_markup_percent,
            settings.fixed_costs_json,
            settings.staff_rate_type,
            settings.staff_daily_rate,
            settings.chef_rate_type,
            settings.chef_daily_rate,
            settings.assistant_rate_type,
            settings.assistant_daily_rate,
            settings.company_name,
            settings.company_email,
            settings.company_phone,
            settings.company_address,
            settings.company_vat_number,
            settings.company_logo_path,
        ],
    )
    .map_err(|e| format!("Σφάλμα αποθήκευσης: {}", e))?;
    
    Ok(())
}
