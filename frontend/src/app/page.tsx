"use client";

import { useState, useCallback } from "react";
import { Sparkles } from "lucide-react";

import type {
  CandidatesFile,
  InterviewFeedback,
  InterviewResponse,
} from "@/lib/types";
import { CandidateSetupScreen } from "@/components/screens/CandidateSetupScreen";
import { InterviewRoomScreen } from "@/components/screens/InterviewRoomScreen";
import { FeedbackScorecardScreen } from "@/components/screens/FeedbackScorecardScreen";
import type { ChatMessage, Screen } from "@/components/screens/types";

import candidatesJson from "../../candidates.json";

const candidatesData = candidatesJson as CandidatesFile;

function NavBar() {
  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl print:hidden">
      <div className="flex h-14 w-full items-center px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-sm shadow-cyan-600/30">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-slate-900">EvalAgent AI</div>
            <div className="text-[11px] text-slate-500">Adaptive technical evaluation studio</div>
          </div>
        </div>
        <div className="ml-auto hidden items-center gap-1.5 rounded-full border border-cyan-100 bg-cyan-50 px-2.5 py-1 text-[11px] font-medium text-cyan-700 sm:inline-flex">
          <Sparkles className="h-3 w-3" />
          31-Day AI Cohort
        </div>
      </div>
    </nav>
  );
}

