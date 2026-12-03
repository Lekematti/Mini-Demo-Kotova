import { useEffect, useState } from "react";
import "./App.css";
import {
  demoShifts,
  demoSites,
  demoWorkers,
  DEMO_WEEK_START,
} from "./data/demoData";
import type { LogEntry, Shift } from "./types";
import { WeekView } from "./components/WeekView";
import { AbsencePanel } from "./components/AbsencePanel";
import { AbsenceImport } from "./components/AbsenceImport";
import { ReplacementList } from "./components/ReplacementList";
import { OutboxPanel } from "./components/OutboxPanel";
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
import { formatRange } from "./time";
import {
  ABSENCE_TYPE_LABELS,
  applyAbsences,
  type ImportPreview,
} from "./integrations/absences";
import {
  draftsForAssignment,
  draftsForOutsource,
  type OutboxMessage,
} from "./integrations/notifications";
import { useOutbox } from "./hooks/useOutbox";

const workerById = (id: string | undefined | null) =>
  demoWorkers.find((w) => w.id === id);

function App() {
  const [initial] = useState(
    () =>
      loadState() ?? {
        shifts: demoShifts,
        sickIds: [] as string[],
        log: [] as LogEntry[],
        importedIds: [] as string[],
        outbox: [] as OutboxMessage[],
      },
  );
  const [shifts, setShifts] = useState<Shift[]>(initial.shifts);
  const [sickIds, setSickIds] = useState<string[]>(initial.sickIds);
  const [log, setLog] = useState<LogEntry[]>(initial.log);
  const [importedIds, setImportedIds] = useState<string[]>(initial.importedIds);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => nextUncovered(initial.shifts)?.id ?? null,
  );
  const outbox = useOutbox(initial.outbox);
  const outboxMessages = outbox.messages;

  useEffect(() => {
    saveState({ shifts, sickIds, log, importedIds, outbox: outboxMessages });
  }, [shifts, sickIds, log, importedIds, outboxMessages]);

  const uncoveredCount = shifts.filter((s) => s.status === "uncovered").length;
  const selectedShift =
    shifts.find((s) => s.id === selectedId && s.status === "uncovered") ?? null;
  const selectedSite = selectedShift
    ? (demoSites.find((s) => s.id === selectedShift.siteId) ?? null)
    : null;

  /** Ottaa uuden käyntilistan käyttöön, kirjaa muutoksen ja siirtyy seuraavaan kattamattomaan käyntiin. */
  const apply = (next: Shift[], messages: string | string[]) => {
    const list = Array.isArray(messages) ? messages : [messages];
    setShifts(next);
    setLog((prev) =>
      list.reduce((acc, message) => addLogEntry(acc, message), prev),
    );
    setSelectedId(nextUncovered(next)?.id ?? null);
  };

  const handleMarkSick = (workerId: string) => {
    const worker = workerById(workerId);
    if (!worker) return;
    const count = shifts.filter((s) => s.workerId === workerId).length;
    setSickIds((prev) => [...prev, workerId]);
    apply(markSick(shifts, workerId), logMessages.sick(worker, count));
  };

  const handleImport = (preview: ImportPreview) => {
    if (preview.accepted.length === 0) return;
    const { shifts: next, applied } = applyAbsences(shifts, preview.accepted);

    setSickIds((prev) =>
      Array.from(
        new Set([...prev, ...preview.accepted.map((a) => a.workerId)]),
      ),
    );
    setImportedIds((prev) => [
      ...prev,
      ...preview.accepted.map((a) => a.externalId),
    ]);

    const messages = applied.flatMap(({ absence, affectedShifts }) => {
      const worker = workerById(absence.workerId);
      return worker
        ? [
            logMessages.importedAbsence(
              worker,
              ABSENCE_TYPE_LABELS[absence.type],
              absence.startDate,
              absence.endDate,
              affectedShifts,
              absence.externalId,
            ),
          ]
        : [];
    });
    messages.push(
      logMessages.importSummary(
        preview.accepted.length,
        preview.rejected.length,
        preview.skipped.length,
      ),
    );
    apply(next, messages);
  };

  const handleAssign = (workerId: string) => {
    const worker = workerById(workerId);
    if (!selectedShift || !selectedSite || !worker) return;
    const absent = workerById(selectedShift.absentWorkerId);
    apply(
      assignWorker(shifts, selectedShift.id, workerId),
      logMessages.assigned(selectedShift, selectedSite, worker, absent),
    );
    outbox.enqueue(
      draftsForAssignment(
        { ...selectedShift, workerId, status: "assigned" },
        selectedSite,
        worker,
        absent,
      ),
    );
  };

  const handleMove = (option: MoveOption) => {
    if (!selectedShift || !selectedSite) return;
    const worker = option.candidate.worker;
    const absent = workerById(selectedShift.absentWorkerId);
    apply(
      moveAndAssign(
        shifts,
        selectedShift.id,
        option.start,
        option.end,
        worker.id,
      ),
      logMessages.moved(
        selectedShift,
        option.start,
        option.end,
        selectedSite,
        worker,
      ),
    );
    outbox.enqueue(
      draftsForAssignment(
        {
          ...selectedShift,
          start: option.start,
          end: option.end,
          workerId: worker.id,
          status: "assigned",
        },
        selectedSite,
        worker,
        absent,
        formatRange(selectedShift.start, selectedShift.end),
      ),
    );
  };

  const handleOutsource = () => {
    if (!selectedShift || !selectedSite) return;
    apply(
      outsourceShift(shifts, selectedShift.id),
      logMessages.outsourced(selectedShift, selectedSite),
    );
    outbox.enqueue(draftsForOutsource(selectedShift, selectedSite));
  };

  const handleReset = () => {
    clearState();
    setShifts(demoShifts);
    setSickIds([]);
    setImportedIds([]);
    outbox.reset();
    setLog(addLogEntry([], logMessages.reset()));
    setSelectedId(null);
  };

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__header-row">
          <h1>Kotisiivouskäynnit</h1>
          <button type="button" className="btn" onClick={handleReset}>
            Palauta demodata
          </button>
        </div>
        <p>Demo: kuvitteellinen data, ei oikeita henkilö- tai osoitetietoja.</p>
      </header>
      <main>
        <AbsencePanel
          workers={demoWorkers}
          sickIds={sickIds}
          uncoveredCount={uncoveredCount}
          onMarkSick={handleMarkSick}
        />
        <AbsenceImport
          workers={demoWorkers}
          weekStart={DEMO_WEEK_START}
          importedIds={importedIds}
          onApply={handleImport}
        />
        <WeekView
          shifts={shifts}
          sites={demoSites}
          workers={demoWorkers}
          sickIds={sickIds}
          selectedShiftId={selectedShift?.id ?? null}
          onSelectShift={setSelectedId}
        />
        {selectedShift && selectedSite ? (
          <ReplacementList
            key={selectedShift.id}
            shift={selectedShift}
            site={selectedSite}
            sites={demoSites}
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
              ? "Kaikki käynnit katettu. Merkitse siivooja sairaaksi tai tuo poissaolot kokeillaksesi työnkulkua."
              : "Valitse kattamaton käynti taulukosta."}
          </p>
        )}
        <OutboxPanel
          messages={outboxMessages}
          autoSend={outbox.autoSend}
          outage={outbox.outage}
          onAutoSendChange={outbox.setAutoSend}
          onOutageChange={outbox.setOutage}
          onSendPending={outbox.sendPending}
          onSend={outbox.sendOne}
        />
        <LogPanel log={log} />
      </main>
    </div>
  );
}

export default App;
