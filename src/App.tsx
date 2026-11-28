import { useEffect, useState } from "react";
import "./App.css";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import type { LogEntry, Shift } from "./types";
import { WeekView } from "./components/WeekView";
import { AbsencePanel } from "./components/AbsencePanel";
import { ReplacementList } from "./components/ReplacementList";
import { LogPanel } from "./components/LogPanel";
import {
  assignWorker,
  markSick,
  moveAndAssign,
  nextUncovered,
  outsourceShift,
  type MoveOption,
} from "./workflow";
import { addLogEntry, logMessages } from "./log";
import { clearState, loadState, saveState } from "./storage";

const workerById = (id: string | undefined | null) =>
  demoWorkers.find((w) => w.id === id);

function App() {
  const [initial] = useState(
    () =>
      loadState() ?? {
        shifts: demoShifts,
        sickIds: [] as string[],
        log: [] as LogEntry[],
      },
  );
  const [shifts, setShifts] = useState<Shift[]>(initial.shifts);
  const [sickIds, setSickIds] = useState<string[]>(initial.sickIds);
  const [log, setLog] = useState<LogEntry[]>(initial.log);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => nextUncovered(initial.shifts)?.id ?? null,
  );

  useEffect(() => {
    saveState({ shifts, sickIds, log });
  }, [shifts, sickIds, log]);

  const uncoveredCount = shifts.filter((s) => s.status === "uncovered").length;
  const selectedShift =
    shifts.find((s) => s.id === selectedId && s.status === "uncovered") ?? null;
  const selectedSite = selectedShift
    ? (demoSites.find((s) => s.id === selectedShift.siteId) ?? null)
    : null;

  /** Ottaa uuden vuorolistan käyttöön, kirjaa muutoksen ja siirtyy seuraavaan kattamattomaan vuoroon. */
  const apply = (next: Shift[], message: string) => {
    setShifts(next);
    setLog((prev) => addLogEntry(prev, message));
    setSelectedId(nextUncovered(next)?.id ?? null);
  };

  const handleMarkSick = (workerId: string) => {
    const worker = workerById(workerId);
    if (!worker) return;
    const count = shifts.filter((s) => s.workerId === workerId).length;
    setSickIds((prev) => [...prev, workerId]);
    apply(markSick(shifts, workerId), logMessages.sick(worker, count));
  };

  const handleAssign = (workerId: string) => {
    const worker = workerById(workerId);
    if (!selectedShift || !selectedSite || !worker) return;
    apply(
      assignWorker(shifts, selectedShift.id, workerId),
      logMessages.assigned(
        selectedShift,
        selectedSite,
        worker,
        workerById(selectedShift.absentWorkerId),
      ),
    );
  };

  const handleMove = (option: MoveOption) => {
    if (!selectedShift || !selectedSite) return;
    apply(
      moveAndAssign(
        shifts,
        selectedShift.id,
        option.start,
        option.end,
        option.candidate.worker.id,
      ),
      logMessages.moved(
        selectedShift,
        option.start,
        option.end,
        selectedSite,
        option.candidate.worker,
      ),
    );
  };

  const handleOutsource = () => {
    if (!selectedShift || !selectedSite) return;
    apply(
      outsourceShift(shifts, selectedShift.id),
      logMessages.outsourced(selectedShift, selectedSite),
    );
  };

  const handleReset = () => {
    clearState();
    setShifts(demoShifts);
    setSickIds([]);
    setLog(addLogEntry([], logMessages.reset()));
    setSelectedId(null);
  };

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__header-row">
          <h1>Siivousvuorot</h1>
          <button type="button" className="btn" onClick={handleReset}>
            Palauta demodata
          </button>
        </div>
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
        <LogPanel log={log} />
      </main>
    </div>
  );
}

export default App;
