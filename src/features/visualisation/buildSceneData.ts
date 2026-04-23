import type { AppSettings, CurrentPile, NearbyRecord } from "../../types/domain";
import { buildAnchorLine } from "../../lib/geometry/anchors";
import { normaliseRecords } from "../../lib/geometry/coordinates";
import { deriveControlPoints } from "../prediction/prediction";

export function buildSceneData(pile: CurrentPile, records: NearbyRecord[], settings: AppSettings) {
  const normalised = normaliseRecords(records, pile);
  const anchors = normalised.map((record) => ({ record, line: buildAnchorLine(record, settings) })).filter((item) => item.line);
  const controlPoints = deriveControlPoints(records, pile, settings);
  return { normalised, anchors, controlPoints };
}

export const qualityColor = {
  surveyed: "#2c7be5",
  relative: "#23a55a",
  estimated: "#d9822b"
};
