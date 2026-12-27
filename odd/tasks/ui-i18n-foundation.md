# Bilingual UI foundation

## Specs

- S1: "la aplicación tiene que ser multilingue entre ingles y español. Así que tenlo en cuenta para toda la interfaz de usuario"
- S2: The first visit detects the browser language, supporting Spanish and English with English as fallback.
- S3: The user's explicit language choice persists for future visits.
- S4: The MVP does not duplicate routes with `/es` and `/en` prefixes; language is a UI preference.

## Tasks

- T1 (S1-S4): Add a shared bilingual dictionary/provider and a visible language switcher, then translate the existing UI surfaces. Commit: pending.
- T2 (S1-S4): Verify locale detection, persistence, typecheck, lint, build and browser smoke checks. Commit: pending.

## Log

- L1: antes de continuar con las pantallas, decirte que la aplicación tiene que ser multilingue entre ingles y español. Así que ten en cuenta esto para toda la interfaz de usuario
- L2: User selected browser-language detection for the initial locale and persistent preference for the chosen locale.
- L3: el idioma español debe ser español de españa, no español de argentina
