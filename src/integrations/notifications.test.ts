import { describe, expect, it } from "vitest";
import { demoShifts, demoSites, demoWorkers } from "../data/demoData";
import { createMockGateway } from "./gatewayMock";
import {
  attemptSend,
  canRetry,
  canSend,
  draftsForAssignment,
  draftsForOutsource,
  enqueueMessages,
  isOutboxMessage,
  MAX_ATTEMPTS,
  MAX_MESSAGES,
  recoverInterrupted,
  type MessageDraft,
  type OutboxMessage,
} from "./notifications";

const draft = (key: string): MessageDraft => ({
  dedupeKey: key,
  recipient: "Testi",
  message: `viesti ${key}`,
});

const message = (): OutboxMessage => enqueueMessages([], [draft("a")]).added[0];

const shift = demoShifts.find((s) => s.id === "sh1")!; // Kamppi ma 06-14
const site = demoSites.find((s) => s.id === "s1")!;
const worker = demoWorkers.find((w) => w.id === "w2")!; // Mikko Laine
const absent = demoWorkers.find((w) => w.id === "w1")!; // Aino Virtanen

describe("enqueueMessages", () => {
  it("lisää viestit jonoon tilassa queued", () => {
    const { queue, added } = enqueueMessages([], [draft("a"), draft("b")]);
    expect(queue).toHaveLength(2);
    expect(added.every((m) => m.status === "queued" && m.attempts === 0)).toBe(
      true,
    );
  });

  it("ohittaa jonossa jo olevan dedupeKeyn", () => {
    const once = enqueueMessages([], [draft("a")]).queue;
    const twice = enqueueMessages(once, [draft("a"), draft("b")]);
    expect(twice.added.map((m) => m.dedupeKey)).toEqual(["b"]);
    expect(twice.queue).toHaveLength(2);
  });

  it("ohittaa saman avaimen kahdesti samassa erässä", () => {
    const { added } = enqueueMessages([], [draft("a"), draft("a")]);
    expect(added).toHaveLength(1);
  });

  it("laittaa uusimman erän ensimmäiseksi", () => {
    const first = enqueueMessages([], [draft("a")]).queue;
    const second = enqueueMessages(first, [draft("b")]).queue;
    expect(second.map((m) => m.dedupeKey)).toEqual(["b", "a"]);
  });

  it("rajaa jonon pituuden", () => {
    const drafts = Array.from({ length: MAX_MESSAGES + 5 }, (_, i) =>
      draft(`k${i}`),
    );
    expect(enqueueMessages([], drafts).queue).toHaveLength(MAX_MESSAGES);
  });
});

describe("viestien sisältö", () => {
  it("paikkaus: viesti paikkaajalle ja asiakkaalle", () => {
    const drafts = draftsForAssignment(shift, site, worker, absent);
    expect(drafts).toHaveLength(2);
    expect(new Set(drafts.map((d) => d.dedupeKey)).size).toBe(2);

    expect(drafts[0].recipient).toBe("Mikko Laine");
    expect(drafts[0].message).toContain(site.name);
    expect(drafts[0].message).toContain("ma 08:00–12:00");

    expect(drafts[1].recipient).toContain(site.contact);
    expect(drafts[1].message).toContain("Mikko Laine");
    expect(drafts[1].message).toContain("Aino Virtanen");
  });

  it("asiakasviesti ei kerro poissaolon syytä", () => {
    const drafts = draftsForAssignment(shift, site, worker, absent);
    expect(drafts[1].message).not.toMatch(/sairas|loma/i);
  });

  it("paikkaus ilman poissa olevaa ei mainitse aiempaa siivoojaa", () => {
    const drafts = draftsForAssignment(shift, site, worker);
    expect(drafts[1].message).not.toContain("sijasta");
  });

  it("siirto: asiakasviesti kertoo vanhan ja uuden ajan", () => {
    const drafts = draftsForAssignment(
      shift,
      site,
      worker,
      absent,
      "ti 12:00–16:00",
    );
    expect(drafts[1].message).toContain("siirtyy");
    expect(drafts[1].message).toContain("ti 12:00–16:00");
    expect(drafts[1].message).toContain("ma 08:00–12:00");
  });

  it("keikkasiivooja: yksi viesti asiakkaalle", () => {
    const drafts = draftsForOutsource(shift, site);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].recipient).toContain(site.contact);
    expect(drafts[0].message).toContain("keikkasiivooja");
  });
});

