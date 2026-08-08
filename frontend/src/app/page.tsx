"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  ArrowRight,
  Send,
  CheckCircle2,
  Bot,
  Target,
  TrendingUp,
  AlertTriangle,
  Award,
  Clock,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Layers,
  MessageSquare,
  BarChart3,
  BookOpen,
  User,
  Briefcase,
  GraduationCap,
  Flame,
  Lightbulb,
  ArrowUpRight,
  Download,
} from "lucide-react";

import type {
  Candidate,
  CandidatesFile,
  InterviewFeedback,
  InterviewResponse,
  DayWiseBreakdownItem,
} from "@/lib/types";

import candidatesJson from "../../candidates.json";

const candidatesData = candidatesJson as CandidatesFile;

// ─── Types ────────────────────────────────────────────────────────────────────

type Screen = "SETUP" | "INTERVIEW" | "SCORECARD";

interface ChatMessage {
  id: string;
  role: "agent" | "candidate";
  text: string;
  dayBadge?: string;
  timestamp: Date;
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function ProgressBar({
  value,
  max = 100,
  color = "indigo",
}: {
  value: number;
  max?: number;
  color?: "indigo" | "emerald" | "amber";
}) {
  const pct = Math.min((value / max) * 100, 100);
  const colorMap = {
    indigo: "bg-indigo-600",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
  };
  return (
    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full ${colorMap[color]} transition-all duration-700 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ─── NavBar ───────────────────────────────────────────────────────────────────

function NavBar({
  currentScreen,
  onNavigate,
}: {
  currentScreen: Screen;
  onNavigate: (s: Screen) => void;
}) {
  const tabs: { label: string; screen: Screen; step: string }[] = [
    { label: "Candidate Setup", screen: "SETUP", step: "1" },
    { label: "Interview Room", screen: "INTERVIEW", step: "2" },
    { label: "Feedback Scorecard", screen: "SCORECARD", step: "3" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold text-slate-900 tracking-tight">
              EvalAgent AI
            </span>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
              31-Day AI Cohort
            </span>
          </div>
          <div className="flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.screen}
                onClick={() => onNavigate(tab.screen)}
                className={`relative px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${currentScreen === tab.screen
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  }`}
              >
                <span className="hidden sm:inline">{tab.step}. </span>
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.step}</span>
                {currentScreen === tab.screen && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}

// ─── Screen 1: Candidate Setup ───────────────────────────────────────────────

function CandidateSetupScreen({
  candidates,
  selectedId,
  onSelect,
  onStart,
  isLoading,
}: {
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStart: () => void;
  isLoading: boolean;
}) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12">
      {/* Header */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium mb-4 border border-indigo-100">
          <User className="w-3.5 h-3.5" />
          Step 1 of 3
        </div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-3">
          Select Candidate Profile
        </h1>
        <p className="text-base text-slate-500 max-w-2xl leading-relaxed">
          The agent ingests learner missions, skipped days, and submissions to
          build a tailored interview strategy. Select a candidate to begin the
          adaptive technical assessment.
        </p>
      </div>

      {/* Candidate Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-10">
        {candidates.map((c) => {
          const isSelected = selectedId === c.member.id;
          const passedCount = c.missions.filter((m) => m.passed === true && !m.skipped).length;
          const skippedCount = c.missions.filter((m) => m.skipped).length;
          const failedCount = c.missions.filter((m) => m.passed === false && !m.skipped).length;
          const totalCohortDays = 31;
          const completedMissionsCount = c.signals?.missionsCompleted ?? passedCount;
          const passPercent = Math.round((completedMissionsCount / totalCohortDays) * 100);

          let tierBadge = "Advanced Cohort";
          let tierClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
          if (passPercent < 65) {
            tierBadge = "Developing Cohort";
            tierClass = "bg-amber-50 text-amber-700 border-amber-200";
          } else if (passPercent < 85) {
            tierBadge = "Proficient Cohort";
            tierClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
          }

          const initials = c.member.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2);

          return (
            <button
              key={c.member.id}
              onClick={() => onSelect(c.member.id)}
              className={`relative text-left p-5 rounded-xl border-2 transition-all duration-200 bg-white group ${isSelected
                  ? "border-indigo-600 ring-2 ring-indigo-600/20 shadow-lg shadow-indigo-600/5"
                  : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                }`}
            >
              {isSelected && (
                <div className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg shadow-indigo-600/30">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
              )}

              {/* Avatar + name */}
              <div className="flex items-start gap-3 mb-4">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${isSelected
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                    }`}
                >
                  {initials}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 text-sm truncate">
                    {c.member.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                    <Briefcase className="w-3 h-3" />
                    <span className="truncate">{c.member.jobRole}</span>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-2 mb-4 text-xs text-slate-500">
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{c.member.education}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 flex-shrink-0" />
                  <span>{c.member.yearsExperience} yrs experience</span>
                </div>
              </div>

              {/* Mission progress */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                  <span className="font-medium text-slate-700">31-Day Cohort Level</span>
                  <span className="font-semibold text-indigo-700">
                    {completedMissionsCount}/31 Days ({passPercent}%)
                  </span>
                </div>
                <ProgressBar
                  value={completedMissionsCount}
                  max={totalCohortDays}
                  color={isSelected ? "indigo" : passPercent >= 85 ? "indigo" : "emerald"}
                />
              </div>

              {/* Signal chips */}
              <div className="flex flex-wrap gap-1.5">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${tierClass}`}>
                  <Award className="w-2.5 h-2.5" />
                  {tierBadge}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Flame className="w-2.5 h-2.5" />
                  {c.signals.commitDays}d active
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {c.signals.missionsFirstTry} 1st-try
                </span>
                {skippedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-100">
                    {skippedCount} skipped
                  </span>
                )}
                {failedCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-red-50 text-red-600 border border-red-100">
                    {failedCount} failed
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* CTA */}
      <div className="flex justify-center">
        <button
          onClick={onStart}
          disabled={!selectedId || isLoading}
          className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 hover:shadow-indigo-700/30 transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLoading ? "Starting Interview..." : "Start Technical Interview"}
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}

// ─── Screen 2: Interview Room ────────────────────────────────────────────────

function InterviewRoomScreen({
  messages,
  onSend,
  onEndInterview,
  onViewScorecard,
  onStartAssessment,
  sessionId,
  questionCount,
  daysCovered,
  isTyping,
  isSending,
  hasEnded,
}: {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onEndInterview: () => void;
  onViewScorecard?: () => void;
  onStartAssessment?: () => void;
  sessionId: string;
  questionCount: number;
  daysCovered: number[];
  isTyping: boolean;
  isSending: boolean;
  hasEnded?: boolean;
}) {
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const minQ = 8;
  const minD = 4;
  const ruleStatus =
    questionCount >= minQ && daysCovered.length >= minD
      ? "Ready To Finish"
      : "In Progress";

  return (
    <div className="flex h-[calc(100vh-4rem)] mt-16">
      {/* ── Chat Stream (65%) ── */}
      <div className="flex-1 lg:w-[65%] flex flex-col min-w-0 border-r border-slate-200">
        {/* Chat header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                AI Technical Interviewer
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="relative flex h-2 w-2">
                  <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="text-xs text-emerald-600 font-medium">
                  {hasEnded ? "Interview Concluded" : "Interview In Progress"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200">
              <Clock className="w-3 h-3 mr-1.5 text-slate-400" />
              {sessionId}
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex animate-fade-in-up ${msg.role === "candidate" ? "justify-end" : "justify-start"
                }`}
            >
              <div className={`max-w-[85%] sm:max-w-[70%]`}>
                {msg.dayBadge && (
                  <div className="mb-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <BookOpen className="w-3 h-3" />
                      {msg.dayBadge}
                    </span>
                  </div>
                )}
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${msg.role === "candidate"
                      ? "bg-indigo-600 text-white rounded-br-md"
                      : "bg-slate-50 text-slate-700 border border-slate-200 rounded-bl-md shadow-sm"
                    }`}
                >
                  {msg.text}
                </div>
                <div
                  className={`mt-1 text-[10px] text-slate-400 ${msg.role === "candidate" ? "text-right" : ""
                    }`}
                >
                  {msg.timestamp.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start animate-fade-in-up">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-slate-400 rounded-full typing-dot-1" />
                  <span className="w-2 h-2 bg-slate-400 rounded-full typing-dot-2" />
                  <span className="w-2 h-2 bg-slate-400 rounded-full typing-dot-3" />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white">
          {hasEnded ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl animate-fade-in-up">
              <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>🏁 Technical Interview Concluded! Your feedback report is ready.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={onViewScorecard}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  View Feedback Scorecard
                </button>
                {onStartAssessment && (
                  <button
                    onClick={onStartAssessment}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 transition-all shadow-sm active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Start New Assessment
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your response to the AI interviewer..."
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-300 transition-all"
                disabled={isSending || isTyping}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isSending || isTyping}
                className="flex items-center justify-center w-11 h-11 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 active:scale-95 shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Right Sidebar (35%) ── */}
      <div className="hidden lg:flex w-[340px] flex-col bg-white overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Evaluation Rules Tracker */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Target className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Evaluation Rules Tracker
              </h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-500">Questions Asked</span>
                  <span className="font-semibold text-slate-700">
                    {Math.min(questionCount, minQ)} / {minQ} min
                  </span>
                </div>
                <ProgressBar
                  value={Math.min(questionCount, minQ)}
                  max={minQ}
                  color={questionCount >= minQ ? "emerald" : "indigo"}
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-500">Curriculum Days Covered</span>
                  <span className="font-semibold text-slate-700">
                    {Math.min(daysCovered.length, minD)} / {minD} min
                  </span>
                </div>
                <ProgressBar
                  value={Math.min(daysCovered.length, minD)}
                  max={minD}
                  color={daysCovered.length >= minD ? "emerald" : "indigo"}
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-slate-500">Rule Compliance:</span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ruleStatus === "Ready To Finish"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                      : "bg-amber-50 text-amber-700 border border-amber-100"
                    }`}
                >
                  {ruleStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Probed Modules */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Probed Curriculum Modules
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {daysCovered.length === 0 && (
                <span className="text-xs text-slate-400">
                  No modules probed yet
                </span>
              )}
              {daysCovered.map((day) => (
                <span
                  key={day}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-50 text-slate-600 border border-slate-200"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  Day {day}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Session stats */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Session Stats
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-lg font-bold text-slate-900">
                  {messages.filter((m) => m.role === "candidate").length}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">
                  Responses
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-lg font-bold text-slate-900">
                  {messages.filter((m) => m.role === "agent").length}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">
                  Questions
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* End Interview CTA */}
        {!hasEnded && (
          <div className="mt-auto p-6 border-t border-slate-100">
            <button
              onClick={onEndInterview}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-all duration-200 active:scale-[0.98] shadow-lg shadow-slate-900/15 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              End Interview
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Screen 3: Feedback Scorecard ────────────────────────────────────────────

function FeedbackScorecardScreen({
  feedback,
  candidateName,
  messages = [],
  onStartAssessment,
  onRestartCurrentCandidate,
}: {
  feedback: InterviewFeedback;
  candidateName: string;
  messages?: ChatMessage[];
  onStartAssessment: () => void;
  onRestartCurrentCandidate?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"ALL" | "IMPROVEMENT" | "SOLID">("ALL");

  let breakdown = feedback.dayWiseBreakdown || [];

  // ── Auto-generate day-wise breakdown from chat history if empty ──
  if (breakdown.length === 0 && messages && messages.length > 0) {
    const generated: DayWiseBreakdownItem[] = [];
    let curDayNum = 1;
    let curDayTitle = "Day 1: Technical Foundations";
    let curQ = "";

    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (m.role === "agent") {
        curQ = m.text;
        if (m.dayBadge) {
          curDayTitle = m.dayBadge;
          const match = m.dayBadge.match(/Day\s*(\d+)/i);
          if (match) curDayNum = parseInt(match[1]);
        }
      } else if (m.role === "candidate" && curQ) {
        const ans = m.text;
        const isWeak = ans.trim().length < 15 || /don't know|not sure|pata nahi|idk/i.test(ans);
        const itemScore = isWeak ? 4 : 8;
        const topicName = curDayTitle.replace(/Day\s*\d+:\s*/i, "");

        generated.push({
          dayNumber: curDayNum,
          dayTitle: curDayTitle,
          topic: topicName,
          moduleTitle: "Curriculum Module",
          question: curQ,
          answer: ans,
          score: itemScore,
          status: itemScore >= 8 ? "Excellent" : "Needs Improvement",
          keyConcept: topicName,
          evaluation: itemScore >= 8
            ? `Demonstrated solid technical understanding of ${topicName}.`
            : `Lacking technical depth on ${topicName}. Response was brief or skipped implementation mechanics.`,
          whereLacking: itemScore < 8
            ? `Needs improvement on ${topicName}. Focus on core trade-offs and implementation mechanics.`
            : `Strong overall response on ${topicName}. Focus on senior production edge cases.`,
          isStrong: itemScore >= 8,
          improvementTopic: itemScore < 8 ? topicName : undefined,
          strongTopic: itemScore >= 8 ? topicName : undefined,
          summaryNote: itemScore >= 8
            ? `Day ${curDayNum} (${topicName}): Strong technical response.`
            : `Day ${curDayNum} (${topicName}): Needs improvement on core technical depth.`,
          tools: ["Cohort Tooling"],
          objectives: ["Technical Mastery"]
        });
        curQ = "";
      }
    }
    breakdown = generated;
  }

  // Calculate mathematical readiness percentage score strictly from evaluated breakdown turns
  const validEvaluatedItems = breakdown.filter(
    (item) => item.answer && item.answer !== "(No response provided)" && !/don't know|not sure|pata nahi|idk/i.test(item.answer)
  );
  const totalEarnedPoints = validEvaluatedItems.reduce((acc, item) => acc + (item.score || 0), 0);
  const totalPossiblePoints = Math.max(8, breakdown.length) * 10;
  const score = breakdown.length === 0 || validEvaluatedItems.length === 0
    ? 0
    : Math.min(98, Math.max(0, Math.round((totalEarnedPoints / totalPossiblePoints) * 100)));

  const scoreLabel =
    score >= 85
      ? "Strong Hire Signal"
      : score >= 65
        ? "Moderate Readiness"
        : score > 0
          ? "Needs Development"
          : "Incomplete / No Answers";

  const scoreColor =
    score >= 85
      ? "text-indigo-600"
      : score >= 65
        ? "text-emerald-600"
        : score > 0
          ? "text-amber-600"
          : "text-red-600";

  const badgeClass =
    score >= 85
      ? "bg-indigo-50 text-indigo-700 border-indigo-100"
      : score >= 65
        ? "bg-emerald-50 text-emerald-700 border-emerald-100"
        : score > 0
          ? "bg-amber-50 text-amber-700 border-amber-100"
          : "bg-red-50 text-red-700 border-red-100";
  const filteredBreakdown = breakdown.filter((item) => {
    if (activeTab === "IMPROVEMENT") return item.score < 8;
    if (activeTab === "SOLID") return item.score >= 8;
    return true;
  });

  const needsImpCount = breakdown.filter((i) => i.score < 8).length;
  const solidCount = breakdown.filter((i) => i.score >= 8).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      {/* Executive Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 mb-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex-1">
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-4 border ${badgeClass}`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              {score === 0 ? "Interview Terminated · No Answers Provided" : "Interview Complete · Assessment Validated"}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-3">
              Technical Assessment Report
            </h1>
            <h2 className="text-sm font-medium text-indigo-600 mb-3">
              {candidateName}
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              {feedback.summary}
            </p>
          </div>
          <div className="flex-shrink-0 flex flex-col items-center gap-3">
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 text-center min-w-[180px] w-full">
              <div className={`text-4xl font-bold mb-1 ${scoreColor}`}>
                {score}%
              </div>
              <div className="text-xs font-medium text-slate-500 mb-2">
                Overall Readiness
              </div>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeClass}`}>
                <TrendingUp className="w-3 h-3" />
                {scoreLabel}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full print:hidden">
              <button
                onClick={onStartAssessment}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 transition-all duration-200 shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Start New Assessment
              </button>
              {onRestartCurrentCandidate && (
                <button
                  onClick={onRestartCurrentCandidate}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-xs hover:bg-indigo-100 transition-all duration-200 active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Restart ({candidateName})
                </button>
              )}
              <button
                onClick={() => window.print()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 font-medium text-xs hover:bg-slate-200 transition-all duration-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Report PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Strengths & Gaps Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Strengths */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center border border-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Demonstrated Strengths
            </h3>
          </div>
          <div className="space-y-3">
            {feedback.strengths.map((s, i) => (
              <div key={i} className="flex gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-600 leading-relaxed">{s}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Gaps */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center border border-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Identified Knowledge Gaps
            </h3>
          </div>
          <div className="space-y-3">
            {feedback.gaps.map((g, i) => (
              <div key={i} className="flex gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-600 leading-relaxed">{g}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center border border-indigo-100">
            <Lightbulb className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            Actionable Next Steps
          </h3>
        </div>
        <div className="space-y-3">
          {feedback.next.map((n, i) => (
            <div key={i} className="flex gap-3">
              <ArrowUpRight className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-slate-600 leading-relaxed">{n}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Day-wise Strong vs. Needs Improvement Topic Matrix ── */}
      {breakdown.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-1 border border-indigo-100">
                <BarChart3 className="w-3.5 h-3.5" />
                Day-by-Day Topic Breakdown
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Day-wise Improvement & Strong Topics Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Topic-level analysis per curriculum day to guide targeted learning.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-700 font-medium text-xs rounded-lg self-start sm:self-auto">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              {breakdown.length} Curriculum Days Analyzed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 🟢 Strong Topics List */}
            <div className="p-5 rounded-xl bg-emerald-50/60 border border-emerald-200/90 space-y-3">
              <div className="flex items-center justify-between font-bold text-xs text-emerald-900 border-b border-emerald-200/80 pb-2">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Demonstrated Strong Topics (Day-wise)
                </span>
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[11px]">
                  {breakdown.filter((i) => (i.score ?? 0) >= 8 || i.isStrong).length} Topics
                </span>
              </div>
              {breakdown.filter((i) => (i.score ?? 0) >= 8 || i.isStrong).length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">
                  No topics met the strong technical mastery threshold (&ge;8/10) in this session.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {breakdown
                    .filter((i) => (i.score ?? 0) >= 8 || i.isStrong)
                    .map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 text-xs bg-white p-3 rounded-lg border border-emerald-100 shadow-2xs"
                      >
                        <span className="font-bold text-white bg-emerald-600 px-2 py-0.5 rounded text-[10px] shrink-0 mt-0.5">
                          Day {item.dayNumber}
                        </span>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-900">
                            {item.topic || item.dayTitle}
                          </div>
                          <p className="text-emerald-800 text-[11px]">
                            Score {item.score}/10 · {item.evaluation || "Demonstrated solid technical grasp and clear trade-off understanding."}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* 🔴 Topics Needing Improvement List */}
            <div className="p-5 rounded-xl bg-amber-50/60 border border-amber-200/90 space-y-3">
              <div className="flex items-center justify-between font-bold text-xs text-amber-900 border-b border-amber-200/80 pb-2">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Topics Needing Improvement (Day-wise)
                </span>
                <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[11px]">
                  {breakdown.filter((i) => (i.score ?? 0) < 8 && !i.isStrong).length} Topics
                </span>
              </div>
              {breakdown.filter((i) => (i.score ?? 0) < 8 && !i.isStrong).length === 0 ? (
                <p className="text-xs text-slate-500 italic py-2">
                  Great job! All evaluated topics passed strong technical standards.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {breakdown
                    .filter((i) => (i.score ?? 0) < 8 && !i.isStrong)
                    .map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 text-xs bg-white p-3 rounded-lg border border-amber-100 shadow-2xs"
                      >
                        <span className="font-bold text-white bg-amber-600 px-2 py-0.5 rounded text-[10px] shrink-0 mt-0.5">
                          Day {item.dayNumber}
                        </span>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-900">
                            {item.topic || item.dayTitle}
                          </div>
                          <p className="text-amber-900 text-[11px] leading-relaxed">
                            {item.whereLacking || item.evaluation}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Day-wise Question & Answer Detailed Analysis Section ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-2 border border-indigo-100">
              <BookOpen className="w-3.5 h-3.5" />
              Day-by-Day Question & Answer Breakdown
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Detailed Topic Evaluation & Improvement Notes
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Review exact questions asked, candidate responses, scores, and day-wise technical gap analysis.
            </p>
          </div>

          {/* Filter Tabs */}
          {breakdown.length > 0 && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl print:hidden">
              <button
                onClick={() => setActiveTab("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "ALL"
                    ? "bg-white text-slate-900 shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                All ({breakdown.length})
              </button>
              <button
                onClick={() => setActiveTab("IMPROVEMENT")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "IMPROVEMENT"
                    ? "bg-white text-amber-700 shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Needs Improvement ({needsImpCount})
              </button>
              <button
                onClick={() => setActiveTab("SOLID")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeTab === "SOLID"
                    ? "bg-white text-emerald-700 shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                Solid / Excellent ({solidCount})
              </button>
            </div>
          )}
        </div>

        {/* Q&A Cards List */}
        {filteredBreakdown.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            No question evaluations match the selected filter.
          </div>
        ) : (
          <div className="space-y-6">
            {filteredBreakdown.map((item, idx) => {
              const itemScore = item.score ?? 0;
              const isNeedsImp = itemScore < 8;
              const statusPillClass =
                itemScore >= 8
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : itemScore >= 5
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-amber-50 text-amber-700 border-amber-200";

              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50 hover:bg-slate-50 transition-colors p-5 space-y-4"
                >
                  {/* Top Bar: Day, Topic & Score Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white shadow-sm">
                        <BookOpen className="w-3 h-3" />
                        Day {item.dayNumber}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {item.topic || item.dayTitle}
                      </span>
                      {item.moduleTitle && (
                        <span className="text-xs text-slate-400 font-medium">
                          ({item.moduleTitle})
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${statusPillClass}`}
                    >
                      <Target className="w-3 h-3" />
                      Score: {itemScore}/10 · {item.status}
                    </span>
                  </div>

