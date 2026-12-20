CREATE TABLE IF NOT EXISTS catalog (
 id TEXT PRIMARY KEY, source_id TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN ('event','place')),
 title TEXT NOT NULL, region TEXT NOT NULL, start_date TEXT, end_date TEXT, description TEXT NOT NULL DEFAULT '',
 image TEXT, updated TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN (0,1)),
 CHECK(type <> 'event' OR start_date IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS catalog_type_visible ON catalog(type,visible);
