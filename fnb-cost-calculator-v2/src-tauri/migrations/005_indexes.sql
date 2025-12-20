-- Migration 005: Additional indexes for query optimization
-- Note: Many indexes already exist in 001_init.sql and 003_events.sql
-- This migration adds any missing indexes and documents the full index strategy

-- Additional indexes for ingredients (price lookups)
CREATE INDEX IF NOT EXISTS idx_ingredients_price ON ingredients(price);

-- Additional indexes for events (client search)
CREATE INDEX IF NOT EXISTS idx_events_client ON events(client_name);

-- Compound index for recipe_ingredients lookups (covers both FK and lookup patterns)
-- Individual indexes already exist, but compound can help certain queries
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_compound ON recipe_ingredients(recipe_id, ingredient_id);

-- Compound index for event_recipes lookups
CREATE INDEX IF NOT EXISTS idx_event_recipes_compound ON event_recipes(event_id, recipe_id);

-- Index for price history queries (ingredient + date range)
CREATE INDEX IF NOT EXISTS idx_price_history_ingredient ON ingredient_price_history(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_price_history_date ON ingredient_price_history(recorded_at);

-- Note: Run ANALYZE after adding indexes to update query planner statistics
-- ANALYZE; -- Commented out - run manually if needed