                  {/* Question */}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-1.5">
                      <Bot className="w-4 h-4 text-indigo-600" />
                      Question Asked:
                    </div>
                    <p className="text-sm text-slate-800 bg-white p-3.5 rounded-lg border border-slate-200 font-medium leading-relaxed">
                      {item.question}
                    </p>
                  </div>

                  {/* Candidate Answer */}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-1.5">
                      <User className="w-4 h-4 text-slate-600" />
                      Candidate Response:
                    </div>
                    <p className="text-sm text-slate-700 bg-white p-3.5 rounded-lg border border-slate-200 leading-relaxed italic">
                      {item.answer || "(No response provided)"}
                    </p>
                  </div>

                  {/* Where Lacking / Improvement Details */}
                  <div
                    className={`p-4 rounded-xl border ${isNeedsImp
                        ? "bg-amber-50/60 border-amber-200"
                        : "bg-emerald-50/60 border-emerald-200"
                      }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold mb-1.5">
                      {isNeedsImp ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      )}
                      <span className={isNeedsImp ? "text-amber-900" : "text-emerald-900"}>
                        {isNeedsImp
                          ? "Where Candidate Needs Improvement on this Day / Topic:"
                          : "Demonstrated Technical Mastery:"}
                      </span>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${isNeedsImp ? "text-amber-800" : "text-emerald-800"
                        }`}
                    >
                      {item.whereLacking || item.evaluation}
                    </p>

