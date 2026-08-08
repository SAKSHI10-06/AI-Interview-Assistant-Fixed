"use client";

import { ArrowRight, ShieldCheck, Sparkles, User } from "lucide-react";
import type { Candidate } from "@/lib/types";
import { CohortStatsHeader } from "./CohortStatsHeader";

interface CandidateSetupScreenProps {
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStart: () => void;
  isLoading: boolean;
}

export function CandidateSetupScreen({
  candidates,
  selectedId,
  onSelect,
  onStart,
  isLoading,
}: CandidateSetupScreenProps) {
  const activeCandidate = candidates.find((candidate) => candidate.member.id === selectedId) ?? candidates[0] ?? null;

  if (!activeCandidate) {
    return null;
  }

  const passedCount = activeCandidate.missions.filter((mission) => mission.passed === true && !mission.skipped).length;
  const totalMissions = activeCandidate.missions.length;
  const passPercent = Math.round((passedCount / totalMissions) * 100);
  const activeSignals = [
    `${activeCandidate.signals.commitDays}d active`,
    `${activeCandidate.signals.missionsFirstTry} first-try`,
    `${activeCandidate.signals.missionsCompleted} missions logged`,
  ];
  const latestMission = activeCandidate.missions
    .filter((mission) => mission.passed || mission.skipped)
    .slice(-1)[0];

  const skippedCount = activeCandidate.missions.filter((mission) => mission.skipped).length;
  const failedCount = activeCandidate.missions.filter((mission) => mission.passed === false).length;
  const firstTryCount = activeCandidate.signals.missionsFirstTry;
  const activeDays = activeCandidate.signals.commitDays;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(6,182,212,0.18),transparent_35%),linear-gradient(135deg,#f8fcff_0%,#ecfeff_100%)] px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[28px] border border-white/80 bg-white/80 p-8 shadow-[0_20px_80px_-24px_rgba(15,23,42,0.35)] backdrop-blur-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
              <User className="h-3.5 w-3.5" />
              Step 1 of 3
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Pick the profile that deserves the next challenge.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              Select a candidate profile to review experience, mission progress, and activity signals before starting the interview.
            </p>
          </div>

          <CohortStatsHeader />
          <div className="hidden">
            <div className="flex items-center gap-2 text-sm font-medium text-cyan-100">
              <Sparkles className="h-4 w-4" />
              Selected profile
            </div>
            <h2 className="mt-4 text-2xl font-semibold">{activeCandidate.member.name}</h2>
            <p className="mt-2 text-sm leading-7 text-cyan-100">
              {activeCandidate.member.jobRole} · {activeCandidate.member.yearsExperience} years experience · {activeCandidate.member.education}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {activeSignals.map((signal) => (
                <span key={signal} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm text-white/90">
                  {signal}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[28px] border border-slate-200 bg-white/80 p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.25)] backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Candidate roster</p>
                <p className="mt-1 text-sm text-slate-500">Choose a candidate to review their profile.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
                {candidates.length} profiles
              </span>
            </div>

            <div className="mt-6 max-h-[58vh] space-y-3 overflow-y-auto pr-1">
              {candidates.map((candidate) => {
                const isSelected = activeCandidate.member.id === candidate.member.id;
                const passedCount = candidate.missions.filter((mission) => mission.passed === true && !mission.skipped).length;
                const totalMissions = candidate.missions.length;
                const passPercent = Math.round((passedCount / totalMissions) * 100);
                const initials = candidate.member.name
                  .split(" ")
                  .map((word) => word[0])
                  .join("")
                  .slice(0, 2);

                return (
                  <button
                    key={candidate.member.id}
                    onClick={() => onSelect(candidate.member.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-all duration-200 ${
                      isSelected
                        ? "border-cyan-600 bg-cyan-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${isSelected ? "bg-cyan-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                        {initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">{candidate.member.name}</p>
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${candidate.member.status === "Strong" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {candidate.member.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm text-slate-500">{candidate.member.jobRole}</p>
                        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                          <span>{passedCount}/{totalMissions} missions</span>
                          <span className="font-semibold text-slate-700">{passPercent}%</span>
                        </div>
                        <div className="mt-2 h-1.5 rounded-full bg-slate-200">
                          <div className="h-1.5 rounded-full bg-cyan-600" style={{ width: `${passPercent}%` }} />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white/80 p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.25)] backdrop-blur-xl lg:sticky lg:top-24 lg:self-start">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-cyan-600" />
              Profile snapshot
            </div>
            <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">{activeCandidate.member.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{activeCandidate.member.jobRole}</p>
                </div>
                <div className="rounded-full bg-cyan-600 px-3 py-1 text-sm font-medium text-white">
                  {activeCandidate.member.status}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Experience</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{activeCandidate.member.yearsExperience} yrs</p>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Education</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{activeCandidate.member.education}</p>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Progress</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{passPercent}%</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Mission completion</span>
                  <span className="font-semibold text-slate-900">{passedCount}/{totalMissions}</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-cyan-600" style={{ width: `${passPercent}%` }} />
                </div>
              </div>

              <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Latest milestone</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {latestMission?.title ?? "No mission title available"}
                    </p>
                  </div>
                  <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
                    {latestMission?.passed ? "passed" : latestMission?.skipped ? "skipped" : "review"}
                  </span>
                </div>
                <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Completed</p>
                    <p className="mt-1 font-semibold text-slate-900">{passedCount} missions</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Needs attention</p>
                    <p className="mt-1 font-semibold text-slate-900">{skippedCount + failedCount} items</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1 text-sm font-medium text-cyan-700">
                  {firstTryCount} first-try missions
                </span>
                <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
                  {activeDays} active days
                </span>
              </div>

              <div className="mt-6">
                <button
                  onClick={onStart}
                  disabled={!selectedId || isLoading}
                  className="group flex w-full items-center justify-center gap-2.5 rounded-full bg-cyan-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition-all duration-200 hover:bg-cyan-700 hover:shadow-cyan-700/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isLoading ? "Starting Interview..." : "Start Technical Interview"}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
