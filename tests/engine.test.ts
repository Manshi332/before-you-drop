import { describe, expect, it } from "vitest";
import { evaluate, options, totals, validate } from "../src/engine/engine";
import type { Student } from "../src/engine/types";
import { example } from "../src/example";
import { AWARDS } from "../src/rules";

const award = (id: string) => AWARDS.find((a) => a.id === id)!;
const run = (id: string, s: Student) => evaluate(award(id), s);
const drop = (...ids: string[]): Student =>
  ({ ...example, courses: example.courses.map((c) => ({ ...c, dropped: ids.includes(c.id) })) });
const text = (id: string, s: Student) => run(id, s).checks.map((c) => c.math).join(" ");

describe("the demo: withdrawing from a 4-credit lab", () => {
  const s = drop("chem");
  it("keeps federal aid at 70.9%", () => {
    expect(run("arizona-sap", s).status).toBe("safe");
    expect(text("arizona-sap", s)).toContain("39 completed of 55 attempted is 70.9%");
  });
  it("loses the Kansas State award by one credit", () => {
    expect(run("ksu-24", s).status).toBe("lost");
    expect(text("ksu-24", s)).toContain("= 23. That is 1 short");
  });
  it("puts the Mary Washington award at risk", () => expect(run("umw-merit", s).status).toBe("at_risk"));
  it("owes Bright Futures $858.16 but still has the credits to renew", () => {
    const r = run("bf-academic", s);
    expect(r).toMatchObject({ status: "pay_back", owed: 858.16 });
    expect(text("bf-academic", s)).toContain("12 + 9 = 21, and you would have 23");
  });
  it("leaves West Virginia 7 credits short, fixable in summer", () => {
    expect(run("wvu-30", s).status).toBe("at_risk");
    expect(run("wvu-30", s).checks[0].note).toContain("7 credits more by the end of summer");
  });
});

describe("other choices", () => {
  it("staying in everything is 78.2% and 27 credits", () => {
    expect(text("arizona-sap", drop())).toContain("78.2%");
    expect(text("ksu-24", drop())).toContain("= 27.");
    expect(run("bf-academic", drop()).status).toBe("safe");
  });
  it("a 3-credit course keeps the Kansas State award at exactly 24", () => {
    expect(run("ksu-24", drop("calc")).status).toBe("safe");
    expect(run("bf-academic", drop("calc")).owed).toBe(643.62);
  });
  it("failing the lab loses Bright Futures, while withdrawing only costs a repayment", () => {
    const failed = { ...drop(), courses: drop().courses.map((c) => c.id === "chem" ? { ...c, grade: "F" as const } : c) };
    expect(run("bf-academic", failed)).toMatchObject({ status: "lost", owed: 0 });
  });
  it("uses the lower Medallion rate", () => expect(run("bf-medallion", drop("chem")).owed).toBe(643.6));
  it("7 summer credits rescue West Virginia but not Kansas State", () => {
    const s = { ...drop("chem"), summerPlanned: 7 };
    expect(text("wvu-30", s)).toContain("= 30.");
    expect(run("wvu-30", s).checks[0].state).toBe("met");
    expect(run("ksu-24", s).status).toBe("lost");
  });
  it("lists one row for staying and two for each course", () => expect(options(example)).toHaveLength(11));
});

describe("GPA", () => {
  const only = (gpa: number, letterGpa = 3): Student =>
    ({ ...drop(), gpa, letterGpa, graded: 1e9, attempted: 2e9, completed: 1.9e9 });
  it("does not round 2.995 up to 3.0 at Kansas State", () => expect(run("ksu-24", only(2.995)).status).toBe("lost"));
  it("accepts exactly 3.0", () => expect(run("ksu-24", only(3)).status).toBe("safe"));
  it("moves Bright Futures 2.9 down a level, and loses it below 2.75", () => {
    expect(run("bf-academic", only(2.9)).status).toBe("at_risk");
    expect(run("bf-academic", only(2.7)).status).toBe("lost");
  });
  it("leaves withdrawn courses out of the GPA", () => {
    // 28 credits at 3.2, then 6 at B and 5 at A
    expect(totals(drop("chem")).gpa).toBeCloseTo((28 * 3.2 + 18 + 20) / 39, 10);
  });
  it("raises Mary Washington's minimum after 32 and 64 credits", () => {
    const label = (completed: number) => run("umw-merit", { ...drop(), completed, attempted: 100 }).checks[1].label;
    expect(label(17)).toContain("2.50"); // 32 after this term
    expect(label(18)).toContain("2.75");
    expect(label(50)).toContain("3.00");
  });
  it("cannot tell when the GPA is missing", () => {
    expect(run("arizona-sap", { ...drop(), gpa: null }).status).toBe("cannot_tell");
    expect(run("ksu-24", { ...drop(), letterGpa: null }).status).toBe("cannot_tell");
  });
});

describe("federal limits", () => {
  const rate = (completed: number, attempted: number): Student =>
    ({ ...drop(), completed: completed - 15, attempted: attempted - 15, lastEnrolled: 0, lastEarned: 0 });
  it("passes at 67% and warns below two-thirds", () => {
    expect(run("arizona-sap", rate(67, 100)).status).toBe("safe");
    expect(run("arizona-sap", rate(66, 100)).status).toBe("at_risk");
  });
  it("cannot tell between two-thirds and 67%", () => expect(run("arizona-sap", rate(40, 60)).status).toBe("cannot_tell"));
  it("a second miss suspends aid", () =>
    expect(run("arizona-sap", { ...rate(66, 100), onAidWarning: true }).status).toBe("lost"));
  it("suspends at once past 150% of the degree", () => {
    expect(run("arizona-sap", rate(170, 180)).status).toBe("safe");
    expect(run("arizona-sap", rate(170, 181)).status).toBe("lost");
  });
});

describe("the add/drop deadline", () => {
  it("owes nothing before it", () =>
    expect(run("bf-academic", { ...drop("chem"), timing: "before" })).toMatchObject({ status: "safe", owed: 0 }));
  it("cannot tell when the date is unknown and it matters", () => {
    const r = run("bf-academic", { ...drop("chem"), timing: "unknown" });
    expect(r.status).toBe("cannot_tell");
    expect(r.depends).toMatchObject({ before: { status: "safe" }, after: { owed: 858.16 } });
  });
  it("still answers when the date is unknown but doesn't matter", () =>
    expect(run("ksu-24", { ...drop("chem"), timing: "unknown" }).status).toBe("lost"));
});

describe("edges", () => {
  it("does not call leaving every course safe", () => {
    const r = run("arizona-sap", drop("chem", "calc", "psych", "writing", "seminar"));
    expect(r.status).not.toBe("safe");
    expect(r.checks.some((c) => c.label === "Leaving every course")).toBe(true);
  });
  it("flags moving off campus", () => expect(run("umw-merit", { ...drop(), movingOffCampus: true }).status).toBe("at_risk"));
  it("catches impossible input", () => {
    expect(validate(example)).toEqual([]);
    expect(validate({ ...example, completed: 50 })).toHaveLength(1);
    expect(validate({ ...example, attempted: NaN }).length).toBeGreaterThan(0);
    expect(validate({ ...example, gpa: 5 })).toHaveLength(1);
  });
  it("gives every award a source and a valid date", () => {
    for (const a of AWARDS) {
      expect(a.source).toMatch(/^https:\/\//);
      if (a.checkedOn !== null) expect(a.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(new Set(AWARDS.map((a) => a.id)).size).toBe(AWARDS.length);
  });
});
