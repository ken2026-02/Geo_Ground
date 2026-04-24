import type { CurrentPile } from "../types/domain";

type Props = {
  piles: CurrentPile[];
  selectedPileId: string;
  onSelect: (id: string) => void;
  onUpdate: (pile: CurrentPile) => void;
  onDelete: (id: string) => void;
};

export function PileTable({ piles, selectedPileId, onSelect, onUpdate, onDelete }: Props) {
  const update = (pile: CurrentPile, field: keyof CurrentPile, value: string | boolean) => {
    const numeric = ["x", "y", "collarRL", "workingPlatformRL"].includes(field);
    onUpdate({ ...pile, [field]: typeof value === "boolean" ? value : numeric ? (value === "" ? undefined : Number(value)) : value });
  };

  return (
    <div className="table-scroll">
      <table className="engineering-table compact">
        <thead>
          <tr>
            <th>Current</th>
            <th>Pile ID</th>
            <th>X / Local X</th>
            <th>Y / Local Y</th>
            <th>Collar RL</th>
            <th>Fallback RL</th>
            <th>Use local X/Y</th>
            <th>Notes</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {piles.map((pile) => (
            <tr key={pile.id}>
              <td>
                <input type="radio" checked={selectedPileId === pile.id} onChange={() => onSelect(pile.id)} />
              </td>
              <td><input value={pile.id} onChange={(event) => update(pile, "id", event.target.value)} /></td>
              <td><input type="number" value={pile.x ?? ""} onChange={(event) => update(pile, "x", event.target.value)} /></td>
              <td><input type="number" value={pile.y ?? ""} onChange={(event) => update(pile, "y", event.target.value)} /></td>
              <td><input type="number" value={pile.collarRL ?? ""} onChange={(event) => update(pile, "collarRL", event.target.value)} /></td>
              <td><input type="number" value={pile.workingPlatformRL ?? ""} onChange={(event) => update(pile, "workingPlatformRL", event.target.value)} /></td>
              <td><input type="checkbox" checked={Boolean(pile.localMode)} onChange={(event) => update(pile, "localMode", event.target.checked)} /></td>
              <td><input value={pile.notes ?? ""} onChange={(event) => update(pile, "notes", event.target.value)} /></td>
              <td><button className="icon-button danger" title="Delete pile" onClick={() => onDelete(pile.id)}>x</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
