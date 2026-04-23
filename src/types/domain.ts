export type DataQuality = "surveyed" | "relative" | "estimated";

export type RecordType = "anchor" | "bore" | "pile" | "test_point";

export type ConfidenceClass = "high" | "medium" | "low";

export type PredictionMethod = "plane_fit" | "idw" | "nearest";

export type InclinationConvention = "from_horizontal_negative_down" | "from_vertical";

export type CurrentPile = {
  id: string;
  x?: number;
  y?: number;
  collarRL?: number;
  localMode?: boolean;
  workingPlatformRL?: number;
  notes?: string;
};

export type NearbyRecord = {
  id: string;
  recordType: RecordType;
  dataQuality: DataQuality;
  x?: number;
  y?: number;
  horizontalDistance?: number;
  bearingFromCurrentPileDeg?: number;
  estimatedSideOrQuadrant?: string;
  estimatedDistanceMin?: number;
  estimatedDistanceMax?: number;
  estimatedBearingDeg?: number;
  collarRL?: number;
  toeRL?: number;
  azimuthDeg?: number;
  inclinationDeg?: number;
  totalLength?: number;
  rockEntryDepthFromCollar?: number;
  rockExitDepthFromCollar?: number;
  geologyNote?: string;
  domain?: string;
  consistency?: "consistent" | "uncertain" | "inconsistent";
  remarks?: string;
};

export type NormalisedRecord = NearbyRecord & {
  normalisedX: number;
  normalisedY: number;
  normalisedCollarRL: number;
  normalisationWarnings: string[];
};

export type AnchorLine = {
  sourceRecordId: string;
  collar: Point3D;
  toe: Point3D;
  rockEntry?: Point3D;
  rockExit?: Point3D;
};

export type Point3D = {
  x: number;
  y: number;
  z: number;
};

export type DerivedControlPoint = {
  id: string;
  sourceRecordId: string;
  x: number;
  y: number;
  z: number;
  pointType: "rock_entry" | "rock_exit" | "rock_top" | "toe";
  dataQuality: DataQuality;
  domain?: string;
  baseWeight: number;
  distanceWeight: number;
  domainWeight: number;
  outlierWeight: number;
  finalWeight: number;
  distanceFromPile: number;
  residual?: number;
  excluded?: boolean;
  exclusionReason?: string;
};

export type PredictionResult = {
  pileId: string;
  predictedRockHeadRL?: number;
  predictedRockEntryDepth?: number;
  confidenceClass: ConfidenceClass;
  confidenceScore: number;
  uncertaintyPlusMinus?: number;
  uncertainty: MonteCarloSummary;
  modelOutputs: ModelOutputs;
  modelSpread?: number;
  confidenceInputs: ConfidenceInputs;
  methodUsed: PredictionMethod;
  usedControlPointIds: string[];
  excludedControlPointIds: string[];
  warnings: string[];
  auditRows: TraceabilityRow[];
  timestamp: string;
  resultBasis: string;
};

export type ModelOutputs = {
  planeFit?: number;
  idw?: number;
  nearest?: number;
};

export type MonteCarloSummary = {
  runs: number;
  validRuns: number;
  p10?: number;
  p50?: number;
  p90?: number;
  standardDeviation?: number;
};

export type ConfidenceInputs = {
  validPointCount: number;
  averageDistance: number;
  averageQualityWeight: number;
  estimatedRatio: number;
  extrapolated: boolean;
  modelSpread?: number;
  fitRmse: number;
  outlierCount: number;
};

export type TraceabilityRow = {
  controlPointId: string;
  recordId: string;
  dataQuality: DataQuality;
  pointType: DerivedControlPoint["pointType"];
  x: number;
  y: number;
  z: number;
  distanceFromPile: number;
  baseWeight: number;
  distanceWeight: number;
  domainWeight: number;
  outlierWeight: number;
  finalWeight: number;
  residual?: number;
  status: "used" | "downweighted" | "excluded";
  reason?: string;
};

export type AppSettings = {
  azimuthClockwiseFromNorth: boolean;
  inclinationConvention: InclinationConvention;
  rlDatumNote: string;
  rockEntryDefinition: string;
  searchRadius: number;
  qualityWeights: Record<DataQuality, number>;
  distanceExponent: number;
  interpolationMethod: PredictionMethod;
  minimumPlaneFitPoints: number;
  outlierThreshold: number;
  estimatedWarningRatio: number;
  modelSpreadWarningThreshold: number;
  outlierCountWarningThreshold: number;
  monteCarloRuns: number;
  uncertaintyTolerances: {
    positionXY: number;
    rl: number;
    azimuthDeg: number;
    inclinationDeg: number;
    rockEntryDepth: number;
  };
  confidenceThresholds: {
    high: number;
    medium: number;
  };
  geologicalDomainGrouping: boolean;
  sameSlopeSectorEnabled: boolean;
  chainageWindowEnabled: boolean;
};

export type ValidationIssue = {
  recordId: string;
  severity: "error" | "warning";
  field?: string;
  message: string;
};
