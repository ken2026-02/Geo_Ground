import type { DataQuality, NearbyRecord } from "../types/domain";
import { enforceRecordQualityMode } from "./MobileRecordWorkflow";

type Field = keyof NearbyRecord;

const fields: { key: Field; label: string; type?: "select" | "number" | "text" }[] = [
  { key: "id", label: "ID" },
  { key: "recordType", label: "Type", type: "select" },
  { key: "dataQuality", label: "Quality", type: "select" },
  { key: "x", label: "X", type: "number" },
  { key: "y", label: "Y", type: "number" },
  { key: "horizontalDistance", label: "Rel Dist", type: "number" },
  { key: "bearingFromCurrentPileDeg", label: "Rel Bearing", type: "number" },
  { key: "estimatedDistanceMin", label: "Est Min", type: "number" },
  { key: "estimatedDistanceMax", label: "Est Max", type: "number" },
  { key: "estimatedBearingDeg", label: "Est Bearing", type: "number" },
  { key: "collarRL", label: "Collar RL", type: "number" },
  { key: "azimuthDeg", label: "Azimuth", type: "number" },
  { key: "inclinationDeg", label: "Inclination", type: "number" },
  { key: "totalLength", label: "Length", type: "number" },
  { key: "rockEntryDepthFromCollar", label: "Rock Entry", type: "number" },
  { key: "domain", label: "Domain" },
  { key: "consistency", label: "Consistency", type: "select" },
  { key: "geologyNote", label: "Geology Note" },
  { key: "remarks", label: "Remarks" }
];

const geometryFields: { key: Field; label: string; type?: "select" | "number" | "text" }[] = [
  { key: "recordType", label: "Type", type: "select" },
  { key: "x", label: "X", type: "number" },
  { key: "y", label: "Y", type: "number" },
  { key: "horizontalDistance", label: "Distance", type: "number" },
  { key: "bearingFromCurrentPileDeg", label: "Bearing", type: "number" },
  { key: "estimatedDistanceMin", label: "Est Min", type: "number" },
  { key: "estimatedDistanceMax", label: "Est Max", type: "number" },
  { key: "estimatedBearingDeg", label: "Est Bearing", type: "number" },
  { key: "collarRL", label: "RL", type: "number" },
  { key: "azimuthDeg", label: "Azimuth", type: "number" },
  { key: "inclinationDeg", label: "Inclination", type: "number" },
  { key: "totalLength", label: "Length", type: "number" },
  { key: "rockEntryDepthFromCollar", label: "Rock Entry", type: "number" }
];

const weightFields: { key: Field; label: string; type?: "select" | "number" | "text" }[] = [
  { key: "dataQuality", label: "Quality", type: "select" },
  { key: "domain", label: "Domain" },
  { key: "consistency", label: "Consistency", type: "select" }
];

const noteFields: { key: Field; label: string; type?: "select" | "number" | "text" }[] = [
  { key: "geologyNote", label: "Geology Note" },
  { key: "remarks", label: "Remarks" }
];

type Props = {
  records: NearbyRecord[];
  onUpdate: (record: NearbyRecord) => void;
  onDelete: (id: string) => void;
};

export function RecordTable({ records, onUpdate, onDelete }: Props) {
  const update = (record: NearbyRecord, key: Field, value: string) => {
    const numeric = ["x", "y", "horizontalDistance", "bearingFromCurrentPileDeg", "estimatedDistanceMin", "estimatedDistanceMax", "estimatedBearingDeg", "collarRL", "azimuthDeg", "inclinationDeg", "totalLength", "rockEntryDepthFromCollar"].includes(key);
    if (key === "dataQuality") {
      onUpdate(enforceRecordQualityMode(record, value as DataQuality));
      return;
    }
    onUpdate(enforceRecordQualityMode({ ...record, [key]: numeric ? (value === "" ? undefined : Number(value)) : value }, record.dataQuality));
  };

  const renderField = (record: NearbyRecord, field: { key: Field; label: string; type?: "select" | "number" | "text" }) => {
    if (field.type === "select") {
      return (
        <select value={String(record[field.key] ?? "")} onChange={(event) => update(record, field.key, event.target.value)}>
          {field.key === "recordType" && (
            <>
              <option value="anchor">anchor</option>
              <option value="bore">bore</option>
              <option value="pile">pile</option>
              <option value="test_point">test_point</option>
            </>
          )}
          {field.key === "dataQuality" && (
            <>
              <option value="surveyed">surveyed</option>
              <option value="relative">relative</option>
              <option value="estimated">estimated</option>
            </>
          )}
          {field.key === "consistency" && (
            <>
              <option value="">consistent</option>
              <option value="consistent">consistent</option>
              <option value="uncertain">uncertain</option>
              <option value="inconsistent">inconsistent</option>
            </>
          )}
        </select>
      );
    }
    return (
      <input
        type={field.type === "number" ? "number" : "text"}
        value={String(record[field.key] ?? "")}
        onChange={(event) => update(record, field.key, event.target.value)}
      />
    );
  };

  return (
    <>
    <div className="mobile-record-list">
      {records.map((record) => (
        <article key={record.id} className={`mobile-record-card quality-row-${record.dataQuality}`}>
          <header>
            <input value={record.id} onChange={(event) => update(record, "id", event.target.value)} />
            <button className="icon-button danger" title="Delete record" onClick={() => onDelete(record.id)}>x</button>
          </header>
          <details open>
            <summary>Geometry</summary>
            <div className="mobile-field-grid">
              {geometryFields.map((field) => (
                <label key={field.key}><span>{field.label}</span>{renderField(record, field)}</label>
              ))}
            </div>
          </details>
          <details open>
            <summary>Weight Factors</summary>
            <div className="mobile-field-grid">
              {weightFields.map((field) => (
                <label key={field.key}><span>{field.label}</span>{renderField(record, field)}</label>
              ))}
            </div>
          </details>
          <details>
            <summary>Notes</summary>
            <div className="mobile-field-grid">
              {noteFields.map((field) => (
                <label key={field.key}><span>{field.label}</span>{renderField(record, field)}</label>
              ))}
            </div>
          </details>
        </article>
      ))}
    </div>
    <div className="table-scroll desktop-record-table">
      <table className="engineering-table">
        <thead>
          <tr>
            {fields.map((field) => (
              <th key={field.key}>{field.label}</th>
            ))}
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} className={`quality-row-${record.dataQuality}`}>
              {fields.map((field) => (
                <td key={field.key}>
                  {renderField(record, field)}
                </td>
              ))}
              <td>
                <button className="icon-button danger" title="Delete record" onClick={() => onDelete(record.id)}>
                  x
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
