/**
 * Asks GradBuddy's Plan API what losing an award would mean for borrowing.
 * Spec: https://plan.gradbuddy.io/openapi.yaml
 */
const URL_PLAN = "https://plan.gradbuddy.io/v1/plan";
const TIMEOUT_MS = 30_000;

export interface LoanInput {
  college: string;
  major: string;
  state: string;
  degree: "bachelors" | "associates";
  yearsLeft: number;
  awardPerYear: number | null;
  /** All grants and scholarships a year, this award included. Null means "estimate it". */
  allAidPerYear: number | null;
}
interface Row { name: string; amount: number; is_recurring: boolean }

export interface Plan {
  works: boolean;
  title: string;
  lead: string;
  /** With no workable plan, this is what the student would need to borrow. Null if not given. */
  borrowed: number | null;
  repaid: number;
  monthly: number | null;
  link: string | null;
}
export interface LoanResult { withAward: Plan; withoutAward: Plan; estimatedAid: number | null }

export class LoanError extends Error {
  constructor(message: string, public suggestions: string[] = []) { super(message); }
}

export function validateLoan(i: LoanInput, income: number | null): string[] {
  const e: string[] = [];
  if (!i.college.trim()) e.push("Enter your college.");
  if (!i.major.trim()) e.push("Enter your major.");
  if (!/^[A-Za-z]{2}$/.test(i.state.trim())) e.push("Enter your home state as two letters, such as KS.");
  if (income === null || !(income >= 0 && income <= 10_000_000)) e.push("Enter your family's yearly income.");
  if (i.awardPerYear === null || !(i.awardPerYear > 0)) e.push("Enter what the award pays each year.");
  if (i.allAidPerYear !== null && i.awardPerYear !== null && i.allAidPerYear < i.awardPerYear)
    e.push("All your aid can't be less than this one award.");
  if (!Number.isInteger(i.yearsLeft) || i.yearsLeft < 1 || i.yearsLeft > 6) e.push("Years left must be from 1 to 6.");
  return e;
}

async function post(person: Record<string, unknown>, doFetch: typeof fetch): Promise<any> {
  let res: Response;
  try {
    res = await doFetch(URL_PLAN, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ partner: "before-you-drop", person }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new LoanError("Couldn't reach GradBuddy. Check your connection. Some previews, including Claude artifacts, block outside services, so use the hosted site instead. Your aid results above are not affected.");
  }
  const body = await res.json().catch(() => null);
  if (res.status === 400) {
    const closest = Array.isArray(body?.closest) ? body.closest : [];
    // GradBuddy's own wording for these two is written for developers.
    const friendly = body?.field === "person.college" || /^person\.college\b/.test(body?.error)
      ? "GradBuddy doesn't know that college. Enter its full official name."
      : body?.field === "person.major" || /^person\.major\b/.test(body?.error)
      ? "GradBuddy doesn't list that major for this degree. Try a broader name, such as Economics." : null;
    throw new LoanError(friendly ?? (typeof body?.error === "string" ? body.error : "GradBuddy didn't accept those details."),
      closest.map((c: any) => (typeof c === "string" ? c : c?.name)).filter((c: unknown) => typeof c === "string").slice(0, 5));
  }
  if (res.status === 429 || res.status >= 500) {
    const wait = Number(res.headers.get("retry-after"));
    throw new LoanError(`GradBuddy is busy. Try again ${wait > 0 ? `in ${wait} seconds` : "in a few minutes"}.`);
  }
  if (!res.ok || !body) throw new LoanError("GradBuddy sent an answer this app couldn't read.");
  return body;
}

function readPlan(body: any): Plan {
  const works = body.outcome?.kind === "plan";
  const borrowed = body.result?.total_borrowed, repaid = body.result?.total_cost;
  if (works && !(Number.isFinite(borrowed) && Number.isFinite(repaid)))
    throw new LoanError("GradBuddy sent an answer this app couldn't read.");
  const needed = body.outcome?.borrowed_if_funded?.borrowed;
  const monthly = body.lowest_fixed_payment?.monthly_payment;
  const url = body.link?.url;
  return {
    works, borrowed: works ? borrowed : Number.isFinite(needed) ? needed : null, repaid: works ? repaid : 0,
    title: String(body.explanation?.title ?? ""), lead: String(body.explanation?.lead ?? ""),
    monthly: works && Number.isFinite(monthly) ? monthly : null,
    link: typeof url === "string" && /^https:\/\/([\w-]+\.)*gradbuddy\.io\//.test(url) ? url : null,
  };
}

export async function compareLoans(i: LoanInput, income: number, doFetch: typeof fetch = fetch): Promise<LoanResult> {
  const person = {
    college: i.college.trim(), major: i.major.trim(), state: i.state.trim().toUpperCase(),
    degree_type: i.degree, family_income: income, graduation_time: i.yearsLeft,
  };
  const award: Row = { name: "Award at risk", amount: i.awardPerYear!, is_recurring: true };
  let other: Row[];
  let estimatedAid: number | null = null;
  if (i.allAidPerYear !== null) {
    const rest = i.allAidPerYear - award.amount;
    other = rest > 0 ? [{ name: "Other grants and scholarships", amount: rest, is_recurring: true }] : [];
  } else {
    // GradBuddy's own grant estimate grows each year, but rows we send stay
    // flat. So read the estimate first, then send it back in BOTH plans.
    const first = await post(person, doFetch);
    const rows: unknown = first.person?.scholarships;
    other = (Array.isArray(rows) ? rows : []).map((r: any) => ({ name: String(r.name), amount: Number(r.amount), is_recurring: Boolean(r.is_recurring) }));
    if (other.some((r) => !Number.isFinite(r.amount))) throw new LoanError("GradBuddy sent an answer this app couldn't read.");
    estimatedAid = other.reduce((n, r) => n + r.amount, 0);
  }
  const [kept, lost] = await Promise.all([
    post({ ...person, scholarships: [...other, award] }, doFetch),
    post({ ...person, scholarships: other }, doFetch),
  ]);
  return { withAward: readPlan(kept), withoutAward: readPlan(lost), estimatedAid };
}
