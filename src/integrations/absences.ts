import type { Shift } from "../types";
import { markAbsentOnDays, WORK_DAYS } from "../workflow";

export const ABSENCE_TYPES = ["sick", "vacation"] as const;
export type AbsenceType = (typeof ABSENCE_TYPES)[number];

export const ABSENCE_TYPE_LABELS: Record<AbsenceType, string> = {
  sick: "sairaus",
  vacation: "loma",
};

/** Rajapinta, jonka takana voisi olla oikea HR-järjestelmä. */
export interface AbsenceSource {
  /** Palauttaa syötteen JSON-tekstinä. Heittää virheen, jos yhteys epäonnistuu. */
  fetchFeed(): Promise<string>;
}

export interface ParseContext {
  /** Demoviikon maanantai, ISO-muodossa (YYYY-MM-DD) */
  weekStart: string;
  /** HR:n työntekijänumero -> sovelluksen työntekijän id */
  employeeToWorker: Record<string, string>;
  /** Jo aiemmin tuodut externalId:t (idempotenssi) */
  alreadyImported: string[];
}

export interface AcceptedAbsence {
  externalId: string;
  workerId: string;
  type: AbsenceType;
  startDate: string;
  endDate: string;
  /** Demoviikon päivät (0 = ma), joille poissaolo osuu */
  days: number[];
}

export interface RowIssue {
  /** Rivin numero syötteessä (1 alkaen) */
  row: number;
  externalId: string | null;
  reason: string;
}

export interface ImportPreview {
  accepted: AcceptedAbsence[];
  rejected: RowIssue[];
  skipped: RowIssue[];
}

export type ParseResult =
  | { ok: true; preview: ImportPreview }
  | { ok: false; error: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

type RowOutcome =
  | { kind: "accepted"; value: AcceptedAbsence }
  | { kind: "rejected" | "skipped"; value: RowIssue };

function rejectedRow(
  row: number,
  externalId: string | null,
  reason: string,
): RowOutcome {
  return { kind: "rejected", value: { row, externalId, reason } };
}

function parseAbsenceDates(
  raw: Record<string, unknown>,
  row: number,
  externalId: string,
  workerId: string,
  type: AbsenceType,
  weekStartDay: number,
): RowOutcome {
  const start = parseDate(raw.startDate);
  if (start === null) {
    return rejectedRow(row, externalId, "Virheellinen alkupäivä");
  }
  const end = parseDate(raw.endDate);
  if (end === null) {
    return rejectedRow(
      row,
      externalId,
      `Virheellinen loppupäivä: ${JSON.stringify(raw.endDate)}`,
    );
  }
  if (end < start) {
    return rejectedRow(row, externalId, "Loppupäivä on ennen alkupäivää");
  }

  const days: number[] = [];
  for (
    let d = Math.max(start - weekStartDay, 0);
    d <= Math.min(end - weekStartDay, WORK_DAYS - 1);
    d++
  ) {
    days.push(d);
  }
  if (days.length === 0) {
    return rejectedRow(
      row,
      externalId,
      "Poissaolo ei osu demoviikolle (ma–pe)",
    );
  }

  return {
    kind: "accepted",
    value: {
      externalId,
      workerId,
      type,
      startDate: raw.startDate as string,
      endDate: raw.endDate as string,
      days,
    },
  };
}

function parseAbsenceRow(
  raw: unknown,
  row: number,
  ctx: ParseContext,
  weekStartDay: number,
  seen: Set<string>,
): RowOutcome {
  if (!isRecord(raw)) return rejectedRow(row, null, "Rivi ei ole objekti");

  if (typeof raw.externalId !== "string" || raw.externalId.trim() === "") {
    return rejectedRow(row, null, "Puuttuva tai tyhjä externalId");
  }
  const externalId = raw.externalId.trim();

  if (ctx.alreadyImported.includes(externalId)) {
    return {
      kind: "skipped",
      value: { row, externalId, reason: "Jo tuotu aiemmin" },
    };
  }
  if (seen.has(externalId)) {
    return rejectedRow(row, externalId, "Duplikaatti samassa syötteessä");
  }
  seen.add(externalId);

  const employeeNumber = raw.employeeNumber;
  if (
    typeof employeeNumber !== "string" ||
    !Object.hasOwn(ctx.employeeToWorker, employeeNumber)
  ) {
    return rejectedRow(
      row,
      externalId,
      "Tuntematon työntekijänumero",
    );
  }
  const workerId = ctx.employeeToWorker[employeeNumber];

  if (!ABSENCE_TYPES.includes(raw.absenceType as AbsenceType)) {
    return rejectedRow(
      row,
      externalId,
      `Tuntematon poissaolon tyyppi: ${JSON.stringify(raw.absenceType) ?? "undefined"}`,
    );
  }

  return parseAbsenceDates(
    raw,
    row,
    externalId,
    workerId,
    raw.absenceType as AbsenceType,
    weekStartDay,
  );
}

/** ISO-päivämäärä -> päiviä epookista, tai null jos päivämäärä ei ole todellinen. */
function parseDate(value: unknown): number | null {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return Math.round(ms / 86_400_000);
}

/**
 * Validoi HR-syötteen. Koko syötteen virheet (rikkinäinen JSON, puuttuva taulukko)
 * palautetaan virheenä, rivikohtaiset ongelmat esikatselun rejected-listaan.
 */
export function parseFeed(text: string, ctx: ParseContext): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "Syöte ei ole kelvollista JSONia." };
  }
  if (!isRecord(data) || !Array.isArray(data.absences)) {
    return { ok: false, error: 'Syötteestä puuttuu "absences"-taulukko.' };
  }

  const weekStartDay = parseDate(ctx.weekStart);
  if (weekStartDay === null) {
    return { ok: false, error: "Demoviikon alkupäivä on virheellinen." };
  }

  const accepted: AcceptedAbsence[] = [];
  const rejected: RowIssue[] = [];
  const skipped: RowIssue[] = [];
  const seen = new Set<string>();

  for (const [index, raw] of data.absences.entries()) {
    const outcome = parseAbsenceRow(raw, index + 1, ctx, weekStartDay, seen);
    if (outcome.kind === "accepted") accepted.push(outcome.value);
    else if (outcome.kind === "rejected") rejected.push(outcome.value);
    else skipped.push(outcome.value);
  }

  return { ok: true, preview: { accepted, rejected, skipped } };
}

export interface AppliedAbsence {
  absence: AcceptedAbsence;
  affectedShifts: number;
}

/** Soveltaa hyväksytyt poissaolot vuoroihin. Puhdas funktio. */
export function applyAbsences(
  shifts: Shift[],
  accepted: AcceptedAbsence[],
): { shifts: Shift[]; applied: AppliedAbsence[] } {
  let current = shifts;
  const applied: AppliedAbsence[] = [];

  for (const absence of accepted) {
    const next = markAbsentOnDays(current, absence.workerId, absence.days);
    const affectedShifts = next.filter((s, i) => s !== current[i]).length;
    applied.push({ absence, affectedShifts });
    current = next;
  }

  return { shifts: current, applied };
}
