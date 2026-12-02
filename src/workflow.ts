import type { Shift, Site, Worker } from "./types";
import { suggestReplacements, type Candidate } from "./rules";
import { dayOf, MINUTES_PER_DAY } from "./time";

export const WORK_DAYS = 5;

/** Sairastunut: kaikki hänen käyntinsä muuttuvat kattamattomiksi. */
export function markSick(shifts: Shift[], workerId: string): Shift[] {
  return shifts.map((s) =>
    s.workerId === workerId
      ? { ...s, workerId: null, status: "uncovered", absentWorkerId: workerId }
      : s,
  );
}

/** Poissaolo vain tietyille päiville: vain niiden päivien käynnit muuttuvat kattamattomiksi. */
export function markAbsentOnDays(
  shifts: Shift[],
  workerId: string,
  days: number[],
): Shift[] {
  return shifts.map((s) =>
    s.workerId === workerId && days.includes(dayOf(s.start))
      ? { ...s, workerId: null, status: "uncovered", absentWorkerId: workerId }
      : s,
  );
}

export function assignWorker(
  shifts: Shift[],
  shiftId: string,
  workerId: string,
): Shift[] {
  return shifts.map((s) =>
    s.id === shiftId ? { ...s, workerId, status: "assigned" } : s,
  );
}

export function outsourceShift(shifts: Shift[], shiftId: string): Shift[] {
  return shifts.map((s) =>
    s.id === shiftId ? { ...s, workerId: null, status: "outsourced" } : s,
  );
}

export function moveAndAssign(
  shifts: Shift[],
  shiftId: string,
  start: number,
  end: number,
  workerId: string,
): Shift[] {
  return shifts.map((s) =>
    s.id === shiftId ? { ...s, start, end, workerId, status: "assigned" } : s,
  );
}

/** Aikaisin alkava kattamaton käynti (käyttöliittymä siirtyy automaattisesti seuraavaan). */
export function nextUncovered(shifts: Shift[]): Shift | undefined {
  return shifts
    .filter((s) => s.status === "uncovered")
    .sort((a, b) => a.start - b.start)[0];
}

export interface MoveOption {
  day: number;
  start: number;
  end: number;
  candidate: Candidate;
}

/**
 * Jos käyntiä ei voi kattaa alkuperäisenä ajankohtana: millä muilla arkipäivillä
 * (samaan kellonaikaan) löytyy kelpaava paikkaaja? Palauttaa parhaan ehdokkaan per päivä.
 * Käytännössä siirrosta pitää sopia asiakkaan kanssa.
 */
export function suggestMoves(
  shift: Shift,
  site: Site,
  workers: Worker[],
  allShifts: Shift[],
  sites: Site[],
  excludeIds: string[] = [],
): MoveOption[] {
  const currentDay = dayOf(shift.start);
  const options: MoveOption[] = [];

  for (let day = 0; day < WORK_DAYS; day++) {
    if (day === currentDay) continue;
    const offset = (day - currentDay) * MINUTES_PER_DAY;
    const moved: Shift = {
      ...shift,
      start: shift.start + offset,
      end: shift.end + offset,
    };
    const best = suggestReplacements(
      moved,
      site,
      workers,
      allShifts,
      sites,
      excludeIds,
    ).find((c) => c.result.ok);
    if (best) {
      options.push({
        day,
        start: moved.start,
        end: moved.end,
        candidate: best,
      });
    }
  }
  return options;
}
