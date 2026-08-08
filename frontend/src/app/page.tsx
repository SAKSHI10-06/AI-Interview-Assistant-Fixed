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
                className={`relative px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  currentScreen === tab.screen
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
              className={`relative text-left p-5 rounded-xl border-2 transition-all duration-200 bg-white group ${
                isSelected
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
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    isSelected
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
  sessionId,
  questionCount,
  daysCovered,
  isTyping,
  isSending,
}: {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onEndInterview: () => void;
  sessionId: string;
  questionCount: number;
  daysCovered: number[];
  isTyping: boolean;
  isSending: boolean;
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
                  Interview In Progress
                </span>
              </div>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200">
            <Clock className="w-3 h-3 mr-1.5 text-slate-400" />
            {sessionId}
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex animate-fade-in-up ${
                msg.role === "candidate" ? "justify-end" : "justify-start"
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
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === "candidate"
                      ? "bg-indigo-600 text-white rounded-br-md"
                      : "bg-slate-50 text-slate-700 border border-slate-200 rounded-bl-md shadow-sm"
                  }`}
                >
                  {msg.text}
                </div>
                <div
                  className={`mt-1 text-[10px] text-slate-400 ${
                    msg.role === "candidate" ? "text-right" : ""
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
          <div className="flex items-center gap-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your response to the interviewer..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-300 transition-all"
              disabled={isSending || isTyping}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isSending || isTyping}
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 active:scale-95 shadow-md shadow-indigo-600/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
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
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    ruleStatus === "Ready To Finish"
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
        <div className="mt-auto p-6 border-t border-slate-100">
          <button
            onClick={onEndInterview}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-all duration-200 active:scale-[0.98] shadow-lg shadow-slate-900/15"
          >
            <BarChart3 className="w-4 h-4" />
            End Interview
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Screen 3: Feedback Scorecard ────────────────────────────────────────────

function FeedbackScorecardScreen({
  feedback,
  candidateName,
}: {
  feedback: InterviewFeedback;
  candidateName: string;
}) {
  // Extract readiness score from summary
  const scoreMatch = feedback.summary.match(/readiness score:\s*(\d+)%/i) || feedback.summary.match(/(\d+)%/);
  const score = scoreMatch ? parseInt(scoreMatch[1]) : 0;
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
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 text-center min-w-[160px] w-full">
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
            <button
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition-all duration-200 shadow-sm print:hidden"
            >
              <Download className="w-3.5 h-3.5" />
              Download Report PDF
            </button>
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
      <div className="bg-white rounded-xl border border-slate-200 p-6">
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
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("SETUP");
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [questionCount, setQuestionCount] = useState(0);
  const [daysCovered, setDaysCovered] = useState<number[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [candidateName, setCandidateName] = useState("");

  const candidates = candidatesData.candidates;

  // ── Start Interview ──
  const handleStartInterview = useCallback(async () => {
    if (!selectedCandidateId) return;
    const candidate = candidates.find((c) => c.member.id === selectedCandidateId);
    if (!candidate) return;

    setIsStarting(true);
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
        text: data.reply,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, agentMsg]);

      if (data.feedback) {
        setFeedback(data.feedback);
        setTimeout(() => setCurrentScreen("SCORECARD"), 1200);
      }
    } catch (err) {
      console.error("Failed to end interview:", err);
      setIsTyping(false);
    }
  }, [sessionId]);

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
          sessionId={sessionId}
          questionCount={questionCount}
          daysCovered={daysCovered}
          isTyping={isTyping}
          isSending={isSending}
        />
      )}

      {currentScreen === "SCORECARD" && feedback && (
        <FeedbackScorecardScreen
          feedback={feedback}
          candidateName={candidateName}
        />
      )}
    </>
  );
}
