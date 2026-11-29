# Project Specification: CamperRoute (MVP v1)

## 1. Contexto, Briefing Pre-SDD y Alcance del MVP

**CamperRoute** es un SaaS público multi-tenant, responsive (Mobile-First / PWA) y 100% coste cero en servicios externos, desplegado en Docker sobre VPS ARM64 (Oracle Ampere). Unifica el diario cartográfico de viajes en camper/autocaravana (rutas ciudad a ciudad, PDIs visitados y wishlist, importación CSV) con la gestión financiera por viaje, el libro de mantenimiento (chasis, célula vivienda y gastos fijos) y un motor de alertas híbridas por fecha y kilometraje.

### Alcance In Scope (MVP v1)
- Autenticación limpia (registro + login con email/contraseña) y aislamiento estricto multi-tenant.
- Gestión multi-vehículo (activos e históricos), dimensiones de referencia y regla de integridad del odómetro.
- Gestión manual de rutas y etapas reordenables (drag & drop) con lista `que_ver` y borrado seguro con protección de PDIs.
- Importador masivo CSV en wizard de 4 pasos (plantilla descargable, validación sintáctica, geocodificación Nominatim con caché compartida + cola serializada y previsualización/resolución manual, confirmación atómica).
- Gestión de PDIs (vinculados a ruta/etapa o independientes Wishlist), captura GPS en 1 clic, valoración y veredicto.
- Gastos de ruta (y opcionalmente por etapa) en moneda base `EUR`, con analítica por ruta y global.
- Libro de mantenimiento en 3 ámbitos (`chassis`, `living_area`, `fixed_legal`) y motor de alertas híbridas (fecha/km/ambos) con semáforo de 5 estados y ciclo cerrado atómico al completar.
- Dashboard ejecutivo con filtros globales (vehículo + rango temporal), KPIs (viaje, económicos, salud), top 3 alertas y mapa mundial interactivo MapLibre GL JS con capas, filtros, clustering y popups con acceso a Google Maps.

### Out of Scope (Prohibido en v1 — Diferido a v2/v3)
- Multidivisa y tipos de cambio, cálculo de consumo real (`L/100 km`), subida de adjuntos (tickets/PDFs), bloque detallado de servicios de pernocta, notificaciones externas (email/Telegram/ntfy), checklists reutilizables, exportación CSV/JSON.
- Routing realista por carretera (OSRM/Mapbox), sincronización offline diferida, comparativas interanuales, compartición pública solo lectura.

---

## 2. Requisitos Funcionales (Base para Strict TDD)

- **[RF-01] Multi-Vehículo e Integridad del Odómetro:**
  - *Criterio 1:* Given un vehículo activo con `current_odometer = 85000` y `odometer_updated_at = 2026-10-01`, When se registra o importa una ruta completada con `end_date = 2025-08-15`, Then el sistema NO incrementa `current_odometer` ni propone sumarlo.
  - *Criterio 2:* Given un vehículo activo con `current_odometer = 85000`, When se completa una ruta actual o un mantenimiento con lectura `86200`, Then `current_odometer` se actualiza a `86200` y se refresca `odometer_updated_at`.
- **[RF-02] Rutas y Etapas Ordenables:**
  - *Criterio 1:* Given una ruta con etapas de `250`, `180` y `320` km con `km_manual_override = false`, When se actualiza la etapa 2 a `200` km, Then `total_km` se recalcula automáticamente a `770` km (los km declarados prevalecen siempre sobre distancia geodésica).
  - *Criterio 2:* Given etapas con `order_index` `[1, 2, 3]`, When se reordena la etapa 3 a la posición 1, Then `order_index` se renormaliza atómicamente a `[1, 2, 3]`.
- **[RF-03] Borrado Seguro de Rutas y Protección de PDIs:**
  - *Criterio:* Given una ruta con `N` etapas, `M` gastos y `K` PDIs vinculados, When se solicita eliminarla, Then la API/UI exige confirmación mostrando el conteo `N` y `M`, y ejecuta una transacción que borra ruta, etapas y gastos; por defecto desvincula los PDIs (`route_id = null`, `stage_id = null`), y solo los elimina si `deletePois = true`.
