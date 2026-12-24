import { describe, expect, it } from "vitest";
import { evaluate, validate } from "../src/engine/engine";
import type { Grade, Student } from "../src/engine/types";
import { example } from "../src/example";
import { AWARDS } from "../src/rules";

const loans = (kept: number, dropped: number) => evaluate(AWARDS.find((a) => a.id === "direct-loans")!, { ...example, courses: [
  { id: "k", name: "Kept", credits: kept, grade: "B", dropped: false }, { id: "d", name: "Dropped", credits: dropped, grade: "B", dropped: true }] });

/** Repeatable random numbers, so a failure can be run again. */
function randomStudents(count: number): Student[] {
  let seed = 42;
  const pick = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const grades: Grade[] = ["A", "A-", "B+", "B", "C", "D", "F"];
  return Array.from({ length: count }, () => {
    const lastEnrolled = pick(19), attempted = lastEnrolled + pick(120), completed = pick(attempted + 1);
    return {
      attempted, completed, graded: completed, gpa: pick(8) ? pick(41) / 10 : null, lastEnrolled, lastEarned: pick(lastEnrolled + 1),
      lastGpa: pick(8) ? pick(41) / 10 : null, programCredits: 120, summerPlanned: pick(10), timing: (["before", "after", "unknown"] as const)[pick(3)],
      movingOffCampus: pick(5) === 0, onAidWarning: pick(5) === 0, letterGpa: pick(4) ? 3 : null, pellTerm: pick(4) ? pick(3698) : null,
      pellDatePassed: (["yes", "no", "unknown"] as const)[pick(3)],
      courses: Array.from({ length: 1 + pick(6) }, (_, i) => ({ id: `${i}`, name: `C${i}`, credits: 1 + pick(5), grade: grades[pick(7)], dropped: pick(3) === 0 })),
    };
  });
}
const students = randomStudents(3000);
const each = (check: (s: Student, r: ReturnType<typeof evaluate>) => void) =>
  students.forEach((s) => AWARDS.forEach((a) => check(s, evaluate(a, s))));

describe("federal loans", () => {
  it("are safe at exactly 6 credits and at risk at 5", () => {
    expect(loans(6, 6).status).toBe("safe");
    expect(loans(5, 7).status).toBe("at_risk");
  });
});

describe("guarantees for 3,000 random students", () => {
  it("uses only valid students", () => expect(students.every((s) => validate(s).length === 0)).toBe(true));
  it("never says safe when a rule is missed or unknown", () =>
    each((_, r) => { if (r.status === "safe") expect(r.checks.every((c) => c.state === "met")).toBe(true); }));
  it("never shows broken numbers", () => each((_, r) => {
    expect(r.owed).toBeGreaterThanOrEqual(0);
    expect(r.less).toBeGreaterThanOrEqual(0);
    r.checks.forEach((c) => expect(c.math + c.label).not.toMatch(/NaN|undefined|Infinity/));
  }));
  it("only asks for money back when something was dropped", () =>
    each((s, r) => { if (r.owed > 0) expect(s.courses.some((c) => c.dropped)).toBe(true); }));
  it("never calls leaving every course safe", () =>
    each((s, r) => { if (s.courses.every((c) => c.dropped)) expect(r.status).not.toBe("safe"); }));
  it("answers an unknown deadline only when both cases agree", () => each((s, r) => {
    if (s.timing !== "unknown" || r.depends) return;
    expect(evaluate(r.award, { ...s, timing: "before" }).status).toBe(r.status);
    expect(evaluate(r.award, { ...s, timing: "after" }).status).toBe(r.status);
  }));
});
