"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ANCHOR_TODAY_ISO, cn, getMonthCalendarGrid, parseISODateUTC } from "@/lib/utils";

export interface FieldChangeEvent {
  target: { value: string };
  currentTarget: { value: string };
}

interface BaseFieldProps {
  id?: string;
  value: string;
  onChange?: (e: FieldChangeEvent) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  "aria-label"?: string;
  "data-autofocus"?: string;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const pad = (n: number) => String(n).padStart(2, "0");
const emit = (onChange: BaseFieldProps["onChange"], value: string) =>
  onChange?.({ target: { value }, currentTarget: { value } });

/* ------------------------------------------------------------------ */
/* Floating panel: anchored to a trigger, flips up when space is short */
/* ------------------------------------------------------------------ */

function FloatingPanel({
  anchorRef,
  onClose,
  width,
  children,
  label,
}: {
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  width: number;
  children: React.ReactNode;
  label: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 4;
    const margin = 8;
    const below = window.innerHeight - r.bottom - margin;
    const above = r.top - margin;
    const flip = below < 340 && above > below;
    const left = Math.max(margin, Math.min(r.left, window.innerWidth - width - margin));
    setPos({
      left,
      maxHeight: Math.max(200, flip ? above - gap : below - gap),
      ...(flip ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }),
    });
  }, [anchorRef, width]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      onClose();
    };
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onClose);
    };
  }, [anchorRef, onClose]);

  if (!pos) return null;
  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
          anchorRef.current?.focus();
        } else if (e.key === "Tab") {
          // The surrounding modal traps Tab; hand focus back to the field instead.
          e.stopPropagation();
          e.preventDefault();
          onClose();
          anchorRef.current?.focus();
        }
      }}
      style={{
        position: "fixed",
        left: pos.left,
        top: pos.top,
        bottom: pos.bottom,
        width,
        maxHeight: pos.maxHeight,
      }}
      className="z-[70] overflow-y-auto rounded-lg p-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-xl animate-gabay-popover"
    >
      {children}
    </div>,
    document.body
  );
}

function FieldTrigger({
  triggerRef,
  id,
  className,
  disabled,
  open,
  icon,
  text,
  placeholder,
  onToggle,
  onKeyDown,
  rest,
}: {
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  id?: string;
  className?: string;
  disabled?: boolean;
  open: boolean;
  icon: string;
  text: string;
  placeholder: string;
  onToggle: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
  rest: Record<string, string | undefined>;
}) {
  return (
    <button
      ref={triggerRef}
      id={id}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      disabled={disabled}
      onClick={onToggle}
      onKeyDown={onKeyDown}
      className={cn(
        className,
        "relative flex items-center justify-between gap-2 text-left pr-9 cursor-pointer font-body tabular-nums",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        open && "border-light-primary dark:border-dark-primary"
      )}
      {...rest}
    >
      <span className={cn("truncate", !text && "text-light-on-surface-variant dark:text-dark-on-surface-variant")}>
        {text || placeholder}
      </span>
      <span
        className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
        aria-hidden="true"
      >
        {icon}
      </span>
    </button>
  );
}

const navButton =
  "inline-flex items-center justify-center w-8 h-8 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary";
const textButton =
  "px-gutter-sm py-1 rounded-md font-label text-label-md text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary";

/* ------------------------------------------------------------------ */
/* DateField                                                           */
/* ------------------------------------------------------------------ */

export interface DateFieldProps extends BaseFieldProps {
  min?: string;
  max?: string;
  /** Hide the Clear action when a value is mandatory. */
  required?: boolean;
}

