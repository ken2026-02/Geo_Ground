import { buildSceneData, qualityColor } from "../features/visualisation/buildSceneData";
import { useAppStore } from "../store/useAppStore";
import { useState } from "react";
import { runPrediction } from "../features/prediction/prediction";
import { Hint } from "../components/Hint";

export function PlanViewPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  if (!pile) return <section className="panel">No pile selected.</section>;
  const { controlPoints, normalised } = buildSceneData(pile, records, settings);
  const result = runPrediction(pile, records, settings);
  const [selectedId, setSelectedId] = useState<string>("pile");
  const selectedAudit = result.auditRows.find((point) => point.controlPointId === selectedId);
  const selectedRecord = normalised.find((record) => record.id === selectedId);
  const allPoints = [{ x: pile.x ?? 0, y: pile.y ?? 0 }, ...normalised.map((record) => ({ x: record.normalisedX, y: record.normalisedY })), ...controlPoints.map((point) => ({ x: point.x, y: point.y }))];
  const extents = allPoints.reduce(
    (accumulator, point) => ({
      minX: Math.min(accumulator.minX, point.x),
      maxX: Math.max(accumulator.maxX, point.x),
      minY: Math.min(accumulator.minY, point.y),
      maxY: Math.max(accumulator.maxY, point.y)
    }),
    { minX: pile.x ?? 0, maxX: pile.x ?? 0, minY: pile.y ?? 0, maxY: pile.y ?? 0 }
  );
  const padding = 8;
  const width = Math.max(20, extents.maxX - extents.minX + padding * 2);
  const height = Math.max(20, extents.maxY - extents.minY + padding * 2);
  const scale = Math.min(680 / width, 420 / height);
  const centerX = (extents.minX + extents.maxX) / 2;
  const centerY = (extents.minY + extents.maxY) / 2;
  const toSvg = (x: number, y: number) => ({ x: 400 + (x - centerX) * scale, y: 260 - (y - centerY) * scale });
  const searchRadiusPx = settings.searchRadius * scale;
  const pileDisplay = { x: 400, y: 260 };
  const selectedDisplay =
    selectedId === "pile"
      ? pileDisplay
      : selectedAudit
        ? toSvg(selectedAudit.x, selectedAudit.y)
        : selectedRecord
          ? toSvg(selectedRecord.normalisedX, selectedRecord.normalisedY)
          : undefined;
  const selectedStatus = selectedAudit?.status ?? (selectedId === "pile" ? "current pile" : "record only");
  const selectedDistance = selectedAudit?.distanceFromPile ?? (selectedRecord ? Math.hypot(selectedRecord.normalisedX - (pile.x ?? 0), selectedRecord.normalisedY - (pile.y ?? 0)) : 0);
  const selectedRockRl = selectedAudit?.z;

  return (
    <section className="panel">
      <div className="section-header">
        <div className="section-header-title">
          <div>
            <h2>Plan View</h2>
          </div>
          <Hint text="Use this page to check spatial relevance: what is near the pile, what became a control point, and what was excluded." />
        </div>
      </div>
      <div className="input-summary-grid review-summary-grid">
        <div>
          <span>Current pile</span>
          <div className="label-with-hint">
            <strong>{pile.id}</strong>
            <Hint text="Black circle at the plan origin." />
          </div>
        </div>
        <div>
          <span>Search radius</span>
          <div className="label-with-hint">
            <strong>{settings.searchRadius} m</strong>
            <Hint text="Dashed circle shows the active filtering radius." />
          </div>
        </div>
        <div>
          <span>Controls used</span>
          <div className="label-with-hint">
            <strong>{result.usedControlPointIds.length}</strong>
            <Hint text={`${result.excludedControlPointIds.length} excluded after filtering or outlier review.`} />
          </div>
        </div>
      </div>
      <div className="plan-legend">
        <span><i className="legend-pile" /> Current pile</span>
        <span><i className="legend-record" /> Nearby record</span>
        <span><i className="legend-control" /> Derived control point</span>
        <span><i className="legend-excluded" /> Excluded point</span>
      </div>
      <div className="plan-review-layout">
        <svg className="plan-svg" viewBox="0 0 800 520" role="img">
          <rect width="800" height="520" fill="#f7f9fc" />
          <circle cx="400" cy="260" r={searchRadiusPx} fill="none" stroke="#d946ef" strokeDasharray="8 6" />
          <line x1="400" y1="0" x2="400" y2="520" stroke="#d4dae3" />
          <line x1="0" y1="260" x2="800" y2="260" stroke="#d4dae3" />
          <circle
            cx={pileDisplay.x}
            cy={pileDisplay.y}
            r="8"
            fill="#111827"
            onClick={() => setSelectedId("pile")}
          />
          {normalised.map((record) => {
            const p = toSvg(record.normalisedX, record.normalisedY);
            const color = qualityColor[record.dataQuality];
            const isSelected = selectedId === record.id || selectedAudit?.recordId === record.id;
            return (
              <g key={record.id}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? "10" : "7"}
                  fill={color}
                  opacity="0.75"
                  onClick={() => setSelectedId(record.id)}
                />
                <line x1="400" y1="260" x2={p.x} y2={p.y} stroke={color} opacity={isSelected ? 0.45 : 0.15} />
              </g>
            );
          })}
          {controlPoints.map((point) => {
            const p = toSvg(point.x, point.y);
            const audit = result.auditRows.find((row) => row.controlPointId === point.id);
            const fill = audit?.status === "excluded" ? "#dc2626" : audit?.status === "downweighted" ? "#f59e0b" : "#7c3aed";
            const isSelected = selectedId === point.id;
            return (
              <g key={point.id}>
                <rect
                  x={p.x - (isSelected ? 7 : 5)}
                  y={p.y - (isSelected ? 7 : 5)}
                  width={isSelected ? "14" : "10"}
                  height={isSelected ? "14" : "10"}
                  fill={fill}
                  onClick={() => setSelectedId(point.id)}
                />
                {isSelected && <text x={p.x + 10} y={p.y - 10} className="svg-label">{audit?.recordId ?? point.sourceRecordId}</text>}
              </g>
            );
          })}
          {selectedDisplay && (
            <circle
              cx={selectedDisplay.x}
              cy={selectedDisplay.y}
              r="15"
              fill="none"
              stroke="#0f172a"
              strokeDasharray="6 4"
            />
          )}
        </svg>
        <aside className="plan-review-card">
          <h3>Field Check Card</h3>
          {selectedId === "pile" ? (
            <div className="plan-popup">
              <strong>{pile.id}</strong>
              <span>Role: current pile</span>
              <span>Coordinate mode: {pile.localMode ? "local X/Y" : "absolute X/Y"}</span>
              <span>Collar RL: {pile.collarRL?.toFixed(2) ?? "n/a"}</span>
              <span>Predicted depth: {result.predictedRockEntryDepth?.toFixed(2) ?? "n/a"} m</span>
              <span>Prediction method: {result.methodUsed}</span>
            </div>
          ) : selectedAudit ? (
            <div className="plan-popup">
              <strong>{selectedAudit.recordId}</strong>
              <span>Role: derived control point</span>
              <span>Status: {selectedStatus}</span>
              <span>Quality: {selectedAudit.dataQuality}</span>
              <span>Distance to pile: {selectedDistance.toFixed(2)} m</span>
              <span>Rock RL: {selectedRockRl?.toFixed(2) ?? "n/a"}</span>
              <span>Final weight: {selectedAudit.finalWeight.toFixed(4)}</span>
              <span>Residual: {selectedAudit.residual?.toFixed(3) ?? "n/a"}</span>
              <span>Reason: {selectedAudit.reason ?? "Used as available control."}</span>
            </div>
          ) : selectedRecord ? (
            <div className="plan-popup">
              <strong>{selectedRecord.id}</strong>
              <span>Role: source record only</span>
              <span>Quality: {selectedRecord.dataQuality}</span>
              <span>Local X/Y: {selectedRecord.normalisedX.toFixed(2)}, {selectedRecord.normalisedY.toFixed(2)}</span>
              <span>Distance to pile: {selectedDistance.toFixed(2)} m</span>
              <span>Rock RL: not yet derived</span>
              <span>Check: record exists but no control point passed through to prediction.</span>
            </div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
