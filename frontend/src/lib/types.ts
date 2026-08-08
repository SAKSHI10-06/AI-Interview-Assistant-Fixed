// ─── Types matching candidates.json & curriculum.json ─────────────────────────

// candidates.json shapes
export interface CandidateMember {
  id: string;
  name: string;
  jobRole: string;
  yearsExperience: number;
  education: string;
  status: string;
}

export interface Mission {
  day: number;
  title: string;
  passed?: boolean;
  skipped?: boolean;
  attempts?: number;
}

export interface CandidateSignals {
  commitDays: number;
  missionsCompleted: number;
  missionsFirstTry: number;
}

export interface Candidate {
  member: CandidateMember;
  missions: Mission[];
  signals: CandidateSignals;
}

export interface CandidatesFile {
  candidates: Candidate[];
}

// curriculum.json shapes
export interface CurriculumModule {
  n: number;
  title: string;
  days: [number, number]; // [start, end]
}

export interface CurriculumDay {
  day: number;
  title: string;
  type: string;
  tools: string[];
  objectives: string[];
}

export interface CurriculumFile {
  cohort: string;
  modules: CurriculumModule[];
  days: CurriculumDay[];
}

export interface DayWiseBreakdownItem {
  dayNumber: number;
  dayTitle: string;
  topic?: string;
  moduleTitle?: string;
  question: string;
  answer: string;
  score: number;
  status: string;
  keyConcept?: string;
  evaluation: string;
  whereLacking: string;
  isStrong?: boolean;
  improvementTopic?: string;
  strongTopic?: string;
  summaryNote?: string;
  tools?: string[];
  objectives?: string[];
}

export interface InterviewFeedback {
  summary: string;
  strengths: string[];
  gaps: string[];
  next: string[];
  dayWiseBreakdown?: DayWiseBreakdownItem[];
}

export interface InterviewResponse {
  reply: string;
  done: boolean;
  feedback?: InterviewFeedback;
  meta?: {
    questionCount: number;
    daysCovered: number[];
    currentDay?: number;
    currentDayTitle?: string;
  };
}
