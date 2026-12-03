import type { Shift } from "../types";
import { clock } from "../time";

interface Props {
  readonly shift: Shift;
  readonly siteName: string;
  readonly absentName: string | null;
  readonly selected: boolean;
  readonly onSelect?: (shiftId: string) => void;
}

export function ShiftCard({
  shift,
  siteName,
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

  let note: string | null = null;
  if (absentName) {
    if (uncovered || outsourced) {
      note = `Poissa: ${absentName}`;
    } else {
      note = `Paikkaa: ${absentName}`;
    }
  }

  const content = (
    <>
      <div className="shift-card__time">
        {clock(shift.start)}–{clock(shift.end)}
      </div>
      <div className="shift-card__site">{siteName}</div>
      {uncovered && <div className="shift-card__status">Kattamatta</div>}
      {outsourced && (
        <div className="shift-card__status shift-card__status--outsourced">
          Keikkasiivooja
        </div>
      )}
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
