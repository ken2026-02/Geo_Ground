import { describe, expect, it } from "vitest";
import { idwPredict, nearestPredict } from "./idw";
import type { DerivedControlPoint } from "../../types/domain";

const points: DerivedControlPoint[] = [
  { id: "a", sourceRecordId: "a", x: 0, y: 0, z: 10, pointType: "rock_entry", dataQuality: "surveyed", baseWeight: 1, distanceWeight: 1, domainWeight: 1, outlierWeight: 1, finalWeight: 1, distanceFromPile: 0 },
  { id: "b", sourceRecordId: "b", x: 10, y: 0, z: 20, pointType: "rock_entry", dataQuality: "relative", baseWeight: 0.75, distanceWeight: 1, domainWeight: 1, outlierWeight: 1, finalWeight: 0.75, distanceFromPile: 10 }
];

describe("IDW and nearest fallback", () => {
  it("returns exact matches before interpolating", () => {
    expect(idwPredict(points, 0, 0, 2)).toBe(10);
  });

  it("uses nearest point when sparse fallback is required", () => {
    expect(nearestPredict(points, 9, 0)).toBe(20);
  });
});
