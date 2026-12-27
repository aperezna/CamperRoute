# Dashboard live resource summary

## Specs

- S1: "continua"
- S2: Dashboard resource counts must come from the tenant-scoped vehicles, routes and POIs APIs instead of hard-coded values.
- S3: The vehicle selector must filter route summaries by the selected vehicle.
- S4: The dashboard must not expose dead alert navigation or claim unavailable metrics are live.
- S5: English and Spain Spanish copy must remain supported.

## Tasks

- T1 (S2-S4): Fetch vehicles, routes and POIs in the dashboard and derive truthful resource summaries with loading/error states. Commit: pending.
- T2 (S3-S5): Implement the vehicle selector and update bilingual dashboard copy for available/unavailable metrics. Commit: pending.
- T3 (S1-S5): Verify typecheck, lint, build, API and bilingual browser smoke tests. Commit: pending.

## Log

- L1: continua
- L2: Next implementation slice follows the native review findings by replacing dashboard placeholders for resource counts and the inert vehicle selector, while leaving unavailable map/maintenance features explicitly non-operational.
