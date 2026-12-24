const WORDS = [
  ["Attempted credits", "Credits you signed up for, including courses you failed or withdrew from."],
  ["Completed credits", "Credits you passed."],
  ["Drop", "Leaving a course before your college's add/drop deadline. It usually leaves no mark on your transcript."],
  ["Withdraw", "Leaving after that deadline. You usually get a W, which doesn't change your GPA but can count as attempted."],
  ["Full-time and half-time", "Usually 12 and 6 credits a term for undergraduates. Your college can set higher numbers."],
  ["Satisfactory Academic Progress (SAP)", "The grades and completion rate you need to keep federal aid. Each college writes its own policy within federal rules."],
  ["Pell recalculation date", "The last day a change in your credits can change this term's Pell Grant."],
];

export function Glossary() {
  return (
    <details className="glossary">
      <summary><strong>What do these words mean?</strong><span className="more">Show</span></summary>
      <dl>{WORDS.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl>
    </details>
  );
}
