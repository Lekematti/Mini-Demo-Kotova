import type { Shift, Site, Worker } from "../types";
import { formatRange } from "../time";

export type MessageStatus = "queued" | "sending" | "sent" | "failed";

export const MAX_ATTEMPTS = 3;
export const MAX_MESSAGES = 100;

export interface OutboxMessage {
  id: string;
  /** Estää saman viestin lisäämisen jonoon kahdesti */
  dedupeKey: string;
  recipient: string;
  message: string;
  status: MessageStatus;
  attempts: number;
  createdAt: string;
  lastError?: string;
}

export interface MessageDraft {
  dedupeKey: string;
  recipient: string;
  message: string;
}

/** Rajapinta, jonka takana voisi olla oikea viestipalvelu. */
export interface MessageGateway {
  /** Onnistuessaan palauttaa tyhjän lupauksen, epäonnistuessaan heittää virheen. */
  send(message: OutboxMessage): Promise<void>;
}

const STATUSES = new Set<MessageStatus>([
  "queued",
  "sending",
  "sent",
  "failed",
]);

export function isOutboxMessage(value: unknown): value is OutboxMessage {
  if (typeof value !== "object" || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === "string" &&
    typeof m.dedupeKey === "string" &&
    typeof m.recipient === "string" &&
    typeof m.message === "string" &&
    typeof m.status === "string" &&
    STATUSES.has(m.status as MessageStatus) &&
    typeof m.attempts === "number" &&
    typeof m.createdAt === "string"
  );
}

const createId = (now: Date) =>
  `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;

const firstName = (fullName: string) => fullName.split(" ")[0];

/**
 * Lisää viestit jonoon. Jo jonossa oleva tai samassa erässä toistuva dedupeKey ohitetaan.
 * Palauttaa uuden jonon (uusin erä ensin) ja vasta lisätyt viestit.
 */
export function enqueueMessages(
  queue: OutboxMessage[],
  drafts: MessageDraft[],
  now: Date = new Date(),
): { queue: OutboxMessage[]; added: OutboxMessage[] } {
  const seen = new Set(queue.map((m) => m.dedupeKey));
  const added: OutboxMessage[] = [];

  for (const draft of drafts) {
    if (seen.has(draft.dedupeKey)) continue;
    seen.add(draft.dedupeKey);
    added.push({
      id: createId(now),
      ...draft,
      status: "queued",
      attempts: 0,
      createdAt: now.toISOString(),
    });
  }

  return { queue: [...added, ...queue].slice(0, MAX_MESSAGES), added };
}

export const replaceMessage = (
  queue: OutboxMessage[],
  updated: OutboxMessage,
) => queue.map((m) => (m.id === updated.id ? updated : m));

/** Kesken jääneet lähetykset (esim. sivun päivitys) palautetaan jonoon. */
export const recoverInterrupted = (queue: OutboxMessage[]): OutboxMessage[] =>
  queue.map((m) => (m.status === "sending" ? { ...m, status: "queued" } : m));

export const canRetry = (m: OutboxMessage) =>
  m.status === "failed" && m.attempts < MAX_ATTEMPTS;

/** Voidaanko viesti lähettää nyt (jonossa tai uusittavissa)? */
export const canSend = (m: OutboxMessage) =>
  m.status === "queued" || canRetry(m);

/** Yksi lähetysyritys. Ei heitä virhettä: virhe tallentuu viestiin. */
export async function attemptSend(
  message: OutboxMessage,
  gateway: MessageGateway,
): Promise<OutboxMessage> {
  const attempts = message.attempts + 1;
  try {
    await gateway.send({ ...message, attempts });
    return { ...message, attempts, status: "sent", lastError: undefined };
  } catch (error) {
    return {
      ...message,
      attempts,
      status: "failed",
      lastError: error instanceof Error ? error.message : "Tuntematon virhe",
    };
  }
}

/**
 * Viestit, kun käyntiin on asetettu paikkaaja (myös siirrettyyn käyntiin).
 * previousRange annettu = käynti on siirretty toiseen aikaan.
 * Asiakkaalle ei kerrota poissaolon syytä, vain että tekijä vaihtuu.
 */
export function draftsForAssignment(
  shift: Shift,
  site: Site,
  worker: Worker,
  absent?: Worker,
  previousRange?: string,
): MessageDraft[] {
  const range = formatRange(shift.start, shift.end);
  const key = `assigned:${shift.id}:${worker.id}:${shift.start}`;
  const customer = firstName(site.contact);
  const who = absent
    ? `${worker.name} (tavallisen siivoojanne ${absent.name} sijasta)`
    : worker.name;
  const customerMessage = previousRange
    ? `Hei ${customer}, käyntinne siirtyy: ${previousRange} → ${range}. Luoksenne tulee ${who}.`
    : `Hei ${customer}, ${range} luoksenne tulee ${who}.`;

  return [
    {
      dedupeKey: `${key}:worker`,
      recipient: worker.name,
      message: `Hei ${firstName(worker.name)}, sinulle on asetettu käynti: ${site.name}, ${range}.`,
    },
    {
      dedupeKey: `${key}:contact`,
      recipient: `${site.contact} (${site.name})`,
      message: customerMessage,
    },
  ];
}

/** Viesti asiakkaalle, kun käynnin hoitaa keikkasiivooja. */
export function draftsForOutsource(shift: Shift, site: Site): MessageDraft[] {
  const range = formatRange(shift.start, shift.end);
  return [
    {
      dedupeKey: `outsourced:${shift.id}:${shift.start}`,
      recipient: `${site.contact} (${site.name})`,
      message: `Hei ${firstName(site.contact)}, käyntinne ${range} hoitaa keikkasiivooja. Tekijän nimi ilmoitetaan erikseen.`,
    },
  ];
}
