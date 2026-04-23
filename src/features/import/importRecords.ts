import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { DataQuality, NearbyRecord, RecordType } from "../../types/domain";

export type ImportMapping = Record<string, keyof NearbyRecord | "ignore">;

export const suggestedMapping: ImportMapping = {
  ID: "id",
  id: "id",
  record_id: "id",
  Type: "recordType",
  RecordType: "recordType",
  Easting: "x",
  Northing: "y",
  RL: "collarRL",
  CollarRL: "collarRL",
  Azimuth: "azimuthDeg",
  Dip: "inclinationDeg",
  Inclination: "inclinationDeg",
  Length: "totalLength",
  "Rock Entry": "rockEntryDepthFromCollar",
  RockEntry: "rockEntryDepthFromCollar",
  Remarks: "remarks",
  Note: "geologyNote",
  Quality: "dataQuality",
  Domain: "domain"
};

const numericFields = new Set<keyof NearbyRecord>([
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
  "rockExitDepthFromCollar"
]);

export async function parseImportFile(file: File): Promise<Record<string, unknown>[]> {
  if (file.name.toLowerCase().endsWith(".csv")) {
    return new Promise((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => resolve(result.data),
        error: reject
      });
    });
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer);
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: "" });
}

export function columnsFromRows(rows: Record<string, unknown>[]) {
  return Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
}

export function buildSuggestedMapping(columns: string[]): ImportMapping {
  return Object.fromEntries(columns.map((column) => [column, suggestedMapping[column] ?? "ignore"]));
}

export function mapRowsToRecords(rows: Record<string, unknown>[], mapping: ImportMapping): NearbyRecord[] {
  return rows.map((row, index) => {
    const record: Partial<NearbyRecord> = {};
    Object.entries(mapping).forEach(([column, target]) => {
      if (target === "ignore") return;
      const rawValue = row[column];
      if (rawValue === "" || rawValue === null || rawValue === undefined) return;
      const value = numericFields.has(target as keyof NearbyRecord) ? Number(rawValue) : String(rawValue);
      (record as Record<string, unknown>)[target] = Number.isNaN(value) ? undefined : value;
    });
    return {
      id: record.id ?? `IMPORT-${index + 1}`,
      recordType: normalizeRecordType(record.recordType),
      dataQuality: normalizeQuality(record.dataQuality),
      ...record
    } as NearbyRecord;
  });
}

function normalizeQuality(value: unknown): DataQuality {
  const quality = String(value ?? "relative").toLowerCase();
  if (quality === "surveyed" || quality === "estimated" || quality === "relative") return quality;
  return "relative";
}

function normalizeRecordType(value: unknown): RecordType {
  const type = String(value ?? "anchor").toLowerCase().replace(" ", "_");
  if (type === "anchor" || type === "bore" || type === "pile" || type === "test_point") return type;
  return "anchor";
}
