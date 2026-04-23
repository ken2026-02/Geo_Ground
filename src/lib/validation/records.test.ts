import { describe, expect, it } from "vitest";
import { validateRecord } from "./records";
import type { NearbyRecord } from "../../types/domain";

describe("validateRecord", () => {
  it("flags impossible geometry and missing location data", () => {
    const record: NearbyRecord = {
      id: "bad",
      recordType: "anchor",
      dataQuality: "relative",
      collarRL: 20,
      azimuthDeg: 400,
      totalLength: 4,
      rockEntryDepthFromCollar: 5
    };
    const issues = validateRecord(record);
    expect(issues.some((issue) => issue.field === "azimuthDeg" && issue.severity === "error")).toBe(true);
    expect(issues.some((issue) => issue.field === "rockEntryDepthFromCollar" && issue.severity === "error")).toBe(true);
    expect(issues.some((issue) => issue.field === "location" && issue.severity === "error")).toBe(true);
    expect(issues.some((issue) => issue.field === "toeRL")).toBe(false);
  });
});