export default function Home() {
  const candidates = candidatesData.candidates;
  const [currentScreen, setCurrentScreen] = useState<Screen>("SETUP");
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    candidates[0]?.member.id || null
  );
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [daysCovered, setDaysCovered] = useState<number[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [candidateName, setCandidateName] = useState("");

  // ── Start Assessment Reset Handler ──
  const handleStartAssessment = useCallback(() => {
    setMessages([]);
    setQuestionCount(0);
    setDaysCovered([]);
    setFeedback(null);
    setSessionId("");
    setSelectedCandidateId(candidates[0]?.member.id || null);
    setCurrentScreen("SETUP");
  }, [candidates]);

  // ── Start Interview ──
  const handleStartInterview = useCallback(async () => {
    const candidateIdToUse = selectedCandidateId || candidates[0]?.member.id;
    if (!candidateIdToUse) return;
    const candidate = candidates.find((c) => c.member.id === candidateIdToUse);
    if (!candidate) return;

    setIsStarting(true);
    setFeedback(null);
    const newSessionId = `sess_${candidate.member.id.toLowerCase()}_${Date.now().toString(36)}`;
    setSessionId(newSessionId);
    setCandidateName(candidate.member.name);

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: newSessionId, candidate }),
      });
      const data: InterviewResponse = await res.json();

      const agentMsg: ChatMessage = {
        id: `msg-agent-${Date.now()}`,
        role: "agent",
        text: data.reply,
        dayBadge: data.meta?.currentDayTitle,
        timestamp: new Date(),
      };
      setMessages([agentMsg]);
      setQuestionCount(data.meta?.questionCount ?? 1);
      setDaysCovered(data.meta?.daysCovered ?? []);
      setCurrentScreen("INTERVIEW");
    } catch (err) {
      console.error("Failed to start interview:", err);
    } finally {
      setIsStarting(false);
    }
  }, [selectedCandidateId, candidates]);

  // ── Send Message ──
  const handleSendMessage = useCallback(
    async (text: string) => {
      // Add candidate message immediately
      const candidateMsg: ChatMessage = {
        id: `msg-cand-${Date.now()}`,
        role: "candidate",
        text,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, candidateMsg]);
      setIsSending(true);
      setIsTyping(true);

      try {
        const res = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, message: text }),
        });
        const data: InterviewResponse = await res.json();

        // Simulate brief typing delay for UX
        await new Promise((r) => setTimeout(r, 600 + Math.random() * 800));

        setIsTyping(false);

        const agentMsg: ChatMessage = {
          id: `msg-agent-${Date.now()}`,
          role: "agent",
          text: data.reply,
          dayBadge: data.meta?.currentDayTitle,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, agentMsg]);
        setQuestionCount(data.meta?.questionCount ?? questionCount + 1);
        setDaysCovered(data.meta?.daysCovered ?? daysCovered);

        if (data.done && data.feedback) {
          setFeedback(data.feedback);
          // Brief delay before switching to scorecard
          setTimeout(() => setCurrentScreen("SCORECARD"), 1500);
        }
      } catch (err) {
        console.error("Failed to send message:", err);
        setIsTyping(false);
      } finally {
        setIsSending(false);
      }
    },
    [sessionId, questionCount, daysCovered]
  );

  // ── Restart Assessment for Same Candidate Handler ──
  const handleRestartCurrentCandidate = useCallback(() => {
    // Reset all interview state before starting a fresh assessment.
    setMessages([]);
    setQuestionCount(0);
    setDaysCovered([]);
    setFeedback(null);
    setSessionId("");
    handleStartInterview();
  }, [handleStartInterview]);

  // ── End Interview ──
  const handleEndInterview = useCallback(async () => {
    setIsTyping(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, forceEnd: true }),
      });
      const data: InterviewResponse = await res.json();

      setIsTyping(false);

      const feedbackPayload = data?.feedback || {
        summary: `${candidateName || "Candidate"} completed technical assessment.`,
        strengths: ["Attempted technical evaluation questions."],
        gaps: ["Needs deeper technical explanation on architecture trade-offs."],
        next: ["Review 31-day AI Cohort curriculum modules."],
        dayWiseBreakdown: []
      };

      setFeedback(feedbackPayload);
      setCurrentScreen("SCORECARD");
    } catch (err) {
      console.error("Failed to end interview:", err);
      setIsTyping(false);
      setFeedback({
        summary: `${candidateName || "Candidate"} completed technical assessment.`,
        strengths: ["Attempted technical evaluation questions."],
        gaps: ["Needs deeper technical explanation on architecture trade-offs."],
        next: ["Review 31-day AI Cohort curriculum modules."],
        dayWiseBreakdown: []
      });
      setCurrentScreen("SCORECARD");
    }
  }, [sessionId, candidateName]);

  return (
    <>
      <NavBar />

      {currentScreen === "SETUP" && (
        <CandidateSetupScreen
          candidates={candidates}
          selectedId={selectedCandidateId}
          onSelect={setSelectedCandidateId}
          onStart={handleStartInterview}
          isLoading={isStarting}
        />
      )}

      {currentScreen === "INTERVIEW" && (
        <InterviewRoomScreen
          messages={messages}
          onSend={handleSendMessage}
          onEndInterview={handleEndInterview}
          onViewScorecard={() => setCurrentScreen("SCORECARD")}
          onStartAssessment={handleStartAssessment}
          sessionId={sessionId}
          questionCount={questionCount}
          daysCovered={daysCovered}
          isTyping={isTyping}
          isSending={isSending}
          hasEnded={Boolean(feedback)}
        />
      )}

      {currentScreen === "SCORECARD" && (() => {
        const candidateMsgs = messages.filter((m) => m.role === "candidate" && m.text.trim().length > 5);
        const totalWords = candidateMsgs.reduce((acc, m) => acc + m.text.trim().split(/\s+/).length, 0);
        const avgWords = candidateMsgs.length > 0 ? totalWords / candidateMsgs.length : 0;
        const estimatedTurnScore = avgWords >= 35 ? 8.5 : avgWords >= 15 ? 6 : avgWords >= 5 ? 3.5 : 0;
        const earnedScore = candidateMsgs.length * estimatedTurnScore;
        const maxPossible = Math.max(8, candidateMsgs.length) * 10;
        //Calculate the candidate's overall readiness percentage from the interview score.
        const computedPercent = candidateMsgs.length === 0 ? 0 : Math.min(98, Math.max(0, Math.round((earnedScore / maxPossible) * 100)));

        const defaultSummary = computedPercent === 0
          ? `${candidateName || "Candidate"} terminated the interview session without providing responses to the questions asked. Overall readiness score: 0%.`
          : `${candidateName || "Candidate"} completed technical assessment with ${candidateMsgs.length} response(s). Overall readiness score: ${computedPercent}%.`;

        return (
          <FeedbackScorecardScreen
            feedback={feedback || {
              summary: defaultSummary,
              strengths: computedPercent > 0
                ? [
                  "Demonstrated initial technical engagement with AI engineering concepts",
                  "Attempted cohort curriculum question topics"
                ]
                : ["No technical strengths could be evaluated due to missing candidate responses."],
              gaps: computedPercent < 70
                ? [
                  "Responses lacked technical depth, low-level mechanics, and trade-off analysis",
                  "Needs comprehensive practice answering structured system design questions"
                ]
                : ["Opportunity to elaborate more on production edge cases and observability metrics"],
              next: [
                "Review cohort curriculum days from Day 1 to Day 31",
                "Practice mock technical interviews with 3-minute response targets"
              ],
              dayWiseBreakdown: []
            }}
            candidateName={candidateName || "Candidate Profile"}
            messages={messages}
            onStartAssessment={handleStartAssessment}
            onRestartCurrentCandidate={handleRestartCurrentCandidate}
          />
        );
      })()}
    </>
  );
}