- **[RF-04] Importador Masivo CSV (Wizard 4 Pasos):**
  - *Criterio 1:* Given un CSV (delimitador `,` o `;`) con columnas obligatorias faltantes o `km_etapa < 0` en la fila `X`, When se valida en Paso 2, Then se bloquea el avance reportando el número de fila exacto y motivo sin escribir nada en BD.
  - *Criterio 2:* Given filas válidas sin `lat`/`lng` cuya ciudad es ambigua o no encontrada, When se geocodifica en Paso 3, Then esas filas se marcan en ámbar/rojo para resolución por candidato o clic en mapa antes de habilitar el Paso 4 (alta atómica en BD).
- **[RF-05] Gestión de PDIs (Visitados y Wishlist):**
  - *Criterio:* Given un usuario creando un PDI sin ruta asociada, When usa geolocalización GPS (o coordenadas manuales) con estado `wishlist`, categoría, valoración `1..5` y veredicto (`would_return` | `neutral` | `avoid`), Then se persiste de forma independiente y aparece en la capa Wishlist del mapa.
- **[RF-06] Gastos por Ruta (Base EUR en v1):**
  - *Criterio:* Given una ruta de 5 días y `1000` km con gastos por `650.00 EUR`, When se consulta su resumen financiero, Then devuelve total `650.00`, coste/día `130.00`, coste/km `0.65` y desglose agrupado por categoría.
- **[RF-07] Libro de Mantenimiento (3 Ámbitos):**
  - *Criterio:* Given un vehículo activo, When se crea un registro en ámbito `chassis`, `living_area` o `fixed_legal` (siendo `km_at_service` opcional en `fixed_legal`), Then queda persistido y computa en el gasto anual estructural del vehículo.
- **[RF-08] Motor de Alertas Híbridas y Ciclo Cerrado Atómico:**
  - *Criterio 1 (Semáforo):* Given una alerta híbrida (`every_km = 15000` o `every_months = 12`, preaviso `30d / 1500km`, urgente `7d / 500km`), When restan `90` días pero solo `400` km, Then prevalece el disparador más crítico y el estado calculado es `urgent` (Naranja). Estados: `overdue` (Rojo) > `urgent` (Naranja) > `upcoming` (Ámbar) > `ok` (Verde) | `paused` (Gris).
  - *Criterio 2 (Ciclo Cerrado):* Given una alerta recurrente activa, When el usuario ejecuta `POST /api/v1/alerts/:id/complete` con fecha real, km superiores al odómetro actual y coste real, Then en una única transacción SQL se: (1) inserta registro en `maintenance_logs` con `origin_alert_id`, (2) actualiza `vehicles.current_odometer` y (3) recalculan `target_date` y/o `target_km` a partir de la fecha y km reales de cumplimiento.
- **[RF-09] Dashboard Ejecutivo, KPIs y Mapa Mundial:**
  - *Criterio 1:* Given un filtro temporal con gastos fijos de `1200 EUR` y `0 km` en ruta, When se calculan ratios por km (directo e integral), Then ambos devuelven `null` (mostrado como `N/A` en UI) sin división por cero.
  - *Criterio 2:* Given el mapa con rutas y PDIs, When el usuario filtra por capas (Rutas, PDIs visitados, Wishlist), categoría, puntuación mínima o veredicto (`Solo Volvería` / `Ocultar Evitar`), Then el mapa actualiza marcadores y clustering en cliente y los popups incluyen enlace directo a Google Maps.
