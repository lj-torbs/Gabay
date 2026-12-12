import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "body-lg", "body-md", "body-sm",
            "display-lg", "headline-lg", "headline-md",
            "label-lg", "label-md", "label-sm",
            "title-lg", "title-md",
          ],
        },
      ],
    },
  },
});

export const ANCHOR_TODAY_ISO = "2026-12-10";
export const ANCHOR_YEAR = 2026;
export const ANCHOR_MONTH_INDEX = 11; // 0-indexed December

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface FormatCurrencyOptions {
  showPlus?: boolean;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

export function formatCurrency(amount: number, opts?: FormatCurrencyOptions): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const normalized = Object.is(safe, -0) || Math.abs(safe) < 1e-9 ? 0 : safe;
  const abs = Math.abs(normalized);
  const minFrac = opts?.minimumFractionDigits ?? (abs % 1 === 0 ? 0 : 2);
  const maxFrac = Math.max(minFrac, opts?.maximumFractionDigits ?? 2);

  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  });

  if (normalized < 0) return `-$${formatted}`;
  if (opts?.showPlus && normalized > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function parseISODateUTC(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return d;
}

export function toISODateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const parsed = parseISODateUTC(iso);
  if (!parsed) return iso;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return toISODateUTC(parsed);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODateUTC(fromISO);
  const b = parseISODateUTC(toISO);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function formatDisplayDate(iso: string): string {
  const parsed = parseISODateUTC(iso);
  if (!parsed) return iso;
  const month = SHORT_MONTHS[parsed.getUTCMonth()];
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  return `${month} ${day}`;
}

export function formatFullDisplayDate(iso: string): string {
  const parsed = parseISODateUTC(iso);
  if (!parsed) return iso;
  const month = SHORT_MONTHS[parsed.getUTCMonth()];
  const day = parsed.getUTCDate();
  const year = parsed.getUTCFullYear();
  return `${month} ${day}, ${year}`;
}

export function formatMonthYearLabel(year: number, monthIndex: number): string {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  return `${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export interface CalendarGridCell {
  day: number | null;
  dateISO: string | null;
}

export interface MonthCalendarGrid {
  year: number;
  monthIndex: number;
  monthLabel: string;
  daysInMonth: number;
  startWeekday: number; // 0 (Sun) .. 6 (Sat)
  cells: CalendarGridCell[];
}

export function getMonthCalendarGrid(year: number, monthIndex: number): MonthCalendarGrid {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const normYear = firstDay.getUTCFullYear();
  const normMonth = firstDay.getUTCMonth();
  const startWeekday = firstDay.getUTCDay();
  const daysInMonth = new Date(Date.UTC(normYear, normMonth + 1, 0)).getUTCDate();

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push({ day: null, dateISO: null });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateISO = `${normYear}-${String(normMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, dateISO });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateISO: null });
  }

  return {
    year: normYear,
    monthIndex: normMonth,
    monthLabel: `${FULL_MONTHS[normMonth]} ${normYear}`,
    daysInMonth,
    startWeekday,
    cells,
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsvRow(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(",");
}

export function escapeXml(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Full page navigation. Used on purpose after sign-in and sign-out so the in-memory
 * copy of one account's data is discarded rather than carried to the next screen.
 */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}