describe("isOutboxMessage", () => {
  it("hyväksyy kelvollisen viestin ja hylkää puutteellisen", () => {
    expect(isOutboxMessage(message())).toBe(true);
    expect(isOutboxMessage({ id: "x" })).toBe(false);
    expect(isOutboxMessage({ ...message(), status: "outer-space" })).toBe(
      false,
    );
    expect(isOutboxMessage(null)).toBe(false);
  });
});

describe("attemptSend ja uudelleenyritys", () => {
  it("merkitsee onnistuneen lähetyksen", async () => {
    const gateway = createMockGateway({ failEvery: 0, delayMs: 0 });
    const result = await attemptSend(message(), gateway);
    expect(result.status).toBe("sent");
    expect(result.attempts).toBe(1);
  });

  it("merkitsee epäonnistumisen ja tallentaa virheen", async () => {
    const gateway = createMockGateway({ failEvery: 0, delayMs: 0 });
    gateway.setOutage(true);
    const result = await attemptSend(message(), gateway);
    expect(result.status).toBe("failed");
    expect(result.attempts).toBe(1);
    expect(result.lastError).toMatch(/katkos/);
  });

  it("uusinta onnistuu, kun palvelu palautuu", async () => {
    const gateway = createMockGateway({ failEvery: 0, delayMs: 0 });
    gateway.setOutage(true);
    const failed = await attemptSend(message(), gateway);
    gateway.setOutage(false);
    const retried = await attemptSend(failed, gateway);
    expect(retried.status).toBe("sent");
    expect(retried.attempts).toBe(2);
    expect(retried.lastError).toBeUndefined();
  });

  it("uusintoja on enintään MAX_ATTEMPTS", () => {
    const failed = { ...message(), status: "failed" as const };
    expect(canRetry({ ...failed, attempts: MAX_ATTEMPTS - 1 })).toBe(true);
    expect(canRetry({ ...failed, attempts: MAX_ATTEMPTS })).toBe(false);
    expect(canSend(message())).toBe(true);
    expect(canSend({ ...message(), status: "sent" })).toBe(false);
    expect(canSend({ ...message(), status: "sending" })).toBe(false);
  });
});

describe("recoverInterrupted", () => {
  it("palauttaa sending-tilaiset jonoon ja jättää muut ennalleen", () => {
    const base = message();
    const queue = [
      { ...base, id: "1", status: "sending" as const },
      { ...base, id: "2", status: "sent" as const },
      { ...base, id: "3", status: "failed" as const },
    ];
    expect(recoverInterrupted(queue).map((m) => m.status)).toEqual([
      "queued",
      "sent",
      "failed",
    ]);
  });
});

describe("createMockGateway", () => {
  it("epäonnistuu joka kolmannella yrityksellä", async () => {
    const gateway = createMockGateway({ failEvery: 3, delayMs: 0 });
    const m = message();
    await expect(gateway.send(m)).resolves.toBeUndefined();
    await expect(gateway.send(m)).resolves.toBeUndefined();
    await expect(gateway.send(m)).rejects.toThrow(/503/);
    await expect(gateway.send(m)).resolves.toBeUndefined();
  });

  it("katkoksen aikana kaikki epäonnistuvat, kunnes palvelu palautuu", async () => {
    const gateway = createMockGateway({ failEvery: 0, delayMs: 0 });
    const m = message();
    gateway.setOutage(true);
    await expect(gateway.send(m)).rejects.toThrow(/katkos/);
    gateway.setOutage(false);
    await expect(gateway.send(m)).resolves.toBeUndefined();
  });
});
