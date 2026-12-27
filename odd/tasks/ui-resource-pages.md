# Resource pages UI slice

## Specs

- S1: "venga continuamos"
- S2: "[UI-03] `/routes` — Listado/buscador de rutas, filtros por estado, modal de borrado seguro con opción de conservar PDIs."
- S3: "[UI-06] `/pois` — Vista dual Mapa + Tabla de PDIs (Visitados & Wishlist), filtros y alta rápida con botón GPS 1 clic."
- S4: "[UI-07] `/vehicles` y `/vehicles/[id]` — Selector multi-vehículo, dimensiones, actualización odómetro y libro de mantenimiento en 3 ámbitos."

## Tasks

- T1 (S1-S4): Implement truthful resource landing pages for routes, POIs, and vehicles using the existing AppShell; do not invent API data or dead controls. Commit: pending.
- T2 (S1-S4): Verify the new routes with typecheck, lint, build, and browser smoke checks. Commit: pending.

## Log

- L1: venga continuamos
- L2: The previous UI slice shipped login, register, onboarding, dashboard, and responsive shell. The next coherent slice is resource landing pages for routes, POIs, and vehicles while their full REST-backed interactions remain future work.
