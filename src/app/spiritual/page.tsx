"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useGabay } from "@/lib/store";
import { cn, formatCurrency } from "@/lib/utils";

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

      {/* Daily Reflection + Habit Streaks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-7 bg-module-spiritual-soft/60 dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="px-gutter-md py-0.5 rounded-full bg-accent-soft text-on-accent-soft font-label text-label-sm">
              {spiritualConfig.reflectionBadge}
            </span>
            <span className="font-mono text-label-sm text-module-spiritual dark:text-on-module-spiritual-soft">
              {spiritualConfig.reflectionSource}
            </span>
          </div>

          <blockquote className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-pretty">
            &ldquo;{spiritualConfig.reflectionQuote}&rdquo;
          </blockquote>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Daily reading plan · Day {spiritual.readingDay} of {spiritual.readingTotalDays}
            </span>
            <button
              type="button"
              onClick={toggleSpiritualRead}
              className={cn(
                "px-gutter-md py-gutter-xs rounded-DEFAULT font-label text-label-md transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none",
                spiritual.markedReadToday
                  ? "bg-success-soft text-on-success-soft"
                  : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95"
              )}
            >
              {spiritual.markedReadToday ? "Read today ✓" : "Mark read"}
            </button>
          </div>
        </article>

        <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Habit streaks
          </h2>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {[
              { id: "practice", label: spiritualConfig.practiceLabel, value: `${spiritual.streaks.practice} days` },
              {
                id: "reading",
                label: "Reading",
                value: `${spiritual.markedReadToday ? spiritual.streaks.reading + 1 : spiritual.streaks.reading} days`,
              },
              { id: "meditation", label: "Meditation", value: `${spiritual.streaks.meditation} days` },
              { id: "gathering", label: spiritualConfig.gatheringLabel, value: `${spiritual.streaks.gatheringWeeks} wks` },
            ].map((s) => (
              <div
                key={s.id}
                className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container transition-colors duration-150 ease-out"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
                  {s.label}
                </span>
                <p className="font-mono text-title-lg text-module-spiritual dark:text-on-module-spiritual-soft tabular-nums">
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Journal, Meditation Timer, Giving & Schedule */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Reflection / Prayer Journal */}
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {spiritualConfig.journalTitle}
            </h2>
            <div className="inline-flex gap-1 shrink-0" role="tablist" aria-label="Journal status">
              <button
                type="button"
                role="tab"
                aria-selected={journalTab === "active"}
                onClick={() => setJournalTab("active")}
                className={cn(
                  "px-2.5 py-0.5 rounded-full font-label text-label-sm transition-all duration-150 ease-out active:scale-[0.98]",
                  journalTab === "active"
                    ? "bg-accent-soft text-on-accent-soft"
                    : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                )}
              >
                Active
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={journalTab === "answered"}
                onClick={() => setJournalTab("answered")}
                className={cn(
                  "px-2.5 py-0.5 rounded-full font-label text-label-sm transition-all duration-150 ease-out active:scale-[0.98]",
                  journalTab === "answered"
                    ? "bg-success-soft text-on-success-soft"
                    : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                )}
              >
                Answered
              </button>
            </div>
          </header>

          {visibleEntries.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
              No {journalTab} entries yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-sm">
              {visibleEntries.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
                >
                  <span>{p.text}</span>
                  <button
                    type="button"
                    onClick={() => togglePrayerAnswered(p.id)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary shrink-0 hover:underline transition-colors duration-150 ease-out"
                  >
                    {p.answered ? "Reopen" : "Answered"}
                  </button>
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
        </article>

        {/* Gratitude + Meditation Timer */}
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {spiritualConfig.practiceLabel} timer
            </h2>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(600);
              }}
              className="font-mono text-label-sm text-module-spiritual dark:text-on-module-spiritual-soft hover:underline transition-colors duration-150 ease-out"
            >
              Reset 10:00
            </button>
          </header>
          <div className="flex items-center justify-between p-gutter-md rounded-md bg-module-spiritual-soft/50 dark:bg-dark-surface-container">
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {mins}:{secs}
            </span>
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
              className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              {isRunning ? "Pause" : "Start timer"}
            </button>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Gratitude today: {spiritual.gratitudeNote}
          </p>
        </article>

        {/* Giving, Fasting & Gathering Schedule */}
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            {spiritualConfig.givingLabel}, fasting &amp; schedule
          </h2>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              <span>{spiritualConfig.givingLabel} (Dec)</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(spiritual.givingMonthTotal, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              <span>Fasting window</span>
              <span className="font-mono text-module-spiritual dark:text-on-module-spiritual-soft">
                {spiritual.fastingWindow}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              <span>{spiritualConfig.gatheringLabel}</span>
              <span className="font-mono">{spiritual.gatheringSchedule}</span>
            </div>
          </div>
          <Link
            href="/notes"
            className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline transition-colors duration-150 ease-out"
          >
            Open reflection notes
          </Link>
        </article>
      </section>
    </AppShell>
  );
}
