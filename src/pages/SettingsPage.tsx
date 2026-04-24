import { Save } from "lucide-react";
import { useAppStore } from "../store/useAppStore";
import { Hint } from "../components/Hint";
import type { AppSettings, DataQuality } from "../types/domain";
import { defaultSettings } from "../sample-data/demoData";

const qualityFields: DataQuality[] = ["surveyed", "relative", "estimated"];

export function SettingsPage() {
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => updateSettings({ ...settings, [key]: value });

  return (
    <div className="settings-layout">
      <section className="panel settings-overview">
        <div className="section-header">
          <div className="section-header-title">
            <div>
              <h2>Field Settings</h2>
            </div>
            <Hint text="Only Basic Settings usually need changing on site. Advanced and Uncertainty are calibration controls." />
          </div>
          <button onClick={() => updateSettings(defaultSettings)}>Restore recommended</button>
        </div>
        <div className="definition-list">
          <dt>Recommended method</dt>
          <dd>Use local weighted plane fit when at least 3 useful control points exist.</dd>
          <dt>When IDW is useful</dt>
          <dd>Use IDW when the rock surface is clearly curved but you still have enough nearby points to support interpolation.</dd>
          <dt>Why not more complex curves in V1</dt>
          <dd>Quadratic surfaces, TIN, RBF, or kriging can fit curved rock heads better, but they can also overfit sparse or mixed-quality records. They are better added later with stronger audit controls.</dd>
          <dt>Recommended domain filter</dt>
          <dd>Keep geology domain grouping on unless you are deliberately mixing domains for a sensitivity check.</dd>
          <dt>When to adjust</dt>
          <dd>Only change thresholds or weights if the project team has agreed a calibration basis.</dd>
        </div>
      </section>
      <details className="panel settings-group" open>
        <summary>Basic Settings</summary>
        <label className="form-row"><span>Search radius (m)</span><input type="number" value={settings.searchRadius} onChange={(event) => update("searchRadius", Number(event.target.value))} /></label>
        <label className="form-row">
          <span>Preferred method</span>
          <select value={settings.interpolationMethod} onChange={(event) => update("interpolationMethod", event.target.value as AppSettings["interpolationMethod"])}>
            <option value="plane_fit">Local weighted plane fit</option>
            <option value="idw">IDW surface interpolation</option>
            <option value="nearest">Nearest-neighbour fallback</option>
          </select>
        </label>
        <div className="step-note">
          <div className="step-note-heading">
            <strong>Surface fitting guidance</strong>
            <Hint text="Plane fit is the default engineering baseline. IDW can represent local curvature better. Nearest is only a sparse-data fallback, not a surface fit." />
          </div>
        </div>
        <label className="form-row"><span>Minimum points for plane fit</span><input type="number" value={settings.minimumPlaneFitPoints} onChange={(event) => update("minimumPlaneFitPoints", Number(event.target.value))} /></label>
        <label className="form-row"><span>Filter by geology domain</span><input type="checkbox" checked={settings.geologicalDomainGrouping} onChange={(event) => update("geologicalDomainGrouping", event.target.checked)} /></label>
        <label className="form-row"><span>Filter by slope sector</span><input type="checkbox" checked={settings.sameSlopeSectorEnabled} onChange={(event) => update("sameSlopeSectorEnabled", event.target.checked)} /></label>
      </details>

      <details className="panel settings-group">
        <summary>Advanced</summary>
        <label className="form-row"><span>Distance weighting exponent</span><input type="number" step="0.1" value={settings.distanceExponent} onChange={(event) => update("distanceExponent", Number(event.target.value))} /></label>
        <label className="form-row"><span>Outlier threshold (RL m)</span><input type="number" step="0.1" value={settings.outlierThreshold} onChange={(event) => update("outlierThreshold", Number(event.target.value))} /></label>
        <label className="form-row"><span>Estimated data warning ratio</span><input type="number" step="0.05" value={settings.estimatedWarningRatio} onChange={(event) => update("estimatedWarningRatio", Number(event.target.value))} /></label>
        <label className="form-row"><span>Model spread warning (m)</span><input type="number" step="0.1" value={settings.modelSpreadWarningThreshold} onChange={(event) => update("modelSpreadWarningThreshold", Number(event.target.value))} /></label>
        <label className="form-row"><span>Outlier count warning</span><input type="number" value={settings.outlierCountWarningThreshold} onChange={(event) => update("outlierCountWarningThreshold", Number(event.target.value))} /></label>
        <label className="form-row"><span>Monte Carlo runs</span><input type="number" min="0" max="500" value={settings.monteCarloRuns} onChange={(event) => update("monteCarloRuns", Number(event.target.value))} /></label>
        {qualityFields.map((quality) => (
          <label className="form-row" key={quality}>
            <span>{quality} base weight</span>
            <input
              type="number"
              step="0.05"
              value={settings.qualityWeights[quality]}
              onChange={(event) =>
                update("qualityWeights", { ...settings.qualityWeights, [quality]: Number(event.target.value) })
              }
            />
          </label>
        ))}
        <label className="form-row"><span>Chainage window filter</span><input type="checkbox" checked={settings.chainageWindowEnabled} onChange={(event) => update("chainageWindowEnabled", event.target.checked)} /></label>
      </details>

      <details className="panel settings-group">
        <summary>Uncertainty</summary>
        <label className="form-row"><span>Position XY tolerance (m)</span><input type="number" step="0.05" value={settings.uncertaintyTolerances.positionXY} onChange={(event) => update("uncertaintyTolerances", { ...settings.uncertaintyTolerances, positionXY: Number(event.target.value) })} /></label>
        <label className="form-row"><span>RL tolerance (m)</span><input type="number" step="0.05" value={settings.uncertaintyTolerances.rl} onChange={(event) => update("uncertaintyTolerances", { ...settings.uncertaintyTolerances, rl: Number(event.target.value) })} /></label>
        <label className="form-row"><span>Azimuth tolerance</span><input type="number" step="0.1" value={settings.uncertaintyTolerances.azimuthDeg} onChange={(event) => update("uncertaintyTolerances", { ...settings.uncertaintyTolerances, azimuthDeg: Number(event.target.value) })} /></label>
        <label className="form-row"><span>Inclination tolerance</span><input type="number" step="0.1" value={settings.uncertaintyTolerances.inclinationDeg} onChange={(event) => update("uncertaintyTolerances", { ...settings.uncertaintyTolerances, inclinationDeg: Number(event.target.value) })} /></label>
        <label className="form-row"><span>Rock entry pick tolerance</span><input type="number" step="0.05" value={settings.uncertaintyTolerances.rockEntryDepth} onChange={(event) => update("uncertaintyTolerances", { ...settings.uncertaintyTolerances, rockEntryDepth: Number(event.target.value) })} /></label>
        <label className="form-row"><span>High confidence threshold</span><input type="number" value={settings.confidenceThresholds.high} onChange={(event) => update("confidenceThresholds", { ...settings.confidenceThresholds, high: Number(event.target.value) })} /></label>
        <label className="form-row"><span>Medium confidence threshold</span><input type="number" value={settings.confidenceThresholds.medium} onChange={(event) => update("confidenceThresholds", { ...settings.confidenceThresholds, medium: Number(event.target.value) })} /></label>
      </details>

      <details className="panel settings-group">
        <summary>Assumptions</summary>
        <Save size={20} />
        <label className="form-row">
          <span>Inclination convention</span>
          <select value={settings.inclinationConvention} onChange={(event) => update("inclinationConvention", event.target.value as AppSettings["inclinationConvention"])}>
            <option value="from_horizontal_negative_down">From horizontal, negative downward</option>
            <option value="from_vertical">From vertical</option>
          </select>
        </label>
        <label className="form-row">
          <span>Azimuth clockwise from north</span>
          <input type="checkbox" checked={settings.azimuthClockwiseFromNorth} onChange={(event) => update("azimuthClockwiseFromNorth", event.target.checked)} />
        </label>
        <label className="form-row stacked">
          <span>RL datum note</span>
          <textarea value={settings.rlDatumNote} onChange={(event) => update("rlDatumNote", event.target.value)} />
        </label>
        <label className="form-row stacked">
          <span>Rock entry definition</span>
          <textarea value={settings.rockEntryDefinition} onChange={(event) => update("rockEntryDefinition", event.target.value)} />
        </label>
      </details>
    </div>
  );
}
