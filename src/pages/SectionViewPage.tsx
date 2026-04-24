import { useMemo, useState } from "react";
import { buildSceneData } from "../features/visualisation/buildSceneData";
import { runPrediction } from "../features/prediction/prediction";
import { degreesToRadians } from "../lib/geometry/coordinates";
import { useAppStore } from "../store/useAppStore";
import { Hint } from "../components/Hint";

export function SectionViewPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const [bearing, setBearing] = useState(90);
  const presets = [
    { label: "0 deg", value: 0 },
    { label: "90 deg", value: 90 },
    { label: "Along slope", value: 45 },
    { label: "Perpendicular", value: 135 }
  ];
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const result = useMemo(() => (pile ? runPrediction(pile, records, settings) : undefined), [pile, records, settings]);
  if (!pile) return <section className="panel">No pile selected.</section>;
  const { controlPoints } = buildSceneData(pile, records, settings);
  const radians = degreesToRadians(bearing);
  const ux = Math.sin(radians);
  const uy = Math.cos(radians);
  const originX = pile.x ?? 0;
  const originY = pile.y ?? 0;
  const projected = controlPoints.map((point) => ({
    ...point,
    chainage: (point.x - originX) * ux + (point.y - originY) * uy
  }));
  const minRL = Math.min(...projected.map((point) => point.z), result?.predictedRockHeadRL ?? 0) - 2;
  const maxRL = Math.max(pile.collarRL ?? 0, ...projected.map((point) => point.z), result?.predictedRockHeadRL ?? 0) + 2;
  const xScale = 8;
  const yScale = 420 / Math.max(1, maxRL - minRL);
  const toX = (chainage: number) => 400 + chainage * xScale;
  const toY = (rl: number) => 460 - (rl - minRL) * yScale;

  return (
    <section className="panel">
      <div className="section-header">
        <div className="section-header-title">
          <div>
            <h2>Section View</h2>
          </div>
          <Hint text="Nearby rock-entry points projected onto a user-defined section through the selected pile." />
        </div>
        <div className="segmented-control">
          {presets.map((preset) => (
            <button key={preset.label} className={bearing === preset.value ? "active" : ""} onClick={() => setBearing(preset.value)}>{preset.label}</button>
          ))}
        </div>
      </div>
      <svg className="section-svg" viewBox="0 0 800 520">
        <rect width="800" height="520" fill="#f7f9fc" />
        <line x1="400" y1="40" x2="400" y2="480" stroke="#111827" />
        <circle cx="400" cy={toY(pile.collarRL ?? maxRL)} r="8" fill="#111827" />
        <text x="410" y="60" className="svg-label">{pile.id}</text>
        {result?.uncertainty.p10 !== undefined && result.uncertainty.p90 !== undefined && (
          <rect
            x="80"
            y={Math.min(toY(result.uncertainty.p10), toY(result.uncertainty.p90))}
            width="640"
            height={Math.abs(toY(result.uncertainty.p90) - toY(result.uncertainty.p10))}
            fill="#a78bfa"
            opacity="0.18"
          />
        )}
        {result?.predictedRockHeadRL !== undefined && (
          <line x1="80" y1={toY(result.predictedRockHeadRL)} x2="720" y2={toY(result.predictedRockHeadRL)} stroke="#7c3aed" strokeWidth="2" strokeDasharray="8 6" />
        )}
        {projected.map((point) => (
          <g key={point.id}>
            <circle cx={toX(point.chainage)} cy={toY(point.z)} r="6" fill="#2c7be5" />
            <text x={toX(point.chainage) + 8} y={toY(point.z) - 8} className="svg-label">{point.sourceRecordId}</text>
          </g>
        ))}
        <text x="92" y="494" className="svg-label">Projected chainage along section</text>
      </svg>
    </section>
  );
}
