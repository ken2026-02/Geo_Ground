import { AlertTriangle, FileUp, Plus, RotateCcw } from "lucide-react";
import { PileTable } from "../components/PileTable";
import { RecordTable } from "../components/TableInput";
import { ImportPanel } from "../features/import/ImportPanel";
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

  return (
    <div className="page-stack">
      <section className="panel" id="validation-panel">
        <div className="section-header">
          <div>
            <h2>Current Pile Table</h2>
            <p>Selected pile defines the prediction point and local origin for relative records.</p>
          </div>
          <div className="toolbar">
            <button onClick={addPile}><Plus size={16} /> Add pile</button>
            <button onClick={resetDemo}><RotateCcw size={16} /> Demo reset</button>
          </div>
        </div>
        <div className="desktop-only">
          <PileTable piles={piles} selectedPileId={selectedPileId} onSelect={setSelectedPileId} onUpdate={updatePile} onDelete={deletePile} />
        </div>
        <MobilePileCards piles={piles} selectedPileId={selectedPileId} onSelect={setSelectedPileId} onUpdate={updatePile} onDelete={deletePile} />
      </section>

      <ImportPanel onImport={importRecords} />

      <section className="panel">
        <div className="section-header">
          <div>
            <h2>Nearby Record Table</h2>
            <p>Surveyed, relative, and estimated records are retained as separate quality classes.</p>
          </div>
          <button onClick={addRecord}><Plus size={16} /> Add record</button>
        </div>
        <div className="desktop-only">
          <RecordTable records={records} onUpdate={updateRecord} onDelete={deleteRecord} />
        </div>
        <MobileRecordWorkflow records={records} auditRows={result?.auditRows ?? []} validation={validation} onUpdate={updateRecord} onDuplicate={duplicateRecord} onDelete={deleteRecord} />
      </section>

      {result && <DerivedControlPointsTable rows={result.auditRows} />}

      <section className="panel">
        <div className="section-header">
          <div>
            <h2>Validation</h2>
            <p>Errors block reliable use. Warnings remain visible for engineering judgement.</p>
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
      <div className="mobile-input-actions">
        <button onClick={addRecord}>Add record</button>
        <button onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}>Import</button>
        <a href="#validation-panel">Validation</a>
        <a href="#results">Results</a>
      </div>
    </div>
  );
}
