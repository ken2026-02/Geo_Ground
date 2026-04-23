import type { AppSettings, CurrentPile, NearbyRecord } from "../types/domain";

export const defaultSettings: AppSettings = {
  azimuthClockwiseFromNorth: true,
  inclinationConvention: "from_horizontal_negative_down",
  rlDatumNote: "Assumed consistent site RL datum. Verify against survey control before use.",
  rockEntryDefinition:
    "First significant entry into design-relevant rock or rock-like founding material. Edit to match site specification.",
  searchRadius: 35,
  qualityWeights: {
    surveyed: 1,
    relative: 0.75,
    estimated: 0.4
  },
  distanceExponent: 1.8,
  interpolationMethod: "plane_fit",
  minimumPlaneFitPoints: 3,
  outlierThreshold: 1.2,
  estimatedWarningRatio: 0.4,
  modelSpreadWarningThreshold: 1,
  outlierCountWarningThreshold: 1,
  monteCarloRuns: 200,
  uncertaintyTolerances: {
    positionXY: 0.35,
    rl: 0.15,
    azimuthDeg: 2,
    inclinationDeg: 1.5,
    rockEntryDepth: 0.25
  },
  confidenceThresholds: {
    high: 72,
    medium: 45
  },
  geologicalDomainGrouping: true,
  sameSlopeSectorEnabled: false,
  chainageWindowEnabled: false
};

export const samplePiles: CurrentPile[] = [
  {
    id: "P-042",
    x: 1000,
    y: 2000,
    collarRL: 34.8,
    localMode: false,
    notes: "Demo pile near temporary anchor row A."
  },
  {
    id: "LOCAL-01",
    x: 0,
    y: 0,
    collarRL: 33.9,
    localMode: true,
    notes: "Local relative-mode demonstration."
  }
];

export const sampleRecords: NearbyRecord[] = [
  {
    id: "A-101",
    recordType: "anchor",
    dataQuality: "surveyed",
    x: 990,
    y: 1991,
    collarRL: 36.1,
    azimuthDeg: 64,
    inclinationDeg: -18,
    totalLength: 16,
    rockEntryDepthFromCollar: 5.7,
    geologyNote: "HW/MW sandstone from 5.7 m. Minor XW seam above.",
    domain: "north-wall",
    consistency: "consistent",
    remarks: "Surveyed collar."
  },
  {
    id: "A-102",
    recordType: "anchor",
    dataQuality: "surveyed",
    x: 1014,
    y: 1988,
    collarRL: 35.6,
    azimuthDeg: 92,
    inclinationDeg: -20,
    totalLength: 18,
    rockEntryDepthFromCollar: 6.2,
    geologyNote: "Sandstone, gradual weathering transition.",
    domain: "north-wall",
    consistency: "consistent",
    remarks: "Reliable drilling log."
  },
  {
    id: "A-103",
    recordType: "anchor",
    dataQuality: "relative",
    horizontalDistance: 18,
    bearingFromCurrentPileDeg: 315,
    collarRL: 35.2,
    azimuthDeg: 105,
    inclinationDeg: -16,
    totalLength: 14,
    rockEntryDepthFromCollar: 4.9,
    geologyNote: "Rock-like founding material after 4.9 m.",
    domain: "north-wall",
    consistency: "uncertain",
    remarks: "Located from tape and bearing."
  },
  {
    id: "B-07",
    recordType: "bore",
    dataQuality: "surveyed",
    x: 1008,
    y: 2024,
    collarRL: 34.1,
    azimuthDeg: 0,
    inclinationDeg: -90,
    totalLength: 12,
    rockEntryDepthFromCollar: 3.8,
    geologyNote: "Corestone suspected between 2.2 and 2.8 m; rock head interpreted at 3.8 m.",
    domain: "north-wall",
    consistency: "uncertain",
    remarks: "Borehole vertical."
  },
  {
    id: "EST-W1",
    recordType: "anchor",
    dataQuality: "estimated",
    estimatedSideOrQuadrant: "west",
    estimatedDistanceMin: 22,
    estimatedDistanceMax: 30,
    estimatedBearingDeg: 270,
    collarRL: 35,
    azimuthDeg: 80,
    inclinationDeg: -18,
    totalLength: 15,
    rockEntryDepthFromCollar: 6.5,
    geologyNote: "Field estimate only. Possible boulder noted.",
    domain: "north-wall",
    consistency: "inconsistent",
    remarks: "Estimated from sketch."
  }
];
