"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import { ANCHOR_TODAY_ISO, cn, formatFullDisplayDate } from "@/lib/utils";

const TREND_DAYS = [
  { day: "Mon", pct: "72%" },
  { day: "Tue", pct: "80%" },
  { day: "Wed", pct: "68%" },
  { day: "Thu", pct: "85%" },
  { day: "Fri", pct: "78%" },
  { day: "Sat", pct: "90%" },
  { day: "Sun", pct: "76%", highlight: true },
];

const MOOD_OPTIONS = ["Calm", "Energized", "Focused", "Grateful", "Tired", "Stressed"];

function formatSleepDuration(hours: number): string {
  const safe = Math.max(0, hours);
  const wholeHours = Math.floor(safe);
  const mins = Math.round((safe - wholeHours) * 60);
  if (mins === 60) return `${wholeHours + 1}h 00m`;
  return `${wholeHours}h ${String(mins).padStart(2, "0")}m`;
}

export default function HealthPage() {
  const { state, incrementWater, logHealthEntry, toggleMedication } = useGabay();
  const { health } = state;

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [dateISO, setDateISO] = useState(ANCHOR_TODAY_ISO);
  const [sleepHours, setSleepHours] = useState(String(health.sleepHours));
  const [waterGlasses, setWaterGlasses] = useState(String(health.waterGlasses));
  const [exerciseMinutes, setExerciseMinutes] = useState(String(health.exerciseMinutes));
  const [exerciseNote, setExerciseNote] = useState(health.exerciseSummary);
  const [weightKg, setWeightKg] = useState(String(health.weightKg));
  const [mood, setMood] = useState(health.mood);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const openCheckInModal = () => {
    setDateISO(ANCHOR_TODAY_ISO);
    setSleepHours(String(health.sleepHours));
    setWaterGlasses(String(health.waterGlasses));
    setExerciseMinutes(String(health.exerciseMinutes));
    setExerciseNote(health.exerciseSummary);
    setWeightKg(String(health.weightKg));
    setMood(health.mood);
    setNotes("");
    setFormError(null);
    setCheckInOpen(true);
  };

  const handleSubmitEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSleep = Number(sleepHours);
    const parsedWater = Number(waterGlasses);
    const parsedExercise = Number(exerciseMinutes);
    const parsedWeight = Number(weightKg);

    if (!dateISO) {
      setFormError("Please select a check-in date.");
      return;
    }
    if (!Number.isFinite(parsedSleep) || parsedSleep < 0 || parsedSleep > 24) {
      setFormError("Sleep hours must be between 0 and 24.");
      return;
    }
    if (!Number.isFinite(parsedWater) || parsedWater < 0 || parsedWater > 24) {
      setFormError("Water glasses must be between 0 and 24.");
      return;
    }
    if (!Number.isFinite(parsedExercise) || parsedExercise < 0 || parsedExercise > 600) {
      setFormError("Exercise minutes must be between 0 and 600.");
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 500) {
      setFormError("Please enter a valid weight in kg (1–500).");
      return;
    }
    if (!mood.trim()) {
      setFormError("Please select your mood.");
      return;
    }

    logHealthEntry({
      dateISO,
      sleepHours: Math.round(parsedSleep * 10) / 10,
      waterGlasses: Math.round(parsedWater),
      exerciseMinutes: Math.round(parsedExercise),
      exerciseNote: exerciseNote.trim() || "Daily movement",
      weightKg: Math.round(parsedWeight * 10) / 10,
      mood: mood.trim(),
      notes: notes.trim(),
    });
    setFormError(null);
    setCheckInOpen(false);
  };

  const takenCount = health.medications.filter((m) => m.taken).length;
  const nextPendingMed = health.medications.find((m) => !m.taken);
  const waterPct = Math.min(100, Math.round((health.waterGlasses / Math.max(1, health.waterGoal)) * 100));

  return (
    <AppShell>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-health-soft text-on-module-health-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                favorite
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Health tracker
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Daily vitals, hydration, sleep, medications, and weekly wellbeing trends.
          </p>
        </div>

        <button
          type="button"
          onClick={openCheckInModal}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary self-start hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Log health entry</span>
        </button>
      </section>

      {/* Balanced 6-Card Daily Metric Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sleep
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              bedtime
            </span>
          </div>
          <p className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatSleepDuration(health.sleepHours)}
          </p>
          <span className="font-body text-body-sm text-module-finance dark:text-on-module-finance-soft">
            Goal: {formatSleepDuration(health.sleepGoalHours)}
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Water
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              water_drop
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {health.waterGlasses} / {health.waterGoal}
            </p>
            <div className="w-full h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
              <div
                className="h-full rounded-full bg-module-health transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={incrementWater}
            className="self-start px-gutter-sm py-0.5 rounded-full bg-module-health-soft text-on-module-health-soft font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
          >
            +1 glass
          </button>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Exercise
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              directions_run
            </span>
          </div>
          <p className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {health.exerciseMinutes} min
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {health.exerciseSummary}
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Weight
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              monitor_weight
            </span>
          </div>
          <p className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {health.weightKg.toFixed(1)} kg
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {health.weightDeltaLabel}
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Mood
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              sentiment_satisfied
            </span>
          </div>
          <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {health.mood}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {health.moodLoggedAt}
          </span>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-sm h-full">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Medications
            </span>
            <span className="material-symbols-outlined text-module-health dark:text-on-module-health-soft" aria-hidden="true">
              medication
            </span>
          </div>
          <p className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {takenCount} / {health.medications.length}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {nextPendingMed ? `Next: ${nextPendingMed.name} (${nextPendingMed.time})` : "All doses taken today"}
          </span>
        </article>
      </section>

      {/* Weekly Trend Chart + Medications Checklist */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Weekly sleep &amp; hydration trend
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Average {formatSleepDuration(health.sleepHours)} sleep · {health.waterGlasses} glasses today
              </p>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-full bg-module-health-soft text-on-module-health-soft font-label text-label-sm">
              Weekly
            </span>
          </header>

          <div className="grid grid-cols-7 gap-gutter-sm items-end h-36">
            {TREND_DAYS.map((d) => (
              <div key={d.day} className="flex flex-col items-center gap-1 h-full justify-end">
                <div
                  className={cn(
                    "w-4 rounded-sm transition-[height,background-color] duration-300 ease-out motion-reduce:transition-none",
                    d.highlight ? "bg-light-primary dark:bg-dark-primary" : "bg-module-health"
                  )}
                  style={{ height: d.pct }}
                />
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {d.day}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col justify-between gap-gutter-base h-full">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Medications &amp; supplements
          </h2>
          <ul className="flex flex-col gap-gutter-sm">
            {health.medications.map((med) => {
              const inputId = `med-checkbox-${med.id}`;
              return (
                <li
                  key={med.id}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container transition-colors duration-150 ease-out"
                >
                  <label htmlFor={inputId} className="flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={med.taken}
                      onChange={() => toggleMedication(med.id)}
                      className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                    />
                    <span
                      className={cn(
                        "font-body text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out",
                        med.taken && "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      )}
                    >
                      {med.name}
                    </span>
                  </label>
                  <span
                    className={cn(
                      "font-mono text-label-sm shrink-0",
                      med.taken
                        ? "text-module-finance dark:text-on-module-finance-soft"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    )}
                  >
                    {med.taken ? "Taken" : med.time}
                  </span>
                </li>
              );
            })}
          </ul>
        </article>
      </section>

      {/* Recent Health Check-In Log */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-base">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Recent health check-ins
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Saved locally across sessions and synced to Dashboard wellbeing summary.
            </p>
          </div>
          <span className="px-gutter-sm py-0.5 rounded-full bg-module-health-soft text-on-module-health-soft font-mono text-label-sm tabular-nums">
            {health.entries.length} {health.entries.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {health.entries.map((entry) => (
            <article
              key={entry.id}
              className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-gutter-xs transition-colors duration-150 ease-out"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {formatFullDisplayDate(entry.dateISO)}
                </span>
                <span className="px-gutter-sm py-0.5 rounded-full bg-module-health-soft text-on-module-health-soft font-label text-label-sm">
                  {entry.mood}
                </span>
              </div>
              <p className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Sleep {entry.sleepHours}h · Water {entry.waterGlasses} glasses · Exercise {entry.exerciseMinutes}m · {entry.weightKg.toFixed(1)} kg
              </p>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                {entry.exerciseNote}
                {entry.notes ? ` — ${entry.notes}` : ""}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Full Health Check-In Modal */}
      <Modal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        title="Log health entry"
        description="Record today's vitals, movement, hydration, and mood."
        maxWidthClass="max-w-lg"
      >
        <form noValidate onSubmit={handleSubmitEntry} className="flex flex-col gap-gutter-md">
          {formError && (
            <div
              role="alert"
              className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label
                htmlFor="health-date"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Date
              </label>
              <input
                id="health-date"
                type="date"
                data-autofocus="true"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>

            <div>
              <label
                htmlFor="health-mood"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Mood
              </label>
              <select
                id="health-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                {MOOD_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="health-sleep"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Sleep (hours)
              </label>
              <input
                id="health-sleep"
                type="number"
                step="0.1"
                min="0"
                max="24"
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>

            <div>
              <label
                htmlFor="health-water"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Water (glasses)
              </label>
              <input
                id="health-water"
                type="number"
                min="0"
                max="24"
                value={waterGlasses}
                onChange={(e) => setWaterGlasses(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>

            <div>
              <label
                htmlFor="health-exercise-min"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Exercise (minutes)
              </label>
              <input
                id="health-exercise-min"
                type="number"
                min="0"
                max="600"
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>

            <div>
              <label
                htmlFor="health-weight"
                className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
              >
                Weight (kg)
              </label>
              <input
                id="health-weight"
                type="number"
                step="0.1"
                min="1"
                max="500"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm font-mono text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="health-exercise-note"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
            >
              Activity summary
            </label>
            <input
              id="health-exercise-note"
              type="text"
              value={exerciseNote}
              onChange={(e) => setExerciseNote(e.target.value)}
              placeholder="e.g. Brisk walk & stretch"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div>
            <label
              htmlFor="health-notes"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1"
            >
              Notes (optional)
            </label>
            <textarea
              id="health-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Energy level, recovery, or reminders..."
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            />
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setCheckInOpen(false)}
              className="px-gutter-base py-gutter-sm rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98]"
            >
              Save check-in
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
