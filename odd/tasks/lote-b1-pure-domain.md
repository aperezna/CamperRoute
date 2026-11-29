# Lote B1 — Dominio Puro
Objective: implement pure odometer, route stages, and hybrid alert engines with strict TDD and 100% domain coverage.
Branch: `feat/lote-a-bootstrap` · Delivery: one reviewable B1 work unit · Runner: pnpm

## Specs

### S1 — Odometer `[RF-01]`
Authorized scope: `src/domain/odometer/` only; pure TypeScript with `now: Date` injected where needed. “Ruta histórica con `endDate < vehicle.odometerUpdatedAt` -> **NO** propone ni aplica incremento (devuelve estado explícito `ignored_historical`).” “Lectura explícita de mantenimiento/repostaje o ruta actual posterior -> solo actualiza si `newReading > currentOdometer`; rechaza lecturas negativas o NaN.”
Acceptance: deterministic odometer decisions distinguish historical, current, equal/lower, negative, and NaN readings.
Checks: `corepack pnpm test:unit`, `corepack pnpm test:coverage`.

### S2 — Routes and stages `[RF-02]`
Authorized scope: `src/domain/routes/` only. “Cálculo de `totalKm`: suma exacta de `stageKm` de las etapas cuando `kmManualOverride === false` ... o conserva el override manual cuando `kmManualOverride === true`.” “`reorderStages` ... devuelve las etapas con `orderIndex` renormalizado estrictamente a `1..N` en $O(n)$ usando `Map`/`Set` ... validando duplicados o IDs faltantes.”
Acceptance: empty/single stages, decimal precision, valid reorder, duplicate IDs, missing IDs, and unknown IDs are covered.
Checks: `corepack pnpm test:unit`, `corepack pnpm test:coverage`.

### S3 — Hybrid alerts `[RF-08]`
Authorized scope: `src/domain/alerts/` only. “Si `isActive === false` -> `paused`.” “Soporta disparador `date`, `km` y `hybrid` ... `overdue > urgent > upcoming > ok`.” “Umbrales configurables con defaults ... `warnDays = 30`, `urgentDays = 7`, `warnKm = 1500`, `urgentKm = 500`.” “Devuelve también métricas restantes (`daysRemaining`, `kmRemaining`, `triggeringDimension`).”
Acceptance: exact thresholds, UTC calendar-day normalization, hybrid severity, paused state, and metric dimensions are deterministic.
Checks: `corepack pnpm test:unit`, `corepack pnpm test:coverage`.

### S4 — Alert recurrence
Acceptance: leap years, end-of-month clamping, date-only recurrence, km-only recurrence, and combined recurrence are covered.
Checks: `corepack pnpm test:unit`, `corepack pnpm test:coverage`.

### S5 — Purity and verification
Authorized scope: no imports from Next.js, React, Drizzle, `pg`, Better Auth, Node HTTP, or Node FS in `src/domain/**`; no `docs/stitch/` changes. “Cobertura obligatoria: **100% en statements, branches, functions y lines** dentro de `src/domain/**`.”
Acceptance: independent read-only verification passes typecheck, lint, unit tests, coverage, purity/import audit, and complexity audit.
Checks: `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test:unit`, `corepack pnpm test:coverage`.

## Tasks

- T1 (S1) — delegated implementation with RED/GREEN/REFACTOR evidence; status: complete; commit: `36e8c2a`.
- T2 (S2) — delegated implementation with RED/GREEN/REFACTOR evidence; status: complete; commit: `36e8c2a`.
- T3 (S3-S4) — delegated implementation plus parent contract correction and coverage expansion; status: complete; commit: `36e8c2a`.
- T4 (S5) — independent read-only verification and RDD review; status: partial, scratch dependency setup blocked verifier commands; commit: `36e8c2a`.

## Log

L1 — User request (2026-11-29): “Actúa como `gentle-orchestrator` aplicando estrictamente el patrón Orquestador-Minion (mantén tu hilo ligero <20% de contexto; delega exploración, diseño, TDD, verificación y RDD a subagentes con contexto limpio).”

L2 — Lote A closed context recovered: commits `22e3f21`, `c636f08`, `ad2baa4`; B1 must not modify the four non-blocking Lote A warnings, which are debt assigned to Lote C/D: bind PostgreSQL to `127.0.0.1`, add `statement_timeout`, remove silent integration skips, and fix dark-mode contrast.

L3 — Exploration found empty domain barrels, Vitest V8 coverage with 100% thresholds for `src/domain/**`, and no existing B1 task document. No infrastructure or UI work is in scope.

L4 — Writers observed RED before implementation and GREEN after implementation for odometer (5 tests), routes (10 tests), and alerts (6 initial tests). Parent corrected recurrence to the requested `computeNextRecurrence` contract with `isRecurring`/`isActive` and `nextTargetDate`/`nextTargetKm`, then added exact zero/warn/urgent, hybrid, missing-target, and coverage cases. Coverage now reports 100% statements, branches, functions, and lines for the implemented domain engines; empty barrels are explicitly excluded.

L5 — Independent verifier preserved the worktree and passed purity, complexity, and `docs/stitch/` audits, but its isolated scratch copy lacked dependencies and emitted no coverage. Parent reran typecheck successfully in the real workspace; the verifier's dependency blocker remains recorded and does not alter source scope.
