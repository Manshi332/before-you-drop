import { useState } from "react";
import type { CustomInput } from "../rules/custom";
import { readLetter, type Reading } from "../rules/letter";

const SAMPLE = `Congratulations on your Riverside Community Scholarship.
To renew this award, you must complete at least 24 credits each academic year and keep a cumulative GPA of 3.0. Summer credits do not count. You must also stay enrolled in at least 12 credits each semester.
If you do not meet these rules, you will lose the scholarship. Recipients also complete 10 hours of community service.`;
const SHOWN: Record<string, string> = { yes: "Yes", no: "No", all: "Overall", year: "This year only", lost: "You lose the award" };

/** Fills the form from pasted text. The text stays on this screen and is never saved or sent. */
export function Letter({ onRead }: { onRead: (patch: Partial<CustomInput>) => void }) {
  const [text, setText] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);
  const read = (t: string) => { const r = readLetter(t); setReading(r); onRead(r.patch); };
  return (
    <div className="letter">
      <label className="field" htmlFor="letter"><span>Paste text from your award letter (optional)</span>
        <textarea id="letter" rows={5} maxLength={20000} value={text} onChange={(e) => { setText(e.target.value); setReading(null); }} />
        <small>The app looks for the rules and fills in the boxes below. The text is not saved or sent anywhere.</small></label>
      <div className="buttons">
        <button type="button" id="read-letter" disabled={!text.trim()} onClick={() => read(text)}>Find the rules</button>
        <button type="button" className="quiet" onClick={() => { setText(SAMPLE); read(SAMPLE); }}>Try a sample letter</button>
      </div>
      <div role="status">
        {reading && (
          <div className="reading">
            {reading.found.length > 0 ? <>
              <h4>Found and filled in below</h4>
              <ul>{reading.found.map((f) => (
                <li key={f.field}><strong>{f.label}{f.label.endsWith("?") ? " " : ": "}{SHOWN[f.value] ?? f.value}</strong><q>{f.sentence.length > 220 ? `${f.sentence.slice(0, 220)}…` : f.sentence}</q></li>
              ))}</ul></> : <p><strong>No rules found.</strong> Enter them in the boxes below.</p>}
            {reading.unclear.length > 0 && <><h4>Check these yourself</h4><ul className="ready">{reading.unclear.map((u) => <li key={u}>{u}</li>)}</ul></>}
            {reading.notChecked.length > 0 && <p><strong>Also in your letter:</strong> {reading.notChecked.join(", ")}. This app can't check that.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
