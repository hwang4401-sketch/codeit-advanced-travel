# Data layer — personal prototype

SQLite (Node 22 experimental built-in) is a temporary local verification database, not a team PostgreSQL decision. Schema and transactional upsert tests use synthetic fixtures. The TourAPI adapter maps provisional Korean TourAPI field names; actual response, event endpoint, English translation, area codes, quota and credentials are unverified. No network call has been made. Never publish credentials. Next: verify official API response with authorized key, agree PostgreSQL/GraphQL contracts, implement persistent ingestion and sync policies.
