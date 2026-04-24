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

  it("accepts relative records with local x/y offsets", () => {
    const record: NearbyRecord = {
      id: "rel-xy",
      recordType: "anchor",
      dataQuality: "relative",
      x: 6,
      y: -4,
      collarRL: 33,
      azimuthDeg: 90,
      inclinationDeg: -20,
      totalLength: 10,
      rockEntryDepthFromCollar: 4
    };
    const issues = validateRecord(record);
    expect(issues.some((issue) => issue.severity === "error")).toBe(false);
  });

  it("accepts estimated records with local x/y offsets", () => {
    const record: NearbyRecord = {
      id: "est-xy",
      recordType: "anchor",
      dataQuality: "estimated",
      x: 10,
      y: 3,
      collarRL: 33,
      azimuthDeg: 85,
      inclinationDeg: -18,
      totalLength: 12,
      rockEntryDepthFromCollar: 5
    };
    const issues = validateRecord(record);
    expect(issues.some((issue) => issue.severity === "error")).toBe(false);
  });
});
