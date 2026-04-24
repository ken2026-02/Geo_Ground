import { useMemo, useState } from "react";
import type { NearbyRecord } from "../../types/domain";
import { buildSuggestedMapping, columnsFromRows, mapRowsToRecords, parseImportFile, type ImportMapping } from "./importRecords";
import { Hint } from "../../components/Hint";

const targetFields: Array<keyof NearbyRecord | "ignore"> = [
  "ignore",
  "id",
  "recordType",
  "dataQuality",
  "x",
  "y",
  "horizontalDistance",
  "bearingFromCurrentPileDeg",
  "estimatedDistanceMin",
  "estimatedDistanceMax",
  "estimatedBearingDeg",
  "collarRL",
  "toeRL",
  "azimuthDeg",
  "inclinationDeg",
  "totalLength",
  "rockEntryDepthFromCollar",
  "rockExitDepthFromCollar",
  "geologyNote",
  "domain",
  "remarks"
];

type Props = {
  onImport: (records: NearbyRecord[]) => void;
};

export function ImportPanel({ onImport }: Props) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ImportMapping>({});
  const columns = useMemo(() => columnsFromRows(rows), [rows]);

  const loadFile = async (file?: File) => {
    if (!file) return;
    const parsedRows = await parseImportFile(file);
    setRows(parsedRows);
    setMapping(buildSuggestedMapping(columnsFromRows(parsedRows)));
  };

  const commitImport = () => {
    const records = mapRowsToRecords(rows, mapping);
    onImport(records);
    setRows([]);
    setMapping({});
  };

  return (
    <section className="panel">
      <div className="section-header">
        <div className="section-header-title">
          <div>
            <h2>Import Mapper</h2>
          </div>
          <Hint text="CSV and Excel columns can be mapped to the V1 record model before import." />
        </div>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={(event) => loadFile(event.target.files?.[0])} />
      </div>
      {columns.length > 0 && (
        <>
          <div className="mapping-grid">
            {columns.map((column) => (
              <label key={column}>
                <span>{column}</span>
                <select
                  value={mapping[column] ?? "ignore"}
                  onChange={(event) => setMapping({ ...mapping, [column]: event.target.value as keyof NearbyRecord | "ignore" })}
                >
                  {targetFields.map((field) => (
                    <option key={field} value={field}>
                      {field}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="toolbar">
            <span>{rows.length} rows staged</span>
            <button onClick={commitImport}>Import mapped records</button>
          </div>
        </>
      )}
    </section>
  );
}
