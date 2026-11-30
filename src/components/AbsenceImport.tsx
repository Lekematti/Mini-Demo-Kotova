import { useState } from "react";
import type { Worker } from "../types";
import {
  ABSENCE_TYPE_LABELS,
  parseFeed,
  type ImportPreview,
  type ParseContext,
} from "../integrations/absences";
import { createMockHrSource, EMPLOYEE_NUMBERS } from "../integrations/hrMock";

const DAY_NAMES = ["ma", "ti", "ke", "to", "pe"];

const SAMPLE =
  '{"absences":[{"externalId":"X-1","employeeNumber":"E-1001","absenceType":"sick","startDate":"2026-12-09","endDate":"2026-12-09"}]}';

interface Props {
  readonly workers: Worker[];
  readonly weekStart: string;
  readonly importedIds: string[];
  readonly onApply: (preview: ImportPreview) => void;
}

export function AbsenceImport({
  workers,
  weekStart,
  importedIds,
  onApply,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [simulateOutage, setSimulateOutage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [customText, setCustomText] = useState("");

  const workerName = (id: string) =>
    workers.find((w) => w.id === id)?.name ?? id;

  const showPreview = (text: string) => {
    const ctx: ParseContext = {
      weekStart,
      employeeToWorker: EMPLOYEE_NUMBERS,
      alreadyImported: importedIds,
    };
    const result = parseFeed(text, ctx);
    if (result.ok) {
      setPreview(result.preview);
      setError(null);
    } else {
      setPreview(null);
      setError(result.error);
    }
  };

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      const text = await createMockHrSource({
        fail: simulateOutage,
      }).fetchFeed();
      showPreview(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tuntematon virhe haussa.");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!preview || preview.accepted.length === 0) return;
    onApply(preview);
    setPreview(null);
  };

  return (
    <section className="panel">
      <h2>Poissaolojen tuonti (HR, mock)</h2>
      <p className="import__intro">
        Hakee poissaolot kuvitteellisesta HR-järjestelmästä. Mitään ei oteta
        käyttöön ennen vahvistusta.
      </p>

      <div className="import__row">
        <button
          type="button"
          className="btn btn--primary"
          onClick={handleFetch}
          disabled={loading}
        >
          {loading ? "Haetaan…" : "Hae poissaolot"}
        </button>
        <label className="import__check">
          <input
            type="checkbox"
            checked={simulateOutage}
            onChange={(e) => setSimulateOutage(e.target.checked)}
          />
          {" "}Simuloi yhteysvirhe
        </label>
      </div>

      {error && (
        <div className="import__error" role="alert">
          {error} Voit yrittää uudelleen.
        </div>
      )}

      {preview && (
        <div className="import__preview">
          <p className="import__summary">
            Esikatselu: <strong>{preview.accepted.length}</strong> hyväksytty,{" "}
            <strong>{preview.rejected.length}</strong> hylätty,{" "}
            <strong>{preview.skipped.length}</strong> jo tuotu
          </p>

          {preview.accepted.length > 0 && (
            <ul className="import__list">
              {preview.accepted.map((a) => (
                <li key={a.externalId}>
                  {a.externalId}: {workerName(a.workerId)},{" "}
                  {ABSENCE_TYPE_LABELS[a.type]},{" "}
                  {a.days.map((d) => DAY_NAMES[d]).join(", ")}
                </li>
              ))}
            </ul>
          )}

          {preview.rejected.length > 0 && (
            <ul className="import__list import__list--rejected">
              {preview.rejected.map((r) => (
                <li key={`${r.row}-${r.externalId ?? "ei-id"}`}>
                  Rivi {r.row}
                  {r.externalId ? ` (${r.externalId})` : ""}: {r.reason}
                </li>
              ))}
            </ul>
          )}

          {preview.skipped.length > 0 && (
            <ul className="import__list">
              {preview.skipped.map((s) => (
                <li key={`${s.row}-${s.externalId}`}>
                  Rivi {s.row} ({s.externalId}): {s.reason}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="btn btn--primary"
            onClick={handleApply}
            disabled={preview.accepted.length === 0}
          >
            Ota käyttöön ({preview.accepted.length})
          </button>
        </div>
      )}

      <details className="import__custom">
        <summary>Liitä oma JSON-syöte</summary>
        <textarea
          aria-label="JSON-syöte"
          value={customText}
          placeholder={SAMPLE}
          onChange={(e) => setCustomText(e.target.value)}
        />
        <button
          type="button"
          className="btn"
          disabled={customText.trim() === ""}
          onClick={() => showPreview(customText)}
        >
          Esikatsele syötettä
        </button>
      </details>
    </section>
  );
}
