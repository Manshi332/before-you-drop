import type { Course, Grade, Student } from "../engine/types";

const GRADES: Grade[] = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];

export function Slip({ student, onChange }: { student: Student; onChange: (s: Student) => void }) {
  const set = (id: string, patch: Partial<Course>) =>
    onChange({ ...student, courses: student.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const add = () => onChange({ ...student, courses: [...student.courses,
    { id: `c${Date.now()}`, name: `Course ${student.courses.length + 1}`, credits: 3, grade: "B", dropped: false }] });
  const kept = student.courses.filter((c) => !c.dropped).reduce((n, c) => n + c.credits, 0);

  return (
    <section className="slip" aria-labelledby="slip-h">
      <div className="slip-head">
        <h2 id="slip-h">This term's courses</h2>
        <p><strong>{kept}</strong> credits kept</p>
      </div>
      <ul>
        {student.courses.map((c) => (
          <li key={c.id} className={c.dropped ? "course out" : "course"}>
            <input id={`name-${c.id}`} className="name" aria-label="Course name" value={c.name} maxLength={40}
              onChange={(e) => set(c.id, { name: e.target.value })} />
            <label className="mini"><span>Credits</span>
              <input id={`credits-${c.id}`} type="number" min={0.5} max={12} step={0.5} value={c.credits || ""}
                onChange={(e) => set(c.id, { credits: Number(e.target.value) })} /></label>
            <label className="mini"><span>Likely grade</span>
              <select id={`grade-${c.id}`} value={c.grade} disabled={c.dropped}
                onChange={(e) => set(c.id, { grade: e.target.value as Grade })}>
                {GRADES.map((g) => <option key={g}>{g}</option>)}
              </select></label>
            <button type="button" className="drop" onClick={() => set(c.id, { dropped: !c.dropped })}>
              {c.dropped ? "Keep" : "Drop"}<span className="sr"> {c.name}</span>
            </button>
            <button type="button" className="remove" aria-label={`Remove ${c.name} from the list`}
              onClick={() => onChange({ ...student, courses: student.courses.filter((x) => x.id !== c.id) })}>×</button>
          </li>
        ))}
      </ul>
      <button type="button" className="quiet" onClick={add}>Add a course</button>
      <fieldset className="timing">
        <legend>Has your college's add/drop deadline passed?</legend>
        {([["before", "No"], ["after", "Yes"], ["unknown", "Not sure"]] as const).map(([v, label]) => (
          <label key={v}><input type="radio" name="timing" id={`timing-${v}`} checked={student.timing === v}
            onChange={() => onChange({ ...student, timing: v })} /><span>{label}</span></label>
        ))}
      </fieldset>
    </section>
  );
}
