import { describe, expect, it } from "vitest";
import { generateCsvTemplate, normalizeCsv, parseCsv } from "../../../src/domain/csv";

const header = "ruta_codigo,nombre_ruta,orden,ciudad,pais,km_etapa,fecha_llegada,noches,que_ver,tipo_pernocta,observaciones,lat,lng";
describe("pure CSV engine", () => {
  it("supports BOM, quoted commas/newlines, formula sanitization, grouping, and geocoding", () => {
    const result = parseCsv(`\uFEFF${header}\nR1,"Costa, norte",2,"Mar\nina",España,10,2026-02-03,1,"Museo; ;Plaza",camping,"=CMD|x",,-3.7038\nR1,"Costa, norte",1,Madrid,España,5,2026-02-01,0,,, ,40.4,-3.7`);
    expect(result.errors.map(error => error.column)).toContain("lat");
    expect(result.routes[0].stages[1].thingsToSee).toEqual(["Museo", "Plaza"]);
    expect(result.routes[0].stages[1].observations).toBe("'=CMD|x");
    expect(result.routes[0].stages[1].needsGeocoding).toBe(true);
  });
  it("autodetects semicolon and templates round-trip", () => { const result = parseCsv(generateCsvTemplate(";")); expect(result.delimiter).toBe(";"); expect(result.errors).toEqual([]); expect(result.routes).toHaveLength(2); });
  it("reports exact validation, duplicate order, and conflicting names", () => {
    const result = parseCsv([header, "R1,Uno,1,Madrid,ES,1,2026-02-30,0,,,,1,", "R1,Dos,1,Porto,PT,-1,,,,,,,"].join("\n"));
    expect(result.errors.map(error => error.column)).toEqual(expect.arrayContaining(["fecha_llegada", "lng", "km_etapa", "orden"]));
    expect(result.errors[0]).toMatchObject({ line: 2, column: "fecha_llegada" }); expect(result.warnings[0].line).toBe(3);
  });
  it("blocks more than 150 rows", () => { const rows = Array.from({ length: 151 }, () => "R,Route,1,Madrid,ES,1,,,,,,,"); const result = parseCsv([header, ...rows].join("\n")); expect(result.errors.some(error => error.message.includes("150"))).toBe(true); });
  it("supports comma input and rejects missing headers", () => { expect(parseCsv("ruta_codigo,nombre_ruta\nR,Name").errors[0].line).toBe(1); });
  it("blocks size, malformed quoting, invalid optional values, and coordinate ranges", () => {
    expect(parseCsv("x".repeat(2 * 1024 * 1024 + 1)).errors[0].message).toContain("2 MB");
    expect(parseCsv(`${header}\nR,"broken`).errors[0].message).toContain("malformado");
    const result = parseCsv([header, "R,Name,1,Madrid,ES,1,,x,,,,91,181"].join("\n"));
    expect(result.errors.map(error => error.column)).toEqual(expect.arrayContaining(["noches", "lat", "lng"]));
  });
  it("accepts valid optional fields, CRLF, empty values, and byte input", () => {
    const csv = `${header}\r\nR,-Ruta,1,Madrid,ES,0,,0,"A; ;B",libre,"note",,`;
    const result = parseCsv(new TextEncoder().encode(csv));
    expect(result.errors).toEqual([]); expect(result.routes[0].stages[0].thingsToSee).toEqual(["A", "B"]); expect(result.routes[0].stages[0].needsGeocoding).toBe(true);
  });
  it("covers escaped quotes, malformed date syntax, required columns, and empty records", () => {
    const quoted = parseCsv(`${header}\nR,"Name ""quoted""",1,Madrid,ES,1,2026-1-1,,,,,,`);
    expect(quoted.errors.some(error => error.column === "fecha_llegada")).toBe(true);
    const missing = parseCsv(`${header}\n,,,,,,,,,,,,`);
    expect(missing.errors.some(error => error.column === "ruta_codigo")).toBe(true);
    expect(parseCsv(`${header}\nR`).errors.length).toBeGreaterThan(0);
    expect(parseCsv(`${header}\n`).routes).toEqual([]);
    expect(parseCsv("").errors[0].column).toBe("cabecera");
    expect(normalizeCsv(generateCsvTemplate(",")).errors).toEqual([]);
  });
});
