import type {
  AppSettings,
  CurrentPile,
  DerivedControlPoint,
  NearbyRecord,
  PredictionMethod,
  PredictionResult,
  TraceabilityRow
} from "../../types/domain";
import { buildAnchorLine } from "../../lib/geometry/anchors";
import { distance2D, normaliseRecords, pileXY, resolveBaseWeight } from "../../lib/geometry/coordinates";
import { idwPredict, nearestPredict } from "../../lib/interpolation/idw";
import { filterByDominantDomain, filterBySearchRadius } from "./filtering";
import { computeModelOutputs, modelSpread } from "./modelComparison";
import { percentile, perturbRecords, standardDeviation } from "./monteCarlo";
import { applyResidualOutlierDetection } from "./outliers";
import { validateRecord } from "../../lib/validation/records";

const consistencyFactor = (consistency?: NearbyRecord["consistency"]) => {
  if (consistency === "inconsistent") return 0.3;
  if (consistency === "uncertain") return 0.7;
  return 1;
};

export function deriveControlPoints(records: NearbyRecord[], pile: CurrentPile, settings: AppSettings): DerivedControlPoint[] {
  const pilePoint = pileXY(pile);
  return normaliseRecords(records, pile)
    .map((record): DerivedControlPoint | undefined => {
      if (validateRecord(record).some((issue) => issue.severity === "error")) return undefined;
      const line = buildAnchorLine(record, settings);
      if (!line?.rockEntry) return undefined;
      const distanceFromPile = distance2D(line.rockEntry, pilePoint);
      const baseWeight = resolveBaseWeight(record, settings);
      const distanceWeight = 1 / Math.pow(Math.max(distanceFromPile, 0.5), settings.distanceExponent);
      const domainWeight = consistencyFactor(record.consistency);
      const outlierWeight = 1;
      const finalWeight = baseWeight * distanceWeight * domainWeight * outlierWeight;
      return {
        id: `${record.id}:rock_entry`,
        sourceRecordId: record.id,
        x: line.rockEntry.x,
        y: line.rockEntry.y,
        z: line.rockEntry.z,
        pointType: "rock_entry",
        dataQuality: record.dataQuality,
        domain: record.domain,
        baseWeight,
        distanceWeight,
        domainWeight,
        outlierWeight,
        finalWeight,
        distanceFromPile
      };
    })
    .filter((point): point is DerivedControlPoint => Boolean(point));
}

function isExtrapolated(points: DerivedControlPoint[], x: number, y: number) {
  if (points.length < 3) return true;
  let hasEast = false;
  let hasWest = false;
  let hasNorth = false;
  let hasSouth = false;
  points.forEach((point) => {
    hasEast ||= point.x >= x;
    hasWest ||= point.x <= x;
    hasNorth ||= point.y >= y;
    hasSouth ||= point.y <= y;
  });
  return !(hasEast && hasWest && hasNorth && hasSouth);
}

function confidenceClass(score: number, settings: AppSettings) {
  if (score >= settings.confidenceThresholds.high) return "high";
  if (score >= settings.confidenceThresholds.medium) return "medium";
  return "low";
}

function finalConfidenceClass(score: number, settings: AppSettings, estimatedRatio: number, spread: number | undefined) {
  if (estimatedRatio > settings.estimatedWarningRatio) return "low";
  if (spread !== undefined && spread > settings.modelSpreadWarningThreshold) return "low";
  return confidenceClass(score, settings);
}

function buildWarnings(
  used: DerivedControlPoint[],
  excluded: DerivedControlPoint[],
  settings: AppSettings,
  methodUsed: PredictionMethod,
  extrapolated: boolean,
  records: NearbyRecord[],
  spread: number | undefined,
  outlierCount: number
) {
  const warnings: string[] = [];
  const estimatedRatio = used.length ? used.filter((point) => point.dataQuality === "estimated").length / used.length : 0;
  const nearest = used.length ? Math.min(...used.map((point) => point.distanceFromPile)) : Infinity;
  if (estimatedRatio > settings.estimatedWarningRatio) warnings.push("Estimated trend only - high uncertainty.");
  if (used.length < settings.minimumPlaneFitPoints) warnings.push("Low confidence: fewer than 3 nearby valid control records.");
  if (nearest > settings.searchRadius) warnings.push("Low confidence: nearest valid control is beyond the search radius.");
  if (extrapolated) warnings.push("Prediction is extrapolated rather than bounded by surrounding control points.");
  if (methodUsed !== "plane_fit") warnings.push("Fallback method used because plane fit requirements were not met.");
  if (spread !== undefined && spread > settings.modelSpreadWarningThreshold) {
    warnings.push("Low confidence: plane, IDW, and nearest models disagree beyond the configured spread threshold.");
  }
  if (outlierCount > settings.outlierCountWarningThreshold) {
    warnings.push("Low confidence: outlier count exceeds the configured review threshold.");
  }
  if (
    records.some((record) =>
      `${record.geologyNote ?? ""} ${record.remarks ?? ""}`.toLowerCase().match(/xw|boulder|corestone|residual|cemented/)
    )
  ) {
    warnings.push("Geological continuity warning: residual soil, XW, boulder, corestone, or cemented zones are noted.");
  }
  if (excluded.length) warnings.push(`${excluded.length} control point(s) excluded or down-selected by filters.`);
  warnings.push("Do not use as sole drilling control; verify against drilling behaviour, spoil logging, and engineer judgement.");
  return warnings;
}

