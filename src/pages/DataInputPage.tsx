import { AlertTriangle, FileUp, Plus, RotateCcw } from "lucide-react";
import { PileTable } from "../components/PileTable";
import { RecordTable } from "../components/TableInput";
import { ImportPanel } from "../features/import/ImportPanel";
import { Hint } from "../components/Hint";
import { useAppStore } from "../store/useAppStore";
import { validateRecords } from "../lib/validation/records";
import { runPrediction } from "../features/prediction/prediction";
import { DerivedControlPointsTable } from "../components/DerivedControlPointsTable";
import { MobilePileCards } from "../components/MobilePileCards";
import { MobileRecordWorkflow } from "../components/MobileRecordWorkflow";

export function DataInputPage() {
  const {
    piles,
    records,
    selectedPileId,
    setSelectedPileId,
    updatePile,
    addPile,
    deletePile,
    updateRecord,
    addRecord,
    duplicateRecord,
    deleteRecord,
    importRecords,
    resetDemo,
    settings
  } = useAppStore();
  const validation = validateRecords(records);
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const result = pile ? runPrediction(pile, records, settings) : undefined;
  const blockingIssues = validation.filter((issue) => issue.severity === "error").length;
  const warningIssues = validation.filter((issue) => issue.severity === "warning").length;
  const usedControls = result?.auditRows.filter((row) => row.status === "used" || row.status === "downweighted").length ?? 0;

  return (
    <div className="page-stack">
      <section className="panel workflow-panel">
        <div className="section-header">
          <div className="section-header-title">
            <h2>Input Workflow</h2>
            <Hint text="Work in three steps: choose the current pile, enter nearby records, then review what the calculation actually used." />
          </div>
        </div>
        <div className="workflow-steps">
          <a href="#step-current" className="workflow-step">
            <strong>1. Current pile</strong>
            <span>{pile?.id ?? "No pile selected"}</span>
          </a>
          <a href="#step-records" className="workflow-step">
            <strong>2. Nearby records</strong>
            <span>{records.length} entered</span>
          </a>
          <a href="#step-review" className="workflow-step">
            <strong>3. Review basis</strong>
            <span>{usedControls} controls used</span>
          </a>
        </div>
        <div className="input-summary-grid">
          <div>
            <span>Current prediction</span>
            <div className="label-with-hint">
              <strong>{pile?.id ?? "Not selected"}</strong>
              <Hint text="`Current` selects the hole being predicted." />
            </div>
          </div>
          <div>
            <span>Coordinate mode</span>
            <div className="label-with-hint">
              <strong>{pile?.localMode ? "Local X/Y" : "Absolute X/Y"}</strong>
              <Hint text="`Use local X/Y` means this pile sits in a local site grid, not survey easting/northing." />
            </div>
          </div>
          <div>
            <span>Validation</span>
            <div className="label-with-hint">
              <strong>{blockingIssues} blocking / {warningIssues} warning</strong>
              <Hint text="Blocking issues exclude records from prediction until corrected." />
            </div>
          </div>
        </div>
      </section>

      <section className="panel" id="step-current">
        <div className="section-header">
          <div className="section-header-title">
            <div>
              <h2>Step 1 — Current Pile</h2>
            </div>
            <Hint text="Select the hole being predicted and confirm whether its coordinates are absolute or local." />
          </div>
          <div className="toolbar">
            <button onClick={addPile}><Plus size={16} /> Add pile</button>
            <button onClick={resetDemo}><RotateCcw size={16} /> Demo reset</button>
          </div>
        </div>
        <div className="step-note">
          <div className="step-note-heading">
            <strong>Use local X/Y</strong>
            <Hint text="Turn this on only when the pile coordinates are already expressed in the same local site grid used by nearby relative records." />
          </div>
        </div>
        <div className="desktop-only">
          <PileTable piles={piles} selectedPileId={selectedPileId} onSelect={setSelectedPileId} onUpdate={updatePile} onDelete={deletePile} />
        </div>
        <MobilePileCards piles={piles} selectedPileId={selectedPileId} onSelect={setSelectedPileId} onUpdate={updatePile} onDelete={deletePile} />
      </section>

      <section className="panel" id="step-records">
        <div className="section-header">
          <div className="section-header-title">
            <div>
              <h2>Step 2 — Nearby Records</h2>
            </div>
            <Hint text="Import or enter only records that can plausibly control the rock head near the current pile." />
          </div>
          <button onClick={addRecord}><Plus size={16} /> Add record</button>
        </div>
        <div className="step-layout">
          <ImportPanel onImport={importRecords} />
          <div className="step-note">
            <div className="step-note-heading">
              <strong>Record entry rule</strong>
              <Hint text="`surveyed` uses absolute X/Y, `relative` uses local X/Y, and `estimated` uses estimated local X/Y. Invalid rows are excluded in Step 3." />
            </div>
          </div>
        </div>
        <div className="desktop-only">
          <RecordTable records={records} onUpdate={updateRecord} onDelete={deleteRecord} />
        </div>
        <MobileRecordWorkflow records={records} auditRows={result?.auditRows ?? []} validation={validation} onUpdate={updateRecord} onDuplicate={duplicateRecord} onDelete={deleteRecord} />
      </section>

      <section className="panel" id="step-review">
        <div className="section-header">
          <div className="section-header-title">
            <div>
              <h2>Step 3 — Review Engineering Basis</h2>
            </div>
            <Hint text="Check which control points were derived, which records were excluded, and why the current result is weak or strong." />
          </div>
        </div>
        <div className="input-summary-grid review-summary-grid">
          <div>
            <span>Records entered</span>
            <div className="label-with-hint">
              <strong>{records.length}</strong>
              <Hint text="Total nearby rows in the current pile review." />
            </div>
          </div>
          <div>
            <span>Controls used</span>
            <div className="label-with-hint">
              <strong>{usedControls}</strong>
              <Hint text="Used or downweighted control points contributing to prediction." />
            </div>
          </div>
          <div>
            <span>Current result</span>
            <div className="label-with-hint">
              <strong>{result ? result.confidenceClass.toUpperCase() : "No result"}</strong>
              <Hint text={result ? `${result.methodUsed} method active after fallback logic.` : "Select a pile and valid records to generate a result."} />
            </div>
          </div>
        </div>
        {result && <DerivedControlPointsTable rows={result.auditRows} />}
        <section className="panel nested-panel" id="validation-panel">
          <div className="section-header">
            <div className="section-header-title">
              <div>
                <h2>Validation</h2>
              </div>
              <Hint text="Errors block reliable use. Warnings remain visible for engineering judgement." />
            </div>
            <FileUp size={20} />
          </div>
          <div className="issue-list">
            {validation.length === 0 ? (
              <span className="status-good">No validation issues detected.</span>
            ) : (
              validation.map((issue, index) => (
                <div key={`${issue.recordId}-${issue.field}-${index}`} className={`issue issue-${issue.severity}`}>
                  <AlertTriangle size={16} />
                  <strong>{issue.recordId}</strong>
                  <span>{issue.field}</span>
                  <p>{issue.message}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </section>

      <div className="mobile-input-actions">
        <button onClick={addRecord}>Add record</button>
        <button onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}>Import</button>
        <a href="#validation-panel">Validation</a>
        <a href="#results">Results</a>
      </div>
    </div>
  );
}