                    {/* Tools and Objectives Tags */}
                    {(item.tools && item.tools.length > 0) || (item.objectives && item.objectives.length > 0) ? (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/50 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 mr-1">
                          Key Curriculum Focus:
                        </span>
                        {item.tools?.map((tool, tIdx) => (
                          <span
                            key={tIdx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-white text-slate-700 border border-slate-200 shadow-2xs"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Start Assessment Bottom Banner CTA ── */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 print:hidden">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            Ready for Next Technical Assessment
          </div>
          <h3 className="text-xl font-bold tracking-tight">
            Want to start another assessment or re-evaluate?
          </h3>
          <p className="text-sm text-slate-300 max-w-xl">
            You can immediately start a fresh technical interview session, choose another candidate profile, or retake the assessment for {candidateName}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
          {onRestartCurrentCandidate && (
            <button
              onClick={onRestartCurrentCandidate}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-white font-semibold text-xs border border-indigo-400/30 transition-all duration-200 active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-300" />
              Restart ({candidateName})
            </button>
          )}
          <button
            onClick={onStartAssessment}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/30 transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Start New Assessment
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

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

      const agentMsg: ChatMessage = {
        id: `msg-agent-end-${Date.now()}`,
        role: "agent",
        text: data.reply || "🏁 Interview Ended. Thank you for completing the technical interview! Your feedback scorecard has been generated.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, agentMsg]);

      if (data && data.feedback) {
        setFeedback(data.feedback);
      } else {
        setFeedback({
          summary: `${candidateName || "Candidate"} completed technical assessment.`,
          strengths: ["Attempted technical evaluation questions."],
          gaps: ["Needs deeper technical explanation on architecture trade-offs."],
          next: ["Review 31-day AI Cohort curriculum modules."],
          dayWiseBreakdown: []
        });
      }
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
    }
  }, [sessionId, candidateName]);

  return (
    <>
      <NavBar currentScreen={currentScreen} onNavigate={setCurrentScreen} />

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
