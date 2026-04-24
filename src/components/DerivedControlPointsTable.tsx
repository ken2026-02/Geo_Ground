import { Hint } from "../components/Hint";
import type { TraceabilityRow } from "../types/domain";

const format = (value?: number) => (value === undefined ? "" : value.toFixed(3));

const weightClass = (weight: number) => {
  if (weight >= 0.01) return "weight-high";
  if (weight >= 0.003) return "weight-medium";
  return "weight-low";
};

const weightFormula = (row: TraceabilityRow) =>
  `${format(row.finalWeight)} = ${format(row.baseWeight)} x ${format(row.distanceWeight)} x ${format(row.domainWeight)} x ${format(row.outlierWeight)}`;

export function DerivedControlPointsTable({ rows }: { rows: TraceabilityRow[] }) {
  return (
    <section className="panel">
      <div className="section-header">
        <div className="section-header-title">
          <div>
            <h2>Derived Control Points</h2>
          </div>
          <Hint text="Rock-entry points generated from source records. Status and weights are part of the engineering basis." />
        </div>
      </div>
      <div className="control-card-list">
        {rows.map((row) => (
          <article key={row.controlPointId} className={`control-card ${row.status === "excluded" ? "excluded-row" : ""}`}>
            <header>
              <strong>{row.recordId}</strong>
              <span className={`status-pill status-${row.status}`}>{row.status}</span>
            </header>
            <div className="control-card-grid">
              <span>X {format(row.x)}</span>
              <span>Y {format(row.y)}</span>
              <span>Rock RL {format(row.z)}</span>
              <span>{row.dataQuality}</span>
              <span>Base {format(row.baseWeight)}</span>
              <details className="weight-detail">
                <summary className={weightClass(row.finalWeight)}>Final {format(row.finalWeight)}</summary>
                <span>{weightFormula(row)}</span>
              </details>
            </div>
            {row.reason && <p>{row.reason}</p>}
          </article>
        ))}
      </div>
      <div className="table-scroll desktop-control-table">
        <table className="engineering-table compact">
          <thead>
            <tr>
              <th>Source ID</th>
              <th>X</th>
              <th>Y</th>
              <th>Z / Rock RL</th>
              <th>Quality</th>
              <th>Base weight</th>
              <th>Final weight</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.controlPointId} className={row.status === "excluded" ? "excluded-row" : ""}>
                <td>{row.recordId}</td>
                <td>{format(row.x)}</td>
                <td>{format(row.y)}</td>
                <td>{format(row.z)}</td>
                <td>{row.dataQuality}</td>
                <td>{format(row.baseWeight)}</td>
                <td className={weightClass(row.finalWeight)} title={weightFormula(row)}>{format(row.finalWeight)}</td>
                <td>{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
