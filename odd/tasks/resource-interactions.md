# Resource interaction hardening

## Specs

- S1: "pues contuinuemos"
- S2: Resource filters and search controls must perform visible filtering instead of remaining disabled or inert.
- S3: Malformed JSON at the `/api/v1` boundary must return a client validation error with HTTP 400.
- S4: Navigation must not expose routes that do not exist yet.
- S5: Existing bilingual English and Spain Spanish UI behavior must remain intact.

## Tasks

- T1 (S2-S4): Make route search and POI status filters functional, and remove dead navigation targets until their screens exist. Commit: pending.
- T2 (S3): Normalize malformed JSON API responses to the existing `{ error }` envelope with HTTP 400. Commit: pending.
- T3 (S1-S5): Verify typecheck, lint, build, unit/API checks and browser smoke tests. Commit: pending.

## Log

- L1: pues contuinuemos
- L2: Follow-up implementation addresses the native review's non-blocking findings about inert filters, dead navigation, and malformed JSON responses.