function formatDateLabel(iso: string): string {
  const d = parseISODateUTC(iso);
  if (!d) return "";
  return `${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function DateField({
  id,
  value,
  onChange,
  className,
  disabled,
  placeholder = "Select date",
  min,
  max,
  required,
  ...rest
}: DateFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const parsed = parseISODateUTC(value);
  const startISO = parsed ? value : ANCHOR_TODAY_ISO;
  const [view, setView] = useState(() => {
    const d = parseISODateUTC(startISO)!;
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  });
  const [focusISO, setFocusISO] = useState(startISO);
  const [mode, setMode] = useState<"days" | "months">("days");
  const gridRef = useRef<HTMLDivElement>(null);
  const shouldFocusDay = useRef(false);

  const isDisabledDay = useCallback(
    (iso: string) => Boolean((min && iso < min) || (max && iso > max)),
    [min, max]
  );

  const openPanel = () => {
    if (disabled) return;
    const d = parseISODateUTC(parsed ? value : ANCHOR_TODAY_ISO)!;
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    setFocusISO(parsed ? value : ANCHOR_TODAY_ISO);
    setMode("days");
    shouldFocusDay.current = true;
    setOpen(true);
  };

  const grid = useMemo(() => getMonthCalendarGrid(view.year, view.month), [view]);

  // Move keyboard focus to the highlighted day after render.
  useEffect(() => {
    if (!open || mode !== "days" || !shouldFocusDay.current) return;
    gridRef.current?.querySelector<HTMLElement>(`[data-iso="${focusISO}"]`)?.focus();
  });

  const shiftMonth = (delta: number) => {
    setView((v) => {
      const d = new Date(Date.UTC(v.year, v.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const moveFocus = (days: number) => {
    const d = parseISODateUTC(focusISO)!;
    d.setUTCDate(d.getUTCDate() + days);
    const iso = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    shouldFocusDay.current = true;
    setFocusISO(iso);
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  const pick = (iso: string) => {
    if (isDisabledDay(iso)) return;
    emit(onChange, iso);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) {
      e.preventDefault();
      moveFocus(map[e.key]);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const d = parseISODateUTC(focusISO)!;
      d.setUTCMonth(d.getUTCMonth() + (e.key === "PageUp" ? -1 : 1));
      const iso = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      shouldFocusDay.current = true;
      setFocusISO(iso);
      setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    }
  };

  return (
    <>
      <FieldTrigger
        triggerRef={triggerRef}
        id={id}
        className={className}
        disabled={disabled}
        open={open}
        icon="calendar_month"
        text={formatDateLabel(value)}
        placeholder={placeholder}
        onToggle={() => (open ? setOpen(false) : openPanel())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openPanel();
          }
        }}
        rest={rest}
      />
      {open && (
        <FloatingPanel anchorRef={triggerRef} onClose={close} width={288} label="Choose date">
          <div className="flex items-center justify-between mb-gutter-xs">
            <button
              type="button"
              onClick={() => setMode((m) => (m === "days" ? "months" : "days"))}
              aria-live="polite"
              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              {mode === "days" ? grid.monthLabel : view.year}
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {mode === "days" ? "expand_more" : "expand_less"}
              </span>
            </button>
            <div className="flex items-center">
              <button
                type="button"
                className={navButton}
                aria-label={mode === "days" ? "Previous month" : "Previous year"}
                onClick={() =>
                  mode === "days" ? shiftMonth(-1) : setView((v) => ({ ...v, year: v.year - 1 }))
                }
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_left
                </span>
              </button>
              <button
                type="button"
                className={navButton}
                aria-label={mode === "days" ? "Next month" : "Next year"}
                onClick={() =>
                  mode === "days" ? shiftMonth(1) : setView((v) => ({ ...v, year: v.year + 1 }))
                }
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

          {mode === "months" ? (
            <div className="grid grid-cols-3 gap-1 py-gutter-xs">
              {SHORT_MONTHS.map((m, i) => {
                const current = i === view.month;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setView((v) => ({ ...v, month: i }));
                      shouldFocusDay.current = false;
                      setMode("days");
                    }}
                    className={cn(
                      "h-10 rounded-md font-body text-body-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
                      current
                        ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                        : "text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    )}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 mb-1" aria-hidden="true">
                {WEEKDAYS.map((d) => (
                  <span
                    key={d}
                    className="h-8 inline-flex items-center justify-center font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <div ref={gridRef} role="grid" aria-label={grid.monthLabel} onKeyDown={onGridKey} className="grid grid-cols-7 gap-y-0.5">
                {grid.cells.map((cell, i) => {
                  if (!cell.dateISO || !cell.day) return <span key={`e${i}`} className="h-9" />;
                  const iso = cell.dateISO;
                  const selected = iso === value;
                  const today = iso === ANCHOR_TODAY_ISO;
                  const off = isDisabledDay(iso);
                  return (
                    <button
                      key={iso}
                      type="button"
                      role="gridcell"
                      data-iso={iso}
                      aria-selected={selected}
                      aria-current={today ? "date" : undefined}
                      aria-label={formatDateLabel(iso)}
                      disabled={off}
                      tabIndex={iso === focusISO ? 0 : -1}
                      onClick={() => pick(iso)}
                      className={cn(
                        "h-9 w-9 mx-auto inline-flex items-center justify-center rounded-full font-body text-body-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
                        selected
                          ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
                          : today
                          ? "border border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                          : "text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container",
                        off && "opacity-35 cursor-not-allowed hover:bg-transparent"
                      )}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex items-center justify-between mt-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
            {!required && value ? (
              <button
                type="button"
                className={textButton}
                onClick={() => {
                  emit(onChange, "");
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                Clear
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className={textButton}
              disabled={isDisabledDay(ANCHOR_TODAY_ISO)}
              onClick={() => pick(ANCHOR_TODAY_ISO)}
            >
              Today
            </button>
          </div>
        </FloatingPanel>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* TimeField (24h "HH:MM" value, 12h display)                          */
/* ------------------------------------------------------------------ */

function parseTime(value: string): { h12: number; minute: number; pm: boolean } | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  const h = Number(m[1]);
  const minute = Number(m[2]);
  if (h > 23 || minute > 59) return null;
  return { h12: h % 12 === 0 ? 12 : h % 12, minute, pm: h >= 12 };
}

function toValue(h12: number, minute: number, pm: boolean): string {
  const h = (h12 % 12) + (pm ? 12 : 0);
  return `${pad(h)}:${pad(minute)}`;
}

function formatTimeLabel(value: string): string {
  const t = parseTime(value);
  if (!t) return "";
  return `${t.h12}:${pad(t.minute)} ${t.pm ? "PM" : "AM"}`;
}

export function TimeField({
  id,
  value,
  onChange,
  className,
  disabled,
  placeholder = "Select time",
  ...rest
}: BaseFieldProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const listId = useId();
  const current = parseTime(value) ?? { h12: 9, minute: 0, pm: false };

  const set = (h12: number, minute: number, pm: boolean) => emit(onChange, toValue(h12, minute, pm));

  const colBase =
    "h-10 w-full inline-flex items-center justify-center rounded-md font-body text-body-md tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary";
  const colClass = (on: boolean) =>
    cn(
      colBase,
      on
        ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold"
        : "text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
    );

  // Scroll the chosen hour/minute into view when the panel opens.
  const panelWrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      panelWrap.current
        ?.querySelectorAll<HTMLElement>('[aria-selected="true"]')
        .forEach((el) => el.scrollIntoView({ block: "center" }));
    });
  }, [open]);

  return (
    <>
      <FieldTrigger
        triggerRef={triggerRef}
        id={id}
        className={className}
        disabled={disabled}
        open={open}
        icon="schedule"
        text={formatTimeLabel(value)}
        placeholder={placeholder}
        onToggle={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        rest={rest}
      />
      {open && (
        <FloatingPanel anchorRef={triggerRef} onClose={close} width={296} label="Choose time">
          <div ref={panelWrap} className="flex gap-gutter-md px-gutter-xs pt-gutter-xs">
            <div role="listbox" aria-label="Hour" id={`${listId}-h`} className="no-scrollbar flex-1 h-56 overflow-y-auto flex flex-col gap-1 py-1">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                <button
                  key={h}
                  type="button"
                  role="option"
                  aria-selected={h === current.h12}
                  className={colClass(h === current.h12)}
                  onClick={() => set(h, current.minute, current.pm)}
                >
                  {pad(h)}
                </button>
              ))}
            </div>
            <div role="listbox" aria-label="Minute" id={`${listId}-m`} className="no-scrollbar flex-1 h-56 overflow-y-auto flex flex-col gap-1 py-1">
              {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="option"
                  aria-selected={m === current.minute}
                  className={colClass(m === current.minute)}
                  onClick={() => set(current.h12, m, current.pm)}
                >
                  {pad(m)}
                </button>
              ))}
            </div>
            <div role="listbox" aria-label="AM or PM" className="w-16 flex flex-col gap-1 py-1">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="option"
                  aria-selected={(p === "PM") === current.pm}
                  className={colClass((p === "PM") === current.pm)}
                  onClick={() => set(current.h12, current.minute, p === "PM")}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end mt-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              className={textButton}
              onClick={() => {
                if (!parseTime(value)) set(current.h12, current.minute, current.pm);
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              Done
            </button>
          </div>
        </FloatingPanel>
      )}
    </>
  );
}
