# Data layer — personal prototype

SQLite (Node 22 experimental built-in) is a temporary local verification database, not a team PostgreSQL decision. Schema and transactional upsert tests use synthetic fixtures. The TourAPI adapter maps provisional Korean TourAPI field names; actual response, event endpoint, English translation, area codes, quota and credentials are unverified. No network call has been made. Never publish credentials. Next: verify official API response with authorized key, agree PostgreSQL/GraphQL contracts, implement persistent ingestion and sync policies.


## Staging reliability gate
- All bounded collection queries must succeed before writing a single transactional batch; a failed page does not change staging.
- Invalid dates and unsupported explicit content types are rejected. Missing event end dates use the start date; invalid supplied end dates are rejected.
- Duplicate source IDs in one run retain the newest source modification timestamp; existing newer records are never overwritten by older ones. A same-day modification retains the source time (source time, without assuming or converting its timezone). Legacy date-only rows remain readable.
- Preview counts: fetched = accepted (unique valid IDs) + skipped (invalid/expired) + duplicates (additional valid rows). Staged is the number of unique rows submitted for transactional storage, not necessarily the number of changed/new database rows.
- No untranslated staged record is exposed by the public catalog. Tests verify persistence across SQLite reopen, failed collection isolation, and no live traffic. Actual TourAPI response shape and credentials still require authorized live verification.

## Translation and review gate
- New staging drafts store an English title separately from the Korean original. The source revision covers all staged source fields; a changed source requires a new draft and review even when its timestamp is unchanged.
- Saving a new draft makes it ineligible for serving; an explicit review token is required to approve that exact draft. Writing the same source unchanged preserves approval.
- The Latin-text check is only a basic input guard. Meaning and factual accuracy require human review; there is no automatic translation or paid service invocation.
- The opt-in local API factory `createApi({catalogPath, includeReviewedTour:true})` exposes only approved records with current source revisions, in either language, without mixing samples into the staging file or its responses; the normal server still serves sample records only. No public write/review endpoint is introduced.
- Title-only translation does not invent descriptions, addresses or image rights. Additional fields and the public UI need separate review before enabling real records.
- Local operator commands (no external calls): `node scripts/review-tour.js list`, `show <id>` to inspect source and obtain its revision, `draft <id> <sourceRevision> "<English title>"` to save and obtain the review token, and `approve <id> <reviewToken>` only after human review. The utility requires an existing ignored `.cache/nori.db`.
