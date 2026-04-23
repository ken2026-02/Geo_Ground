import { describe, expect, it } from "vitest";
import { weightedPlaneFit } from "./planeFit";
import type { DerivedControlPoint } from "../../types/domain";

const point = (id: string, x: number, y: number, z: number): DerivedControlPoint => ({
  id,
  sourceRecordId: id,
  x,
  y,
  z,
  pointType: "rock_entry",
  dataQuality: "surveyed",
  baseWeight: 1,
  distanceWeight: 1,
  domainWeight: 1,
  outlierWeight: 1,
  finalWeight: 1,
  distanceFromPile: Math.hypot(x, y)
});

describe("weightedPlaneFit", () => {
  it("fits a local plane z = ax + by + c", () => {
    const fit = weightedPlaneFit([point("a", 0, 0, 10), point("b", 10, 0, 12), point("c", 0, 10, 13), point("d", 10, 10, 15)]);
    expect(fit?.predict(5, 5)).toBeCloseTo(12.5);
    expect(fit?.rmse).toBeLessThan(0.001);
  });
});
