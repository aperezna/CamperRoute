export interface CsvDiagnostic { line: number; column: string; message: string; blocking: true }
export interface CsvWarning { line: number; column: string; message: string }
export interface CsvStage { order: number; city: string; country: string; km: number; arrivalDate?: string; nights?: number; thingsToSee: string[]; overnightType?: string; observations?: string; lat?: number; lng?: number; needsGeocoding: boolean }
export interface CsvRoute { code: string; name: string; stages: CsvStage[] }
export interface CsvParseResult { routes: CsvRoute[]; errors: CsvDiagnostic[]; warnings: CsvWarning[]; delimiter: "," | ";" }
const HEADERS = ["ruta_codigo", "nombre_ruta", "orden", "ciudad", "pais", "km_etapa", "fecha_llegada", "noches", "que_ver", "tipo_pernocta", "observaciones", "lat", "lng"];
const MAX_BYTES = 2 * 1024 * 1024;
const textDanger = /^[=+\-@\t\r]/;
const sanitize = (value: string) => textDanger.test(value) ? `'${value}` : value;
const validDate = (value: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [y, m, d] = value.split("-").map(Number); const date = new Date(Date.UTC(y, m - 1, d)); return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d; };
function parseRows(text: string, delimiter: "," | ";"): string[][] {
  const rows: string[][] = [[]]; let value = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) { const char = text[i];
    if (quoted) { if (char === '"' && text[i + 1] === '"') { value += '"'; i += 1; } else if (char === '"') quoted = false; else value += char; continue; }
    if (char === '"' && value === "") quoted = true; else if (char === delimiter) { rows.at(-1)!.push(value); value = ""; } else if (char === "\n" || char === "\r") { if (char === "\r" && text[i + 1] === "\n") i += 1; rows.at(-1)!.push(value); value = ""; rows.push([]); } else value += char;
  }
  if (quoted) throw new Error("Malformed quoted field");
  if (value || rows.at(-1)!.length) rows.at(-1)!.push(value); if (!rows.at(-1)!.length) rows.pop(); return rows;
}
const delimiterOf = (text: string): "," | ";" => (text.split(/\r?\n/, 1)[0].split(";").length > text.split(/\r?\n/, 1)[0].split(",").length ? ";" : ",");
const error = (line: number, column: string, message: string): CsvDiagnostic => ({ line, column, message, blocking: true });

export function parseCsv(input: string | Uint8Array): CsvParseResult {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input; const raw = typeof input === "string" ? input : new TextDecoder().decode(input); const delimiter = delimiterOf(raw.replace(/^\uFEFF/, ""));
  if (bytes.byteLength > MAX_BYTES) return { routes: [], errors: [error(1, "archivo", "El CSV supera el límite de 2 MB")], warnings: [], delimiter };
  const text = raw.replace(/^\uFEFF/, ""); let rows: string[][];
  try { rows = parseRows(text, delimiter); } catch { return { routes: [], errors: [error(1, "archivo", "CSV malformado")], warnings: [], delimiter }; }
  const errors: CsvDiagnostic[] = []; const warnings: CsvWarning[] = []; const header = rows.shift() ?? [];
  if (HEADERS.some((name, index) => header[index]?.trim() !== name)) { errors.push(error(1, "cabecera", "Falta una columna obligatoria o el orden de columnas es inválido")); return { routes: [], errors, warnings, delimiter }; }
  if (rows.length > 150) errors.push(error(152, "archivo", "El CSV supera las 150 filas de datos"));
  const groups = new Map<string, CsvRoute>(); const orders = new Map<string, Set<number>>();
  rows.slice(0, 150).forEach((row, index) => { const line = index + 2; const value = (column: number) => row[column]?.trim() ?? ""; const [code, name, orderText, city, country, kmText, date, nightsText, things, type, observations, latText, lngText] = HEADERS.map((_, column) => value(column));
    for (const [column, field] of [["ruta_codigo", code], ["nombre_ruta", name], ["orden", orderText], ["ciudad", city], ["pais", country], ["km_etapa", kmText]] as const) if (!field) errors.push(error(line, column, `Campo obligatorio vacío: ${column}`));
    const order = Number(orderText); const km = Number(kmText); const nights = nightsText ? Number(nightsText) : undefined; const lat = latText ? Number(latText) : undefined; const lng = lngText ? Number(lngText) : undefined;
    if (!Number.isInteger(order) || order < 1) errors.push(error(line, "orden", "Debe ser un entero mayor o igual a 1"));
    if (!Number.isFinite(km) || km < 0) errors.push(error(line, "km_etapa", "Debe ser un número mayor o igual a 0"));
    if (date && !validDate(date)) errors.push(error(line, "fecha_llegada", "Debe ser una fecha real YYYY-MM-DD"));
    if (nightsText && (!Number.isInteger(nights) || nights! < 0)) errors.push(error(line, "noches", "Debe ser un entero mayor o igual a 0"));
    if ((latText === "") !== (lngText === "")) errors.push(error(line, latText === "" ? "lat" : "lng", "lat y lng deben venir juntos"));
    if (lat !== undefined && (!Number.isFinite(lat) || lat < -90 || lat > 90)) errors.push(error(line, "lat", "Debe estar entre -90 y 90"));
    if (lng !== undefined && (!Number.isFinite(lng) || lng < -180 || lng > 180)) errors.push(error(line, "lng", "Debe estar entre -180 y 180"));
    let route = groups.get(code); if (!route) { route = { code, name: sanitize(name), stages: [] }; groups.set(code, route); orders.set(code, new Set()); } else if (route.name !== sanitize(name)) warnings.push({ line, column: "nombre_ruta", message: "Nombre distinto para el mismo ruta_codigo" });
    const seen = orders.get(code)!; if (seen.has(order)) { errors.push(error(line, "orden", "Orden duplicado dentro de la ruta")); return; } seen.add(order);
    route.stages.push({ order, city: sanitize(city), country: sanitize(country), km, ...(date ? { arrivalDate: date } : {}), ...(nights !== undefined ? { nights } : {}), thingsToSee: things.split(";").map(sanitize).map(s => s.trim()).filter(Boolean), ...(type ? { overnightType: sanitize(type) } : {}), ...(observations ? { observations: sanitize(observations) } : {}), ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}), needsGeocoding: lat === undefined || lng === undefined });
  });
  for (const route of groups.values()) route.stages.sort((a, b) => a.order - b.order); return { routes: [...groups.values()], errors, warnings, delimiter };
}
export function normalizeCsv(input: string | Uint8Array): CsvParseResult { return parseCsv(input); }
const cell = (value: string, delimiter: "," | ";") => /["\r\n]/.test(value) || value.includes(delimiter) ? `"${value.replaceAll('"', '""')}"` : value;
export function generateCsvTemplate(delimiter: "," | ";" = ","): string { const rows = [HEADERS, ["RUTA-001", "Ruta de ejemplo", "1", "Madrid", "España", "10", "2026-06-01", "1", "Museo; Plaza", "camping", "Ejemplo", "40.4", "-3.7"], ["RUTA-002", "Ruta costera", "1", "Porto", "Portugal", "0", "", "0", "", "libre", "", "", ""]]; return rows.map(row => row.map(value => cell(value, delimiter)).join(delimiter)).join("\n"); }