- **[RF-10] Autenticación y Aislamiento Multi-Tenant:**
  - *Criterio 1:* Given un visitante no autenticado, When se registra con email único y contraseña `>= 8` caracteres, Then se crea la cuenta (hash `scrypt`), se establece cookie `HttpOnly` y se redirige a `/onboarding` si no tiene vehículos.
  - *Criterio 2:* Given `User A` y `User B` autenticados, When `User B` solicita, edita o borra cualquier recurso perteneciente a `User A` por su ID, Then la API responde `404 Not Found` sin exponer existencia ni datos.

---

## 3. Requisitos No Funcionales y Estándares 4R

- **[RNF-01] Risk — Multi-Tenant Scoping Estricto:** Toda tabla de dominio contiene `user_id` indexado; todo repositorio exige `userId` extraído exclusivamente de la sesión del servidor en cada `WHERE`. Cero confianza en IDs de propietario enviados por el cliente.
- **[RNF-02] Risk — Credenciales, Sesiones y Sanitización:** Better Auth con `scrypt`, cookies `HttpOnly`, `SameSite=Lax`, `Secure` en producción. Validación estricta con Zod en cada endpoint `/api/v1/*`. Protección contra CSV Formula Injection y XSS.
- **[RNF-03] Risk — Protección Anti-Abuso SaaS:** Rate limiting en `/api/auth/*` (login/registro) y `/api/v1/routes/import/geocode`. Límites duros en CSV: máx. `2 MB` y `150` filas por carga.
- **[RNF-04] Readability — Arquitectura por Capas:** `src/domain/` 100% puro (cero imports de Next.js, React, Drizzle o Node HTTP). Dependencias estrictamente unidireccionales: `ui -> application -> domain <- infrastructure`.
- **[RNF-05] Readability — Complexity Budget:** Prohibidos bucles $O(n^2)$ en agregación de KPIs, agrupación CSV por `ruta_codigo` o filtrado de PDIs; uso obligatorio de `Map`/`Set` ($O(n)$) o agregación SQL.
- **[RNF-06] Reliability — Strict TDD:** Cobertura mínima **80% global** y **100% en `src/domain/**`** (motor de alertas, integridad del odómetro, fórmulas KPI, validador/agrupador CSV). Suite obligatoria de tests de integración multi-tenant (prevención IDOR) contra PostgreSQL real.
- **[RNF-07] Reliability — Atomicidad ACID:** Transacciones PostgreSQL obligatorias en `import/commit`, `DELETE /routes/:id` y `POST /alerts/:id/complete`.
- **[RNF-08] Resilience — Geocodificación Zero-Cost Tolerante a Fallos:** Tabla compartida `geocoding_cache` (`city_norm`, `country_norm`) + cola serializada en backend a **1 req / 1100 ms** hacia Nominatim con `User-Agent` identificativo y `timeout: 5000ms`. Fallos de red o `429` degradan la fila a estado ámbar (selección manual en mapa) sin abortar el wizard.
- **[RNF-09] Resilience — Rendimiento Cartográfico Mobile-First (PWA):** MapLibre GL JS + teselas vectoriales gratuitas OpenFreeMap con clustering nativo WebGL fluido ($\ge 1.000$ PDIs). Manifest PWA + iconos + navegación táctil (Bottom Tab Bar + FAB en móvil).
- **[RNF-10] Resilience — Despliegue Docker ARM64 y Observabilidad:** Dockerfile multi-stage (`node:22-alpine`, `output: "standalone"`) compatible con `linux/arm64`, `docker-compose.yml` con `postgres:16-alpine` y volumen persistente, `GET /api/health` verificando conectividad BD y logs JSON sin secretos/PII.

---

## 4. Especificación UI y Handoff de Google Stitch

