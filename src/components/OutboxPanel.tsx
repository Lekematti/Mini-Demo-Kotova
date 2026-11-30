import {
  canSend,
  MAX_ATTEMPTS,
  type MessageStatus,
  type OutboxMessage,
} from "../integrations/notifications";

interface Props {
  readonly messages: OutboxMessage[];
  readonly autoSend: boolean;
  readonly outage: boolean;
  readonly onAutoSendChange: (value: boolean) => void;
  readonly onOutageChange: (value: boolean) => void;
  readonly onSendPending: () => void;
  readonly onSend: (message: OutboxMessage) => void;
}

const BADGE_CLASS: Record<MessageStatus, string> = {
  queued: "badge badge--neutral",
  sending: "badge badge--neutral",
  sent: "badge badge--ok",
  failed: "badge badge--blocked",
};

function statusLabel(m: OutboxMessage): string {
  switch (m.status) {
    case "queued":
      return "Jonossa";
    case "sending":
      return "Lähetetään…";
    case "sent":
      return "Lähetetty";
    case "failed":
      return m.attempts >= MAX_ATTEMPTS
        ? "Epäonnistui lopullisesti"
        : "Epäonnistui";
  }
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("fi-FI", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export function OutboxPanel({
  messages,
  autoSend,
  outage,
  onAutoSendChange,
  onOutageChange,
  onSendPending,
  onSend,
}: Props) {
  const sendableCount = messages.filter(canSend).length;

  return (
    <section className="panel">
      <h2>Ilmoitusjono (mock)</h2>
      <p className="import__intro">
        Simuloidut tekstiviestit paikkaajille ja kohteiden yhteyshenkilöille.
        Mitään ei lähetetä oikeasti.
      </p>

      <div className="import__row">
        <label className="import__check">
          <input
            type="checkbox"
            checked={autoSend}
            onChange={(e) => onAutoSendChange(e.target.checked)}
          />
          {" "}Lähetä automaattisesti
        </label>
        <label className="import__check">
          <input
            type="checkbox"
            checked={outage}
            onChange={(e) => onOutageChange(e.target.checked)}
          />
          {" "}Simuloi viestipalvelun katkos
        </label>
        <button
          type="button"
          className="btn"
          disabled={sendableCount === 0}
          onClick={onSendPending}
        >
          Lähetä jono / yritä uudelleen ({sendableCount})
        </button>
      </div>

      {messages.length === 0 ? (
        <p className="hint">
          Ei ilmoituksia vielä. Ne syntyvät, kun vuoroon asetetaan paikkaaja.
        </p>
      ) : (
        <ul className="outbox">
          {messages.map((m) => (
            <li key={m.id} className="outbox__item">
              <div className="outbox__head">
                <span className="outbox__recipient">{m.recipient}</span>
                <span className={BADGE_CLASS[m.status]}>{statusLabel(m)}</span>
                <time className="log__time" dateTime={m.createdAt}>
                  {formatTime(m.createdAt)}
                </time>
              </div>
              <div className="outbox__message">{m.message}</div>
              <div className="outbox__meta">
                Yritykset {m.attempts}/{MAX_ATTEMPTS}
                {m.status === "failed" && m.lastError
                  ? ` · ${m.lastError}`
                  : ""}
              </div>
              {canSend(m) && (
                <button type="button" className="btn" onClick={() => onSend(m)}>
                  {m.status === "queued" ? "Lähetä" : "Yritä uudelleen"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
