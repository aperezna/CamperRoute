import { describe, expect, it } from "vitest";

import * as csvDomain from "../../../src/domain/csv";
import * as kpisDomain from "../../../src/domain/kpis";

describe("domain scaffold barrels", () => {
  it("loads the pure-domain public namespaces", () => {
    expect(csvDomain.parseCsv).toBeTypeOf("function");
    expect(csvDomain.normalizeCsv).toBeTypeOf("function");
    expect(csvDomain.generateCsvTemplate).toBeTypeOf("function");
    expect(kpisDomain.computeDashboardKpis).toBeTypeOf("function");
    expect(kpisDomain.computeRouteFinancialSummary).toBeTypeOf("function");
  });
});
