import type { Student } from "./engine/types";

/** An invented student. The numbers are chosen to show how rules disagree. */
export const example: Student = {
  attempted: 40, completed: 28, graded: 28, gpa: 3.2,
  lastEnrolled: 12, lastEarned: 12, lastGpa: 3.2,
  programCredits: 120, summerPlanned: 0, timing: "after",
  movingOffCampus: false, onAidWarning: false, letterGpa: 3.0,
  pellTerm: 3697.5, pellDatePassed: "unknown",
  courses: [
    { id: "chem", name: "Chemistry with lab", credits: 4, grade: "C", dropped: true },
    { id: "calc", name: "Calculus II", credits: 3, grade: "B", dropped: false },
    { id: "psych", name: "Psychology", credits: 3, grade: "A", dropped: false },
    { id: "writing", name: "College Writing", credits: 3, grade: "B", dropped: false },
    { id: "seminar", name: "Career Seminar", credits: 2, grade: "A", dropped: false },
  ],
};

export const blank: Student = {
  attempted: 0, completed: 0, graded: 0, gpa: null,
  lastEnrolled: 0, lastEarned: 0, lastGpa: null,
  programCredits: 120, summerPlanned: 0, timing: "unknown",
  movingOffCampus: false, onAidWarning: false, letterGpa: null,
  pellTerm: null, pellDatePassed: "unknown",
  courses: [{ id: "c1", name: "Course 1", credits: 3, grade: "B", dropped: false }],
};
