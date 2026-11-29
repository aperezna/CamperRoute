import { describe, expect, it } from "vitest";
import {
  computeNextRecurrence,
  evaluateAlert,
} from "../../../src/domain/alerts";

describe("evaluateAlert", () => {
  const base = {
    isActive: true,
    asOf: "2024-01-01T23:00:00.000Z",
    dueDate: "2024-01-08T00:00:00.000Z",
    currentKm: 10_000,
    dueKm: 11_500,
  } as const;

  it("returns paused without evaluating inactive alerts", () => {
    expect(evaluateAlert({ ...base, isActive: false, trigger: "hybrid" })).toEqual({
      severity: "paused",
      daysRemaining: 7,
      kmRemaining: 1_500,
      triggeringDimension: undefined,
    });
  });

  it("uses UTC calendar days and exact date thresholds", () => {
    expect(evaluateAlert({ ...base, trigger: "date" })).toMatchObject({
      severity: "urgent",
      daysRemaining: 7,
      triggeringDimension: "date",
    });
    expect(
      evaluateAlert({ ...base, trigger: "date", dueDate: "2024-01-31T23:59:59.000Z", asOf: "2024-01-01T00:00:01.000Z" }),
    ).toMatchObject({ severity: "upcoming", daysRemaining: 30 });
    expect(
      evaluateAlert({ ...base, trigger: "date", dueDate: "2023-12-31T00:00:00.000Z" }),
    ).toMatchObject({ severity: "overdue", daysRemaining: -1 });
    expect(
      evaluateAlert({ ...base, trigger: "date", dueDate: "2024-01-01T00:00:00.000Z" }),
    ).toMatchObject({ severity: "urgent", daysRemaining: 0 });
  });

  it("evaluates km alerts and exposes remaining metrics", () => {
    expect(
      evaluateAlert({ ...base, trigger: "km", currentKm: 10_999, dueKm: 11_499 }),
    ).toEqual({ severity: "urgent", daysRemaining: 7, kmRemaining: 500, triggeringDimension: "km" });
    expect(
      evaluateAlert({ ...base, trigger: "km", currentKm: 11_501, dueKm: 11_500 }),
    ).toMatchObject({ severity: "overdue", kmRemaining: -1, triggeringDimension: "km" });
    expect(
      evaluateAlert({ ...base, trigger: "km", currentKm: 11_500, dueKm: 11_500 }),
    ).toMatchObject({ severity: "urgent", kmRemaining: 0, triggeringDimension: "km" });
    expect(
      evaluateAlert({ ...base, trigger: "km", currentKm: 10_000, dueKm: 11_500 }),
    ).toMatchObject({ severity: "upcoming", kmRemaining: 1_500, triggeringDimension: "km" });
    expect(
      evaluateAlert({ ...base, trigger: "km", currentKm: 9_000, dueKm: 11_500 }),
    ).toMatchObject({ severity: "ok", kmRemaining: 2_500, triggeringDimension: "km" });
  });

  it("uses the more severe dimension for hybrid alerts", () => {
    expect(evaluateAlert({ ...base, trigger: "hybrid", currentKm: 11_501 })).toMatchObject({
      severity: "overdue",
      triggeringDimension: "km",
    });
    expect(evaluateAlert({ ...base, trigger: "hybrid", dueDate: "2024-01-08T00:00:00.000Z", currentKm: 10_000, dueKm: 12_000 })).toMatchObject({
      severity: "urgent",
      triggeringDimension: "date",
    });
    expect(evaluateAlert({ ...base, trigger: "hybrid", dueDate: "2024-03-01T00:00:00.000Z", currentKm: 11_000, dueKm: 11_500 })).toMatchObject({
      severity: "urgent",
      triggeringDimension: "km",
    });
    expect(evaluateAlert({ ...base, trigger: "hybrid", currentKm: 10_000, dueKm: 10_500 })).toMatchObject({
      severity: "urgent",
      triggeringDimension: "date",
    });
  });

  it("returns ok when a selected dimension has no target", () => {
    expect(evaluateAlert({ isActive: true, trigger: "date", asOf: base.asOf })).toEqual({
      severity: "ok",
      daysRemaining: undefined,
      kmRemaining: undefined,
      triggeringDimension: undefined,
    });
  });
});

describe("computeNextRecurrence", () => {
  it("clamps month ends and preserves leap-year calendar behavior", () => {
    expect(computeNextRecurrence({ isRecurring: true, isActive: true, completedAt: "2024-01-31T18:00:00.000Z", everyMonths: 1 })).toEqual({
      isActive: true,
      nextTargetDate: "2024-02-29T18:00:00.000Z",
      nextTargetKm: undefined,
    });
    expect(computeNextRecurrence({ isRecurring: true, isActive: true, completedAt: "2024-02-29T18:00:00.000Z", everyMonths: 12 })).toEqual({
      isActive: true,
      nextTargetDate: "2025-02-28T18:00:00.000Z",
      nextTargetKm: undefined,
    });
  });

  it("supports date-only, km-only, and combined recurrence from completion", () => {
    expect(computeNextRecurrence({ isRecurring: true, isActive: true, completedAt: "2024-04-15T12:00:00.000Z", everyMonths: 3 })).toMatchObject({
      nextTargetDate: "2024-07-15T12:00:00.000Z",
    });
    expect(computeNextRecurrence({ isRecurring: true, isActive: true, completedAt: "2024-04-15T12:00:00.000Z", completedKm: 12_000, everyKm: 5_000 })).toEqual({
      isActive: true,
      nextTargetDate: undefined,
      nextTargetKm: 17_000,
    });
    expect(computeNextRecurrence({ isRecurring: true, isActive: true, completedAt: "2024-04-15T12:00:00.000Z", everyMonths: 6, completedKm: 12_000, everyKm: 5_000 })).toEqual({
      isActive: true,
      nextTargetDate: "2024-10-15T12:00:00.000Z",
      nextTargetKm: 17_000,
    });
  });

  it("deactivates non-recurring alerts", () => {
    expect(computeNextRecurrence({ isRecurring: false, isActive: true, completedAt: "2024-04-15T12:00:00.000Z", everyMonths: 6, completedKm: 12_000, everyKm: 5_000 })).toEqual({
      isActive: false,
      nextTargetDate: undefined,
      nextTargetKm: undefined,
    });
  });
});
