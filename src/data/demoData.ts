import type { Shift, Site, Worker } from "../types";

/** Apufunktio: päivä (0 = ma) ja kellonaika -> minuuttia viikon alusta */
const t = (day: number, hour: number, min = 0) =>
  day * 24 * 60 + hour * 60 + min;

export const demoWorkers: Worker[] = [
  {
    id: "w1",
    name: "Aino Virtanen",
    qualifications: ["keycard", "hygiene"],
    weeklyLimitHours: 40,
  },
  {
    id: "w2",
    name: "Mikko Laine",
    qualifications: ["keycard"],
    weeklyLimitHours: 40,
  },
  {
    id: "w3",
    name: "Sari Koski",
    qualifications: ["hygiene", "hearing"],
    weeklyLimitHours: 30,
  },
  {
    id: "w4",
    name: "Jari Nieminen",
    qualifications: ["keycard", "hygiene", "hearing"],
    weeklyLimitHours: 40,
  },
  { id: "w5", name: "Elina Mäkelä", qualifications: [], weeklyLimitHours: 25 },
  {
    id: "w6",
    name: "Tomi Heikkinen",
    qualifications: ["keycard"],
    weeklyLimitHours: 40,
  },
  {
    id: "w7",
    name: "Laura Salo",
    qualifications: ["hygiene"],
    weeklyLimitHours: 20,
  },
  {
    id: "w8",
    name: "Petri Lehto",
    qualifications: ["keycard", "hygiene"],
    weeklyLimitHours: 40,
  },
];

export const demoSites: Site[] = [
  {
    id: "s1",
    name: "Toimisto Kamppi",
    required: ["keycard"],
    contact: "Heikki Rantanen",
  },
  {
    id: "s2",
    name: "Päiväkoti Pihlaja",
    required: ["hygiene"],
    contact: "Outi Karjalainen",
  },
  {
    id: "s3",
    name: "Kauppakeskus Itis",
    required: [],
    contact: "Ville Aaltonen",
  },
  {
    id: "s4",
    name: "Kuulokeskus",
    required: ["hearing"],
    contact: "Mari Hakala",
  },
];

/**
 * Sairastapaukset joita data on suunniteltu tuottamaan:
 * - Aino (w1) sairaana ma: Toimisto Kamppi ma 06-14 -> helppo paikkaus (esim. Mikko)
 * - Jari (w4) sairaana ti: Kuulokeskus ti 17-21 -> vain Sari (w3) ja Jari ovat
 *   päteviä; Sarilla on päällekkäinen vuoro -> kattamatta
 */
export const demoShifts: Shift[] = [
  // Maanantai
  {
    id: "sh1",
    siteId: "s1",
    workerId: "w1",
    start: t(0, 6),
    end: t(0, 14),
    status: "assigned",
  },
  {
    id: "sh2",
    siteId: "s2",
    workerId: "w3",
    start: t(0, 14),
    end: t(0, 20),
    status: "assigned",
  },
  {
    id: "sh3",
    siteId: "s3",
    workerId: "w5",
    start: t(0, 17),
    end: t(0, 23),
    status: "assigned",
  },

  // Tiistai
  {
    id: "sh4",
    siteId: "s4",
    workerId: "w4",
    start: t(1, 17),
    end: t(1, 21),
    status: "assigned",
  },
  {
    id: "sh5",
    siteId: "s3",
    workerId: "w3",
    start: t(1, 17),
    end: t(1, 21),
    status: "assigned",
  },
  {
    id: "sh6",
    siteId: "s1",
    workerId: "w2",
    start: t(1, 6),
    end: t(1, 14),
    status: "assigned",
  },

  // Keskiviikko
  {
    id: "sh7",
    siteId: "s2",
    workerId: "w8",
    start: t(2, 6),
    end: t(2, 14),
    status: "assigned",
  },
  {
    id: "sh8",
    siteId: "s3",
    workerId: "w6",
    start: t(2, 14),
    end: t(2, 22),
    status: "assigned",
  },
  {
    id: "sh9",
    siteId: "s1",
    workerId: "w1",
    start: t(2, 6),
    end: t(2, 14),
    status: "assigned",
  },

  // Torstai
  {
    id: "sh10",
    siteId: "s4",
    workerId: "w4",
    start: t(3, 8),
    end: t(3, 12),
    status: "assigned",
  },
  {
    id: "sh11",
    siteId: "s2",
    workerId: "w7",
    start: t(3, 14),
    end: t(3, 18),
    status: "assigned",
  },
  {
    id: "sh12",
    siteId: "s3",
    workerId: "w5",
    start: t(3, 6),
    end: t(3, 12),
    status: "assigned",
  },

  // Perjantai
  {
    id: "sh13",
    siteId: "s1",
    workerId: "w2",
    start: t(4, 6),
    end: t(4, 14),
    status: "assigned",
  },
  {
    id: "sh14",
    siteId: "s2",
    workerId: "w8",
    start: t(4, 6),
    end: t(4, 14),
    status: "assigned",
  },
  {
    id: "sh15",
    siteId: "s3",
    workerId: "w6",
    start: t(4, 14),
    end: t(4, 22),
    status: "assigned",
  },
];
/** Demoviikon maanantai (ISO-päivämäärä) */
export const DEMO_WEEK_START = "2026-12-07";
