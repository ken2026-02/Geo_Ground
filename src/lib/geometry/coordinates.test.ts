import { describe, expect, it } from "vitest";
import { relativeToXY } from "./coordinates";

describe("relativeToXY", () => {
  it("converts clockwise bearing from north into local x/y", () => {
    expect(relativeToXY(10, 0)).toEqual({ x: 0, y: 10 });
    expect(relativeToXY(10, 90).x).toBeCloseTo(10);
    expect(relativeToXY(10, 90).y).toBeCloseTo(0);
  });
});
