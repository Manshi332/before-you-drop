import { describe, expect, it } from "vitest";
import { evaluate } from "../src/engine/engine";
import { example } from "../src/example";
import { customAward, emptyCustom } from "../src/rules/custom";
import { readLetter } from "../src/rules/letter";

const patch = (t: string) => readLetter(t).patch;

describe("reading an award letter", () => {
  it("finds credits, GPA, enrolment and what happens if you miss a rule", () => {
    const r = readLetter("You must complete at least 24 credits each academic year and keep a cumulative GPA of 3.0. You must stay enrolled in 12 credits each semester. If you miss a rule you will lose the award.");
    expect(r.patch).toEqual({ yearCredits: 24, gpa: 3, gpaOver: "all", enrolledCredits: 12, ifMissed: "lost" });
    expect(r.found[0].sentence).toContain("at least 24 credits");
  });
  it("gives the same answer as typing the rules in", () => {
    const read = { ...emptyCustom(), id: "a", name: "A", ...patch("Earn 24 credits per year or the award is cancelled.") };
    expect(evaluate(customAward(read), example)).toMatchObject({ status: "lost" });
  });
  it.each([
    ["Students must earn thirty (30) credit hours per academic year.", { yearCredits: 30 }],
    ["Pass a minimum of twelve credits every semester.", { termCredits: 12 }],
    ["Enroll in and complete 15 credit hours each term.", { termCredits: 15, enrolledCredits: 15 }],
    ["Earn 24 credits across the fall and spring semesters combined.", { yearCredits: 24 }],
    ["If you complete fewer than 24 credits in a year, your scholarship will not be renewed.", { yearCredits: 24, ifMissed: "lost" }],
    ["Maintain a 2.75 cumulative grade point average on a 4.0 scale.", { gpa: 2.75, gpaOver: "all" }],
    ["Keep a yearly GPA of at least 2.5.", { gpa: 2.5, gpaOver: "year" }],
    ["You must repay $214.54 per credit for each course you drop.", { repayPerCredit: 214.54 }],
    ["Complete 30 credits per year, including summer.", { yearCredits: 30, summerCounts: "yes" }],
    ["Complete 24 credits per year. Summer credits do not count.", { yearCredits: 24, summerCounts: "no" }],
  ])("reads: %s", (text, expected) => expect(patch(text)).toEqual(expected));
  it.each([
    ["You must be registered for at least 12 units each quarter and pass 36 units annually.", { enrolledCredits: 12, yearCredits: 36 }],
    ["You must be enrolled in 12 or more credits each semester.", { enrolledCredits: 12 }],
    ["Students taking 15 credits per semester finish on time. Only 12 credits per semester must be passed.", { termCredits: 12 }],
    ["If you drop below 12 credits in any semester, you must repay $95 for each dropped credit hour.", { enrolledCredits: 12, repayPerCredit: 95 }],
    ["You will not lose your award if you earn 24 credits per year.", { yearCredits: 24 }],
  ])("matches each number to its own verb: %s", (text, expected) => expect(patch(text)).toEqual(expected));
  it.each([
    ["The student earns 30 hours each year.", "credit hours"],
    ["Students may enroll in 6 credits per semester with approval.", "optional"],
    ["Must earn 3 credits of research per semester.", "certain courses"],
    ["First-year students need 24 credits per year; after that, 30 credits per year.", "different answers"],
    ["You must keep a semester GPA of 2.0.", "one term"],
  ])("reports instead of guessing: %s", (text, why) => {
    const r = readLetter(text);
    expect(r.patch).toEqual({});
    expect(r.unclear.join()).toContain(why);
  });
  it("joins sentences that a PDF broke across lines", () =>
    expect(patch("To keep this award every recipient must successfully complete\n24 credits in each academic year.")).toEqual({ yearCredits: 24 }));

  it("leaves a box empty when the letter gives two different numbers", () => {
    const r = readLetter("Complete 24 credits per year. Second-year students complete 30 credits per year.");
    expect(r.patch.yearCredits).toBeUndefined();
    expect(r.unclear.join()).toContain("24 and 30");
  });
  it("asks when the letter doesn't say year or term, or pass or enrol", () => {
    expect(readLetter("You must complete 24 credits.")).toMatchObject({ patch: {}, unclear: [expect.stringContaining("year or a term")] });
    expect(readLetter("12 credits per semester are required.")).toMatchObject({ patch: {}, unclear: [expect.stringContaining("only stay enrolled")] });
  });
  it("does not turn full-time into a number by itself", () => {
    const r = readLetter("Recipients must remain full-time students.");
    expect(r.patch).toEqual({});
    expect(r.unclear.join()).toContain("usually 12");
  });
  it.each([
    "You need 120 credits to graduate.", "Take no more than 18 credits per semester.", "Complete 20 hours of community service each year.",
    "This award pays $250 per credit each semester.", "You were chosen for your 3.8 high school GPA.", "The award is $4,000 per year for 4 years.",
    "Reply by May 24, 2027.", "Pass 67% of attempted credits each year.", "",
  ])("finds no rule in: %s", (text) => expect(patch(text)).toEqual({}));
  it("ignores a graduation target beside the real rule", () =>
    expect(patch("You need 24 credits per year to renew, but 30 credits per year to graduate on time.").yearCredits).toBe(24));
  it("does not choose when the letter mentions both probation and losing the award", () => {
    const r = readLetter("If you miss a rule you go on probation. After a second miss you lose the award.");
    expect(r.patch.ifMissed).toBeUndefined();
    expect(r.unclear.join()).toContain("probation");
  });
  it("names rules the app can't check", () =>
    expect(readLetter("Complete 10 hours of community service and file the FAFSA.").notChecked).toEqual(["community service", "the FAFSA form"]));
});
