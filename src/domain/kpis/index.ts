export interface KpiRoute { id: string; totalKm: number; totalDays: number; totalNights: number; completed?: boolean; cities?: readonly string[]; countries?: readonly string[] }
export interface KpiExpense { routeId?: string; category: string; amountEur: number }
export interface DashboardKpiInput { routes: readonly KpiRoute[]; expenses: readonly KpiExpense[]; maintenanceAndFixed: readonly KpiExpense[] }
export interface SpendByCategory { category: string; amountEur: number; percentage: number }
export interface DashboardKpis {
  totalKm: number; totalRoutes: number; totalDays: number; totalNights: number; uniqueCountriesCount: number; uniqueCitiesCount: number;
  avgKmPerDay: number | null; longestRouteByKm: KpiRoute | null; longestRouteByDays: KpiRoute | null;
  totalTripSpendEur: number; totalMaintenanceAndFixedEur: number; avgCostPerDayEur: number | null; directCostPerKmEur: number | null; integralCostPerKmEur: number | null; spendByCategory: SpendByCategory[];
}
export interface RouteFinancialInput { days: number; totalKm: number; expenses: readonly KpiExpense[] }
export interface RouteFinancialSummary { totalSpendEur: number; costPerDayEur: number | null; costPerKmEur: number | null; byCategory: Map<string, number> }

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const cents = (value: number) => Math.round(value * 100);
const euros = (value: number) => round2(value / 100);
const normalized = (value: string) => value.trim().toLocaleLowerCase();
function sum(expenses: readonly KpiExpense[]): number { return expenses.reduce((total, item) => total + cents(item.amountEur), 0); }
function categoryTotals(expenses: readonly KpiExpense[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const item of expenses) totals.set(item.category, (totals.get(item.category) ?? 0) + cents(item.amountEur));
  return totals;
}
function spendByCategory(expenses: readonly KpiExpense[], total: number): SpendByCategory[] {
  return [...categoryTotals(expenses)].map(([category, amount]) => ({ category, amountEur: euros(amount), percentage: total > 0 ? round2((amount * 100) / total) : 0 })).sort((a, b) => b.amountEur - a.amountEur || a.category.localeCompare(b.category));
}
function ratio(amount: number, denominator: number): number | null { return denominator > 0 ? euros(amount / denominator) : null; }

export function computeDashboardKpis(input: DashboardKpiInput): DashboardKpis {
  let totalKm = 0; let totalDays = 0; let totalNights = 0; const cities = new Set<string>(); const countries = new Set<string>();
  for (const route of input.routes) {
    totalKm += route.totalKm; totalDays += route.totalDays; totalNights += route.totalNights;
    for (const city of route.cities ?? []) { const value = normalized(city); if (value) cities.add(value); }
    for (const country of route.countries ?? []) { const value = normalized(country); if (value) countries.add(value); }
  }
  const totalTrip = sum(input.expenses); const fixed = sum(input.maintenanceAndFixed);
  const longest = (field: "totalKm" | "totalDays") => input.routes.length === 0 ? null : input.routes.reduce((a, b) => b[field] > a[field] ? b : a);
  return { totalKm, totalRoutes: input.routes.length, totalDays, totalNights, uniqueCountriesCount: countries.size, uniqueCitiesCount: cities.size,
    avgKmPerDay: totalDays > 0 ? round2(totalKm / totalDays) : null, longestRouteByKm: longest("totalKm"), longestRouteByDays: longest("totalDays"),
    totalTripSpendEur: euros(totalTrip), totalMaintenanceAndFixedEur: euros(fixed), avgCostPerDayEur: ratio(totalTrip, totalDays), directCostPerKmEur: ratio(totalTrip, totalKm), integralCostPerKmEur: ratio(totalTrip + fixed, totalKm), spendByCategory: spendByCategory(input.expenses, totalTrip) };
}

export function computeRouteFinancialSummary(input: RouteFinancialInput): RouteFinancialSummary {
  const total = sum(input.expenses); const byCategory = new Map<string, number>();
  for (const item of input.expenses) byCategory.set(item.category, euros((byCategory.get(item.category) ? cents(byCategory.get(item.category)!) : 0) + cents(item.amountEur)));
  return { totalSpendEur: euros(total), costPerDayEur: input.days > 0 ? euros(total / input.days) : null, costPerKmEur: input.totalKm > 0 ? euros(total / input.totalKm) : null, byCategory };
}
