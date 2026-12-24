import type { Award, Check } from "../engine/types";

/** What a student copies from their own award letter. Null means "no such rule". */
export interface CustomInput {
  id: string;
  name: string;
  college: string;
  yearCredits: number | null;
  summerCounts: "yes" | "no" | "unsure";
  termCredits: number | null;
  enrolledCredits: number | null;
  gpa: number | null;
  gpaOver: "all" | "year";
  repayPerCredit: number | null;
  ifMissed: "lost" | "at_risk";
}

export const emptyCustom = (): CustomInput => ({
  id: "", name: "", college: "", yearCredits: null, summerCounts: "unsure", termCredits: null,
  enrolledCredits: null, gpa: null, gpaOver: "all", repayPerCredit: null, ifMissed: "at_risk",
});

export function validateCustom(c: CustomInput): string[] {
  const e: string[] = [];
  if (!c.name.trim()) e.push("Give the scholarship a name.");
  const rules = [c.yearCredits, c.termCredits, c.enrolledCredits, c.gpa, c.repayPerCredit];
  if (rules.every((r) => r === null)) e.push("Enter at least one rule from your letter.");
  if (rules.some((r) => r !== null && !(r > 0))) e.push("Rules must be more than zero. Leave a box empty if there is no such rule.");
  if (c.gpa !== null && c.gpa > 4) e.push("The GPA must be 4 or lower.");
  if ([c.termCredits, c.enrolledCredits].some((r) => r !== null && r > 30) || (c.yearCredits ?? 0) > 60)
    e.push("That is more credits than a student could take. Check the number.");
  return e;
}

/** Turn the form into the same kind of award as the built-in rule files. */
export function customAward(c: CustomInput): Award {
  const missed = {
    ifMissed: c.ifMissed,
    missedNote: c.ifMissed === "lost" ? "You said missing this loses the award." : "Ask what happens if you miss this.",
  };
  const checks: Check[] = [];
  if (c.yearCredits !== null)
    checks.push({ type: "credits_per_year", min: c.yearCredits, ...missed,
      summerCounts: c.summerCounts === "unsure" ? "not_stated" : c.summerCounts === "yes" });
  if (c.termCredits !== null) checks.push({ type: "credits_this_term", min: c.termCredits, ...missed });
  if (c.enrolledCredits !== null) checks.push({ type: "stay_enrolled", min: c.enrolledCredits, ...missed });
  if (c.gpa !== null) checks.push({ type: "gpa", over: c.gpaOver, min: c.gpa, ...missed });
  if (c.repayPerCredit !== null) checks.push({ type: "repay_dropped", perCredit: c.repayPerCredit });
  return {
    id: c.id, name: c.name.trim(), college: c.college.trim() || "Your award", summary: "Uses the rules you entered.",
    checks, notCovered: ["Any rule in your letter that you didn't enter"],
    wayBack: "Ask the office named in your award letter how to appeal, and by when.",
    source: null, checkedOn: null,
  };
}