function scoreConfidence(
  used: DerivedControlPoint[],
  rmse: number,
  extrapolated: boolean,
  methodUsed: PredictionMethod,
  spread: number | undefined
) {
  if (!used.length) return 0;
  const countScore = Math.min(30, used.length * 8);
  const qualityScore = 30 * (used.reduce((sum, point) => sum + point.baseWeight, 0) / used.length);
  const averageDistance = used.reduce((sum, point) => sum + point.distanceFromPile, 0) / used.length;
  const distanceScore = Math.max(0, 20 - averageDistance * 0.55);
  const fitScore = Math.max(0, 20 - rmse * 12);
  const spreadPenalty = spread === undefined ? 0 : Math.min(18, spread * 8);
  const estimatedPenalty = 12 * (used.filter((point) => point.dataQuality === "estimated").length / used.length);
  const penalties = (extrapolated ? 12 : 0) + (methodUsed === "nearest" ? 15 : methodUsed === "idw" ? 6 : 0) + spreadPenalty + estimatedPenalty;
  return Math.max(0, Math.min(100, countScore + qualityScore + distanceScore + fitScore - penalties));
}

type CorePrediction = {
  predictedRockHeadRL?: number;
  methodUsed: PredictionMethod;
  used: DerivedControlPoint[];
  excluded: DerivedControlPoint[];
  rmse: number;
  residuals: Record<string, number>;
  modelOutputs: PredictionResult["modelOutputs"];
  modelSpread?: number;
  extrapolated: boolean;
};

function chooseModelOutput(method: PredictionMethod, outputs: PredictionResult["modelOutputs"]) {
  if (method === "plane_fit") return outputs.planeFit;
  if (method === "idw") return outputs.idw;
  return outputs.nearest;
}

function runPredictionCore(pile: CurrentPile, records: NearbyRecord[], settings: AppSettings): CorePrediction {
  const pilePoint = pileXY(pile);
  const allPoints = deriveControlPoints(records, pile, settings);
  const filtered = filterByDominantDomain(filterBySearchRadius(allPoints, settings), settings);
  const candidatePoints = filtered.filter((point) => !point.excluded);
  const excludedByRadius = filtered.filter((point) => point.excluded);
  const preferredMethod = settings.interpolationMethod;
  let used = candidatePoints;
  let excluded = excludedByRadius;
  let methodUsed: PredictionMethod = preferredMethod;
  let predictedRockHeadRL: number | undefined;
  let rmse = 0;
  let residuals: Record<string, number> = {};

  if (candidatePoints.length >= settings.minimumPlaneFitPoints) {
    const outlierPass = applyResidualOutlierDetection(candidatePoints, settings);
    used = outlierPass.points.filter((point) => !point.excluded);
    excluded = [...excludedByRadius, ...outlierPass.points.filter((point) => point.excluded)];
    rmse = outlierPass.rmse;
    residuals = outlierPass.residuals;
  }

  const modelOutputs = computeModelOutputs(used, pilePoint.x, pilePoint.y, settings);
  const spread = modelSpread(modelOutputs);
  predictedRockHeadRL = chooseModelOutput(preferredMethod, modelOutputs);

  if (predictedRockHeadRL === undefined && used.length >= 2) {
    methodUsed = "idw";
    predictedRockHeadRL = idwPredict(used, pilePoint.x, pilePoint.y, settings.distanceExponent);
    rmse = estimateSpread(candidatePoints, predictedRockHeadRL);
  }

  if (predictedRockHeadRL === undefined) {
    methodUsed = "nearest";
    predictedRockHeadRL = nearestPredict(allPoints, pilePoint.x, pilePoint.y);
    used = allPoints.length ? [allPoints.sort((a, b) => a.distanceFromPile - b.distanceFromPile)[0]] : [];
    excluded = allPoints.filter((point) => !used.some((usedPoint) => usedPoint.id === point.id));
    rmse = estimateSpread(used, predictedRockHeadRL);
  }

  const extrapolated = isExtrapolated(used, pilePoint.x, pilePoint.y);
  return { predictedRockHeadRL, methodUsed, used, excluded, rmse, residuals, modelOutputs, modelSpread: spread, extrapolated };
}

