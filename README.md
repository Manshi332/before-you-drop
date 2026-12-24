# Before You Drop

**See what dropping a course would do to your financial aid, before you do it.**

Built for Cosmo Hacks 2026 (theme: Tech for Student and Community Life).

**Contents:** [Problem](#the-problem) · [Example](#example) · [Features](#features) · [Run it](#run-it) · [How it works](#how-it-works) · [Rules covered](#rules-covered) · [Privacy](#privacy) · [Tests](#tests) · [Limitations](#limitations) · [What is still needed](#what-is-still-needed)

## The problem

Dropping a hard course can protect a student's grades and still cost them money. Federal aid and each scholarship have separate rules, and passing one says nothing about the others.

In spring 2025, more than 1.8 million US undergraduates failed federal progress rules, and about 970,000 lost aid for the next term ([Lumina Foundation](https://www.luminafoundation.org/news-and-views/academic-progress-requirements-put-financial-aid-at-risk-for-1-8-million-students-new-national-study-finds/)). Those figures cover every cause, not only dropped courses.

Free calculators exist, but the ones we found check one kind of rule at a time. This app checks all of a student's awards together and shows the arithmetic.

**Who it is for:** US college students with federal aid or a scholarship who are thinking about dropping a course.

## Example

An invented student withdraws from a 4-credit lab after the add/drop deadline.

| Aid | Result | Why |
| --- | --- | --- |
| Federal aid, University of Arizona | Safe | 39 of 55 credits is 70.9%, and the minimum is 67% |
| Kansas State scholarship | Lost for a year | 23 credits this year, and the rule is 24 |
| Mary Washington merit award | At risk | 11 credits this term, and the rule is 12 |
| Florida Bright Futures, Academic Scholars | Pay back $858.16 | 4 credits at $214.54 each |
| West Virginia University scholarship | At risk | 7 credits short of 30, fixable in summer |
| Federal Pell Grant | Cannot tell | $295.80 less this term, but only if the college's Pell recalculation date hasn't passed |

Nobody would hold all of these. The example shows how much the rules differ.

## Features

### Try a decision
- Add, rename, edit or remove this term's courses, with credits and a likely grade (plus and minus included).
- Drop or keep any course with one tap. Results update at once.
- Say whether the add/drop deadline has passed: yes, no or not sure.

### See the result for each award
- A reminder that results are estimates, and a warning when the student falls below 12 credits. It covers F-1 and J-1 visas, athletes and campus housing.
- Six possible results: **Safe**, **At risk**, **Lost**, **Pay back**, **Smaller** and **Cannot tell**.
- "Why" shows each rule, the arithmetic, a bar showing how close the limit is, the way back, what isn't covered and a link to the official page.
- The total owed is shown when money must be repaid.

### Compare every choice
- One table compares staying in everything, dropping each course, and staying but failing each course.
- An option adds every pair of courses.

### Check federal loans
- Warns when enrolment falls below 6 credits, the usual half-time level that Direct Loans need.

### Check the Pell Grant
- Works out the smaller payment when credits fall below 12, using the federal percentage for each credit.
- Asks whether the college's Pell recalculation date has passed. After that date a drop doesn't change the grant, if the student attended every class.

### Add my own scholarship
- Students enter the rules from their award letter: credits per year or term, enrolment, GPA, repayment, and whether summer counts.
- The same engine checks these awards, so they appear everywhere the built-in ones do.
- They can be edited or deleted later.

### Estimate the extra borrowing (optional)
- Uses the [GradBuddy Plan API](https://uat.gradbuddy.io/developers) to compare loans with the award and without it.
- Shows the amount borrowed, total repaid and lowest fixed monthly payment, with a link to each plan.
- Explains unknown colleges, busy periods and connection failures in plain words. The main results don't depend on it.

### Ask the aid office
- Writes a message listing the likely problems and the questions to ask, ready to copy.

### Prepare an appeal
- Appears when an award is lost or at risk. Lists what to gather and each award's way back.
- Three questions build a draft to copy. Nothing written there is saved.

### Everyday use
- A short glossary explains words such as attempted credits and withdrawal.
- Saves details in the browser, with buttons to load the example or clear everything.
- Works on phones and desktops, in light and dark mode.
- Labels every result in words, not only colour, and has labelled fields for keyboard and screen-reader users.
- Catches impossible entries, such as more credits completed than attempted.

## Run it

You need Node.js 22.12 or newer (22 or 24 LTS).

```sh
npm install
npm run dev      # open the address it prints
npm test         # run the 60 tests
npm run build    # creates one file: dist/index.html
```

`dist/index.html` works on any static host, including GitHub Pages. `.github/workflows/pages.yml` tests, builds and hosts the app on GitHub Pages after each push to `main`. There is no server, database or API key.

**Built with** TypeScript, React, Vite and Vitest.

## How it works

```
student's details ──┐
                    ├──> engine ──> result for each award ──> screens
rules (as data) ────┘

award value + family income ──> GradBuddy (only on request) ──> loan comparison
```

| Path | What it does |
| --- | --- |
| `src/rules/` | One file per college or state. Rules are data, with a source link. |
| `src/rules/custom.ts` | Turns the student's own scholarship form into the same kind of rules. |
| `src/engine/engine.ts` | Works out totals, runs each check and gives the award its worst result. |
| `src/loans/gradbuddy.ts` | Asks GradBuddy for two loan plans. |
| `src/ui/` and `src/App.tsx` | Screens only. They make no decisions about aid. |
| `src/example.ts` | The invented student. |
| `tests/` | Tests for the engine, own scholarships and GradBuddy client. |

### Decisions worth explaining

- **No AI runs in the app.** Every result comes from tested code, because a wrong answer could cost a student money.
- **"Cannot tell" is a real answer.** It appears when a detail is missing or a policy is unclear.
- **An unknown deadline is checked both ways.** The app answers only if both cases agree.
- **Withdrawn courses** count as attempted credits but stay out of the GPA.
- **Rounding follows each policy.** Kansas State does not turn 2.995 into 3.000.
- **Both loan plans are built the same way.** GradBuddy's own grant estimate grows each year, while amounts we send stay flat. Mixing the two would give a wrong difference, so the app sends the same estimate in both plans.

### Add a college

1. Copy a file in `src/rules/` and change its values.
2. Add it to `src/rules/index.ts`.
3. Add a test for the case most likely to be wrong.

The engine has 12 kinds of check, so most new colleges need no engine changes.

## Rules covered

| Award | Main rules | Page copy read |
| --- | --- | --- |
| [Federal Pell Grant](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2025-2026/vol7/ch3-pell-grant-enrollment-intensity-and-cost-attendance), [timing rules](https://fsapartners.ed.gov/sites/default/files/2026-2027/2026-2027_Federal_Student_Aid_Handbook/_knowledge-center_fsa-handbook_2026-2027_vol7_ch7-initial-calculations-recalculations-and-overawards.pdf) | Credits ÷ 12, rounded to a whole percent, up to the college's cut-off date | October 22 and December 23, 2026 |
| [Federal Direct Loans](https://fsapartners.ed.gov/sites/default/files/2024-2025/2024-2025_Federal_Student_Aid_Handbook/_knowledge-center_fsa-handbook_2024-2025_vol8_ch1-student-and-parent-eligibility-direct-loans.pdf) | At least half-time, usually 6 credits (2024–25 handbook) | December 24, 2026 |
| [Federal aid, University of Arizona](https://financialaid.arizona.edu/policies/sap) | Complete 67% of attempted credits, 2.0 GPA, 150% limit | December 16, 2026 |
| [Kansas State scholarship](https://www.k-state.edu/sfa/scholarships-aid/awards/resources/renewal-requirements/renewal/faqs.html) | 24 credits a year, GPA from the award letter | December 2, 2026 |
| [Mary Washington first-year merit](https://www.umw.edu/financialaid/eligibility/merit/) | 12 credits a term, yearly GPA of 2.5 to 3.0, housing status | December 24, 2026 |
| [Florida Bright Futures](https://www.sfa.ufl.edu/types-of-aid/florida-bright-futures/florida-bright-futures-program-details/), Academic and Medallion | Repay dropped credits, credits by enrolment, 3.0 or 2.75 GPA | December 24, 2026 |
| [West Virginia University scholarship](https://financialaid.wvu.edu/home/scholarships/renewal-requirements) | 30 credits a year including summer, 2.75 GPA | Date not recorded |

## Privacy

- Courses, grades and awards are saved only in the student's browser (`localStorage`).
- The borrowing estimate runs only when its button is pressed. It sends college, major, home state, degree, years left, family income and aid amounts to GradBuddy.
- The student must confirm they are 18 or older, or that a parent or guardian agrees, before anything is sent.
- Family income and appeal text are never saved by this app.
- Fonts load from Google Fonts, so Google receives an ordinary web request when the page opens.

## Tests

60 automated tests:

- **28 for the engine:** the example, GPA rounding, federal limits, unknown deadlines and impossible input.
- **5 for own scholarships,** including a match with the built-in Kansas State rules.
- **11 for the newer features:** the Pell percentages and cut-off date, plus and minus grades, two-course drops and limit bars.
- **7 for federal loans and general guarantees:** half-time limits, and 3,000 random students checked for contradictions.
- **9 for the GradBuddy client:** what it sends, and how it handles errors, loans over budget, busy periods and unreadable replies.

The app was also checked in Chrome at phone, tablet and desktop widths. The GradBuddy tests use invented sample replies. The client was also run against the live service from a browser on December 25, 2026.

## Limitations

**Rules**
- The built-in rules cover eight awards. Other students must enter their own rules, and a mistake there gives a wrong answer.
- Rules are fixed in the code. If a college changes a policy, someone must update the file.
- The rules were read from official pages with AI help and still need a person to check them.
- Award letters can differ from a college's general page.

**Calculations**
- Projected GPAs are estimates. Plus and minus grades use steps of 0.3 and 0.7, which some colleges don't.
- Repeated courses, incompletes and transfer credits are not modelled.
- The Pell check assumes standard terms with 12 credits as full-time. The amount is approximate, because colleges can round payments and adjust for costs.
- Other grants that shrink below full-time, and refunds after leaving a whole term, are not calculated.

**Borrowing estimate**
- It works only where the page may contact outside services. Claude artifacts block this, so use the hosted site or `npm run dev`.
- It assumes the award is lost for every remaining year, although some awards can return.
- It leaves out loans the student already has, and any family or job contribution.
- When total aid is left blank, GradBuddy's estimate may already include awards like the student's.

**Scope**
- It is for US aid rules only, and in English only.
- It has not yet been tested with real students.

## What is still needed

### Must do before relying on it or submitting it
- [ ] Compare every file in `src/rules/` with its official page, and update `checkedOn`
- [ ] Run one GradBuddy estimate on the hosted site. Browser calls worked on December 25, 2026, so no server is needed
- [ ] Host the app and test the public link
- [ ] Watch about five students use it, and fix what confuses them
- [ ] Complete `AI_USE.md` with what the team checked, changed and tested
- [ ] Record the two to three minute video, stating the division at the start

### Useful next
- [ ] Repeated courses and transfer credits
- [ ] Option to lose an award for one year in the borrowing estimate
- [ ] A way for students and aid offices to suggest rules, with a person checking each one
- [ ] Reminders when a rule file has not been checked recently

## How AI was used

Claude (Anthropic) helped with research and wrote the first version of the code, tests and this README. See [AI_USE.md](AI_USE.md) for details and for what the team did.

## Disclaimer

This is a planning tool, not financial advice. The college's or sponsor's decision is final, so confirm with the aid office before dropping a course. This project is not affiliated with any college named here or with GradBuddy.
