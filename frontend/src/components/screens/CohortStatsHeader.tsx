"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, BarChart3, Users } from "lucide-react";

type CohortStats = { totalCandidates: number; avgPassRate: number; completedInterviews: number; pendingInterviews: number };

const metricItems = [
  { key: "totalCandidates", label: "Total Pool", icon: Users },
  { key: "avgPassRate", label: "Avg Pass Rate", icon: BarChart3 },
  { key: "readiness", label: "Readiness", icon: BadgeCheck },
] as const;

export function CohortStatsHeader() {
  const [stats, setStats] = useState<CohortStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCohortStats() {
      try {
        const backendBase = (process.env.NEXT_PUBLIC_FASTAPI_BACKEND_URL || process.env.FASTAPI_BACKEND_URL || "http://127.0.0.1:8001").replace(/\/+$/, "");
        const url = backendBase.endsWith("/api/cohort-stats") ? backendBase : `${backendBase}/api/cohort-stats`;
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load cohort stats");
        const data: CohortStats = await response.json();
        setStats(data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.warn("Cohort metrics are unavailable; showing default values.", error);
        setStats({ totalCandidates: 0, avgPassRate: 0, completedInterviews: 0, pendingInterviews: 0 });
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadCohortStats();
    return () => controller.abort();
  }, []);

  return (
    <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-700 p-6 text-white shadow-[0_18px_45px_-24px_rgba(8,145,178,0.65)]">
      <div className="flex items-center justify-between gap-4">
        <div><p className="text-sm font-semibold">Cohort Performance Summary</p><p className="mt-1 text-xs text-cyan-100">Live mission readiness across the cohort</p></div>
        <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-medium">Live Metrics</span>
      </div>
      <div className="mt-5 grid grid-cols-3 overflow-hidden rounded-xl border border-white/15 bg-white/10 divide-x divide-white/15">
        {metricItems.map(({ key, label, icon: Icon }) => {
          const value = !stats ? "—" : key === "avgPassRate" ? `${stats.avgPassRate}%` : key === "readiness" ? `${stats.completedInterviews}/${stats.totalCandidates}` : stats.totalCandidates;
          return <div key={key} className="p-3"><Icon className="h-4 w-4 text-cyan-100" />{isLoading ? <div className="mt-3 h-6 w-12 animate-pulse rounded bg-white/20" /> : <p className="mt-2 text-xl font-semibold tracking-tight">{stats ? value : "-"}</p>}<p className="mt-1 text-[11px] text-cyan-100">{label}</p></div>;
        })}
      </div>
      <p className="mt-4 text-[11px] text-cyan-100">{stats ? `${stats.pendingInterviews} interview${stats.pendingInterviews === 1 ? "" : "s"} pending` : isLoading ? "Loading live cohort metrics…" : "Metrics are unavailable"}</p>
    </section>
  );
}
