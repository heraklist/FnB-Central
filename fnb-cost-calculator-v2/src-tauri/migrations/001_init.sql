-- F&B Cost Calculator - Initial Schema
-- Version 1.0

-- Υλικά (Ingredients)
CREATE TABLE IF NOT EXISTS ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    category TEXT NOT NULL DEFAULT 'Άλλα',
    unit TEXT NOT NULL DEFAULT 'kg',
    price REAL NOT NULL DEFAULT 0 CHECK(price >= 0),
    supplier TEXT,
    waste_percent REAL NOT NULL DEFAULT 0 CHECK(waste_percent >= 0 AND waste_percent <= 100),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Συνταγές (Recipes)
CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    category TEXT NOT NULL DEFAULT 'Άλλο',
    servings INTEGER NOT NULL DEFAULT 1 CHECK(servings > 0),
    prep_time_minutes INTEGER NOT NULL DEFAULT 0 CHECK(prep_time_minutes >= 0),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Υλικά Συνταγής (Recipe Ingredients)
CREATE TABLE IF NOT EXISTS recipe_ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    ingredient_id INTEGER NOT NULL,
    quantity REAL NOT NULL CHECK(quantity > 0),
    unit TEXT NOT NULL,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE RESTRICT,
    UNIQUE(recipe_id, ingredient_id)
);

-- Ρυθμίσεις Κοστολόγησης (Settings) - μία γραμμή μόνο
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    labour_cost_per_hour REAL NOT NULL DEFAULT 10.0,
    overhead_monthly REAL NOT NULL DEFAULT 1000.0,
    portions_per_month INTEGER NOT NULL DEFAULT 500,
    packaging_per_portion REAL NOT NULL DEFAULT 0.20,
    target_food_cost_percent REAL NOT NULL DEFAULT 30.0,
    vat_rate REAL NOT NULL DEFAULT 24.0
);

-- Αρχικοποίηση settings
INSERT OR IGNORE INTO settings (id) VALUES (1);

-- Indexes για ταχύτητα
CREATE INDEX IF NOT EXISTS idx_ingredients_name ON ingredients(name);
CREATE INDEX IF NOT EXISTS idx_ingredients_category ON ingredients(category);
CREATE INDEX IF NOT EXISTS idx_recipes_name ON recipes(name);
CREATE INDEX IF NOT EXISTS idx_recipes_category ON recipes(category);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ingredient ON recipe_ingredients(ingredient_id);

-- Triggers για αυτόματο updated_at
CREATE TRIGGER IF NOT EXISTS trg_ingredients_updated 
AFTER UPDATE ON ingredients
BEGIN
    UPDATE ingredients SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_recipes_updated 
AFTER UPDATE ON recipes
BEGIN
    UPDATE recipes SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
