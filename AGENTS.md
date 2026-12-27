# CamperRoute — Engineering & Audit Rules (gga)

## Architecture & Layering
- `src/app/api/**` is the Composition Root / HTTP Delivery Adapter. It may wire concrete adapters from `src/infrastructure/**` (including `db`, Better Auth, rate limiting, and repositories) to application use cases and Route Handlers.
- `src/application/**` may depend only on `src/domain/**` and ports/interfaces. It must not import concrete adapters from `src/infrastructure/**`.
- `src/domain/**` MUST remain 100% pure TypeScript: zero imports from Next.js, React, Drizzle, pg, Better Auth, or Node HTTP.
- `src/features/**`, `src/components/**`, and client views MUST NOT import `src/infrastructure/db/**` or `src/infrastructure/repositories/**`.
- Files under `docs/stitch/` are read-only visual references; never import or paste raw Stitch HTML into `src/`.

## Multi-Tenant Security (Risk)
- Every domain table query in `src/infrastructure/repositories/**` MUST scope by `userId` obtained from server session (`getSessionOrThrow`), never from client payload.
- Unauthorized cross-tenant resource access MUST return `404 Not Found` (prevent IDOR enumeration).
- Never commit `.env`, `.env.local`, secrets, or leak raw database/stack errors in API responses or logs.
- Validate every `/api/v1/*` request boundary with Zod and follow `{ data }` / `{ error: { code, message, details? } }`.

## Quality, Complexity & UI (Readability / Reliability / Resilience)
- No unnecessary $O(n^2)$ loops in KPI aggregation, CSV grouping, or POI filtering; use `Map`/`Set` or SQL aggregation.
- Strict TDD: minimum 80% global coverage and 100% coverage in `src/domain/**`.
- ACID SQL transactions required for CSV commit, route deletion, and alert completion.
- UI handoff: separate Presentational (`features/*/components`, props only, zero fetch/business logic) from Container (`features/*/containers` & `app/**/page.tsx`). Centralize design tokens in `src/app/globals.css`. No dead controls (`href="#"`) or v2 features in v1.
