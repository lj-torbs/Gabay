"use client";

import React from "react";
import type { ToastMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<ToastMessage["variant"], { container: string; icon: string }> = {
  success: {
    container: "border-success/40 bg-light-surface-container-lowest dark:bg-dark-surface-container-high",
    icon: "check_circle",
  },
  info: {
    container: "border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container-high",
    icon: "info",
  },
  warning: {
    container: "border-warning/40 bg-warning-soft text-on-warning-soft",
    icon: "warning",
  },
  error: {
    container: "border-danger/40 bg-danger-soft text-on-danger-soft",
    icon: "error",
  },
};

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Status notifications"
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex flex-col gap-gutter-sm w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        const isAlert = toast.variant === "warning" || toast.variant === "error";
        return (
          <div
            key={toast.id}
            role={isAlert ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-center justify-between gap-gutter-sm px-gutter-base py-gutter-md rounded-lg border shadow-lg",
              "transition-all duration-200 ease-out opacity-100 translate-y-0 starting:opacity-0 starting:translate-y-2 motion-reduce:transition-none motion-reduce:transform-none",
              style.container
            )}
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span
                className={cn(
                  "material-symbols-outlined text-title-md shrink-0",
                  toast.variant === "success" && "text-success dark:text-dark-primary",
                  toast.variant === "info" && "text-light-primary dark:text-dark-primary",
                  toast.variant === "warning" && "text-on-warning-soft",
                  toast.variant === "error" && "text-on-danger-soft"
                )}
                aria-hidden="true"
              >
                {style.icon}
              </span>
              <p
                className={cn(
                  "font-body text-body-sm break-words",
                  !isAlert && "text-light-on-surface dark:text-dark-on-surface"
                )}
              >
                {toast.message}
              </p>
            </div>

            <div className="flex items-center gap-gutter-xs shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => toast.onAction?.()}
                  className="px-gutter-sm py-1 rounded-DEFAULT bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-all duration-150 ease-out active:scale-[0.98]"
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className={cn(
                  "p-1 rounded-full transition-colors duration-150 ease-out",
                  isAlert
                    ? "hover:bg-black/10 dark:hover:bg-white/10"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                )}
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
