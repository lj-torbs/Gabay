"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { GoalCategory, GoalTimeframe, WorkspaceScope } from "@/lib/types";
import { ANCHOR_TODAY_ISO, cn, formatFullDisplayDate } from "@/lib/utils";

const CATEGORY_BADGES: Record<GoalCategory, string> = {
  Work: "bg-module-tasks-soft text-on-module-tasks-soft",
  Personal: "bg-module-planner-soft text-on-module-planner-soft",
  Financial: "bg-module-finance-soft text-on-module-finance-soft",
  Health: "bg-module-health-soft text-on-module-health-soft",
  Spiritual: "bg-module-spiritual-soft text-on-module-spiritual-soft",
};

export default function GoalsPage() {
  const { state, addGoal, toggleGoalMilestone } = useGabay();
  const [timeframe, setTimeframe] = useState<GoalTimeframe | "All">("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newTimeframe, setNewTimeframe] = useState<GoalTimeframe>("Monthly");
  const [newCategory, setNewCategory] = useState<GoalCategory>("Personal");
  const [newScope, setNewScope] = useState<WorkspaceScope>("personal");
  const [newDeadlineISO, setNewDeadlineISO] = useState("2026-12-31");
  const [newFirstMilestone, setNewFirstMilestone] = useState("");
  const [formError, setFormError] = useState("");

  const visibleGoals =
    timeframe === "All"
      ? state.goals
      : state.goals.filter((g) => g.timeframe === timeframe);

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
    setNewDeadlineISO("2026-12-31");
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
          <div
            role="tablist"
            aria-label="Filter goals by timeframe"
            className="inline-flex flex-wrap p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(["All", "Daily", "Weekly", "Monthly", "Yearly"] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                role="tab"
                aria-selected={timeframe === tf}
                onClick={() => setTimeframe(tf)}
                className={cn(
                  "px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                  timeframe === tf
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                )}
              >
                {tf}
              </button>
            ))}
          </div>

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
            const doneCount = goal.milestones.filter((m) => m.done).length;
            const pct = goal.milestones.length
              ? Math.round((doneCount / goal.milestones.length) * 100)
              : goal.target
              ? Math.min(100, Math.round(((goal.current ?? 0) / goal.target) * 100))
              : 0;

            return (
              <article
                key={goal.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-base h-full transition-[box-shadow,border-color,background-color] duration-200 ease-out hover:shadow-md"
              >
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-gutter-xs mb-1.5">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full font-label text-label-sm",
                          CATEGORY_BADGES[goal.category]
                        )}
                      >
                        {goal.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {goal.timeframe}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                        {goal.scope}
                      </span>
                    </div>
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {goal.title}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Due {goal.deadline}
                    </p>
                  </div>
                  <span className="font-mono text-title-md text-module-tasks dark:text-on-module-tasks-soft tabular-nums shrink-0">
                    {pct}%
                  </span>
                </header>

                <div
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${goal.title} progress`}
                  className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-module-tasks dark:bg-dark-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <ul className="flex flex-col gap-gutter-xs">
                  {goal.milestones.map((m) => (
                    <li key={m.id}>
                      <label className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={m.done}
                          onChange={() => toggleGoalMilestone(goal.id, m.id)}
                          className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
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
              </article>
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
              <select
                id="goal-timeframe"
                value={newTimeframe}
                onChange={(e) => setNewTimeframe(e.target.value as GoalTimeframe)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-category"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Category
              </label>
              <select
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
              </select>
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
              <select
                id="goal-scope"
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as WorkspaceScope)}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="goal-deadline"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Target deadline
              </label>
              <input
                id="goal-deadline"
                type="date"
                min={ANCHOR_TODAY_ISO}
                value={newDeadlineISO}
                onChange={(e) => {
                  setNewDeadlineISO(e.target.value);
                  if (formError) setFormError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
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
