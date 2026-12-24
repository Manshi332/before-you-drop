import { useState } from "react";
import { emptyCustom, validateCustom, type CustomInput } from "../rules/custom";
import { NumberField } from "./Fields";
import { Letter } from "./Letter";

export function CustomForm({ initial, onSave, onCancel }: {
  initial?: CustomInput; onSave: (c: CustomInput) => void; onCancel: () => void;
}) {
  const [c, setC] = useState(initial ?? emptyCustom());
  const [errors, setErrors] = useState<string[]>([]);
  // Boxes filled from a letter must be confirmed by the student before saving.
  const [read, setRead] = useState<Partial<CustomInput> | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const fill = (patch: Partial<CustomInput>) => {
    const empty = emptyCustom();
    const old = Object.fromEntries(Object.keys(read ?? {}).map((k) => [k, empty[k as keyof CustomInput]]));
    setErrors([]); setConfirmed(false); setRead(patch);
    setC((p) => ({ ...p, ...old, ...patch }));
  };
  const mustConfirm = read !== null && Object.keys(read).length > 0;
  const set = (patch: Partial<CustomInput>) => { setErrors([]); setC((p) => ({ ...p, ...patch })); };
  return (
    <form className="custom" noValidate onSubmit={(e) => {
      e.preventDefault();
      const found = [...validateCustom(c), ...(mustConfirm && !confirmed ? ["Compare the filled-in rules with your letter, then tick the box."] : [])];
      setErrors(found);
      if (!found.length) onSave({ ...c, id: c.id || `own-${Date.now()}` });
    }}>
      <h3>{initial ? "Edit your scholarship" : "Add your scholarship"}</h3>
      <Letter onRead={fill} />
      <h4>Your rules</h4>
      <p>Copy the numbers from your award letter. Leave a box empty if your letter has no such rule.</p>
      <div className="fields">
        <label className="field" htmlFor="own-name"><span>Scholarship name</span>
          <input id="own-name" value={c.name} maxLength={60} autoFocus onChange={(e) => set({ name: e.target.value })} /></label>
        <label className="field" htmlFor="own-college"><span>College or sponsor</span>
          <input id="own-college" value={c.college} maxLength={60} onChange={(e) => set({ college: e.target.value })} /></label>
        <NumberField id="own-year" label="Credits to pass each year" value={c.yearCredits} onChange={(n) => set({ yearCredits: n })} optional blank="No rule" />
        <label className="field" htmlFor="own-summer"><span>Do summer credits count?</span>
          <select id="own-summer" value={c.summerCounts} disabled={c.yearCredits === null} onChange={(e) => set({ summerCounts: e.target.value as CustomInput["summerCounts"] })}>
            <option value="unsure">Not sure</option><option value="yes">Yes</option><option value="no">No</option></select></label>
        <NumberField id="own-term" label="Credits to pass each term" value={c.termCredits} onChange={(n) => set({ termCredits: n })} optional blank="No rule" />
        <NumberField id="own-enrolled" label="Credits you must stay enrolled in" value={c.enrolledCredits} onChange={(n) => set({ enrolledCredits: n })} optional blank="No rule" help="Full-time is usually 12." />
        <NumberField id="own-gpa" label="Lowest GPA allowed" value={c.gpa} onChange={(n) => set({ gpa: n })} optional blank="No rule" step={0.01} max={4} />
        <label className="field" htmlFor="own-over"><span>Which GPA?</span>
          <select id="own-over" value={c.gpaOver} disabled={c.gpa === null} onChange={(e) => set({ gpaOver: e.target.value as CustomInput["gpaOver"] })}>
            <option value="all">Overall</option><option value="year">This year only</option></select></label>
        <NumberField id="own-repay" label="Dollars to repay per dropped credit" value={c.repayPerCredit} onChange={(n) => set({ repayPerCredit: n })} optional blank="No rule" step={0.01} />
        <label className="field" htmlFor="own-missed"><span>If you miss a rule</span>
          <select id="own-missed" value={c.ifMissed} onChange={(e) => set({ ifMissed: e.target.value as CustomInput["ifMissed"] })}>
            <option value="at_risk">Not sure, or it gets reviewed</option><option value="lost">You lose the award</option></select></label>
      </div>
      {mustConfirm && <div className="checks"><label><input type="checkbox" id="own-confirm" checked={confirmed} onChange={(e) => { setErrors([]); setConfirmed(e.target.checked); }} />I compared these rules with my award letter.</label></div>}
      {errors.length > 0 && <ul className="errors" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="buttons"><button type="submit">Save scholarship</button>
        <button type="button" className="quiet" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}
