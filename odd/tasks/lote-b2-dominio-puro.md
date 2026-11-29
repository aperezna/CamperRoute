# Lote B2 — Dominio Puro
Branch: current feature branch | Delivery: single clean commit | Runner: corepack pnpm

## Specs
1. **S1 — KPIs ([RF-06], [RF-09], [RNF-05])**: Implement `computeDashboardKpis` and `computeRouteFinancialSummary` in pure TypeScript, with EUR-only cents-safe arithmetic, O(n) `Map`/`Set` aggregation, required null ratios, normalized unique locations, and ordered category spend.
2. **S2 — CSV parsing and normalization ([RF-04], [RNF-02], [RNF-03], [RNF-05])**: Support UTF-8 BOM, `,`/`;` autodetection, RFC-4180 quoted fields/newlines, 2 MB and 150-row limits, exact line/column diagnostics, required/optional validation, formula-injection text sanitization, coordinate pairing, O(n) grouping, duplicate order blocking, and sorted stages.
3. **S3 — Template**: `generateCsvTemplate(delimiter)` returns a valid header plus two valid examples for `,` or `;`, round-trippable through the parser.
4. **S4 — Strict TDD and quality**: Add the requested domain tests, observe RED then GREEN, preserve B1, keep `src/domain/**` pure and at 100% statements/branches/functions/lines.
5. **S5 — Verification and delivery**: Run typecheck, lint, unit, coverage, gga, RDD 4R, and create commit `feat(domain): implement pure KPIs and O(n) CSV validation/grouping engines with 100% TDD`.

## Tasks
- T1 (S1): KPI engine and tests — delegated — complete — RED focused suite failed on missing exports; GREEN 4 tests pass — commit: cb03f5f
- T2 (S2-S3): CSV engine, template, and tests — delegated/corrected inline — complete — RED then GREEN; 8 focused tests pass — commit: cb03f5f
- T3 (S4): integrated verification and coverage — delegated validator plus parent recheck — complete — typecheck/lint/unit/coverage pass; domain 100/100/100/100 — commit: cb03f5f
- T4 (S5): RDD/gga/archive — parent — complete — RDD acknowledged; gga passed; commit: cb03f5f

## Log
- L1: "Actúa como `gentle-orchestrator` aplicando estrictamente el patrón Orquestador-Minion (mantén tu hilo ligero <20% de contexto; delega exploración, diseño, TDD, verificación y RDD a subagentes con contexto limpio)."
- Scope is limited to pure TypeScript under `src/domain/`; do not start Lote C.
- L2: Focused implementation initially exposed an API mismatch; corrected to the exact B2 contracts, added root domain exports, and updated the scaffold test to assert the now-public namespaces.
- L3: Independent verification initially blocked on stale dependency/test-environment observations; parent reruns observed typecheck, lint, 34 unit tests, and 40-test coverage run. Coverage is 100% statements, branches, functions, and lines across `src/domain/**`.
- L4: RDD 4R completed with no blocking findings; advisory warnings remain non-blocking. Receipt lineage `review-0a6737a5c0add147` acknowledged/burned.
