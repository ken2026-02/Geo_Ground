import type { AppSettings, NearbyRecord } from "../../types/domain";

function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function normalLike(random: () => number) {
  const u1 = Math.max(random(), 1e-8);
  const u2 = random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const qualityMultiplier = (quality: NearbyRecord["dataQuality"]) => {
  if (quality === "estimated") return 3;
  if (quality === "relative") return 1.75;
  return 1;
};

export function perturbRecords(records: NearbyRecord[], settings: AppSettings, seed: number): NearbyRecord[] {
  const random = createRandom(seed);
  return records.map((record) => {
    const factor = qualityMultiplier(record.dataQuality);
    const perturb = (value: number | undefined, tolerance: number) =>
      value === undefined ? undefined : value + normalLike(random) * tolerance * factor;
    const perturbed: NearbyRecord = {
      ...record,
      x: perturb(record.x, settings.uncertaintyTolerances.positionXY),
      y: perturb(record.y, settings.uncertaintyTolerances.positionXY),
      horizontalDistance: perturb(record.horizontalDistance, settings.uncertaintyTolerances.positionXY),
      estimatedDistanceMin: perturb(record.estimatedDistanceMin, settings.uncertaintyTolerances.positionXY),
      estimatedDistanceMax: perturb(record.estimatedDistanceMax, settings.uncertaintyTolerances.positionXY),
      collarRL: perturb(record.collarRL, settings.uncertaintyTolerances.rl),
      azimuthDeg: perturb(record.azimuthDeg, settings.uncertaintyTolerances.azimuthDeg),
      inclinationDeg: perturb(record.inclinationDeg, settings.uncertaintyTolerances.inclinationDeg),
      rockEntryDepthFromCollar: perturb(record.rockEntryDepthFromCollar, settings.uncertaintyTolerances.rockEntryDepth)
    };
    if (
      perturbed.estimatedDistanceMin !== undefined &&
      perturbed.estimatedDistanceMax !== undefined &&
      perturbed.estimatedDistanceMin > perturbed.estimatedDistanceMax
    ) {
      [perturbed.estimatedDistanceMin, perturbed.estimatedDistanceMax] = [
        perturbed.estimatedDistanceMax,
        perturbed.estimatedDistanceMin
      ];
    }
    return perturbed;
  });
}

export function percentile(values: number[], percentileValue: number) {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * percentileValue;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export function standardDeviation(values: number[]) {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / (values.length - 1));
}
