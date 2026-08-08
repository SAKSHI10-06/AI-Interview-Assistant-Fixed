"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Download,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  User,
} from "lucide-react";
import type { DayWiseBreakdownItem, InterviewFeedback } from "@/lib/types";
import type { ChatMessage } from "./types";

interface FeedbackScorecardScreenProps {
  feedback: InterviewFeedback;
  candidateName: string;
  messages?: ChatMessage[];
  onStartAssessment: () => void;
  onRestartCurrentCandidate?: () => void;
}

export function FeedbackScorecardScreen({
  feedback,
  candidateName,
  messages = [],
  onStartAssessment,
  onRestartCurrentCandidate,
}: FeedbackScorecardScreenProps) {
  const [activeTab, setActiveTab] = useState<"ALL" | "IMPROVEMENT" | "SOLID">("ALL");

  let breakdown = feedback.dayWiseBreakdown || [];

  if (breakdown.length === 0 && messages.length > 0) {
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
          objectives: ["Technical Mastery"],
        });
        curQ = "";
      }
    }
    breakdown = generated;
  }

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
      ? "text-cyan-600"
      : score >= 65
        ? "text-emerald-600"
        : score > 0
          ? "text-amber-600"
          : "text-red-600";

  const badgeClass =
    score >= 85
      ? "bg-cyan-50 text-cyan-700 border-cyan-100"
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
    <div className="min-h-screen bg-slate-50 px-4 pb-10 pt-20 sm:px-6">
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 hidden border-b border-slate-200 pb-4 print:block">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight text-slate-900">EvalAgent AI</div>
              <div className="text-sm text-slate-500">Technical assessment report</div>
            </div>
          </div>
          <div className="text-right text-sm text-slate-500">
            <div className="font-semibold text-slate-900">{candidateName}</div>
            <div>{new Date().toLocaleDateString()}</div>
          </div>
        </div>
      </div>

      <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_190px] lg:items-center">
          <div>
            <div className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeClass}`}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {score === 0 ? "Interview Terminated · No Answers Provided" : "Interview Complete · Assessment Validated"}
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">Technical assessment report</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span className="font-semibold text-slate-900">{candidateName}</span><span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" /><span className="text-slate-500">Generated {new Date().toLocaleDateString()}</span></div>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{feedback.summary}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Overall readiness</div>
            <div className={`mt-2 text-4xl font-semibold tracking-tighter ${scoreColor}`}>{score}<span className="text-lg">%</span></div>
            <div className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"><div className="animate-progress h-full rounded-full bg-cyan-600" style={{ width: `${score}%` }} /></div>
            <div className={`mt-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeClass}`}>
              <TrendingUp className="h-3.5 w-3.5" />
              {scoreLabel}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-4 print:hidden sm:px-6">
          <button onClick={onStartAssessment} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-cyan-700">
            <Sparkles className="h-3.5 w-3.5" />
            Start New Assessment
          </button>
          {onRestartCurrentCandidate && (
            <button onClick={onRestartCurrentCandidate} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700 transition-colors hover:bg-cyan-100">
              <Sparkles className="h-3.5 w-3.5" />
              Restart ({candidateName})
            </button>
          )}
          <button onClick={() => window.print()} className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50">
            <Download className="h-3.5 w-3.5" />
            Download Report PDF
          </button>
        </div>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Demonstrated Strengths</h3>
          </div>
          <div className="space-y-2 border-t border-emerald-100 pt-3">
            {feedback.strengths.map((s, i) => (
              <div key={i} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <p className="text-sm leading-relaxed text-slate-600">{s}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-amber-100 bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">Identified Knowledge Gaps</h3>
          </div>
          <div className="space-y-2 border-t border-amber-100 pt-3">
            {feedback.gaps.map((g, i) => (
              <div key={i} className="flex gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <p className="text-sm leading-relaxed text-slate-600">{g}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-cyan-100 bg-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-cyan-600" />
          <h3 className="text-sm font-bold text-slate-900">Actionable Next Steps</h3>
        </div>
        <div className="space-y-2 border-t border-cyan-100 pt-3">
          {feedback.next.map((n, i) => (
            <div key={i} className="flex gap-3">
              <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500" />
              <p className="text-sm leading-relaxed text-slate-600">{n}</p>
            </div>
          ))}
        </div>
      </div>

      {breakdown.length > 0 && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
            <div>
              <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                <BarChart3 className="h-3.5 w-3.5" />
                Day-by-Day Topic Breakdown
              </div>
              <h2 className="text-base font-bold text-slate-900">Day-wise improvement & strong topics</h2>
              <p className="mt-0.5 text-xs text-slate-500">Topic-level analysis per curriculum day to guide targeted learning.</p>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 sm:self-auto">
              <BookOpen className="h-3.5 w-3.5 text-cyan-600" />
              {breakdown.length} Curriculum Days Analyzed
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-emerald-200/90 bg-emerald-50/60 p-4">
              <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2 text-xs font-bold text-emerald-900">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Demonstrated Strong Topics (Day-wise)
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">
                  {breakdown.filter((i) => (i.score ?? 0) >= 8 || i.isStrong).length} Topics
                </span>
              </div>
              {breakdown.filter((i) => (i.score ?? 0) >= 8 || i.isStrong).length === 0 ? (
                <p className="py-2 text-xs italic text-slate-500">No topics met the strong technical mastery threshold (&ge;8/10) in this session.</p>
              ) : (
                <div className="space-y-2.5">
                  {breakdown.filter((i) => (i.score ?? 0) >= 8 || i.isStrong).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-emerald-100 bg-white p-3 text-xs">
                      <span className="mt-0.5 shrink-0 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">Day {item.dayNumber}</span>
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900">{item.topic || item.dayTitle}</div>
                        <p className="text-[11px] text-emerald-800">Score {item.score}/10 · {item.evaluation || "Demonstrated solid technical grasp and clear trade-off understanding."}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-amber-200/90 bg-amber-50/60 p-4">
              <div className="flex items-center justify-between border-b border-amber-200/80 pb-2 text-xs font-bold text-amber-900">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Topics Needing Improvement (Day-wise)
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
                  {breakdown.filter((i) => (i.score ?? 0) < 8 && !i.isStrong).length} Topics
                </span>
              </div>
              {breakdown.filter((i) => (i.score ?? 0) < 8 && !i.isStrong).length === 0 ? (
                <p className="py-2 text-xs italic text-slate-500">Great job! All evaluated topics passed strong technical standards.</p>
              ) : (
                <div className="space-y-2.5">
                  {breakdown.filter((i) => (i.score ?? 0) < 8 && !i.isStrong).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-amber-100 bg-white p-3 text-xs">
                      <span className="mt-0.5 shrink-0 rounded bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">Day {item.dayNumber}</span>
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900">{item.topic || item.dayTitle}</div>
                        <p className="text-[11px] leading-relaxed text-amber-900">{item.whereLacking || item.evaluation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700">
              <BookOpen className="h-3.5 w-3.5" />
              Question-by-question review
            </div>
            <h2 className="text-base font-bold text-slate-900">Detailed topic evaluation</h2>
            <p className="mt-1 text-xs text-slate-500">Questions, responses, and focused feedback.</p>
          </div>

          {breakdown.length > 0 && (
            <div className="flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 print:hidden">
              <button onClick={() => setActiveTab("ALL")} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${activeTab === "ALL" ? "bg-white text-slate-900 shadow-sm font-semibold" : "text-slate-600 hover:text-slate-900"}`}>
                All ({breakdown.length})
              </button>
              <button onClick={() => setActiveTab("IMPROVEMENT")} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${activeTab === "IMPROVEMENT" ? "bg-white text-amber-700 shadow-sm font-semibold" : "text-slate-600 hover:text-slate-900"}`}>
                Needs Improvement ({needsImpCount})
              </button>
              <button onClick={() => setActiveTab("SOLID")} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${activeTab === "SOLID" ? "bg-white text-emerald-700 shadow-sm font-semibold" : "text-slate-600 hover:text-slate-900"}`}>
                Solid / Excellent ({solidCount})
              </button>
            </div>
          )}
        </div>

        {filteredBreakdown.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">No question evaluations match the selected filter.</div>
        ) : (
          <div className="space-y-4">
            {filteredBreakdown.map((item, idx) => {
              const itemScore = item.score ?? 0;
              const isNeedsImp = itemScore < 8;
              const statusPillClass = itemScore >= 8 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : itemScore >= 5 ? "bg-cyan-50 text-cyan-700 border-cyan-200" : "bg-amber-50 text-amber-700 border-amber-200";

              return (
                <div key={idx} className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                        <BookOpen className="h-3 w-3" />
                        Day {item.dayNumber}
                      </span>
                      
                      {item.moduleTitle && <span className="text-xs font-medium text-slate-400">({item.moduleTitle})</span>}
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${statusPillClass}`}>
                      <Target className="h-3 w-3" />
                      Score: {itemScore}/10 · {item.status}
                    </span>
                  </div>

                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                      <Bot className="h-4 w-4 text-cyan-600" />
                      Question Asked:
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-slate-800">{item.question}</p>
                  </div>

                  <div className="mt-4 rounded-lg bg-slate-50 p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                      <User className="h-4 w-4 text-slate-600" />
                      Candidate Response:
                    </div>
                    <p className="text-sm leading-relaxed italic text-slate-700">{item.answer || "(No response provided)"}</p>
                  </div>

                  <div className={`mt-4 rounded-lg border p-4 ${isNeedsImp ? "border-amber-100 bg-amber-50/70" : "border-emerald-100 bg-emerald-50/70"}`}>
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-bold">
                      {isNeedsImp ? <AlertTriangle className="h-4 w-4 text-amber-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      <span className={isNeedsImp ? "text-amber-900" : "text-emerald-900"}>
                        {isNeedsImp ? "Where Candidate Needs Improvement on this Day / Topic:" : "Demonstrated Technical Mastery:"}
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed ${isNeedsImp ? "text-amber-800" : "text-emerald-800"}`}>
                      {item.whereLacking || item.evaluation}
                    </p>

                    {(item.tools && item.tools.length > 0) || (item.objectives && item.objectives.length > 0) ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/50 pt-2.5">
                        <span className="mr-1 text-[11px] font-semibold text-slate-500">Key Curriculum Focus:</span>
                        {item.tools?.map((tool, tIdx) => (
                          <span key={tIdx} className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700">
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
    </div>
    </div>
  );
}
