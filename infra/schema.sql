CREATE TABLE IF NOT EXISTS catalog (
 id TEXT PRIMARY KEY, source_id TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN ('event','place')),
 title TEXT NOT NULL, region TEXT NOT NULL, start_date TEXT, end_date TEXT, description TEXT NOT NULL DEFAULT '',
 image TEXT, updated TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN (0,1)),
 CHECK(type <> 'event' OR start_date IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS catalog_type_visible ON catalog(type,visible);
-- Korean TourAPI raw staging: NEVER serve from public catalog until translation is validated.
CREATE TABLE IF NOT EXISTS tour_source (
 source_id TEXT PRIMARY KEY,
 category TEXT NOT NULL CHECK(category IN ('event','place')),
 title_ko TEXT NOT NULL,
 address_ko TEXT,
 region_en TEXT NOT NULL,
 start_date TEXT,
 end_date TEXT,
 image_url TEXT,
 source_modified_on TEXT NOT NULL,
 translation_status TEXT NOT NULL DEFAULT 'pending' CHECK(translation_status IN ('pending','translated','failed')),
 imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS tour_source_translation_status ON tour_source(translation_status);

-- Drafts and explicit review are separate from source ingestion; no automatic publication.
CREATE TABLE IF NOT EXISTS tour_translation (
 source_id TEXT PRIMARY KEY REFERENCES tour_source(source_id),
 source_revision TEXT NOT NULL,
 review_token TEXT NOT NULL,
 title_en TEXT NOT NULL CHECK(length(trim(title_en)) > 0),
 review_status TEXT NOT NULL DEFAULT 'draft' CHECK(review_status IN ('draft','approved')),
 reviewed_at TEXT
);

-- Coordinates require separate explicit review and are tied to the current source revision.
CREATE TABLE IF NOT EXISTS tour_location (
 source_id TEXT PRIMARY KEY REFERENCES tour_source(source_id),
 source_revision TEXT NOT NULL,
 latitude REAL NOT NULL CHECK(latitude BETWEEN 32 AND 39),
 longitude REAL NOT NULL CHECK(longitude BETWEEN 124 AND 132),
 review_token TEXT NOT NULL,
 review_status TEXT NOT NULL DEFAULT 'pending' CHECK(review_status IN ('pending','approved')),
 reviewed_at TEXT
);
