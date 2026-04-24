import type { AppSettings, CurrentPile, NearbyRecord, NormalisedRecord } from "../../types/domain";

export const degreesToRadians = (degrees: number) => (degrees * Math.PI) / 180;

export const relativeToXY = (distance: number, bearingDeg: number) => {
  const radians = degreesToRadians(bearingDeg);
  return {
    x: distance * Math.sin(radians),
    y: distance * Math.cos(radians)
  };
};

export function normaliseRecord(record: NearbyRecord, pile: CurrentPile): NormalisedRecord | undefined {
  const warnings: string[] = [];
  const collarRL = record.collarRL;
  if (collarRL === undefined || Number.isNaN(collarRL)) return undefined;

  if (record.dataQuality === "surveyed" && record.x !== undefined && record.y !== undefined) {
    return {
      ...record,
      normalisedX: pile.localMode ? record.x - (pile.x ?? 0) : record.x,
      normalisedY: pile.localMode ? record.y - (pile.y ?? 0) : record.y,
      normalisedCollarRL: collarRL,
      normalisationWarnings: warnings
    };
  }

  if (record.dataQuality === "relative" && record.x !== undefined && record.y !== undefined) {
    warnings.push("Relative record uses local x/y offsets from the selected pile.");
    return {
      ...record,
      normalisedX: (pile.x ?? 0) + record.x,
      normalisedY: (pile.y ?? 0) + record.y,
      normalisedCollarRL: collarRL,
      normalisationWarnings: warnings
    };
  }

  if (record.dataQuality === "relative" && record.horizontalDistance !== undefined && record.bearingFromCurrentPileDeg !== undefined) {
    const local = relativeToXY(record.horizontalDistance, record.bearingFromCurrentPileDeg);
    return {
      ...record,
      normalisedX: (pile.x ?? 0) + local.x,
      normalisedY: (pile.y ?? 0) + local.y,
      normalisedCollarRL: collarRL,
      normalisationWarnings: warnings
    };
  }

  if (record.dataQuality === "estimated" && record.x !== undefined && record.y !== undefined) {
    warnings.push("Estimated record uses local x/y offsets from the selected pile.");
    return {
      ...record,
      normalisedX: (pile.x ?? 0) + record.x,
      normalisedY: (pile.y ?? 0) + record.y,
      normalisedCollarRL: collarRL,
      normalisationWarnings: warnings
    };
  }

  if (record.dataQuality === "estimated" && record.estimatedDistanceMin !== undefined && record.estimatedDistanceMax !== undefined) {
    const bearing = record.estimatedBearingDeg ?? record.bearingFromCurrentPileDeg ?? 0;
    const midpoint = (record.estimatedDistanceMin + record.estimatedDistanceMax) / 2;
    const local = relativeToXY(midpoint, bearing);
    warnings.push("Estimated nominal location uses midpoint distance and estimated bearing.");
    return {
      ...record,
      normalisedX: (pile.x ?? 0) + local.x,
      normalisedY: (pile.y ?? 0) + local.y,
      normalisedCollarRL: collarRL,
      normalisationWarnings: warnings
    };
  }

  return undefined;
}

export function normaliseRecords(records: NearbyRecord[], pile: CurrentPile) {
  return records
    .map((record) => normaliseRecord(record, pile))
    .filter((record): record is NormalisedRecord => Boolean(record));
}

export function distance2D(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pileXY(pile: CurrentPile) {
  return { x: pile.x ?? 0, y: pile.y ?? 0 };
}

export function resolveBaseWeight(record: NearbyRecord, settings: AppSettings) {
  return settings.qualityWeights[record.dataQuality];
}
