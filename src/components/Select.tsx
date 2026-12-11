"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface OptionItem {
  value: string;
  label: string;
  disabled: boolean;
}

/** Same shape handlers already read from a native select's change event. */
export interface SelectChangeEvent {
  target: { value: string };
  currentTarget: { value: string };
}

export interface SelectProps {
  id?: string;
  value: string;
  onChange?: (e: SelectChangeEvent) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-autofocus"?: string;
}

function readOptions(children: React.ReactNode): OptionItem[] {
  const items: OptionItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const el = child as React.ReactElement<{
      value?: string | number;
      disabled?: boolean;
      children?: React.ReactNode;
    }>;
    if (el.type === React.Fragment) {
      items.push(...readOptions(el.props.children));
      return;
    }
    if (el.type !== "option") return;
    const label = React.Children.toArray(el.props.children).join("");
    items.push({
      value: el.props.value !== undefined ? String(el.props.value) : label,
      label,
      disabled: Boolean(el.props.disabled),
    });
  });
  return items;
}

/**
 * Themed replacement for a native <select>. Accepts <option> children and an
 * onChange that reads e.target.value, so it drops in without changing callers.
 */
export function Select({
  id,
  value,
  onChange,
  children,
  className,
  disabled,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const listId = `${autoId}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", timer: 0 as unknown as ReturnType<typeof setTimeout> });

  const options = useMemo(() => readOptions(children), [children]);
  const selected = options.find((o) => o.value === value);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; width: number; maxHeight: number } | null>(
    null
  );

  const choose = useCallback(
    (item: OptionItem) => {
      if (item.disabled) return;
      onChange?.({ target: { value: item.value }, currentTarget: { value: item.value } });
      setOpen(false);
      triggerRef.current?.focus();
    },
    [onChange]
  );

  const openMenu = () => {
    if (disabled) return;
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(idx >= 0 ? idx : options.findIndex((o) => !o.disabled));
    setOpen(true);
  };

  // Position the menu against the trigger, flipping upward when space below is short.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const gap = 4;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const flip = below < 180 && above > below;
    setPos({
      left: r.left,
      width: r.width,
      maxHeight: Math.max(120, Math.min(280, flip ? above : below)),
      ...(flip ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }),
    });
  }, [open]);

  // Close on outside press, resize, or scrolling anything but the menu itself.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // Keep the keyboard-highlighted option in view.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    menuRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, pos]);

  const move = (dir: 1 | -1) => {
    if (options.length === 0) return;
    let i = activeIndex;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) {
        setActiveIndex(i);
        return;
      }
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp":
        e.preventDefault();
        if (!open) openMenu();
        else move(e.key === "ArrowDown" ? 1 : -1);
        return;
      case "Home":
      case "End":
        if (!open) return;
        e.preventDefault();
        setActiveIndex(
          e.key === "Home"
            ? options.findIndex((o) => !o.disabled)
            : options.length - 1 - [...options].reverse().findIndex((o) => !o.disabled)
        );
        return;
      case "Enter":
      case " ":
        if (typeahead.current.text && e.key === " ") break; // space inside a type-ahead word
        e.preventDefault();
        if (!open) openMenu();
        else if (activeIndex >= 0) choose(options[activeIndex]);
        return;
      case "Escape":
        if (open) {
          e.stopPropagation();
          setOpen(false);
        }
        return;
      case "Tab":
        if (open) setOpen(false);
        return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ta = typeahead.current;
      clearTimeout(ta.timer);
      ta.text += e.key.toLowerCase();
      ta.timer = setTimeout(() => (ta.text = ""), 600);
      const start = Math.max(0, activeIndex);
      const ordered = [...options.slice(start), ...options.slice(0, start)];
      const hit = ordered.find((o) => !o.disabled && o.label.toLowerCase().startsWith(ta.text));
      if (hit) {
        const idx = options.indexOf(hit);
        if (open) setActiveIndex(idx);
        else choose(hit);
      }
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? `${autoId}-opt-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          className,
          "relative flex items-center justify-between gap-2 text-left pr-9 cursor-pointer",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary",
          "disabled:opacity-60 disabled:cursor-not-allowed",
          open && "border-light-primary dark:border-dark-primary"
        )}
        {...rest}
      >
        <span className="truncate">{selected?.label ?? " "}</span>
        <span
          className={cn(
            "material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none transition-transform duration-150 ease-out",
            open && "rotate-180"
          )}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            style={{
              position: "fixed",
              left: pos.left,
              top: pos.top,
              bottom: pos.bottom,
              minWidth: pos.width,
              maxWidth: "calc(100vw - 1rem)",
              maxHeight: pos.maxHeight,
            }}
            className="z-[70] overflow-y-auto rounded-lg p-1 bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-xl animate-gabay-popover"
          >
            {options.map((o, i) => {
              const isSelected = o.value === value;
              const isActive = i === activeIndex;
              return (
                <div
                  key={`${o.value}-${i}`}
                  id={`${autoId}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={o.disabled || undefined}
                  onPointerEnter={() => !o.disabled && setActiveIndex(i)}
                  onClick={() => choose(o)}
                  className={cn(
                    "flex items-center justify-between gap-3 px-3 py-2 rounded-md font-body text-body-sm cursor-pointer",
                    o.disabled
                      ? "opacity-45 cursor-not-allowed"
                      : isActive
                      ? "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                      : "text-light-on-surface dark:text-dark-on-surface",
                    isSelected && "font-medium"
                  )}
                >
                  <span className="truncate">{o.label}</span>
                  {isSelected && (
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary shrink-0"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  )}
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
