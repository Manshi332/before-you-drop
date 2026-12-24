import type { Award, AwardResult, Check, CheckResult, Grade, Status, Student } from "./types";

const POINTS: Record<Grade, number> = {
  A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0,
};
/** Worst first. An award takes the worst outcome among its checks. */
const SEVERITY: Status[] = ["lost", "pay_back", "reduced", "at_risk", "cannot_tell", "safe"];
const TINY = 1e-9; // absorbs floating-point error in comparisons

type KnownTiming = "before" | "after";

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const cr = (n: number) => `${n} credit${n === 1 ? "" : "s"}`;

/** Every number the checks need, worked out once. */
export function totals(s: Student) {
  const kept = s.courses.filter((c) => !c.dropped);
  const dropped = s.courses.filter((c) => c.dropped);
  const passed = kept.filter((c) => c.grade !== "F");
  const keptCredits = sum(kept.map((c) => c.credits));
  const termPoints = sum(kept.map((c) => c.credits * POINTS[c.grade]));
  const average = (gpa: number | null, credits: number) => {
    if (gpa === null && credits > 0) return null;
    const all = credits + keptCredits;
    return all === 0 ? null : ((gpa ?? 0) * credits + termPoints) / all;
  };
  return {
    keptCredits,
    droppedCredits: sum(dropped.map((c) => c.credits)),
    earned: sum(passed.map((c) => c.credits)),
    /** Withdrawn courses carry no grade, so they stay out of both GPAs. */
    gpa: average(s.gpa, s.graded),
    yearGpa: average(s.lastGpa, s.lastEnrolled),
  };
}

/** Problems with the input that would make any answer meaningless. */
export function validate(s: Student): string[] {
  const e: string[] = [];
  const numbers = [s.attempted, s.completed, s.graded, s.lastEnrolled, s.lastEarned, s.summerPlanned];
  if (numbers.some((n) => !Number.isFinite(n) || n < 0)) e.push("Credits must be zero or more.");
  if (!(s.programCredits > 0)) e.push("Enter how many credits your degree needs.");
  if (s.completed > s.attempted) e.push("Completed credits can't be more than attempted credits.");
  if (s.graded > s.attempted) e.push("Graded credits can't be more than attempted credits.");
  if (s.lastEarned > s.lastEnrolled) e.push("Last term's passed credits can't be more than its enrolled credits.");
  if (s.lastEnrolled > s.attempted) e.push("Attempted credits should include last term's credits.");
  if (s.pellTerm !== null && !(s.pellTerm >= 0)) e.push("Your Pell amount must be zero or more.");
  for (const g of [s.gpa, s.lastGpa, s.letterGpa])
    if (g !== null && !(g >= 0 && g <= 4)) e.push("GPAs must be between 0 and 4.");
  if (s.courses.length === 0) e.push("Add at least one course.");
  if (s.courses.some((c) => !(c.credits > 0))) e.push("Every course needs at least some credits.");
  return [...new Set(e)];
}

