"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { SavingsGoal } from "@/lib/types";
import {
  cn,
  formatCurrency,
  formatFullDisplayDate,
  parseISODateUTC,
} from "@/lib/utils";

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

  const growthPct =
    totalSaved > 0
      ? Math.round((recentContributed / Math.max(1, totalSaved - recentContributed)) * 100)
      : 0;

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
            <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                savings
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Savings tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total saved {formatCurrency(totalSaved)} of {formatCurrency(totalTarget)} across {goals.length} goals.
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

      {/* Savings Goal Cards with Progress Rings */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {goals.map((goal) => {
          const pct =
            goal.target > 0
              ? Math.min(100, Math.round((goal.saved / goal.target) * 100))
              : 0;
          const circ = 201;
          const offset = circ - (circ * pct) / 100;

          return (
            <article
              key={goal.id}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full"
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {goal.name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Target: {goal.deadline}
                  </p>
                </div>
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 80 80" className="w-16 h-16 -rotate-90" aria-label={`${goal.name} ${pct}% saved`}>
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      className="text-light-surface-container dark:text-dark-surface-container-high"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={offset}
                      className="text-module-finance transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none"
                    />
                  </svg>
                  <span className="absolute font-mono text-label-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {pct}%
                  </span>
                </div>
              </header>

              <div className="flex items-baseline justify-between">
                <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatCurrency(goal.saved)}
                </span>
                <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  of {formatCurrency(goal.target)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openContribModal(goal)}
                className={cn(
                  "w-full py-gutter-sm rounded-DEFAULT bg-module-finance-soft text-on-module-finance-soft font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                )}
              >
                + Add contribution
              </button>
            </article>
          );
        })}
      </section>

      {/* Progress Over Time Chart + Contribution History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Savings progress over time
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Tracked contributions ({formatCurrency(recentContributed, { showPlus: true })})
              </p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-success-soft text-on-success-soft font-label text-label-sm tabular-nums">
              +{growthPct}%
            </span>
          </header>

          <svg viewBox="0 0 420 140" className="w-full h-36" aria-label="Savings progress line chart">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-module-finance"
              points="20,115 95,100 170,84 245,68 320,42 400,20"
            />
            {[
              { x: 20, y: 115, m: "Jul" },
              { x: 95, y: 100, m: "Aug" },
              { x: 170, y: 84, m: "Sep" },
              { x: 245, y: 68, m: "Oct" },
              { x: 320, y: 42, m: "Nov" },
              { x: 400, y: 20, m: "Dec" },
            ].map((pt) => (
              <g key={pt.m}>
                <circle cx={pt.x} cy={pt.y} r="4.5" className="fill-module-finance" />
                <text
                  x={pt.x}
                  y="135"
                  textAnchor="middle"
                  className="fill-current text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {pt.m}
                </text>
              </g>
            ))}
          </svg>
        </article>

        <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-base h-full">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Contribution history
          </h2>
          <ul className="flex flex-col gap-gutter-sm max-h-64 overflow-y-auto">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
              >
                <div>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {item.goalName}
                  </p>
                  <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.date}
                  </p>
                </div>
                <span className="font-mono text-body-md text-module-finance dark:text-on-module-finance-soft tabular-nums">
                  {formatCurrency(item.amount, { showPlus: true })}
                </span>
              </li>
            ))}
          </ul>
        </article>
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
            <input
              id="savings-goal-deadline"
              type="date"
              value={goalDeadlineISO}
              onChange={(e) => {
                setGoalDeadlineISO(e.target.value);
                if (goalError) setGoalError(null);
              }}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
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
