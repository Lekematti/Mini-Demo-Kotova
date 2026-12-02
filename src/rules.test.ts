import { describe, expect, it } from "vitest";
import { canAssign, suggestReplacements } from "./rules";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import type { Shift, Site, Worker } from "./types";

const t = (day: number, hour: number, min = 0) =>
  day * 24 * 60 + hour * 60 + min;

const worker = (id: string) => demoWorkers.find((w) => w.id === id)!;
const shift = (id: string) => demoShifts.find((s) => s.id === id)!;
const site = (id: string) => demoSites.find((s) => s.id === id)!;
const codes = (issues: { code: string }[]) => issues.map((i) => i.code);

// Pienet omat fixturet yksittäisiin sääntötapauksiin
const siteA1: Site = {
  id: "a1",
  name: "Koti A1",
  area: "Kallio",
  required: [],
  contact: "Testi A1",
};
const siteA2: Site = {
  id: "a2",
  name: "Koti A2",
  area: "Kallio",
  required: [],
  contact: "Testi A2",
};
const siteB: Site = {
  id: "b1",
  name: "Koti B",
  area: "Töölö",
  required: [],
  contact: "Testi B",
};
const fixtureSites = [siteA1, siteA2, siteB];

const testWorker: Worker = {
  id: "wx",
  name: "Testi",
  qualifications: [],
  weeklyLimitHours: 40,
  knownSiteIds: [],
};

const mk = (
  id: string,
  siteId: string,
  workerId: string | null,
  start: number,
  end: number,
): Shift => ({
  id,
  siteId,
  workerId,
  start,
  end,
  status: workerId ? "assigned" : "uncovered",
});

/** Tarkistaa, voiko testityöntekijä ottaa candidate-käynnin, kun hänellä on jo existing-käynnit. */
const check = (
  candidate: Shift,
  existing: Shift[],
  at: Site,
  w: Worker = testWorker,
) => canAssign(w, candidate, at, [...existing, candidate], fixtureSites);

