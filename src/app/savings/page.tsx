"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DateField } from "@/components/DateTimeFields";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { SavingsGoal } from "@/lib/types";
import {
  ANCHOR_TODAY_ISO,
  cn,
  formatCurrency,
  formatFullDisplayDate,
  parseISODateUTC,
} from "@/lib/utils";

const GOAL_COLORS = [
  "var(--color-module-finance)",
  "var(--color-module-tasks)",
  "var(--color-module-planner)",
  "var(--color-module-health)",
  "var(--color-module-spiritual)",
  "var(--color-accent)",
];

function monthsUntil(deadlineISO: string): number {
  const to = parseISODateUTC(deadlineISO);
  const from = parseISODateUTC(ANCHOR_TODAY_ISO);
  if (!to || !from) return 0;
  return (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
}

export default function SavingsPage() {
  const { state, addSavingsGoal, addSavingsContribution } = useGabay();

  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
  const [amountInput, setAmountInput] = useState("100");
  const [contribError, setContribError] = useState<string | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("2000");
  const [goalInitialSaved, setGoalInitialSaved] = useState("0");
  const [goalDeadlineISO, setGoalDeadlineISO] = useState("2027-06-30");
  const [goalError, setGoalError] = useState<string | null>(null);

  const goals = state.savingsGoals;
  const history = state.savingsHistory;

  const totalSaved = useMemo(
    () => goals.reduce((s, g) => s + g.saved, 0),
    [goals]
  );
  const totalTarget = useMemo(
    () => goals.reduce((s, g) => s + g.target, 0),
    [goals]
  );

  const recentContributed = useMemo(
    () => history.reduce((s, h) => s + h.amount, 0),
    [history]
  );

  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const stillToSave = Math.max(0, totalTarget - totalSaved);
  const goalRows = goals.map((g, i) => ({ goal: g, color: GOAL_COLORS[i % GOAL_COLORS.length] }));
  const closest = [...goalRows]
    .filter((r) => r.goal.saved < r.goal.target)
    .sort((a, b) => b.goal.saved / b.goal.target - a.goal.saved / a.goal.target)
    .slice(0, 4);

  const openGoalModal = () => {
    setGoalName("");
    setGoalTarget("2000");
    setGoalInitialSaved("0");
    setGoalDeadlineISO("2027-06-30");
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openContribModal = (goal: SavingsGoal) => {
    setSelectedGoal(goal);
    setAmountInput("100");
    setContribError(null);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = goalName.trim();
    const numTarget = Number(goalTarget);
    const numSaved = Number(goalInitialSaved || "0");

    if (!cleanName) {
      setGoalError("Please enter a savings goal name.");
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget <= 0) {
      setGoalError("Target amount must be greater than $0.");
      return;
    }
    if (!Number.isFinite(numSaved) || numSaved < 0) {
      setGoalError("Initial saved amount cannot be negative.");
      return;
    }
    if (!parseISODateUTC(goalDeadlineISO)) {
      setGoalError("Please choose a valid target date.");
      return;
    }

    addSavingsGoal({
      name: cleanName,
      saved: Math.round(numSaved * 100) / 100,
      target: Math.round(numTarget * 100) / 100,
      deadline: formatFullDisplayDate(goalDeadlineISO),
      deadlineISO: goalDeadlineISO,
    });
    setGoalError(null);
    setGoalModalOpen(false);
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setContribError("Contribution amount must be greater than $0.");
      return;
    }
    addSavingsContribution(selectedGoal.id, amt);
    setContribError(null);
    setSelectedGoal(null);
    setAmountInput("100");
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded-lg bg-module-finance text-white inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                savings
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Savings tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {goals.length} {goals.length === 1 ? "goal" : "goals"} in progress.
          </p>
        </div>

        <button
          type="button"
          onClick={openGoalModal}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Add savings goal</span>
        </button>
      </section>

      {/* Lead surface */}
      <section
        aria-label="Savings overview"
        className="relative overflow-hidden rounded-2xl bg-hero text-white p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full bg-white/5" />
        <span aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-hero-glow/10" />

        <div className="relative flex flex-wrap items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm min-w-0">
            <span className="font-label text-label-md uppercase tracking-wider text-white/70">Total saved</span>
            <span className="font-display text-5xl font-bold tabular-nums leading-none">{formatCurrency(totalSaved)}</span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="px-gutter-md py-1 rounded-full bg-white/15 font-label text-label-md tabular-nums">
                {formatCurrency(stillToSave)} to go
              </span>
              <span className="font-body text-body-sm text-white/70 tabular-nums">
                of {formatCurrency(totalTarget)} target
              </span>
              {recentContributed > 0 && (
                <span className="px-gutter-md py-1 rounded-full bg-emerald-300/20 text-emerald-100 font-label text-label-md tabular-nums">
                  {formatCurrency(recentContributed, { showPlus: true })} contributed
                </span>
              )}
            </div>
          </div>

          <div
            role="img"
            aria-label={`${overallPct}% of all savings targets reached`}
            className="relative w-28 h-28 shrink-0 rounded-full grid place-items-center"
            style={{ background: `conic-gradient(var(--color-hero-ring) ${overallPct}%, rgba(255,255,255,0.14) 0)` }}
          >
            <span className="absolute inset-[10px] rounded-full bg-hero" />
            <span className="relative font-display text-2xl font-bold tabular-nums">{overallPct}%</span>
          </div>
        </div>

        {goalRows.length > 0 && totalSaved > 0 && (
          <div className="relative flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md uppercase tracking-wider text-white/70">Where it is saved</span>
            <div className="flex h-3 rounded-full overflow-hidden bg-white/10 gap-0.5">
              {goalRows.map((r) => (
                <span
                  key={r.goal.id}
                  title={`${r.goal.name}: ${formatCurrency(r.goal.saved)}`}
                  style={{ width: `${(r.goal.saved / totalSaved) * 100}%`, backgroundColor: r.color }}
                />
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-gutter-lg gap-y-1">
              {goalRows.map((r) => (
                <li key={r.goal.id} className="flex items-center gap-gutter-sm font-body text-body-sm text-white/85">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} aria-hidden="true" />
                  {r.goal.name}
                  <span className="tabular-nums text-white/60">{formatCurrency(r.goal.saved)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Goal cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {goalRows.map(({ goal, color }) => {
          const pct = goal.target > 0 ? Math.min(100, Math.round((goal.saved / goal.target) * 100)) : 0;
          const remaining = Math.max(0, goal.target - goal.saved);
          const done = remaining === 0;
          const months = monthsUntil(goal.deadlineISO);
          const perMonth = months > 0 ? Math.ceil(remaining / months) : remaining;
          return (
            <section
              key={goal.id}
              aria-label={goal.name}
              className="relative overflow-hidden rounded-2xl p-gutter-lg flex flex-col gap-gutter-base h-full"
              style={{ backgroundColor: `color-mix(in srgb, ${color} 9%, transparent)` }}
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl text-white inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {done ? "check_circle" : "savings"}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {goal.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      By {goal.deadline}
                    </p>
                  </div>
                </div>
                <div
                  role="img"
                  aria-label={`${goal.name} ${pct}% saved`}
                  className="relative w-14 h-14 shrink-0 rounded-full grid place-items-center"
                  style={{ background: `conic-gradient(${color} ${pct}%, color-mix(in srgb, ${color} 18%, transparent) 0)` }}
                >
                  <span className="absolute inset-[6px] rounded-full bg-light-background dark:bg-dark-background" />
                  <span className="relative font-mono text-label-sm font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {pct}%
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="font-display text-4xl font-bold tabular-nums leading-tight text-light-on-surface dark:text-dark-on-surface">
                  {formatCurrency(goal.saved)}
                </span>
                <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  of {formatCurrency(goal.target)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span
                  className={cn(
                    "px-gutter-md py-0.5 rounded-full font-label text-label-sm tabular-nums",
                    done ? "bg-success-soft text-on-success-soft" : "bg-white/70 dark:bg-white/10 text-light-on-surface dark:text-dark-on-surface"
                  )}
                >
                  {done ? "Goal reached" : `${formatCurrency(remaining)} to go`}
                </span>
                {!done && months > 0 && (
                  <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    about {formatCurrency(perMonth)}/mo for {months} {months === 1 ? "month" : "months"}
                  </span>
                )}
                {!done && months <= 0 && (
                  <span className="font-body text-label-md text-danger tabular-nums">Past target date</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => openContribModal(goal)}
                className="mt-auto w-full py-gutter-sm rounded-lg text-white font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                style={{ backgroundColor: color }}
              >
                + Add contribution
              </button>
            </section>
          );
        })}
      </section>

      {/* History + closest goals */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section className="lg:col-span-7 rounded-2xl bg-module-finance-soft/50 dark:bg-module-finance-soft/30 p-gutter-lg flex flex-col gap-gutter-base h-full">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded-lg bg-module-finance text-white inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">history</span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Contribution history
            </h2>
          </div>
          {history.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No contributions yet. Add one from a goal above.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-black/10 dark:divide-white/10 max-h-72 overflow-y-auto">
              {history.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-gutter-sm py-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.goalName}
                    </p>
                    <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.date}
                    </p>
                  </div>
                  <span className="font-mono text-body-md font-semibold text-module-finance dark:text-on-module-finance-soft tabular-nums">
                    {formatCurrency(item.amount, { showPlus: true })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-accent-soft/50 dark:bg-accent-soft/30 p-gutter-lg flex flex-col gap-gutter-base h-full">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded-lg bg-accent text-on-accent inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">flag</span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Closest to the finish
            </h2>
          </div>
          {closest.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Every goal has reached its target.
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-base">
              {closest.map(({ goal, color }) => {
                const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
                return (
                  <li key={goal.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {goal.name}
                      </span>
                      <span className="font-mono text-label-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {formatCurrency(goal.target - goal.saved)} left
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </section>

      {/* Add Savings Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Add savings goal"
        titleId="savings-goal-modal-title"
        description="Create a new target fund and track contributions toward it."
      >
        <form onSubmit={handleAddGoal} noValidate className="flex flex-col gap-gutter-md">
          {goalError && (
            <p
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {goalError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="savings-goal-name"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Goal name
            </label>
            <input
              id="savings-goal-name"
              type="text"
              data-autofocus
              value={goalName}
              onChange={(e) => {
                setGoalName(e.target.value);
                if (goalError) setGoalError(null);
              }}
              placeholder="e.g., Home renovation fund"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="savings-goal-target"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Target amount ($)
              </label>
              <input
                id="savings-goal-target"
                type="number"
                min="1"
                step="1"
                value={goalTarget}
                onChange={(e) => {
                  setGoalTarget(e.target.value);
                  if (goalError) setGoalError(null);
                }}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="savings-goal-initial"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Initial saved ($)
              </label>
              <input
                id="savings-goal-initial"
                type="number"
                min="0"
                step="1"
                value={goalInitialSaved}
                onChange={(e) => {
                  setGoalInitialSaved(e.target.value);
                  if (goalError) setGoalError(null);
                }}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="savings-goal-deadline"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Target date
            </label>
            <DateField
              id="savings-goal-deadline"
              
              value={goalDeadlineISO}
              onChange={(e) => {
                setGoalDeadlineISO(e.target.value);
                if (goalError) setGoalError(null);
              }}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
          </div>

          <footer className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Create goal
            </button>
          </footer>
        </form>
      </Modal>

      {/* Contribution Modal */}
      <Modal
        open={Boolean(selectedGoal)}
        onClose={() => setSelectedGoal(null)}
        title={selectedGoal ? `Add to ${selectedGoal.name}` : "Add contribution"}
        titleId="savings-contrib-modal-title"
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleContribute} noValidate className="flex flex-col gap-gutter-md">
          {contribError && (
            <p
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {contribError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="savings-contrib-amount"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Contribution amount ($)
            </label>
            <input
              id="savings-contrib-amount"
              type="number"
              min="0.01"
              step="0.01"
              data-autofocus
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (contribError) setContribError(null);
              }}
              placeholder="100"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <footer className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setSelectedGoal(null)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save contribution
            </button>
          </footer>
        </form>
      </Modal>
    </AppShell>
  );
}
