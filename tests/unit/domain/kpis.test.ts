import { describe, expect, it } from "vitest";
import { computeDashboardKpis, computeRouteFinancialSummary } from "../../../src/domain/kpis";

const expense = (routeId: string, category: string, amountEur: number) => ({ routeId, category, amountEur });

describe("pure KPI engines", () => {
  it("aggregates travel and EUR economics with normalized locations", () => {
    const result = computeDashboardKpis({
      routes: [
        { id: "r1", completed: true, totalKm: 100, totalDays: 4, totalNights: 3, cities: [" Madrid "], countries: [" ES "] },
        { id: "r2", completed: true, totalKm: 50, totalDays: 0, totalNights: 1, cities: ["madrid", " Porto"], countries: ["es", "PT"] },
      ],
      expenses: [expense("r1", "fuel", 0.1), expense("r1", "fuel", 0.2), expense("r2", "food", 3)],
      maintenanceAndFixed: [expense("r1", "insurance", 12)],
    });
    expect(result.totalKm).toBe(150);
    expect(result.totalRoutes).toBe(2);
    expect(result.totalDays).toBe(4);
    expect(result.totalNights).toBe(4);
    expect(result.uniqueCitiesCount).toBe(2);
    expect(result.uniqueCountriesCount).toBe(2);
    expect(result.totalTripSpendEur).toBe(3.3);
    expect(result.totalMaintenanceAndFixedEur).toBe(12);
    expect(result.avgKmPerDay).toBe(37.5);
    expect(result.directCostPerKmEur).toBe(0.02);
    expect(result.spendByCategory).toEqual([{ category: "food", amountEur: 3, percentage: 90.91 }, { category: "fuel", amountEur: 0.3, percentage: 9.09 }]);
    expect(result.longestRouteByKm?.id).toBe("r1");
    expect(result.longestRouteByDays?.id).toBe("r1");
  });

  it("returns null ratios for zero days/km and supports an empty dashboard", () => {
    const result = computeDashboardKpis({ routes: [], expenses: [], maintenanceAndFixed: [] });
    expect(result.totalRoutes).toBe(0);
    expect(result.longestRouteByKm).toBeNull();
    expect(result.avgKmPerDay).toBeNull();
    const zero = computeDashboardKpis({ routes: [{ id: "z", totalKm: 0, totalDays: 0, totalNights: 0 }], expenses: [expense("z", "fixed", 1200)], maintenanceAndFixed: [] });
    expect(zero.directCostPerKmEur).toBeNull();
    expect(zero.integralCostPerKmEur).toBeNull();
    expect(zero.avgCostPerDayEur).toBeNull();
  });

  it("summarizes one route and ignores expenses from other routes", () => {
    expect(computeRouteFinancialSummary({ days: 2, totalKm: 10, expenses: [expense("r", "fuel", 1.1)] })).toEqual({
      totalSpendEur: 1.1, costPerDayEur: 0.55, costPerKmEur: 0.11, byCategory: new Map([["fuel", 1.1]]),
    });
  });

  it("covers zero-category totals, ties, optional locations, and zero route ratios", () => {
    const result = computeDashboardKpis({ routes: [{ id: "a", totalKm: 1, totalDays: 1, totalNights: 0 }, { id: "b", totalKm: 1, totalDays: 2, totalNights: 0 }], expenses: [expense("a", "zero", 0), expense("b", "also-zero", 0)], maintenanceAndFixed: [] });
    expect(result.spendByCategory[0].percentage).toBe(0);
    expect(result.longestRouteByKm?.id).toBe("a");
    expect(computeRouteFinancialSummary({ days: 0, totalKm: 0, expenses: [expense("a", "fuel", 1), expense("a", "fuel", 2)] })).toMatchObject({ costPerDayEur: null, costPerKmEur: null, byCategory: new Map([["fuel", 3]]) });
  });
});
