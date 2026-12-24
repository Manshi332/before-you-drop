import { useState } from "react";
import { evaluate, options } from "../engine/engine";
import type { Award, Student } from "../engine/types";
import { headline, STATUS } from "./status";

export function Compare({ student, awards }: { student: Student; awards: Award[] }) {
  const [pairs, setPairs] = useState(false);
  return (
    <>
    {student.courses.length > 1 && <div className="checks"><label><input type="checkbox" id="pairs" checked={pairs} onChange={(e) => setPairs(e.target.checked)} />Also show dropping two courses</label></div>}
    <div className="scroll" tabIndex={0} role="region" aria-label="Every choice compared">
      <table>
        <thead><tr><th scope="col" className="name">If you…</th>
          {awards.map((a) => <th scope="col" key={a.id}>{a.id === "pell" ? "Pell" : a.id === "direct-loans" ? "Loans" : a.college.replace("University of ", "").replace(" University", "").replace("State of ", "")}<small>{a.name}</small></th>)}
        </tr></thead>
        <tbody>
          {options(student, pairs).map((o) => (
            <tr key={o.label + o.courseId} className={o.kind}>
              <th scope="row" className="name">{o.label}</th>
              {awards.map((a) => {
                const r = evaluate(a, o.student);
                return <td key={a.id}><span className={`tag ${r.status}`}><b aria-hidden="true">{STATUS[r.status].mark}</b>{headline(r)}</span></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
