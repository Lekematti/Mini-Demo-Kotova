import type { LogEntry, Shift } from "./types";

const KEY = "mini-demo-kotova:v1";

export interface AppState {
  shifts: Shift[];
  sickIds: string[];
  log: LogEntry[];
}

function isValid(value: unknown): value is AppState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.shifts) &&
    v.shifts.every(
      (s) => typeof s === "object" && s !== null && typeof s.id === "string",
    ) &&
    Array.isArray(v.sickIds) &&
    Array.isArray(v.log)
  );
}

/** Palauttaa null, jos tallennusta ei ole, se on rikki tai localStorage ei ole käytössä. */
export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Tallennus on lisä: sovellus toimii ilmankin (esim. yksityinen selaustila).
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ei tehdä mitään
  }
}
