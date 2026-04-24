import type { NearbyRecord, ValidationIssue } from "../../types/domain";

export function validateRecord(record: NearbyRecord): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (severity: "error" | "warning", field: string, message: string) =>
    issues.push({ recordId: record.id, severity, field, message });

  if (record.collarRL === undefined) add("error", "collarRL", "Missing collar RL.");
  if (record.azimuthDeg !== undefined && (record.azimuthDeg < 0 || record.azimuthDeg >= 360)) {
    add("error", "azimuthDeg", "Azimuth must be from 0 inclusive to 360 exclusive.");
  }
  if (record.inclinationDeg !== undefined && Math.abs(record.inclinationDeg) > 90) {
    add("error", "inclinationDeg", "Inclination must be between -90 and 90 degrees.");
  }
  if (record.totalLength !== undefined && record.totalLength <= 0) add("error", "totalLength", "Total length must be positive.");
  if (
    record.rockEntryDepthFromCollar !== undefined &&
    record.totalLength !== undefined &&
    record.rockEntryDepthFromCollar > record.totalLength
  ) {
    add("error", "rockEntryDepthFromCollar", "Rock entry depth cannot exceed total length.");
  }
  if (record.horizontalDistance !== undefined && record.horizontalDistance < 0) {
    add("error", "horizontalDistance", "Horizontal distance cannot be negative.");
  }
  if (record.estimatedDistanceMin !== undefined && record.estimatedDistanceMin < 0) {
    add("error", "estimatedDistanceMin", "Estimated minimum distance cannot be negative.");
  }
  if (
    record.estimatedDistanceMin !== undefined &&
    record.estimatedDistanceMax !== undefined &&
    record.estimatedDistanceMin > record.estimatedDistanceMax
  ) {
    add("error", "estimatedDistanceMax", "Estimated distance maximum must be at least the minimum.");
  }
  if (record.dataQuality === "surveyed" && (record.x === undefined || record.y === undefined)) {
    add("error", "location", "Surveyed records require X and Y coordinates.");
  }
  if (
    record.dataQuality === "relative" &&
    !(
      (record.x !== undefined && record.y !== undefined) ||
      (record.horizontalDistance !== undefined && record.bearingFromCurrentPileDeg !== undefined)
    )
  ) {
    add("error", "location", "Relative records require local x/y offsets or distance and bearing from the current pile.");
  }
  if (
    record.dataQuality === "estimated" &&
    !(
      (record.x !== undefined && record.y !== undefined) ||
      (record.estimatedDistanceMin !== undefined && record.estimatedDistanceMax !== undefined)
    )
  ) {
    add("error", "location", "Estimated records require local x/y offsets or an estimated distance range.");
  }
  if (record.dataQuality === "estimated" && record.estimatedBearingDeg === undefined) {
    add("warning", "estimatedBearingDeg", "Estimated record has no bearing; nominal north bearing will be used.");
  }
  if (record.collarRL !== undefined && Math.abs(record.collarRL) > 500) {
    add("warning", "collarRL", "Collar RL magnitude is unusual; check RL units and datum.");
  }
  return issues;
}

export function validateRecords(records: NearbyRecord[]) {
  return records.flatMap(validateRecord);
}
