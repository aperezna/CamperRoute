import { describe, expect, it } from "vitest";
import { calculateTotalKm, reorderStages, type RouteStage } from "../../../src/domain/routes";

const stage = (id: string, stageKm: number, orderIndex = 1): RouteStage => ({
  id,
  stageKm,
  orderIndex,
});

describe("route domain", () => {
  describe("calculateTotalKm", () => {
    it("sums stage kilometres, including decimal values, without a manual override", () => {
      expect(calculateTotalKm([stage("a", 1.1), stage("b", 2.2)], false, 99)).toBeCloseTo(3.3);
    });

    it("keeps the manual total when the override is enabled", () => {
      expect(calculateTotalKm([stage("a", 10), stage("b", 20)], true, 42.5)).toBe(42.5);
    });

    it("handles empty and single-stage routes", () => {
      expect(calculateTotalKm([], false, 7)).toBe(0);
      expect(calculateTotalKm([stage("a", 12.75)], false, 7)).toBe(12.75);
    });
  });

  describe("reorderStages", () => {
    it("reorders stages and normalizes order indexes from one through N", () => {
      const stages = [stage("a", 1, 1), stage("b", 2, 2), stage("c", 3, 3)];

      expect(reorderStages(stages, ["b", "c", "a"])).toEqual([
        stage("b", 2, 1),
        stage("c", 3, 2),
        stage("a", 1, 3),
      ]);
    });

    it("supports moving the last stage to the first position", () => {
      expect(reorderStages([stage("a", 1), stage("b", 2), stage("c", 3)], ["c", "a", "b"])).toEqual([
        stage("c", 3, 1),
        stage("a", 1, 2),
        stage("b", 2, 3),
      ]);
    });

    it("accepts empty and single-stage reorders", () => {
      expect(reorderStages([], [])).toEqual([]);
      expect(reorderStages([stage("a", 1, 9)], ["a"])).toEqual([stage("a", 1, 1)]);
    });

    it.each([
      [[stage("a", 1), stage("a", 2)], ["a", "a"], "Duplicate stage ID"],
      [[stage("a", 1), stage("b", 2)], ["a", "a"], "Duplicate stage ID"],
      [[stage("a", 1), stage("b", 2)], ["a"], "Missing stage ID"],
      [[stage("a", 1)], ["unknown"], "Unknown stage ID"],
    ])("rejects invalid IDs", (stages, ids, message) => {
      expect(() => reorderStages(stages, ids)).toThrow(message);
    });
  });
});
