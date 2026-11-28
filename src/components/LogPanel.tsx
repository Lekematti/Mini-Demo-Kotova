import type { LogEntry } from "../types";

interface Props {
  log: LogEntry[];
}

const formatTimestamp = (iso: string) =>
  new Date(iso).toLocaleString("fi-FI", {
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export function LogPanel({ log }: Readonly<Props>) {
  return (
    <section className="panel">
      <h2>Muutoslokki</h2>
      {log.length === 0 ? (
        <p className="hint">Ei muutoksia vielä.</p>
      ) : (
        <ul className="log">
          {log.map((entry) => (
            <li key={entry.id} className="log__entry">
              <time className="log__time" dateTime={entry.time}>
                {formatTimestamp(entry.time)}
              </time>
              <span>{entry.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
