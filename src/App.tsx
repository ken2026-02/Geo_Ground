import { BarChart3, ClipboardList, Cuboid, Database, Map, MoreHorizontal, PanelTop, Settings, Waypoints } from "lucide-react";
import { useState } from "react";
import { DataInputPage } from "./pages/DataInputPage";
import { Hint } from "./components/Hint";
import { PlanViewPage } from "./pages/PlanViewPage";
import { ResultsPage } from "./pages/ResultsPage";
import { SectionViewPage } from "./pages/SectionViewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TraceabilityPage } from "./pages/TraceabilityPage";
import { Visualisation3DPage } from "./pages/Visualisation3DPage";
import { runPrediction } from "./features/prediction/prediction";
import { useAppStore } from "./store/useAppStore";

const tabs = [
  { id: "input", label: "Input", icon: Database, component: DataInputPage },
  { id: "settings", label: "Settings", icon: Settings, component: SettingsPage },
  { id: "result", label: "Results", icon: BarChart3, component: ResultsPage },
  { id: "visual3d", label: "3D", icon: Cuboid, component: Visualisation3DPage },
  { id: "plan", label: "Plan", icon: Map, component: PlanViewPage },
  { id: "section", label: "Section", icon: Waypoints, component: SectionViewPage },
  { id: "audit", label: "Audit", icon: ClipboardList, component: TraceabilityPage }
] as const;

const mobilePrimaryTabs = ["input", "result", "plan", "visual3d", "section"] as const;

export function App() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("result");
  const [moreOpen, setMoreOpen] = useState(false);
  const { piles, records, selectedPileId, settings } = useAppStore();
  const pile = piles.find((item) => item.id === selectedPileId) ?? piles[0];
  const result = pile ? runPrediction(pile, records, settings) : undefined;
  const Active = tabs.find((tab) => tab.id === activeTab)?.component ?? ResultsPage;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <PanelTop size={26} />
          <div>
            <h1>Rock Entry Depth Predictor</h1>
            <span>V1 local engineering tool</span>
          </div>
        </div>
        <nav>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}>
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <strong>Prediction Label</strong>
          <span>{result?.confidenceClass === "high" ? "Survey-based" : result?.confidenceClass === "medium" ? "Mixed-quality prediction" : "Low confidence"}</span>
          <Hint text="Estimated inputs are always downgraded in weighting." />
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            <span className="eyebrow">Current prediction pile</span>
            <h2>{pile?.id ?? "No pile selected"}</h2>
          </div>
          <div className="topbar-status">
            <span>{result?.methodUsed === "plane_fit" ? "Plane fit" : result?.methodUsed === "idw" ? "IDW" : "Nearest fallback"}</span>
            <strong>{result?.confidenceClass?.toUpperCase() ?? "N/A"} {result?.confidenceScore ?? 0}/100</strong>
          </div>
        </header>
        <Active />
      </main>
      <nav className="mobile-bottom-nav">
        {tabs
          .filter((tab) => mobilePrimaryTabs.includes(tab.id as (typeof mobilePrimaryTabs)[number]))
          .map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => { setActiveTab(tab.id); setMoreOpen(false); }}>
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        <button className={moreOpen || activeTab === "settings" || activeTab === "audit" ? "active" : ""} onClick={() => setMoreOpen(!moreOpen)}>
          <MoreHorizontal size={18} />
          <span>More</span>
        </button>
        {moreOpen && (
          <div className="mobile-more-menu">
            {tabs
              .filter((tab) => tab.id === "settings" || tab.id === "audit")
              .map((tab) => {
                const Icon = tab.icon;
                return (
                  <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => { setActiveTab(tab.id); setMoreOpen(false); }}>
                    <Icon size={18} />
                    {tab.label}
                  </button>
                );
              })}
          </div>
        )}
      </nav>
    </div>
  );
}
