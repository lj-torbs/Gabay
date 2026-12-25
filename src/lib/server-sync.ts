import type { GabayState } from "./types";

/** Every state slice that is stored per user on the server. `ui` bundles three small keys. */
export const DATA_MODULES = [
  "budgets", "transactions", "savingsGoals", "savingsHistory", "loans", "bills", "goals",
  "tasks", "schedule", "planner", "calendarEvents", "reminders", "notes", "letters", "health", "cycle",
  "spiritual", "spiritualConfig", "settings", "ui",
] as const;
export type DataModule = (typeof DATA_MODULES)[number];

export function extractModule(state: GabayState, name: DataModule): unknown {
  if (name === "ui") {
    return { darkMode: state.darkMode, widgetOrder: state.widgetOrder, hiddenWidgets: state.hiddenWidgets };
  }
  return state[name];
}

/** Modules whose content differs between two states (by reference, as updates are immutable). */
export function changedModules(prev: GabayState, next: GabayState): DataModule[] {
  const out: DataModule[] = [];
  for (const name of DATA_MODULES) {
    if (name === "ui") {
      if (prev.darkMode !== next.darkMode || prev.widgetOrder !== next.widgetOrder || prev.hiddenWidgets !== next.hiddenWidgets) {
        out.push(name);
      }
    } else if (prev[name] !== next[name]) {
      out.push(name);
    }
  }
  return out;
}

/** Flattens stored module documents into the keys normalizeAndMigrateState understands. */
export function modulesToRaw(modules: Record<string, unknown>): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const [name, data] of Object.entries(modules)) {
    if (name === "ui" && data && typeof data === "object") Object.assign(raw, data);
    else raw[name] = data;
  }
  return raw;
}

export interface ServerDoc {
  data: unknown;
  revision: number;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) {
    super(message);
  }
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
    headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new HttpError(res.status, body?.error ?? res.statusText, Number(res.headers.get("Retry-After")) || undefined);
  }
  return res;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  hasPassword: boolean;
  twoFactor: boolean;
  /** Unused backup codes left (only meaningful when twoFactor is on). */
  backupCodesRemaining?: number;
}

export async function fetchMe(): Promise<SessionUser | null> {
  try {
    const res = await request("/api/me");
    return ((await res.json()) as { user: SessionUser }).user;
  } catch (err) {
    if (err instanceof HttpError && err.status === 401) return null;
    throw err;
  }
}

export async function fetchAllModules(): Promise<Record<string, ServerDoc>> {
  const res = await request("/api/data");
  return ((await res.json()) as { modules: Record<string, ServerDoc> }).modules;
}

export async function putModule(name: DataModule, data: unknown, revision: number): Promise<number> {
  const res = await request(`/api/data/${name}`, { method: "PUT", body: JSON.stringify({ data, revision }) });
  return ((await res.json()) as { revision: number }).revision;
}

export async function importModules(modules: Record<string, unknown>): Promise<void> {
  await request("/api/import", { method: "POST", body: JSON.stringify({ modules }) });
}
