import type { Shift, Site, Worker } from "../types";
import { ShiftCard } from "./ShiftCard";

const DAY_LABELS = ["Ma", "Ti", "Ke", "To", "Pe"];
const MINUTES_PER_DAY = 24 * 60;

interface Props {
  readonly shifts: Shift[];
  readonly sites: Site[];
  readonly workers: Worker[];
  readonly selectedShiftId: string | null;
  readonly onSelectShift: (shiftId: string) => void;
}

export function WeekView({
  shifts,
  sites,
  workers,
  selectedShiftId,
  onSelectShift,
}: Props) {
  const nameById = new Map(workers.map((w) => [w.id, w.name]));

  const shiftsFor = (siteId: string, day: number) =>
    shifts
      .filter(
        (s) =>
          s.siteId === siteId && Math.floor(s.start / MINUTES_PER_DAY) === day,
      )
      .sort((a, b) => a.start - b.start);

  return (
    <div className="week-scroll">
      <table className="week-table">
        <thead>
          <tr>
            <th>Kohde</th>
            {DAY_LABELS.map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sites.map((site) => (
            <tr key={site.id}>
              <th scope="row" className="week-table__site">
                {site.name}
              </th>
              {DAY_LABELS.map((label, day) => (
                <td key={label}>
                  {shiftsFor(site.id, day).map((shift) => (
                    <ShiftCard
                      key={shift.id}
                      shift={shift}
                      workerName={
                        shift.workerId
                          ? (nameById.get(shift.workerId) ?? null)
                          : null
                      }
                      absentName={
                        shift.absentWorkerId
                          ? (nameById.get(shift.absentWorkerId) ?? null)
                          : null
                      }
                      selected={shift.id === selectedShiftId}
                      onSelect={onSelectShift}
                    />
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
