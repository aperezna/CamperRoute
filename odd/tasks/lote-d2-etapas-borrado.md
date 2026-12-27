# Lote D2 — Etapas y borrado seguro de rutas
Branch: feat/d2-route-stages | Delivery: one reviewable D2 slice | Runner: corepack pnpm

## Specs

1. **S1 — Alcance solicitado.** El usuario pidió: "sigamos con el siguiente punto de la implementacion" y eligió "D2: etapas y borrado seguro".
2. **S2 — RF-02 Rutas y Etapas Ordenables.** La especificación exige: "Given una ruta con etapas de `250`, `180` y `320` km con `km_manual_override = false`, When se actualiza la etapa 2 a `200` km, Then `total_km` se recalcula automáticamente a `770` km (los km declarados prevalecen siempre sobre distancia geodésica)." También exige: "Given etapas con `order_index` `[1, 2, 3]`, When se reordena la etapa 3 a la posición 1, Then `order_index` se renormaliza atómicamente a `[1, 2, 3]`."
3. **S3 — RF-03 Borrado Seguro de Rutas y Protección de PDIs.** La especificación exige: "Given una ruta con `N` etapas, `M` gastos y `K` PDIs vinculados, When se solicita eliminarla, Then la API/UI exige confirmación mostrando el conteo `N` y `M`, y ejecuta una transacción que borra ruta, etapas y gastos; por defecto desvincula los PDIs (`route_id = null`, `stage_id = null`), y solo los elimina si `deletePois = true`."
4. **S4 — Restricciones de arquitectura.** Mantener `src/application/**` agnóstico de Drizzle/PostgreSQL/Next.js, conservar aislamiento multi-tenant por `userId` derivado de sesión y usar transacciones ACID para el borrado.

## Tasks

- T1 (S1-S2): stage ports, DTOs and use cases — route: inline — status: pending — commit: pending
- T2 (S2): ordered stage persistence and route kilometer recalculation — route: inline — status: pending — commit: pending
- T3 (S3): transactional safe route deletion with PDI preservation/counts — route: inline — status: pending — commit: pending
- T4 (S2-S4): unit/integration tests and full verification — route: inline + native review — status: pending — commit: pending

## Log

L1: "sigamos con el siguiente punto de la implementacion"
L2: "D2: etapas y borrado seguro"
L3: The D2 slice follows the verified D1 vehicles/routes slice and is isolated from the main worktree's unrelated uncommitted changes.
