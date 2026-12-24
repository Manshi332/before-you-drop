import { describe, expect, it } from "vitest";
import { compareLoans, validateLoan, type LoanInput } from "../src/loans/gradbuddy";

const input: LoanInput = { college: "Kansas State University", major: "Economics", state: "ks", degree: "bachelors",
  yearsLeft: 3, awardPerYear: 4000, allAidPerYear: 10000 };

/** A stand-in for GradBuddy. Borrowing falls by the aid it is sent. Invented numbers. */
function fake(calls: any[] = []) {
  return (async (_url: any, init: any) => {
    const { person } = JSON.parse(init.body);
    calls.push(person);
    const rows = person.scholarships ?? [{ name: "Estimated Financial Aid & Scholarships", amount: 9000, is_recurring: true }];
    const aid = rows.reduce((n: number, r: any) => n + r.amount, 0);
    return Response.json({ person: { scholarships: rows }, outcome: { kind: "plan" }, explanation: { title: "t", lead: "l" },
      result: { total_borrowed: 60000 - 3 * aid, total_cost: 80000 - 3 * aid }, lowest_fixed_payment: { monthly_payment: 300 },
      link: { url: "https://uat.gradbuddy.io/undergrad-planner?plan=x" } });
  }) as typeof fetch;
}
const reply = (status: number, body: unknown, headers = {}) =>
  (async () => new Response(JSON.stringify(body), { status, headers })) as unknown as typeof fetch;

describe("borrowing estimate", () => {
  it("compares two plans that differ only by the award", async () => {
    const calls: any[] = [];
    const r = await compareLoans(input, 48000, fake(calls));
    expect(calls).toHaveLength(2);
    expect(calls[0].scholarships.map((x: any) => x.amount)).toEqual([6000, 4000]);
    expect(calls[1].scholarships.map((x: any) => x.amount)).toEqual([6000]);
    expect(calls[0]).toMatchObject({ state: "KS", graduation_time: 3, family_income: 48000 });
    expect(r.withoutAward.borrowed! - r.withAward.borrowed!).toBe(12000);
  });
  it("sends GradBuddy's own estimate back in both plans", async () => {
    const calls: any[] = [];
    const r = await compareLoans({ ...input, allAidPerYear: null }, 48000, fake(calls));
    expect(calls[0].scholarships).toBeUndefined();
    expect(calls[1].scholarships.map((x: any) => x.amount)).toEqual([9000, 4000]);
    expect(calls[2].scholarships.map((x: any) => x.amount)).toEqual([9000]);
    expect(r.estimatedAid).toBe(9000);
  });
  it("sends an empty list, not a missing one, when the award is the only aid", async () => {
    const calls: any[] = [];
    await compareLoans({ ...input, allAidPerYear: 4000 }, 48000, fake(calls));
    expect(calls[1].scholarships).toEqual([]);
  });
  it("shows suggestions for an unknown college", async () => {
    await expect(compareLoans(input, 1, reply(400, { error: "Unknown college.", closest: ["Kansas State University", { name: "Kansas City" }] })))
      .rejects.toMatchObject({ message: "Unknown college.", suggestions: ["Kansas State University", "Kansas City"] });
  });
  it("explains busy, offline and unreadable answers", async () => {
    await expect(compareLoans(input, 1, reply(429, {}, { "retry-after": "20" }))).rejects.toThrow("in 20 seconds");
    await expect(compareLoans(input, 1, reply(503, {}))).rejects.toThrow("in a few minutes");
    await expect(compareLoans(input, 1, (async () => { throw new TypeError("x"); }) as any)).rejects.toThrow("Couldn't reach");
    await expect(compareLoans(input, 1, reply(200, { outcome: { kind: "plan" } }))).rejects.toThrow("couldn't read");
  });
  it("reports when no plan works, and ignores links to other sites", async () => {
    const r = await compareLoans(input, 1, reply(200, { outcome: { kind: "no-plan" }, explanation: { title: "Too much" }, link: { url: "https://evil.example/" } }));
    expect(r.withAward).toMatchObject({ works: false, title: "Too much", link: null });
  });
  it("still compares borrowing when a plan is over budget", async () => {
    const over = { outcome: { kind: "no-plan", borrowed_if_funded: { borrowed: 78165 } }, explanation: { title: "Over budget" } };
    expect((await compareLoans(input, 1, reply(200, over))).withoutAward).toMatchObject({ works: false, borrowed: 78165 });
  });
  it("rewrites developer wording for unknown colleges and majors", async () => {
    await expect(compareLoans(input, 1, reply(400, { error: 'person.college "X" is not a known college. Send its IPEDS id.' }))).rejects.toThrow("full official name");
    await expect(compareLoans(input, 1, reply(400, { error: "bad", field: "person.major" }))).rejects.toThrow("broader name");
  });
  it("checks the form first", () => {
    expect(validateLoan(input, 48000)).toEqual([]);
    expect(validateLoan({ ...input, state: "Kansas", allAidPerYear: 100 }, null)).toHaveLength(3);
  });
});
