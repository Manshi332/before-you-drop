import type { Award } from "../engine/types";

const warning = "The first miss brings a warning, and aid continues for one more semester. A second miss suspends it.";

const second = { outcome: "lost", note: "You already had your warning semester, so aid is suspended unless you win an appeal." } as const;

export const arizona: Award = {
  id: "arizona-sap",
  name: "Federal aid",
  college: "University of Arizona",
  summary: "Complete 67% of attempted credits, keep a 2.0 GPA, and finish within 150% of the degree's length.",
  checks: [
    { type: "completion_rate", min: 0.67, unclearFrom: 2 / 3, ifMissed: "at_risk", missedNote: warning, ifAlreadyWarned: second },
    { type: "gpa", over: "all", min: 2.0, ifMissed: "at_risk", missedNote: warning, ifAlreadyWarned: second },
    { type: "max_attempted", timesProgram: 1.5, ifMissed: "lost", missedNote: "Aid is suspended at once, with no warning semester." },
  ],
  notCovered: ["Grants that shrink when you fall below full-time", "Repeated and incomplete courses"],
  wayBack: "Appeal with an academic plan, documents showing what happened, and a form your advisor completes.",
  source: "https://financialaid.arizona.edu/policies/sap",
  checkedOn: "2026-12-16",
};
