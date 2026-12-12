"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Segmented } from "@/components/Segmented";
import { DateField } from "@/components/DateTimeFields";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { WorkspaceScope } from "@/lib/types";
import {
  ANCHOR_MONTH_INDEX,
  ANCHOR_TODAY_ISO,
  ANCHOR_YEAR,
  addDaysISO,
  cn,
  formatCurrency,
  formatDisplayDate,
  getMonthCalendarGrid,
  parseISODateUTC,
} from "@/lib/utils";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function BillsPage() {
  const { state, addBill, toggleBillPaid } = useGabay();
  const [view, setView] = useState<"list" | "calendar">("list");

  const [modalOpen, setModalOpen] = useState(false);
  const [billName, setBillName] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDueISO, setBillDueISO] = useState(ANCHOR_TODAY_ISO);
  const [billScope, setBillScope] = useState<WorkspaceScope>("personal");
  const [billRecurring, setBillRecurring] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const bills = state.bills;
  const monthlyTotal = useMemo(
    () => bills.reduce((s, b) => s + b.amount, 0),
    [bills]
  );

  const weekEndISO = addDaysISO(ANCHOR_TODAY_ISO, 6);
  const upcomingThisWeek = useMemo(
    () =>
      bills.filter(
        (b) =>
          b.status !== "Paid" &&
          (b.status === "Overdue" ||
            (b.dueDateISO >= ANCHOR_TODAY_ISO && b.dueDateISO <= weekEndISO))
      ),
    [bills, weekEndISO]
  );

  const summary = useMemo(() => {
    const unpaid = bills.filter((b) => b.status !== "Paid");
    const unpaidTotal = unpaid.reduce((sum, b) => sum + b.amount, 0);
    const paidTotal = monthlyTotal - unpaidTotal;
    const paidPct = monthlyTotal > 0 ? Math.round((paidTotal / monthlyTotal) * 100) : 0;
    const next = [...unpaid].sort((x, y) => x.dueDateISO.localeCompare(y.dueDateISO))[0];
    return { unpaid, unpaidTotal, paidTotal, paidPct, next };
  }, [bills, monthlyTotal]);

  const sortedBills = useMemo(
    () =>
      [...bills].sort((x, y) => {
        const px = x.status === "Paid" ? 1 : 0;
        const py = y.status === "Paid" ? 1 : 0;
        return px - py || x.dueDateISO.localeCompare(y.dueDateISO);
      }),
    [bills]
  );

  const todayDay = parseISODateUTC(ANCHOR_TODAY_ISO)?.getUTCDate() ?? 1;
  const daysInMonth = new Date(Date.UTC(ANCHOR_YEAR, ANCHOR_MONTH_INDEX + 1, 0)).getUTCDate();

  const calendarGrid = useMemo(
    () => getMonthCalendarGrid(ANCHOR_YEAR, ANCHOR_MONTH_INDEX),
    []
  );

  const openAddModal = () => {
    setBillName("");
    setBillAmount("");
    setBillDueISO(ANCHOR_TODAY_ISO);
    setBillScope("personal");
    setBillRecurring(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = billName.trim();
    const numericAmount = Number(billAmount);
    const parsedDate = parseISODateUTC(billDueISO);

    if (!trimmed) {
      setFormError("Please enter a bill name.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Bill amount must be greater than $0.00.");
      return;
    }
    if (!parsedDate) {
      setFormError("Please choose a valid due date.");
      return;
    }

    const cleanAmount = Math.round(numericAmount * 100) / 100;
    const dayOfMonth = parsedDate.getUTCDate();
    const status = billDueISO < ANCHOR_TODAY_ISO ? "Overdue" : "Due soon";

    addBill({
      name: trimmed,
      amount: cleanAmount,
      dueDate: formatDisplayDate(billDueISO),
      dueDateISO: billDueISO,
      dayOfMonth,
      status,
      recurring: billRecurring,
      scope: billScope,
    });
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header + List/Calendar Toggle + Add Bill */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-finance-soft text-on-module-finance-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                receipt_long
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Bills tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Monthly total: {formatCurrency(monthlyTotal, { minimumFractionDigits: 2 })} across {bills.length} bills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm self-start sm:self-auto">
          <Segmented kind="tabs" label="Bills view" value={view} onChange={setView} options={["list", "calendar"] as const} capitalize />

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Add bill</span>
          </button>
        </div>
      </section>

      {/* Hero: what is still to pay and when it lands */}
      <section
        aria-label="Bills summary"
        className="relative overflow-hidden rounded-2xl bg-hero text-white p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 w-80 h-80 rounded-full bg-white/[0.06]" />
        <span aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-hero-glow/10" />

        <div className="relative flex flex-wrap items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-label text-label-md text-white/70">Still to pay this month</span>
            <span className="font-display text-5xl leading-none tabular-nums">
              {formatCurrency(summary.unpaidTotal, { minimumFractionDigits: 2 })}
            </span>
            <span className="font-body text-body-md text-white/75 tabular-nums">
              {formatCurrency(summary.paidTotal, { minimumFractionDigits: 2 })} paid of{" "}
              {formatCurrency(monthlyTotal, { minimumFractionDigits: 2 })} · {summary.unpaid.length} left
            </span>
            {upcomingThisWeek.length > 0 ? (
              <span className="mt-gutter-sm inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-amber-300/20 text-amber-100 font-label text-label-md">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">schedule</span>
                {upcomingThisWeek.length} {upcomingThisWeek.length === 1 ? "bill needs" : "bills need"} attention this week
              </span>
            ) : (
              <span className="mt-gutter-sm inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-emerald-300/20 text-emerald-100 font-label text-label-md">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">check_circle</span>
                Nothing due this week
              </span>
            )}
          </div>

          <div
            className="relative w-36 h-36 shrink-0 rounded-full grid place-items-center"
            style={{ background: `conic-gradient(var(--color-hero-ring) ${summary.paidPct}%, rgba(255,255,255,0.14) 0)` }}
            role="img"
            aria-label={`${summary.paidPct}% of this month's bills paid`}
          >
            <span className="absolute inset-[10px] rounded-full bg-hero" />
            <span className="relative flex flex-col items-center leading-tight">
              <span className="font-display text-headline-lg tabular-nums">{summary.paidPct}%</span>
              <span className="font-label text-label-sm text-white/70">paid</span>
            </span>
          </div>
        </div>

        <div className="relative flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-md gap-y-gutter-xs">
            <span className="font-label text-label-md text-white/70 whitespace-nowrap">Due dates this month</span>
            {summary.next && (
              <span className="font-label text-label-sm text-white/70">
                Next: {summary.next.name} · {summary.next.dueDate}
              </span>
            )}
          </div>
          <div className="relative h-10">
            <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/15" />
            <span
              className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/40"
              style={{ width: `${((todayDay - 0.5) / daysInMonth) * 100}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-white/70"
              style={{ left: `${((todayDay - 0.5) / daysInMonth) * 100}%` }}
            >
              <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 -translate-y-full font-label text-[10px] uppercase tracking-wider text-white/80 whitespace-nowrap">
                Today
              </span>
            </span>
            {bills.map((b) => (
              <span
                key={b.id}
                title={`${b.name} · ${b.dueDate} · ${formatCurrency(b.amount, { minimumFractionDigits: 2 })} · ${b.status}`}
                className={cn(
                  "absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-hero",
                  b.status === "Paid"
                    ? "bg-emerald-300"
                    : b.status === "Overdue"
                    ? "bg-red-300"
                    : b.status === "Due soon"
                    ? "bg-amber-300"
                    : "bg-white"
                )}
                style={{ left: `${((b.dayOfMonth - 0.5) / daysInMonth) * 100}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between font-mono text-[10px] text-white/50 tabular-nums">
            <span>1</span>
            <span>{Math.round(daysInMonth / 2)}</span>
            <span>{daysInMonth}</span>
          </div>
        </div>
      </section>

      {/* List or Calendar View */}
      {view === "list" ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
          {sortedBills.map((bill) => {
            const due = parseISODateUTC(bill.dueDateISO);
            const today = parseISODateUTC(ANCHOR_TODAY_ISO);
            const diffDays =
              due && today ? Math.round((due.getTime() - today.getTime()) / 86400000) : 0;
            const paid = bill.status === "Paid";
            const overdue = bill.status === "Overdue";
            const soon = bill.status === "Due soon";
            const when = paid
              ? "Paid"
              : diffDays === 0
              ? "Due today"
              : diffDays > 0
              ? `Due in ${diffDays} ${diffDays === 1 ? "day" : "days"}`
              : `${Math.abs(diffDays)} ${Math.abs(diffDays) === 1 ? "day" : "days"} overdue`;
            const accent = paid
              ? "var(--color-module-finance)"
              : overdue
              ? "var(--color-danger)"
              : soon
              ? "var(--color-accent)"
              : "var(--color-module-tasks)";
            return (
              <article
                key={bill.id}
                className={cn(
                  "rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-base h-full transition-transform duration-200 ease-out hover:-translate-y-0.5",
                  overdue && "ring-1 ring-danger/50",
                  paid && "opacity-80"
                )}
                style={{ backgroundColor: `color-mix(in srgb, ${accent} ${overdue ? 12 : 9}%, transparent)` }}
              >
                <header className="flex items-start gap-gutter-md">
                  <span
                    className="w-14 shrink-0 rounded-xl overflow-hidden text-center shadow-sm bg-light-surface-container-lowest dark:bg-dark-surface-container"
                    aria-hidden="true"
                  >
                    <span
                      className="block py-0.5 font-label text-[10px] uppercase tracking-wider text-white"
                      style={{ background: accent }}
                    >
                      {due ? due.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) : ""}
                    </span>
                    <span className="block py-1 font-display text-title-lg leading-none text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {due ? due.getUTCDate() : ""}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {bill.name}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                      {bill.recurring ? "Recurring monthly" : "One-time"} · {bill.scope}
                    </p>
                    <span
                      className={cn(
                        "mt-gutter-xs inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                        paid
                          ? "bg-success-soft text-on-success-soft"
                          : overdue
                          ? "bg-danger text-white"
                          : soon
                          ? "bg-warning-soft text-on-warning-soft"
                          : "bg-light-surface-container-lowest/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                      )}
                    >
                      {when}
                    </span>
                  </div>
                </header>

                <div className="flex items-end justify-between gap-gutter-sm">
                  <span className="font-display text-headline-lg leading-none tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {formatCurrency(bill.amount, { minimumFractionDigits: 2 })}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBillPaid(bill.id)}
                    className={cn(
                      "px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98]",
                      paid
                        ? "border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-lowest/70 dark:hover:bg-dark-surface-container"
                        : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90"
                    )}
                  >
                    {paid ? "Mark unpaid" : "Mark paid"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm">
          <header className="flex items-center justify-between mb-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {calendarGrid.monthLabel}
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Today: Dec 10, 2026
            </span>
          </header>

          <div className="grid grid-cols-7 gap-2 font-label text-label-sm">
            {WEEKDAY_HEADERS.map((weekday) => (
              <div
                key={weekday}
                className="text-center py-1 text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {weekday}
              </div>
            ))}

            {calendarGrid.cells.map((cell, idx) => {
              if (!cell.day || !cell.dateISO) {
                return (
                  <div
                    key={`empty-${idx}`}
                    aria-hidden="true"
                    className="min-h-20 p-1.5 rounded-md bg-light-surface-container-low/40 dark:bg-dark-surface-container/30"
                  />
                );
              }

              const isToday = cell.dateISO === ANCHOR_TODAY_ISO;
              const dayBills = bills.filter(
                (b) =>
                  b.dueDateISO === cell.dateISO ||
                  (b.recurring && b.dayOfMonth === cell.day)
              );

              return (
                <div
                  key={cell.dateISO}
                  className={cn(
                    "min-h-20 p-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-left flex flex-col gap-1 border transition-colors duration-150 ease-out",
                    isToday
                      ? "border-light-primary dark:border-dark-primary ring-1 ring-light-primary/40 dark:ring-dark-primary/40"
                      : "border-transparent"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-label-sm tabular-nums",
                      isToday
                        ? "text-light-primary dark:text-dark-primary font-semibold"
                        : "text-light-on-surface dark:text-dark-on-surface"
                    )}
                  >
                    {cell.day}
                  </span>
                  {dayBills.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleBillPaid(b.id)}
                      title={`${b.name} (${formatCurrency(b.amount, { minimumFractionDigits: 2 })}) — ${b.status}`}
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] truncate text-left transition-opacity duration-150 ease-out hover:opacity-85",
                        b.status === "Paid"
                          ? "bg-success-soft text-on-success-soft"
                          : b.status === "Overdue"
                          ? "bg-danger-soft text-on-danger-soft"
                          : "bg-module-finance-soft text-on-module-finance-soft"
                      )}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Add Bill Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add bill"
        titleId="bills-modal-title"
        description="Track recurring monthly or one-time due dates across your calendar."
      >
        <form onSubmit={handleAddBill} noValidate className="flex flex-col gap-gutter-md">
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
              htmlFor="bill-name"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Bill name
            </label>
            <input
              id="bill-name"
              type="text"
              data-autofocus
              value={billName}
              onChange={(e) => {
                setBillName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Mobile Postpaid Plan"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="bill-amount"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Amount ($)
              </label>
              <input
                id="bill-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={billAmount}
                onChange={(e) => {
                  setBillAmount(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="45.00"
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="bill-due-date"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Due date
              </label>
              <DateField
                id="bill-due-date"
                
                value={billDueISO}
                onChange={(e) => {
                  setBillDueISO(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="bill-scope"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Scope
            </label>
            <Select
              id="bill-scope"
              value={billScope}
              onChange={(e) => setBillScope(e.target.value as WorkspaceScope)}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            >
              <option value="personal">Personal</option>
              <option value="work">Work</option>
            </Select>
          </div>

          <label
            htmlFor="bill-recurring"
            className="flex items-center justify-between py-1 cursor-pointer"
          >
            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Recurring monthly
            </span>
            <input
              id="bill-recurring"
              type="checkbox"
              checked={billRecurring}
              onChange={(e) => setBillRecurring(e.target.checked)}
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
              Save bill
            </button>
          </footer>
        </form>
      </Modal>
    </AppShell>
  );
}
