import { describe, expect, it } from "vitest";
import { buildAnchorLine } from "./anchors";
import { defaultSettings } from "../../sample-data/demoData";
import type { NormalisedRecord } from "../../types/domain";

describe("buildAnchorLine", () => {
  it("derives toe and rock entry points along the anchor vector", () => {
    const record: NormalisedRecord = {
      id: "A1",
      recordType: "anchor",
      dataQuality: "surveyed",
      x: 0,
      y: 0,
      collarRL: 100,
      azimuthDeg: 90,
      inclinationDeg: -30,
      totalLength: 10,
      rockEntryDepthFromCollar: 4,
      normalisedX: 0,
      normalisedY: 0,
      normalisedCollarRL: 100,
      normalisationWarnings: []
    };
    const line = buildAnchorLine(record, defaultSettings);
    expect(line?.toe.x).toBeCloseTo(8.660, 3);
    expect(line?.toe.z).toBeCloseTo(95);
    expect(line?.rockEntry?.x).toBeCloseTo(3.464, 3);
    expect(line?.rockEntry?.z).toBeCloseTo(98);
  });
});
