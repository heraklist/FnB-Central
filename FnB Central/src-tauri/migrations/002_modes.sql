-- Add mode column to settings
ALTER TABLE settings ADD COLUMN mode TEXT DEFAULT 'restaurant';

-- Catering mode settings
ALTER TABLE settings ADD COLUMN staff_hourly_rate REAL DEFAULT 15.0;
ALTER TABLE settings ADD COLUMN transport_cost_per_km REAL DEFAULT 0.50;
ALTER TABLE settings ADD COLUMN equipment_rental_default REAL DEFAULT 0.0;
ALTER TABLE settings ADD COLUMN disposables_per_person REAL DEFAULT 1.50;
ALTER TABLE settings ADD COLUMN catering_markup_percent REAL DEFAULT 30.0;

-- Private Chef mode settings  
ALTER TABLE settings ADD COLUMN chef_fee_per_hour REAL DEFAULT 50.0;
ALTER TABLE settings ADD COLUMN assistant_fee_per_hour REAL DEFAULT 15.0;
ALTER TABLE settings ADD COLUMN food_markup_percent REAL DEFAULT 20.0;
