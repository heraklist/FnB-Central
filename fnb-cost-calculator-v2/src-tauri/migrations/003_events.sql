-- Events table
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    client_name TEXT,
    client_email TEXT,
    client_phone TEXT,
    event_date TEXT,
    event_location TEXT,
    guests INTEGER DEFAULT 10,
    pricing_mode TEXT DEFAULT 'per_person',
    staff_count INTEGER DEFAULT 0,
    staff_hours REAL DEFAULT 0,
    include_staff_in_price INTEGER DEFAULT 1,
    transport_km REAL DEFAULT 0,
    equipment_cost REAL DEFAULT 0,
    equipment_notes TEXT,
    notes TEXT,
    status TEXT DEFAULT 'draft',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Event recipes junction table
CREATE TABLE IF NOT EXISTS event_recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    recipe_id INTEGER NOT NULL,
    servings INTEGER DEFAULT 1,
    price_override REAL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_event_recipes_event ON event_recipes(event_id);
