import type { LogEntry, Shift, Site, Worker } from "./types";
import { formatRange } from "./time";

export const MAX_LOG_ENTRIES = 100;

export function createLogEntry(
  message: string,
  now: Date = new Date(),
): LogEntry {
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    time: now.toISOString(),
    message,
  };
}

/** Uusin ensin, rajattu MAX_LOG_ENTRIES:iin. */
export function addLogEntry(
  log: LogEntry[],
  message: string,
  now: Date = new Date(),
): LogEntry[] {
  return [createLogEntry(message, now), ...log].slice(0, MAX_LOG_ENTRIES);
}

const describe = (shift: Shift, site: Site) =>
  `${site.name} ${formatRange(shift.start, shift.end)}`;

export const logMessages = {
  sick: (worker: Worker, count: number) => {
    const visits = count === 1 ? "1 käynti" : `${count} käyntiä`;
    return `${worker.name} sairaana: ${visits} kattamatta`;
  },

  assigned: (shift: Shift, site: Site, worker: Worker, absent?: Worker) =>
    absent
      ? `${describe(shift, site)}: ${worker.name} paikkaa työntekijää ${absent.name}`
      : `${describe(shift, site)}: ${worker.name} asetettu`,

  moved: (
    shift: Shift,
    newStart: number,
    newEnd: number,
    site: Site,
    worker: Worker,
  ) =>
    `${site.name}: käynti siirretty ${formatRange(shift.start, shift.end)} → ${formatRange(newStart, newEnd)}, ${worker.name} asetettu`,

  outsourced: (shift: Shift, site: Site) =>
    `${describe(shift, site)}: merkitty keikkasiivoojalle`,

  importedAbsence: (
    worker: Worker,
    typeLabel: string,
    startDate: string,
    endDate: string,
    affected: number,
    externalId: string,
  ) =>
    `HR-tuonti ${externalId}: ${worker.name}, ${typeLabel} ${
      startDate === endDate ? startDate : [startDate, endDate].join("–")
    }, ${affected} ${affected === 1 ? "käynti" : "käyntiä"} kattamatta`,

  importSummary: (accepted: number, rejected: number, skipped: number) =>
    `HR-tuonti valmis: ${accepted} poissaoloa otettu käyttöön, ${rejected} riviä hylätty, ${skipped} jo tuotu`,

  reset: () => "Demodata palautettu",
};
