"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { NAV_GROUPS } from "@/lib/navigation";
import { useGabay } from "@/lib/store";
import { cn, formatCurrency } from "@/lib/utils";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PaletteEntry {
  id: string;
  group: "Routes" | "Entities" | "Quick actions";
  title: string;
  subtitle: string;
  icon: string;
  keywords: string;
  href?: string;
  onSelect?: () => void;
}

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const {
    state,
    toggleDarkMode,
    incrementWater,
    exportJson,
    exportCsv,
  } = useGabay();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const titleId = useId();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (
        previouslyFocused &&
        typeof previouslyFocused.focus === "function" &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const allEntries = useMemo<PaletteEntry[]>(() => {
    const enabled = state.settings.enabledModules;
    const entries: PaletteEntry[] = [];

    // 1. Routes
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.moduleKey && !enabled[item.moduleKey]) continue;
        entries.push({
          id: `route_${item.href}`,
          group: "Routes",
          title: item.label,
          subtitle: group.title ? `${group.title} · ${item.href}` : item.href,
          icon: item.icon,
          keywords: `${item.label} ${group.title ?? ""} ${item.href}`,
          href: item.href,
        });
      }
    }
    entries.push(
      {
        id: "route_settings",
        group: "Routes",
        title: "Settings",
        subtitle: "Preferences, modules, exports · /settings",
        icon: "settings",
        keywords: "settings profile theme font density modules export backup",
        href: "/settings",
      },
      {
        id: "route_auth",
        group: "Routes",
        title: "Account & Auth",
        subtitle: "Sign in, sign up, verification · /auth",
        icon: "person",
        keywords: "auth login signup account profile",
        href: "/auth",
      }
    );

    // 2. Live Entities (filtered by enabledModules)
    if (enabled.tasks) {
      for (const t of state.tasks) {
        entries.push({
          id: `task_${t.id}`,
          group: "Entities",
          title: t.title,
          subtitle: `Task · ${t.status} · ${t.priority} · ${t.dueDate}`,
          icon: "check_circle",
          keywords: `task ${t.title} ${t.category} ${t.status} ${t.scope} ${t.notes}`,
          href: "/tasks",
        });
      }
      for (const g of state.goals) {
        entries.push({
          id: `goal_${g.id}`,
          group: "Entities",
          title: g.title,
          subtitle: `Goal · ${g.category} · ${g.timeframe}`,
          icon: "flag",
          keywords: `goal ${g.title} ${g.category} ${g.timeframe} ${g.scope}`,
          href: "/goals",
        });
      }
      for (const r of state.reminders) {
        entries.push({
          id: `rem_${r.id}`,
          group: "Entities",
          title: r.title,
          subtitle: `Reminder · ${r.displayTime} · ${r.linkedTo}`,
          icon: "alarm",
          keywords: `reminder ${r.title} ${r.linkedTo} ${r.group}`,
          href: "/reminders",
        });
      }
      for (const n of state.notes) {
        if (n.archived) continue;
        entries.push({
          id: `note_${n.id}`,
          group: "Entities",
          title: n.title,
          subtitle: `Note · ${n.folder} · ${n.date}`,
          icon: "description",
          keywords: `note ${n.title} ${n.folder} ${n.body}`,
          href: "/notes",
        });
      }
      for (const ev of state.calendarEvents) {
        entries.push({
          id: `cal_${ev.id}`,
          group: "Entities",
          title: ev.title,
          subtitle: `Event · ${ev.dateISO} ${ev.time} · ${ev.category}`,
          icon: "calendar_month",
          keywords: `calendar event ${ev.title} ${ev.category} ${ev.dateISO}`,
          href: "/calendar",
        });
      }
    }

    if (enabled.finance) {
      for (const tx of state.transactions) {
        if (tx.archived) continue;
        entries.push({
          id: `tx_${tx.id}`,
          group: "Entities",
          title: tx.description,
          subtitle: `Transaction · ${tx.type} ${formatCurrency(tx.amount)} · ${tx.category}`,
          icon: "account_balance_wallet",
          keywords: `transaction ${tx.description} ${tx.category} ${tx.account} ${tx.type}`,
          href: "/finances",
        });
      }
      for (const b of state.budgets) {
        entries.push({
          id: `budget_${b.id}`,
          group: "Entities",
          title: b.name,
          subtitle: `Budget · ${formatCurrency(b.spent)} / ${formatCurrency(b.limit)}`,
          icon: "pie_chart",
          keywords: `budget ${b.name} ${b.group} ${b.scope}`,
          href: "/budget",
        });
      }
      for (const bill of state.bills) {
        entries.push({
          id: `bill_${bill.id}`,
          group: "Entities",
          title: bill.name,
          subtitle: `Bill · ${formatCurrency(bill.amount)} · ${bill.status} (${bill.dueDate})`,
          icon: "receipt_long",
          keywords: `bill ${bill.name} ${bill.status} ${bill.dueDate}`,
          href: "/bills",
        });
      }
      for (const sg of state.savingsGoals) {
        entries.push({
          id: `sg_${sg.id}`,
          group: "Entities",
          title: sg.name,
          subtitle: `Savings · ${formatCurrency(sg.saved)} / ${formatCurrency(sg.target)}`,
          icon: "savings",
          keywords: `savings ${sg.name} ${sg.deadline}`,
          href: "/savings",
        });
      }
      for (const loan of state.loans) {
        entries.push({
          id: `loan_${loan.id}`,
          group: "Entities",
          title: `${loan.lender} (${loan.purpose})`,
          subtitle: `Loan · ${formatCurrency(loan.remaining)} remaining · Next ${loan.nextDue}`,
          icon: "credit_score",
          keywords: `loan ${loan.lender} ${loan.purpose} ${loan.status}`,
          href: "/loans",
        });
      }
    }

    if (enabled.health) {
      for (const med of state.health.medications) {
        entries.push({
          id: `med_${med.id}`,
          group: "Entities",
          title: med.name,
          subtitle: `Medication · ${med.taken ? "Taken" : `Due ${med.time}`}`,
          icon: "medication",
          keywords: `health medication ${med.name} ${med.time}`,
          href: "/health",
        });
      }
    }

    if (enabled.spiritual) {
      for (const pr of state.spiritual.prayers) {
        entries.push({
          id: `prayer_${pr.id}`,
          group: "Entities",
          title: pr.text,
          subtitle: `${state.spiritualConfig.traditionLabel} · ${pr.answered ? "Answered" : "Active"}`,
          icon: "auto_awesome",
          keywords: `spiritual reflection prayer ${pr.text}`,
          href: "/spiritual",
        });
      }
    }

    // 3. Quick Actions
    entries.push({
      id: "action_theme",
      group: "Quick actions",
      title: state.darkMode ? "Switch to light mode" : "Switch to dark mode",
      subtitle: "Toggle global appearance theme",
      icon: state.darkMode ? "light_mode" : "dark_mode",
      keywords: "theme dark light mode toggle appearance",
      onSelect: () => toggleDarkMode(),
    });

    if (enabled.health) {
      entries.push({
        id: "action_water",
        group: "Quick actions",
        title: "Log +1 glass of water",
        subtitle: `Current: ${state.health.waterGlasses} / ${state.health.waterGoal} glasses`,
        icon: "water_drop",
        keywords: "water hydration health quick log",
        onSelect: () => incrementWater(),
      });
    }

    entries.push(
      {
        id: "action_export_csv",
        group: "Quick actions",
        title: "Export workspace to CSV",
        subtitle: "Download gabay-export.csv",
        icon: "download",
        keywords: "export csv download spreadsheet backup",
        onSelect: () => exportCsv(),
      },
      {
        id: "action_export_json",
        group: "Quick actions",
        title: "Export JSON backup",
        subtitle: "Download gabay-backup.json",
        icon: "data_object",
        keywords: "export json backup download",
        onSelect: () => exportJson(),
      }
    );

    return entries;
  }, [
    state,
    toggleDarkMode,
    incrementWater,
    exportCsv,
    exportJson,
  ]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show Routes + Quick actions + top 6 entities when query is empty
      const routes = allEntries.filter((e) => e.group === "Routes");
      const actions = allEntries.filter((e) => e.group === "Quick actions");
      const entities = allEntries.filter((e) => e.group === "Entities").slice(0, 6);
      return [...routes, ...actions, ...entities];
    }
    return allEntries
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q) ||
          e.keywords.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [allEntries, query]);

  const safeActiveIndex =
    results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1);

  const executeEntry = (entry: PaletteEntry) => {
    if (entry.onSelect) {
      entry.onSelect();
      onClose();
      return;
    }
    if (entry.href) {
      onClose();
      router.push(entry.href);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = results[safeActiveIndex];
      if (chosen) {
        executeEntry(chosen);
      }
    }
  };

  return (
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className={cn(
        "fixed inset-0 z-50 bg-dark-background/55 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-gutter-base pb-gutter-base",
        "transition-opacity duration-200 ease-out opacity-100 starting:opacity-0 motion-reduce:transition-none"
      )}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "w-full max-w-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]",
          "transition-all duration-200 ease-out opacity-100 scale-100 translate-y-0 starting:opacity-0 starting:scale-95 starting:translate-y-2 motion-reduce:transition-none motion-reduce:transform-none"
        )}
      >
        <h2 id={titleId} className="sr-only">
          Command Palette
        </h2>

        <div className="flex items-center gap-gutter-sm px-gutter-base py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <span
            className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
            aria-hidden="true"
          >
            search
          </span>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={true}
            aria-controls={listboxId}
            aria-activedescendant={
              results[safeActiveIndex] ? `cmd-opt-${results[safeActiveIndex].id}` : undefined
            }
            aria-label="Search routes, tasks, transactions, notes, or actions"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to a module, search tasks, bills, notes, or run an action..."
            className="flex-1 bg-transparent text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="px-gutter-sm py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-150 ease-out"
          >
            Esc
          </button>
        </div>

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          className="flex-1 overflow-y-auto p-gutter-sm flex flex-col gap-1"
        >
          {results.length === 0 ? (
            <li className="py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No matching routes, records, or actions found for &ldquo;{query}&rdquo;.
            </li>
          ) : (
            results.map((entry, idx) => {
              const selected = idx === safeActiveIndex;
              return (
                <li
                  key={entry.id}
                  id={`cmd-opt-${entry.id}`}
                  role="option"
                  aria-selected={selected}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeEntry(entry)}
                    className={cn(
                      "w-full text-left flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm rounded-md transition-colors duration-150 ease-out",
                      selected
                        ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                        : "text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                    )}
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span
                        className="material-symbols-outlined text-title-md shrink-0"
                        aria-hidden="true"
                      >
                        {entry.icon}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label text-label-lg truncate">
                          {entry.title}
                        </span>
                        <span
                          className={cn(
                            "font-body text-body-sm truncate",
                            selected
                              ? "text-light-on-primary-container/80 dark:text-dark-on-primary-container/80"
                              : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          )}
                        >
                          {entry.subtitle}
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "px-gutter-sm py-0.5 rounded-full font-label text-label-sm shrink-0",
                        selected
                          ? "bg-light-surface-container-lowest/70 dark:bg-dark-surface-container-low/70"
                          : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      )}
                    >
                      {entry.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <footer className="px-gutter-base py-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between text-label-sm font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>Use ↑↓ arrows to navigate · Enter to open</span>
          <span className="font-mono">⌘K / Ctrl+K</span>
        </footer>
      </div>
    </div>
  );
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;
  return <CommandPaletteDialog onClose={() => onOpenChange(false)} />;
}
