import type { Shift } from "../types";
import { clock } from "../time";

interface Props {
  readonly shift: Shift;
  readonly workerName: string | null;
  readonly absentName: string | null;
  readonly selected: boolean;
  readonly onSelect?: (shiftId: string) => void;
}

export function ShiftCard({
  shift,
  workerName,
  absentName,
  selected,
  onSelect,
}: Props) {
  const uncovered = shift.status === "uncovered";
  const outsourced = shift.status === "outsourced";

  const classes = [
    "shift-card",
    uncovered && "shift-card--uncovered",
    outsourced && "shift-card--outsourced",
    selected && "shift-card--selected",
  ]
    .filter(Boolean)
    .join(" ");

  let label = workerName ?? "–";
  if (uncovered) {
    label = "Kattamatta";
  } else if (outsourced) {
    label = "Ostopalvelu";
  }
  let note = null;
  if (absentName) {
    note = uncovered || outsourced
      ? `Sairas: ${absentName}`
      : `Paikkaa: ${absentName}`;
  }

  const content = (
    <>
      <div className="shift-card__time">
        {clock(shift.start)}–{clock(shift.end)}
      </div>
      <div className="shift-card__worker">{label}</div>
      {note && <div className="shift-card__note">{note}</div>}
    </>
  );

  if (uncovered && onSelect) {
    return (
      <button
        type="button"
        className={classes}
        aria-pressed={selected}
        onClick={() => onSelect(shift.id)}
      >
        {content}
      </button>
    );
  }

  return <div className={classes}>{content}</div>;
}
