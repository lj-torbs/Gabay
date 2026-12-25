"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Segmented } from "@/components/Segmented";
import { DateField } from "@/components/DateTimeFields";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { GoalItem, GoalCategory, GoalTimeframe, WorkspaceScope } from "@/lib/types";
import { TODAY_ISO, cn, formatFullDisplayDate, TODAY_YEAR } from "@/lib/utils";

const CATEGORY_STYLE: Record<GoalCategory, { color: string; icon: string }> = {
  Work: { color: "var(--color-module-tasks)", icon: "work" },
  Personal: { color: "var(--color-module-planner)", icon: "person" },
  Financial: { color: "var(--color-module-finance)", icon: "payments" },
  Health: { color: "var(--color-module-health)", icon: "favorite" },
  Spiritual: { color: "var(--color-module-spiritual)", icon: "self_improvement" },
};

function goalPct(g: GoalItem): number {
  const done = g.milestones.filter((m) => m.done).length;
  if (g.milestones.length) return Math.round((done / g.milestones.length) * 100);
  return g.target ? Math.min(100, Math.round(((g.current ?? 0) / g.target) * 100)) : 0;
}

export default function GoalsPage() {
  const { state, addGoal, toggleGoalMilestone } = useGabay();
  const [timeframe, setTimeframe] = useState<GoalTimeframe | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newTimeframe, setNewTimeframe] = useState<GoalTimeframe>("Monthly");
  const [newCategory, setNewCategory] = useState<GoalCategory>("Personal");
  const [newScope, setNewScope] = useState<WorkspaceScope>("personal");
  const [newDeadlineISO, setNewDeadlineISO] = useState(`${TODAY_YEAR}-12-31`);
  const [newFirstMilestone, setNewFirstMilestone] = useState("");
  const [formError, setFormError] = useState("");

  const visibleGoals =
    timeframe === "All"
      ? state.goals
      : state.goals.filter((g) => g.timeframe === timeframe);

  const stats = (() => {
    const total = visibleGoals.length;
    const complete = visibleGoals.filter((g) => goalPct(g) >= 100).length;
    const milestones = visibleGoals.reduce((n, g) => n + g.milestones.length, 0);
    const milestonesDone = visibleGoals.reduce((n, g) => n + g.milestones.filter((m) => m.done).length, 0);
    const avg = total ? Math.round(visibleGoals.reduce((n, g) => n + goalPct(g), 0) / total) : 0;
    return { total, complete, milestones, milestonesDone, avg };
  })();

  const openModal = () => {
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setFormError("");
    setModalOpen(false);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setFormError("Please enter a goal title.");
      return;
    }
    if (!newDeadlineISO) {
      setFormError("Please select a target deadline date.");
      return;
    }

    const milestoneLabel = newFirstMilestone.trim() || "Complete first milestone";
    addGoal({
      title: cleanTitle,
      timeframe: newTimeframe,
      category: newCategory,
      scope: newScope,
      deadline: formatFullDisplayDate(newDeadlineISO),
      deadlineISO: newDeadlineISO,
      milestones: [
        {
          id: `ms_${Date.now()}`,
          label: milestoneLabel,
          done: false,
        },
      ],
    });

    setNewTitle("");
    setNewTimeframe("Monthly");
    setNewCategory("Personal");
    setNewScope("personal");
    setNewDeadlineISO(`${TODAY_YEAR}-12-31`);
    setNewFirstMilestone("");
    setFormError("");
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-tasks-soft text-on-module-tasks-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                flag
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Goal organizer
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Break down daily, weekly, monthly, and yearly goals into trackable milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <Segmented kind="tabs" label="Filter goals by timeframe" value={timeframe} onChange={setTimeframe} options={["All", "Daily", "Weekly", "Monthly", "Yearly"] as const} />

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            Add goal
          </button>
        </div>
      </section>

      {/* Lead surface */}
      {visibleGoals.length > 0 && (
        <section
          aria-label="Goals overview"
          className="relative overflow-hidden rounded-2xl bg-hero text-white p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-lg"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full bg-white/5" />
          <span aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-hero-glow/10" />
          <div className="relative flex flex-col gap-gutter-sm min-w-0">
            <span className="font-label text-label-md uppercase tracking-wider text-white/70">
              {timeframe === "All" ? "All goals" : `${timeframe} goals`}
            </span>
            <span className="font-display text-5xl font-bold tabular-nums leading-none">
              {stats.complete}
              <span className="text-white/60 text-3xl"> / {stats.total}</span>
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-gutter-md py-1 rounded-full bg-white/15 font-label text-label-md tabular-nums">
                {stats.milestonesDone} of {stats.milestones} milestones done
              </span>
              <span className="font-body text-body-sm text-white/70">goals complete</span>
            </div>
          </div>
          <div
            role="img"
            aria-label={`${stats.avg}% average progress`}
            className="relative w-28 h-28 shrink-0 rounded-full grid place-items-center"
            style={{ background: `conic-gradient(var(--color-hero-ring) ${stats.avg}%, rgba(255,255,255,0.14) 0)` }}
          >
            <span className="absolute inset-[10px] rounded-full bg-hero" />
            <span className="relative flex flex-col items-center leading-none">
              <span className="font-display text-2xl font-bold tabular-nums">{stats.avg}%</span>
              <span className="font-label text-label-sm text-white/60 mt-1">average</span>
            </span>
          </div>
        </section>
      )}

      {/* Goals Grid */}
      {visibleGoals.length === 0 ? (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No {timeframe === "All" ? "" : `${timeframe.toLowerCase()} `}goals yet.
          </p>
          <button
            type="button"
            onClick={openModal}
            className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]"
          >
            Create your first goal
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {visibleGoals.map((goal) => {
            const pct = goalPct(goal);
            const { color, icon } = CATEGORY_STYLE[goal.category];
            const done = pct >= 100;

            return (
              <section
                key={goal.id}
                aria-label={goal.title}
                className="rounded-2xl p-gutter-lg flex flex-col gap-gutter-base h-full"
                style={{ backgroundColor: `color-mix(in srgb, ${color} 9%, transparent)` }}
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-start gap-gutter-sm min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl text-white inline-flex items-center justify-center shrink-0"
                      style={{ backgroundColor: color }}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {done ? "check_circle" : icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {goal.title}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Due {goal.deadline}
                      </p>
                    </div>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${goal.title} progress`}
                    className="relative w-14 h-14 shrink-0 rounded-full grid place-items-center"
                    style={{ background: `conic-gradient(${color} ${pct}%, color-mix(in srgb, ${color} 18%, transparent) 0)` }}
                  >
                    <span className="absolute inset-[6px] rounded-full bg-light-background dark:bg-dark-background" />
                    <span className="relative font-mono text-label-sm font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {pct}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span
                    className="px-2 py-0.5 rounded-full font-label text-label-sm text-white"
                    style={{ backgroundColor: color }}
                  >
                    {goal.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-white/10 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {goal.timeframe}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 dark:bg-white/10 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                    {goal.scope}
                  </span>
                </div>

                <ul className="flex flex-col divide-y divide-black/10 dark:divide-white/10">
                  {goal.milestones.map((m) => (
                    <li key={m.id}>
                      <label className="flex items-center gap-gutter-sm py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={m.done}
                          onChange={() => toggleGoalMilestone(goal.id, m.id)}
                          className="w-4 h-4 rounded"
                          style={{ accentColor: color }}
                        />
                        <span
                          className={cn(
                            "transition-colors duration-150 ease-out",
                            m.done &&
                              "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          )}
                        >
                          {m.label}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </section>
      )}

      {/* Add Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add new goal"
        description="Set a timeframe, category, and target date to track your progress."
      >
        <form onSubmit={handleAddGoal} noValidate className="flex flex-col gap-gutter-base">
          {formError && (
            <div
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="goal-title"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Goal title
            </label>
            <input
              id="goal-title"
              type="text"
              data-autofocus
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="e.g., Save emergency fund or Read 12 books"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-timeframe"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Timeframe
              </label>
              <Select
                id="goal-timeframe"
                value={newTimeframe}
                onChange={(e) => setNewTimeframe(e.target.value as GoalTimeframe)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-category"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Category
              </label>
              <Select
                id="goal-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as GoalCategory)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Financial">Financial</option>
                <option value="Health">Health</option>
                <option value="Spiritual">Spiritual</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <Select
                id="goal-scope"
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as WorkspaceScope)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-deadline"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Target deadline
              </label>
              <DateField
                id="goal-deadline"
                
                min={TODAY_ISO}
                value={newDeadlineISO}
                onChange={(e) => {
                  setNewDeadlineISO(e.target.value);
                  if (formError) setFormError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="goal-milestone"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              First milestone (optional)
            </label>
            <input
              id="goal-milestone"
              type="text"
              value={newFirstMilestone}
              onChange={(e) => setNewFirstMilestone(e.target.value)}
              placeholder="e.g., Outline action plan"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={closeModal}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save goal
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
