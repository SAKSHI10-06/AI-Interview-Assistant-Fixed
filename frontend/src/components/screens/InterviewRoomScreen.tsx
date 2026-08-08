"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  MessageSquare,
  Progress,
  Send,
  Target,
} from "lucide-react";
import type { ChatMessage } from "./types";

function ProgressBar({
  value,
  max = 100,
  color = "cyan",
}: {
  value: number;
  max?: number;
  color?: "cyan" | "emerald" | "amber";
}) {
  const pct = Math.min((value / max) * 100, 100);
  const colorMap = {
    cyan: "bg-cyan-600",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
  };

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-2 rounded-full ${colorMap[color]} transition-all duration-700 ease-out`} style={{ width: `${pct}%` }} />
    </div>
  );
}

interface InterviewRoomScreenProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onEndInterview: () => void;
  onViewScorecard: () => void;
  onStartAssessment?: () => void;
  sessionId: string;
  questionCount: number;
  daysCovered: number[];
  isTyping: boolean;
  isSending: boolean;
  hasEnded?: boolean;
}

export function InterviewRoomScreen({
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
}: InterviewRoomScreenProps) {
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
  const ruleStatus = questionCount >= minQ && daysCovered.length >= minD ? "Ready To Finish" : "In Progress";

  return (
    <div className="mt-16 flex h-[calc(100vh-4rem)]">
      <div className="flex min-w-0 flex-1 flex-col border-r border-slate-200 lg:w-[65%]">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-600">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">AI Technical Interviewer</h2>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-medium text-emerald-600">Interview In Progress</span>
              </div>
            </div>
          </div>
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono text-slate-500">
            <Clock className="mr-1.5 h-3 w-3 text-slate-400" />
            {sessionId}
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex animate-fade-in-up ${msg.role === "candidate" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] sm:max-w-[70%]`}>
                {msg.dayBadge && (
                  <div className="mb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-100 bg-cyan-50 px-2.5 py-1 text-xs font-medium text-cyan-700">
                      <BookOpen className="h-3 w-3" />
                      {msg.dayBadge}
                    </span>
                  </div>
                )}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${msg.role === "candidate" ? "rounded-br-md bg-cyan-600 text-white" : "rounded-bl-md border border-slate-200 bg-slate-50 text-slate-700 shadow-sm"}`}>
                  {msg.text}
                </div>
                <div className={`mt-1 text-[10px] text-slate-400 ${msg.role === "candidate" ? "text-right" : ""}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex animate-fade-in-up justify-start">
              <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="typing-dot-1 h-2 w-2 rounded-full bg-slate-400" />
                  <span className="typing-dot-2 h-2 w-2 rounded-full bg-slate-400" />
                  <span className="typing-dot-3 h-2 w-2 rounded-full bg-slate-400" />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="border-t border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your response to the interviewer..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-600/20"
              disabled={isSending || isTyping}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isSending || isTyping}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-md shadow-cyan-600/20 transition-all duration-200 hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="hidden w-85 flex-col overflow-y-auto bg-white lg:flex">
        <div className="space-y-6 p-6">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <Target className="h-4 w-4 text-cyan-600" />
              <h3 className="text-sm font-semibold text-slate-900">Evaluation Rules Tracker</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Questions Asked</span>
                  <span className="font-semibold text-slate-700">{Math.min(questionCount, minQ)} / {minQ} min</span>
                </div>
                <ProgressBar value={Math.min(questionCount, minQ)} max={minQ} color={questionCount >= minQ ? "emerald" : "cyan"} />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Curriculum Days Covered</span>
                  <span className="font-semibold text-slate-700">{Math.min(daysCovered.length, minD)} / {minD} min</span>
                </div>
                <ProgressBar value={Math.min(daysCovered.length, minD)} max={minD} color={daysCovered.length >= minD ? "emerald" : "cyan"} />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs text-slate-500">Rule Compliance:</span>
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${ruleStatus === "Ready To Finish" ? "border border-emerald-100 bg-emerald-50 text-emerald-700" : "border border-amber-100 bg-amber-50 text-amber-700"}`}>
                  {ruleStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          <div>
            <div className="mb-4 flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-600" />
              <h3 className="text-sm font-semibold text-slate-900">Probed Curriculum Modules</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {daysCovered.length === 0 && <span className="text-xs text-slate-400">No modules probed yet</span>}
              {daysCovered.map((day) => (
                <span key={day} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  Day {day}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100" />

          <div>
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-cyan-600" />
              <h3 className="text-sm font-semibold text-slate-900">Session Stats</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="text-lg font-bold text-slate-900">{messages.filter((m) => m.role === "candidate").length}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500">Responses</div>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="text-lg font-bold text-slate-900">{messages.filter((m) => m.role === "agent").length}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500">Questions</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-auto border-t border-slate-100 p-6">
          <button
            onClick={onEndInterview}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all duration-200 hover:bg-slate-800 active:scale-[0.98]"
          >
            <BarChart3 className="h-4 w-4" />
            End Interview
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
