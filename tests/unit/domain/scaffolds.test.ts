import { describe, expect, it } from "vitest";

import * as csvDomain from "../../../src/domain/csv";
import * as kpisDomain from "../../../src/domain/kpis";

describe("domain scaffold barrels", () => {
  it("loads the reserved pure-domain namespaces", () => {
    expect(Object.keys(csvDomain)).toEqual([]);
    expect(Object.keys(kpisDomain)).toEqual([]);
  });
});
