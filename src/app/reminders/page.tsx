"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHero } from "@/components/PageHero";
import { DateField, TimeField } from "@/components/DateTimeFields";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { useGabay } from "@/lib/store";
import type { ReminderGroup, ReminderItem } from "@/lib/types";
import { ANCHOR_TODAY_ISO, cn, formatDisplayDate } from "@/lib/utils";

function formatTime24To12(time24: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export default function RemindersPage() {
  const { state, addReminder, toggleReminderComplete } = useGabay();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [dateISO, setDateISO] = useState(ANCHOR_TODAY_ISO);
  const [time, setTime] = useState("09:00");
  const [linkedTo, setLinkedTo] = useState<ReminderItem["linkedTo"]>("Tasks");
  const [repeat, setRepeat] = useState("None");
  const [notifyBy, setNotifyBy] = useState<ReminderItem["notifyBy"]>("Push");
  const [formError, setFormError] = useState("");

  const todayCount = state.reminders.filter((r) => r.group === "Today").length;
  const upcomingCount = state.reminders.filter((r) => r.group === "Upcoming").length;
  const completedCount = state.reminders.filter((r) => r.group === "Completed").length;
  const remindersTotal = state.reminders.length;

  const openModal = () => {
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setFormError("");
    setModalOpen(false);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("Please enter a reminder title.");
      return;
    }
    if (!dateISO) {
      setFormError("Please choose a reminder date.");
      return;
    }
    if (!time) {
      setFormError("Please choose a reminder time.");
      return;
    }

    const dayLabel =
      dateISO === ANCHOR_TODAY_ISO ? "Today" : formatDisplayDate(dateISO);
    const displayTime = `${dayLabel} · ${formatTime24To12(time)}`;
    const group: ReminderGroup =
      dateISO > ANCHOR_TODAY_ISO ? "Upcoming" : "Today";

    addReminder({
      title: cleanTitle,
      dateISO,
      time,
      displayTime,
      linkedTo,
      repeat,
      notifyBy,
      group,
    });

    setTitle("");
    setDateISO(ANCHOR_TODAY_ISO);
    setTime("09:00");
    setLinkedTo("Tasks");
    setRepeat("None");
    setNotifyBy("Push");
    setFormError("");
    setModalOpen(false);
  };

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-base">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-md bg-module-planner-soft text-on-module-planner-soft inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                alarm
              </span>
            </span>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Reminders &amp; notifications
            </h1>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Alerts linked to your tasks, bills, goals, and appointments.
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-gutter-sm px-gutter-base py-gutter-sm rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg self-start hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          Create reminder
        </button>
      </section>

      <PageHero
        ariaLabel="Reminders overview"
        label="Due today"
        value={todayCount}
        pills={[
          { text: `${upcomingCount} upcoming`, tone: "neutral" },
          { text: `${completedCount} completed`, tone: completedCount > 0 ? "good" : "neutral" },
        ]}
        ring={{
          pct: remindersTotal ? (completedCount / remindersTotal) * 100 : 0,
          caption: "done",
          ariaLabel: "Share of reminders completed",
        }}
      />

      {/* Reminder Groups */}
      <section className="flex flex-col gap-gutter-lg">
        {(["Today", "Upcoming", "Completed"] as ReminderGroup[]).map((group) => {
          const items = state.reminders.filter((r) => r.group === group);
          return (
            <article
              key={group}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm transition-[box-shadow,border-color] duration-200 ease-out"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {group}
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No {group.toLowerCase()} reminders.
                </p>
              ) : (
                <ul className="flex flex-col gap-gutter-sm">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container transition-colors duration-150 ease-out hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    >
                      <label className="flex items-center gap-gutter-md cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.group === "Completed"}
                          onChange={() => toggleReminderComplete(item.id)}
                          className="rounded border-light-outline dark:border-dark-outline text-light-primary dark:text-dark-primary transition-colors duration-150 ease-out"
                        />
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "font-body text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out",
                              item.group === "Completed" &&
                                "line-through text-light-on-surface-variant dark:text-dark-on-surface-variant"
                            )}
                          >
                            {item.title}
                          </p>
                          <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.displayTime} · {item.notifyBy}
                            {item.repeat !== "None" ? ` · ${item.repeat}` : ""}
                          </p>
                        </div>
                      </label>
                      <span className="px-gutter-sm py-0.5 rounded-full bg-module-planner-soft text-on-module-planner-soft font-label text-label-sm shrink-0">
                        {item.linkedTo}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </section>

      {/* Create Reminder Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Create reminder"
        description="Set a dated alert linked to any Gabay module."
      >
        <form onSubmit={handleCreate} noValidate className="flex flex-col gap-gutter-base">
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
              htmlFor="rem-title"
              className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
            >
              Reminder title
            </label>
            <input
              id="rem-title"
              type="text"
              data-autofocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="e.g., Pay electric utility bill"
              className="w-full px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rem-date"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Date
              </label>
              <DateField
                id="rem-date"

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
                htmlFor="rem-time"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Time
              </label>
              <TimeField
                id="rem-time"

                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (formError) setFormError("");
                }}
                className="px-3 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
/>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rem-linked"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Linked to
              </label>
              <Select
                id="rem-linked"
                value={linkedTo}
                onChange={(e) =>
                  setLinkedTo(e.target.value as ReminderItem["linkedTo"])
                }
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Tasks">Tasks</option>
                <option value="Bills">Bills</option>
                <option value="Goals">Goals</option>
                <option value="Calendar">Calendar</option>
                <option value="Health">Health</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="rem-repeat"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Repeat
              </label>
              <Select
                id="rem-repeat"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="None">None</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="rem-notify"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Notify by
              </label>
              <Select
                id="rem-notify"
                value={notifyBy}
                onChange={(e) =>
                  setNotifyBy(e.target.value as ReminderItem["notifyBy"])
                }
                className="px-2 py-2 rounded-DEFAULT bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm text-light-on-surface dark:text-dark-on-surface transition-colors duration-150 ease-out"
              >
                <option value="Push">Push</option>
                <option value="Email">Email</option>
                <option value="Email + Push">Email + Push</option>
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
              Save reminder
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
