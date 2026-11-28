import type { Qualification, Shift, Site, Worker } from "./types";
import { formatDuration, formatRange } from "./time";

export const MIN_REST_MINUTES = 11 * 60;

export const QUALIFICATION_LABELS: Record<Qualification, string> = {
  keycard: "avainkortti",
  hygiene: "hygieniapassi",
  hearing: "kuulovammaisten tilan pätevyys",
};

export type IssueCode = "overlap" | "rest" | "qualification" | "weekly-limit";

export interface Issue {
  code: IssueCode;
  message: string;
}

export interface AssignmentResult {
  /** false = valinta estetty (vähintään yksi virhe) */
  ok: boolean;
  errors: Issue[];
  warnings: Issue[];
}

export interface Candidate {
  worker: Worker;
  result: AssignmentResult;
}

const overlaps = (a: Shift, b: Shift) => a.start < b.end && b.start < a.end;

/** Väli kahden päällekkäisyydettömän vuoron välillä minuutteina */
const gapBetween = (a: Shift, b: Shift) =>
  a.end <= b.start ? b.start - a.end : a.start - b.end;

const durationOf = (s: Shift) => s.end - s.start;

const workerShifts = (worker: Worker, shifts: Shift[], excludeId?: string) =>
  shifts.filter((s) => s.workerId === worker.id && s.id !== excludeId);

/**
 * Voidaanko työntekijä asettaa vuoroon?
 * Puhdas funktio: ei muuta tilaa. Vuoron omaa nykyistä asetusta ei huomioida.
 */
export function canAssign(
  worker: Worker,
  shift: Shift,
  site: Site,
  allShifts: Shift[],
): AssignmentResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const others = workerShifts(worker, allShifts, shift.id);

  // Pätevyys
  const missing = site.required.filter(
    (q) => !worker.qualifications.includes(q),
  );
  if (missing.length > 0) {
    errors.push({
      code: "qualification",
      message: `Puuttuva pätevyys: ${missing.map((q) => QUALIFICATION_LABELS[q]).join(", ")}`,
    });
  }

  // Päällekkäisyys ja lepoaika
  for (const other of others) {
    if (overlaps(other, shift)) {
      errors.push({
        code: "overlap",
        message: `Päällekkäinen vuoro ${formatRange(other.start, other.end)}`,
      });
      continue;
    }
    const gap = gapBetween(other, shift);
    if (gap < MIN_REST_MINUTES) {
      errors.push({
        code: "rest",
        message: `Lepoaika vain ${formatDuration(gap)} (vuoro ${formatRange(other.start, other.end)}), vaaditaan ${formatDuration(MIN_REST_MINUTES)}`,
      });
    }
  }

  // Viikkotyöaika (varoitus)
  const totalMinutes =
    others.reduce((sum, s) => sum + durationOf(s), 0) + durationOf(shift);
  if (totalMinutes > worker.weeklyLimitHours * 60) {
    warnings.push({
      code: "weekly-limit",
      message: `Viikkotyöaika ${formatDuration(totalMinutes)} ylittää rajan ${worker.weeklyLimitHours} h`,
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Palauttaa kaikki työntekijät arvioituna kyseiselle vuorolle, parhaat ensin:
 * 1. kelpaa ilman varoituksia, 2. kelpaa varoituksin, 3. estetty.
 * Samalla tasolla vähiten tunteja viikossa ensin, sitten nimen mukaan.
 * excludeIds: esim. sairastunut työntekijä.
 */
export function suggestReplacements(
  shift: Shift,
  site: Site,
  workers: Worker[],
  allShifts: Shift[],
  excludeIds: string[] = [],
): Candidate[] {
  const load = (w: Worker) =>
    workerShifts(w, allShifts).reduce((sum, s) => sum + durationOf(s), 0);

  const rank = (c: Candidate) => {
    if (!c.result.ok) return 2;
    if (c.result.warnings.length > 0) return 1;
    return 0;
  };

  return workers
    .filter((w) => !excludeIds.includes(w.id))
    .map((worker) => ({
      worker,
      result: canAssign(worker, shift, site, allShifts),
    }))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        load(a.worker) - load(b.worker) ||
        a.worker.name.localeCompare(b.worker.name, "fi"),
    );
}
