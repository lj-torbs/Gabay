"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHero } from "@/components/PageHero";
import { InlineHelp } from "@/components/InlineHelp";
import { useGabay } from "@/lib/store";
import {
  addDaysISO,
  ANCHOR_MONTH_INDEX,
  ANCHOR_TODAY_ISO,
  ANCHOR_YEAR,
  cn,
  diffDaysISO,
  formatDisplayDate,
  getMonthCalendarGrid,
} from "@/lib/utils";

const QUICK_TAGS = ["Light flow", "Cramps", "Calm mood", "Fatigue", "Bloating"];
const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type DayPhase = "period" | "postPeriod" | "fertile" | "predicted" | "none";

export default function CyclePage() {
  const { state, toggleCycleTag, saveCycleTodayLog, setCycleHidden } = useGabay();
  const { cycle } = state;

  const [viewedYear, setViewedYear] = useState(ANCHOR_YEAR);
  const [viewedMonthIndex, setViewedMonthIndex] = useState(ANCHOR_MONTH_INDEX);

  const grid = useMemo(
    () => getMonthCalendarGrid(viewedYear, viewedMonthIndex),
    [viewedYear, viewedMonthIndex]
  );

  const avgLen = Math.max(20, cycle.averageLengthDays);
  const periodLen = Math.max(1, cycle.periodLengthDays);

  const nextPeriodISO = useMemo(() => {
    const diff = diffDaysISO(cycle.lastPeriodStartISO, ANCHOR_TODAY_ISO);
    const k = diff < 0 ? 0 : Math.floor(diff / avgLen) + 1;
    return addDaysISO(cycle.lastPeriodStartISO, Math.max(1, k) * avgLen);
  }, [cycle.lastPeriodStartISO, avgLen]);

  const daysToNext = Math.max(0, diffDaysISO(ANCHOR_TODAY_ISO, nextPeriodISO));
  const sinceLast = diffDaysISO(cycle.lastPeriodStartISO, ANCHOR_TODAY_ISO);
  const cycleDay = sinceLast >= 0 ? (sinceLast % avgLen) + 1 : 1;

  const goPrevMonth = () => {
    if (viewedMonthIndex === 0) {
      setViewedYear((y) => y - 1);
      setViewedMonthIndex(11);
    } else {
      setViewedMonthIndex((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewedMonthIndex === 11) {
      setViewedYear((y) => y + 1);
      setViewedMonthIndex(0);
    } else {
      setViewedMonthIndex((m) => m + 1);
    }
  };

  const getDayInfo = (dateISO: string) => {
    const isLoggedHistoryPeriod = cycle.history.some(
      (h) => dateISO >= h.startISO && dateISO <= h.endISO
    );

    const daysSinceLast = diffDaysISO(cycle.lastPeriodStartISO, dateISO);
    let phase: DayPhase = "none";

    if (isLoggedHistoryPeriod) {
      phase = "period";
    } else if (daysSinceLast >= 0) {
      const cycleIndex = Math.floor(daysSinceLast / avgLen);
      const dayInCycle = daysSinceLast - cycleIndex * avgLen;
      const fertileStart = Math.max(periodLen + 1, avgLen - 18);
      const fertileEnd = Math.max(fertileStart, avgLen - 13);

      if (dayInCycle >= 0 && dayInCycle < periodLen) {
        phase = cycleIndex === 0 ? "period" : "predicted";
      } else if (dayInCycle === periodLen) {
        phase = "postPeriod";
      } else if (dayInCycle >= fertileStart && dayInCycle <= fertileEnd) {
        phase = "fertile";
      }
    }

    const loggedTags = cycle.loggedDates[dateISO] ?? [];
    const hasLog = loggedTags.length > 0;
    const isToday = dateISO === ANCHOR_TODAY_ISO;

    let marker = "";
    if (phase === "period") marker = "P";
    else if (phase === "fertile") marker = "F";
    else if (phase === "predicted") marker = "*";
    else if (phase === "postPeriod") marker = "·";

    return { phase, hasLog, loggedTags, isToday, marker };
  };

  const isViewingAnchorMonth =
    viewedYear === ANCHOR_YEAR && viewedMonthIndex === ANCHOR_MONTH_INDEX;

  return (
    <AppShell>
      {/* Header with Prominent Private Badge + Hide Module Toggle */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-health-soft text-on-module-health-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                water_drop
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Cycle tracker
            </h1>
            <span className="inline-flex items-center gap-1 px-gutter-md py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-md">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                lock
              </span>
              Private
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Encrypted cycle predictions, fertile window, and symptom log.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCycleHidden(true)}
          className="inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md self-start hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            visibility_off
          </span>
          Hide this module
        </button>
      </section>

      <PageHero
        ariaLabel="Cycle overview"
        label="Estimated days to next period"
        value={
          <>
            {daysToNext}
            <span className="text-white/60 text-3xl"> {daysToNext === 1 ? "day" : "days"}</span>
          </>
        }
        pills={[
          { text: `Day ${cycleDay} of ~${avgLen}`, tone: "neutral" },
          { text: `Around ${formatDisplayDate(nextPeriodISO)}`, tone: "neutral" },
        ]}
        note="Estimates from your logged history, not medical advice."
        ring={{ pct: (cycleDay / avgLen) * 100, caption: "of cycle", ariaLabel: "Position in the current cycle" }}
      />

      {/* Stats + Calendar + Quick Log */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-8 rounded-xl bg-module-health-soft/50 dark:bg-module-health-soft/30 p-gutter-lg flex flex-col gap-gutter-base h-full">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="w-8 h-8 rounded-full border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_left
                </span>
              </button>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface min-w-[140px] text-center">
                {grid.monthLabel}
              </h2>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="w-8 h-8 rounded-full border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_right
                </span>
              </button>
              {!isViewingAnchorMonth && (
                <button
                  type="button"
                  onClick={() => {
                    setViewedYear(ANCHOR_YEAR);
                    setViewedMonthIndex(ANCHOR_MONTH_INDEX);
                  }}
                  className="px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-primary dark:text-dark-primary hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  Today
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-sm bg-module-health text-on-danger inline-flex items-center justify-center text-[10px] font-mono">
                  P
                </span>
                Period
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-sm bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container inline-flex items-center justify-center text-[10px] font-mono">
                  F
                </span>
                Fertile window
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-sm bg-module-health-soft text-on-module-health-soft border border-module-health/50 inline-flex items-center justify-center text-[10px] font-mono">
                  *
                </span>
                Predicted
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center text-[10px] font-mono">
                  ✓
                </span>
                Logged
              </span>
            </div>
          </header>

          <div
            role="grid"
            aria-label={`${grid.monthLabel} cycle calendar`}
            className="grid grid-cols-7 gap-2 text-center font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {WEEKDAY_HEADERS.map((d) => (
              <span key={d} className="py-1 font-label text-label-sm">
                {d}
              </span>
            ))}

            {grid.cells.map((cell, idx) => {
              if (!cell.day || !cell.dateISO) {
                return (
                  <span
                    key={`empty-${idx}`}
                    aria-hidden="true"
                    className="py-2 rounded-md bg-transparent"
                  />
                );
              }

              const info = getDayInfo(cell.dateISO);
              const phaseLabel =
                info.phase === "period"
                  ? "Period"
                  : info.phase === "fertile"
                  ? "Fertile window"
                  : info.phase === "predicted"
                  ? "Predicted period"
                  : info.phase === "postPeriod"
                  ? "Post-period"
                  : "Regular day";

              return (
                <div
                  key={cell.dateISO}
                  aria-label={`${cell.dateISO}: ${phaseLabel}${info.hasLog ? `, logged: ${info.loggedTags.join(", ")}` : ""}`}
                  title={
                    info.hasLog
                      ? `${phaseLabel} · Logged: ${info.loggedTags.join(", ")}`
                      : phaseLabel
                  }
                  className={cn(
                    "py-1.5 px-1 rounded-md flex flex-col items-center justify-center gap-0.5 min-h-[46px] transition-colors duration-150 ease-out",
                    info.phase === "period" && "bg-module-health text-on-danger",
                    info.phase === "postPeriod" && "bg-module-health-soft text-on-module-health-soft",
                    info.phase === "fertile" &&
                      "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container",
                    info.phase === "predicted" &&
                      "bg-module-health-soft text-on-module-health-soft border border-dashed border-module-health/60",
                    info.phase === "none" &&
                      "bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 text-light-on-surface dark:text-dark-on-surface",
                    info.isToday &&
                      "ring-2 ring-light-primary dark:ring-dark-primary font-bold"
                  )}
                >
                  <span className="font-mono text-body-sm tabular-nums leading-none">
                    {cell.day}
                  </span>
                  <span className="font-mono text-[10px] leading-none min-h-[10px] opacity-90">
                    {info.marker}
                    {info.hasLog ? "✓" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cycle predictions
              </span>
              <InlineHelp
                label="How cycle predictions work"
                text={`Predictions use your ${avgLen}-day average cycle length and last period start (${formatDisplayDate(cycle.lastPeriodStartISO)}), estimating your fertile window 18 to 13 days before the next predicted cycle. All entries stay private in your local workspace.`}
              />
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Average cycle length
                </span>
                <p className="font-title text-headline-md text-module-health dark:text-on-module-health-soft tabular-nums">
                  {avgLen} days
                </p>
              </div>
              <div className="text-right">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Next period
                </span>
                <p className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatDisplayDate(nextPeriodISO)}
                </p>
              </div>
            </div>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Quick log for today
              </h2>
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {formatDisplayDate(ANCHOR_TODAY_ISO)}
              </span>
            </div>

            <div className="flex flex-wrap gap-gutter-xs">
              {QUICK_TAGS.map((tag) => {
                const active = cycle.selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCycleTag(tag)}
                    className={cn(
                      "px-gutter-md py-1 rounded-full font-label text-label-sm transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none",
                      active
                        ? "bg-module-health-soft text-on-module-health-soft ring-1 ring-module-health/40"
                        : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={saveCycleTodayLog}
              className="mt-2 w-full py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-all duration-150 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none"
            >
              {cycle.savedToday ? "Logged for today ✓" : "Save today's log"}
            </button>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm hover:shadow-md transition-[box-shadow,border-color,background-color] duration-200 ease-out flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Cycle history
            </h2>
            <ul className="flex flex-col gap-gutter-xs">
              {cycle.history.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {item.lengthDays}d
                  </span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>
    </AppShell>
  );
}
