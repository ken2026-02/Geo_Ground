import type { CurrentPile } from "../types/domain";

type Props = {
  piles: CurrentPile[];
  selectedPileId: string;
  onSelect: (id: string) => void;
  onUpdate: (pile: CurrentPile) => void;
  onDelete: (id: string) => void;
};

export function MobilePileCards({ piles, selectedPileId, onSelect, onUpdate, onDelete }: Props) {
  const update = (pile: CurrentPile, field: keyof CurrentPile, value: string | boolean) => {
    const numeric = ["x", "y", "collarRL", "workingPlatformRL"].includes(field);
    onUpdate({ ...pile, [field]: typeof value === "boolean" ? value : numeric ? (value === "" ? undefined : Number(value)) : value });
  };

  return (
    <div className="mobile-pile-list">
      {piles.map((pile) => (
        <article key={pile.id} className={`mobile-pile-card ${selectedPileId === pile.id ? "selected" : ""}`}>
          <header>
            <label><input type="radio" checked={selectedPileId === pile.id} onChange={() => onSelect(pile.id)} /> Current pile</label>
            <button className="icon-button danger" onClick={() => onDelete(pile.id)}>x</button>
          </header>
          <label><span>Pile ID</span><input value={pile.id} onChange={(event) => update(pile, "id", event.target.value)} /></label>
          <div className="compact-row">
            <label><span>X</span><input type="number" value={pile.x ?? ""} onChange={(event) => update(pile, "x", event.target.value)} /></label>
            <label><span>Y</span><input type="number" value={pile.y ?? ""} onChange={(event) => update(pile, "y", event.target.value)} /></label>
          </div>
          <div className="compact-row">
            <label><span>Collar RL</span><input type="number" value={pile.collarRL ?? ""} onChange={(event) => update(pile, "collarRL", event.target.value)} /></label>
            <label><span>WP RL</span><input type="number" value={pile.workingPlatformRL ?? ""} onChange={(event) => update(pile, "workingPlatformRL", event.target.value)} /></label>
          </div>
          <label className="toggle-row"><span>Use local X/Y</span><input type="checkbox" checked={Boolean(pile.localMode)} onChange={(event) => update(pile, "localMode", event.target.checked)} /></label>
          <label><span>Notes</span><input value={pile.notes ?? ""} onChange={(event) => update(pile, "notes", event.target.value)} /></label>
        </article>
      ))}
    </div>
  );
}
