# UI foundation and dashboard slice

## Specs

- S1: "vale, pues podemos pasar al siguiente punto de implementación?"
- S2: "Dashboard ejecutivo con filtros globales (vehículo + rango temporal), KPIs (viaje, económicos, salud), top 3 alertas y mapa mundial interactivo MapLibre GL JS con capas, filtros, clustering y popups con acceso a Google Maps."
- S3: "[UI-01] `/login`, `/register`, `/onboarding` — Auth + alta guiada de primer vehículo."
- S4: "[UI-02] `/dashboard` — Filtros globales, 3 bloques KPI, top 3 alertas con cierre rápido y mapa MapLibre interactivo (capas, filtros, clustering, popups + Google Maps)."

## Tasks

- T1 (S1-S4): Build shared Nordic Overland shell, auth entry screens, and dashboard route; route handlers remain containers and presentational components stay props-only. Commit: pending.
- T2 (S2-S4): Add focused UI verification and browser smoke checks for the implemented routes. Commit: pending.

## Log

- L1: vale, pues podemos pasar al siguiente punto de implementación?
- L2: Existing full-app assembly contains APIs and empty feature folders but no user-facing pages; the next coherent slice is UI foundation plus auth/dashboard.
