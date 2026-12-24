import type { Award } from "../engine/types";

export const pell: Award = {
  id: "pell",
  name: "Federal Pell Grant",
  college: "All US colleges",
  summary: "Pays by the credit: 12 credits is 100%, 11 is 92%, 9 is 75%. Changes count until your college's cut-off date.",
  checks: [{ type: "pell_intensity", fullTime: 12 }],
  notCovered: [
    "Colleges that set full-time above 12 credits, or don't use standard terms",
    "The federal progress rules, which Pell also needs",
    "The lifetime limit on Pell",
  ],
  wayBack: "Ask your aid office for its Pell recalculation date. A course dropped after it doesn't change this term's grant if you attended every class.",
  source: "https://fsapartners.ed.gov/sites/default/files/2026-2027/2026-2027_Federal_Student_Aid_Handbook/_knowledge-center_fsa-handbook_2026-2027_vol7_ch7-initial-calculations-recalculations-and-overawards.pdf",
  checkedOn: "2026-12-23",
};
