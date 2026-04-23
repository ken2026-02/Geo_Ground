import { create } from "zustand";
import type { AppSettings, CurrentPile, NearbyRecord } from "../types/domain";
import { defaultSettings, samplePiles, sampleRecords } from "../sample-data/demoData";

type AppState = {
  piles: CurrentPile[];
  records: NearbyRecord[];
  selectedPileId: string;
  settings: AppSettings;
  setSelectedPileId: (id: string) => void;
  updatePile: (pile: CurrentPile) => void;
  addPile: () => void;
  deletePile: (id: string) => void;
  updateRecord: (record: NearbyRecord) => void;
  addRecord: () => void;
  duplicateRecord: (id: string) => void;
  deleteRecord: (id: string) => void;
  importRecords: (records: NearbyRecord[]) => void;
  updateSettings: (settings: AppSettings) => void;
  resetDemo: () => void;
};

const storageKey = "rock-entry-depth-predictor:v1";

const loadInitial = () => {
  const saved = localStorage.getItem(storageKey);
  if (!saved) {
    return { piles: samplePiles, records: sampleRecords, selectedPileId: samplePiles[0].id, settings: defaultSettings };
  }
  try {
    const parsed = JSON.parse(saved) as Pick<AppState, "piles" | "records" | "selectedPileId" | "settings">;
    return {
      ...parsed,
      settings: {
        ...defaultSettings,
        ...parsed.settings,
        qualityWeights: { ...defaultSettings.qualityWeights, ...parsed.settings?.qualityWeights },
        uncertaintyTolerances: { ...defaultSettings.uncertaintyTolerances, ...parsed.settings?.uncertaintyTolerances },
        confidenceThresholds: { ...defaultSettings.confidenceThresholds, ...parsed.settings?.confidenceThresholds }
      }
    };
  } catch {
    return { piles: samplePiles, records: sampleRecords, selectedPileId: samplePiles[0].id, settings: defaultSettings };
  }
};

const persist = (state: Pick<AppState, "piles" | "records" | "selectedPileId" | "settings">) =>
  localStorage.setItem(storageKey, JSON.stringify(state));

export const useAppStore = create<AppState>((set, get) => ({
  ...loadInitial(),
  setSelectedPileId: (id) => {
    set({ selectedPileId: id });
    persist(get());
  },
  updatePile: (pile) => {
    set((state) => ({ piles: state.piles.map((existing) => (existing.id === pile.id ? pile : existing)) }));
    persist(get());
  },
  addPile: () => {
    const id = `P-${String(get().piles.length + 1).padStart(3, "0")}`;
    set((state) => ({ piles: [...state.piles, { id, x: 0, y: 0, collarRL: 0, localMode: true }] , selectedPileId: id }));
    persist(get());
  },
  deletePile: (id) => {
    set((state) => {
      const piles = state.piles.filter((pile) => pile.id !== id);
      return { piles, selectedPileId: piles[0]?.id ?? "" };
    });
    persist(get());
  },
  updateRecord: (record) => {
    set((state) => ({ records: state.records.map((existing) => (existing.id === record.id ? record : existing)) }));
    persist(get());
  },
  addRecord: () => {
    const id = `REC-${String(get().records.length + 1).padStart(3, "0")}`;
    set((state) => ({
      records: [
        ...state.records,
        {
          id,
          recordType: "anchor",
          dataQuality: "relative",
          horizontalDistance: 10,
          bearingFromCurrentPileDeg: 0,
          collarRL: 0,
          azimuthDeg: 0,
          inclinationDeg: -20,
          totalLength: 10,
          rockEntryDepthFromCollar: 3,
          consistency: "uncertain"
        }
      ]
    }));
    persist(get());
  },
  duplicateRecord: (id) => {
    set((state) => {
      const source = state.records.find((record) => record.id === id);
      if (!source) return state;
      const copy = { ...source, id: `${source.id}-COPY-${Date.now().toString().slice(-4)}` };
      return { records: [...state.records, copy] };
    });
    persist(get());
  },
  deleteRecord: (id) => {
    set((state) => ({ records: state.records.filter((record) => record.id !== id) }));
    persist(get());
  },
  importRecords: (records) => {
    set((state) => ({ records: [...state.records, ...records] }));
    persist(get());
  },
  updateSettings: (settings) => {
    set({ settings });
    persist(get());
  },
  resetDemo: () => {
    set({ piles: samplePiles, records: sampleRecords, selectedPileId: samplePiles[0].id, settings: defaultSettings });
    persist(get());
  }
}));
