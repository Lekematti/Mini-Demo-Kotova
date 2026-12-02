export type Qualification = "key" | "pets" | "windows";

export interface Worker {
  id: string;
  name: string;
  qualifications: Qualification[];
  weeklyLimitHours: number;
  /** Asiakaskodit (site-id:t), joissa työntekijä on käynyt aiemmin */
  knownSiteIds: string[];
}

export interface Site {
  id: string;
  /** Asiakaskodin nimi (keksitty) */
  name: string;
  /** Kaupunginosa: samassa kaupunginosassa siirtymä on lyhyempi */
  area: string;
  /** Kotiin vaadittavat ominaisuudet */
  required: Qualification[];
  /** Asiakas, jolle ilmoitetaan muutoksista (keksitty nimi) */
  contact: string;
}

export type ShiftStatus = "assigned" | "uncovered" | "outsourced";

export interface Shift {
  id: string;
  siteId: string;
  workerId: string | null;
  /** Minuuttia viikon alusta (ma 00:00 = 0) */
  start: number;
  end: number;
  status: ShiftStatus;
  /** Poissa oleva työntekijä, jonka käyntiä tämä alun perin oli */
  absentWorkerId?: string;
}

export interface LogEntry {
  id: string;
  time: string;
  message: string;
}
