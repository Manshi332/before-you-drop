import type { Student } from "../engine/types";
import { AWARDS } from "../rules";
import { blank, example } from "../example";
import type { LoanInput } from "../loans/gradbuddy";
import type { CustomInput } from "../rules/custom";

export interface Saved { student: Student; held: string[]; isExample: boolean; custom: CustomInput[]; loan: LoanInput }

export const blankLoan: LoanInput =
  { college: "", major: "", state: "", degree: "bachelors", yearsLeft: 3, awardPerYear: null, allAidPerYear: null };
/** Invented details for the example. Income is never filled in or saved. */
export const exampleLoan: LoanInput =
  { college: "Kansas State University", major: "Economics", state: "KS", degree: "bachelors", yearsLeft: 3, awardPerYear: 4000, allAidPerYear: null };

const KEY = "before-you-drop:v1";
export const exampleState = (): Saved => ({
  student: structuredClone(example),
  held: AWARDS.map((a) => a.id).filter((id) => id !== "bf-medallion" && id !== "direct-loans"),
  isExample: true,
  custom: [],
  loan: exampleLoan,
});

/** Saved in this browser only. Storage can be blocked, so failures are ignored. */
export function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw?.student && Array.isArray(raw.student.courses) && Array.isArray(raw.held))
      return { ...raw, student: { ...blank, ...raw.student }, custom: Array.isArray(raw.custom) ? raw.custom : [], loan: { ...blankLoan, ...raw.loan } };
  } catch { /* fall through to the example */ }
  return exampleState();
}
export function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* not saved */ }
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to remove */ }
}