- **Referencia Visual:** `docs/stitch/` (archivos de solo lectura). Tema **Nordic Overland** (Light `#F8FAFC`/`#FFFFFF`, Dark `#0B1117`/`#131B24`, Primary `#1B6B58`, Accent `#D96B38`, semáforo `#DC2626`/`#EA580C`/`#D97706`/`#16A34A`/`#64748B`, tipografías `Plus Jakarta Sans` + `JetBrains Mono` `tabular-nums`).
- **Regla de Traducción Obligatoria (Stitch -> Clean UI):**
  1. Centralizar tokens CSS en `src/app/globals.css` (`@theme`). Cero colores hexadecimales hardcodeados en componentes.
  2. Patrón **Presentational (`features/*/components`) vs. Container (`features/*/containers` y `app/**/page.tsx`)**: los componentes refactorizados de Stitch reciben solo `props` tipadas y callbacks; prohibido `fetch`, acceso a BD o lógica de negocio dentro de ellos.
  3. **Cero controles muertos (`sdd-verify`):** Ningún botón/enlace con `href="#"` ni funcionalidades de v2 renderizadas.
- **Mapa de Vistas y Rutas Conectadas:**
  - **[UI-01]** `/login`, `/register`, `/onboarding` — Auth + alta guiada de primer vehículo.
  - **[UI-02]** `/dashboard` — Filtros globales, 3 bloques KPI, top 3 alertas con cierre rápido y mapa MapLibre interactivo (capas, filtros, clustering, popups + Google Maps).
  - **[UI-03]** `/routes` — Listado/buscador de rutas, filtros por estado, modal de borrado seguro con opción de conservar PDIs.
  - **[UI-04]** `/routes/[id]` — Ficha editable + pestañas: Etapas (drag & drop + checklist `que_ver` + mapa), Gastos (resumen €/día, €/km, desglose categorías + alta rápida), PDIs vinculados.
  - **[UI-05]** `/routes/import` — Wizard CSV 4 pasos (subida/plantilla -> validación -> split tabla+mapa geocodificación y resolución ambigüedades -> confirmación atómica + check odómetro).
  - **[UI-06]** `/pois` — Vista dual Mapa + Tabla de PDIs (Visitados & Wishlist), filtros y alta rápida con botón GPS 1 clic.
  - **[UI-07]** `/vehicles` y `/vehicles/[id]` — Selector multi-vehículo, dimensiones, actualización odómetro y libro de mantenimiento en 3 ámbitos.
  - **[UI-08]** `/alerts` — Centro de alertas agrupado por semáforo, barras duales (días/km), creador híbrido y modal de ciclo cerrado atómico.
  - **[UI-09]** `/finances` — Vista financiera agregada (viajes vs. mantenimiento/fijos por vehículo y año, reutilizando componentes analíticos de `[UI-02]`/`[UI-04]`).

---

## 5. Decisiones Técnicas y Arquitectura (`[TECH-XX]`)

### [TECH-01] Stack Oficial
- **Runtime / Package Manager:** Node.js 22 LTS + `pnpm` 9+
- **Framework Full-Stack:** Next.js 15 (App Router, `output: "standalone"`) + React 19 + TypeScript 5 (`strict: true`)
- **UI & Mapas:** Tailwind CSS v4 + shadcn/ui + Lucide Icons + `@dnd-kit/core` (drag & drop etapas) + MapLibre GL JS (estilo OpenFreeMap) + Recharts (gráficos ligeros de gastos)
- **BD & ORM:** PostgreSQL 16 (`postgres:16-alpine`) + Drizzle ORM + `drizzle-kit` + `pg`
- **Auth & Validación:** Better Auth (Drizzle adapter, email+password) + Zod + PapaParse
- **Testing & Calidad:** Vitest + `@vitest/coverage-v8` + Testing Library + Playwright + ESLint + Prettier

