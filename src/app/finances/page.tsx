"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { Transaction, TransactionType, WorkspaceScope } from "@/lib/types";
import {
  ANCHOR_TODAY_ISO,
  cn,
  formatCurrency,
  formatDisplayDate,
  parseISODateUTC,
} from "@/lib/utils";

const OPENING_BALANCES: Record<string, number> = {
  Checking: 1990.5,
  "High-yield savings": 11470.0,
  "E-wallet": 655.19,
};

const PRIOR_CASHFLOW_MONTHS = [
  { label: "Jul", income: 4100, expense: 2800 },
  { label: "Aug", income: 4300, expense: 3050 },
  { label: "Sep", income: 4050, expense: 2600 },
  { label: "Oct", income: 4600, expense: 3300 },
  { label: "Nov", income: 4450, expense: 2750 },
];

const DONUT_CIRC = 238.76;

export default function FinancesPage() {
  const {
    state,
    addTransaction,
    updateTransaction,
    duplicateTransaction,
    archiveTransaction,
    deleteTransaction,
  } = useGabay();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [accountFilter, setAccountFilter] = useState<string>("All");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [dateISO, setDateISO] = useState(ANCHOR_TODAY_ISO);
  const [txType, setTxType] = useState<TransactionType>("Expense");
  const [category, setCategory] = useState("Groceries");
  const [account, setAccount] = useState("Checking");
  const [scope, setScope] = useState<WorkspaceScope>("personal");
  const [recurring, setRecurring] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const merged = [
      ...state.budgets.map((b) => b.name),
      "Salary",
      "Utilities",
      "Other",
    ];
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const item of merged) {
      const key = item.trim();
      if (key && !seen.has(key.toLowerCase())) {
        seen.add(key.toLowerCase());
        unique.push(key);
      }
    }
    return unique;
  }, [state.budgets]);

  const activeTransactions = useMemo(
    () => state.transactions.filter((tx) => !tx.archived),
    [state.transactions]
  );

  const accountBalances = useMemo(() => {
    const totals: Record<string, number> = {
      Checking: OPENING_BALANCES.Checking,
      "High-yield savings": OPENING_BALANCES["High-yield savings"],
      "E-wallet": OPENING_BALANCES["E-wallet"],
    };
    for (const tx of activeTransactions) {
      const signed = tx.type === "Income" ? tx.amount : -tx.amount;
      totals[tx.account] = (totals[tx.account] ?? 0) + signed;
    }
    return totals;
  }, [activeTransactions]);

  const monthlyCashflow = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of activeTransactions) {
      if (tx.type === "Income") income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income,
      expense,
      net: income - expense,
    };
  }, [activeTransactions]);

  const cashflowChart = useMemo(() => {
    const months = [
      ...PRIOR_CASHFLOW_MONTHS.map((m) => ({ ...m, active: false })),
      {
        label: "Dec",
        income: monthlyCashflow.income,
        expense: monthlyCashflow.expense,
        active: true,
      },
    ];
    const maxVal = Math.max(
      100,
      ...months.flatMap((m) => [m.income, m.expense])
    );
    return months.map((m) => ({
      ...m,
      inPct: `${Math.max(8, Math.round((m.income / maxVal) * 100))}%`,
      outPct: `${Math.max(8, Math.round((m.expense / maxVal) * 100))}%`,
    }));
  }, [monthlyCashflow]);

  const categoryBreakdown = useMemo(() => {
    const expenses = activeTransactions.filter((tx) => tx.type === "Expense");
    const total = expenses.reduce((sum, tx) => sum + tx.amount, 0);
    const byCat = new Map<string, number>();
    for (const tx of expenses) {
      byCat.set(tx.category, (byCat.get(tx.category) ?? 0) + tx.amount);
    }
    const palette = [
      { dot: "bg-light-primary dark:bg-dark-primary", stroke: "text-light-primary dark:text-dark-primary" },
      { dot: "bg-module-finance", stroke: "text-module-finance" },
      { dot: "bg-accent", stroke: "text-accent" },
      { dot: "bg-module-tasks", stroke: "text-module-tasks" },
    ];

    const sorted = Array.from(byCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const slices: {
      name: string;
      value: number;
      pct: number;
      dashArray: string;
      dashOffset: string;
      dotClass: string;
      strokeClass: string;
    }[] = [];
    let offsetAcc = 0;
    for (let idx = 0; idx < sorted.length; idx += 1) {
      const [name, value] = sorted[idx];
      const pct = total > 0 ? Math.round((value / total) * 100) : 0;
      const len = total > 0 ? (value / total) * DONUT_CIRC : 0;
      const dashOffset = -offsetAcc;
      offsetAcc += len;
      slices.push({
        name,
        value,
        pct,
        dashArray: `${len.toFixed(1)} ${DONUT_CIRC}`,
        dashOffset: dashOffset.toFixed(1),
        dotClass: palette[idx % palette.length].dot,
        strokeClass: palette[idx % palette.length].stroke,
      });
    }

    return { total, slices };
  }, [activeTransactions]);

  const filteredTransactions = useMemo(() => {
    return state.transactions.filter((tx) => {
      if (!showArchived && tx.archived) return false;
      if (typeFilter !== "All" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "All" && tx.category !== categoryFilter) return false;
      if (accountFilter !== "All" && tx.account !== accountFilter) return false;
      if (
        search.trim() &&
        !tx.description.toLowerCase().includes(search.trim().toLowerCase()) &&
        !tx.category.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.transactions, showArchived, search, typeFilter, categoryFilter, accountFilter]);

  const openAddModal = () => {
    setEditingTx(null);
    setDesc("");
    setAmount("");
    setDateISO(ANCHOR_TODAY_ISO);
    setTxType("Expense");
    setCategory(categoryOptions[0] ?? "Groceries");
    setAccount("Checking");
    setScope("personal");
    setRecurring(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setDesc(tx.description);
    setAmount(String(tx.amount));
    setDateISO(tx.dateISO);
    setTxType(tx.type);
    setCategory(tx.category);
    setAccount(tx.account);
    setScope(tx.scope);
    setRecurring(tx.recurring);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDesc = desc.trim();
    const numericAmount = Number(amount);

    if (!trimmedDesc) {
      setFormError("Please enter a transaction description.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Amount must be greater than $0.00.");
      return;
    }
    if (!parseISODateUTC(dateISO)) {
      setFormError("Please select a valid transaction date.");
      return;
    }

    const cleanAmount = Math.round(numericAmount * 100) / 100;
    const displayDate = formatDisplayDate(dateISO);

    if (editingTx) {
      updateTransaction(editingTx.id, {
        description: trimmedDesc,
        amount: cleanAmount,
        date: displayDate,
        dateISO,
        type: txType,
        category,
        account,
        scope,
        recurring,
      });
    } else {
      addTransaction({
        date: displayDate,
        dateISO,
        description: trimmedDesc,
        category,
        account,
        type: txType,
        amount: cleanAmount,
        scope,
        recurring,
      });
    }
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Financial tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Live account balances, cash flow, category breakdown, and transaction ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Add transaction</span>
        </button>
      </section>

      {/* Account Balances Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex items-center justify-between h-full">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Checking account
            </span>
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatCurrency(accountBalances.Checking, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="w-10 h-10 rounded-full bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              account_balance
            </span>
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex items-center justify-between h-full">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              High-yield savings
            </span>
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatCurrency(accountBalances["High-yield savings"], { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="w-10 h-10 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              savings
            </span>
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex items-center justify-between h-full">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cash &amp; e-wallet
            </span>
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatCurrency(accountBalances["E-wallet"], { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span className="w-10 h-10 rounded-full bg-accent-soft text-on-accent-soft inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              payments
            </span>
          </span>
        </article>
      </section>

      {/* Charts Row: Monthly Cash Flow + Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Monthly cash flow
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Income {formatCurrency(monthlyCashflow.income)} · Expenses{" "}
                {formatCurrency(monthlyCashflow.expense)} · Net{" "}
                <span
                  className={
                    monthlyCashflow.net >= 0
                      ? "text-module-finance dark:text-on-module-finance-soft font-medium"
                      : "text-danger dark:text-dark-error font-medium"
                  }
                >
                  {formatCurrency(monthlyCashflow.net, { showPlus: true })}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span className="px-gutter-sm py-0.5 rounded-full bg-success-soft text-on-success-soft font-label text-label-sm">
                Income
              </span>
              <span className="px-gutter-sm py-0.5 rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
                Expense
              </span>
            </div>
          </header>

          <div className="grid grid-cols-6 gap-gutter-sm items-end h-36 pt-gutter-sm">
            {cashflowChart.map((m) => (
              <div key={m.label} className="flex flex-col items-center gap-1 h-full justify-end">
                <div className="flex items-end gap-1 h-28">
                  <div
                    className="w-3.5 rounded-sm bg-module-finance transition-[height] duration-300 ease-out"
                    style={{ height: m.inPct }}
                  />
                  <div
                    className="w-3.5 rounded-sm bg-danger transition-[height] duration-300 ease-out"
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
        </article>

        <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Category breakdown
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Recorded expenses ({formatCurrency(categoryBreakdown.total)})
            </p>
          </header>

          {categoryBreakdown.slices.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-lg">
              No active expenses recorded yet.
            </p>
          ) : (
            <div className="flex items-center gap-gutter-lg">
              <svg viewBox="0 0 100 100" className="w-28 h-28 -rotate-90 shrink-0" aria-label="Category breakdown chart">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="14"
                  className="text-light-surface-container dark:text-dark-surface-container-high"
                />
                {categoryBreakdown.slices.map((slice) => (
                  <circle
                    key={slice.name}
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                    strokeDasharray={slice.dashArray}
                    strokeDashoffset={slice.dashOffset}
                    className={cn(
                      "transition-[stroke-dasharray,stroke-dashoffset] duration-300 ease-out",
                      slice.strokeClass
                    )}
                  />
                ))}
              </svg>
              <ul className="flex-1 flex flex-col gap-gutter-sm min-w-0">
                {categoryBreakdown.slices.map((slice) => (
                  <li key={slice.name} className="flex items-center justify-between gap-gutter-sm">
                    <span className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", slice.dotClass)} />
                      <span className="truncate">{slice.name}</span>
                    </span>
                    <span className="font-mono text-body-sm tabular-nums shrink-0">
                      {slice.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </section>

      {/* Transactions Table Card */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-sm overflow-hidden">
        <div className="p-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <label htmlFor="finances-search" className="sr-only">
              Filter transactions
            </label>
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="finances-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant or note..."
              className="w-full pl-9 pr-3 py-gutter-xs rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div>
              <label htmlFor="finances-filter-type" className="sr-only">
                Filter by type
              </label>
              <select
                id="finances-filter-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="All">All types</option>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </div>

            <div>
              <label htmlFor="finances-filter-category" className="sr-only">
                Filter by category
              </label>
              <select
                id="finances-filter-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="All">All categories</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="finances-filter-account" className="sr-only">
                Filter by account
              </label>
              <select
                id="finances-filter-account"
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="All">All accounts</option>
                <option value="Checking">Checking</option>
                <option value="High-yield savings">High-yield savings</option>
                <option value="E-wallet">E-wallet</option>
              </select>
            </div>

            <label
              htmlFor="finances-show-archived"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <input
                id="finances-show-archived"
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-light-outline text-light-primary"
              />
              <span>Archived</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Description
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Category
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Account
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Type
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Amount
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isIncome = tx.type === "Income";
                  const signedAmount = isIncome ? tx.amount : -tx.amount;
                  return (
                    <tr
                      key={tx.id}
                      className={cn(
                        "hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60 transition-colors duration-150 ease-out",
                        tx.archived && "opacity-60"
                      )}
                    >
                      <td className="py-gutter-md px-gutter-lg font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {tx.date}
                      </td>
                      <td className="py-gutter-md px-gutter-lg font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {tx.description}{" "}
                        {tx.recurring && (
                          <span
                            className="material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary align-middle"
                            title="Recurring"
                          >
                            repeat
                          </span>
                        )}
                        {tx.archived && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm">
                            Archived
                          </span>
                        )}
                      </td>
                      <td className="py-gutter-md px-gutter-lg">
                        <span
                          className={cn(
                            "px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                            isIncome
                              ? "bg-success-soft text-on-success-soft"
                              : tx.category === "Groceries"
                              ? "bg-module-finance-soft text-on-module-finance-soft"
                              : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                          )}
                        >
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-gutter-md px-gutter-lg font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {tx.account}
                      </td>
                      <td className="py-gutter-md px-gutter-lg">
                        <span
                          className={cn(
                            "px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                            isIncome
                              ? "bg-success-soft text-on-success-soft"
                              : "bg-danger-soft text-on-danger-soft"
                          )}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td
                        className={cn(
                          "py-gutter-md px-gutter-lg font-mono text-body-md text-right tabular-nums",
                          isIncome
                            ? "text-module-finance dark:text-on-module-finance-soft"
                            : "text-danger dark:text-dark-error"
                        )}
                      >
                        {formatCurrency(signedAmount, {
                          showPlus: isIncome,
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-gutter-md px-gutter-lg text-right">
                        <div className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <button
                            type="button"
                            onClick={() => openEditModal(tx)}
                            aria-label={`Edit ${tx.description}`}
                            className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.95]"
                          >
                            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateTransaction(tx.id)}
                            aria-label={`Duplicate ${tx.description}`}
                            className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.95]"
                          >
                            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                              content_copy
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => archiveTransaction(tx.id)}
                            aria-label={
                              tx.archived
                                ? `Unarchive ${tx.description}`
                                : `Archive ${tx.description}`
                            }
                            className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.95]"
                          >
                            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                              {tx.archived ? "unarchive" : "archive"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTransaction(tx.id)}
                            aria-label={`Delete ${tx.description}`}
                            className="p-1 rounded hover:bg-danger-soft hover:text-on-danger-soft transition-all duration-150 ease-out active:scale-[0.95]"
                          >
                            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTx ? "Edit transaction" : "Add transaction"}
        titleId="tx-modal-title"
        description="Expense transactions in December 2026 automatically sync with matching budget categories."
      >
        <form onSubmit={handleSaveTx} noValidate className="flex flex-col gap-gutter-md">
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
              htmlFor="tx-description"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Description
            </label>
            <input
              id="tx-description"
              type="text"
              data-autofocus
              value={desc}
              onChange={(e) => {
                setDesc(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Organic Market Groceries"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-amount"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Amount ($)
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-date"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={dateISO}
                onChange={(e) => {
                  setDateISO(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-type"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Type
              </label>
              <select
                id="tx-type"
                value={txType}
                onChange={(e) => setTxType(e.target.value as TransactionType)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Expense">Expense</option>
                <option value="Income">Income</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-category"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Category
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-account"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Account
              </label>
              <select
                id="tx-account"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Checking">Checking</option>
                <option value="High-yield savings">High-yield savings</option>
                <option value="E-wallet">E-wallet</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="tx-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <select
                id="tx-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as WorkspaceScope)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </select>
            </div>
          </div>

          <label
            htmlFor="tx-recurring"
            className="flex items-center justify-between py-1 cursor-pointer"
          >
            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Recurring monthly
            </span>
            <input
              id="tx-recurring"
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="rounded border-light-outline text-light-primary"
            />
          </label>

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
              {editingTx ? "Update transaction" : "Save transaction"}
            </button>
          </footer>
        </form>
      </Modal>
    </AppShell>
  );
}
