"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Segmented } from "@/components/Segmented";
import { DateField, TimeField } from "@/components/DateTimeFields";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { PageHero } from "@/components/PageHero";
import { useGabay } from "@/lib/store";
import type { CalendarEventCategory, WorkspaceScope } from "@/lib/types";
import {
  ANCHOR_MONTH_INDEX,
  ANCHOR_TODAY_ISO,
  ANCHOR_YEAR,
  addDaysISO,
  cn,
  formatDisplayDate,
  formatFullDisplayDate,
  getMonthCalendarGrid,
  parseISODateUTC,
} from "@/lib/utils";

type CalView = "Month" | "Week" | "Day";

interface UnifiedCalendarItem {
  id: string;
  sourceId: string;
  source: "event" | "bill" | "task" | "reminder";
  title: string;
  dateISO: string;
  time: string;
  category: CalendarEventCategory;
  scope: WorkspaceScope;
}

const EVENT_COLORS: Record<CalendarEventCategory, string> = {
  Work: "bg-module-tasks-soft text-on-module-tasks-soft",
  Finance: "bg-module-finance-soft text-on-module-finance-soft",
  Health: "bg-module-health-soft text-on-module-health-soft",
  Spiritual: "bg-module-spiritual-soft text-on-module-spiritual-soft",
  Personal: "bg-module-planner-soft text-on-module-planner-soft",
};

const SOURCE_LABELS: Record<UnifiedCalendarItem["source"], string> = {
  event: "Event",
  bill: "Bill",
  task: "Task",
  reminder: "Reminder",
};

