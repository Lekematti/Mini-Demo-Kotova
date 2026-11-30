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
export const clock = (minutes: number): string => {
  const inDay = minutes % (24 * 60);
  return `${String(Math.floor(inDay / 60)).padStart(2, "0")}:${String(inDay % 60).padStart(2, "0")}`;
};

// Pienet omat fixturet sääntöjen yksittäisiin tapauksiin
const testSite: Site = {
  id: "sx",
  name: "Testikohde",
  required: [],
  contact: "Testi Yhteyshenkilö",
};
const testWorker: Worker = {
  id: "wx",
  name: "Testi",
  qualifications: [],
  weeklyLimitHours: 40,
};
const mk = (
  id: string,
  workerId: string | null,
  start: number,
  end: number,
): Shift => ({
  id,
  siteId: "sx",
  workerId,
  start,
  end,
  status: workerId ? "assigned" : "uncovered",
});

describe("canAssign: pätevyys", () => {
  it("estää, jos kohteen vaatima pätevyys puuttuu", () => {
    const result = canAssign(
      worker("w5"),
      shift("sh4"),
      site("s4"),
      demoShifts,
    );
    expect(result.ok).toBe(false);
    expect(codes(result.errors)).toContain("qualification");
  });

  it("sallii, kun pätevyys löytyy eikä muita ongelmia ole", () => {
    const result = canAssign(
      worker("w2"),
      shift("sh1"),
      site("s1"),
      demoShifts,
    );
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});

describe("canAssign: päällekkäisyys", () => {
  it("estää, jos työntekijällä on samaan aikaan toinen vuoro", () => {
    // Sari (w3) on ti 17-21 Itiksessä, Kuulokeskuksen vuoro on samaan aikaan
    const result = canAssign(
      worker("w3"),
      shift("sh4"),
      site("s4"),
      demoShifts,
    );
    expect(result.ok).toBe(false);
    expect(codes(result.errors)).toEqual(["overlap"]);
  });

  it("ei vertaa vuoroa itseensä", () => {
    const result = canAssign(
      worker("w1"),
      shift("sh1"),
      site("s1"),
      demoShifts,
    );
    expect(result.ok).toBe(true);
  });
});

describe("canAssign: lepoaika", () => {
  it("estää, kun edellisestä vuorosta on alle 11 h", () => {
    const existing = mk("a", "wx", t(0, 14), t(0, 22));
    const candidate = mk("b", null, t(1, 6), t(1, 14)); // väli 8 h
    const result = canAssign(testWorker, candidate, testSite, [
      existing,
      candidate,
    ]);
    expect(codes(result.errors)).toEqual(["rest"]);
  });

  it("estää myös, kun seuraava vuoro alkaa liian pian", () => {
    const existing = mk("a", "wx", t(1, 6), t(1, 14));
    const candidate = mk("b", null, t(0, 14), t(0, 22)); // väli 8 h
    const result = canAssign(testWorker, candidate, testSite, [
      existing,
      candidate,
    ]);
    expect(codes(result.errors)).toEqual(["rest"]);
  });

  it("sallii täsmälleen 11 h levon", () => {
    const existing = mk("a", "wx", t(0, 14), t(0, 22));
    const candidate = mk("b", null, t(1, 9), t(1, 17)); // väli 11 h
    const result = canAssign(testWorker, candidate, testSite, [
      existing,
      candidate,
    ]);
    expect(result.ok).toBe(true);
  });
});

describe("canAssign: viikkotyöaika", () => {
  it("varoittaa mutta ei estä, kun raja ylittyy", () => {
    const limited: Worker = { ...testWorker, weeklyLimitHours: 10 };
    const existing = mk("a", "wx", t(0, 6), t(0, 14)); // 8 h
    const candidate = mk("b", null, t(1, 6), t(1, 10)); // +4 h = 12 h
    const result = canAssign(limited, candidate, testSite, [
      existing,
      candidate,
    ]);
    expect(result.ok).toBe(true);
    expect(codes(result.warnings)).toEqual(["weekly-limit"]);
  });

  it("ei varoita, kun raja pysyy alle", () => {
    const existing = mk("a", "wx", t(0, 6), t(0, 14));
    const candidate = mk("b", null, t(1, 6), t(1, 10));
    const result = canAssign(testWorker, candidate, testSite, [
      existing,
      candidate,
    ]);
    expect(result.warnings).toHaveLength(0);
  });
});

describe("suggestReplacements: demotapaukset", () => {
  it("helppo tapaus: Ainon maanantain vuorolle löytyy neljä paikkaajaa", () => {
    const list = suggestReplacements(
      shift("sh1"),
      site("s1"),
      demoWorkers,
      demoShifts,
      ["w1"],
    );
    const okIds = list
      .filter((c) => c.result.ok)
      .map((c) => c.worker.id)
      .sort();
    expect(okIds).toEqual(["w2", "w4", "w6", "w8"]);
    expect(list.some((c) => c.worker.id === "w1")).toBe(false);
  });

  it("järjestää kelpaavat ensin, vähiten tunteja tehnyt ensin", () => {
    const list = suggestReplacements(
      shift("sh1"),
      site("s1"),
      demoWorkers,
      demoShifts,
      ["w1"],
    );
    const firstFour = list.slice(0, 4).map((c) => c.worker.id);
    expect(firstFour).toEqual(["w4", "w2", "w8", "w6"]);
    expect(list.slice(4).every((c) => !c.result.ok)).toBe(true);
  });

  it("mahdoton tapaus: Jarin tiistain Kuulokeskus-vuorolle ei löydy paikkaajaa", () => {
    const list = suggestReplacements(
      shift("sh4"),
      site("s4"),
      demoWorkers,
      demoShifts,
      ["w4"],
    );
    expect(list.filter((c) => c.result.ok)).toHaveLength(0);
    const sari = list.find((c) => c.worker.id === "w3")!;
    expect(codes(sari.result.errors)).toEqual(["overlap"]);
  });

  it("samalla viikolla Jarin torstain vuoro on kuitenkin katettavissa Sarilla", () => {
    const list = suggestReplacements(
      shift("sh10"),
      site("s4"),
      demoWorkers,
      demoShifts,
      ["w4"],
    );
    const okIds = list.filter((c) => c.result.ok).map((c) => c.worker.id);
    expect(okIds).toEqual(["w3"]);
  });
});