function runCheck(check: Check, s: Student, timing: KnownTiming): CheckResult {
  const t = totals(s);
  type Meter = CheckResult["meter"];
  const met = (label: string, math: string, note?: string, meter?: Meter): CheckResult =>
    ({ label, math, note, meter, state: "met", outcome: "safe", owed: 0 });
  const unknown = (label: string, math: string): CheckResult =>
    ({ label, math, state: "unknown", outcome: "cannot_tell", owed: 0 });
  const missed = (label: string, math: string, extra = "", meter?: Meter): CheckResult => {
    const c = check as Extract<Check, { ifMissed: Status }>;
    const second = s.onAidWarning ? c.ifAlreadyWarned : undefined;
    return { label, math, meter, note: [second?.note ?? c.missedNote, extra].filter(Boolean).join(" "),
      state: "missed", outcome: second?.outcome ?? c.ifMissed, owed: 0 };
  };

  // Attempted credits. A withdrawal counts as attempted. An early drop might
  // not, and the policy doesn't say, so work it out both ways.
  const high = s.attempted + t.keptCredits + t.droppedCredits;
  const low = s.attempted + t.keptCredits;
  const attemptedOptions = timing === "before" && t.droppedCredits > 0 ? [low, high] : [high];
  const unclearDrop = "The policy doesn't say whether a drop before the deadline counts as attempted, and here it matters.";

  switch (check.type) {
    case "completion_rate": {
      const label = `Complete ${Math.round(check.min * 100)}% of attempted credits`;
      const done = s.completed + t.earned;
      const verdicts = attemptedOptions.map((a) => {
        const rate = a === 0 ? 1 : done / a;
        return rate + TINY >= check.min ? "met" : rate + TINY >= check.unclearFrom ? "close" : "missed";
      });
      const a = attemptedOptions[attemptedOptions.length - 1];
      const math = `${done} completed of ${a} attempted is ${a ? ((done / a) * 100).toFixed(1) : "100"}%.`;
      if (new Set(verdicts).size > 1) return unknown(label, unclearDrop);
      if (verdicts[0] === "close")
        return unknown(label, `${math} The policy says both 67% and two-thirds, and this falls between them.`);
      const meter: Meter = { have: a ? (done / a) * 100 : 100, need: check.min * 100, unit: "%" };
      return verdicts[0] === "met" ? met(label, math, undefined, meter) : missed(label, math, "", meter);
    }
    case "max_attempted": {
      const limit = check.timesProgram * s.programCredits;
      const label = `Stay within ${limit} attempted credits`;
      const verdicts = attemptedOptions.map((a) => a <= limit + TINY);
      const a = attemptedOptions[attemptedOptions.length - 1];
      if (new Set(verdicts).size > 1) return unknown(label, unclearDrop);
      const math = `${a} attempted by the end of this term.`;
      return verdicts[0] ? met(label, math) : missed(label, math);
    }
    case "gpa": {
      const min = check.min === "award_letter" ? s.letterGpa : check.min;
      if (min === null) return unknown("GPA minimum in your award letter", "Add the GPA minimum from your letter.");
      const label = `${check.over === "year" ? "This year's" : "Overall"} GPA of ${min.toFixed(2)}`;
      const raw = check.over === "year" ? t.yearGpa : t.gpa;
      if (raw === null) return unknown(label, "Add your GPA to check this.");
      const p = 10 ** (check.roundTo ?? 0);
      const gpa = check.roundTo ? Math.round(raw * p + TINY) / p : raw;
      const math = `Projected ${gpa.toFixed(3)}, using the grades you expect.`;
      const meter: Meter = { have: gpa, need: min, unit: "GPA" };
      return gpa + TINY >= min ? met(label, math, undefined, meter) : missed(label, math, "", meter);
    }
    case "gpa_by_credits": {
      const earned = s.completed + t.earned;
      const min = check.bands.find((b) => earned <= b.upTo)!.min;
      const label = `This year's GPA of ${min.toFixed(2)}`;
      if (t.yearGpa === null) return unknown(label, "Add last term's GPA to check this.");
      const math = `Projected ${t.yearGpa.toFixed(3)}. The minimum is ${min.toFixed(2)} at ${earned} earned credits.`;
      const meter: Meter = { have: t.yearGpa, need: min, unit: "GPA" };
      return t.yearGpa + TINY >= min ? met(label, math, undefined, meter) : missed(label, math, "", meter);
    }
    case "credits_per_year": {
      const label = `Earn ${check.min} credits this year`;
      const base = s.lastEarned + t.earned;
      const withSummer = base + (check.summerCounts === true ? s.summerPlanned : 0);
      const parts = `${s.lastEarned} last term + ${t.earned} this term`;
      const math = check.summerCounts === true && s.summerPlanned > 0
        ? `${parts} + ${s.summerPlanned} planned for summer = ${withSummer}.` : `${parts} = ${base}.`;
      const meter: Meter = { have: withSummer, need: check.min, unit: "credits" };
      if (withSummer >= check.min)
        return met(label, math, base < check.min ? "This depends on passing your summer credits." : undefined, meter);
      const short = check.min - withSummer;
      return missed(label, `${math} That is ${short} short.`,
        check.summerCounts === true ? `${cr(short)} more by the end of summer would fix it.`
        : check.summerCounts === "not_stated" ? "It isn't clear whether summer credits could make up the gap." : "", meter);
    }
    case "credits_this_term": {
      const label = `Pass ${check.min} credits this term`;
      const math = `You would pass ${t.earned}.`;
      const meter: Meter = { have: t.earned, need: check.min, unit: "credits" };
      return t.earned >= check.min ? met(label, math, undefined, meter) : missed(label, math, "", meter);
    }
    case "credits_by_enrolment": {
      const need = (h: number) => check.tiers.find((x) => h >= x.from)?.need ?? null;
      const a = need(s.lastEnrolled), b = need(t.keptCredits);
      if (a === null || b === null)
        return unknown("Earn enough credits to renew", "The page gives no renewal target below 6 credits in a term.");
      const have = s.lastEarned + t.earned;
      const math = `The target is ${a} + ${b} = ${a + b}, and you would have ${have}.`;
      const meter: Meter = { have, need: a + b, unit: "credits" };
      const label = `Earn ${a + b} credits to renew`;
      return have >= a + b ? met(label, math, undefined, meter) : missed(label, math, "", meter);
    }
    case "full_time_to_be_paid": {
      const label = `Be enrolled in ${check.min} credits to be paid`;
      if (t.keptCredits >= check.min) return met(label, `You would have ${t.keptCredits}.`);
      if (timing === "before") return missed(label, `You would have ${t.keptCredits}.`);
      return unknown(label, `You would have ${t.keptCredits}. The page doesn't say what happens to money already paid this term.`);
    }
    case "stay_enrolled": {
      const label = `Stay enrolled in ${check.min} credits`;
      const math = `You would have ${t.keptCredits}.`;
      if (t.keptCredits >= check.min) return met(label, math);
      return missed(label, math, timing === "after" && t.droppedCredits > 0 ? "Ask whether a withdrawal after the deadline counts against this." : "");
    }
    case "stays_on_campus":
      return s.movingOffCampus ? missed("Keep your housing status", "You said you are moving off campus.")
        : met("Keep your housing status", "No housing change entered.");
    case "pell_intensity": {
      const label = "Pell payment for this term";
      // Federal rule: credits over full-time, rounded to a whole percent, at most 100.
      const intensity = (credits: number) => Math.min(100, Math.round((credits / check.fullTime) * 100));
      const before = intensity(t.keptCredits + t.droppedCredits), after = intensity(t.keptCredits);
      if (before === after) return met(label, `Your credits still pay ${after}% of a full-time grant.`);
      if (t.keptCredits === 0) return unknown(label, "Leaving every course has separate rules about returning Pell money.");
      if (s.pellDatePassed === "yes")
        return met(label, `You would have ${cr(t.keptCredits)}, but the recalculation date has passed.`,
          "This holds only if you attended every class at least once. If you never started one, the grant is cut and you may owe money.");
      if (s.pellTerm === null)
        return unknown(label, `It could fall from ${before}% to ${after}% of a full-time grant. Add your Pell amount to see the dollars.`);
      const less = Math.round(s.pellTerm * (before - after)) / 100;
      const math = `${cr(t.keptCredits)} of ${check.fullTime} pays ${after}% instead of ${before}%. That is about ${money(less)} less this term.`;
      if (s.pellDatePassed === "unknown")
        return unknown(label, `If your college's Pell recalculation date hasn't passed: ${math} If it has, nothing changes.`);
      return { label, math, state: "missed", outcome: "reduced", owed: 0, less,
        note: "Your college recalculates Pell up to its own cut-off date. If the money was already paid, you may have to return the difference." };
    }
    case "repay_dropped": {
      const label = "Repay credits dropped after the deadline";
      if (t.droppedCredits === 0) return met(label, "No dropped credits.");
      if (timing === "before") return met(label, "Dropping before the deadline means nothing to repay.");
      const owed = Math.round(t.droppedCredits * check.perCredit * 100) / 100;
      return { label, state: "missed", outcome: "pay_back", owed,
        math: `${cr(t.droppedCredits)} × ${money(check.perCredit)} = ${money(owed)}.`,
        note: "You must repay this before the award can renew. Ask whether an exception is possible for illness or emergency." };
    }
  }
}

