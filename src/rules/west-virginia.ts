import type { Award } from "../engine/types";

export const westVirginia: Award = {
  id: "wvu-30",
  name: "Institutional scholarship",
  college: "West Virginia University",
  summary: "Earn 30 credits a year, summer included, and keep a 2.75 GPA.",
  checks: [
    { type: "credits_per_year", min: 30, summerCounts: true, ifMissed: "at_risk", missedNote: "It is lost if you are still short after summer." },
    { type: "gpa", over: "all", min: 2.75, ifMissed: "at_risk", missedNote: "You have until the end of summer to raise it." },
    { type: "full_time_to_be_paid", min: 12, ifMissed: "at_risk", missedNote: "The scholarship is not paid for a term below full-time." },
  ],
  notCovered: ["Students who started in spring, who need 15 credits", "Credits earned before the scholarship began"],
  wayBack: "Use summer classes, or send a Scholarship Exception Request with documents.",
  source: "https://financialaid.wvu.edu/home/scholarships/renewal-requirements",
  checkedOn: null,
};
