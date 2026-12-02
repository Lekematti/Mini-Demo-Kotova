import type { Shift, Site, Worker } from "../types";

/** Apufunktio: päivä (0 = ma) ja kellonaika -> minuuttia viikon alusta */
const t = (day: number, hour: number, min = 0) =>
  day * 24 * 60 + hour * 60 + min;

/** Kaikki nimet ja tiedot ovat keksittyjä. */
export const demoWorkers: Worker[] = [
  {
    id: "w1",
    name: "Aino Virtanen",
    qualifications: ["key", "pets"],
    weeklyLimitHours: 40,
    knownSiteIds: ["s1", "s2", "s8"],
  },
  {
    id: "w2",
    name: "Mikko Laine",
    qualifications: ["key"],
    weeklyLimitHours: 40,
    knownSiteIds: ["s6", "s9"],
  },
  {
    id: "w3",
    name: "Sari Koski",
    qualifications: ["pets", "windows"],
    weeklyLimitHours: 30,
    knownSiteIds: ["s3", "s4", "s7"],
  },
  {
    id: "w4",
    name: "Jari Nieminen",
    qualifications: ["key", "pets", "windows"],
    weeklyLimitHours: 40,
    knownSiteIds: ["s4", "s6"],
  },
  {
    id: "w5",
    name: "Elina Mäkelä",
    qualifications: [],
    weeklyLimitHours: 25,
    knownSiteIds: ["s5", "s8"],
  },
  {
    id: "w6",
    name: "Tomi Heikkinen",
    qualifications: ["key"],
    weeklyLimitHours: 40,
    knownSiteIds: ["s6", "s10"],
  },
  {
    id: "w7",
    name: "Laura Salo",
    qualifications: ["pets"],
    weeklyLimitHours: 20,
    knownSiteIds: ["s7", "s8"],
  },
  {
    id: "w8",
    name: "Petri Lehto",
    qualifications: ["key", "pets"],
    weeklyLimitHours: 40,
    knownSiteIds: ["s1", "s2", "s5", "s10"],
  },
];

export const demoSites: Site[] = [
  {
    id: "s1",
    name: "Lehtisen koti, Kallio",
    area: "Kallio",
    required: ["key"],
    contact: "Anneli Lehtinen",
  },
  {
    id: "s2",
    name: "Rantasen perhe, Töölö",
    area: "Töölö",
    required: ["key", "pets"],
    contact: "Heikki Rantanen",
  },
  {
    id: "s3",
    name: "Hakalan koti, Tapiola",
    area: "Tapiola",
    required: ["pets"],
    contact: "Mari Hakala",
  },
  {
    id: "s4",
    name: "Salmisen omakotitalo, Tikkurila",
    area: "Tikkurila",
    required: ["windows"],
    contact: "Ville Salminen",
  },
  {
    id: "s5",
    name: "Karjalaisen yksiö, Kallio",
    area: "Kallio",
    required: [],
    contact: "Outi Karjalainen",
  },
  {
    id: "s6",
    name: "Laaksosen perhe, Pasila",
    area: "Pasila",
    required: ["key"],
    contact: "Pekka Laaksonen",
  },
  {
    id: "s7",
    name: "Nurmisen koti, Tapiola",
    area: "Tapiola",
    required: ["pets"],
    contact: "Sanna Nurminen",
  },
  {
    id: "s8",
    name: "Väisäsen koti, Pasila",
    area: "Pasila",
    required: [],
    contact: "Timo Väisänen",
  },
  {
    id: "s9",
    name: "Koskelan koti, Töölö",
    area: "Töölö",
    required: ["key"],
    contact: "Leena Koskela",
  },
  {
    id: "s10",
    name: "Ojalan koti, Kallio",
    area: "Kallio",
    required: [],
    contact: "Jukka Ojala",
  },
];

