import type { DerivedControlPoint } from "../../types/domain";

export type PlaneFit = {
  a: number;
  b: number;
  c: number;
  predict: (x: number, y: number) => number;
  residuals: Record<string, number>;
  rmse: number;
};

function solve3x3(matrix: number[][], rhs: number[]) {
  const a = matrix.map((row, index) => [...row, rhs[index]]);
  for (let pivot = 0; pivot < 3; pivot += 1) {
    let maxRow = pivot;
    for (let row = pivot + 1; row < 3; row += 1) {
      if (Math.abs(a[row][pivot]) > Math.abs(a[maxRow][pivot])) maxRow = row;
    }
    [a[pivot], a[maxRow]] = [a[maxRow], a[pivot]];
    const divisor = a[pivot][pivot];
    if (Math.abs(divisor) < 1e-10) return undefined;
    for (let col = pivot; col < 4; col += 1) a[pivot][col] /= divisor;
    for (let row = 0; row < 3; row += 1) {
      if (row === pivot) continue;
      const factor = a[row][pivot];
      for (let col = pivot; col < 4; col += 1) a[row][col] -= factor * a[pivot][col];
    }
  }
  return [a[0][3], a[1][3], a[2][3]] as const;
}

export function weightedPlaneFit(points: DerivedControlPoint[]): PlaneFit | undefined {
  if (points.length < 3) return undefined;
  let sw = 0;
  let swx = 0;
  let swy = 0;
  let swz = 0;
  let swxx = 0;
  let swxy = 0;
  let swyy = 0;
  let swxz = 0;
  let swyz = 0;

  points.forEach((point) => {
    const w = Math.max(point.finalWeight, 1e-8);
    sw += w;
    swx += w * point.x;
    swy += w * point.y;
    swz += w * point.z;
    swxx += w * point.x * point.x;
    swxy += w * point.x * point.y;
    swyy += w * point.y * point.y;
    swxz += w * point.x * point.z;
    swyz += w * point.y * point.z;
  });

  const solution = solve3x3(
    [
      [swxx, swxy, swx],
      [swxy, swyy, swy],
      [swx, swy, sw]
    ],
    [swxz, swyz, swz]
  );
  if (!solution) return undefined;
  const [a, b, c] = solution;
  const residuals: Record<string, number> = {};
  const weightedSquared = points.reduce((sum, point) => {
    const residual = point.z - (a * point.x + b * point.y + c);
    residuals[point.id] = residual;
    return sum + Math.max(point.finalWeight, 1e-8) * residual * residual;
  }, 0);
  const rmse = Math.sqrt(weightedSquared / Math.max(sw, 1e-8));
  return { a, b, c, predict: (x, y) => a * x + b * y + c, residuals, rmse };
}
