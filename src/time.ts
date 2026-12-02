const DAYS = ["ma", "ti", "ke", "to", "pe", "la", "su"];

const pad = (n: number) => String(n).padStart(2, "0");

export function clock(minutes: number): string {
  const inDay = minutes % (24 * 60);
  return `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)}`;
}

/** Minuuttia viikon alusta -> "ma 06:00" */
export function formatTime(minutes: number): string {
  const day = Math.floor(minutes / (24 * 60));
  return `${DAYS[day]} ${clock(minutes)}`;
}

/** "ma 06:00–14:00" */
export function formatRange(start: number, end: number): string {
  return `${formatTime(start)}–${clock(end)}`;
}

/** 495 -> "8 h 15 min", 480 -> "8 h" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export const MINUTES_PER_DAY = 24 * 60;

/** Minuuttia viikon alusta -> päivä (0 = ma) */
export const dayOf = (minutes: number) => Math.floor(minutes / MINUTES_PER_DAY);
