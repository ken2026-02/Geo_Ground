import type { DerivedControlPoint } from "../../types/domain";

export function idwPredict(points: DerivedControlPoint[], x: number, y: number, exponent: number) {
  if (!points.length) return undefined;
  const exact = points.find((point) => Math.hypot(point.x - x, point.y - y) < 1e-8);
  if (exact) return exact.z;
  let weighted = 0;
  let total = 0;
  points.forEach((point) => {
    const distance = Math.max(Math.hypot(point.x - x, point.y - y), 0.25);
    const weight = point.finalWeight / Math.pow(distance, exponent);
    weighted += point.z * weight;
    total += weight;
  });
  return total > 0 ? weighted / total : undefined;
}

export function nearestPredict(points: DerivedControlPoint[], x: number, y: number) {
  if (!points.length) return undefined;
  return [...points].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0].z;
}
