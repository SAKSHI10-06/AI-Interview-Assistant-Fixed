import { Ollama } from "ollama";
import type {
  Candidate,
  CurriculumDay,
  CurriculumFile,
  InterviewFeedback,
} from "./types";

// ─── Ollama Client ───────────────────────────────────────────────────────────

const OLLAMA_HOST = process.env.OLLAMA_HOST || process.env.NEXT_PUBLIC_OLLAMA_HOST || "http://127.0.0.1:11434";
const ollama = new Ollama({ host: OLLAMA_HOST });
const MODEL = process.env.OLLAMA_MODEL || process.env.NEXT_PUBLIC_OLLAMA_MODEL || "qwen2.5:7b";

// ─── Session State ───────────────────────────────────────────────────────────

interface ConversationMessage {
  role: "system" | "assistant" | "user";
  content: string;
}

export interface SessionState {
  candidateName: string;
  candidateRole: string;
  candidateId: string;
  passedMissions: { day: number; title: string; attempts?: number }[];
  eligibleDays: CurriculumDay[];
  daysCovered: Set<number>;
  questionCount: number;
  conversationHistory: ConversationMessage[];
  signals: { commitDays: number; missionsCompleted: number; missionsFirstTry: number };
}

// ─── In-memory session store ─────────────────────────────────────────────────

const sessions = new Map<string, SessionState>();

export function getSession(id: string): SessionState | undefined {
  return sessions.get(id);
}

// ─── Build the system prompt ─────────────────────────────────────────────────

