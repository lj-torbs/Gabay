import Link from "next/link";
import { cn } from "@/lib/utils";

export const AUTH_INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-2xl bg-light-primary-container/25 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-[inset_0_2px_5px_rgba(15,118,110,0.07)] text-body-md transition-all duration-150 ease-out focus:outline-none focus:bg-white dark:focus:bg-dark-surface-container-high focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary";

export const AUTH_PRIMARY_BTN_CLASS =
  "w-full py-3 rounded-2xl bg-gradient-to-b from-hero-glow to-light-primary text-white font-label text-label-lg shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_6px_0_0_var(--color-hero),0_12px_20px_-6px_rgba(15,118,110,0.45)] hover:brightness-105 active:translate-y-[3px] transition-all duration-150 ease-out disabled:opacity-70 inline-flex items-center justify-center";

/** Centered card on the same backdrop as the sign-in page, for single-purpose screens. */
export function AuthCardLayout({
  icon,
  title,
  children,
  tone = "neutral",
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
  tone?: "neutral" | "success" | "error";
}) {
  return (
    <main className="min-h-screen flex items-center justify-center p-gutter-base bg-gradient-to-br from-light-primary-container via-light-background to-[#FFEED6] dark:from-[#0C1716] dark:via-dark-surface dark:to-[#181B22] text-light-on-background dark:text-dark-on-background">
      <section className="w-full max-w-md rounded-[28px] bg-white/95 dark:bg-dark-surface-container-low/95 border border-white/80 dark:border-dark-outline-variant shadow-[inset_0_3px_0_rgba(255,255,255,0.95),0_26px_55px_-14px_rgba(15,118,110,0.24)] p-gutter-xl flex flex-col gap-gutter-base animate-gabay-modal">
        <Link href="/auth" className="font-label text-label-sm text-light-primary dark:text-dark-primary">
          Gabay
        </Link>
        <div
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center",
            tone === "success" && "bg-success-soft text-on-success-soft",
            tone === "error" && "bg-danger-soft text-on-danger-soft",
            tone === "neutral" && "bg-light-primary-container text-light-on-primary-container"
          )}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            {icon}
          </span>
        </div>
        <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">{title}</h1>
        {children}
      </section>
    </main>
  );
}
