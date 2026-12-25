"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Segmented } from "@/components/Segmented";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { BudgetPeriod, WorkspaceScope } from "@/lib/types";
import { cn, formatCurrency, TODAY_YEAR, TODAY_MONTH_INDEX, formatMonthYearLabel } from "@/lib/utils";

const PERIODS: BudgetPeriod[] = ["Daily", "Weekly", "Monthly", "Yearly"];

/** Turn a stored Tailwind colour class like "bg-module-tasks" into a CSS colour. */
function colorVar(colorClass: string): string {
  const token = colorClass.split(" ")[0].replace(/^bg-/, "");
  if (token.startsWith("module-") || token === "accent" || token === "danger") {
    return `var(--color-${token})`;
  }
  return "#0f766e";
}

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

  const spendShares = useMemo(() => {
    const rows = filteredBudgets
      .map((cat) => ({
        id: cat.id,
        name: cat.name,
        spent: Math.round(cat.spent * periodMultiplier),
        color: colorVar(cat.colorClass),
      }))
      .filter((r) => r.spent > 0)
      .sort((x, y) => y.spent - x.spent);
    const total = rows.reduce((sum, r) => sum + r.spent, 0);
    return rows.map((r) => ({ ...r, share: total > 0 ? (r.spent / total) * 100 : 0 }));
  }, [filteredBudgets, periodMultiplier]);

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
      <section className="flex flex-col gap-gutter-base">
        <div className="flex flex-wrap items-start justify-between gap-gutter-base">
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
            Monitor category limits, remaining allowances, and spending distribution for {formatMonthYearLabel(TODAY_YEAR, TODAY_MONTH_INDEX)}.
          </p>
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

        <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm pt-gutter-base border-t border-light-outline-variant dark:border-dark-outline-variant">
          <Segmented label="Filter budgets by scope" value={scopeFilter} onChange={setScopeFilter} options={["all", "personal", "work"] as const} capitalize />
          <Segmented kind="tabs" label="Budget period" value={period} onChange={setPeriod} options={PERIODS} />
        </div>
      </section>

      {/* Hero: what is left, how much is used, where the money went */}
      <section
        aria-label="Budget summary"
        className="relative overflow-hidden rounded-2xl bg-hero text-white p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 w-80 h-80 rounded-full bg-white/[0.06]" />
        <span aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-hero-glow/10" />

        <div className="relative flex flex-wrap items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-label text-label-md text-white/70">
              {remaining < 0 ? "Over budget this" : "Left to spend this"} {period === "Daily" ? "day" : period === "Weekly" ? "week" : period === "Yearly" ? "year" : "month"}
            </span>
            <span
              className={cn(
                "font-display text-5xl leading-none tabular-nums",
                remaining < 0 ? "text-red-300" : "text-white"
              )}
            >
              {formatCurrency(Math.abs(remaining))}
            </span>
            <span className="font-body text-body-md text-white/75 tabular-nums">
              {formatCurrency(totalSpent)} spent of {formatCurrency(totalBudgeted)}
            </span>
            <span
              className={cn(
                "mt-gutter-sm inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full font-label text-label-md",
                overBudgetCategories.length > 0 ? "bg-red-300/20 text-red-100" : "bg-emerald-300/20 text-emerald-100"
              )}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {overBudgetCategories.length > 0 ? "warning" : "check_circle"}
              </span>
              {overBudgetSummary}
            </span>
          </div>

          <div
            className="relative w-36 h-36 shrink-0 rounded-full grid place-items-center"
            style={{
              background: `conic-gradient(${remaining < 0 ? "#fca5a5" : "var(--color-hero-ring)"} ${usedPct}%, rgba(255,255,255,0.14) 0)`,
            }}
            role="img"
            aria-label={`${usedPct}% of the ${period.toLowerCase()} budget used`}
          >
            <span className="absolute inset-[10px] rounded-full bg-hero" />
            <span className="relative flex flex-col items-center leading-tight">
              <span className="font-display text-headline-lg tabular-nums">{usedPct}%</span>
              <span className="font-label text-label-sm text-white/70">used</span>
            </span>
          </div>
        </div>

        <div className="relative flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <span className="font-label text-label-md text-white/70">Where it went</span>
            <span className="font-label text-label-sm text-white/60">
              {filteredBudgets.length} categories
            </span>
          </div>
          <div className="flex h-4 w-full gap-0.5 rounded-full overflow-hidden bg-white/10">
            {spendShares.map((c) => (
              <span
                key={c.id}
                title={`${c.name}: ${formatCurrency(c.spent)}`}
                className="h-full transition-[width] duration-300 ease-out motion-reduce:transition-none first:rounded-l-full last:rounded-r-full"
                style={{ width: `${c.share}%`, background: c.color }}
              />
            ))}
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-gutter-lg gap-y-gutter-xs">
            {spendShares.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-gutter-sm font-body text-body-sm text-white/85">
                <span className="flex items-center gap-gutter-xs min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="font-mono tabular-nums text-white">{formatCurrency(c.spent)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Category cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {filteredBudgets.map((cat) => {
          const catSpent = Math.round(cat.spent * periodMultiplier);
          const catLimit = Math.max(1, Math.round(cat.limit * periodMultiplier));
          const isOver = catSpent > catLimit;
          const pct = Math.min(100, Math.round((catSpent / catLimit) * 100));
          const diff = catLimit - catSpent;
          const color = isOver ? "var(--color-danger)" : colorVar(cat.colorClass);

          return (
            <article
              key={cat.id}
              className={cn(
                "relative rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-base h-full overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5",
                isOver && "ring-1 ring-danger/50"
              )}
              style={{ backgroundColor: `color-mix(in srgb, ${color} ${isOver ? 12 : 9}%, transparent)` }}
            >
              <header className="flex items-start justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 text-white shadow-sm"
                    style={{ background: color }}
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

                <div
                  className="relative w-16 h-16 shrink-0 rounded-full grid place-items-center"
                  style={{ background: `conic-gradient(${color} ${pct}%, color-mix(in srgb, ${color} 18%, transparent) 0)` }}
                  role="img"
                  aria-label={`${pct}% of ${cat.name} budget used`}
                >
                  <span className="absolute inset-[6px] rounded-full bg-light-background dark:bg-dark-background" />
                  <span className="relative font-label text-label-md tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {isOver ? "!" : `${pct}%`}
                  </span>
                </div>
              </header>

              <div className="flex items-end justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <span
                    className={cn(
                      "font-display text-headline-lg leading-none tabular-nums",
                      isOver ? "text-danger dark:text-dark-error" : "text-light-on-surface dark:text-dark-on-surface"
                    )}
                  >
                    {formatCurrency(catSpent)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    of {formatCurrency(catLimit)}
                  </span>
                </div>
                <span
                  className={cn(
                    "px-gutter-md py-gutter-xs rounded-full font-label text-label-md tabular-nums",
                    isOver
                      ? "bg-danger text-white"
                      : pct >= 80
                      ? "bg-warning-soft text-on-warning-soft"
                      : "bg-light-surface-container-lowest/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                  )}
                >
                  {isOver ? `${formatCurrency(Math.abs(diff))} over` : `${formatCurrency(diff)} left`}
                </span>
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
              <Select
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
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="budget-category-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <Select
                id="budget-category-scope"
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as WorkspaceScope)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </Select>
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
