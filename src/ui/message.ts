import type { AwardResult, Student } from "../engine/types";
import { headline } from "./status";

/** A plain message the student can send to their aid office. */
export function aidOfficeMessage(s: Student, results: AwardResult[]): string {
  const dropped = s.courses.filter((c) => c.dropped);
  if (dropped.length === 0) return "";
  const names = dropped.map((c) => `${c.name} (${c.credits} credits)`).join(", ");
  const worry = results.filter((r) => r.status !== "safe");
  const lines = worry.flatMap((r) => [
    `${r.award.name}, ${r.award.college}: ${headline(r)}`,
    ...(r.depends ? ["  - It depends on whether the add/drop deadline has passed."]
      : r.checks.filter((c) => c.state !== "met").map((c) => `  - ${c.label}. ${c.math}`)),
  ]);
  return [
    "Hello,", "",
    `I am thinking about dropping ${names}. Before I decide, could you confirm what it would do to my aid?`, "",
    ...(lines.length ? ["From the published rules, I think this could happen:", "", ...lines, ""]
      : ["From the published rules, I don't see a problem, but I would like to be sure.", ""]),
    "Could you tell me:",
    "1. Is this right for my award letter?",
    "2. What is the last date I can drop without it counting as a withdrawal?",
    "3. Would I owe any money back, and by when?",
    "4. If I lose an award, how do I appeal or get it back?",
    ...(results.some((r) => r.award.id === "pell") ? ["5. What is your Pell recalculation date for this term?"] : []), "",
    "Thank you,", "[Your name and student ID]",
  ].join("\n");
}