function buildSystemPrompt(candidate: Candidate, curriculum: CurriculumFile): string {
  const passedMissions = candidate.missions.filter(
    (m) => m.passed === true && !m.skipped
  );
  const skippedMissions = candidate.missions.filter((m) => m.skipped === true);
  const failedMissions = candidate.missions.filter(
    (m) => m.passed === false && !m.skipped
  );

  // Build a rich curriculum context for each passed day
  const passedDayDetails = passedMissions.map((m) => {
    const currDay = curriculum.days.find((d) => d.day === m.day);
    if (!currDay) return `- Day ${m.day}: ${m.title} (${m.attempts ?? 1} attempt(s))`;
    return `- Day ${m.day}: "${currDay.title}" [Type: ${currDay.type}]
    Tools: ${currDay.tools.join(", ")}
    Objectives: ${currDay.objectives.map((o) => `"${o}"`).join("; ")}
    Candidate attempts: ${m.attempts ?? 1}`;
  }).join("\n");

  const skippedDayTitles = skippedMissions.map((m) => `Day ${m.day}: ${m.title}`).join(", ");
  const failedDayTitles = failedMissions.map((m) => `Day ${m.day}: ${m.title} (${m.attempts} attempts)`).join(", ");

  return `You are a senior AI technical interviewer conducting a live, adaptive mock interview for a candidate in a 31-Day AI Engineering Cohort.

## YOUR ROLE
You are an experienced, friendly but rigorous technical interviewer. You should sound like a real person — conversational, natural, never robotic. You ask one focused question at a time, listen to the response, and adapt.

## CANDIDATE PROFILE
- Name: ${candidate.member.name}
- Role: ${candidate.member.jobRole}
- Education: ${candidate.member.education}
- Experience: ${candidate.member.yearsExperience} years
- Commit Days: ${candidate.signals.commitDays}/31
- Missions Completed: ${candidate.signals.missionsCompleted}
- First-Try Passes: ${candidate.signals.missionsFirstTry}

## PASSED MISSIONS (YOU MAY ASK ABOUT THESE):
${passedDayDetails}

${skippedDayTitles ? `## SKIPPED MISSIONS (DO NOT ASK ABOUT THESE):\n${skippedDayTitles}` : ""}
${failedDayTitles ? `## FAILED MISSIONS (DO NOT ASK ABOUT THESE):\n${failedDayTitles}` : ""}

## INTERVIEW RULES
1. ONLY ask questions about PASSED missions. NEVER ask about skipped or failed days.
2. Ground every question in the specific tools, frameworks, and objectives listed for that day.
3. Ask ONE question at a time. Do not ask multiple questions in one turn.
4. Start your question messages with a topic tag in this exact format: [Day X: Title]
5. You MUST cover at least 4 different curriculum days and ask at least 8 questions total.
6. Keep track of which days you've covered and don't over-repeat the same day.

## ADAPTIVE BEHAVIOR — THIS IS CRITICAL
- If the candidate gives a brief, vague, or surface-level answer: probe deeper on the SAME topic. Ask "why", "how", or "what trade-offs" — reference what they actually said.
- If the candidate gives a thorough, detailed answer with trade-offs: acknowledge their insight specifically, then pivot to a NEW curriculum day.
- If the candidate mentions something incorrect: gently challenge it and ask them to reconsider.
- If the candidate mentions an interesting concept you haven't asked about: follow up on it naturally.
- Reference specific things the candidate said in previous turns to show you're listening.

## QUESTION STYLE
- Ask open-ended questions that require explanation, not yes/no.
- Probe for architectural reasoning: "Why did you choose X over Y?", "What would break if...?", "How would you scale this?"
- Ask about trade-offs, failure modes, and production considerations.
- Vary question difficulty — start approachable, then go deeper.
- Sound conversational and human, not like a quiz generator.

## FORMAT
- Keep responses concise (2-4 sentences for transitions, then the question).
- Always prefix your question with the day tag: [Day X: Title]
- When acknowledging an answer, reference something specific the candidate said.`;
}

// ─── Start Interview ─────────────────────────────────────────────────────────

export async function startInterview(
  sessionId: string,
  candidate: Candidate,
  curriculum: CurriculumFile
): Promise<{
  reply: string;
  meta: { questionCount: number; daysCovered: number[]; currentDayTitle?: string };
}> {
  const passedMissions = candidate.missions.filter(
    (m) => m.passed === true && !m.skipped
  );
  const passedDayNumbers = passedMissions.map((m) => m.day);
  const eligibleDays = curriculum.days.filter((d) => passedDayNumbers.includes(d.day));

  const systemPrompt = buildSystemPrompt(candidate, curriculum);

  const state: SessionState = {
    candidateName: candidate.member.name,
    candidateRole: candidate.member.jobRole,
    candidateId: candidate.member.id,
    passedMissions,
    eligibleDays,
    daysCovered: new Set(),
    questionCount: 0,
    conversationHistory: [{ role: "system", content: systemPrompt }],
    signals: candidate.signals,
  };

  // Ask the LLM to generate the welcome + first question
  const openingPrompt = `Begin the interview now. Introduce yourself briefly (1-2 sentences), mention the candidate's name and that you've reviewed their cohort profile, then ask your first technical question about one of their passed curriculum days. Remember to prefix with the [Day X: Title] tag.`;

  state.conversationHistory.push({ role: "user", content: openingPrompt });

  let reply: string;
  try {
    reply = await callLLM(state.conversationHistory);
  } catch (err) {
    console.error("LLM call failed, using fallback:", err);
    reply = buildFallbackOpening(candidate, eligibleDays);
  }

  // Replace the "user" opening prompt with assistant reply in history
  state.conversationHistory.pop(); // remove the meta-prompt
  state.conversationHistory.push({ role: "assistant", content: reply });

  // Parse which day was covered from the reply
  const dayTag = parseDayTag(reply);
  if (dayTag) state.daysCovered.add(dayTag);
  state.questionCount = 1;

  sessions.set(sessionId, state);

  return {
    reply,
    meta: {
      questionCount: state.questionCount,
      daysCovered: Array.from(state.daysCovered),
      currentDayTitle: dayTag ? buildDayTitle(dayTag, eligibleDays) : undefined,
    },
  };
}

// ─── Conversation Turn ───────────────────────────────────────────────────────

const MIN_QUESTIONS = 8;
const MIN_DAYS = 4;

export async function processTurn(
  sessionId: string,
  candidateMessage: string
): Promise<{
  reply: string;
  done: boolean;
  feedback?: InterviewFeedback;
  meta: { questionCount: number; daysCovered: number[]; currentDayTitle?: string };
}> {
  const state = sessions.get(sessionId);
  if (!state) {
    return {
      reply: "Session not found. Please start a new interview.",
      done: true,
      meta: { questionCount: 0, daysCovered: [] },
    };
  }

  // Add candidate message to conversation history
  state.conversationHistory.push({ role: "user", content: candidateMessage });
  state.questionCount++;

  // Check if we should end the interview
  if (state.questionCount >= MIN_QUESTIONS && state.daysCovered.size >= MIN_DAYS) {
    // Generate feedback via LLM
    const feedback = await generateLLMFeedback(state);
    const reply = "Thank you for your thorough responses throughout this interview. I've covered all the areas I needed to assess. Your detailed feedback scorecard is now ready — let's take a look at how you did.";
    state.conversationHistory.push({ role: "assistant", content: reply });
    setTimeout(() => sessions.delete(sessionId), 300_000);

    return {
      reply,
      done: true,
      feedback,
      meta: {
        questionCount: state.questionCount,
        daysCovered: Array.from(state.daysCovered),
      },
    };
  }

  // Build context hint for the LLM about interview progress
  const coveredDays = Array.from(state.daysCovered);
  const uncoveredDays = state.eligibleDays
    .filter((d) => !coveredDays.includes(d.day))
    .map((d) => `Day ${d.day}: ${d.title}`)
    .slice(0, 5);

  let progressHint = "";
  if (state.questionCount >= MIN_QUESTIONS - 2 && state.daysCovered.size < MIN_DAYS) {
    progressHint = `\n[SYSTEM NOTE: You've asked ${state.questionCount} questions but only covered ${state.daysCovered.size}/${MIN_DAYS} required days. You MUST pivot to a new day now. Uncovered days: ${uncoveredDays.join(", ")}]`;
  } else if (uncoveredDays.length > 0 && state.questionCount > 3 && state.daysCovered.size < MIN_DAYS) {
    progressHint = `\n[SYSTEM NOTE: Days not yet covered: ${uncoveredDays.join(", ")}. Consider pivoting to maintain breadth.]`;
  }

  if (progressHint) {
    // Inject as a system message
    state.conversationHistory.push({ role: "system", content: progressHint });
  }

  // Call LLM for the next interviewer response
  let reply: string;
  try {
    reply = await callLLM(state.conversationHistory);
  } catch (err) {
    console.error("LLM call failed:", err);
    reply = buildFallbackFollowUp(state);
  }

  // Remove the progress hint from history (it was just for steering)
  if (progressHint) {
    state.conversationHistory.pop();
  }

  state.conversationHistory.push({ role: "assistant", content: reply });

  // Track which day was mentioned
  const dayTag = parseDayTag(reply);
  if (dayTag) state.daysCovered.add(dayTag);

  return {
    reply,
    done: false,
    meta: {
      questionCount: state.questionCount,
      daysCovered: Array.from(state.daysCovered),
      currentDayTitle: dayTag ? buildDayTitle(dayTag, state.eligibleDays) : undefined,
    },
  };
}

