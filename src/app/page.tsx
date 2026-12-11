"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { GabayMascot } from "@/components/GabayMascot";
import { InlineHelp } from "@/components/InlineHelp";
import { useGabay } from "@/lib/store";
import type { DateRange, ModuleKey, WorkspaceScope } from "@/lib/types";
import {
  ANCHOR_TODAY_ISO,
  addDaysISO,
  cn,
  diffDaysISO,
  formatCurrency,
  parseISODateUTC,
} from "@/lib/utils";

const DATE_RANGES: DateRange[] = ["Day", "Week", "Month", "Year", "Custom"];

const WIDGET_LABELS: Record<string, string> = {
  budget: "Budget overview",
  cashflow: "Income vs expenses",
  savings: "Savings goals",
  tasks: "Today's tasks",
  schedule: "Today's schedule",
  bills: "Upcoming bills",
  goals: "Goals progress",
  health: "Health summary",
  spiritual: "Spiritual reflection",
};

const WIDGET_MODULE_MAP: Record<string, ModuleKey> = {
  budget: "finance",
  cashflow: "finance",
  savings: "finance",
  bills: "finance",
  tasks: "tasks",
  schedule: "tasks",
  goals: "tasks",
  health: "health",
  spiritual: "spiritual",
};

const BASE_CASHFLOW_MONTHS = [
  { label: "Jul", inVal: 4100, outVal: 2800 },
  { label: "Aug", inVal: 4300, outVal: 3050 },
  { label: "Sep", inVal: 4050, outVal: 2600 },
  { label: "Oct", inVal: 4600, outVal: 3300 },
  { label: "Nov", inVal: 4450, outVal: 2750 },
];

