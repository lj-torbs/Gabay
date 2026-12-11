"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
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
  const { state, addBill, markBillPaid, toggleBillPaid } = useGabay();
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
          <div
            role="tablist"
            aria-label="Bills view"
            className="inline-flex p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(["list", "calendar"] as const).map((mode) => (
              <button
                key={mode}
                role="tab"
                aria-selected={view === mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  "px-gutter-md py-gutter-xs rounded-full font-label text-label-md capitalize transition-all duration-150 ease-out active:scale-[0.98]",
                  view === mode
                    ? "bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shadow-sm"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                )}
              >
                {mode}
              </button>
            ))}
          </div>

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

      {/* Upcoming This Week / Overdue */}
      {upcomingThisWeek.length > 0 && (
        <section className="bg-warning-soft/50 dark:bg-dark-surface-container-low border border-warning/30 rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Needs attention this week
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {upcomingThisWeek.map((bill) => (
              <div
                key={bill.id}
                className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-150 ease-out"
              >
                <div className="min-w-0">
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {bill.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Due {bill.dueDate} ·{" "}
                    <span
                      className={
                        bill.status === "Overdue"
                          ? "text-danger dark:text-dark-error font-medium"
                          : "text-on-warning-soft"
                      }
                    >
                      {bill.status}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span className="font-mono text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCurrency(bill.amount, { minimumFractionDigits: 2 })}
                  </span>
                  <button
                    type="button"
                    onClick={() => markBillPaid(bill.id)}
                    className="px-gutter-md py-1 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                  >
                    Mark paid
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* List or Calendar View */}
      {view === "list" ? (
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {bills.map((bill) => (
              <div
                key={bill.id}
                className="p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50 transition-colors duration-150 ease-out"
              >
                <div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {bill.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant capitalize">
                    Due {bill.dueDate} · {bill.recurring ? "Recurring monthly" : "One-time"} · {bill.scope}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-md">
                  <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCurrency(bill.amount, { minimumFractionDigits: 2 })}
                  </span>
                  <span
                    className={cn(
                      "px-gutter-sm py-0.5 rounded-full font-label text-label-sm",
                      bill.status === "Paid"
                        ? "bg-success-soft text-on-success-soft"
                        : bill.status === "Overdue"
                        ? "bg-danger-soft text-on-danger-soft"
                        : "bg-warning-soft text-on-warning-soft"
                    )}
                  >
                    {bill.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBillPaid(bill.id)}
                    className="px-gutter-md py-1 rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
                  >
                    {bill.status === "Paid" ? "Mark unpaid" : "Mark as paid"}
                  </button>
                </div>
              </div>
            ))}
          </div>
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
              <input
                id="bill-due-date"
                type="date"
                value={billDueISO}
                onChange={(e) => {
                  setBillDueISO(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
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
            <select
              id="bill-scope"
              value={billScope}
              onChange={(e) => setBillScope(e.target.value as WorkspaceScope)}
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            >
              <option value="personal">Personal</option>
              <option value="work">Work</option>
            </select>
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
