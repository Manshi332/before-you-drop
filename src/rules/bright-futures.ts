import type { Award, Check } from "../engine/types";

/** The two award levels share every rule except the GPA and the rate per credit. */
const level = (id: string, name: string, perCredit: number, gpa: Check[]): Award => ({
  id,
  name: `Bright Futures, ${name}`,
  college: "State of Florida",
  summary: "Repay credits dropped after the deadline. Earn 12, 9 or 6 credits a term, depending on your enrolment.",
  checks: [
    { type: "repay_dropped", perCredit },
    { type: "credits_by_enrolment", tiers: [{ from: 12, need: 12 }, { from: 9, need: 9 }, { from: 6, need: 6 }],
      ifMissed: "lost", missedNote: "The award does not renew." },
    ...gpa,
  ],
  notCovered: ["Fee refunds that lower what you repay", "Using summer credits to restore an award"],
  wayBack: "If you lose it on GPA in your first funded year, you can apply once to have it restored.",
  source: "https://www.sfa.ufl.edu/types-of-aid/florida-bright-futures/florida-bright-futures-program-details/",
  checkedOn: "2026-12-24",
});

const tooLow: Check = { type: "gpa", over: "all", min: 2.75, ifMissed: "lost", missedNote: "The award does not renew." };

export const brightFutures: Award[] = [
  level("bf-academic", "Academic Scholars", 214.54, [
    tooLow,
    { type: "gpa", over: "all", min: 3.0, ifMissed: "at_risk", missedNote: "From 2.75 to 2.99 it renews at the lower Medallion level." },
  ]),
  level("bf-medallion", "Medallion Scholars", 160.9, [tooLow]),
];
