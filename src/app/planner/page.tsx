"use client";

import React from "react";
import { AppShell } from "@/components/AppShell";
import { useGabay } from "@/lib/store";
import type { LayoutDensity, PlannerTab } from "@/lib/types";
import { cn } from "@/lib/utils";

const MOODS = ["Calm", "Focused", "Grateful", "Tired", "Energized"];

export default function PlannerPage() {
  const {
    state,
    setPlannerTab,
    togglePriority,
    toggleHabit,
    setPlannerMood,
    setDailyNotes,
    updateSettings,
  } = useGabay();

  const tab = state.planner.activeTab;
  const density = state.settings.density;

  const setDensity = (nextDensity: LayoutDensity) => {
    if (nextDensity !== density) {
      updateSettings({ density: nextDensity });
    }
  };

  return (
    <AppShell>
      {/* Header + Planner Tabs + Layout Density */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-planner-soft text-on-module-planner-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                event_note
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Digital planner
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Thursday, December 10, 2026 — Time blocks, top priorities, habits, and reflection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <div
            role="tablist"
            aria-label="Planner period"
            className="inline-flex flex-wrap items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(["Daily", "Weekly", "Monthly", "Yearly"] as PlannerTab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                type="button"
                onClick={() => setPlannerTab(t)}
                className={cn(
                  "px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                  tab === t
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Layout density"
            className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(["Spacious", "Compact"] as LayoutDensity[]).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={density === d}
                onClick={() => setDensity(d)}
                className={cn(
                  "px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                  density === d
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Planner 2-Column Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Schedule / Period Horizon (7 cols) */}
        <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md transition-[box-shadow,border-color] duration-200 ease-out">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {tab} {tab === "Daily" ? "schedule" : "focus"}
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tab === "Daily"
                ? "6:00 AM – 9:00 PM"
                : tab === "Weekly"
                ? "Dec 06 – Dec 12, 2026"
                : tab === "Monthly"
                ? "December 2026"
                : "2026 Overview"}
            </span>
          </header>

          {tab === "Daily" ? (
            <div className={cn("flex flex-col", density === "Compact" ? "gap-1.5" : "gap-gutter-sm")}>
              {state.schedule.map((block) => (
                <div
                  key={block.id}
                  className={cn(
                    "flex items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant transition-all duration-150 ease-out",
                    density === "Compact" ? "p-gutter-sm" : "p-gutter-md",
                    block.bgClass
                  )}
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span
                      className={cn(
                        "font-mono text-label-md tabular-nums w-20 shrink-0",
                        block.accentClass,
                        "dark:text-dark-on-surface"
                      )}
                    >
                      {block.time}
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {block.title}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {block.meta}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm capitalize shrink-0">
                    {block.scope}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {state.goals
                .filter((g) => g.timeframe === tab)
                .map((goal) => {
                  const doneCount = goal.milestones.filter((m) => m.done).length;
                  const pct = goal.milestones.length
                    ? Math.round((doneCount / goal.milestones.length) * 100)
                    : 0;
                  return (
                    <div
                      key={goal.id}
                      className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {goal.title}
                        </p>
                        <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {goal.category} · Due {goal.deadline}
                      </p>
                      <div className="w-full h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-[width] duration-300 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              {state.goals.filter((g) => g.timeframe === tab).length === 0 && (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                  No {tab.toLowerCase()} goals scheduled yet.
                </p>
              )}
            </div>
          )}
        </article>

        {/* Right: Top 3 Priorities, Habits, Mood, Notes (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm transition-[box-shadow,border-color] duration-200 ease-out">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Top 3 priorities
            </h2>
            {state.planner.priorities.map((p) => (
              <label
                key={p.id}
                className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={p.done}
                  onChange={() => togglePriority(p.id)}
                  className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                />
                <span
                  className={cn(
                    "transition-colors duration-150 ease-out",
                    p.done &&
                      "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  )}
                >
                  {p.text}
                </span>
              </label>
            ))}
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm transition-[box-shadow,border-color] duration-200 ease-out">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Daily habits &amp; mood
            </h2>
            {state.planner.habits.map((h) => (
              <label
                key={h.id}
                className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={h.done}
                  onChange={() => toggleHabit(h.id)}
                  className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                />
                <span
                  className={cn(
                    "transition-colors duration-150 ease-out",
                    h.done &&
                      "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  )}
                >
                  {h.label}
                </span>
              </label>
            ))}

            <div className="pt-gutter-xs flex flex-wrap gap-1.5" role="group" aria-label="Daily mood">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={state.planner.mood === m}
                  onClick={() => setPlannerMood(m)}
                  className={cn(
                    "px-gutter-md py-1 rounded-full font-label text-label-sm transition-all duration-150 ease-out active:scale-[0.98]",
                    state.planner.mood === m
                      ? "bg-module-planner-soft text-on-module-planner-soft"
                      : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-xs transition-[box-shadow,border-color] duration-200 ease-out">
            <label
              htmlFor="planner-daily-notes"
              className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface"
            >
              Daily notes
            </label>
            <textarea
              id="planner-daily-notes"
              rows={3}
              value={state.planner.dailyNotes}
              onChange={(e) => setDailyNotes(e.target.value)}
              placeholder="Write your focus or reflection for today..."
              className="w-full p-gutter-sm rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </article>
        </div>
      </section>
    </AppShell>
  );
}
