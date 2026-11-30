import type { AbsenceSource } from "./absences";

/** Kuvitteellinen HR-järjestelmän työntekijänumerointi -> sovelluksen työntekijä-id */
export const EMPLOYEE_NUMBERS: Record<string, string> = {
  "E-1001": "w1",
  "E-1002": "w2",
  "E-1003": "w3",
  "E-1004": "w4",
  "E-1005": "w5",
  "E-1006": "w6",
  "E-1007": "w7",
  "E-1008": "w8",
};

/**
 * Kuvitteellinen syöte. Kolme kelvollista riviä ja kuusi tarkoituksella virheellistä,
 * jotta validointi ja esikatselu näkyvät demossa.
 */
export const DEMO_FEED = {
  source: "Kuvitteellinen HR-järjestelmä (demo)",
  absences: [
    // Kelvolliset
    {
      externalId: "HR-2001",
      employeeNumber: "E-1004",
      absenceType: "sick",
      startDate: "2026-12-08",
      endDate: "2026-12-08",
    }, // Jari ti: mahdoton tapaus
    {
      externalId: "HR-2002",
      employeeNumber: "E-1001",
      absenceType: "sick",
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    }, // Aino ma: helppo tapaus
    {
      externalId: "HR-2003",
      employeeNumber: "E-1006",
      absenceType: "vacation",
      startDate: "2026-12-10",
      endDate: "2026-12-11",
    }, // Tomi to-pe: vain pe-vuoro
    // Virheelliset
    {
      externalId: "HR-2004",
      employeeNumber: "E-9999",
      absenceType: "sick",
      startDate: "2026-12-09",
      endDate: "2026-12-09",
    }, // tuntematon työntekijä
    {
      externalId: "HR-2005",
      employeeNumber: "E-1002",
      absenceType: "sabbatical",
      startDate: "2026-12-09",
      endDate: "2026-12-09",
    }, // tuntematon tyyppi
    {
      externalId: "HR-2006",
      employeeNumber: "E-1003",
      absenceType: "sick",
      startDate: "2026-13-45",
      endDate: "2026-12-09",
    }, // virheellinen päivämäärä
    {
      externalId: "HR-2002",
      employeeNumber: "E-1001",
      absenceType: "sick",
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    }, // duplikaatti
    {
      externalId: "HR-2007",
      employeeNumber: "E-1005",
      absenceType: "sick",
      startDate: "2026-12-10",
      endDate: "2026-12-09",
    }, // loppu ennen alkua
    {
      externalId: "HR-2008",
      employeeNumber: "E-1007",
      absenceType: "sick",
      startDate: "2026-12-14",
      endDate: "2026-12-15",
    }, // ei osu viikolle
  ],
};

export interface MockHrOptions {
  /** Simuloi yhteysvirhettä */
  fail?: boolean;
  /** Simuloitu vasteaika (ms) */
  delayMs?: number;
}

export function createMockHrSource(options: MockHrOptions = {}): AbsenceSource {
  const { fail = false, delayMs = 700 } = options;
  return {
    async fetchFeed() {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (fail) {
        throw new Error("HR-järjestelmä ei vastaa (simuloitu yhteysvirhe).");
      }
      return JSON.stringify(DEMO_FEED, null, 2);
    },
  };
}
