import type { AwardResult } from "../engine/types";
import { headline, STATUS } from "./status";

const date = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

function Bar({ have, need, unit }: { have: number; need: number; unit: string }) {
  const top = unit === "%" ? 100 : unit === "GPA" ? 4 : Math.max(have, need) * 1.25;
  const show = (n: number) => (unit === "%" ? `${n.toFixed(1).replace(".0", "")}%` : unit === "GPA" ? n.toFixed(2) : `${n} credits`);
  return (
    <div className="meter">
      <div className="track" aria-hidden="true"><i style={{ width: `${Math.min(100, (have / top) * 100)}%` }} /><b style={{ left: `${(need / top) * 100}%` }} /></div>
      <small>You: {show(have)}. Needed: {show(need)}.</small>
    </div>
  );
}

export function Results({ results }: { results: AwardResult[] }) {
  return (
    <ul className="results">
      {results.map((r) => (
        <li key={r.award.id} className={`card ${r.status}`}>
          <details>
            <summary>
              <span className="mark" aria-hidden="true">{STATUS[r.status].mark}</span>
              <span className="who"><strong>{headline(r)}</strong><span>{r.award.name}, {r.award.college}</span></span>
              <span className="more">Why</span>
            </summary>
            <div className="why">
              {r.depends && (
                <p><strong>It depends on the deadline.</strong> If it hasn't passed: {headline(r.depends.before)}.
                  If it has: {headline(r.depends.after)}. The working below assumes it has passed.</p>
              )}
              <ul>
                {r.checks.map((c) => (
                  <li key={c.label} className={c.state}>
                    <strong>{c.label}</strong>
                    <span className="state">{c.state === "met" ? "Met" : c.state === "missed" ? "Missed" : "Cannot tell"}</span>
                    <p>{c.math}</p>
                    {c.meter && <Bar {...c.meter} />}
                    {c.note && <p>{c.note}</p>}
                  </li>
                ))}
              </ul>
              {(r.status === "lost" || r.status === "at_risk" || r.status === "pay_back" || r.status === "reduced") && <p><strong>Way back.</strong> {r.award.wayBack}</p>}
              <p><strong>Not covered here.</strong> {r.award.notCovered.join(". ")}.</p>
              {r.award.source
                ? <p><a href={r.award.source} target="_blank" rel="noreferrer">Read the official rule</a>{" "}
                    {r.award.checkedOn ? `Read from a copy dated ${date(r.award.checkedOn)}.` : "The date of the copy we read was not recorded."}</p>
                : <p>These rules came from you. Check them against your award letter.</p>}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