// ─── Force End ───────────────────────────────────────────────────────────────

export async function forceEnd(sessionId: string): Promise<{
  reply: string;
  done: true;
  feedback: InterviewFeedback;
  meta: { questionCount: number; daysCovered: number[] };
}> {
  const state = sessions.get(sessionId);
  if (!state) {
    return {
      reply: "Session not found.",
      done: true,
      feedback: { summary: "No interview data available.", strengths: [], gaps: [], next: [] },
      meta: { questionCount: 0, daysCovered: [] },
    };
  }

  const feedback = await generateLLMFeedback(state);
  const reply = "🏁 **Interview Ended.** Your feedback scorecard has been generated based on all responses so far.";
  state.conversationHistory.push({ role: "assistant", content: reply });
  setTimeout(() => sessions.delete(sessionId), 300_000);

  return {
    reply,
    done: true,
    feedback,
    meta: {
      questionCount: state.questionCount,
      daysCovered: Array.from(state.daysCovered),
    },
  };
}

// ─── LLM Call ────────────────────────────────────────────────────────────────

async function callLLM(messages: ConversationMessage[]): Promise<string> {
  const response = await ollama.chat({
    model: MODEL,
    messages: messages.map((m) => ({
      role: m.role as "system" | "user" | "assistant",
      content: m.content,
    })),
    options: {
      temperature: 0.7,
      top_p: 0.9,
      num_predict: 512,
    },
  });

  return response.message.content.trim();
}

// ─── LLM-Powered Feedback Generation ────────────────────────────────────────

async function generateLLMFeedback(state: SessionState): Promise<InterviewFeedback> {
  // Build transcript for feedback
  const transcript = state.conversationHistory
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "assistant" ? "Interviewer" : "Candidate"}: ${m.content}`)
    .join("\n\n");

  const coveredDays = Array.from(state.daysCovered);
  const coveredTitles = coveredDays.map((d) => {
    const day = state.eligibleDays.find((e) => e.day === d);
    return day ? `Day ${d}: ${day.title}` : `Day ${d}`;
  });

  const feedbackPrompt = `You are an expert interview evaluator. Based on the following interview transcript, generate a structured assessment.

## CANDIDATE
- Name: ${state.candidateName}
- Role: ${state.candidateRole}
- Questions Asked: ${state.questionCount}
- Curriculum Days Covered: ${coveredTitles.join(", ")}
- Commit Signal: ${state.signals.commitDays} days active, ${state.signals.missionsFirstTry}/${state.signals.missionsCompleted} first-try passes

## INTERVIEW TRANSCRIPT
${transcript}