function evaluateAt(award: Award, s: Student, timing: KnownTiming): AwardResult {
  const checks = award.checks.map((c) => runCheck(c, s, timing));
  if (s.courses.length > 0 && s.courses.every((c) => c.dropped))
    checks.push({ label: "Leaving every course", state: "unknown", outcome: "cannot_tell", owed: 0,
      math: "Withdrawing from the whole term has separate refund rules that this app doesn't cover." });
  const status = SEVERITY.find((x) => checks.some((c) => c.outcome === x)) ?? "safe";
  return { award, status, checks, owed: sum(checks.map((c) => c.owed)), less: sum(checks.map((c) => c.less ?? 0)) };
}

/** Check one award. If the deadline is unknown, only answer when both cases agree. */
export function evaluate(award: Award, s: Student): AwardResult {
  if (s.timing !== "unknown") return evaluateAt(award, s, s.timing);
  const before = evaluateAt(award, s, "before");
  const after = evaluateAt(award, s, "after");
  if (before.status === after.status && before.owed === after.owed) return after;
  return { ...after, status: "cannot_tell", owed: 0, less: 0, depends: { before, after } };
}

export interface Option { label: string; student: Student; courseId?: string; kind: "keep" | "drop" | "fail" | "pair" }

/** Stay in everything, drop one course, stay and fail it, and optionally drop any two. */
export function options(s: Student, pairs = false): Option[] {
  const all = s.courses.map((c) => ({ ...c, dropped: false }));
  const change = (id: string, patch: Partial<Student["courses"][number]>) =>
    ({ ...s, courses: all.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  return [
    { label: "Stay in everything", student: { ...s, courses: all }, kind: "keep" },
    ...all.flatMap((c): Option[] => [
      { label: `Drop ${c.name}`, student: change(c.id, { dropped: true }), courseId: c.id, kind: "drop" },
      { label: `Stay in ${c.name} and fail`, student: change(c.id, { grade: "F" }), courseId: c.id, kind: "fail" },
    ]),
    ...(pairs ? all.flatMap((a, i) => all.slice(i + 1).map((b): Option => ({
      label: `Drop ${a.name} and ${b.name}`, kind: "pair", courseId: `${a.id}+${b.id}`,
      student: { ...s, courses: all.map((c) => ({ ...c, dropped: c.id === a.id || c.id === b.id })) },
    }))) : []),
  ];
}
