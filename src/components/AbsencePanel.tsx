import { useState } from "react";
import type { Worker } from "../types";

interface Props {
  readonly workers: Worker[];
  readonly sickIds: string[];
  readonly uncoveredCount: number;
  readonly onMarkSick: (workerId: string) => void;
}

export function AbsencePanel({
  workers,
  sickIds,
  uncoveredCount,
  onMarkSick,
}: Props) {
  const [selected, setSelected] = useState("");
  const available = workers.filter((w) => !sickIds.includes(w.id));
  const sickNames = workers
    .filter((w) => sickIds.includes(w.id))
    .map((w) => w.name);

  const submit = () => {
    if (!selected) return;
    onMarkSick(selected);
    setSelected("");
  };

  return (
    <section className="panel">
      <h2>Poissaolo</h2>
      <div className="absence__row">
        <label htmlFor="sick-select">Työntekijä</label>
        <select
          id="sick-select"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Valitse…</option>
          {available.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn--primary"
          disabled={!selected}
          onClick={submit}
        >
          Merkitse sairaaksi
        </button>
      </div>
      <p className="absence__summary">
        Sairaana: {sickNames.length > 0 ? sickNames.join(", ") : "ei kukaan"}.{" "}
        Kattamattomia käyntejä: <strong>{uncoveredCount}</strong>
      </p>
    </section>
  );
}
