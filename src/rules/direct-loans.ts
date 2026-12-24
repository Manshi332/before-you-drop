import type { Award } from "../engine/types";

export const directLoans: Award = {
  id: "direct-loans",
  name: "Federal Direct Loans",
  college: "All US colleges",
  summary: "Need at least half-time enrolment, usually 6 credits for undergraduates.",
  checks: [{
    type: "stay_enrolled", min: 6, ifMissed: "at_risk",
    missedNote: "Your college can't pay out more of the loan this term unless you return to half-time. The six-month countdown to repayment also starts.",
  }],
  notCovered: ["Graduate students and colleges with a different half-time level", "Loan limits and private loans", "The federal progress rules, which loans also need"],
  wayBack: "Ask your aid office before you go below half-time, and whether adding credits this term would fix it.",
  source: "https://fsapartners.ed.gov/sites/default/files/2024-2025/2024-2025_Federal_Student_Aid_Handbook/_knowledge-center_fsa-handbook_2024-2025_vol8_ch1-student-and-parent-eligibility-direct-loans.pdf",
  checkedOn: "2026-12-24",
};
