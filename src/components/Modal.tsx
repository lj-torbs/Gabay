"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId?: string;
  description?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0
  );
}

function ModalContent({
  onClose,
  title,
  titleId,
  description,
  maxWidthClass = "max-w-md",
  children,
}: Omit<ModalProps, "open">) {
  const generatedId = useId();
  const headingId = titleId ?? `modal-title-${generatedId}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    if (panel) {
      const autoTarget = panel.querySelector<HTMLElement>("[data-autofocus]");
      if (autoTarget) {
        autoTarget.focus();
      } else {
        const focusables = getFocusableElements(panel);
        const preferred =
          focusables.find((el) => el.dataset.modalClose !== "true") ?? focusables[0] ?? panel;
        preferred.focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !panelRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === "function" && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  return (
    <div
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className={cn(
        "fixed inset-0 z-50 bg-dark-background/55 backdrop-blur-[2px] flex items-center justify-center p-gutter-base",
        "animate-gabay-fade"
      )}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className={cn(
          "w-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-xl shadow-xl flex flex-col gap-gutter-base max-h-[90vh] overflow-y-auto focus:outline-none",
          "animate-gabay-modal",
          maxWidthClass
        )}
      >
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <h2
              id={headingId}
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
            >
              {title}
            </h2>
            {description && (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            data-modal-close="true"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {children}
      </div>
    </div>
  );
}

export function Modal({ open, ...props }: ModalProps) {
  if (!open || typeof document === "undefined") return null;
  // Portal to <body>: route containers keep a transform from their entrance
  // animation, which would otherwise trap this fixed overlay inside the page.
  return createPortal(<ModalContent {...props} />, document.body);
}
