# Lote D3 — Importador CSV de rutas
Branch: feat/d3-csv-import | Delivery: one reviewable D3 slice | Runner: corepack pnpm

## Specs

1. **S1 — Alcance autorizado.** El usuario pidió: "continuamos con el siguiente?" después del cierre aprobado de D2; el siguiente slice vertical recomendado es el importador CSV de rutas.
2. **S2 — RF-04 Validación CSV.** La especificación exige: "Given un CSV (delimitador `,` o `;`) con columnas obligatorias faltantes o `km_etapa < 0` en la fila `X`, When se valida en Paso 2, Then se bloquea el avance reportando el número de fila exacto y motivo sin escribir nada en BD."
3. **S3 — RF-04 Geocodificación.** La especificación exige: "Given filas válidas sin `lat`/`lng` cuya ciudad es ambigua o no encontrada, When se geocodifica en Paso 3, Then esas filas se marcan en ámbar/rojo para resolución por candidato o clic en mapa antes de habilitar el Paso 4 (alta atómica en BD)."
4. **S4 — RNF-03/RNF-08.** El importador debe respetar el límite de `2 MB` y `150` filas, sanitizar fórmulas CSV, usar caché compartida por ciudad/país y una cola serializada a `1 req / 1100 ms` hacia Nominatim con timeout de `5000ms`; fallos o `429` degradan la fila a resolución manual sin abortar el wizard.
5. **S5 — Commit atómico y aislamiento.** La confirmación debe crear rutas y etapas dentro de una transacción PostgreSQL, resolver el vehículo por `userId` del servidor, impedir referencias cross-tenant y no escribir durante la validación/geocodificación.
6. **S6 — Verificación.** Agregar pruebas unitarias del flujo de aplicación y pruebas de integración PostgreSQL para atomicidad, aislamiento multi-tenant, caché/cola y rechazo sin escrituras; ejecutar typecheck, lint, unit, integration, coverage y build.

## Tasks

- T1 (S2): CSV validation application contract and route import DTOs — route: inline — status: pending — commit: pending
- T2 (S3-S4): geocoding cache adapter and serialized Nominatim queue — route: inline — status: pending — commit: pending
- T3 (S5): transactional CSV import commit with tenant scoping — route: inline — status: pending — commit: pending
- T4 (S6): unit/integration verification and native review — route: inline + native review — status: pending — commit: pending

## Log

L1: "continuamos con el siguiente?"
L2: D3 follows the approved D2 route stages and safe deletion slice in an isolated worktree.
L3: Existing pure CSV parsing and template generation in `src/domain/csv/` are the starting point; this slice adds application/infrastructure orchestration without moving infrastructure dependencies into the domain.
