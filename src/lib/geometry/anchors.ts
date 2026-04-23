import type { AnchorLine, AppSettings, NormalisedRecord, Point3D } from "../../types/domain";
import { degreesToRadians } from "./coordinates";

export function vectorFromAzimuthInclination(
  azimuthDeg: number,
  inclinationDeg: number,
  convention: AppSettings["inclinationConvention"]
) {
  const azimuth = degreesToRadians(azimuthDeg);
  const inclination = degreesToRadians(inclinationDeg);
  if (convention === "from_vertical") {
    const horizontal = Math.sin(inclination);
    return {
      x: horizontal * Math.sin(azimuth),
      y: horizontal * Math.cos(azimuth),
      z: -Math.cos(inclination)
    };
  }

  const horizontal = Math.cos(inclination);
  return {
    x: horizontal * Math.sin(azimuth),
    y: horizontal * Math.cos(azimuth),
    z: Math.sin(inclination)
  };
}

export function pointAlongLine(collar: Point3D, direction: Point3D, distance: number): Point3D {
  return {
    x: collar.x + direction.x * distance,
    y: collar.y + direction.y * distance,
    z: collar.z + direction.z * distance
  };
}

export function buildAnchorLine(record: NormalisedRecord, settings: AppSettings): AnchorLine | undefined {
  if (record.azimuthDeg === undefined || record.inclinationDeg === undefined || record.totalLength === undefined) {
    return undefined;
  }
  const collar = { x: record.normalisedX, y: record.normalisedY, z: record.normalisedCollarRL };
  const direction = vectorFromAzimuthInclination(record.azimuthDeg, record.inclinationDeg, settings.inclinationConvention);
  return {
    sourceRecordId: record.id,
    collar,
    toe: pointAlongLine(collar, direction, record.totalLength),
    rockEntry:
      record.rockEntryDepthFromCollar !== undefined
        ? pointAlongLine(collar, direction, record.rockEntryDepthFromCollar)
        : undefined,
    rockExit:
      record.rockExitDepthFromCollar !== undefined
        ? pointAlongLine(collar, direction, record.rockExitDepthFromCollar)
        : undefined
  };
}
