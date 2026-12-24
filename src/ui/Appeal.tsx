import { useState } from "react";
import type { AwardResult } from "../engine/types";

const PROMPTS = [
  ["happened", "What happened?", "Say what affected your studies, and when."],
  ["changed", "What has changed?", "Say why next term will be different."],
  ["plan", "What is your plan?", "Name your courses, support and how you will meet the rules."],
] as const;

export function Appeal({ results }: { results: AwardResult[] }) {
  // Appeals can be personal, so nothing written here is saved.
  const [text, setText] = useState({ happened: "", changed: "", plan: "" });
  const [status, setStatus] = useState("");
  const started = Object.values(text).some((t) => t.trim());
  const draft = ["Hello,", "", "I am writing to appeal the decision about my aid.",
    ...PROMPTS.flatMap(([k, q]) => (text[k].trim() ? ["", q.replace("?", ":"), text[k].trim()] : [])),
    "", "I can send documents that support this.", "", "Thank you,", "[Your name and student ID]"].join("\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(draft); setStatus("Copied."); }
    catch { setStatus("Copying is blocked here. Select the text and copy it."); }
  };
  return (
    <>
      <p>About 75% of federal progress appeals are approved, but only 24% of students who miss the rules send one,{" "}
        <a href="https://www.luminafoundation.org/our-work/public-policy/when-academic-progress-rules-put-financial-aid-at-risk/" target="_blank" rel="noreferrer">according to the Lumina Foundation</a>.
        Colleges usually take appeals after aid is lost, but you can prepare now.</p>
      <div className="appeal">
        <div>
          <h3>Get ready</h3>
          <ul className="ready">
            <li>Ask for the deadline first. Colleges set their own.</li>
            <li>Collect proof, such as a medical note, a death notice or a letter from an employer.</li>
            <li>Meet your academic advisor. Some colleges need them to sign a plan.</li>
            <li>Ask whether your college has its own form.</li>
          </ul>
          <h3>For your awards</h3>
          <ul className="ready">{results.map((r) => <li key={r.award.id}><strong>{r.award.name}, {r.award.college}.</strong> {r.award.wayBack}</li>)}</ul>
        </div>
        <div>
          {PROMPTS.map(([k, q, help]) => (
            <label className="field" key={k} htmlFor={`appeal-${k}`}><span>{q}</span>
              <textarea id={`appeal-${k}`} rows={3} maxLength={1500} value={text[k]} onChange={(e) => { setStatus(""); setText((p) => ({ ...p, [k]: e.target.value })); }} />
              <small>{help}</small></label>
          ))}
          <p><small>Write only what is true. This text is not saved and disappears when you close the page.</small></p>
          {started && <><pre tabIndex={0}>{draft}</pre>
            <div className="buttons"><button type="button" onClick={copy}>Copy draft</button><span role="status">{status}</span></div></>}
        </div>
      </div>
    </>
  );
}
