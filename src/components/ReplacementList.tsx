import type { Shift, Site, Worker } from "../types";
import { suggestReplacements, type Candidate } from "../rules";
import { suggestMoves, type MoveOption } from "../workflow";
import { formatRange } from "../time";

interface Props {
  shift: Shift;
  site: Site;
  sites: Site[];
  workers: Worker[];
  shifts: Shift[];
  sickIds: string[];
  onAssign: (workerId: string) => void;
  onMove: (option: MoveOption) => void;
  onOutsource: () => void;
}

function statusOf(c: Candidate) {
  if (!c.result.ok)
    return { label: "Estetty", className: "badge badge--blocked" };
  if (c.result.warnings.length > 0)
    return { label: "Varoitus", className: "badge badge--warn" };
  return { label: "Sopii", className: "badge badge--ok" };
}

export function ReplacementList({
  shift,
  site,
  sites,
  workers,
  shifts,
  sickIds,
  onAssign,
  onMove,
  onOutsource,
}: Readonly<Props>) {
  const candidates = suggestReplacements(
    shift,
    site,
    workers,
    shifts,
    sites,
    sickIds,
  );
  const hasOk = candidates.some((c) => c.result.ok);
  const moves = hasOk
    ? []
    : suggestMoves(shift, site, workers, shifts, sites, sickIds);

  return (
    <section className="panel">
      <h2>
        Paikkaajat: {site.name}, {formatRange(shift.start, shift.end)}
      </h2>

      {!hasOk && (
        <div className="notice">
          <strong>Ei sopivia paikkaajia.</strong> Valitse jokin alla olevista
          vaihtoehdoista.
        </div>
      )}

      <ul className="candidates">
        {candidates.map((c) => {
          const status = statusOf(c);
          const issues = [...c.result.errors, ...c.result.warnings];
          return (
            <li key={c.worker.id} className="candidate">
              <div className="candidate__main">
                <span className="candidate__name">{c.worker.name}</span>{" "}
                <span className={status.className}>{status.label}</span>{" "}
                {c.result.familiar && (
                  <span className="badge badge--neutral">Tuttu siivooja</span>
                )}
                {issues.length > 0 && (
                  <ul className="candidate__issues">
                    {issues.map((issue, i) => (
                      <li key={`${issue.code}-${i}`}>{issue.message}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="button"
                className="btn btn--primary"
                disabled={!c.result.ok}
                onClick={() => onAssign(c.worker.id)}
              >
                Valitse
              </button>
            </li>
          );
        })}
      </ul>

      {!hasOk && (
        <div className="fallback">
          <h3>Vaihtoehdot</h3>
          {moves.length > 0 ? (
            <ul className="candidates">
              {moves.map((m) => (
                <li key={m.day} className="candidate">
                  <div className="candidate__main">
                    Siirrä käynti:{" "}
                    <strong>{formatRange(m.start, m.end)}</strong>
                    <div className="candidate__issues">
                      Paikkaaja: {m.candidate.worker.name}. Siirrosta sovitaan
                      asiakkaan kanssa.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onMove(m)}
                  >
                    Siirrä ja aseta
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>Käyntiä ei voi siirtää millekään muulle arkipäivälle.</p>
          )}
          <button
            type="button"
            className="btn btn--danger"
            onClick={onOutsource}
          >
            Keikkasiivooja
          </button>
        </div>
      )}
    </section>
  );
}
