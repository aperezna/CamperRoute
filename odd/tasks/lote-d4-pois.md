# Lote D4 — Gestión de PDIs
Branch: feat/d4-pois | Delivery: one reviewable D4 slice | Runner: corepack pnpm

## Specs

1. **S1 — Alcance autorizado.** El usuario pidió: "continuamos con la implementacion" después del push aprobado de D3; el siguiente MVP slice recomendado es la gestión de PDIs.
2. **S2 — RF-05 Gestión de PDIs.** La especificación exige: "Given un usuario creando un PDI sin ruta asociada, When usa geolocalización GPS (o coordenadas manuales) con estado `wishlist`, categoría, valoración `1..5` y veredicto (`would_return` | `neutral` | `avoid`), Then se persiste de forma independiente y aparece en la capa Wishlist del mapa."
3. **S3 — Aislamiento y protección.** Toda lectura y mutación debe recibir `userId` derivado de sesión, devolver ausencia para recursos de otro tenant y permitir asociaciones opcionales solo a rutas/etapas del mismo usuario.
4. **S4 — Contratos de PDI.** Implementar puertos de aplicación, casos de uso y repositorio Drizzle para listar, crear, actualizar y eliminar PDIs, incluyendo `visited`/`wishlist`, categoría, coordenadas, valoración, veredicto y asociaciones opcionales.
5. **S5 — Validación y pruebas.** Rechazar valoración fuera de `1..5`, estados/veredictos inválidos y asociaciones cross-tenant; agregar unit tests e integración PostgreSQL IDOR/CRUD; ejecutar typecheck, lint, unit, integration, coverage y build.

## Tasks

- T1 (S2-S4): PDI ports, DTOs and application use cases — route: inline — status: pending — commit: pending
- T2 (S3-S4): tenant-scoped Drizzle PDI repository and validation — route: inline — status: pending — commit: pending
- T3 (S5): unit/integration verification and native review — route: inline + native review — status: pending — commit: pending

## Log

L1: "continuamos con la implementacion"
L2: D4 follows the approved and pushed D3 CSV import slice in an isolated worktree.
L3: Existing schema already contains `pois` with optional route/stage foreign keys, status, category, coordinates, rating, verdict, observations, tags, and external links.
