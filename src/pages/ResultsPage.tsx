import { Download, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Metric } from "../components/Metric";
import { Hint } from "../components/Hint";
import { DerivedControlPointsTable } from "../components/DerivedControlPointsTable";
import { runPrediction } from "../features/prediction/prediction";
import { useAppStore } from "../store/useAppStore";

const format = (value?: number, decimals = 2) => (value === undefined ? "n/a" : value.toFixed(decimals));
const methodLabel = (method: string) =>
  method === "plane_fit" ? "Plane fit" : method === "idw" ? "IDW interpolation" : "Nearest fallback";
const riskLevel = (resultWarnings: string[]) =>
  resultWarnings.some((warning) => warning.toLowerCase().includes("low confidence") || warning.toLowerCase().includes("extrapolated"))
    ? "Critical"
    : resultWarnings.length > 0
      ? "Advisory"
      : "Clear";

export function ResultsPage() {
  const [acknowledgedLowConfidence, setAcknowledgedLowConfidence] = useState(false);
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const result = pile ? runPrediction(pile, records, settings) : undefined;
  const primaryWarning = result?.warnings[0];
  const primaryRisk = result ? riskLevel(result.warnings) : "Critical";
  const decisionStatement =
    result?.predictedRockEntryDepth !== undefined && result.uncertainty.p10 !== undefined && result.uncertainty.p90 !== undefined && pile?.collarRL !== undefined
      ? `Likely rock within ${format(pile.collarRL - result.uncertainty.p90)}-${format(pile.collarRL - result.uncertainty.p10)} m below collar. Confidence ${result.confidenceClass.toUpperCase()}. Verification required.`
      : `Prediction basis incomplete. Confidence ${result?.confidenceClass.toUpperCase() ?? "LOW"}. Verification required.`;

  const exportCsv = () => {
    if (!result || (result.confidenceClass === "low" && !acknowledgedLowConfidence)) return;
    const headers = ["pileId", "predictedRockHeadRL", "predictedRockEntryDepth", "p10RockHeadRL", "p50RockHeadRL", "p90RockHeadRL", "confidenceClass", "confidenceScore", "uncertaintyPlusMinus", "methodUsed", "planeFit", "idw", "nearest", "modelSpread", "warnings"];
    const row = [
      result.pileId,
      result.predictedRockHeadRL ?? "",
      result.predictedRockEntryDepth ?? "",
      result.uncertainty.p10 ?? "",
      result.uncertainty.p50 ?? "",
      result.uncertainty.p90 ?? "",
      result.confidenceClass,
      result.confidenceScore,
      result.uncertaintyPlusMinus ?? "",
      result.methodUsed,
      result.modelOutputs.planeFit ?? "",
      result.modelOutputs.idw ?? "",
      result.modelOutputs.nearest ?? "",
      result.modelSpread ?? "",
      result.warnings.join(" | ")
    ];
    const blob = new Blob([[headers.join(","), row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")].join("\n")], {
      type: "text/csv"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${result.pileId}-rock-entry-prediction.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!pile || !result) return <section className="panel">No pile selected.</section>;

  return (
    <div className="page-stack results-page">
      <section className="panel result-decision-grid">
        <div className={`result-primary-card confidence-${result.confidenceClass}`}>
          <span>Expected Rock Entry Depth</span>
          <strong>{format(result.predictedRockEntryDepth)} m</strong>
          <small>{decisionStatement}</small>
        </div>
        <div className="result-decision-card">
          <span>Confidence</span>
          <div className="label-with-hint">
            <strong>{result.confidenceClass.toUpperCase()} ({result.confidenceScore}/100)</strong>
            <Hint text={`${result.usedControlPointIds.length} controls used, ${result.confidenceInputs.extrapolated ? "extrapolated result" : "bounded by nearby control"}`} />
          </div>
        </div>
        <div className={`result-decision-card ${primaryRisk === "Critical" ? "decision-risk-critical" : primaryRisk === "Advisory" ? "decision-risk-advisory" : ""}`}>
          <span>Risk</span>
          <div className="label-with-hint">
            <strong>{primaryRisk}</strong>
            <Hint text={primaryWarning ?? "No forced warning."} />
          </div>
        </div>
      </section>
      <section className={`mobile-result-hero confidence-${result.confidenceClass}`}>
        <span>Expected Rock Entry Depth</span>
        <strong>{format(result.predictedRockEntryDepth)} m</strong>
        <div>
          <b>{result.confidenceClass.toUpperCase()} confidence</b>
          <small>{result.confidenceScore}/100</small>
        </div>
      </section>
      <section className="decision-statement">
        <div className="label-with-hint">
          <strong>Decision Statement</strong>
          <Hint text="Interpreted surface, not direct proof. Do not use as sole drilling control." />
        </div>
        <span>{decisionStatement}</span>
      </section>
      {result.warnings.length > 0 && (
        <section className="mobile-warning-banner">
          <strong>{primaryWarning}</strong>
          <span>Interpreted surface, not direct proof. Do not use as sole drilling control.</span>
        </section>
      )}
      <section className="result-band">
        <div>
          <h2>Result Summary: {pile.id}</h2>
          <p>{result.resultBasis}</p>
        </div>
        <div className="export-lock">
          {result.confidenceClass === "low" && (
            <label><input type="checkbox" checked={acknowledgedLowConfidence} onChange={(event) => setAcknowledgedLowConfidence(event.target.checked)} /> Acknowledge LOW confidence</label>
          )}
          <button disabled={result.confidenceClass === "low" && !acknowledgedLowConfidence} onClick={exportCsv}><Download size={16} /> Export result CSV</button>
        </div>
      </section>
      <section className="panel result-tier-panel">
        <h2>Basis</h2>
        <div className="metric-grid">
          <Metric label="Predicted Rock Head RL" value={format(result.predictedRockHeadRL)} basis="Interpreted surface, not direct proof" />
          <Metric label="Uncertainty Band" value={`+/- ${format(result.uncertaintyPlusMinus)} m`} basis="Half P10-P90 Monte Carlo interval" />
          <Metric label="Prediction Method" value={methodLabel(result.methodUsed)} basis={result.methodUsed === "nearest" ? "Fallback because stronger interpolation requirements were not met" : "Current method used for the reported result"} />
        </div>
      </section>
      <section className="panel result-tier-panel">
        <h2>Risk and Use Limits</h2>
        <div className="definition-list">
          <dt>Controls used</dt>
          <dd>{result.usedControlPointIds.length} used, {result.excludedControlPointIds.length} excluded</dd>
          <dt>Extrapolation</dt>
          <dd>{result.confidenceInputs.extrapolated ? "Yes — result sits outside the local control envelope." : "No — result is bounded by nearby control."}</dd>
          <dt>Model spread</dt>
          <dd>{result.modelSpread === undefined ? "Single fallback result only." : `${format(result.modelSpread)} m between available models.`}</dd>
          <dt>Main warning</dt>
          <dd>{primaryWarning ?? "No forced warning."}</dd>
        </div>
      </section>
      <details className="panel collapsible-panel">
        <summary>Evidence — Model Comparison</summary>
          <div className="metric-grid">
            <Metric label="Plane Fit RL" value={format(result.modelOutputs.planeFit)} basis="z = ax + by + c" />
            <Metric label="IDW RL" value={format(result.modelOutputs.idw)} basis={`p = ${settings.distanceExponent}`} />
            <Metric label="Nearest RL" value={format(result.modelOutputs.nearest)} basis="Sparse-data fallback" />
            <Metric label="Model Spread" value={result.modelSpread === undefined ? "Single fallback" : `${format(result.modelSpread)} m`} basis={result.modelSpread === undefined ? "Only one model result available" : "max(model) - min(model)"} tone={(result.modelSpread ?? 0) > settings.modelSpreadWarningThreshold ? "warning" : "normal"} />
            <Metric label="Monte Carlo P10 / P50 / P90" value={`${format(result.uncertainty.p10)} / ${format(result.uncertainty.p50)} / ${format(result.uncertainty.p90)}`} basis={`${result.uncertainty.validRuns}/${result.uncertainty.runs} valid runs`} />
            <Metric label="Monte Carlo Std Dev" value={`${format(result.uncertainty.standardDeviation)} m`} basis="Input perturbation uncertainty" />
          </div>
      </details>
      <details className="panel collapsible-panel">
        <summary>Evidence — Confidence Inputs</summary>
          <dl className="definition-list">
            <dt>Valid point count</dt>
            <dd>{result.confidenceInputs.validPointCount}</dd>
            <dt>Average distance</dt>
            <dd>{format(result.confidenceInputs.averageDistance)} m</dd>
            <dt>Average quality weight</dt>
            <dd>{format(result.confidenceInputs.averageQualityWeight)}</dd>
            <dt>Estimated data ratio</dt>
            <dd>{format(result.confidenceInputs.estimatedRatio * 100, 1)}%</dd>
            <dt>Fit RMSE</dt>
            <dd>{format(result.confidenceInputs.fitRmse)} m</dd>
            <dt>Extrapolated</dt>
            <dd>{result.confidenceInputs.extrapolated ? "yes" : "no"}</dd>
          </dl>
      </details>
      <details className="collapsible-panel">
        <summary>Evidence — Used Controls</summary>
        <DerivedControlPointsTable rows={result.auditRows} />
      </details>
      <section className="panel warning-panel">
        <div className="section-header">
          <div>
            <h2>Forced Warnings</h2>
            <p>These warnings define whether the result can be treated as a strong control or only a rough guide.</p>
          </div>
          <TriangleAlert size={22} />
        </div>
        <div className="warning-grid">
          {result.warnings.map((warning) => (
            <div className={`warning-chip ${warning.toLowerCase().includes("low confidence") || warning.toLowerCase().includes("extrapolated") ? "warning-critical" : "warning-advisory"}`} key={warning}>{warning}</div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Assumptions</h2>
        <dl className="definition-list">
          <dt>Rock entry definition</dt>
          <dd>{settings.rockEntryDefinition}</dd>
          <dt>RL datum</dt>
          <dd>{settings.rlDatumNote}</dd>
          <dt>Quality weighting</dt>
          <dd>surveyed {settings.qualityWeights.surveyed}, relative {settings.qualityWeights.relative}, estimated {settings.qualityWeights.estimated}</dd>
        </dl>
      </section>
      <div className={`mobile-sticky-result confidence-${result.confidenceClass}`}>
        <span>Depth <strong>{format(result.predictedRockEntryDepth)} m</strong></span>
        <span>{result.confidenceClass}</span>
        <span>{result.warnings.length ? "warning" : "clear"}</span>
      </div>
    </div>
  );
}
