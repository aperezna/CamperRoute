# Resource CRUD API and UI slice

## Specs

- S1: "pues venga continuemos con la implementacion"
- S2: Resource screens must remain bilingual in English and Spain Spanish through the shared i18n layer.
- S3: Connect the vehicle, route and PDI screens to tenant-scoped application use cases through `/api/v1` route handlers.
- S4: Validate API boundaries with Zod and return `{ data }` / `{ error: { code, message, details? } }` envelopes.
- S5: Preserve `userId` from the server session; never accept it from client payloads.

## Tasks

- T1 (S2-S5): Add authenticated, tenant-scoped GET/POST API adapters for vehicles, routes and PDIs using existing application use cases and repositories. Commit: pending.
- T2 (S2-S5): Connect the existing resource screens to list/create flows with English and Spain Spanish copy and truthful loading/error states. Commit: pending.
- T3 (S1-S5): Verify typecheck, lint, build, unit/API checks and browser smoke tests in both locales. Commit: pending.

## Log

- L1: pues venga continuemos con la implementacion
- L2: The bilingual UI foundation is complete; the next slice connects the existing resource pages to the existing tenant-scoped use cases instead of adding more static screens.
