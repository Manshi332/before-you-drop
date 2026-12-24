import type { CustomInput } from "./custom";

/**
 * Finds rules in text pasted from an award letter. It uses fixed patterns, not AI.
 * It never guesses: a number that is unclear, or that conflicts with another, is
 * reported and left for the student to enter.
 */
export interface Found { field: keyof CustomInput; label: string; value: string; sentence: string }
export interface Reading { patch: Partial<CustomInput>; found: Found[]; unclear: string[]; notChecked: string[] }

const WORDS: Record<string, number> = {
  six: 6, nine: 9, twelve: 12, fifteen: 15, eighteen: 18, "twenty-four": 24, "twenty four": 24,
  "twenty-seven": 27, "twenty-eight": 28, thirty: 30, "thirty-two": 32,
};
const WORD = new RegExp(`\\b(${Object.keys(WORDS).sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");
/** "twelve (12) credits" and "twelve credits" both become "12 credits". */
const digits = (s: string) => s.replace(/\b[a-z]+(?:[- ][a-z]+)?\s*\((\d{1,2})\)/gi, "$1").replace(WORD, (w) => String(WORDS[w.toLowerCase()]))
  .replace(/\b(\d{1,2}) or more\b/gi, "$1");

function sentences(text: string): string[] {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim());
  let joined = "";
  lines.forEach((l, i) => {
    const before = lines[i - 1] ?? "";
    // Copied PDFs wrap in the middle of a sentence. Short lines and bullets are separate items.
    const newItem = !l || !before || /^([•·*\-–]|\d+[.)])\s/.test(l) || before.length < 45 || /[.!?;:]$/.test(before);
    joined += (newItem ? "\n" : " ") + l;
  });
  return joined.split(/\n+|(?<=[.!?;])\s+(?=[A-Z0-9•"“])/).map((s) => s.replace(/^([•·*\-–]|\d+[.)])\s+/, "").trim()).filter(Boolean);
}

const UNIT = "(?:credit[- ]hours?|semester[- ]hours?|credits?|units?)";
const CREDITS = new RegExp(`(?<![\\d.$])(\\d{1,2})(?![\\d%]|\\.\\d)\\+?(?:\\s+(?!and\\b|or\\b|per\\b|to\\b|of\\b|in\\b|gpa\\b|years?\\b|days?\\b|semesters?\\b|terms?\\b)[a-z][a-z-]*){0,3}?\\s+${UNIT}\\b`, "gi");
const PERIOD = /\b(?:academic|award|school|calendar)?\s*(year)\b|\b(annual|annually|yearly)\b|\b(semester|term|quarter)s?\b(?![- ]hours?)/gi;
const PASS = /\b(complet|earn|pass|finish)/i, ENROL = /\b(enrol|register|carry|taking|(?:drop|fall)s? below)/i;
const NOT_A_MINIMUM = /\b(no more than|up to|at most|maximum|graduat|prior|transfer|already|high school|admission|on time)/i;
/** Permission, not a requirement. */
const OPTIONAL = /\b(may|can|allowed to|permitted to)\s+(also\s+|only\s+)?(enrol|register|take|earn|complete|carry)/i;
/** "3 credits of research" is a rule about certain courses, not all of them. */
const CERTAIN = /^\s+(?:of|in)\s+(?!(?:the|each|every|any|an?|one|both|your|all|total|college|course|coursework|fall|spring|graded|either)\b)[a-z]/i;
const BARE_HOURS = /(?<![\d.$])(\d{1,2})\+?\s+(?:[a-z]+\s+)?hours?\b(?!\s+(?:of|per week|a week|each week|weekly|before|after|notice))/gi;

/** Which period sits closest to the number? */
function period(text: string, at: number): "year" | "term" | null {
  const clean = /\b(fall and spring|two|both) (semesters|terms)( combined)?/i.test(text) && !/\b(each|every|per)\b/i.test(text);
  if (clean) return "year";
  let best: "year" | "term" | null = null, distance = Infinity;
  for (const m of text.matchAll(PERIOD)) {
    const d = Math.abs(m.index - at);
    if (d < distance) { distance = d; best = m[3] ? "term" : "year"; }
  }
  return best;
}

export function readLetter(text: string): Reading {
  const seen = new Map<keyof CustomInput, Found[]>();
  const unclear: string[] = [], notChecked: string[] = [];
  const add = (field: keyof CustomInput, label: string, value: string, sentence: string) =>
    seen.set(field, [...(seen.get(field) ?? []), { field, label, value, sentence }]);
  let mayLose = "", mayReview = false, repayWithoutAmount = false, fullTime = false;

  for (const sentence of sentences(text)) {
    const s = digits(sentence);

    for (const clause of s.split(/;|,?\s+\bbut\b\s+|,\s+(?=(?:and|while|although|so|then|you)\b)/i)) {
      const numbers = [...clause.matchAll(CREDITS)];
      for (const [i, m] of numbers.entries()) {
        if (NOT_A_MINIMUM.test(clause)) continue;
        // The verb that belongs to this number comes just before it, or else just after it.
        const before = clause.slice(i ? numbers[i - 1].index + numbers[i - 1][0].length : 0, m.index);
        const after = clause.slice(m.index + m[0].length, numbers[i + 1]?.index);
        const verb = (t: string) => PASS.test(t) || ENROL.test(t);
        if (OPTIONAL.test(before)) { unclear.push(`"${m[0]}": this sounds optional, not a rule.`); continue; }
        if (CERTAIN.test(after)) { unclear.push(`"${m[0]}": this seems to be about certain courses only.`); continue; }
        const n = Number(m[1]);
        const when = period(clause.replace(m[0], " ".repeat(m[0].length)), m.index) ?? period(s.replace(m[0], ""), s.indexOf(m[0]));
        const verbs = verb(before) ? before : verb(after) ? after : verb(clause) ? clause : s;
        const pass = PASS.test(verbs), enrol = ENROL.test(verbs);
        if (n < 1 || !when) { unclear.push(`"${m[0]}": the letter doesn't say here if this is for a year or a term.`); continue; }
        if (when === "year") {
          if (enrol && !pass) unclear.push(`"${m[0]}": this is about enrolling for a year, which has no box here.`);
          else add("yearCredits", "Credits to pass each year", String(n), sentence);
        } else {
          if (pass) add("termCredits", "Credits to pass each term", String(n), sentence);
          if (enrol) add("enrolledCredits", "Credits you must stay enrolled in", String(n), sentence);
          if (!pass && !enrol) unclear.push(`"${m[0]}" a term: must you pass these credits, or only stay enrolled?`);
        }
      }
      if (!/\b(service|volunteer|work|tutor|study|week)/i.test(s)) for (const m of clause.matchAll(BARE_HOURS))
        if (!new RegExp(UNIT, "i").test(m[0]) && period(s, s.indexOf(m[0]))) unclear.push(`"${m[0]}": if these are credit hours, enter them yourself.`);
      if (/\bsummer\b/i.test(clause) && /\b(credit|hour|course|class|count|includ|exclud)/i.test(clause)) {
        if (/\b(not|cannot|can't|don't|doesn't|exclud\w*|without)\b/i.test(clause)) add("summerCounts", "Do summer credits count?", "no", sentence);
        else if (/\b(count|includ\w*|can be used|may be used|toward|make up)/i.test(clause)) add("summerCounts", "Do summer credits count?", "yes", sentence);
      }
    }

    if (/\b(GPA|grade[- ]point average)\b/i.test(s) && !/\b(high school|admission|unweighted)\b/i.test(s)) {
      const g = s.replace(/(\bon an?\s+|\bout of\s+|\/\s*)(?:4|5)(?:\.0+)?(?:[- ]point)?(\s+scale)?/gi, " ");
      const name = "(?:GPA|grade[- ]point average)";
      const near = [...g.matchAll(new RegExp(`(?<![\\d.$])([0-4]\\.\\d{1,3})(?=[^\\d]{0,45}${name})|${name}[^\\d]{0,45}?(?<![\\d.$])([0-4](?:\\.\\d{1,3})?)(?![\\d%]|\\.\\d|\\s*(?:credit|semester|year|term|hour))`, "gi"))];
      for (const m of near) {
        if (/\b(semester|term)\s+(GPA|grade)/i.test(g)) { unclear.push("The GPA here is for one term, which has no box here."); continue; }
        add("gpa", "Lowest GPA allowed", String(Number(m[1] ?? m[2])), sentence);
        if (/\b(yearly|annual|academic[- ]year|year's)\s+(GPA|grade)/i.test(g)) add("gpaOver", "Which GPA?", "year", sentence);
        else if (/\b(cumulative|overall)\b/i.test(g)) add("gpaOver", "Which GPA?", "all", sentence);
      }
    }

    if (/\b(repay|pay back|pay for|refund|reimburse|owe|return the)/i.test(s)) {
      const m = s.match(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)\s*(?:per|for each|for every|an?|\/)\s*(?:[a-z-]+\s+){0,2}?credit/i);
      if (m) add("repayPerCredit", "Dollars to repay per dropped credit", m[1].replace(/,/g, ""), sentence);
      else repayWithoutAmount = true;
    }
    if (!/\b(not|won't|never) (lose|forfeit)/i.test(s) && /\b(lose|loses|lost|forfeit\w*|cancel\w*|terminat\w*|revok\w*|discontinu\w*|not be renewed|end the award)\b/i.test(s)) mayLose ||= sentence;
    if (/\b(probation|warning|review(ed)?)\b/i.test(s)) mayReview = true;
    if (/\bfull[- ]time\b/i.test(s)) fullTime = true;

    if (/\b(community service|volunteer)/i.test(s)) notChecked.push("community service");
    if (/\b(declare|remain in|change)\b.{0,40}\bmajor\b/i.test(s)) notChecked.push("your major");
    if (/\bFAFSA\b/i.test(s)) notChecked.push("the FAFSA form");
    if (/\b(live|living|reside|housing)\b/i.test(s) && /\bcampus|housing\b/i.test(s)) notChecked.push("where you live");
    if (/\d{2}(\.\d+)?\s?(%|percent)/i.test(s) && /\b(credit|course|attempted)/i.test(s)) notChecked.push("a completion percentage");
  }

  const found: Found[] = [], patch: Partial<CustomInput> = {};
  for (const [field, list] of seen) {
    const values = [...new Set(list.map((f) => f.value))];
    if (values.length > 1) { unclear.push(`${list[0].label}: the letter gives different answers (${values.join(" and ")}).`); continue; }
    if (field === "gpaOver" && new Set(seen.get("gpa")?.map((f) => f.value)).size > 1) continue;
    if (field === "summerCounts" && new Set(seen.get("yearCredits")?.map((f) => f.value)).size !== 1) continue;
    found.push(list[0]);
    const v = list[0].value;
    Object.assign(patch, { [field]: field === "summerCounts" || field === "gpaOver" ? v : Number(v) });
  }
  if (patch.gpa !== undefined && !patch.gpaOver && !seen.has("gpaOver")) unclear.push("The letter doesn't say which GPA it means. The form is set to Overall.");
  if (fullTime && patch.enrolledCredits === undefined && !seen.has("enrolledCredits")) unclear.push("The letter says full-time. That is usually 12 credits, but ask your college before you enter it.");
  if (repayWithoutAmount && !seen.has("repayPerCredit")) unclear.push("The letter mentions paying money back, but no amount per credit.");
  if (mayLose && mayReview) unclear.push("If you miss a rule: the letter mentions both losing the award and a review or probation.");
  else if (mayLose) { found.push({ field: "ifMissed", label: "If you miss a rule", value: "lost", sentence: mayLose }); patch.ifMissed = "lost"; }
  return { patch, found, unclear: [...new Set(unclear)], notChecked: [...new Set(notChecked)] };
}