function runMonteCarlo(pile: CurrentPile, records: NearbyRecord[], settings: AppSettings, method: PredictionMethod) {
  const runs = Math.max(0, Math.min(500, Math.round(settings.monteCarloRuns)));
  const values: number[] = [];
  for (let index = 0; index < runs; index += 1) {
    const perturbed = perturbRecords(records, settings, index + 1009);
    const result = runPredictionCore(pile, perturbed, { ...settings, interpolationMethod: method });
    if (result.predictedRockHeadRL !== undefined && Number.isFinite(result.predictedRockHeadRL)) values.push(result.predictedRockHeadRL);
  }
  return {
    runs,
    validRuns: values.length,
    p10: percentile(values, 0.1),
    p50: percentile(values, 0.5),
    p90: percentile(values, 0.9),
    standardDeviation: standardDeviation(values)
  };
}

export function runPrediction(pile: CurrentPile, records: NearbyRecord[], settings: AppSettings): PredictionResult {
  const core = runPredictionCore(pile, records, settings);
  const { methodUsed, used, excluded, rmse, residuals, modelOutputs, extrapolated } = core;
  const spread = core.modelSpread;
  const monteCarlo = runMonteCarlo(pile, records, settings, methodUsed);
  const predictedRockHeadRL = monteCarlo.p50 ?? core.predictedRockHeadRL;
  const collarBasis = pile.collarRL ?? pile.workingPlatformRL;
  const predictedRockEntryDepth =
    predictedRockHeadRL !== undefined && collarBasis !== undefined ? collarBasis - predictedRockHeadRL : undefined;
  const score = scoreConfidence(used, rmse, extrapolated, methodUsed, spread);
  const enrichedUsed = used.map((point) => ({ ...point, residual: residuals[point.id] ?? point.residual }));
  const enrichedExcluded = excluded.map((point) => ({ ...point, residual: residuals[point.id] ?? point.residual }));
  const outlierCount = enrichedExcluded.filter((point) => point.exclusionReason?.toLowerCase().includes("outlier")).length;
  const averageDistance = enrichedUsed.length
    ? enrichedUsed.reduce((sum, point) => sum + point.distanceFromPile, 0) / enrichedUsed.length
    : 0;
  const averageQualityWeight = enrichedUsed.length
    ? enrichedUsed.reduce((sum, point) => sum + point.baseWeight, 0) / enrichedUsed.length
    : 0;
  const estimatedRatio = enrichedUsed.length
    ? enrichedUsed.filter((point) => point.dataQuality === "estimated").length / enrichedUsed.length
    : 0;
  const auditRows: TraceabilityRow[] = [...enrichedUsed, ...enrichedExcluded].map((point) => ({
    controlPointId: point.id,
    recordId: point.sourceRecordId,
    dataQuality: point.dataQuality,
    pointType: point.pointType,
    x: point.x,
    y: point.y,
    z: point.z,
    distanceFromPile: point.distanceFromPile,
    baseWeight: point.baseWeight,
    distanceWeight: point.distanceWeight,
    domainWeight: point.domainWeight,
    outlierWeight: point.outlierWeight,
    finalWeight: point.finalWeight,
    residual: point.residual,
    status: point.excluded ? "excluded" : point.dataQuality === "estimated" || point.finalWeight < 0.01 ? "downweighted" : "used",
    reason: point.exclusionReason
  }));

  return {
    pileId: pile.id,
    predictedRockHeadRL,
    predictedRockEntryDepth,
    confidenceClass: finalConfidenceClass(score, settings, estimatedRatio, spread),
    confidenceScore: Math.round(score),
    uncertaintyPlusMinus:
      monteCarlo.p10 !== undefined && monteCarlo.p90 !== undefined
        ? Number(((monteCarlo.p90 - monteCarlo.p10) / 2).toFixed(2))
        : predictedRockHeadRL === undefined
          ? undefined
          : Math.max(0.25, Number((rmse + (extrapolated ? 0.5 : 0)).toFixed(2))),
    uncertainty: monteCarlo,
    modelOutputs,
    modelSpread: spread,
    confidenceInputs: {
      validPointCount: enrichedUsed.length,
      averageDistance,
      averageQualityWeight,
      estimatedRatio,
      extrapolated,
      modelSpread: spread,
      fitRmse: rmse,
      outlierCount
    },
    methodUsed,
    usedControlPointIds: enrichedUsed.map((point) => point.id),
    excludedControlPointIds: enrichedExcluded.map((point) => point.id),
    warnings: buildWarnings(enrichedUsed, enrichedExcluded, settings, methodUsed, extrapolated, records, spread, outlierCount),
    auditRows,
    timestamp: new Date().toISOString(),
    resultBasis:
      pile.collarRL !== undefined
        ? "Depth is calculated from selected pile collar RL."
        : "Depth uses working platform or estimated collar RL basis; verify before use."
  };
}

function estimateSpread(points: DerivedControlPoint[], predicted?: number) {
  if (!points.length || predicted === undefined) return 0;
  return Math.sqrt(points.reduce((sum, point) => sum + Math.pow(point.z - predicted, 2), 0) / points.length);
}
