import { useMemo, useState } from "react";
import type { DataQuality, NearbyRecord, TraceabilityRow, ValidationIssue } from "../types/domain";

type Props = {
  records: NearbyRecord[];
  auditRows: TraceabilityRow[];
  validation: ValidationIssue[];
  onUpdate: (record: NearbyRecord) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
};

const numericFields: Array<keyof NearbyRecord> = [
  "x",
  "y",
  "horizontalDistance",
  "bearingFromCurrentPileDeg",
  "estimatedDistanceMin",
  "estimatedDistanceMax",
  "estimatedBearingDeg",
  "collarRL",
  "azimuthDeg",
  "inclinationDeg",
  "totalLength",
  "rockEntryDepthFromCollar"
];

export function enforceRecordQualityMode(record: NearbyRecord, quality: DataQuality): NearbyRecord {
  const next: NearbyRecord = { ...record, dataQuality: quality };
  if (quality === "surveyed") {
    next.horizontalDistance = undefined;
    next.bearingFromCurrentPileDeg = undefined;
    next.estimatedDistanceMin = undefined;
    next.estimatedDistanceMax = undefined;
    next.estimatedBearingDeg = undefined;
  }
  if (quality === "relative") {
    next.x = undefined;
    next.y = undefined;
    next.estimatedDistanceMin = undefined;
    next.estimatedDistanceMax = undefined;
    next.estimatedBearingDeg = undefined;
  }
  if (quality === "estimated") {
    next.x = undefined;
    next.y = undefined;
    next.horizontalDistance = undefined;
    next.bearingFromCurrentPileDeg = undefined;
  }
  return next;
}

