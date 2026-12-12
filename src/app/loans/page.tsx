"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHero } from "@/components/PageHero";
import { useGabay } from "@/lib/store";
import { cn, formatCurrency } from "@/lib/utils";

interface CardTheme {
  name: string;
  face: string;
  swatch: string;
  dark: boolean;
  art: React.ReactNode;
}

const CARD_THEMES: CardTheme[] = [
  {
    name: "Aqua",
    face: "bg-gradient-to-br from-sky-400 via-blue-500 to-violet-500",
    swatch: "bg-gradient-to-br from-sky-400 to-violet-500",
    dark: false,
    art: (
      <>
        <span className="absolute -left-10 top-6 w-72 h-44 rounded-[2.5rem] rotate-[-18deg] bg-white/15" />
        <span className="absolute right-[-3rem] top-[-2rem] w-64 h-56 rounded-[3rem] rotate-[28deg] bg-violet-300/25" />
        <span className="absolute right-6 bottom-[-4rem] w-72 h-40 rounded-[3rem] rotate-[-12deg] bg-indigo-500/30" />
      </>
    ),
  },
  {
    name: "Midnight",
    face: "bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-900",
    swatch: "bg-gradient-to-br from-indigo-800 to-slate-950",
    dark: false,
    art: (
      <>
        <span
          className="absolute inset-0 bg-gradient-to-br from-white/15 to-transparent"
          style={{ clipPath: "polygon(35% 0, 100% 0, 100% 100%, 62% 100%)" }}
        />
        <span
          className="absolute inset-0 bg-gradient-to-br from-cyan-300/20 to-transparent"
          style={{ clipPath: "polygon(52% 0, 100% 0, 100% 62%)" }}
        />
        <span className="absolute right-0 top-0 h-full w-px bg-cyan-300/40 rotate-[24deg] origin-top-right" />
      </>
    ),
  },
  {
    name: "Gold",
    face: "bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500",
    swatch: "bg-gradient-to-br from-amber-200 to-amber-500",
    dark: true,
    art: (
      <>
        <span className="absolute -left-8 -top-10 w-72 h-48 rounded-[3rem] rotate-[-14deg] bg-white/35" />
        <span className="absolute right-[-2rem] bottom-[-3rem] w-72 h-44 rounded-[3rem] rotate-[18deg] bg-amber-600/20" />
      </>
    ),
  },
  {
    name: "Platinum",
    face: "bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400",
    swatch: "bg-gradient-to-br from-slate-200 to-slate-400",
    dark: true,
    art: (
      <>
        <span className="absolute -left-6 top-0 w-80 h-48 rounded-[3rem] rotate-[-20deg] bg-white/40" />
        <span className="absolute right-[-3rem] bottom-[-3rem] w-64 h-44 rounded-[3rem] rotate-[16deg] bg-slate-500/20" />
      </>
    ),
  },
  {
    name: "Tangerine",
    face: "bg-orange-500",
    swatch: "bg-orange-500",
    dark: false,
    art: (
      <>
        <span className="absolute -right-10 -top-16 w-60 h-60 rounded-full bg-orange-400/60" />
        <span className="absolute -left-12 bottom-[-5rem] w-72 h-44 rounded-[3rem] rotate-[-10deg] bg-orange-600/40" />
      </>
    ),
  },
];

