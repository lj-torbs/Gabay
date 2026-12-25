"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Segmented } from "@/components/Segmented";
import { useGabay } from "@/lib/store";
import { cn, formatCurrency, recentMonths } from "@/lib/utils";

export default function SpiritualPage() {
  const {
    state,
    toggleSpiritualRead,
    addPrayer,
    togglePrayerAnswered,
  } = useGabay();
  const { spiritual, spiritualConfig } = state;

  const [journalTab, setJournalTab] = useState<"active" | "answered">("active");
  const [newEntry, setNewEntry] = useState("");
  const [addingEntry, setAddingEntry] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(600);
  const [timerRunning, setTimerRunning] = useState(false);
  const isRunning = timerRunning && secondsLeft > 0;

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const visibleEntries = spiritual.prayers.filter((p) =>
    journalTab === "active" ? !p.answered : p.answered
  );

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.trim()) {
      setEntryError("Please write a reflection or intention before adding.");
      return;
    }
    addPrayer(newEntry.trim());
    setNewEntry("");
    setEntryError(null);
    setAddingEntry(false);
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-spiritual-soft text-on-module-spiritual-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {spiritualConfig.traditionLabel}
            </h1>
            <span className="px-gutter-sm py-0.5 rounded-full bg-module-spiritual-soft text-on-module-spiritual-soft font-label text-label-sm">
              {spiritualConfig.reflectionBadge}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Daily reading, reflection, gratitude, and quiet consistency.
          </p>
        </div>

        <Link
          href="/settings#spiritual-customization"
          className="inline-flex items-center gap-gutter-xs px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md self-start hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            tune
          </span>
          Customize labels
        </Link>
      </section>

      {/* Hero: today's reflection and the reading plan */}
      <section
        aria-label="Daily reflection"
        className="relative overflow-hidden rounded-2xl bg-[color-mix(in_srgb,var(--color-module-spiritual)_30%,black)] text-white p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 w-96 h-96 rounded-full bg-module-spiritual/25" />
        <span aria-hidden="true" className="pointer-events-none absolute left-1/3 -bottom-40 w-96 h-96 rounded-full bg-white/5" />
        <span aria-hidden="true" className="pointer-events-none absolute left-gutter-lg top-0 font-display text-[10rem] leading-none text-white/[0.07] select-none">
          &ldquo;
        </span>

        <div className="relative flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="px-gutter-md py-0.5 rounded-full bg-white/15 text-white font-label text-label-sm">
            {spiritualConfig.reflectionBadge}
          </span>
          <span className="font-label text-label-md text-white/75">{spiritualConfig.reflectionSource}</span>
        </div>

        <blockquote className="relative font-headline text-headline-lg md:text-4xl leading-snug text-pretty max-w-3xl">
          &ldquo;{spiritualConfig.reflectionQuote}&rdquo;
        </blockquote>

        <div className="relative flex flex-wrap items-end justify-between gap-gutter-base">
          <div className="flex flex-col gap-gutter-xs flex-1 min-w-[16rem]">
            <span className="font-label text-label-md text-white/75">
              Daily reading plan · Day {spiritual.readingDay} of {spiritual.readingTotalDays}
            </span>
            <div
              className="flex gap-0.5"
              role="img"
              aria-label={`Day ${spiritual.readingDay} of ${spiritual.readingTotalDays} in the reading plan`}
            >
              {Array.from({ length: spiritual.readingTotalDays }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2.5 flex-1 rounded-full",
                    i + 1 < spiritual.readingDay
                      ? "bg-white/90"
                      : i + 1 === spiritual.readingDay
                      ? spiritual.markedReadToday
                        ? "bg-white/90"
                        : "bg-white ring-2 ring-white/40"
                      : "bg-white/15"
                  )}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={toggleSpiritualRead}
            className={cn(
              "px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none",
              spiritual.markedReadToday
                ? "bg-emerald-300/25 text-emerald-100"
                : "bg-white text-slate-900 hover:bg-white/85"
            )}
          >
            {spiritual.markedReadToday ? "Read today ✓" : "Mark read"}
          </button>
        </div>
      </section>

      {/* Habit streaks */}
      <section aria-label="Habit streaks" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {[
          { id: "practice", label: spiritualConfig.practiceLabel, value: spiritual.streaks.practice, unit: "days", icon: "local_fire_department", color: "var(--color-module-spiritual)" },
          { id: "reading", label: "Reading", value: spiritual.markedReadToday ? spiritual.streaks.reading + 1 : spiritual.streaks.reading, unit: "days", icon: "menu_book", color: "var(--color-module-tasks)" },
          { id: "meditation", label: "Meditation", value: spiritual.streaks.meditation, unit: "days", icon: "self_improvement", color: "var(--color-module-planner)" },
          { id: "gathering", label: spiritualConfig.gatheringLabel, value: spiritual.streaks.gatheringWeeks, unit: "wks", icon: "groups", color: "var(--color-module-health)" },
        ].map((st) => (
          <div
            key={st.id}
            className="rounded-2xl p-gutter-lg flex flex-col gap-gutter-sm"
            style={{ backgroundColor: `color-mix(in srgb, ${st.color} 10%, transparent)` }}
          >
            <span
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-white shadow-sm"
              style={{ background: st.color }}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {st.icon}
              </span>
            </span>
            <div className="flex items-baseline gap-gutter-xs">
              <span className="font-display text-headline-lg leading-none tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {st.value}
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {st.unit}
              </span>
            </div>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {st.label}
            </span>
          </div>
        ))}
      </section>

      {/* Journal, timer, giving & schedule */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Journal */}
        <section className="lg:col-span-4 rounded-2xl bg-module-spiritual-soft/50 dark:bg-module-spiritual-soft/30 p-gutter-lg flex flex-col gap-gutter-base">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {spiritualConfig.journalTitle}
            </h2>
            <Segmented
              kind="tabs"
              label="Journal status"
              value={journalTab}
              onChange={setJournalTab}
              options={[
                { value: "active", label: "Active" },
                { value: "answered", label: "Answered" },
              ] as const}
            />
          </header>

          {visibleEntries.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
              No {journalTab} entries yet.
            </p>
          ) : (
            <ul className="flex flex-col">
              {visibleEntries.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-gutter-sm py-gutter-sm border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <button
                    type="button"
                    onClick={() => togglePrayerAnswered(p.id)}
                    aria-label={p.answered ? "Reopen entry" : "Mark entry answered"}
                    className="shrink-0 text-module-spiritual dark:text-on-module-spiritual-soft transition-transform duration-150 ease-out active:scale-90"
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {p.answered ? "check_circle" : "radio_button_unchecked"}
                    </span>
                  </button>
                  <span
                    className={cn(
                      "flex-1 font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
                      p.answered && "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    )}
                  >
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {addingEntry ? (
            <form noValidate onSubmit={handleAddEntry} className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="spiritual-new-entry"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                New entry
              </label>
              <div className="flex gap-2">
                <input
                  id="spiritual-new-entry"
                  type="text"
                  value={newEntry}
                  onChange={(e) => {
                    setNewEntry(e.target.value);
                    if (entryError) setEntryError(null);
                  }}
                  placeholder="Write an intention or gratitude..."
                  className="flex-1 px-2.5 py-1.5 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingEntry(false);
                    setEntryError(null);
                  }}
                  className="px-2.5 py-1.5 rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-150 ease-out"
                >
                  Cancel
                </button>
              </div>
              {entryError && (
                <p
                  role="alert"
                  className="font-body text-body-sm text-danger dark:text-dark-error"
                >
                  {entryError}
                </p>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAddingEntry(true);
                setEntryError(null);
              }}
              className="self-start font-label text-label-md text-light-primary dark:text-dark-primary hover:underline transition-colors duration-150 ease-out"
            >
              + Add reflection entry
            </button>
          )}
        </section>

        {/* Timer */}
        <section className="lg:col-span-4 relative overflow-hidden rounded-2xl bg-[color-mix(in_srgb,var(--color-module-planner)_30%,black)] text-white p-gutter-lg flex flex-col items-center justify-between gap-gutter-base">
          <span aria-hidden="true" className="pointer-events-none absolute -left-16 -bottom-20 w-56 h-56 rounded-full bg-module-planner/25" />
          <header className="relative w-full flex items-center justify-between">
            <h2 className="font-title text-title-md">{spiritualConfig.practiceLabel} timer</h2>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(600);
              }}
              className="font-label text-label-md text-white/75 hover:text-white hover:underline transition-colors duration-150 ease-out"
            >
              Reset
            </button>
          </header>

          <div
            className="relative w-44 h-44 rounded-full grid place-items-center"
            style={{
              background: `conic-gradient(color-mix(in srgb, var(--color-module-planner) 45%, white) ${((600 - secondsLeft) / 600) * 100}%, rgba(255,255,255,0.14) 0)`,
            }}
            role="timer"
            aria-label={`${mins} minutes ${secs} seconds left`}
          >
            <span className="absolute inset-[10px] rounded-full bg-[color-mix(in_srgb,var(--color-module-planner)_30%,black)]" />
            <span className="relative font-display text-5xl tabular-nums">
              {mins}:{secs}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (secondsLeft === 0) {
                setSecondsLeft(600);
                setTimerRunning(true);
              } else {
                setTimerRunning((r) => !r);
              }
            }}
            className="relative px-gutter-xl py-gutter-sm rounded-full bg-white text-slate-900 font-label text-label-lg hover:bg-white/85 transition-all duration-150 ease-out active:scale-[0.98]"
          >
            {isRunning ? "Pause" : "Start timer"}
          </button>
          <p className="relative font-body text-body-sm text-white/75 text-center">
            Gratitude today: {spiritual.gratitudeNote}
          </p>
        </section>

        {/* Giving, fasting & gathering */}
        <section className="lg:col-span-4 rounded-2xl bg-module-spiritual-soft/50 dark:bg-module-spiritual-soft/30 p-gutter-lg flex flex-col gap-gutter-base">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            {spiritualConfig.givingLabel}, fasting &amp; schedule
          </h2>
          <dl className="flex flex-col gap-gutter-base">
            {[
              {
                icon: "volunteer_activism",
                label: `${spiritualConfig.givingLabel} (${recentMonths(1)[0].label})`,
                value: formatCurrency(spiritual.givingMonthTotal, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              },
              { icon: "schedule", label: "Fasting window", value: spiritual.fastingWindow },
              { icon: "groups", label: spiritualConfig.gatheringLabel, value: spiritual.gatheringSchedule },
            ].map((row) => (
              <div key={row.label} className="flex items-start gap-gutter-sm">
                <span className="w-9 h-9 shrink-0 rounded-lg bg-module-spiritual text-white inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {row.icon}
                  </span>
                </span>
                <div className="min-w-0">
                  <dt className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {row.label}
                  </dt>
                  <dd className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums break-words">
                    {row.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
          <Link
            href="/notes"
            className="mt-auto font-label text-label-md text-light-primary dark:text-dark-primary hover:underline transition-colors duration-150 ease-out"
          >
            Open reflection notes
          </Link>
        </section>
      </section>
    </AppShell>
  );
}
