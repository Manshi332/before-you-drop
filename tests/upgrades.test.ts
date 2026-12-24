import { describe, expect, it } from "vitest";
import { evaluate, options, totals } from "../src/engine/engine";
import type { Grade, Student } from "../src/engine/types";
import { example } from "../src/example";
import { AWARDS } from "../src/rules";

const pell = (s: Student) => evaluate(AWARDS.find((a) => a.id === "pell")!, s);
/** One 1-credit course per credit, with some dropped. */
const credits = (all: number, dropped: number, patch: Partial<Student> = {}): Student => ({
  ...example, pellTerm: 1000, pellDatePassed: "no", ...patch,
  courses: Array.from({ length: all }, (_, i) => ({ id: `${i}`, name: `C${i}`, credits: 1, grade: "B" as Grade, dropped: i < dropped })),
});

describe("Pell Grant", () => {
  it("matches the federal table for 6 to 11 credits", () => {
    const cut = (kept: number) => pell(credits(12, 12 - kept)).less;
    expect([11, 10, 9, 8, 7, 6].map(cut)).toEqual([80, 170, 250, 330, 420, 500]); // 92, 83, 75, 67, 58, 50%
  });
  it("shrinks by $295.80 in the example when the date hasn't passed", () => {
    expect(pell({ ...example, pellDatePassed: "no" })).toMatchObject({ status: "reduced", less: 295.8 });
  });
  it("does not shrink while 12 credits remain", () => expect(pell(credits(15, 3)).status).toBe("safe"));
  it("does not shrink after the recalculation date, but warns about classes never attended", () => {
    const r = pell({ ...example, pellDatePassed: "yes" });
    expect(r.status).toBe("safe");
    expect(r.checks[0].note).toContain("attended every class");
  });
  it("cannot tell when the date or amount is missing", () => {
    expect(pell(example).status).toBe("cannot_tell");
    expect(pell(example).checks[0].math).toContain("$295.80");
    expect(pell({ ...example, pellDatePassed: "no", pellTerm: null }).status).toBe("cannot_tell");
  });
  it("does not depend on the add/drop answer", () =>
    expect(pell({ ...example, pellDatePassed: "no", timing: "unknown" }).status).toBe("reduced"));
  it("does not guess when every course is dropped", () => expect(pell(credits(12, 12)).status).toBe("cannot_tell"));
});

describe("plus and minus grades", () => {
  it("uses 0.3 and 0.7 steps", () => {
    const s: Student = { ...example, graded: 0, gpa: null, courses: [
      { id: "a", name: "A", credits: 3, grade: "B+", dropped: false }, { id: "b", name: "B", credits: 3, grade: "A-", dropped: false }] };
    expect(totals(s).gpa).toBeCloseTo(3.5, 10);
  });
  it("counts a D- as passed", () =>
    expect(totals({ ...example, courses: [{ id: "a", name: "A", credits: 3, grade: "D-", dropped: false }] }).earned).toBe(3));
});

describe("comparison and bars", () => {
  it("adds every pair of courses once", () => {
    const pairs = options(example, true).filter((o) => o.kind === "pair");
    expect(pairs).toHaveLength(10);
    expect(pairs.every((p) => p.student.courses.filter((c) => c.dropped).length === 2)).toBe(true);
  });
  it("gives the bar the same numbers as the arithmetic", () => {
    const ksu = evaluate(AWARDS.find((a) => a.id === "ksu-24")!, example);
    expect(ksu.checks[0].meter).toEqual({ have: 23, need: 24, unit: "credits" });
  });
});
