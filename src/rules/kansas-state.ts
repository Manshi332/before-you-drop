import type { Award } from "../engine/types";

const lost = "The award stops for one academic year. It returns if you meet the rules by the end of that year. A second miss is permanent.";

export const kansasState: Award = {
  id: "ksu-24",
  name: "Scholarship, 24-credit rule",
  college: "Kansas State University",
  summary: "Most awards from 2019–20 onwards need 24 Kansas State credits a year, plus the GPA in your award letter.",
  checks: [
    { type: "credits_per_year", min: 24, summerCounts: "not_stated", ifMissed: "lost", missedNote: lost },
    // The policy rounds to three decimals only: 2.995 does not become 3.000.
    { type: "gpa", over: "all", min: "award_letter", roundTo: 3, ifMissed: "lost", missedNote: lost },
  ],
  notCovered: ["Awards from 2018–19 or earlier", "Credits transferred from other colleges"],
  wayBack: "Appeal for medical, bereavement, housing or family reasons. A hard course load is not accepted as a reason.",
  source: "https://www.k-state.edu/sfa/scholarships-aid/awards/resources/renewal-requirements/renewal/faqs.html",
  checkedOn: "2026-12-02",
};
