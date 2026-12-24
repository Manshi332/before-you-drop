import type { Award } from "../engine/types";

const risk = "The page sets this as a requirement, and students who are not renewed can appeal.";

export const maryWashington: Award = {
  id: "umw-merit",
  name: "First-year merit award",
  college: "University of Mary Washington",
  summary: "Complete 12 credits every semester, keep a yearly GPA that rises with your credits, and keep your housing status.",
  checks: [
    { type: "credits_this_term", min: 12, ifMissed: "at_risk", missedNote: risk },
    { type: "gpa_by_credits", bands: [{ upTo: 32, min: 2.5 }, { upTo: 64, min: 2.75 }, { upTo: Infinity, min: 3.0 }],
      ifMissed: "at_risk", missedNote: risk },
    { type: "stays_on_campus", ifMissed: "at_risk", missedNote: "Moving off campus usually means a smaller commuter award, and sometimes none." },
  ],
  notCovered: ["Transfer awards, which use a flat 2.5 yearly GPA", "Reduced loads approved by Disability Resources"],
  wayBack: "Send the Merit Appeal Form by October 1 for fall or February 15 for spring.",
  source: "https://www.umw.edu/financialaid/eligibility/merit/",
  checkedOn: "2026-12-24",
};
