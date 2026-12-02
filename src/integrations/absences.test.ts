import { describe, expect, it } from "vitest";
import { demoShifts, DEMO_WEEK_START } from "../data/demoData";
import { applyAbsences, parseFeed, type ParseContext } from "./absences";
import { createMockHrSource, DEMO_FEED, EMPLOYEE_NUMBERS } from "./hrMock";

const ctx: ParseContext = {
  weekStart: DEMO_WEEK_START,
  employeeToWorker: EMPLOYEE_NUMBERS,
  alreadyImported: [],
};

const parseDemo = (overrides: Partial<ParseContext> = {}) => {
  const result = parseFeed(JSON.stringify(DEMO_FEED), { ...ctx, ...overrides });
  if (!result.ok) throw new Error(result.error);
  return result.preview;
};

const byId = (shifts: typeof demoShifts, id: string) =>
  shifts.find((s) => s.id === id)!;

describe("parseFeed: koko syöte", () => {
  it("hylkää rikkinäisen JSONin", () => {
    const result = parseFeed("{rikki", ctx);
    expect(result.ok).toBe(false);
  });

  it("hylkää syötteen, jossa ei ole absences-taulukkoa", () => {
    expect(parseFeed('{"foo": 1}', ctx).ok).toBe(false);
    expect(parseFeed("[]", ctx).ok).toBe(false);
  });
});

describe("parseFeed: demosyöte", () => {
  it("hyväksyy kolme riviä ja hylkää kuusi omalla syyllään", () => {
    const preview = parseDemo();
    expect(preview.accepted.map((a) => a.externalId)).toEqual([
      "HR-2001",
      "HR-2002",
      "HR-2003",
    ]);
    expect(preview.rejected.map((r) => [r.row, r.externalId])).toEqual([
      [4, "HR-2004"],
      [5, "HR-2005"],
      [6, "HR-2006"],
      [7, "HR-2002"],
      [8, "HR-2007"],
      [9, "HR-2008"],
    ]);
    expect(preview.skipped).toHaveLength(0);
  });

  it("muuntaa päivämäärät demoviikon päiviksi", () => {
    const preview = parseDemo();
    const byExternal = Object.fromEntries(
      preview.accepted.map((a) => [a.externalId, a]),
    );
    expect(byExternal["HR-2001"].days).toEqual([1]); // ti
    expect(byExternal["HR-2002"].days).toEqual([0]); // ma
    expect(byExternal["HR-2003"].days).toEqual([3, 4]); // to-pe
    expect(byExternal["HR-2001"].workerId).toBe("w4");
  });

  it("ohittaa jo tuodut rivit (idempotenssi)", () => {
    const preview = parseDemo({ alreadyImported: ["HR-2001"] });
    expect(preview.skipped.map((s) => s.externalId)).toEqual(["HR-2001"]);
    expect(preview.accepted.map((a) => a.externalId)).toEqual([
      "HR-2002",
      "HR-2003",
    ]);
  });

  it("kun kaikki on tuotu, mikään ei enää kelpaa", () => {
    const preview = parseDemo({
      alreadyImported: ["HR-2001", "HR-2002", "HR-2003"],
    });
    expect(preview.accepted).toHaveLength(0);
    expect(preview.skipped).toHaveLength(4);
    expect(preview.rejected).toHaveLength(5);
  });
});

describe("parseFeed: päivävälit", () => {
  const single = (startDate: string, endDate: string) =>
    JSON.stringify({
      absences: [
        {
          externalId: "X-1",
          employeeNumber: "E-1001",
          absenceType: "sick",
          startDate,
          endDate,
        },
      ],
    });

  it("rajaa pitkän poissaolon arkipäiviin ma–pe", () => {
    const result = parseFeed(single("2026-12-05", "2026-12-20"), ctx);
    expect(result.ok && result.preview.accepted[0].days).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it("hylkää poissaolon, joka ei osu viikolle", () => {
    const result = parseFeed(single("2026-12-12", "2026-12-13"), ctx); // la-su
    expect(result.ok && result.preview.rejected).toHaveLength(1);
  });

  it("hylkää päivämäärän, jota ei ole olemassa", () => {
    const result = parseFeed(single("2026-02-30", "2026-12-09"), ctx);
    expect(result.ok && result.preview.rejected).toHaveLength(1);
  });
});

describe("applyAbsences", () => {
  const accepted = parseDemo().accepted;

  it("muuttaa kattamattomiksi vain poissaolopäivien käynnit", () => {
    const { shifts, applied } = applyAbsences(demoShifts, accepted);

    expect(byId(shifts, "sh7").status).toBe("uncovered"); // Jari ti
    expect(byId(shifts, "sh17").status).toBe("assigned"); // Jari pe säilyy
    expect(byId(shifts, "sh1").status).toBe("uncovered"); // Aino ma
    expect(byId(shifts, "sh2").status).toBe("uncovered"); // Aino ma
    expect(byId(shifts, "sh12").status).toBe("assigned"); // Aino ke säilyy
    expect(byId(shifts, "sh18").status).toBe("uncovered"); // Tomi pe
    expect(byId(shifts, "sh4").status).toBe("assigned"); // Tomi ma säilyy

    expect(applied.map((a) => a.affectedShifts)).toEqual([1, 2, 1]);
    expect(byId(shifts, "sh7").absentWorkerId).toBe("w4");
  });

  it("toinen soveltaminen ei muuta mitään", () => {
    const first = applyAbsences(demoShifts, accepted);
    const second = applyAbsences(first.shifts, accepted);
    expect(second.applied.every((a) => a.affectedShifts === 0)).toBe(true);
  });

  it("ei muuta alkuperäistä taulukkoa", () => {
    applyAbsences(demoShifts, accepted);
    expect(byId(demoShifts, "sh7").workerId).toBe("w4");
  });
});

describe("createMockHrSource", () => {
  it("palauttaa syötteen, jonka parseFeed hyväksyy", async () => {
    const text = await createMockHrSource({ delayMs: 0 }).fetchFeed();
    expect(parseFeed(text, ctx).ok).toBe(true);
  });

  it("heittää virheen simuloidussa katkoksessa", async () => {
    await expect(
      createMockHrSource({ fail: true, delayMs: 0 }).fetchFeed(),
    ).rejects.toThrow(/ei vastaa/);
  });
});
