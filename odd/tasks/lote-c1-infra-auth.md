# Lote C1 — Infraestructura PostgreSQL, Better Auth y rate limiting
Branch: current feature branch | Delivery: one clean C1 commit | Runner: corepack pnpm

## Specs

1. **S1 — Hardening PostgreSQL.** El lote debe restringir el puerto Docker a `127.0.0.1:5432:5432` y activar `statement_timeout` junto con timeouts de conexión/idle en `pg.Pool`.
2. **S2 — Esquema y migración [TECH-03].** Crear las tablas Better Auth `user`, `session`, `account`, `verification` con `user.id` tipo `text`; crear todas las tablas de dominio solicitadas por el usuario, con PK UUID, FKs, acciones `ON DELETE`, índices compuestos y `geocoding_cache` global con índice único `(city_norm, country_norm)`; configurar Drizzle Kit, scripts `db:generate`/`db:migrate`, generar y aplicar la migración PostgreSQL 16.
3. **S3 — Auth y sesión [RF-10][RNF-01][RNF-02].** Configurar Better Auth con adapter Drizzle `provider: "pg"`, email/password mínimo 8 y hashing seguro scrypt; exponer `toNextJsHandler` en `/api/auth/[...all]`; implementar `getSessionOrThrow(request?)` que deriva `userId` exclusivamente de sesión y lanza `UnauthorizedError` tipado.
4. **S4 — Rate limiting [RNF-03].** Implementar rate limiter O(1) con `Map`, expiración y purga; envolver escrituras `POST /api/auth/*`; excedido responde `429`, `Retry-After` y `{ error: { code: "RATE_LIMITED", message: "..." } }`.
5. **S5 — TDD y verificación.** Cubrir rate limiter y sesión unitariamente; cubrir esquema/FK y sign-up/sign-in/rechazos contra PostgreSQL 16; mantener `src/domain/**` puro con 100% y cobertura global >=80%; no modificar `docs/stitch/` ni iniciar C2.

## Tasks

- T1 (S1-S2): DB pool hardening, Drizzle schema/config, migration and DB tests — route: delegated DB unit — status: pending — commit: pending
- T2 (S3-S4): Better Auth configuration, session boundary, auth route, rate limiter and unit/auth tests — route: delegated auth unit — status: pending — commit: pending
- T3 (S5): integration tests, dependency/toolchain reconciliation, full verification and bounded RDD review — route: inline orchestration + delegated read-only validators — status: pending — commit: pending

## Log

L1: Actúa como `gentle-orchestrator` aplicando estrictamente el patrón Orquestador-Minion (mantén tu hilo ligero <20% de contexto; delega exploración, diseño, TDD, verificación y RDD a subagentes con contexto limpio).
L2: Context7 confirmed Better Auth Drizzle PostgreSQL uses text IDs for auth tables, `drizzleAdapter(db, { provider: "pg" })`, `toNextJsHandler(auth)`, email/password minimum 8, and default cookie attributes httpOnly/sameSite lax with secure controlled by production settings. Drizzle docs confirmed pgTable, uuid().defaultRandom(), index/uniqueIndex, FK actions, and PostgreSQL drizzle.config.ts.
L3: CodeGraph unavailable because this repository has no `.codegraph/`; exploration used bounded filesystem reads. Existing Lote A/B verification has pre-existing dependency/toolchain blockers; preserve honest evidence.
L4: Risk: item 1 (auth/session, cookie, database and rate-limit security boundaries); item 3 (Better Auth and DB contracts consumed by the application); item 4 (pool/rate-limit timing and cleanup behavior).
