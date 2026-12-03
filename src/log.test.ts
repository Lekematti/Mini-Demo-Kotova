import { describe, expect, it } from "vitest";
import { demoShifts, demoSites, demoWorkers } from "./data/demoData";
import { addLogEntry, logMessages, MAX_LOG_ENTRIES } from "./log";

const worker = (id: string) => demoWorkers.find((w) => w.id === id)!;
const shift = (id: string) => demoShifts.find((s) => s.id === id)!;
const site = (id: string) => demoSites.find((s) => s.id === id)!;

describe("logMessages", () => {
  it("sick: yksikkö ja monikko", () => {
    expect(logMessages.sick(worker("w1"), 1)).toBe(
      "Aino Virtanen sairaana: 1 käynti kattamatta",
    );
    expect(logMessages.sick(worker("w1"), 2)).toBe(
      "Aino Virtanen sairaana: 2 käyntiä kattamatta",
    );
  });

  it("assigned: nimeää kohteen, ajan, paikkaajan ja sairastuneen", () => {
    const msg = logMessages.assigned(
      shift("sh1"),
      site("s1"),
      worker("w2"),
      worker("w1"),
    );
    expect(msg).toContain(site("s1").name);
    expect(msg).toContain("ma 08:00");
    expect(msg).toContain("Mikko Laine");
    expect(msg).toContain("Aino Virtanen");
  });
});

describe("addLogEntry", () => {
  it("lisää uusimman ensimmäiseksi", () => {
    const first = addLogEntry(
      [],
      "ensimmäinen",
      new Date("2026-01-01T10:00:00Z"),
    );
    const second = addLogEntry(
      first,
      "toinen",
      new Date("2026-01-01T10:01:00Z"),
    );
    expect(second.map((e) => e.message)).toEqual(["toinen", "ensimmäinen"]);
  });

  it("rajaa lokin pituuden", () => {
    let log = addLogEntry([], "rivi 0");
    for (let i = 1; i < MAX_LOG_ENTRIES + 20; i++)
      log = addLogEntry(log, `rivi ${i}`);
    expect(log).toHaveLength(MAX_LOG_ENTRIES);
    expect(log[0].message).toBe(`rivi ${MAX_LOG_ENTRIES + 19}`);
  });
});
