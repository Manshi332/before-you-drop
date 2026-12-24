export type Grade = "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D+" | "D" | "D-" | "F";

export interface Course {
  id: string;
  name: string;
  credits: number;
  /** The grade the student expects if they stay. */
  grade: Grade;
  dropped: boolean;
}

/** Has the college's add/drop deadline passed? */
export type Timing = "before" | "after" | "unknown";

export interface Student {
  /** Totals from before this term. */
  attempted: number;
  completed: number;
  /** Credits that carry a letter grade, and the GPA they add up to. */
  graded: number;
  gpa: number | null;
  /** Last term, in the same academic year. */
  lastEnrolled: number;
  lastEarned: number;
  lastGpa: number | null;
  programCredits: number;
  summerPlanned: number;
  timing: Timing;
  movingOffCampus: boolean;
  onAidWarning: boolean;
  /** The GPA minimum in the student's Kansas State award letter. */
  letterGpa: number | null;
  /** What Pell pays this term at full-time. Null if not entered. */
  pellTerm: number | null;
  /** Has the college's Pell recalculation date passed? Not the same as add/drop. */
  pellDatePassed: "yes" | "no" | "unknown";
  courses: Course[];
}

export type Status = "safe" | "at_risk" | "lost" | "pay_back" | "reduced" | "cannot_tell";

/** What happens when a rule is missed. */
type Missed = {
  ifMissed: "at_risk" | "lost";
  missedNote: string;
  /** Used instead when the student already had a warning semester. */
  ifAlreadyWarned?: { outcome: "lost"; note: string };
};

export type Check =
  | ({ type: "completion_rate"; min: number; unclearFrom: number } & Missed)
  | ({ type: "max_attempted"; timesProgram: number } & Missed)
  | ({ type: "gpa"; over: "all" | "year"; min: number | "award_letter"; roundTo?: number } & Missed)
  | ({ type: "gpa_by_credits"; bands: { upTo: number; min: number }[] } & Missed)
  | ({ type: "credits_per_year"; min: number; summerCounts: boolean | "not_stated" } & Missed)
  | ({ type: "credits_this_term"; min: number } & Missed)
  | ({ type: "credits_by_enrolment"; tiers: { from: number; need: number }[] } & Missed)
  | ({ type: "full_time_to_be_paid"; min: number } & Missed)
  | ({ type: "stay_enrolled"; min: number } & Missed)
  | ({ type: "stays_on_campus" } & Missed)
  | { type: "repay_dropped"; perCredit: number }
  | { type: "pell_intensity"; fullTime: number };

export interface Award {
  id: string;
  name: string;
  college: string;
  summary: string;
  checks: Check[];
  /** Things this app does not model for this award. */
  notCovered: string[];
  wayBack: string;
  /** Null for awards the student typed in. */
  source: string | null;
  /** Date of the page copy the rule was read from. Null if not recorded. */
  checkedOn: string | null;
}

export interface CheckResult {
  label: string;
  state: "met" | "missed" | "unknown";
  outcome: Status;
  /** The arithmetic, in words the student can follow. */
  math: string;
  note?: string;
  owed: number;
  /** How much smaller this term's payment would be. */
  less?: number;
  /** Where the student stands against the limit, for the bar. */
  meter?: { have: number; need: number; unit: "%" | "credits" | "GPA" };
}

export interface AwardResult {
  award: Award;
  status: Status;
  owed: number;
  less: number;
  checks: CheckResult[];
  /** Set when the answer depends on whether the deadline has passed. */
  depends?: { before: AwardResult; after: AwardResult };
}