export default function DashboardPage() {
  const {
    state,
    incrementWater,
    toggleTaskStatus,
    toggleWidgetVisibility,
    moveWidget,
  } = useGabay();

  const [scope, setScope] = useState<WorkspaceScope>("personal");
  const [dateRange, setDateRange] = useState<DateRange>("Month");
  const [customFromISO, setCustomFromISO] = useState<string>("2026-12-01");
  const [customToISO, setCustomToISO] = useState<string>(ANCHOR_TODAY_ISO);
  const [editingWidgets, setEditingWidgets] = useState(false);

  const enabledModules = state.settings.enabledModules;

  const customRangeError = useMemo(() => {
    if (dateRange !== "Custom") return null;
    if (!parseISODateUTC(customFromISO) || !parseISODateUTC(customToISO)) {
      return "Please enter valid From and To dates.";
    }
    if (customFromISO > customToISO) {
      return "The start date must be on or before the end date.";
    }
    return null;
  }, [dateRange, customFromISO, customToISO]);

  const activeWindow = useMemo(() => {
    if (dateRange === "Day") {
      return { from: ANCHOR_TODAY_ISO, to: ANCHOR_TODAY_ISO, prorate: 1 / 30 };
    }
    if (dateRange === "Week") {
      return {
        from: addDaysISO(ANCHOR_TODAY_ISO, -6),
        to: addDaysISO(ANCHOR_TODAY_ISO, 6),
        prorate: 7 / 30,
      };
    }
    if (dateRange === "Year") {
      return { from: "2026-01-01", to: "2026-12-31", prorate: 12 };
    }
    if (dateRange === "Custom" && !customRangeError) {
      const days = Math.max(1, diffDaysISO(customFromISO, customToISO) + 1);
      return { from: customFromISO, to: customToISO, prorate: days / 30 };
    }
    return { from: "2026-12-01", to: "2026-12-31", prorate: 1 };
  }, [dateRange, customFromISO, customToISO, customRangeError]);

  // Scoped & date-filtered slices
  const scopedBudgets = useMemo(
    () => state.budgets.filter((b) => b.scope === scope),
    [state.budgets, scope]
  );

  const totalBudget = useMemo(
    () =>
      Math.round(
        scopedBudgets.reduce((sum, b) => sum + b.limit * activeWindow.prorate, 0)
      ),
    [scopedBudgets, activeWindow.prorate]
  );

  const totalSpent = useMemo(
    () =>
      Math.round(
        scopedBudgets.reduce((sum, b) => sum + b.spent * activeWindow.prorate, 0)
      ),
    [scopedBudgets, activeWindow.prorate]
  );

  const remainingBudget = totalBudget - totalSpent;
  const spentPct =
    totalBudget > 0
      ? Math.min(100, Math.max(0, Math.round((totalSpent / totalBudget) * 100)))
      : 0;
  const donutCircumference = 251.2;
  const donutOffset = donutCircumference - (donutCircumference * spentPct) / 100;

  const topBudgetCategory = useMemo(() => {
    if (scopedBudgets.length === 0) return null;
    return [...scopedBudgets].sort((a, b) => b.spent - a.spent)[0];
  }, [scopedBudgets]);

  const scopedTransactions = useMemo(
    () =>
      state.transactions.filter(
        (tx) =>
          !tx.archived &&
          tx.scope === scope &&
          tx.dateISO >= activeWindow.from &&
          tx.dateISO <= activeWindow.to
      ),
    [state.transactions, scope, activeWindow.from, activeWindow.to]
  );

  const cashflowTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of scopedTransactions) {
      if (tx.type === "Income") income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income,
      expense,
      net: income - expense,
    };
  }, [scopedTransactions]);

  const cashflowBars = useMemo(() => {
    const decIn = cashflowTotals.income;
    const decOut = cashflowTotals.expense;
    const raw = [
      ...BASE_CASHFLOW_MONTHS.map((m) => ({
        ...m,
        inVal: Math.round(m.inVal * (scope === "work" ? 0.85 : 0.45)),
        outVal: Math.round(m.outVal * (scope === "work" ? 0.35 : 0.75)),
        active: false,
      })),
      { label: "Dec", inVal: decIn, outVal: decOut, active: true },
    ];
    const maxVal = Math.max(100, ...raw.flatMap((r) => [r.inVal, r.outVal]));
    return raw.map((r) => ({
      ...r,
      inPct: `${Math.max(8, Math.round((r.inVal / maxVal) * 100))}%`,
      outPct: `${Math.max(8, Math.round((r.outVal / maxVal) * 100))}%`,
    }));
  }, [cashflowTotals, scope]);

  const scopedBills = useMemo(
    () =>
      state.bills.filter(
        (b) =>
          b.scope === scope &&
          b.dueDateISO >= activeWindow.from &&
          b.dueDateISO <= activeWindow.to
      ),
    [state.bills, scope, activeWindow.from, activeWindow.to]
  );

  const unpaidBillsTotal = useMemo(
    () =>
      scopedBills
        .filter((b) => b.status !== "Paid")
        .reduce((s, b) => s + b.amount, 0),
    [scopedBills]
  );

  const scopedTasks = useMemo(
    () => state.tasks.filter((t) => t.scope === scope),
    [state.tasks, scope]
  );
  const completedTasksCount = scopedTasks.filter((t) => t.status === "Done").length;

  const scopedSchedule = useMemo(
    () => state.schedule.filter((s) => s.scope === scope),
    [state.schedule, scope]
  );

  const scopedGoals = useMemo(
    () => state.goals.filter((g) => g.scope === scope),
    [state.goals, scope]
  );

  const totalSaved = useMemo(
    () => state.savingsGoals.reduce((sum, g) => sum + g.saved, 0),
    [state.savingsGoals]
  );

  const firstName = state.settings.profile.name.trim().split(/\s+/)[0] || "Maya";

  const medsTaken = state.health.medications.filter((m) => m.taken).length;
  const medsTotal = state.health.medications.length;

  const sleepWhole = Math.floor(state.health.sleepHours);
  const sleepMins = Math.round((state.health.sleepHours - sleepWhole) * 60);
  const sleepDisplay = `${sleepWhole}h ${String(sleepMins).padStart(2, "0")}m`;

  const visibleWidgets = useMemo(
    () =>
      state.widgetOrder.filter((wId) => {
        if (state.hiddenWidgets.includes(wId)) return false;
        const mod = WIDGET_MODULE_MAP[wId];
        return !mod || enabledModules[mod];
      }),
    [state.widgetOrder, state.hiddenWidgets, enabledModules]
  );

  const renderGlobalBadge = () => (
    <span className="px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
      Global
    </span>
  );

  const renderWidget = (id: string) => {
    switch (id) {
      case "budget":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    pie_chart
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {dateRange} budget
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                    {scope} · Dec 2026
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "px-gutter-sm py-gutter-xs rounded-full font-label text-label-md",
                  remainingBudget < 0
                    ? "bg-danger-soft text-on-danger-soft"
                    : spentPct <= 90
                    ? "bg-module-finance-soft text-on-module-finance-soft"
                    : "bg-warning-soft text-on-warning-soft"
                )}
              >
                {remainingBudget < 0 ? "Over budget" : spentPct <= 90 ? "On track" : "Near limit"}
              </span>
            </header>

            <div className="flex items-center gap-gutter-lg">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 100 100"
                  className="w-28 h-28 -rotate-90"
                  aria-label={`${spentPct}% of ${scope} budget spent`}
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-light-surface-container dark:text-dark-surface-container-high"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={donutCircumference}
                    strokeDashoffset={donutOffset}
                    className={cn(
                      "transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none",
                      remainingBudget < 0
                        ? "text-danger dark:text-dark-error"
                        : "text-module-finance dark:text-on-module-finance-soft"
                    )}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {spentPct}%
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    spent
                  </span>
                </div>
              </div>

              <div className="flex-1 flex flex-col gap-gutter-sm">
                <div className="flex items-baseline justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Spent
                  </span>
                  <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCurrency(totalSpent)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Budget
                  </span>
                  <span className="font-mono text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {formatCurrency(totalBudget)}
                  </span>
                </div>
                <div className="pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex items-baseline justify-between">
                  <span
                    className={cn(
                      "font-label text-label-md",
                      remainingBudget < 0
                        ? "text-danger dark:text-dark-error"
                        : "text-module-finance dark:text-on-module-finance-soft"
                    )}
                  >
                    Remaining
                  </span>
                  <span
                    className={cn(
                      "font-mono text-label-lg tabular-nums",
                      remainingBudget < 0
                        ? "text-danger dark:text-dark-error"
                        : "text-module-finance dark:text-on-module-finance-soft"
                    )}
                  >
                    {formatCurrency(remainingBudget)}
                  </span>
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {topBudgetCategory
                  ? `Top: ${topBudgetCategory.name} (${formatCurrency(
                      Math.round(topBudgetCategory.spent * activeWindow.prorate)
                    )})`
                  : "No categories in this scope"}
              </span>
              <Link
                href="/budget"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline shrink-0"
              >
                View budget
              </Link>
            </footer>
          </article>
        );

      case "cashflow":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    bar_chart
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Income vs expenses
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Net {formatCurrency(cashflowTotals.net, { showPlus: true })} ({dateRange.toLowerCase()})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" />
                  In
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-accent" />
                  Out
                </span>
              </div>
            </header>

            <div className="grid grid-cols-6 gap-gutter-sm items-end h-32 pt-gutter-sm">
              {cashflowBars.map((m) => (
                <div key={m.label} className="flex flex-col items-center gap-1 h-full justify-end">
                  <div className="flex items-end gap-1 h-24">
                    <div
                      className="w-3 rounded-sm bg-light-primary dark:bg-dark-primary transition-[height] duration-300 ease-out"
                      style={{ height: m.inPct }}
                    />
                    <div
                      className="w-3 rounded-sm bg-accent transition-[height] duration-300 ease-out"
                      style={{ height: m.outPct }}
                    />
                  </div>
                  <span
                    className={cn(
                      "font-label text-label-sm",
                      m.active
                        ? "text-light-on-surface dark:text-dark-on-surface"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    )}
                  >
                    {m.label}
                  </span>
                </div>
              ))}
            </div>

            <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                In {formatCurrency(cashflowTotals.income)} · Out {formatCurrency(cashflowTotals.expense)}
              </span>
              <Link
                href="/finances"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Transactions
              </Link>
            </footer>
          </article>
        );

      case "savings":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    savings
                  </span>
                </span>
                <div>
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Savings goals
                    </h2>
                    {renderGlobalBadge()}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {formatCurrency(totalSaved)} total saved
                  </p>
                </div>
              </div>
              <Link
                href="/savings"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Manage
              </Link>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {state.savingsGoals.slice(0, 3).map((goal) => {
                const pct =
                  goal.target > 0
                    ? Math.min(100, Math.round((goal.saved / goal.target) * 100))
                    : 0;
                return (
                  <div key={goal.id} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {goal.name}
                      </span>
                      <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                        {formatCurrency(goal.saved)} / {formatCurrency(goal.target)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full bg-module-finance transition-[width] duration-300 ease-out motion-reduce:transition-none"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        );

      case "tasks":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-tasks-soft text-on-module-tasks-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    check_circle
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Today&apos;s tasks
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {completedTasksCount} of {scopedTasks.length} completed
                  </p>
                </div>
              </div>
              <Link
                href="/tasks"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                All tasks
              </Link>
            </header>

            {scopedTasks.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
                No {scope} tasks queued right now.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {scopedTasks.slice(0, 4).map((task) => {
                  const isDone = task.status === "Done";
                  const badgeClass = isDone
                    ? "bg-success-soft text-on-success-soft"
                    : task.priority === "High"
                    ? "bg-danger-soft text-on-danger-soft"
                    : task.category === "Health"
                    ? "bg-module-health-soft text-on-module-health-soft"
                    : "bg-module-tasks-soft text-on-module-tasks-soft";
                  return (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container transition-colors duration-150 ease-out"
                    >
                      <label className="flex items-center gap-gutter-md cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => toggleTaskStatus(task.id)}
                          className="rounded border-light-outline text-light-primary focus:ring-light-primary transition-colors duration-150 ease-out"
                        />
                        <span
                          className={cn(
                            "font-body text-body-md truncate",
                            isDone
                              ? "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                              : "text-light-on-surface dark:text-dark-on-surface"
                          )}
                        >
                          {task.title}
                        </span>
                      </label>
                      <span
                        className={cn(
                          "px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0",
                          badgeClass
                        )}
                      >
                        {isDone ? "Done" : task.priority === "High" ? "High" : task.category}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        );

      case "schedule":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-planner-soft text-on-module-planner-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    calendar_today
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Today&apos;s schedule
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {scopedSchedule.length} {scope} time blocks
                  </p>
                </div>
              </div>
              <Link
                href="/calendar"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Calendar
              </Link>
            </header>

            {scopedSchedule.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
                No {scope} schedule blocks today.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {scopedSchedule.map((item) => {
                  const darkAccent =
                    item.accentClass.includes("module-planner")
                      ? "dark:text-on-module-planner-soft"
                      : item.accentClass.includes("module-health")
                      ? "dark:text-on-module-health-soft"
                      : item.accentClass.includes("module-spiritual")
                      ? "dark:text-on-module-spiritual-soft"
                      : item.accentClass.includes("module-finance")
                      ? "dark:text-on-module-finance-soft"
                      : item.accentClass.includes("module-tasks")
                      ? "dark:text-on-module-tasks-soft"
                      : "dark:text-dark-primary";
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-gutter-md p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container"
                    >
                      <span
                        className={cn(
                          "font-mono text-label-md tabular-nums w-20 shrink-0",
                          item.accentClass,
                          darkAccent
                        )}
                      >
                        {item.time}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.meta}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        );

      case "bills":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    receipt_long
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Upcoming bills
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {formatCurrency(unpaidBillsTotal)} unpaid in range
                  </p>
                </div>
              </div>
              <Link
                href="/bills"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                All bills
              </Link>
            </header>

            {scopedBills.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
                No {scope} bills in the selected date range.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {scopedBills.slice(0, 4).map((bill, idx) => (
                  <div
                    key={bill.id}
                    className={cn(
                      "flex items-center justify-between gap-gutter-sm py-gutter-xs",
                      idx < Math.min(scopedBills.length, 4) - 1 &&
                        "border-b border-light-outline-variant dark:border-dark-outline-variant"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {bill.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {bill.dueDate}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatCurrency(bill.amount)}
                      </p>
                      <span
                        className={cn(
                          "inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                          bill.status === "Paid"
                            ? "bg-success-soft text-on-success-soft"
                            : bill.status === "Overdue"
                            ? "bg-danger-soft text-on-danger-soft"
                            : "bg-warning-soft text-on-warning-soft"
                        )}
                      >
                        {bill.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        );

      case "goals":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-tasks-soft text-on-module-tasks-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    flag
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Goals progress
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {scopedGoals.length} active {scope} goals
                  </p>
                </div>
              </div>
              <Link
                href="/goals"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Goals
              </Link>
            </header>

            {scopedGoals.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
                No {scope} goals yet.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                {scopedGoals.slice(0, 3).map((goal) => {
                  const hasMilestones = goal.milestones.length > 0;
                  const doneCount = goal.milestones.filter((m) => m.done).length;
                  const pct = hasMilestones
                    ? Math.round((doneCount / goal.milestones.length) * 100)
                    : goal.target && goal.target > 0
                    ? Math.min(100, Math.round(((goal.current ?? 0) / goal.target) * 100))
                    : 0;
                  return (
                    <div key={goal.id} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {goal.title}
                        </span>
                        <span className="font-mono text-body-sm text-module-tasks dark:text-on-module-tasks-soft tabular-nums shrink-0">
                          {hasMilestones
                            ? `${doneCount}/${goal.milestones.length} (${pct}%)`
                            : `${goal.current ?? 0} / ${goal.target ?? 0} ${goal.unit ?? ""}`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                        <div
                          className="h-full rounded-full bg-module-tasks transition-[width] duration-300 ease-out motion-reduce:transition-none"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        );

      case "health":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-health-soft text-on-module-health-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    favorite
                  </span>
                </span>
                <div>
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Health summary
                    </h2>
                    {renderGlobalBadge()}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Daily check-in · {state.health.entries.length} entries
                  </p>
                </div>
              </div>
              <Link
                href="/health"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Log
              </Link>
            </header>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md text-module-health dark:text-on-module-health-soft" aria-hidden="true">
                  bedtime
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sleep
                </span>
                <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {sleepDisplay}
                </span>
              </div>

              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md text-module-health dark:text-on-module-health-soft" aria-hidden="true">
                  water_drop
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Water
                </span>
                <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {state.health.waterGlasses} / {state.health.waterGoal}
                </span>
              </div>

              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md text-module-health dark:text-on-module-health-soft" aria-hidden="true">
                  sentiment_satisfied
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Mood
                </span>
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  {state.health.mood}
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Medications: {medsTaken} / {medsTotal} taken
              </span>
              <button
                type="button"
                onClick={incrementWater}
                className="px-gutter-md py-gutter-xs rounded-full bg-module-health-soft text-on-module-health-soft font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
              >
                +1 glass
              </button>
            </footer>
          </article>
        );

      case "spiritual":
        return (
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-md bg-module-spiritual-soft text-on-module-spiritual-soft inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    auto_awesome
                  </span>
                </span>
                <div>
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {state.spiritualConfig.traditionLabel}
                    </h2>
                    {renderGlobalBadge()}
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {state.spiritualConfig.reflectionBadge}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-accent-soft text-on-accent-soft font-label text-label-md tabular-nums shrink-0">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  local_fire_department
                </span>
                {state.spiritual.streaks.practice}-day streak
              </span>
            </header>

            <blockquote className="p-gutter-md rounded-md bg-module-spiritual-soft/60 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                &ldquo;{state.spiritualConfig.reflectionQuote}&rdquo;
              </p>
              <footer className="font-label text-label-sm text-on-module-spiritual-soft">
                {state.spiritualConfig.reflectionSource}
              </footer>
            </blockquote>

            <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {state.spiritual.markedReadToday ? "Completed today" : "Reflection ready"}
              </span>
              <Link
                href="/spiritual"
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Open journal
              </Link>
            </footer>
          </article>
        );

      default:
        return null;
    }
  };

  const nextSchedule = scopedSchedule[0];
  const nextPendingTask = scopedTasks.find((t) => t.status !== "Done");

  return (
    <AppShell>
      {/* Greeting Header & Controls */}
      <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-base">
        <div className="flex items-center gap-gutter-md">
          <GabayMascot mood="idle" size="md" interactive />
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Good afternoon, {firstName}
              </h1>
              <span className="px-gutter-md py-gutter-xs rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
                Thu, Dec 10, 2026
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Here is your <span className="font-medium capitalize">{scope}</span> overview for the selected{" "}
              <span className="font-medium lowercase">{dateRange}</span> window.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start xl:items-end gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-md">
            {/* Personal / Work Toggle + InlineHelp */}
            <div className="inline-flex items-center gap-gutter-xs">
              <div
                role="group"
                aria-label="Workspace scope"
                className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
              >
                {(["personal", "work"] as WorkspaceScope[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={scope === s}
                    onClick={() => setScope(s)}
                    className={cn(
                      "px-gutter-md py-gutter-xs rounded-full font-label text-label-md capitalize transition-all duration-150 ease-out active:scale-[0.98]",
                      scope === s
                        ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <InlineHelp
                label="About Personal and Work scope"
                text="Switching between Personal and Work filters your tasks, schedule, budgets, transactions, bills, and goals. Household-wide widgets (Savings, Health, and Spiritual) stay visible and are marked Global."
              />
            </div>

            {/* Date Range Filter */}
            <div role="group" aria-label="Date range" className="inline-flex flex-wrap items-center gap-gutter-xs">
              {DATE_RANGES.map((range) => {
                const active = dateRange === range;
                return (
                  <button
                    key={range}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDateRange(range)}
                    className={cn(
                      "inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                      active
                        ? "bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container"
                        : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    )}
                  >
                    {range === "Custom" && (
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        date_range
                      </span>
                    )}
                    <span>{range}</span>
                  </button>
                );
              })}
            </div>

            {/* Edit Widgets Button */}
            <button
              type="button"
              onClick={() => setEditingWidgets((e) => !e)}
              className={cn(
                "inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT border transition-all duration-150 ease-out active:scale-[0.98]",
                editingWidgets
                  ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                  : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
              )}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {editingWidgets ? "check" : "tune"}
              </span>
              <span className="font-label text-label-lg">
                {editingWidgets ? "Done editing" : "Edit widgets"}
              </span>
            </button>
          </div>

          {/* Custom Date Range Picker */}
          {dateRange === "Custom" && (
            <div className="flex flex-col items-start xl:items-end gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm p-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center gap-gutter-xs">
                  <label
                    htmlFor="dashboard-custom-from"
                    className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    From
                  </label>
                  <input
                    id="dashboard-custom-from"
                    type="date"
                    value={customFromISO}
                    onChange={(e) => setCustomFromISO(e.target.value)}
                    className="px-2 py-1 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  />
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <label
                    htmlFor="dashboard-custom-to"
                    className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    To
                  </label>
                  <input
                    id="dashboard-custom-to"
                    type="date"
                    value={customToISO}
                    onChange={(e) => setCustomToISO(e.target.value)}
                    className="px-2 py-1 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                  />
                </div>
              </div>
              {customRangeError && (
                <p role="alert" className="font-body text-body-sm text-danger dark:text-dark-error">
                  {customRangeError}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Edit Widgets Customizer Drawer */}
      {editingWidgets && (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary rounded-lg p-gutter-lg flex flex-col gap-gutter-md transition-all duration-200 ease-out starting:opacity-0 starting:scale-95">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Customize dashboard widgets
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Toggle visibility or reorder cards
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
            {state.widgetOrder.map((wId, idx) => {
              const hidden = state.hiddenWidgets.includes(wId);
              const modKey = WIDGET_MODULE_MAP[wId];
              const modDisabled = modKey ? !enabledModules[modKey] : false;
              const checkboxId = `widget-vis-${wId}`;
              return (
                <div
                  key={wId}
                  className={cn(
                    "flex items-center justify-between p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant",
                    modDisabled && "opacity-60"
                  )}
                >
                  <label htmlFor={checkboxId} className="flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={!hidden}
                      disabled={modDisabled}
                      onChange={() => toggleWidgetVisibility(wId)}
                      className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                      {WIDGET_LABELS[wId] ?? wId}
                      {modDisabled ? " (Module off)" : ""}
                    </span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWidget(wId, "up")}
                      aria-label={`Move ${WIDGET_LABELS[wId]} earlier`}
                      className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high disabled:opacity-30 transition-colors duration-150 ease-out"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        arrow_upward
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={idx === state.widgetOrder.length - 1}
                      onClick={() => moveWidget(wId, "down")}
                      aria-label={`Move ${WIDGET_LABELS[wId]} later`}
                      className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high disabled:opacity-30 transition-colors duration-150 ease-out"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        arrow_downward
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 1: Hero Band (Primary Financial & Daily Pulse + Today's Focus) */}
      <section aria-label="Daily pulse overview" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-8 bg-gradient-to-br from-light-primary-container/50 via-light-surface-container-lowest to-light-surface-container-lowest dark:from-dark-primary-container/35 dark:via-dark-surface-container-low dark:to-dark-surface-container-low border border-light-primary/30 dark:border-dark-primary/30 rounded-xl p-gutter-xl shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md uppercase tracking-wider text-light-primary dark:text-dark-primary">
                {scope} pulse · {dateRange}
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {enabledModules.finance
                  ? "Financial & budget snapshot"
                  : "Daily activity snapshot"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {enabledModules.finance && (
                <>
                  <Link
                    href="/finances"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      add
                    </span>
                    Add transaction
                  </Link>
                  <Link
                    href="/budget"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
                  >
                    Budget
                  </Link>
                </>
              )}
              {enabledModules.tasks && (
                <Link
                  href="/tasks"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Tasks
                </Link>
              )}
            </div>
          </div>

          {enabledModules.finance ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-base">
                <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Budget remaining
                  </span>
                  <span
                    className={cn(
                      "font-mono text-headline-lg tabular-nums",
                      remainingBudget < 0
                        ? "text-danger dark:text-dark-error"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    )}
                  >
                    {formatCurrency(remainingBudget)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {formatCurrency(totalSpent)} of {formatCurrency(totalBudget)}
                  </span>
                </div>

                <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Net cashflow
                  </span>
                  <span
                    className={cn(
                      "font-mono text-headline-lg tabular-nums",
                      cashflowTotals.net >= 0
                        ? "text-module-finance dark:text-on-module-finance-soft"
                        : "text-danger dark:text-dark-error"
                    )}
                  >
                    {formatCurrency(cashflowTotals.net, { showPlus: true })}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {scopedTransactions.length} {scope} entries
                  </span>
                </div>

                <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Unpaid bills
                  </span>
                  <span className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCurrency(unpaidBillsTotal)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {scopedBills.filter((b) => b.status !== "Paid").length} pending in {dateRange.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>{scope === "work" ? "Work" : "Personal"} budget utilization</span>
                  <span className="font-mono tabular-nums">{spentPct}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
                      remainingBudget < 0
                        ? "bg-danger"
                        : "bg-light-primary dark:bg-dark-primary"
                    )}
                    style={{ width: `${spentPct}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-base">
              <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tasks progress
                </span>
                <span className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {completedTasksCount} / {scopedTasks.length}
                </span>
              </div>
              <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active goals
                </span>
                <span className="font-mono text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {scopedGoals.length}
                </span>
              </div>
            </div>
          )}
        </article>

        {/* Today's Focus Card */}
        <article className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-md bg-accent-soft text-on-accent-soft inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  bolt
                </span>
              </span>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Today&apos;s focus
              </h2>
            </div>
            <span className="font-label text-label-sm capitalize text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {scope}
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {enabledModules.tasks && nextPendingTask ? (
              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Next task ({nextPendingTask.priority})
                  </p>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {nextPendingTask.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTaskStatus(nextPendingTask.id)}
                  className="px-gutter-sm py-1 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm shrink-0 hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container">
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tasks
                </p>
                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  All {scope} tasks complete!
                </p>
              </div>
            )}

            {enabledModules.tasks && nextSchedule && (
              <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Up next · {nextSchedule.time}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {nextSchedule.title}
                  </p>
                </div>
                <Link
                  href="/planner"
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline shrink-0"
                >
                  Planner
                </Link>
              </div>
            )}
          </div>

          {enabledModules.health && (
            <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Hydration: {state.health.waterGlasses}/{state.health.waterGoal} glasses
              </span>
              <button
                type="button"
                onClick={incrementWater}
                className="px-gutter-sm py-1 rounded-full bg-module-health-soft text-on-module-health-soft font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
              >
                +1 glass
              </button>
            </footer>
          )}
        </article>
      </section>

      {/* Tier 2: Summary Grid */}
      <section
        aria-label="Module summary widgets"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-gutter-lg items-stretch"
      >
        {visibleWidgets.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-12 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No widgets are currently visible. Use &ldquo;Edit widgets&rdquo; or{" "}
              <Link href="/settings" className="text-light-primary dark:text-dark-primary hover:underline">
                Settings
              </Link>{" "}
              to enable modules.
            </p>
          </div>
        ) : (
          visibleWidgets.map((wId) => (
            <div key={wId} className="xl:col-span-4 h-full">
              {renderWidget(wId)}
            </div>
          ))
        )}
      </section>
    </AppShell>
  );
}
