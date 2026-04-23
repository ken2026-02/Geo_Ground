import { buildSceneData, qualityColor } from "../features/visualisation/buildSceneData";
import { useAppStore } from "../store/useAppStore";
import { useState } from "react";
import { runPrediction } from "../features/prediction/prediction";

export function PlanViewPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  if (!pile) return <section className="panel">No pile selected.</section>;
  const { controlPoints, normalised } = buildSceneData(pile, records, settings);
  const result = runPrediction(pile, records, settings);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const selected = result.auditRows.find((point) => point.controlPointId === selectedId);
  const originX = pile.x ?? 0;
  const originY = pile.y ?? 0;
  const scale = 5;
  const toSvg = (x: number, y: number) => ({ x: 400 + (x - originX) * scale, y: 260 - (y - originY) * scale });

  return (
    <section className="panel">
      <div className="section-header">
        <div>
          <h2>Plan View</h2>
          <p>Top view of record locations, bearings, search radius, and derived rock entry control points.</p>
        </div>
      </div>
      <svg className="plan-svg" viewBox="0 0 800 520" role="img">
        <rect width="800" height="520" fill="#f7f9fc" />
        <circle cx="400" cy="260" r={settings.searchRadius * scale} fill="none" stroke="#d946ef" strokeDasharray="8 6" />
        <line x1="400" y1="0" x2="400" y2="520" stroke="#d4dae3" />
        <line x1="0" y1="260" x2="800" y2="260" stroke="#d4dae3" />
        <circle cx="400" cy="260" r="8" fill="#111827" />
        <text x="412" y="255" className="svg-label">{pile.id}</text>
        {normalised.map((record) => {
          const p = toSvg(record.normalisedX, record.normalisedY);
          const color = qualityColor[record.dataQuality];
          return (
            <g key={record.id}>
              <circle cx={p.x} cy={p.y} r="8" fill={color} onClick={() => setSelectedId(`${record.id}:rock_entry`)} />
              <line x1="400" y1="260" x2={p.x} y2={p.y} stroke={color} opacity="0.35" />
              <text x={p.x + 10} y={p.y - 10} className="svg-label plan-label">{record.id}</text>
            </g>
          );
        })}
        {controlPoints.map((point) => {
          const p = toSvg(point.x, point.y);
          const audit = result.auditRows.find((row) => row.controlPointId === point.id);
          const fill = audit?.status === "excluded" ? "#dc2626" : audit?.status === "downweighted" ? "#f59e0b" : "#7c3aed";
          return <rect key={point.id} x={p.x - 5} y={p.y - 5} width="10" height="10" fill={fill} onClick={() => setSelectedId(point.id)} />;
        })}
      </svg>
      {selected && (
        <div className="plan-popup">
          <strong>{selected.recordId}</strong>
          <span>Quality: {selected.dataQuality}</span>
          <span>Distance: {selected.distanceFromPile.toFixed(2)} m</span>
          <span>Rock RL: {selected.z.toFixed(2)}</span>
          <span>Weight: {selected.finalWeight.toFixed(4)}</span>
          <span>Status: {selected.status}</span>
        </div>
      )}
    </section>
  );
}