export function MobileRecordWorkflow({ records, auditRows, validation, onUpdate, onDuplicate, onDelete }: Props) {
  const [editingId, setEditingId] = useState<string>();
  const editing = records.find((record) => record.id === editingId);
  const issueMap = useMemo(
    () => new Map(records.map((record) => [record.id, validation.filter((issue) => issue.recordId === record.id)])),
    [records, validation]
  );
  const auditMap = useMemo(() => new Map(auditRows.map((row) => [row.recordId, row])), [auditRows]);

  const update = (record: NearbyRecord, field: keyof NearbyRecord, value: string) => {
    if (field === "dataQuality") {
      onUpdate(enforceRecordQualityMode(record, value as DataQuality));
      return;
    }
    const nextValue = numericFields.includes(field) ? (value === "" ? undefined : Number(value)) : value;
    onUpdate(enforceRecordQualityMode({ ...record, [field]: nextValue }, record.dataQuality));
  };

  return (
    <>
      <div className="mobile-nearby-list">
        {records.map((record) => {
          const issues = issueMap.get(record.id) ?? [];
          const audit = auditMap.get(record.id);
          const invalid = issues.some((issue) => issue.severity === "error");
          const status = invalid ? "invalid" : audit?.status ?? "excluded";
          return (
            <article key={record.id} className={`nearby-record-card status-border-${status}`}>
              <header>
                <div>
                  <strong>{record.id}</strong>
                  <span>{record.recordType} / {record.dataQuality}</span>
                </div>
                <b className={`status-pill status-${status}`}>{status}</b>
              </header>
              <div className="record-card-grid">
                <span>Rock entry {record.rockEntryDepthFromCollar ?? "n/a"}</span>
                <span>Rock RL {audit?.z?.toFixed(2) ?? "n/a"}</span>
                <span>Weight {audit?.finalWeight?.toFixed(4) ?? "n/a"}</span>
              </div>
              {issues[0] && <p className="record-warning">{issues[0].message}</p>}
              <footer>
                <button onClick={() => setEditingId(record.id)}>Edit</button>
                <button onClick={() => onDuplicate(record.id)}>Duplicate</button>
                <button className="danger" onClick={() => onDelete(record.id)}>Delete</button>
              </footer>
            </article>
          );
        })}
      </div>
      {editing && (
        <div className="record-edit-sheet" role="dialog" aria-modal="true">
          <div className="record-edit-header">
            <strong>Edit Record {editing.id}</strong>
            <button onClick={() => setEditingId(undefined)}>Done</button>
          </div>
          <div className="record-edit-body">
            <details open>
              <summary>Geometry</summary>
              <label><span>ID</span><input value={editing.id} onChange={(event) => update(editing, "id", event.target.value)} /></label>
              <label><span>Type</span><select value={editing.recordType} onChange={(event) => update(editing, "recordType", event.target.value)}><option value="anchor">anchor</option><option value="bore">bore</option><option value="pile">pile</option><option value="test_point">test_point</option></select></label>
              {editing.dataQuality === "surveyed" && <div className="compact-row"><label><span>X</span><input type="number" value={editing.x ?? ""} onChange={(event) => update(editing, "x", event.target.value)} /></label><label><span>Y</span><input type="number" value={editing.y ?? ""} onChange={(event) => update(editing, "y", event.target.value)} /></label></div>}
              {editing.dataQuality === "relative" && <div className="compact-row"><label><span>Distance</span><input type="number" value={editing.horizontalDistance ?? ""} onChange={(event) => update(editing, "horizontalDistance", event.target.value)} /></label><label><span>Bearing</span><input type="number" value={editing.bearingFromCurrentPileDeg ?? ""} onChange={(event) => update(editing, "bearingFromCurrentPileDeg", event.target.value)} /></label></div>}
              {editing.dataQuality === "estimated" && <><div className="compact-row"><label><span>Est min</span><input type="number" value={editing.estimatedDistanceMin ?? ""} onChange={(event) => update(editing, "estimatedDistanceMin", event.target.value)} /></label><label><span>Est max</span><input type="number" value={editing.estimatedDistanceMax ?? ""} onChange={(event) => update(editing, "estimatedDistanceMax", event.target.value)} /></label></div><label><span>Est bearing</span><input type="number" value={editing.estimatedBearingDeg ?? ""} onChange={(event) => update(editing, "estimatedBearingDeg", event.target.value)} /></label></>}
              <div className="compact-row"><label><span>Collar RL</span><input type="number" value={editing.collarRL ?? ""} onChange={(event) => update(editing, "collarRL", event.target.value)} /></label><label><span>Rock entry</span><input type="number" value={editing.rockEntryDepthFromCollar ?? ""} onChange={(event) => update(editing, "rockEntryDepthFromCollar", event.target.value)} /></label></div>
              <div className="compact-row"><label><span>Azimuth</span><input type="number" value={editing.azimuthDeg ?? ""} onChange={(event) => update(editing, "azimuthDeg", event.target.value)} /></label><label><span>Inclination</span><input type="number" value={editing.inclinationDeg ?? ""} onChange={(event) => update(editing, "inclinationDeg", event.target.value)} /></label></div>
              <label><span>Length</span><input type="number" value={editing.totalLength ?? ""} onChange={(event) => update(editing, "totalLength", event.target.value)} /></label>
            </details>
            <details open>
              <summary>Weight Factors</summary>
              <label><span>Quality</span><select value={editing.dataQuality} onChange={(event) => update(editing, "dataQuality", event.target.value)}><option value="surveyed">surveyed</option><option value="relative">relative</option><option value="estimated">estimated</option></select></label>
              <label><span>Domain</span><input value={editing.domain ?? ""} onChange={(event) => update(editing, "domain", event.target.value)} /></label>
              <label><span>Consistency</span><select value={editing.consistency ?? "consistent"} onChange={(event) => update(editing, "consistency", event.target.value)}><option value="consistent">consistent</option><option value="uncertain">uncertain</option><option value="inconsistent">inconsistent</option></select></label>
            </details>
            <details>
              <summary>Notes</summary>
              <label><span>Geology note</span><textarea value={editing.geologyNote ?? ""} onChange={(event) => update(editing, "geologyNote", event.target.value)} /></label>
              <label><span>Remarks</span><textarea value={editing.remarks ?? ""} onChange={(event) => update(editing, "remarks", event.target.value)} /></label>
            </details>
          </div>
        </div>
      )}
    </>
  );
}
