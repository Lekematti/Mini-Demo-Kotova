import type { Shift } from "../types";
import { clock } from "../time";

interface Props {
  readonly shift: Shift;
  readonly workerName: string | null;
}

export function ShiftCard({ shift, workerName }: Props) {
  const uncovered = shift.status === "uncovered" || workerName === null;

  return (
    <div className={`shift-card ${uncovered ? "shift-card--uncovered" : ""}`}>
      <div className="shift-card__time">
        {clock(shift.start)}–{clock(shift.end)}
      </div>
      <div className="shift-card__worker">
        {uncovered ? "Kattamatta" : workerName}
      </div>
    </div>
  );
}
