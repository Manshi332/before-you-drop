import { useEffect, useRef, useState } from "react";
import { compareLoans, LoanError, validateLoan, type LoanInput, type LoanResult, type Plan } from "../loans/gradbuddy";
import { NumberField } from "./Fields";

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function PlanCard({ heading, plan }: { heading: string; plan: Plan }) {
  return (
    <div className="plan">
      <h3>{heading}</h3>
      {plan.works ? (
        <dl>
          <div><dt>Borrow</dt><dd>{usd(plan.borrowed!)}</dd></div>
          <div><dt>Repay in total</dt><dd>{usd(plan.repaid)}</dd></div>
          {plan.monthly !== null && <div><dt>Lowest fixed payment</dt><dd>{usd(plan.monthly)} a month</dd></div>}
        </dl>
      ) : <p><strong>No workable plan found.</strong> {plan.title}. {plan.lead}</p>}
      {plan.link && <a href={plan.link} target="_blank" rel="noreferrer">Open this plan on GradBuddy</a>}
    </div>
  );
}

export function Loans({ value, onChange }: { value: LoanInput; onChange: (v: LoanInput) => void }) {
  // Income is kept out of saved state on purpose.
  const [income, setIncome] = useState<number | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [suggest, setSuggest] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LoanResult | null>(null);
  const run = useRef(0);
  const set = (patch: Partial<LoanInput>) => onChange({ ...value, ...patch });

  // An answer only belongs to the details that produced it.
  useEffect(() => { run.current++; setResult(null); setBusy(false); setSuggest([]); setErrors([]); }, [value, income]);

  const submit = async () => {
    const found = [...validateLoan(value, income), ...(agreed ? [] : ["Tick the box to confirm your age or a parent's agreement."])];
    setErrors(found); setSuggest([]); setResult(null);
    if (found.length) return;
    const mine = ++run.current;
    setBusy(true);
    try {
      const r = await compareLoans(value, income!);
      if (mine === run.current) setResult(r);
    } catch (e) {
      if (mine !== run.current) return;
      setErrors([e instanceof LoanError ? e.message : "Something went wrong with the estimate."]);
      if (e instanceof LoanError) setSuggest(e.suggestions);
    }
    if (mine === run.current) setBusy(false);
  };

  const both = result && result.withAward.works && result.withoutAward.works;
  const more = result && result.withAward.borrowed !== null && result.withoutAward.borrowed !== null
    ? result.withoutAward.borrowed - result.withAward.borrowed : null;
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <div className="fields">
        <label className="field" htmlFor="loan-college"><span>College</span>
          <input id="loan-college" value={value.college} maxLength={120} placeholder="e.g. Kansas State University" onChange={(e) => set({ college: e.target.value })} /></label>
        <label className="field" htmlFor="loan-major"><span>Major</span>
          <input id="loan-major" value={value.major} maxLength={120} placeholder="e.g. Economics" onChange={(e) => set({ major: e.target.value })} /></label>
        <label className="field" htmlFor="loan-state"><span>Home state</span>
          <input id="loan-state" value={value.state} maxLength={2} placeholder="e.g. KS" autoCapitalize="characters" onChange={(e) => set({ state: e.target.value })} /></label>
        <label className="field" htmlFor="loan-degree"><span>Degree</span>
          <select id="loan-degree" value={value.degree} onChange={(e) => set({ degree: e.target.value as LoanInput["degree"] })}>
            <option value="bachelors">Bachelor's</option><option value="associates">Associate</option></select></label>
        <NumberField id="loan-years" label="Years of college left" value={value.yearsLeft} onChange={(n) => set({ yearsLeft: n ?? 0 })} max={6} />
        <NumberField id="loan-award" label="The award pays, per year ($)" value={value.awardPerYear} onChange={(n) => set({ awardPerYear: n })} optional blank="e.g. 4000" />
        <NumberField id="loan-all" label="All grants and scholarships, per year ($)" value={value.allAidPerYear} onChange={(n) => set({ allAidPerYear: n })} optional help="Include this award. Leave empty to use GradBuddy's estimate." />
        <NumberField id="loan-income" label="Family income, per year ($)" value={income} onChange={setIncome} optional blank="e.g. 48000" help="Sent to GradBuddy, not saved here." />
      </div>
      <p><small>Pressing the button sends these eight details to GradBuddy, a separate service. Your courses and grades are not sent.</small></p>
      <div className="checks"><label><input type="checkbox" id="loan-agree" checked={agreed} onChange={(e) => { setErrors([]); setAgreed(e.target.checked); }} />I am 18 or older, or a parent or guardian agrees to me sending this.</label></div>
      <div className="buttons"><button type="submit" disabled={busy}>{busy ? "Asking GradBuddy…" : "Estimate the borrowing"}</button></div>
      <div aria-live="polite">
        {errors.length > 0 && <ul className="errors">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        {suggest.length > 0 && <p>Closest matches: {suggest.join(", ")}.</p>}
        {result && (
          <div className="loan-result">
            <p className="owed">{more !== null
              ? `${more >= 1 ? `Without the award, you would need to borrow about ${usd(more)} more.` : "Losing the award would not raise your borrowing in this estimate."}${
                both ? "" : result.withAward.works ? " GradBuddy found no workable way to repay that." : " GradBuddy found no workable plan, even with the award."}`
              : result.withAward.works ? "Without the award, GradBuddy found no workable plan." : "GradBuddy found no workable plan, even with the award."}</p>
            <div className="plans"><PlanCard heading="Keeping the award" plan={result.withAward} /><PlanCard heading="Losing it" plan={result.withoutAward} /></div>
            <p><small>
              {result.estimatedAid !== null && `Uses GradBuddy's estimate of ${usd(result.estimatedAid)} a year in other grants, which may already include awards like yours. `}
              This assumes you lose the award for all the years you have left, and that your family and job pay nothing towards costs. It leaves out loans you already have. Figures are GradBuddy's estimates for planning, not financial advice.</small></p>
          </div>
        )}
      </div>
    </form>
  );
}
