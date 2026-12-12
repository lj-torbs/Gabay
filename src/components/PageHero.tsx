import React from "react";
import { cn } from "@/lib/utils";

export interface HeroPill {
  text: string;
  tone?: "neutral" | "good" | "warn" | "bad";
}

interface PageHeroProps {
  label: string;
  value: React.ReactNode;
  /** Small text next to the pills, e.g. "of $14,700 target". */
  note?: string;
  pills?: HeroPill[];
  /** Ring on the right: percentage 0-100 with an optional caption. */
  ring?: { pct: number; caption?: string; ariaLabel: string };
  /** Extra content under the headline row (bars, timelines). */
  children?: React.ReactNode;
  ariaLabel: string;
  className?: string;
}

const TONES: Record<NonNullable<HeroPill["tone"]>, string> = {
  neutral: "bg-white/15 text-white",
  good: "bg-emerald-300/20 text-emerald-100",
  warn: "bg-amber-300/20 text-amber-100",
  bad: "bg-red-300/20 text-red-100",
};

/** The dark lead panel at the top of a page: one big figure, pills, an optional ring. */
export function PageHero({ label, value, note, pills, ring, children, ariaLabel, className }: PageHeroProps) {
  const pct = ring ? Math.max(0, Math.min(100, Math.round(ring.pct))) : 0;
  return (
    <section
      aria-label={ariaLabel}
      className={cn(
        "relative overflow-hidden rounded-2xl bg-hero text-white p-gutter-xl flex flex-col gap-gutter-lg",
        className
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full bg-white/5" />
      <span aria-hidden="true" className="pointer-events-none absolute right-40 -bottom-32 w-72 h-72 rounded-full bg-hero-glow/10" />

      <div className="relative flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm min-w-0">
          <span className="font-label text-label-md uppercase tracking-wider text-white/70">{label}</span>
          <span className="font-display text-5xl font-bold tabular-nums leading-none">{value}</span>
          {(pills?.length || note) && (
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {pills?.map((p) => (
                <span
                  key={p.text}
                  className={cn("px-gutter-md py-1 rounded-full font-label text-label-md tabular-nums", TONES[p.tone ?? "neutral"])}
                >
                  {p.text}
                </span>
              ))}
              {note && <span className="font-body text-body-sm text-white/70 tabular-nums">{note}</span>}
            </div>
          )}
        </div>

        {ring && (
          <div
            role="img"
            aria-label={ring.ariaLabel}
            className="relative w-28 h-28 shrink-0 rounded-full grid place-items-center"
            style={{ background: `conic-gradient(var(--color-hero-ring) ${pct}%, rgba(255,255,255,0.14) 0)` }}
          >
            <span className="absolute inset-[10px] rounded-full bg-hero" />
            <span className="relative flex flex-col items-center leading-none">
              <span className="font-display text-2xl font-bold tabular-nums">{pct}%</span>
              {ring.caption && <span className="font-label text-label-sm text-white/60 mt-1">{ring.caption}</span>}
            </span>
          </div>
        )}
      </div>

      {children && <div className="relative flex flex-col gap-gutter-sm">{children}</div>}
    </section>
  );
}
