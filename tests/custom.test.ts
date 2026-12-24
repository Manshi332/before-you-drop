import { describe, expect, it } from "vitest";
import { evaluate } from "../src/engine/engine";
import type { Student } from "../src/engine/types";
import { example } from "../src/example";
import { customAward, emptyCustom, validateCustom, type CustomInput } from "../src/rules/custom";
import { AWARDS } from "../src/rules";

const own = (patch: Partial<CustomInput>) => ({ ...emptyCustom(), id: "own-1", name: "Rotary award", ...patch });
const run = (patch: Partial<CustomInput>, s: Student = example) => evaluate(customAward(own(patch)), s);

describe("your own scholarship", () => {
  it("gives the same result as the built-in Kansas State file", () => {
    const mine = run({ yearCredits: 24, gpa: 3, ifMissed: "lost" });
    const theirs = evaluate(AWARDS.find((a) => a.id === "ksu-24")!, example);
    expect(mine.status).toBe(theirs.status);
    expect(mine.checks[0].math).toBe(theirs.checks[0].math);
  });
  it("counts summer only when the student says it counts", () => {
    const s = { ...example, summerPlanned: 1 };
    expect(run({ yearCredits: 24, summerCounts: "yes" }, s).status).toBe("safe");
    expect(run({ yearCredits: 24, summerCounts: "no" }, s).status).toBe("at_risk");
    expect(run({ yearCredits: 24, summerCounts: "unsure" }, s).checks[0].note).toContain("isn't clear");
  });
  it("checks enrolment separately from passing", () => {
    const failing = { ...example, courses: example.courses.map((c) => ({ ...c, dropped: false, grade: c.id === "chem" ? "F" as const : c.grade })) };
    expect(run({ enrolledCredits: 12 }, failing).status).toBe("safe");
    expect(run({ termCredits: 12 }, failing).status).toBe("at_risk");
    expect(run({ enrolledCredits: 12 }).status).toBe("at_risk"); // 11 left after dropping
  });
  it("works out a repayment", () => expect(run({ repayPerCredit: 100 })).toMatchObject({ status: "pay_back", owed: 400 }));
  it("refuses an empty or impossible form", () => {
    expect(validateCustom(emptyCustom())).toHaveLength(2);
    expect(validateCustom(own({ gpa: 5 }))).toHaveLength(1);
    expect(validateCustom(own({ yearCredits: 0 }))).toHaveLength(1);
    expect(validateCustom(own({ yearCredits: 24 }))).toEqual([]);
  });
});
