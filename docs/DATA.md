# Data layer — personal prototype

SQLite (Node 22 experimental built-in) is a temporary local verification database, not a team PostgreSQL decision. Schema and transactional upsert tests use synthetic fixtures. The TourAPI adapter maps provisional Korean TourAPI field names; actual response, event endpoint, English translation, area codes, quota and credentials are unverified. No network call has been made. Never publish credentials. Next: verify official API response with authorized key, agree PostgreSQL/GraphQL contracts, implement persistent ingestion and sync policies.


## Staging reliability gate
- All bounded collection queries must succeed before writing a single transactional batch; a failed page does not change staging.
- Invalid dates and unsupported explicit content types are rejected. Missing event end dates use the start date; invalid supplied end dates are rejected.
- Duplicate source IDs in one run retain the newest source modification timestamp; existing newer records are never overwritten by older ones. A same-day modification retains the source time (source time, without assuming or converting its timezone). Legacy date-only rows remain readable.
- Preview counts: fetched = accepted (unique valid IDs) + skipped (invalid/expired) + duplicates (additional valid rows). Staged is the number of unique rows submitted for transactional storage, not necessarily the number of changed/new database rows.
- No untranslated staged record is exposed by the public catalog. Tests verify persistence across SQLite reopen, failed collection isolation, and no live traffic. Actual TourAPI response shape and credentials still require authorized live verification.
