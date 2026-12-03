import type { Shift, Site, Worker } from "../types";
import { ShiftCard } from "./ShiftCard";
import { dayOf, formatDuration } from "../time";

const DAY_LABELS = ["Ma", "Ti", "Ke", "To", "Pe"];

interface Props {
  readonly shifts: Shift[];
  readonly sites: Site[];
  readonly workers: Worker[];
  readonly sickIds: string[];
  readonly selectedShiftId: string | null;
  readonly onSelectShift: (shiftId: string) => void;
}

export function WeekView({
  shifts,
  sites,
  workers,
  sickIds,
  selectedShiftId,
  onSelectShift,
}: Props) {
  const siteNameById = new Map(sites.map((s) => [s.id, s.name]));
  const workerNameById = new Map(workers.map((w) => [w.id, w.name]));

  /** workerId null = kattamattomat ja keikkasiivoojalle merkityt käynnit */
  const cellShifts = (workerId: string | null, day: number) =>
    shifts
      .filter((s) => s.workerId === workerId && dayOf(s.start) === day)
      .sort((a, b) => a.start - b.start);

  const bookedMinutes = (workerId: string) =>
    shifts
      .filter((s) => s.workerId === workerId)
      .reduce((sum, s) => sum + (s.end - s.start), 0);

  const renderCards = (list: Shift[]) =>
    list.map((shift) => (
      <ShiftCard
        key={shift.id}
        shift={shift}
        siteName={siteNameById.get(shift.siteId) ?? shift.siteId}
        absentName={
          shift.absentWorkerId
            ? (workerNameById.get(shift.absentWorkerId) ?? null)
            : null
        }
        selected={shift.id === selectedShiftId}
        onSelect={onSelectShift}
      />
    ));

  return (
    <div className="week-scroll">
      <table className="week-table">
        <thead>
          <tr>
            <th>Siivooja</th>
            {DAY_LABELS.map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="week-table__row--uncovered">
            <th scope="row" className="week-table__site">
              Kattamatta
              {" "}
              <span className="week-table__meta">
                kattamattomat ja keikkasiivooja
              </span>
            </th>
            {DAY_LABELS.map((label, day) => (
              <td key={label}>{renderCards(cellShifts(null, day))}</td>
            ))}
          </tr>

          {workers.map((worker) => {
            const booked = bookedMinutes(worker.id);
            const over = booked > worker.weeklyLimitHours * 60;
            return (
              <tr key={worker.id}>
                <th scope="row" className="week-table__site">
                  {worker.name}
                  {sickIds.includes(worker.id) && (
                    <span className="tag tag--absent">poissa</span>
                  )}
                  <span
                    className={`week-table__meta ${over ? "week-table__meta--over" : ""}`}
                  >
                    {formatDuration(booked)} / {worker.weeklyLimitHours} h
                  </span>
                </th>
                {DAY_LABELS.map((label, day) => (
                  <td key={label}>{renderCards(cellShifts(worker.id, day))}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
