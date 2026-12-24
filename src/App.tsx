import { useEffect, useMemo, useState } from "react";
import { evaluate, money, validate } from "./engine/engine";
import type { Student } from "./engine/types";
import { blank } from "./example";
import { AWARDS } from "./rules";
import { customAward, type CustomInput } from "./rules/custom";
import { Appeal } from "./ui/Appeal";
import { Compare } from "./ui/Compare";
import { CustomForm } from "./ui/CustomForm";
import { NumberField } from "./ui/Fields";
import { Glossary } from "./ui/Glossary";
import { Loans } from "./ui/Loans";
import { aidOfficeMessage } from "./ui/message";
import { Results } from "./ui/Results";
import { Slip } from "./ui/Slip";
import { blankLoan, exampleLoan, exampleState, forget, load, save, type Saved } from "./ui/storage";

export function App() {
  const [state, setState] = useState<Saved>(load);
  const [copied, setCopied] = useState("");
  const [editing, setEditing] = useState<"new" | CustomInput | null>(null);
  const { student, held, custom } = state;
  const allAwards = useMemo(() => [...custom.map(customAward), ...AWARDS], [custom]);
  const saveCustom = (c: CustomInput) => {
    setState((p) => ({ ...p, isExample: false, held: [...new Set([...p.held, c.id])],
      custom: p.custom.some((x) => x.id === c.id) ? p.custom.map((x) => (x.id === c.id ? c : x)) : [...p.custom, c] }));
    setEditing(null);
  };
  useEffect(() => save(state), [state]);

  const update = (s: Student) => { setCopied(""); setState((p) => ({ ...p, student: s, isExample: false })); };
  const field = <K extends keyof Student>(k: K) => (v: Student[K] | null) => update({ ...student, [k]: v } as Student);
  const toggle = (id: string) => setState((p) => ({ ...p, isExample: false,
    held: p.held.includes(id) ? p.held.filter((x) => x !== id) : [...p.held, id] }));

  const errors = useMemo(() => validate(student), [student]);
  const awards = allAwards.filter((a) => held.includes(a.id));
  const results = errors.length ? [] : awards.map((a) => evaluate(a, student));
  const dropped = student.courses.filter((c) => c.dropped);
  const hurt = results.filter((r) => r.status !== "safe").length;
  const owed = results.reduce((n, r) => n + r.owed, 0);
  const credits = (list: Student["courses"]) => list.reduce((n, c) => n + c.credits, 0);
  const all = credits(student.courses), kept = all - credits(dropped);
  const belowFull = !errors.length && all >= 12 && kept < 12;
  const appealable = results.filter((r) => r.status === "lost" || r.status === "at_risk");
  const message = aidOfficeMessage(student, results);

  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied("Copied."); }
    catch { setCopied("Copying is blocked here. Select the text and copy it."); }
  };

  return (
    <>
      <nav className="bar" aria-label="Sections">
        <div className="wrap">
          <a className="brand" href="#top">Before You Drop</a>
          <ul>
            <li><a href="#aid">Your aid</a></li>
            <li><a href="#you">Your record</a></li>
            {!errors.length && awards.length > 0 && <li><a href="#cmp">Compare</a></li>}
            <li><a href="#loan">Borrowing</a></li>
            {message && !errors.length && <li><a href="#ask">Ask</a></li>}
            {appealable.length > 0 && <li><a href="#appeal">Appeal</a></li>}
          </ul>
        </div>
      </nav>
      <header className="band top" id="top">
        <div className="wrap">
          <h1>Dropping a course can cost you aid</h1>
          <p className="lead">Press Drop on a course to see what each of your awards would do.</p>
          <div className="work">
            <Slip student={student} onChange={update} />
            <section className="outcome" aria-labelledby="out-h">
              <h2 id="out-h" aria-live="polite">
                {errors.length ? "Fix these details first"
                  : awards.length === 0 ? "Choose your aid below"
                  : `${dropped.length ? `Without ${dropped.map((c) => c.name).join(" and ")}` : "Staying in everything"}, ${
                      hurt === 0 ? "nothing changes for the worse"
                      : `${hurt} of ${results.length} ${results.length === 1 ? "award needs" : "awards need"} attention`}`}
              </h2>
              {errors.length > 0 && <ul className="errors" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
              {owed > 0 && <p className="owed">You would owe {money(owed)} now.</p>}
              {belowFull && <p className="alert"><strong>You would fall below 12 credits, which is usually full-time.</strong> On an F‑1 or J‑1 visa, get approval from your international office before you drop. Athletes and students in campus housing should ask about their own rules.</p>}
              <Results results={results} />
              {results.length > 0 && <p className="remind">These are estimates, not an official decision. Talk to your aid office before you drop.</p>}
            </section>
          </div>
          {state.isExample && <p className="sample">Example: an invented student, checked against real rules from five places plus the Pell Grant to show how they differ. Nobody would hold all of these. Edit anything to make it yours.</p>}
        </div>
      </header>

      <main>
        <section className="band" id="aid" aria-labelledby="aid-h">
          <div className="wrap split">
            <div className="head">
              <h2 id="aid-h">Which aid do you have?</h2>
              <p>Tick everything you receive. Each award is checked against its own rules.</p>
            </div>
            <div>
            <ul className="awards">
              {allAwards.map((a) => (
                <li key={a.id}><label htmlFor={`award-${a.id}`}>
                  <input type="checkbox" id={`award-${a.id}`} checked={held.includes(a.id)} onChange={() => toggle(a.id)} />
                  <span><strong>{a.name}</strong>{a.college}<small>{a.summary}</small></span></label>
                  {custom.filter((c) => c.id === a.id).map((c) => (
                    <div className="own" key={c.id}>
                      <button type="button" className="quiet" onClick={() => setEditing(c)}>Edit<span className="sr"> {c.name}</span></button>
                      <button type="button" className="quiet" onClick={() => { setEditing(null); setState((p) => ({ ...p, custom: p.custom.filter((x) => x.id !== c.id), held: p.held.filter((x) => x !== c.id) })); }}>Delete<span className="sr"> {c.name}</span></button>
                    </div>
                  ))}</li>
              ))}
            </ul>
            {editing
              ? <CustomForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? undefined : editing} onSave={saveCustom} onCancel={() => setEditing(null)} />
              : <div className="buttons"><button type="button" id="add-own" onClick={() => setEditing("new")}>Add my own scholarship</button><span>Not listed? Enter the rules from your award letter.</span></div>}
            </div>
          </div>
        </section>

        <section className="band tint" id="you" aria-labelledby="you-h">
          <div className="wrap split">
            <div className="head">
            <h2 id="you-h">Your record so far</h2>
            <p>Use your transcript. Leave a GPA empty if you don't know it, and the app will tell you what it can't check.</p>
            </div>
            <div>
            <Glossary />
            <h3>Before this term</h3>
            <div className="fields">
              <NumberField id="attempted" label="Credits attempted before this term" value={student.attempted} onChange={field("attempted")} />
              <NumberField id="completed" label="Credits completed before this term" value={student.completed} onChange={field("completed")} />
              <NumberField id="graded" label="Credits with an A to F grade" value={student.graded} onChange={field("graded")} help="Leave out withdrawals and pass/fail courses." />
              <NumberField id="gpa" label="Overall GPA" value={student.gpa} onChange={field("gpa")} optional step={0.001} max={4} />
            </div>
            <h3>Last term</h3>
            <div className="fields">
              <NumberField id="lastEnrolled" label="Credits enrolled last term" value={student.lastEnrolled} onChange={field("lastEnrolled")} help="Enter 0 if this is the first term of the year." />
              <NumberField id="lastEarned" label="Credits passed last term" value={student.lastEarned} onChange={field("lastEarned")} />
              <NumberField id="lastGpa" label="GPA last term" value={student.lastGpa} onChange={field("lastGpa")} optional step={0.001} max={4} />
            </div>
            <h3>Your degree and awards</h3>
            <div className="fields">
              <NumberField id="programCredits" label="Credits your degree needs" value={student.programCredits} onChange={field("programCredits")} />
              <NumberField id="summerPlanned" label="Credits planned for summer" value={student.summerPlanned} onChange={field("summerPlanned")} />
              {held.includes("ksu-24") && <NumberField id="letterGpa" label="GPA in your Kansas State award letter" value={student.letterGpa} onChange={field("letterGpa")} optional step={0.01} max={4} />}
              {held.includes("pell") && <>
                <NumberField id="pellTerm" label="Pell for this term at full-time ($)" value={student.pellTerm} onChange={field("pellTerm")} optional step={0.01} help="Half of your yearly Pell if you have two terms. The 2026–27 yearly maximum is $7,395." />
                <label className="field" htmlFor="pellDate"><span>Has the Pell recalculation date passed?</span>
                  <select id="pellDate" value={student.pellDatePassed} onChange={(e) => update({ ...student, pellDatePassed: e.target.value as Student["pellDatePassed"] })}>
                    <option value="unknown">Not sure</option><option value="no">No</option><option value="yes">Yes</option></select>
                  <small>Your aid office sets this. It can differ from the add/drop deadline.</small></label></>}
            </div>
            <div className="checks">
              {held.includes("arizona-sap") && <label><input type="checkbox" id="warned" checked={student.onAidWarning} onChange={(e) => update({ ...student, onAidWarning: e.target.checked })} />I am already on a financial aid warning</label>}
              {held.includes("umw-merit") && <label><input type="checkbox" id="moving" checked={student.movingOffCampus} onChange={(e) => update({ ...student, movingOffCampus: e.target.checked })} />I am also moving off campus</label>}
            </div>
            <div className="buttons">
              <button type="button" onClick={() => { setCopied(""); setState((p) => ({ ...exampleState(), custom: p.custom, loan: p.loan.college ? p.loan : exampleLoan })); }}>Load the example</button>
              <button type="button" className="quiet" onClick={() => { forget(); setCopied(""); setEditing(null); setState({ student: structuredClone(blank), held: ["arizona-sap"], isExample: false, custom: [], loan: blankLoan }); }}>Clear and start mine</button>
            </div>
            <p><small>Your courses, grades and awards stay in this browser. Only the borrowing estimate below sends anything, and only when you press its button.</small></p>
            </div>
          </div>
        </section>

        {!errors.length && awards.length > 0 && (
          <section className="band" id="cmp" aria-labelledby="cmp-h">
            <div className="wrap">
              <h2 id="cmp-h">Compare every choice</h2>
              <p>Failing and dropping can have very different results.</p>
              <Compare student={student} awards={awards} />
            </div>
          </section>
        )}

        <section className="band tint" id="loan" aria-labelledby="loan-h">
          <div className="wrap split">
            <div className="head">
              <h2 id="loan-h">What would losing an award cost?</h2>
              <p>Optional. GradBuddy works out the loans you might need with the award and without it.</p>
            </div>
            <Loans value={state.loan} onChange={(loan) => setState((p) => ({ ...p, loan }))} />
          </div>
        </section>

        {message && !errors.length && (
          <section className="band" id="ask" aria-labelledby="ask-h">
            <div className="wrap ask">
              <div>
                <h2 id="ask-h">Ask your aid office</h2>
                <p>Your award letter can differ from the general rules, so confirm before you drop. This message lists what to ask.</p>
                <div className="buttons"><button type="button" onClick={copy}>Copy message</button><span role="status">{copied}</span></div>
              </div>
              <pre tabIndex={0}>{message}</pre>
            </div>
          </section>
        )}
        {appealable.length > 0 && (
          <section className="band tint" id="appeal" aria-labelledby="appeal-h">
            <div className="wrap">
              <h2 id="appeal-h">If you lose aid, appeal</h2>
              <Appeal results={appealable} />
            </div>
          </section>
        )}
      </main>

      <footer className="band">
        <div className="wrap">
          <p>Before You Drop is a planning tool, not financial advice. It covers only the rules listed above and any you add, and your college's decision is final. It is a student project and is not affiliated with any of these colleges or with GradBuddy.</p>
        </div>
      </footer>
    </>
  );
}
