# Lote A — Bootstrap Técnico
Objective: bootstrap CamperRoute with Nordic Overland tokens, PostgreSQL 16 Docker, and `/api/health`.
Branch: `feat/lote-a-bootstrap` · Delivery: two reviewable work units · Runner: pnpm

## Specs

### S1 — Official bootstrap stack
Authorized scope: initialize Next.js 15 App Router with React 19, TypeScript `strict: true`, pnpm, and the `[TECH-02]` directories. Do not initialize business screens or Lote B.
Acceptance: package scripts and configs exist; `src/domain` has no framework imports; build/typecheck/lint scripts are deterministic.
Checks: `pnpm typecheck`, `pnpm lint`, `pnpm build`.

### S2 — PostgreSQL 16 local runtime
Authorized scope: `docker/docker-compose.yml` with `postgres:16-alpine`, persistent volume, healthcheck, and `.env.example` without real secrets. Add minimal `drizzle-orm/node-postgres` client wiring with a controlled connection timeout.
Acceptance: the compose service is health-checked and configuration is secret-free.
Checks: compose config validation when Docker is available; read-only config inspection.

### S3 — Health route contract
Authorized scope: `GET /api/health` verifies real PostgreSQL connectivity and returns `200 { data: { status: "ok", db: "up" } }` or `503 { error: { code: "DB_UNAVAILABLE", ... } }` without credentials, stack traces, or internal database details.
Acceptance: deterministic RED then GREEN tests cover healthy DB and DB failure/timeout.
Checks: `pnpm test:unit`, `pnpm test:integration` when PostgreSQL is available.

### S4 — Nordic Overland tokens
Authorized scope: read `docs/stitch/ui-02-dashboard.html` and extract only its palette and typography into `src/app/globals.css` using Tailwind v4 `@import "tailwindcss"` and `@theme`. Include Light/Dark and five-state semantic status colors, Plus Jakarta Sans, JetBrains Mono, and `tabular-nums`. No business screen.
Acceptance: tokens are centralized and no controls are implemented.
Checks: `pnpm build`; structural readback.

### S5 — Deterministic verification and audit
Authorized scope: configure `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:coverage`, and `pnpm test:e2e`; configure Vitest coverage at 80% global and 100% in `src/domain/**`; preserve pending status until this batch is verified.
Acceptance: independent read-only validation runs typecheck, lint, unit tests, and build. RDD 4R review and `gga` audit are recorded.
Checks: all applicable commands above; `gga` if installed.

## Tasks

- T1 (S1, S5) — delegated implementation; status: complete; commit: `c636f08`.
- T2 (S2, S3) — delegated implementation; status: complete; commit: `c636f08`.
- T3 (S4) — delegated implementation; status: complete structurally; commit: `c636f08`.
- T4 (S1-S5) — independent read-only verification and RDD review; status: complete with e2e pending; commits: `22e3f21`, `c636f08`.

## Log

L1 — User request (2026-11-29): “Actúa como `gentle-orchestrator` aplicando estrictamente el patrón Orquestador-Minion (mantén tu contexto por debajo del 20%; delega exploración, implementación, verificación y revisión RDD a subagentes con contexto limpio).”

L2 — Exploration found a new repository with no package.json, lockfile, source, Docker files, or tests. Existing SPEC.md, docs/stitch references, .atl registry, and openspec/config.yaml are preserved. No application source has been written yet.

L3 — Context7 verified Next.js 15 standalone/route handlers, Tailwind v4 `@import`/`@theme`, and Vitest coverage configuration. Drizzle package IDs were resolved; configuration will use `drizzle-orm/node-postgres` and `drizzle-kit` per the authorized stack.

L4 — Worker evidence: `corepack pnpm typecheck`, `corepack pnpm lint`, and `corepack pnpm test:unit` pass after dependency installation; Docker compose config passes. `corepack pnpm build` remains blocked by Windows EPERM creating standalone symlinks. The environment policy denied creation of `.env.example`; no secret file was created. Independent verification found no domain framework imports and no orphan health route, but S5 remains pending until the build/environment and template blocker are resolved.

L5 — Parent recheck: `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test:unit`, and `corepack pnpm test:coverage` pass; coverage reports 100% for the current tested surface. Build still fails only at Windows standalone symlink creation. `gga v2.10.1` is installed but cannot run because the repository has no `AGENTS.md` rules file. Native RDD status could not accept the provider-bound intended-untracked selection, so no review authority or receipt was created. Commit remains pending until blockers have a permitted resolution.

L6 — Lote A bounded fix: lint now ignores generated coverage and uses named config exports; health route composition no longer imports infrastructure directly, and the application barrel no longer re-exports infrastructure. Coverage includes production DB/health files while preserving the explicit domain 100% threshold. Unit and coverage suites pass; integration failure-contract passes while the real PostgreSQL success case is skipped because local PostgreSQL is unavailable. Build and Docker Compose config pass. `gga run --no-cache` remains parent-owned after staging.

L7 — Integration rerun in the same batch reached local PostgreSQL 16: both public `/api/health` success and sanitized failure tests passed. Section 6 integration status is therefore verified; no build, lint, typecheck, unit, coverage, or compose claims are changed beyond observed passing commands.

L8 — Delivery split after native review context exceeded its budget: `22e3f21` contains the package manifest and lockfile (medium assessment, review not due); `c636f08` contains the runtime, Docker, health API, tests, tokens, and verification metadata (high assessment, 4R review acknowledged as lineage `review-c6fa3a662e4289ab`). Review findings are non-blocking warnings; e2e remains pending.
