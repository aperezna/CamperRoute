# Lote D1 — Vehículos y rutas
Branch: current feature branch | Delivery: one reviewable D1 slice | Runner: corepack pnpm

## Specs
1. **S1 — Alcance autorizado.** El usuario confirmó continuar con el slice vertical de "Vehículos + rutas" después de la propuesta de implementar puertos/interfaces, repositorios Drizzle multi-tenant, casos de uso, validación de sesión y tests de aislamiento.
2. **S2 — Puertos de aplicación.** Definir contratos agnósticos de infraestructura para consultar y crear vehículos y rutas, manteniendo `src/application/**` sin imports de Drizzle, PostgreSQL o Next.js.
3. **S3 — Repositorios multi-tenant.** Implementar adaptadores Drizzle para vehículos y rutas; cada consulta y mutación debe recibir el `userId` derivado de sesión y debe impedir referencias entre tenants.
4. **S4 — Casos de uso.** Implementar operaciones mínimas de listado/creación de vehículos y listado/creación de rutas, reutilizando los puertos y preservando validación de ownership.
5. **S5 — TDD y verificación.** Agregar pruebas unitarias de casos de uso y pruebas de integración de aislamiento multi-tenant; ejecutar typecheck, lint, unit, integration, coverage y build. No cerrar C1 ni iniciar un lote posterior.

## Tasks
- T1 (S2): application ports and DTOs — route: inline — status: complete — RED missing application contracts; GREEN focused use-case suite passes — commit: pending
- T2 (S3): Drizzle vehicle/route repositories — route: inline — status: complete — GREEN repository isolation suite passes 2/2 — commit: pending
- T3 (S4): vehicle/route use cases — route: inline — status: complete — GREEN focused use-case suite passes 4/4 — commit: pending
- T4 (S5): unit/integration verification and deferred RDD note — route: inline — status: complete — typecheck, lint, build, unit 50/50, integration 13/13, coverage 63/63 passed; independent verifier confirmed S1-S4 by inspection but its isolated dependency setup was unavailable — commit: pending

## Log
L1: "si"
L2: The slice is intentionally limited to vehicles and routes. Stages, POIs, expenses, maintenance, API route handlers, and C1 RDD closure remain out of scope.
L3: Risk: item 1 (tenant isolation and persisted data); item 3 (application/repository contracts); item 4 (repository query ordering and concurrent writes).
L4: RED observed: `tests/unit/vehicle-route-use-cases.test.ts` initially failed because the application use-case modules did not exist.
L5: GREEN observed: use-case tests pass 4/4 and repository isolation tests pass 2/2 after implementing the bounded slice.
L6: Final verification observed: `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test:unit` (50/50), `pnpm test:integration` (13/13), and `pnpm test:coverage` (63/63) pass. Coverage is 98.15% statements, 96.48% branches, 87.67% functions, and 98.15% lines. C1 RDD closure remains deferred by user decision.