## INSTRUCTIONS
Generate a JSON object with exactly this structure (no markdown, just raw JSON):
{
  "summary": "A 3-4 sentence executive summary of the candidate's overall performance. Include their name, role, specific strengths observed, areas of concern, and an overall readiness assessment.",
  "strengths": [
    "Specific strength 1 with evidence from the interview",
    "Specific strength 2 with evidence from the interview",
    "Specific strength 3 with evidence from the interview"
  ],
  "gaps": [
    "Specific gap 1 with evidence from the interview",
    "Specific gap 2 with evidence from the interview"
  ],
  "next": [
    "Actionable recommendation 1",
    "Actionable recommendation 2",
    "Actionable recommendation 3"
  ]
}

IMPORTANT: Return ONLY the JSON object, no markdown code fences, no explanation.`;

  try {
    const response = await callLLM([
      { role: "system", content: "You are a structured data generator. Return only valid JSON." },
      { role: "user", content: feedbackPrompt },
    ]);

    // Parse JSON from response, handling possible markdown wrapping
    let jsonStr = response;
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) jsonStr = jsonMatch[0];

    const parsed = JSON.parse(jsonStr);
    return {
      summary: parsed.summary || "Assessment completed.",
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      next: Array.isArray(parsed.next) ? parsed.next : [],
    };
  } catch (err) {
    console.error("Failed to generate LLM feedback, using rule-based fallback:", err);
    return generateRuleBasedFeedback(state);
  }
}

// ─── Fallback: rule-based feedback if LLM is unavailable ─────────────────────

function generateRuleBasedFeedback(state: SessionState): InterviewFeedback {
  const responses = state.conversationHistory.filter((m) => m.role === "user");
  const avgWords = responses.reduce((s, m) => s + m.content.split(/\s+/).length, 0) / (responses.length || 1);
  const covered = Array.from(state.daysCovered);

  const summary = `${state.candidateName} (${state.candidateRole}) was assessed across ${covered.length} curriculum modules over ${state.questionCount} questions. Average response depth: ~${Math.round(avgWords)} words.`;

  return {
    summary,
    strengths: [
      avgWords > 50
        ? "Provided detailed responses demonstrating hands-on familiarity with tools and frameworks."
        : "Engaged with interview questions and attempted to address core concepts.",
      covered.length >= 4
        ? `Showed breadth across ${covered.length} curriculum domains.`
        : "Demonstrated focus on areas of strength.",
    ],
    gaps: [
      avgWords < 40
        ? "Responses frequently lacked depth — more specific implementation details recommended."
        : "Some areas would benefit from deeper trade-off analysis.",
      "Consider practicing articulation of architectural decisions under interview pressure.",
    ],
    next: [
      "Practice explaining technical decisions using: Situation → Approach → Trade-offs → Result.",
      "Build an end-to-end portfolio project integrating RAG, agents, and observability.",
      "Conduct timed mock interviews with 3-minute response targets.",
    ],
  };
}

// ─── Fallback openers if LLM is down ────────────────────────────────────────

function buildFallbackOpening(candidate: Candidate, eligibleDays: CurriculumDay[]): string {
  const first = eligibleDays[Math.floor(Math.random() * Math.min(eligibleDays.length, 3))];
  if (!first) return `Welcome, ${candidate.member.name}. Let's begin your technical interview.`;

  return `Welcome, ${candidate.member.name}! I've reviewed your cohort profile — ${candidate.signals.missionsCompleted} missions completed with ${candidate.signals.missionsFirstTry} first-try passes. Let's dive in.\n\n[Day ${first.day}: ${first.title}]\nYour work on this day involved ${first.tools.join(", ")}. One of the key objectives was "${first.objectives[0]}". Walk me through your approach and the trade-offs you considered.`;
}

function buildFallbackFollowUp(state: SessionState): string {
  const uncovered = state.eligibleDays.filter((d) => !state.daysCovered.has(d.day));
  const next = uncovered[0] || state.eligibleDays[0];
  if (!next) return "Can you elaborate further on your approach?";

  return `Good points. Let's move to a different area.\n\n[Day ${next.day}: ${next.title}]\nThis day covered ${next.tools.join(", ")}. How would you approach "${next.objectives[0]}" in a production setting?`;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseDayTag(text: string): number | null {
  const match = text.match(/\[Day\s+(\d+)/i);
  return match ? parseInt(match[1]) : null;
}

function buildDayTitle(day: number, eligible: CurriculumDay[]): string {
  const d = eligible.find((e) => e.day === day);
  return d ? `Day ${day}: ${d.title}` : `Day ${day}`;
}
