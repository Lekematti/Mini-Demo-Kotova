import { describe, expect, it } from "vitest";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import {
  assignWorker,
  markSick,
  moveAndAssign,
  nextUncovered,
  outsourceShift,
  suggestMoves,
} from "./workflow";

const byId = (shifts: typeof demoShifts, id: string) =>
  shifts.find((s) => s.id === id)!;
const site = (id: string) => demoSites.find((s) => s.id === id)!;

describe("markSick", () => {
  it("muuttaa kaikki työntekijän vuorot kattamattomiksi ja muistaa sairastuneen", () => {
    const next = markSick(demoShifts, "w1");
    for (const id of ["sh1", "sh9"]) {
      const s = byId(next, id);
      expect(s.status).toBe("uncovered");
      expect(s.workerId).toBeNull();
      expect(s.absentWorkerId).toBe("w1");
    }
    expect(byId(next, "sh2").workerId).toBe("w3");
  });

  it("ei muuta alkuperäistä taulukkoa", () => {
    markSick(demoShifts, "w1");
    expect(byId(demoShifts, "sh1").workerId).toBe("w1");
  });
});

describe("vuoron käsittely", () => {
  const sick = markSick(demoShifts, "w1");

  it("assignWorker asettaa paikkaajan ja merkitsee katetuksi", () => {
    const s = byId(assignWorker(sick, "sh1", "w2"), "sh1");
    expect(s.workerId).toBe("w2");
    expect(s.status).toBe("assigned");
    expect(s.absentWorkerId).toBe("w1");
  });

  it("outsourceShift merkitsee vuoron ostopalveluksi", () => {
    const s = byId(outsourceShift(sick, "sh1"), "sh1");
    expect(s.status).toBe("outsourced");
    expect(s.workerId).toBeNull();
  });

  it("moveAndAssign siirtää vuoron ja asettaa paikkaajan", () => {
    const day = 24 * 60;
    const s = byId(
      moveAndAssign(sick, "sh1", 6 * 60 + day, 14 * 60 + day, "w2"),
      "sh1",
    );
    expect(s.start).toBe(6 * 60 + day);
    expect(s.workerId).toBe("w2");
    expect(s.status).toBe("assigned");
  });

  it("nextUncovered palauttaa aikaisimman kattamattoman vuoron", () => {
    const both = markSick(sick, "w4");
    expect(nextUncovered(both)?.id).toBe("sh1");
    expect(nextUncovered(demoShifts)).toBeUndefined();
  });
});

describe("suggestMoves: mahdoton tapaus", () => {
  it("Jarin tiistain Kuulokeskus-vuoro voidaan siirtää ke, to tai pe Sarille", () => {
    const shifts = markSick(demoShifts, "w4");
    const shift = byId(shifts, "sh4");
    const moves = suggestMoves(shift, site("s4"), demoWorkers, shifts, ["w4"]);
    expect(moves.map((m) => m.day)).toEqual([2, 3, 4]);
    expect(moves.every((m) => m.candidate.worker.id === "w3")).toBe(true);
  });

  it("palauttaa tyhjän listan, kun yksikään pätevä ei ole käytettävissä", () => {
    const shifts = markSick(markSick(demoShifts, "w4"), "w3");
    const shift = byId(shifts, "sh4");
    expect(
      suggestMoves(shift, site("s4"), demoWorkers, shifts, ["w3", "w4"]),
    ).toEqual([]);
  });
});
