import type { AppSettings, DerivedControlPoint, ModelOutputs } from "../../types/domain";
import { idwPredict, nearestPredict } from "../../lib/interpolation/idw";
import { weightedPlaneFit } from "../../lib/interpolation/planeFit";

export function computeModelOutputs(
  points: DerivedControlPoint[],
  x: number,
  y: number,
  settings: AppSettings
): ModelOutputs {
  const planeFit = points.length >= settings.minimumPlaneFitPoints ? weightedPlaneFit(points)?.predict(x, y) : undefined;
  return {
    planeFit,
    idw: points.length >= 2 ? idwPredict(points, x, y, settings.distanceExponent) : undefined,
    nearest: nearestPredict(points, x, y)
  };
}

export function modelSpread(outputs: ModelOutputs) {
  const values = [outputs.planeFit, outputs.idw, outputs.nearest].filter((value): value is number => value !== undefined);
  if (values.length < 2) return undefined;
  return Math.max(...values) - Math.min(...values);
}