function formatTime24To12(time24: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${m} ${suffix}`;
}

export default function CalendarPage() {
  const { state, addCalendarEvent, deleteCalendarEvent } = useGabay();

  const [viewedYear, setViewedYear] = useState(ANCHOR_YEAR);
  const [viewedMonthIndex, setViewedMonthIndex] = useState(ANCHOR_MONTH_INDEX);
  const [selectedDateISO, setSelectedDateISO] = useState(ANCHOR_TODAY_ISO);
  const [view, setView] = useState<CalView>("Month");

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [dateISO, setDateISO] = useState(ANCHOR_TODAY_ISO);
  const [time24, setTime24] = useState("10:00");
  const [category, setCategory] = useState<CalendarEventCategory>("Personal");
  const [repeat, setRepeat] = useState<"None" | "Daily" | "Weekly" | "Monthly" | "Yearly">("None");
  const [scope, setScope] = useState<WorkspaceScope>("personal");
  const [formError, setFormError] = useState("");

  const grid = useMemo(
    () => getMonthCalendarGrid(viewedYear, viewedMonthIndex),
    [viewedYear, viewedMonthIndex]
  );

  // Merge state.calendarEvents + enabled derived bills, tasks, reminders
  const unifiedItems = useMemo<UnifiedCalendarItem[]>(() => {
    const enabled = state.settings.enabledModules;
    const list: UnifiedCalendarItem[] = [];

    for (const ev of state.calendarEvents) {
      list.push({
        id: `ev-${ev.id}`,
        sourceId: ev.id,
        source: "event",
        title: ev.title,
        dateISO: ev.dateISO,
        time: ev.time,
        category: ev.category,
        scope: ev.scope,
      });
    }

    if (enabled.finance) {
      for (const bill of state.bills) {
        list.push({
          id: `bill-${bill.id}`,
          sourceId: bill.id,
          source: "bill",
          title: `${bill.name} (${bill.status})`,
          dateISO: bill.dueDateISO,
          time: "Due",
          category: "Finance",
          scope: bill.scope,
        });
      }
    }

    if (enabled.tasks) {
      for (const task of state.tasks) {
        if (!task.dueDateISO) continue;
        const cat: CalendarEventCategory =
          task.category === "Finance"
            ? "Finance"
            : task.category === "Health"
            ? "Health"
            : task.category === "Spiritual"
            ? "Spiritual"
            : task.scope === "work" || task.category === "Work"
            ? "Work"
            : "Personal";
        list.push({
          id: `task-${task.id}`,
          sourceId: task.id,
          source: "task",
          title: task.title,
          dateISO: task.dueDateISO,
          time: task.status,
          category: cat,
          scope: task.scope,
        });
      }

      for (const rem of state.reminders) {
        if (!rem.dateISO) continue;
        const cat: CalendarEventCategory =
          rem.linkedTo === "Bills"
            ? "Finance"
            : rem.linkedTo === "Health"
            ? "Health"
            : "Personal";
        list.push({
          id: `rem-${rem.id}`,
          sourceId: rem.id,
          source: "reminder",
          title: rem.title,
          dateISO: rem.dateISO,
          time: formatTime24To12(rem.time),
          category: cat,
          scope: "personal",
        });
      }
    }

    return list.sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }, [
    state.calendarEvents,
    state.bills,
    state.tasks,
    state.reminders,
    state.settings.enabledModules,
  ]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const item of unifiedItems) {
      const existing = map.get(item.dateISO) ?? [];
      existing.push(item);
      map.set(item.dateISO, existing);
    }
    return map;
  }, [unifiedItems]);

  const todayItems = itemsByDate.get(ANCHOR_TODAY_ISO) ?? [];
  const upcoming = [...unifiedItems]
    .filter((i) => i.dateISO > ANCHOR_TODAY_ISO)
    .sort((a, b) => (a.dateISO + a.time).localeCompare(b.dateISO + b.time))
    .slice(0, 3);
  const monthCount = unifiedItems.filter((i) =>
    i.dateISO.startsWith(`${viewedYear}-${String(viewedMonthIndex + 1).padStart(2, "0")}`)
  ).length;

  const weekDates = useMemo(() => {
    const parsed = parseISODateUTC(selectedDateISO) ?? parseISODateUTC(ANCHOR_TODAY_ISO)!;
    const weekday = parsed.getUTCDay();
    const startISO = addDaysISO(selectedDateISO, -weekday);
    return Array.from({ length: 7 }, (_, i) => addDaysISO(startISO, i));
  }, [selectedDateISO]);

  const selectedDayItems = itemsByDate.get(selectedDateISO) ?? [];

  const monthPrefix = `${grid.year}-${String(grid.monthIndex + 1).padStart(2, "0")}`;
  const viewedMonthItems = unifiedItems.filter((item) =>
    item.dateISO.startsWith(monthPrefix)
  );

  const goToPrevMonth = () => {
    const d = new Date(Date.UTC(viewedYear, viewedMonthIndex - 1, 1));
    setViewedYear(d.getUTCFullYear());
    setViewedMonthIndex(d.getUTCMonth());
  };

  const goToNextMonth = () => {
    const d = new Date(Date.UTC(viewedYear, viewedMonthIndex + 1, 1));
    setViewedYear(d.getUTCFullYear());
    setViewedMonthIndex(d.getUTCMonth());
  };

  const goToToday = () => {
    setViewedYear(ANCHOR_YEAR);
    setViewedMonthIndex(ANCHOR_MONTH_INDEX);
    setSelectedDateISO(ANCHOR_TODAY_ISO);
  };

  const openModal = () => {
    setDateISO(selectedDateISO);
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setFormError("");
    setModalOpen(false);
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("Please enter an event title.");
      return;
    }
    if (!dateISO) {
      setFormError("Please choose an event date.");
      return;
    }
    if (!time24) {
      setFormError("Please choose an event time.");
      return;
    }

    addCalendarEvent({
      title: cleanTitle,
      dateISO,
      time: formatTime24To12(time24),
      category,
      repeat,
      scope,
    });

    const parsed = parseISODateUTC(dateISO);
    if (parsed) {
      setViewedYear(parsed.getUTCFullYear());
      setViewedMonthIndex(parsed.getUTCMonth());
      setSelectedDateISO(dateISO);
    }

    setTitle("");
    setTime24("10:00");
    setCategory("Personal");
    setRepeat("None");
    setScope("personal");
    setFormError("");
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-planner-soft text-on-module-planner-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                calendar_month
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Calendar
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {grid.monthLabel} — Unified schedule across events, bills, tasks, and reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <Segmented kind="tabs" label="Calendar view" value={view} onChange={setView} options={["Month", "Week", "Day"] as CalView[]} />

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            Add event
          </button>
        </div>
      </section>

      <PageHero
        ariaLabel="Calendar overview"
        label={`Today · ${formatFullDisplayDate(ANCHOR_TODAY_ISO)}`}
        value={
          <>
            {todayItems.length}
            <span className="text-white/60 text-3xl"> {todayItems.length === 1 ? "item" : "items"}</span>
          </>
        }
        pills={[{ text: `${monthCount} this month`, tone: "neutral" }]}
      >
        {upcoming.length > 0 && (
          <>
            <span className="font-label text-label-md uppercase tracking-wider text-white/70">Coming up</span>
            <ul className="grid grid-cols-1 sm:grid-cols-3 sm:divide-x divide-white/15 rounded-xl bg-white/5">
              {upcoming.map((i) => (
                <li key={i.id} className="px-gutter-base py-gutter-sm min-w-0">
                  <p className="font-body text-body-md truncate">{i.title}</p>
                  <p className="font-mono text-label-sm text-white/65">
                    {formatFullDisplayDate(i.dateISO)}
                    {i.time ? ` · ${i.time}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </PageHero>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Main Calendar Grid (8 cols) */}
        <article className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md transition-[box-shadow,border-color] duration-200 ease-out">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {view === "Day"
                ? formatFullDisplayDate(selectedDateISO)
                : `${grid.monthLabel} (${view} view)`}
            </h2>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={goToPrevMonth}
                aria-label="Previous month"
                className="p-1.5 rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_left
                </span>
              </button>
              <button
                type="button"
                onClick={goToToday}
                className="px-gutter-md py-1.5 rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goToNextMonth}
                aria-label="Next month"
                className="p-1.5 rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </header>

          {view === "Month" && (
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center font-label text-label-sm">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <span
                  key={d}
                  className="py-1 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="sm:hidden">{d.slice(0, 1)}</span>
                  <span className="hidden sm:inline">{d}</span>
                </span>
              ))}
              {grid.cells.map((cell, idx) => {
                if (cell.day === null || cell.dateISO === null) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      aria-hidden="true"
                      className="min-h-14 sm:min-h-20 p-1 sm:p-1.5 rounded-md bg-transparent"
                    />
                  );
                }

                const dayISO = cell.dateISO;
                const dayItems = itemsByDate.get(dayISO) ?? [];
                const isToday = dayISO === ANCHOR_TODAY_ISO;
                const isSelected = dayISO === selectedDateISO;

                return (
                  <button
                    key={dayISO}
                    type="button"
                    onClick={() => setSelectedDateISO(dayISO)}
                    aria-label={`${formatFullDisplayDate(dayISO)}, ${dayItems.length} items`}
                    aria-pressed={isSelected}
                    className={cn(
                      "min-h-14 sm:min-h-20 p-1 sm:p-1.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-left flex flex-col items-center sm:items-stretch gap-1 transition-all duration-150 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high active:scale-[0.99]",
                      isToday && "ring-2 ring-light-primary dark:ring-dark-primary",
                      isSelected &&
                        !isToday &&
                        "ring-2 ring-light-secondary dark:ring-dark-secondary"
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-label-sm tabular-nums",
                        isToday
                          ? "font-bold text-light-primary dark:text-dark-primary"
                          : "text-light-on-surface dark:text-dark-on-surface"
                      )}
                    >
                      {cell.day}
                    </span>

                    {/* Mobile compact dot indicators (<640px) */}
                    {dayItems.length > 0 && (
                      <div className="flex sm:hidden flex-wrap items-center justify-center gap-0.5 mt-0.5">
                        {dayItems.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className={cn("w-1.5 h-1.5 rounded-full", EVENT_COLORS[ev.category].split(" ")[0])}
                          />
                        ))}
                        {dayItems.length > 3 && (
                          <span className="font-mono text-[9px] leading-none text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            +{dayItems.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Tablet/Desktop event pills (>=640px) */}
                    <div className="hidden sm:flex flex-col gap-1 w-full">
                      {dayItems.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[10px] truncate w-full",
                            EVENT_COLORS[ev.category]
                          )}
                        >
                          {ev.title}
                        </span>
                      ))}
                      {dayItems.length > 3 && (
                        <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          +{dayItems.length - 3} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {view === "Week" && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDates.map((dayISO) => {
                const dayItems = itemsByDate.get(dayISO) ?? [];
                const isToday = dayISO === ANCHOR_TODAY_ISO;
                const isSelected = dayISO === selectedDateISO;
                return (
                  <button
                    key={dayISO}
                    type="button"
                    onClick={() => setSelectedDateISO(dayISO)}
                    aria-pressed={isSelected}
                    className={cn(
                      "min-h-36 p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-left flex flex-col gap-1.5 transition-all duration-150 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high",
                      isToday && "ring-2 ring-light-primary dark:ring-dark-primary",
                      isSelected &&
                        !isToday &&
                        "ring-2 ring-light-secondary dark:ring-dark-secondary"
                    )}
                  >
                    <span className="font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {formatDisplayDate(dayISO)}
                    </span>
                    {dayItems.length === 0 ? (
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-70">
                        Open
                      </span>
                    ) : (
                      dayItems.map((ev) => (
                        <span
                          key={ev.id}
                          className={cn(
                            "px-1.5 py-0.5 rounded text-[11px] truncate w-full",
                            EVENT_COLORS[ev.category]
                          )}
                        >
                          {ev.title}
                        </span>
                      ))
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {view === "Day" && (
            <div className="flex flex-col gap-gutter-sm">
              {selectedDayItems.length === 0 ? (
                <p className="py-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Nothing scheduled for {formatFullDisplayDate(selectedDateISO)}.
                </p>
              ) : (
                selectedDayItems.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {ev.title}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {ev.time} · {SOURCE_LABELS[ev.source]}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full font-label text-label-sm shrink-0",
                        EVENT_COLORS[ev.category]
                      )}
                    >
                      {ev.category}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </article>

        {/* Side List: Selected Day & Month Items (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md transition-[box-shadow,border-color] duration-200 ease-out">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {formatFullDisplayDate(selectedDateISO)}
              </h2>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {selectedDayItems.length}
              </span>
            </div>
            {selectedDayItems.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No items on this day.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {selectedDayItems.map((ev) => (
                  <li
                    key={ev.id}
                    className="p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {ev.title}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {ev.time} · {SOURCE_LABELS[ev.source]}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full font-label text-label-sm",
                          EVENT_COLORS[ev.category]
                        )}
                      >
                        {ev.category}
                      </span>
                      {ev.source === "event" && (
                        <button
                          type="button"
                          onClick={() => deleteCalendarEvent(ev.sourceId)}
                          aria-label={`Remove ${ev.title}`}
                          className="p-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-danger-soft hover:text-on-danger-soft transition-colors duration-150 ease-out"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md transition-[box-shadow,border-color] duration-200 ease-out">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {grid.monthLabel} agenda
            </h2>
            {viewedMonthItems.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No items scheduled in {grid.monthLabel}.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-sm max-h-80 overflow-y-auto">
                {viewedMonthItems.map((ev) => (
                  <li
                    key={ev.id}
                    className="p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {ev.title}
                      </p>
                      <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {formatDisplayDate(ev.dateISO)} · {ev.time} · {SOURCE_LABELS[ev.source]}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full font-label text-label-sm shrink-0",
                        EVENT_COLORS[ev.category]
                      )}
                    >
                      {ev.category}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </section>

      {/* Add Event Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Add calendar event"
        description="Schedule a personal or work event on your unified calendar."
      >
        <form onSubmit={handleAddEvent} noValidate className="flex flex-col gap-gutter-base">
          {formError && (
            <div
              role="alert"
              className="px-gutter-md py-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="cal-event-title"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Event title
            </label>
            <input
              id="cal-event-title"
              type="text"
              data-autofocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="e.g., Team retrospective"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="cal-event-date"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Date
              </label>
              <DateField
                id="cal-event-date"
                
                value={dateISO}
                onChange={(e) => {
                  setDateISO(e.target.value);
                  if (formError) setFormError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="cal-event-time"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Time
              </label>
              <TimeField
                id="cal-event-time"
                
                value={time24}
                onChange={(e) => {
                  setTime24(e.target.value);
                  if (formError) setFormError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="cal-event-category"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Category
              </label>
              <Select
                id="cal-event-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Finance">Finance</option>
                <option value="Health">Health</option>
                <option value="Spiritual">Spiritual</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="cal-event-repeat"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Repeat
              </label>
              <Select
                id="cal-event-repeat"
                value={repeat}
                onChange={(e) =>
                  setRepeat(
                    e.target.value as "None" | "Daily" | "Weekly" | "Monthly" | "Yearly"
                  )
                }
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="None">None</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="cal-event-scope"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Scope
              </label>
              <Select
                id="cal-event-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as WorkspaceScope)}
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="personal">Personal</option>
                <option value="work">Work</option>
              </Select>
            </div>
          </div>

          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={closeModal}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save event
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