### [TECH-02] Estructura de Carpetas y Reglas de Dependencia
```text
camperroute/
├── SPEC.md
├── openspec/                       # Artefactos SDD (config.yaml, specs, changes)
├── docs/stitch/                    # Referencia visual read-only de Google Stitch
├── docker/
│   ├── Dockerfile                  # Multi-stage linux/arm64 (standalone)
│   └── docker-compose.yml          # app + postgres:16-alpine
├── src/
│   ├── domain/                     # 100% PURO (0 imports framework/BD)
│   │   ├── alerts/                 # Semáforo 5 estados + cálculo recurrencia
│   │   ├── odometer/               # Integridad histórico vs actual
│   │   ├── kpis/                   # Fórmulas viaje/económicas + guard /0 -> null
│   │   ├── csv/                    # Parser, validador por fila y agrupador O(n)
│   │   └── routes/                 # Recálculo km y normalización orden etapas
│   ├── application/                # Casos de uso y orquestación transaccional
│   ├── infrastructure/
│   │   ├── db/                     # schema.ts, index.ts, migrations/
│   │   ├── repositories/           # Consultas Drizzle con userId obligatorio
│   │   ├── auth/                   # Configuración Better Auth + getSessionOrThrow
│   │   ├── geocoding/              # Cliente Nominatim + cola 1.1s + geocoding_cache
│   │   └── security/               # Rate limiter + sanitizadores
│   ├── features/                   # Módulos UI (auth, dashboard, routes, csv-import, pois, expenses, vehicles, alerts)
│   │   └── <feature>/
│   │       ├── components/         # Presentational (Dumb, props puras)
│   │       └── containers/         # Smart (fetch /api/v1/*, estado, forms)
│   ├── components/                 # Primitivas shadcn/ui y layout shell (Sidebar/BottomNav/FAB)
│   └── app/
│       ├── globals.css             # Tokens @theme Nordic Overland
│       ├── api/
│       │   ├── health/route.ts
│       │   ├── auth/[...all]/route.ts
│       │   └── v1/...              # Route Handlers REST tipados con Zod
│       ├── (auth)/                 # /login, /register
│       └── (app)/                  # /onboarding, /dashboard, /routes, /pois, /finances, /vehicles, /alerts
└── tests/
    ├── unit/                       # Strict TDD sobre src/domain/** (100% cov)
    ├── integration/                # Repos, transacciones ACID y tests IDOR multi-tenant
    └── e2e/                        # Flujos Playwright críticos
```

### [TECH-03] Modelo de Datos (PostgreSQL / Drizzle) y Contratos REST

