import type { AppSettings, DerivedControlPoint } from "../../types/domain";
import { weightedPlaneFit } from "../../lib/interpolation/planeFit";

export function applyResidualOutlierDetection(points: DerivedControlPoint[], settings: AppSettings) {
  const fit = weightedPlaneFit(points);
  if (!fit) return { points, rmse: 0, residuals: {} as Record<string, number> };
  const refined = points.map((point) => {
    const residual = fit.residuals[point.id];
    const excluded = Math.abs(residual) > settings.outlierThreshold;
    return {
      ...point,
      residual,
      outlierWeight: excluded ? 0.05 : point.outlierWeight,
      finalWeight: excluded ? point.baseWeight * point.distanceWeight * point.domainWeight * 0.05 : point.finalWeight,
      excluded,
      exclusionReason: excluded ? "Outlier beyond local fitted trend threshold." : undefined
    };
  });
  return { points: refined, rmse: fit.rmse, residuals: fit.residuals };
}