describe("canAssign: vaatimukset", () => {
  it("estää, jos kodin vaatima ominaisuus puuttuu", () => {
    const result = canAssign(
      worker("w5"),
      shift("sh7"),
      site("s4"),
      demoShifts,
      demoSites,
    );
    expect(result.ok).toBe(false);
    expect(codes(result.errors)).toEqual(["qualification"]);
  });

  it("sallii, kun vaatimus täyttyy eikä muita ongelmia ole", () => {
    const result = canAssign(
      worker("w2"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("ei vertaa käyntiä itseensä", () => {
    const result = canAssign(
      worker("w1"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    expect(result.ok).toBe(true);
  });
});

describe("canAssign: päällekkäisyys", () => {
  it("estää, jos työntekijällä on samaan aikaan toinen käynti", () => {
    const existing = mk("a", "a1", "wx", t(0, 9), t(0, 12));
    const candidate = mk("b", "b1", null, t(0, 11), t(0, 14));
    const result = check(candidate, [existing], siteB);
    expect(codes(result.errors)).toEqual(["overlap"]);
  });
});

describe("canAssign: siirtymäaika", () => {
  const existing = mk("a", "a1", "wx", t(0, 9), t(0, 12)); // Kallio

  it("estää eri kaupunginosassa, kun väli on alle 30 min", () => {
    const candidate = mk("b", "b1", null, t(0, 12, 20), t(0, 15)); // Töölö, väli 20 min
    expect(codes(check(candidate, [existing], siteB).errors)).toEqual([
      "travel",
    ]);
  });

  it("sallii eri kaupunginosassa täsmälleen 30 min välin", () => {
    const candidate = mk("b", "b1", null, t(0, 12, 30), t(0, 15));
    expect(check(candidate, [existing], siteB).ok).toBe(true);
  });

  it("estää samassa kaupunginosassa, kun väli on alle 15 min", () => {
    const candidate = mk("b", "a2", null, t(0, 12, 10), t(0, 15));
    expect(codes(check(candidate, [existing], siteA2).errors)).toEqual([
      "travel",
    ]);
  });

  it("sallii samassa kaupunginosassa täsmälleen 15 min välin", () => {
    const candidate = mk("b", "a2", null, t(0, 12, 15), t(0, 15));
    expect(check(candidate, [existing], siteA2).ok).toBe(true);
  });

  it("estää myös, kun toinen käynti on myöhemmin", () => {
    const candidate = mk("b", "b1", null, t(0, 6), t(0, 8, 50)); // väli 10 min seuraavaan
    expect(codes(check(candidate, [existing], siteB).errors)).toEqual([
      "travel",
    ]);
  });

  it("demo: Tomi ei ehdi Kalliosta Pasilaan 15 minuutissa", () => {
    const result = canAssign(
      worker("w6"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    expect(codes(result.errors)).toEqual(["travel"]);
  });

  it("demo: Petri ehtii samassa kaupunginosassa 15 minuutissa", () => {
    const result = canAssign(
      worker("w8"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});

describe("canAssign: lepoaika", () => {
  it("estää, kun edellisestä päivästä on alle 11 h", () => {
    const existing = mk("a", "a1", "wx", t(0, 14), t(0, 22));
    const candidate = mk("b", "a1", null, t(1, 6), t(1, 14)); // väli 8 h
    expect(codes(check(candidate, [existing], siteA1).errors)).toEqual([
      "rest",
    ]);
  });

  it("estää myös, kun seuraava päivä alkaa liian pian", () => {
    const existing = mk("a", "a1", "wx", t(1, 6), t(1, 14));
    const candidate = mk("b", "a1", null, t(0, 14), t(0, 22)); // väli 8 h
    expect(codes(check(candidate, [existing], siteA1).errors)).toEqual([
      "rest",
    ]);
  });

  it("sallii täsmälleen 11 h levon", () => {
    const existing = mk("a", "a1", "wx", t(0, 14), t(0, 22));
    const candidate = mk("b", "a1", null, t(1, 9), t(1, 17)); // väli 11 h
    expect(check(candidate, [existing], siteA1).ok).toBe(true);
  });

  it("ei vaadi lepoaikaa saman päivän käyntien välillä", () => {
    const existing = mk("a", "a1", "wx", t(0, 8), t(0, 12));
    const candidate = mk("b", "a1", null, t(0, 13), t(0, 16)); // väli 1 h
    expect(check(candidate, [existing], siteA1).ok).toBe(true);
  });
});

describe("canAssign: viikkotyöaika", () => {
  it("varoittaa mutta ei estä, kun raja ylittyy", () => {
    const limited: Worker = { ...testWorker, weeklyLimitHours: 10 };
    const existing = mk("a", "a1", "wx", t(0, 6), t(0, 14)); // 8 h
    const candidate = mk("b", "a1", null, t(1, 6), t(1, 10)); // +4 h = 12 h
    const result = check(candidate, [existing], siteA1, limited);
    expect(result.ok).toBe(true);
    expect(codes(result.warnings)).toEqual(["weekly-limit"]);
  });

  it("ei varoita, kun raja pysyy alle", () => {
    const existing = mk("a", "a1", "wx", t(0, 6), t(0, 14));
    const candidate = mk("b", "a1", null, t(1, 6), t(1, 10));
    expect(check(candidate, [existing], siteA1).warnings).toHaveLength(0);
  });
});

describe("canAssign: tuttu siivooja", () => {
  it("merkitsee familiar-lipun, kun työntekijä on käynyt kodissa", () => {
    const known = canAssign(
      worker("w8"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    const unknown = canAssign(
      worker("w2"),
      shift("sh1"),
      site("s1"),
      demoShifts,
      demoSites,
    );
    expect(known.familiar).toBe(true);
    expect(unknown.familiar).toBe(false);
  });
});

describe("suggestReplacements: demotapaukset", () => {
  const sh1List = () =>
    suggestReplacements(
      shift("sh1"),
      site("s1"),
      demoWorkers,
      demoShifts,
      demoSites,
      ["w1"],
    );

  it("helppo tapaus: Ainon maanantain käynnille löytyy kolme paikkaajaa", () => {
    const list = sh1List();
    const okIds = list
      .filter((c) => c.result.ok)
      .map((c) => c.worker.id)
      .sort();
    expect(okIds).toEqual(["w2", "w4", "w8"]);
    expect(list.some((c) => c.worker.id === "w1")).toBe(false);
  });

  it("järjestää kelpaavat ensin: tuttu siivooja ennen vähiten kuormitettua", () => {
    const list = sh1List();
    // Petri (w8) on käynyt kodissa vaikka hänellä on eniten tunteja, sitten Mikko (360 min), sitten Jari (420 min)
    expect(list.slice(0, 3).map((c) => c.worker.id)).toEqual([
      "w8",
      "w2",
      "w4",
    ]);
    expect(list.slice(3).every((c) => !c.result.ok)).toBe(true);
  });

  it("estetyille näkyy syy", () => {
    const list = sh1List();
    const reasons = (id: string) =>
      codes(list.find((c) => c.worker.id === id)!.result.errors);
    expect(reasons("w6")).toEqual(["travel"]);
    expect(reasons("w5")).toEqual(["qualification"]);
  });

  it("mahdoton tapaus: Jarin tiistain ikkunanpesukäynnille ei löydy paikkaajaa", () => {
    const list = suggestReplacements(
      shift("sh7"),
      site("s4"),
      demoWorkers,
      demoShifts,
      demoSites,
      ["w4"],
    );
    expect(list.filter((c) => c.result.ok)).toHaveLength(0);
    const sari = list.find((c) => c.worker.id === "w3")!;
    expect(codes(sari.result.errors)).toEqual(["travel"]);
  });
});