**Esquema relacional principal (todas las tablas de dominio usan UUID PK y `user_id` FK -> `user.id` ON DELETE CASCADE):**
1. **Auth (Better Auth):** `user`, `session`, `account`, `verification`.
2. **`vehicles`:** `id`, `user_id`, `name`, `brand`, `model`, `year`, `license_plate`, `vin`, `dimensions_json` (`{lengthCm, heightCm, widthCm, mmaKg}`), `current_odometer` (int $\ge 0$), `odometer_updated_at` (date), `status` (`active` | `archived`), `created_at`, `updated_at`. *Index:* `(user_id, status)`.
3. **`routes`:** `id`, `user_id`, `vehicle_id` (FK `vehicles.id`), `name`, `status` (`planned` | `in_progress` | `completed`), `start_date`, `end_date`, `total_km` (numeric), `km_manual_override` (bool), `description`, `rating` (1..5 nullable), `tags_json` (`string[]`), timestamps. *Index:* `(user_id, vehicle_id, start_date)`.
4. **`stages`:** `id`, `user_id`, `route_id` (FK `routes.id` ON DELETE CASCADE), `order_index` (int $\ge 1$), `city`, `country`, `lat` (double), `lng` (double), `arrival_date`, `nights` (int $\ge 0$), `stage_km` (numeric $\ge 0$), `what_to_see_json` (`Array<{id, title, visited, note?}>`), `overnight_note` (text nullable), `observations`, timestamps. *Index:* `(route_id, order_index)`.
5. **`pois`:** `id`, `user_id`, `route_id` (FK nullable ON DELETE SET NULL), `stage_id` (FK nullable ON DELETE SET NULL), `name`, `status` (`visited` | `wishlist`), `category`, `lat`, `lng`, `city`, `country`, `rating` (numeric 1..5 nullable), `verdict` (`would_return` | `neutral` | `avoid`), `observations`, `tags_json` (`string[]`), `external_links_json` (`Array<{label, url}>`), timestamps. *Index:* `(user_id, status, category)`.
6. **`expenses`:** `id`, `user_id`, `route_id` (FK `routes.id` ON DELETE CASCADE), `stage_id` (FK nullable ON DELETE SET NULL), `expense_date`, `concept`, `category`, `amount_eur` (numeric 10,2 $\ge 0$), `payment_method` (nullable), timestamps. *Index:* `(user_id, route_id, expense_date)`.
7. **`maintenance_logs`:** `id`, `user_id`, `vehicle_id` (FK `vehicles.id` ON DELETE CASCADE), `origin_alert_id` (FK nullable ON DELETE SET NULL), `title`, `scope` (`chassis` | `living_area` | `fixed_legal`), `category`, `performed_at` (date), `km_at_service` (int nullable), `cost_eur` (numeric 10,2 $\ge 0$), `provider`, `notes`, timestamps. *Index:* `(user_id, vehicle_id, performed_at)`.
8. **`maintenance_alerts`:** `id`, `user_id`, `vehicle_id` (FK `vehicles.id` ON DELETE CASCADE), `title`, `scope`, `category`, `trigger_type` (`date` | `km` | `hybrid`), `target_date` (nullable), `target_km` (int nullable), `warn_days` (default 30), `urgent_days` (default 7), `warn_km` (default 1500), `urgent_km` (default 500), `is_recurring` (bool), `every_months` (int nullable), `every_km` (int nullable), `is_active` (bool), `notes`, timestamps. *Index:* `(user_id, vehicle_id, is_active)`.
9. **`geocoding_cache` (compartida globalmente):** `id`, `city_norm`, `country_norm`, `status` (`resolved` | `ambiguous` | `not_found`), `lat`, `lng`, `candidates_json`, `updated_at`. *Unique:* `(city_norm, country_norm)`.

**Contratos REST `/api/v1/*` (respuesta estándar `{ data }` / `{ error: { code, message, details? } }`):**
- `GET /api/health`
- `ALL /api/auth/[...all]`
- `GET / POST /api/v1/vehicles` | `GET / PATCH / DELETE /api/v1/vehicles/:id` | `PATCH /api/v1/vehicles/:id/odometer`
- `GET / POST /api/v1/routes` | `GET / PATCH / DELETE /api/v1/routes/:id?deletePois=false|true`
- `POST /api/v1/routes/:id/stages` | `PATCH / DELETE /api/v1/routes/:id/stages/:stageId` | `PUT /api/v1/routes/:id/stages/reorder`
- `GET /api/v1/routes/import/template` | `POST /api/v1/routes/import/validate` | `POST /api/v1/routes/import/geocode` | `POST /api/v1/routes/import/commit`
- `GET / POST /api/v1/pois` | `GET / PATCH / DELETE /api/v1/pois/:id`
- `GET / POST /api/v1/routes/:id/expenses` | `PATCH / DELETE /api/v1/expenses/:id`
- `GET / POST /api/v1/vehicles/:id/maintenance` | `PATCH / DELETE /api/v1/maintenance/:id`
- `GET / POST /api/v1/alerts` | `PATCH / DELETE /api/v1/alerts/:id` | `POST /api/v1/alerts/:id/complete`
- `GET /api/v1/dashboard?vehicleId=&from=&to=`

---

## 6. Comandos Deterministas de Verificación (`openspec/config.yaml`)

- **Build:** `pnpm build`
- **Typecheck / Lint:** `pnpm typecheck && pnpm lint`
- **Tests Unitarios (Strict TDD — 100% en `src/domain`):** `pnpm test:unit`
- **Tests Integración (PostgreSQL + ACID + Multi-Tenant IDOR):** `pnpm test:integration`
- **Cobertura Global ($\ge 80\%$):** `pnpm test:coverage`
- **E2E Críticos:** `pnpm test:e2e`