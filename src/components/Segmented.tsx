"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label?: string;
  icon?: string;
}

export interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly (T | SegmentedOption<T>)[];
  /** Accessible name for the whole control. */
  label: string;
  /** "tabs" switches a view; "filter" narrows content. */
  kind?: "tabs" | "filter";
  capitalize?: boolean;
  className?: string;
}

const TRACK =
  "inline-flex max-w-full items-center gap-0.5 p-0.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto no-scrollbar";
const BUTTON =
  "inline-flex shrink-0 items-center gap-gutter-xs h-8 px-gutter-md rounded-md font-label text-label-md transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary";
const ACTIVE = "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary";
const IDLE =
  "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface";

/** One joined control for choosing a single value, used for scopes, periods and views. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  kind = "filter",
  capitalize,
  className,
}: SegmentedProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const items: SegmentedOption<T>[] = options.map((o) => (typeof o === "string" ? { value: o } : o));
  const isTabs = kind === "tabs";

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = items.findIndex((o) => o.value === value);
    const next = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
    onChange(next.value);
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus()
    );
  };

  return (
    <div
      ref={ref}
      role={isTabs ? "tablist" : "group"}
      aria-label={label}
      onKeyDown={isTabs ? onKeyDown : undefined}
      className={cn(TRACK, className)}
    >
      {items.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            data-value={o.value}
            {...(isTabs
              ? { role: "tab", "aria-selected": active, tabIndex: active ? 0 : -1 }
              : { "aria-pressed": active })}
            onClick={() => onChange(o.value)}
            className={cn(BUTTON, capitalize && "capitalize", active ? ACTIVE : IDLE)}
          >
            {o.icon && (
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {o.icon}
              </span>
            )}
            {o.label ?? o.value}
          </button>
        );
      })}
    </div>
  );
}
