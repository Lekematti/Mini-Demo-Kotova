import type { Qualification, Shift, Site, Worker } from "./types";
import { dayOf, formatDuration, formatRange } from "./time";

/** Vuorokausilepo: vaaditaan eri päivien käyntien välillä. */
export const MIN_REST_MINUTES = 11 * 60;
export const TRAVEL_SAME_AREA_MINUTES = 15;
export const TRAVEL_OTHER_AREA_MINUTES = 30;

export const QUALIFICATION_LABELS: Record<Qualification, string> = {
  key: "avainluotettu",
  pets: "lemmikkikotikelpoinen",
  windows: "ikkunanpesu",
};

export type IssueCode =
  | "overlap"
  | "travel"
  | "rest"
  | "qualification"
  | "weekly-limit";

export interface Issue {
  code: IssueCode;
  message: string;
}

export interface AssignmentResult {
  /** false = valinta estetty (vähintään yksi virhe) */
  ok: boolean;
  errors: Issue[];
  warnings: Issue[];
  /** Työntekijä on käynyt tässä kodissa aiemmin */
  familiar: boolean;
}

export interface Candidate {
  worker: Worker;
  result: AssignmentResult;
}

const overlaps = (a: Shift, b: Shift) => a.start < b.end && b.start < a.end;

/** Väli kahden päällekkäisyydettömän käynnin välillä minuutteina */
const gapBetween = (a: Shift, b: Shift) =>
  a.end <= b.start ? b.start - a.end : a.start - b.end;

const durationOf = (s: Shift) => s.end - s.start;

const workerShifts = (worker: Worker, shifts: Shift[], excludeId?: string) =>
  shifts.filter((s) => s.workerId === worker.id && s.id !== excludeId);

/** Siirtymäaika kodista toiseen. Tuntematon koti lasketaan pidemmäksi siirtymäksi. */
export function travelMinutes(from: Site | undefined, to: Site): number {
  return from?.area === to.area
    ? TRAVEL_SAME_AREA_MINUTES
    : TRAVEL_OTHER_AREA_MINUTES;
}

const minutesLabel = (m: number) => (m < 60 ? `${m} min` : formatDuration(m));

/**
 * Voidaanko työntekijä asettaa käyntiin?
 * Puhdas funktio: ei muuta tilaa. Käynnin omaa nykyistä asetusta ei huomioida.
 *
 * - Samalla päivällä: päällekkäisyys ja siirtymäaika estävät.
 * - Eri päivinä: vuorokausilepo (11 h) estää.
 */
export function canAssign(
  worker: Worker,
  shift: Shift,
  site: Site,
  allShifts: Shift[],
  sites: Site[],
): AssignmentResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const others = workerShifts(worker, allShifts, shift.id);

  // Vaatimukset
  const missing = site.required.filter(
    (q) => !worker.qualifications.includes(q),
  );
  if (missing.length > 0) {
    errors.push({
      code: "qualification",
      message: `Puuttuva vaatimus: ${missing.map((q) => QUALIFICATION_LABELS[q]).join(", ")}`,
    });
  }

  // Päällekkäisyys, siirtymäaika ja lepoaika
  for (const other of others) {
    if (overlaps(other, shift)) {
      errors.push({
        code: "overlap",
        message: `Päällekkäinen käynti ${formatRange(other.start, other.end)}`,
      });
      continue;
    }

    const gap = gapBetween(other, shift);

    if (dayOf(other.start) === dayOf(shift.start)) {
      const otherSite = sites.find((s) => s.id === other.siteId);
      const needed = travelMinutes(otherSite, site);
      if (gap < needed) {
        errors.push({
          code: "travel",
          message: `Siirtymäaikaa vain ${minutesLabel(gap)} (käynti ${formatRange(other.start, other.end)}, ${otherSite?.name ?? "toinen koti"}), vaaditaan ${minutesLabel(needed)}`,
        });
      }
    } else if (gap < MIN_REST_MINUTES) {
      errors.push({
        code: "rest",
        message: `Lepoaika vain ${formatDuration(gap)} (käynti ${formatRange(other.start, other.end)}), vaaditaan ${formatDuration(MIN_REST_MINUTES)}`,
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

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    familiar: worker.knownSiteIds.includes(site.id),
  };
}

/**
 * Palauttaa kaikki työntekijät arvioituna kyseiselle käynnille, parhaat ensin:
 * 1. kelpaa ilman varoituksia, 2. kelpaa varoituksin, 3. estetty.
 * Samalla tasolla ensin ne, jotka ovat käyneet kodissa aiemmin (asiakas luottaa
 * tuttuun siivoojaan), sitten vähiten tunteja viikossa, sitten nimen mukaan.
 * excludeIds: esim. sairastunut työntekijä.
 */
export function suggestReplacements(
  shift: Shift,
  site: Site,
  workers: Worker[],
  allShifts: Shift[],
  sites: Site[],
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
      result: canAssign(worker, shift, site, allShifts, sites),
    }))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        Number(b.result.familiar) - Number(a.result.familiar) ||
        load(a.worker) - load(b.worker) ||
        a.worker.name.localeCompare(b.worker.name, "fi"),
    );
}
