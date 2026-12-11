"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useGabay } from "@/lib/store";
import { cn, formatCurrency } from "@/lib/utils";

export default function LoansPage() {
  const { state, markLoanPaymentPaid } = useGabay();
  const loans = state.loans;
  const [selectedId, setSelectedId] = useState<string>(loans[0]?.id ?? "");

  const activeLoan = loans.find((l) => l.id === selectedId) ?? loans[0] ?? null;
  const paidAmount = activeLoan ? activeLoan.total - activeLoan.remaining : 0;
  const payoffPct =
    activeLoan && activeLoan.total > 0
      ? Math.min(100, Math.round((paidAmount / activeLoan.total) * 100))
      : 0;

  return (
    <AppShell>
      <section className="flex flex-col gap-gutter-xs">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              credit_score
            </span>
          </span>
          <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Loan tracker
          </h1>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Track balances, interest rates, payoff progress, and upcoming installments.
        </p>
      </section>

      {loans.length === 0 || !activeLoan ? (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No active loans on file.
          </p>
        </section>
      ) : (
        <>
          {/* Loan Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {loans.map((loan) => {
              const isSelected = loan.id === activeLoan.id;
              const pct =
                loan.total > 0
                  ? Math.min(100, Math.round(((loan.total - loan.remaining) / loan.total) * 100))
                  : 0;
              return (
                <button
                  key={loan.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(loan.id)}
                  className={cn(
                    "text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-lg p-gutter-lg shadow-sm hover:shadow-md flex flex-col justify-between gap-gutter-base transition-all duration-200 ease-out active:scale-[0.99]",
                    isSelected
                      ? "border-light-primary dark:border-dark-primary ring-1 ring-light-primary dark:ring-dark-primary"
                      : "border-light-outline-variant dark:border-dark-outline-variant"
                  )}
                >
                  <header className="flex items-center justify-between w-full gap-gutter-sm">
                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {loan.lender}
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {loan.purpose} · {loan.interest}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0",
                        loan.status === "Overdue"
                          ? "bg-danger-soft text-on-danger-soft"
                          : loan.status === "Due soon"
                          ? "bg-warning-soft text-on-warning-soft"
                          : "bg-success-soft text-on-success-soft"
                      )}
                    >
                      {loan.status}
                    </span>
                  </header>

                  <div className="w-full flex flex-col gap-gutter-xs">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatCurrency(loan.remaining)} left
                      </span>
                      <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        of {formatCurrency(loan.total)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full bg-module-finance transition-[width] duration-300 ease-out motion-reduce:transition-none"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>Next due: {loan.nextDue}</span>
                    <span className="font-mono tabular-nums">{pct}% paid off</span>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Selected Loan Detail + Payment Schedule */}
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-base">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {activeLoan.lender} — Payment schedule
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatCurrency(paidAmount)} paid · {formatCurrency(activeLoan.remaining)} remaining ({payoffPct}%)
                </p>
              </div>
            </header>

            <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-module-finance transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${payoffPct}%` }}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Due date
                    </th>
                    <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Amount
                    </th>
                    <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Status
                    </th>
                    <th className="py-gutter-sm px-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {activeLoan.schedule.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50 transition-colors duration-150 ease-out"
                    >
                      <td className="py-gutter-md px-gutter-md font-mono text-body-sm text-light-on-surface dark:text-dark-on-surface">
                        {row.dueDate}
                      </td>
                      <td className="py-gutter-md px-gutter-md font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatCurrency(row.amount)}
                      </td>
                      <td className="py-gutter-md px-gutter-md">
                        <span
                          className={cn(
                            "px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                            row.status === "Paid"
                              ? "bg-success-soft text-on-success-soft"
                              : row.status === "Overdue"
                              ? "bg-danger-soft text-on-danger-soft"
                              : "bg-warning-soft text-on-warning-soft"
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-gutter-md px-gutter-md text-right">
                        {row.status !== "Paid" ? (
                          <button
                            type="button"
                            onClick={() => markLoanPaymentPaid(activeLoan.id, row.id)}
                            className="px-gutter-md py-1 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                          >
                            Mark paid
                          </button>
                        ) : (
                          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
