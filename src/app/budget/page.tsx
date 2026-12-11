"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { BudgetPeriod, WorkspaceScope } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

const PERIODS: BudgetPeriod[] = ["Daily", "Weekly", "Monthly", "Yearly"];

export default function BudgetPage() {
  const { state, addBudget } = useGabay();
  const [period, setPeriod] = useState<BudgetPeriod>("Monthly");
  const [scopeFilter, setScopeFilter] = useState<"all" | WorkspaceScope>("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState("Essentials");
  const [newScope, setNewScope] = useState<WorkspaceScope>("personal");
  const [newLimit, setNewLimit] = useState("300");
  const [formError, setFormError] = useState<string | null>(null);

  const periodMultiplier =
    period === "Daily"
      ? 1 / 30
      : period === "Weekly"
      ? 7 / 30
      : period === "Yearly"
      ? 12
      : 1;

  const filteredBudgets = useMemo(
    () =>
      scopeFilter === "all"
        ? state.budgets
        : state.budgets.filter((b) => b.scope === scopeFilter),
    [state.budgets, scopeFilter]
  );

  const totalBudgeted = Math.round(
    filteredBudgets.reduce((sum, b) => sum + b.limit * periodMultiplier, 0)
  );
  const totalSpent = Math.round(
    filteredBudgets.reduce((sum, b) => sum + b.spent * periodMultiplier, 0)
  );
  const remaining = totalBudgeted - totalSpent;
  const usedPct =
    totalBudgeted > 0
      ? Math.min(100, Math.round((totalSpent / totalBudgeted) * 100))
      : 0;

  const overBudgetCategories = useMemo(
    () =>
      filteredBudgets
        .map((cat) => {
          const catSpent = Math.round(cat.spent * periodMultiplier);
          const catLimit = Math.max(1, Math.round(cat.limit * periodMultiplier));
          return {
            id: cat.id,
            name: cat.name,
            overage: catSpent - catLimit,
          };
        })
        .filter((item) => item.overage > 0),
    [filteredBudgets, periodMultiplier]
  );

  const overBudgetSummary = useMemo(() => {
    if (overBudgetCategories.length === 0) {
      return "All categories are within budget.";
    }
    const details = overBudgetCategories
      .map((c) => `${c.name} by ${formatCurrency(c.overage)}`)
      .join(", ");
    const noun = overBudgetCategories.length === 1 ? "category is" : "categories are";
    return `${overBudgetCategories.length} ${noun} over budget (${details}).`;
  }, [overBudgetCategories]);

  const openModal = () => {
    setFormError(null);
    setModalOpen(true);
  };

  const handleAddBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const numericLimit = Number(newLimit);
    if (!trimmed) {
      setFormError("Please enter a category name.");
      return;
    }
    if (
      state.budgets.some(
        (b) => b.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setFormError("A budget category with this name already exists.");
      return;
    }
    if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
      setFormError("Monthly limit must be greater than $0.");
      return;
    }

    addBudget({
      name: trimmed,
      group: newGroup,
      icon: "category",
      spent: 0,
      limit: Math.round(numericLimit * 100) / 100,
      period: "Monthly",
      scope: newScope,
      colorClass: "bg-module-finance",
      badgeSoftClass: "bg-module-finance-soft",
      badgeTextClass: "text-on-module-finance-soft",
    });
    setNewName("");
    setNewLimit("300");
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Page Header + Period Tabs + Add Budget */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                pie_chart
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Budget tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Monitor category limits, remaining allowances, and spending distribution for December 2026.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <div
            role="group"
            aria-label="Filter budgets by scope"
            className="inline-flex items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(["all", "personal", "work"] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                aria-pressed={scopeFilter === sc}
                onClick={() => setScopeFilter(sc)}
                className={cn(
                  "px-gutter-md py-gutter-xs rounded-full font-label text-label-md capitalize transition-all duration-150 ease-out active:scale-[0.98]",
                  scopeFilter === sc
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                )}
              >
                {sc}
              </button>
            ))}
          </div>

          <div
            role="tablist"
            aria-label="Budget period"
            className="inline-flex flex-wrap items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {PERIODS.map((p) => {
              const selected = period === p;
              return (
                <button
                  key={p}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                    selected
                      ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  )}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Add budget</span>
          </button>
        </div>
      </section>

      {/* Top Summary + Spending by Category Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {period} overview
            </h2>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-module-finance-soft text-on-module-finance-soft font-label text-label-md tabular-nums">
              {usedPct}% used
            </span>
          </header>

          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Budgeted
              </span>
              <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatCurrency(totalBudgeted)}
              </span>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Spent
              </span>
              <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatCurrency(totalSpent)}
              </span>
            </div>
            <div
              className={cn(
                "p-gutter-md rounded-md flex flex-col gap-1",
                remaining < 0
                  ? "bg-danger-soft text-on-danger-soft"
                  : "bg-module-finance-soft text-on-module-finance-soft"
              )}
            >
              <span className="font-label text-label-sm">Remaining</span>
              <span className="font-mono text-title-md tabular-nums">
                {formatCurrency(remaining)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
                  remaining < 0 ? "bg-danger" : "bg-module-finance"
                )}
                style={{ width: `${usedPct}%` }}
              />
            </div>
            <p
              className={cn(
                "font-body text-body-sm",
                overBudgetCategories.length > 0
                  ? "text-danger dark:text-dark-error"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              )}
            >
              {overBudgetSummary}
            </p>
          </div>
        </article>

        {/* Spending by Category Horizontal Bar Chart */}
        <article className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Spending by category
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Share of {formatCurrency(totalSpent)} spent ({period.toLowerCase()})
              </p>
            </div>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {filteredBudgets.length} active categories
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {filteredBudgets.slice(0, 6).map((cat) => {
              const catSpent = Math.round(cat.spent * periodMultiplier);
              const catLimit = Math.max(1, Math.round(cat.limit * periodMultiplier));
              const isOver = catSpent > catLimit;
              const barPct = Math.min(100, Math.round((catSpent / catLimit) * 100));
              return (
                <div key={cat.id} className="flex items-center gap-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface w-36 shrink-0 truncate">
                    {cat.name}
                  </span>
                  <div className="flex-1 h-3 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
                        isOver ? "bg-danger" : cat.colorClass
                      )}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      "font-mono text-body-sm tabular-nums w-20 text-right",
                      isOver
                        ? "text-danger dark:text-dark-error"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    )}
                  >
                    {formatCurrency(catSpent)}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* Category Budget Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {filteredBudgets.map((cat) => {
          const catSpent = Math.round(cat.spent * periodMultiplier);
          const catLimit = Math.max(1, Math.round(cat.limit * periodMultiplier));
          const isOver = catSpent > catLimit;
          const pct = Math.min(100, Math.round((catSpent / catLimit) * 100));
          const diff = catLimit - catSpent;

          return (
            <article
              key={cat.id}
              className={cn(
                "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full",
                isOver
                  ? "border-danger dark:border-dark-error"
                  : "border-light-outline-variant dark:border-dark-outline-variant"
              )}
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className={cn(
                      "w-9 h-9 rounded-md inline-flex items-center justify-center shrink-0",
                      isOver
                        ? "bg-danger-soft text-on-danger-soft"
                        : `${cat.badgeSoftClass} ${cat.badgeTextClass}`
                    )}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {cat.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {cat.name}
                    </h3>
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                      {cat.group} · {cat.scope}
                    </span>
                  </div>
                </div>

                {isOver ? (
                  <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm shrink-0">
                    <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                      warning
                    </span>
                    Over budget
                  </span>
                ) : pct >= 80 ? (
                  <span className="px-gutter-sm py-0.5 rounded-full bg-warning-soft text-on-warning-soft font-label text-label-sm shrink-0">
                    {pct}% used
                  </span>
                ) : (
                  <span className="px-gutter-sm py-0.5 rounded-full bg-success-soft text-on-success-soft font-label text-label-sm shrink-0">
                    On track
                  </span>
                )}
              </header>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <span
                    className={cn(
                      "font-mono text-title-lg tabular-nums",
                      isOver
                        ? "text-danger dark:text-dark-error"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    )}
                  >
                    {formatCurrency(catSpent)}{" "}
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      / {formatCurrency(catLimit)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "font-mono text-label-md tabular-nums",
                      isOver
                        ? "text-danger dark:text-dark-error"
                        : "text-module-finance dark:text-on-module-finance-soft"
                    )}
                  >
                    {isOver
                      ? `${formatCurrency(diff)} (${formatCurrency(Math.abs(diff))} over)`
                      : `${formatCurrency(diff)} left`}
                  </span>
                </div>
                <div
                  className={cn(
                    "w-full h-2 rounded-full overflow-hidden",
                    isOver
                      ? "bg-danger-soft"
                      : "bg-light-surface-container dark:bg-dark-surface-container-high"
                  )}
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
                      isOver ? "bg-danger" : cat.colorClass
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Add Budget Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add budget category"
        titleId="budget-modal-title"
        description="Set a monthly spending allowance. Prorated views calculate automatically."
      >
        <form onSubmit={handleAddBudget} noValidate className="flex flex-col gap-gutter-md">
          {formError && (
            <p
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="budget-category-name"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Category name
            </label>
            <input
              id="budget-category-name"
              type="text"
              data-autofocus
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Subscriptions"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="budget-category-group"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Group
              </label>
              <select
                id="budget-category-group"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Essentials">Essentials</option>
                <option value="Lifestyle">Lifestyle</option>
                <option value="Fixed">Fixed</option>
                <option value="Commute">Commute</option>
                <option value="Wellbeing">Wellbeing</option>
                <option value="Spiritual">Spiritual</option>
                <option value="Work">Work</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="budget-category-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <select
                id="budget-category-scope"
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as WorkspaceScope)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="budget-category-limit"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Monthly limit ($)
            </label>
            <input
              id="budget-category-limit"
              type="number"
              min="1"
              step="1"
              value={newLimit}
              onChange={(e) => {
                setNewLimit(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="300"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <footer className="flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save budget
            </button>
          </footer>
        </form>
      </Modal>
    </AppShell>
  );
}