/**
 * Kokeilutapaukset:
 * - Aino (w1) sairaana: ma sh1 (Kallio, avain) -> kolme sopivaa paikkaajaa.
 *   Petri on käynyt kodissa ja nousee ensimmäiseksi. Tomi (sh4 Pasilassa
 *   12:15) estyy siirtymäajasta, ja Petrin sh5 (Kallio 12:15) sallitaan, koska
 *   samassa kaupunginosassa riittää 15 min.
 * - Jari (w4) sairaana: ti sh7 (Tikkurila, ikkunanpesu) -> ainoa muu pätevä
 *   Sari on lopettanut Tapiolassa 11:45, joten siirtymäaika (15 min < 30 min)
 *   estää. Käynnin voi siirtää ke tai pe (to ei käy, Sarilla on silloin sh13).
 */
export const demoShifts: Shift[] = [
  // Maanantai
  {
    id: "sh1",
    siteId: "s1",
    workerId: "w1",
    start: t(0, 8),
    end: t(0, 12),
    status: "assigned",
  },
  {
    id: "sh2",
    siteId: "s2",
    workerId: "w1",
    start: t(0, 13),
    end: t(0, 16),
    status: "assigned",
  },
  {
    id: "sh3",
    siteId: "s3",
    workerId: "w3",
    start: t(0, 9),
    end: t(0, 12),
    status: "assigned",
  },
  {
    id: "sh4",
    siteId: "s6",
    workerId: "w6",
    start: t(0, 12, 15),
    end: t(0, 15, 15),
    status: "assigned",
  },
  {
    id: "sh5",
    siteId: "s5",
    workerId: "w8",
    start: t(0, 12, 15),
    end: t(0, 15, 15),
    status: "assigned",
  },

  // Tiistai
  {
    id: "sh6",
    siteId: "s7",
    workerId: "w3",
    start: t(1, 8, 30),
    end: t(1, 11, 45),
    status: "assigned",
  },
  {
    id: "sh7",
    siteId: "s4",
    workerId: "w4",
    start: t(1, 12),
    end: t(1, 16),
    status: "assigned",
  },
  {
    id: "sh8",
    siteId: "s9",
    workerId: "w2",
    start: t(1, 9),
    end: t(1, 12),
    status: "assigned",
  },
  {
    id: "sh9",
    siteId: "s10",
    workerId: "w8",
    start: t(1, 10),
    end: t(1, 13),
    status: "assigned",
  },

  // Keskiviikko
  {
    id: "sh10",
    siteId: "s8",
    workerId: "w5",
    start: t(2, 10),
    end: t(2, 13),
    status: "assigned",
  },
  {
    id: "sh11",
    siteId: "s7",
    workerId: "w7",
    start: t(2, 13),
    end: t(2, 16),
    status: "assigned",
  },
  {
    id: "sh12",
    siteId: "s1",
    workerId: "w1",
    start: t(2, 9),
    end: t(2, 12),
    status: "assigned",
  },

  // Torstai
  {
    id: "sh13",
    siteId: "s3",
    workerId: "w3",
    start: t(3, 10),
    end: t(3, 13),
    status: "assigned",
  },
  {
    id: "sh14",
    siteId: "s9",
    workerId: "w2",
    start: t(3, 9),
    end: t(3, 12),
    status: "assigned",
  },
  {
    id: "sh15",
    siteId: "s5",
    workerId: "w5",
    start: t(3, 9),
    end: t(3, 12),
    status: "assigned",
  },

  // Perjantai
  {
    id: "sh16",
    siteId: "s2",
    workerId: "w8",
    start: t(4, 9),
    end: t(4, 12),
    status: "assigned",
  },
  {
    id: "sh17",
    siteId: "s6",
    workerId: "w4",
    start: t(4, 9),
    end: t(4, 12),
    status: "assigned",
  },
  {
    id: "sh18",
    siteId: "s10",
    workerId: "w6",
    start: t(4, 13),
    end: t(4, 16),
    status: "assigned",
  },
  {
    id: "sh19",
    siteId: "s8",
    workerId: "w7",
    start: t(4, 9),
    end: t(4, 12),
    status: "assigned",
  },
];

/** Demoviikon maanantai (ISO-päivämäärä) */
export const DEMO_WEEK_START = "2026-12-07";
