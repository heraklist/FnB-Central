use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Ingredient {
    pub id: Option<i64>,
    pub name: String,
    pub category: String,
    pub unit: String,
    pub price: f64,
    pub supplier: Option<String>,
    pub waste_percent: f64,
    pub notes: Option<String>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Recipe {
    pub id: Option<i64>,
    pub name: String,
    pub category: String,
    pub servings: i32,
    pub prep_time_minutes: i32,
    pub notes: Option<String>,
    pub ingredients: Vec<RecipeIngredient>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecipeIngredient {
    pub id: Option<i64>,
    pub ingredient_id: i64,
    pub ingredient_name: Option<String>,
    pub quantity: f64,
    pub unit: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    // Mode
    pub mode: String,
    
    // Common - VAT
    pub vat_rate: f64,
    
    // Common - Fixed Costs (Πάγια Έξοδα) - θα αποθηκεύονται ως JSON string
    pub fixed_costs_json: Option<String>,
    
    // Restaurant Mode
    pub labour_cost_per_hour: f64,
    pub overhead_monthly: f64,
    pub portions_per_month: i32,
    pub packaging_per_portion: f64,
    pub target_food_cost_percent: f64,
    
    // Catering Mode
    pub staff_rate_type: String,        // "hourly" or "daily"
    pub staff_hourly_rate: f64,
    pub staff_daily_rate: f64,
    pub transport_cost_per_km: f64,
    pub equipment_rental_default: f64,
    pub disposables_per_person: f64,
    pub catering_markup_percent: f64,
    
    // Private Chef Mode
    pub chef_rate_type: String,         // "hourly" or "daily"
    pub chef_fee_per_hour: f64,
    pub chef_daily_rate: f64,
    pub assistant_rate_type: String,    // "hourly" or "daily"
    pub assistant_fee_per_hour: f64,
    pub assistant_daily_rate: f64,
    pub food_markup_percent: f64,
    
    // Company Info
    pub company_name: Option<String>,
    pub company_email: Option<String>,
    pub company_phone: Option<String>,
    pub company_address: Option<String>,
    pub company_vat_number: Option<String>,
    pub company_logo_path: Option<String>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            mode: "restaurant".to_string(),
            vat_rate: 24.0,
            fixed_costs_json: None,
            labour_cost_per_hour: 10.0,
            overhead_monthly: 1000.0,
            portions_per_month: 500,
            packaging_per_portion: 0.20,
            target_food_cost_percent: 30.0,
            staff_rate_type: "hourly".to_string(),
            staff_hourly_rate: 15.0,
            staff_daily_rate: 120.0,
            transport_cost_per_km: 0.50,
            equipment_rental_default: 0.0,
            disposables_per_person: 1.50,
            catering_markup_percent: 30.0,
            chef_rate_type: "hourly".to_string(),
            chef_fee_per_hour: 50.0,
            chef_daily_rate: 400.0,
            assistant_rate_type: "hourly".to_string(),
            assistant_fee_per_hour: 15.0,
            assistant_daily_rate: 120.0,
            food_markup_percent: 20.0,
            company_name: Some("My Company".to_string()),
            company_email: None,
            company_phone: None,
            company_address: None,
            company_vat_number: None,
            company_logo_path: None,
        }
    }
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Event {
    pub id: Option<i64>,
    pub name: String,
    pub client_name: Option<String>,
    pub client_email: Option<String>,
    pub client_phone: Option<String>,
    pub event_date: Option<String>,
    pub event_location: Option<String>,
    pub guests: i32,
    pub pricing_mode: String,
    pub staff_count: i32,
    pub staff_hours: f64,
    pub include_staff_in_price: bool,
    pub transport_km: f64,
    pub equipment_cost: f64,
    pub equipment_notes: Option<String>,
    pub notes: Option<String>,
    pub status: String,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
    #[serde(default)]
    pub recipes: Vec<EventRecipe>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EventRecipe {
    pub id: Option<i64>,
    pub event_id: Option<i64>,
    pub recipe_id: i64,
    pub recipe_name: Option<String>,
    pub servings: i32,
    pub price_override: Option<f64>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PriceHistory {
    pub id: Option<i64>,
    pub ingredient_id: i64,
    pub price: f64,
    pub recorded_at: Option<String>,
    pub notes: Option<String>,
}
