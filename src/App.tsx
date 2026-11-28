import { useState } from "react";
import "./App.css";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import type { Shift } from "./types";
import { WeekView } from "./components/WeekView";
import { AbsencePanel } from "./components/AbsencePanel";
import { ReplacementList } from "./components/ReplacementList";
import {
  assignWorker,
  markSick,
  moveAndAssign,
  nextUncovered,
  outsourceShift,
  type MoveOption,
} from "./workflow";

function App() {
  const [shifts, setShifts] = useState<Shift[]>(demoShifts);
  const [sickIds, setSickIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const uncoveredCount = shifts.filter((s) => s.status === "uncovered").length;
  const selectedShift =
    shifts.find((s) => s.id === selectedId && s.status === "uncovered") ?? null;
  const selectedSite = selectedShift
    ? (demoSites.find((s) => s.id === selectedShift.siteId) ?? null)
    : null;

  /** Ottaa uuden vuorolistan käyttöön ja siirtyy seuraavaan kattamattomaan vuoroon. */
  const apply = (next: Shift[]) => {
    setShifts(next);
    setSelectedId(nextUncovered(next)?.id ?? null);
  };

  const handleMarkSick = (workerId: string) => {
    setSickIds((prev) => [...prev, workerId]);
    apply(markSick(shifts, workerId));
  };

  const handleAssign = (workerId: string) => {
    if (!selectedShift) return;
    apply(assignWorker(shifts, selectedShift.id, workerId));
  };

  const handleMove = (option: MoveOption) => {
    if (!selectedShift) return;
    apply(
      moveAndAssign(
        shifts,
        selectedShift.id,
        option.start,
        option.end,
        option.candidate.worker.id,
      ),
    );
  };

  const handleOutsource = () => {
    if (!selectedShift) return;
    apply(outsourceShift(shifts, selectedShift.id));
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Siivousvuorot</h1>
        <p>Demo: kuvitteellinen data, ei oikeita henkilötietoja.</p>
      </header>
      <main>
        <AbsencePanel
          workers={demoWorkers}
          sickIds={sickIds}
          uncoveredCount={uncoveredCount}
          onMarkSick={handleMarkSick}
        />
        <WeekView
          shifts={shifts}
          sites={demoSites}
          workers={demoWorkers}
          selectedShiftId={selectedShift?.id ?? null}
          onSelectShift={setSelectedId}
        />
        {selectedShift && selectedSite ? (
          <ReplacementList
            key={selectedShift.id}
            shift={selectedShift}
            site={selectedSite}
            workers={demoWorkers}
            shifts={shifts}
            sickIds={sickIds}
            onAssign={handleAssign}
            onMove={handleMove}
            onOutsource={handleOutsource}
          />
        ) : (
          <p className="hint">
            {uncoveredCount === 0
              ? "Kaikki vuorot katettu. Merkitse työntekijä sairaaksi kokeillaksesi työnkulkua."
              : "Valitse kattamaton vuoro taulukosta."}
          </p>
        )}
      </main>
    </div>
  );
}

export default App;
