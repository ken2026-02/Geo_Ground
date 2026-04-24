import { runPrediction } from "../features/prediction/prediction";
import { useAppStore } from "../store/useAppStore";
import { Hint } from "../components/Hint";

const format = (value?: number) => (value === undefined ? "" : value.toFixed(3));
const display = (value?: number) => (value === undefined ? "Not available" : value.toFixed(3));

export function TraceabilityPage() {
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const result = pile ? runPrediction(pile, records, settings) : undefined;
  if (!result) return <section className="panel">No prediction available.</section>;
  return (
    <div className="page-stack">
    <section className="panel">
      <div className="section-header">
        <div className="section-header-title">
          <div>
            <h2>Audit / Traceability</h2>
          </div>
          <Hint text={`Prediction timestamp ${result.timestamp}. Use this page to review exactly what was used, excluded, and why.`} />
        </div>
      </div>
      <div className="audit-summary-grid">
        <div><span>Plane fit</span><strong>{display(result.modelOutputs.planeFit)}</strong></div>
        <div><span>IDW</span><strong>{display(result.modelOutputs.idw)}</strong></div>
        <div><span>Nearest</span><strong>{display(result.modelOutputs.nearest)}</strong></div>
        <div><span>Model spread</span><strong>{display(result.modelSpread)}</strong></div>
        <div><span>MC valid runs</span><strong>{result.uncertainty.validRuns}/{result.uncertainty.runs}</strong></div>
        <div><span>Outliers</span><strong>{result.confidenceInputs.outlierCount}</strong></div>
        <div><span>Used / excluded</span><strong>{result.usedControlPointIds.length}/{result.excludedControlPointIds.length}</strong></div>
        <div><span>Estimated ratio</span><strong>{format(result.confidenceInputs.estimatedRatio * 100)}%</strong></div>
        <div><span>Extrapolated</span><strong>{result.confidenceInputs.extrapolated ? "yes" : "no"}</strong></div>
      </div>
      <div className="table-scroll audit-desktop-table">
        <table className="engineering-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Record</th>
              <th>Control ID</th>
              <th>Quality</th>
              <th>Point Type</th>
              <th>X</th>
              <th>Y</th>
              <th>Rock RL</th>
              <th>Distance</th>
              <th>Base Wt</th>
              <th>Final Wt</th>
              <th>Residual</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {result.auditRows.map((row) => (
              <tr key={row.controlPointId} className={row.status === "excluded" ? "excluded-row" : ""}>
                <td>{row.status}</td>
                <td>{row.recordId}</td>
                <td>{row.controlPointId}</td>
                <td>{row.dataQuality}</td>
                <td>{row.pointType}</td>
                <td>{format(row.x)}</td>
                <td>{format(row.y)}</td>
                <td>{format(row.z)}</td>
                <td>{format(row.distanceFromPile)}</td>
                <td>{format(row.baseWeight)}</td>
                <td>{format(row.finalWeight)}</td>
                <td>{format(row.residual)}</td>
                <td>{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="audit-card-list">
        {result.auditRows.map((row) => (
          <details key={row.controlPointId} className={`audit-card ${row.status === "excluded" ? "excluded-row" : ""}`}>
            <summary>
              <span>
                <strong>{row.recordId}</strong>
                <small>{row.status} / {row.dataQuality}</small>
              </span>
              <b>RL {format(row.z)}</b>
            </summary>
            <dl className="definition-list">
              <dt>Distance</dt>
              <dd>{format(row.distanceFromPile)} m</dd>
              <dt>Final weight</dt>
              <dd>{format(row.finalWeight)}</dd>
              <dt>Residual</dt>
              <dd>{format(row.residual)}</dd>
              <dt>Reason</dt>
              <dd>{row.reason ?? "Used in prediction."}</dd>
              <dt>Coordinates</dt>
              <dd>X {format(row.x)}, Y {format(row.y)}</dd>
              <dt>Control ID</dt>
              <dd>{row.controlPointId}</dd>
            </dl>
          </details>
        ))}
      </div>
    </section>
    <section className="panel">
      <h2>Monte Carlo Summary</h2>
      <dl className="definition-list">
        <dt>P10 rock head RL</dt>
        <dd>{display(result.uncertainty.p10)}</dd>
        <dt>P50 rock head RL</dt>
        <dd>{display(result.uncertainty.p50)}</dd>
        <dt>P90 rock head RL</dt>
        <dd>{display(result.uncertainty.p90)}</dd>
        <dt>Standard deviation</dt>
        <dd>{display(result.uncertainty.standardDeviation)}</dd>
        <dt>Confidence inputs</dt>
        <dd>
          points {result.confidenceInputs.validPointCount}, average distance {format(result.confidenceInputs.averageDistance)} m,
          estimated ratio {format(result.confidenceInputs.estimatedRatio * 100)}%, RMSE {format(result.confidenceInputs.fitRmse)} m
        </dd>
      </dl>
    </section>
    </div>
  );
}