export default function LoansPage() {
  const { state, markLoanPaymentPaid } = useGabay();
  const loans = state.loans;
  const [selectedId, setSelectedId] = useState<string>(loans[0]?.id ?? "");
  const [themeByLoan, setThemeByLoan] = useState<Record<string, number>>({});
  const holder = (state.settings.profile.name || "Cardholder").toUpperCase();

  const activeLoan = loans.find((l) => l.id === selectedId) ?? loans[0] ?? null;
  const paidAmount = activeLoan ? activeLoan.total - activeLoan.remaining : 0;
  const payoffPct =
    activeLoan && activeLoan.total > 0
      ? Math.min(100, Math.round((paidAmount / activeLoan.total) * 100))
      : 0;

  const totalOwed = loans.reduce((n, l) => n + l.remaining, 0);
  const totalBorrowed = loans.reduce((n, l) => n + l.total, 0);
  const repaidPct = totalBorrowed > 0 ? ((totalBorrowed - totalOwed) / totalBorrowed) * 100 : 0;
  const nextLoan = [...loans].sort((a, b) => a.nextDueISO.localeCompare(b.nextDueISO))[0];
  const overdueCount = loans.filter((l) => l.status === "Overdue").length;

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

      {loans.length > 0 && (
        <PageHero
          ariaLabel="Loans overview"
          label="Total still owed"
          value={formatCurrency(totalOwed)}
          note={`of ${formatCurrency(totalBorrowed)} borrowed`}
          pills={[
            ...(nextLoan ? [{ text: `Next: ${nextLoan.lender} · ${nextLoan.nextDue}`, tone: "neutral" as const }] : []),
            ...(overdueCount > 0
              ? [{ text: `${overdueCount} overdue`, tone: "bad" as const }]
              : [{ text: "All current", tone: "good" as const }]),
          ]}
          ring={{ pct: repaidPct, caption: "repaid", ariaLabel: "Share of all loans repaid" }}
        />
      )}

      {loans.length === 0 || !activeLoan ? (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl text-center">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No active loans on file.
          </p>
        </section>
      ) : (
        <>
          {/* Loan Cards */}
          <section className="flex flex-wrap gap-gutter-lg">
            {loans.map((loan, idx) => {
              const isSelected = loan.id === activeLoan.id;
              const pct =
                loan.total > 0
                  ? Math.min(100, Math.round(((loan.total - loan.remaining) / loan.total) * 100))
                  : 0;
              const theme = CARD_THEMES[(themeByLoan[loan.id] ?? idx) % CARD_THEMES.length];
              const fg = theme.dark ? "text-slate-900" : "text-white";
              const muted = theme.dark ? "text-slate-900/70" : "text-white/75";
              return (
                <button
                  key={loan.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(loan.id)}
                  className={cn(
                    "relative overflow-hidden text-left rounded-xl p-gutter-base aspect-[1.586/1] min-h-[11rem] w-full max-w-[22rem] flex flex-col justify-between shadow-lg transition-all duration-200 ease-out active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
                    theme.face,
                    fg,
                    isSelected
                      ? "ring-2 ring-offset-2 ring-light-primary dark:ring-dark-primary ring-offset-light-background dark:ring-offset-dark-background -translate-y-0.5 shadow-xl"
                      : "opacity-90 hover:opacity-100 hover:-translate-y-0.5"
                  )}
                >
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                    {theme.art}
                    {theme.name === "Tangerine" && (
                      <span className="absolute right-4 top-[40%] -translate-y-1/2 font-display font-bold text-2xl leading-[0.9] text-white/25 -rotate-6 text-right">
                        {loan.lender.split(" ").map((w, i) => (
                          <span key={i} className="block">
                            {w}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>

                  <header className="relative flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-title text-title-md leading-tight">{loan.lender}</h2>
                      <p className={cn("font-body text-body-sm", muted)}>
                        {loan.purpose} · {loan.interest}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0",
                        loan.status === "Overdue"
                          ? "bg-red-200 text-red-900"
                          : loan.status === "Due soon"
                          ? "bg-amber-100 text-amber-900"
                          : theme.dark
                          ? "bg-slate-900/15 text-slate-900"
                          : "bg-white/25 text-white"
                      )}
                    >
                      {loan.status}
                    </span>
                  </header>

                  <div className="relative flex items-center gap-gutter-md">
                    <span
                      aria-hidden="true"
                      className="relative w-9 h-7 rounded-[5px] bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500 shadow-inner overflow-hidden ring-1 ring-amber-700/30"
                    >
                      <span className="absolute inset-x-0 top-1/2 h-px bg-amber-700/40" />
                      <span className="absolute inset-y-0 left-1/3 w-px bg-amber-700/40" />
                      <span className="absolute inset-y-0 left-2/3 w-px bg-amber-700/40" />
                    </span>
                    <span className={cn("material-symbols-outlined text-title-md rotate-90", muted)} aria-hidden="true">
                      contactless
                    </span>
                  </div>

                  <div className="relative flex flex-col gap-gutter-xs">
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-mono text-title-lg tracking-wider tabular-nums">
                        {formatCurrency(loan.remaining)}
                        <span className={cn("font-label text-label-md tracking-normal", muted)}> left</span>
                      </span>
                      <span className={cn("font-mono text-body-sm tabular-nums", muted)}>
                        of {formatCurrency(loan.total)} · {pct}%
                      </span>
                    </div>
                    <div className={cn("w-full h-1.5 rounded-full overflow-hidden", theme.dark ? "bg-slate-900/20" : "bg-white/25")}>
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
                          theme.dark ? "bg-slate-900" : "bg-white"
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-end justify-between gap-gutter-sm pt-1">
                      <span className="font-mono text-body-sm tracking-widest truncate">{holder}</span>
                      <span className="flex flex-col items-end shrink-0 leading-tight">
                        <span className={cn("text-[9px] uppercase tracking-wider", muted)}>Next due</span>
                        <span className="font-mono text-body-sm">{loan.nextDue}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          <div role="group" aria-label={`Card style for ${activeLoan.lender}`} className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Card style
            </span>
            {CARD_THEMES.map((t, i) => {
              const current = (themeByLoan[activeLoan.id] ?? loans.findIndex((l) => l.id === activeLoan.id)) % CARD_THEMES.length === i;
              return (
                <button
                  key={t.name}
                  type="button"
                  title={t.name}
                  aria-label={`${t.name} card style`}
                  aria-pressed={current}
                  onClick={() => setThemeByLoan((prev) => ({ ...prev, [activeLoan.id]: i }))}
                  className={cn(
                    "w-7 h-7 rounded-full border-2 transition-transform duration-150 ease-out hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary",
                    t.swatch,
                    current ? "border-light-on-surface dark:border-dark-on-surface" : "border-transparent"
                  )}
                />
              );
            })}
          </div>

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
