export type Qualification = "keycard" | "hygiene" | "hearing";

export interface Worker {
  id: string;
  name: string;
  qualifications: Qualification[];
  weeklyLimitHours: number;
}

export interface Site {
  id: string;
  name: string;
  required: Qualification[];
}

export type ShiftStatus = "assigned" | "uncovered";

export interface Shift {
  id: string;
  siteId: string;
  workerId: string | null;
  /** Minuuttia viikon alusta (ma 00:00 = 0) */
  start: number;
  end: number;
  status: ShiftStatus;
}

export interface LogEntry {
  id: string;
  time: string;
  message: string;
}
