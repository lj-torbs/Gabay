# Gabay — Developer & Design Handoff

> **Status:** Local frontend prototype complete & verified across all 17 routes (`next build` + `tsc --noEmit` passing). Ready for backend/Supabase integration and deployment.

---

## 1. Project Overview

**Gabay** (placeholder name, swappable) is an all-in-one personal management web application uniting **Finances**, **Productivity**, and **Wellbeing** in a single calm, responsive workspace.

- **Root Directory:** `c:\React\gabay`
- **Product Spec:** [`PRODUCT.md`](./PRODUCT.md)
- **Framework:** Next.js `16.5.1` (App Router, Turbopack) + React `19.3.1` + TypeScript `5`
- **Styling:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) with custom `@theme` tokens and 3D claymorphic surfaces
- **Icons & Fonts:** Local `material-symbols` (`material-symbols/outlined.css`) + `Inter` and `Spline Sans Mono` via `next/font/google`
- **State Persistence (Current):** Unified client store in [`src/lib/store.tsx`](./src/lib/store.tsx) persisted to `localStorage` (`gabay_app_state_v2`, with `v1 → v2` migration)

---

## 2. Running & Verifying Locally

```powershell
# Development server
cmd /c "cd /d c:\React\gabay && npm run dev"

# Typecheck, lint, and production build
cmd /c "cd /d c:\React\gabay && npx tsc --noEmit && npm run lint && npm run build"

# Serve production build on port 3000
cmd /c "cd /d c:\React\gabay && npx next start -p 3000"
```

---

## 3. Architecture & Key Files

### Core Library (`src/lib/`)
- [`src/lib/types.ts`](./src/lib/types.ts) — TypeScript interfaces for all modules (`BudgetCategory`, `Transaction`, `SavingsGoal`, `LoanItem`, `BillRecord`, `GoalCard`, `TaskItem`, `PlannerState`, `CalendarEvent`, `ReminderItem`, `NoteItem`, `HealthState`, `CycleState`, `SpiritualState`, `SettingsState`, `AuthState`).
- [`src/lib/store.tsx`](./src/lib/store.tsx) — `GabayProvider` & `useGabay()` hook. Manages unified cross-module state, `localStorage` persistence, soft-delete with idempotent Undo toasts, derived notifications (upcoming/overdue bills & loans, over-budget categories), and module enable/disable guards.
- [`src/lib/navigation.ts`](./src/lib/navigation.ts) — Grouped desktop sidebar (`NAV_GROUPS`), mobile bottom bar (`MOBILE_NAV_ITEMS`), and route-to-module key mapping (`getModuleKeyForPath`).
- [`src/lib/utils.ts`](./src/lib/utils.ts) — `cn()` class merger, signed `formatCurrency()` (preserves `-` for negative amounts), and `getMonthCalendarGrid()` for accurate weekday-offset calendar rendering.

### Shared UI Components (`src/components/`)
- [`src/components/AppShell.tsx`](./src/components/AppShell.tsx) — `PersistentAppShell` (mounted in `layout.tsx` so the sidebar and top bar never unmount across route changes) + `AppShell` wrapper. Features:
  - Fixed viewport-height desktop sidebar (`sticky top-0 h-screen`, `.no-scrollbar`) with collapsible nav groups
  - Sticky top bar with `⌘K` / `Ctrl+K` global search trigger, derived notifications popover, light/dark toggle, and account profile menu
  - Responsive mobile bottom bar (`<1024px`) with a `More` drawer exposing all enabled modules and Settings
  - Staggered route entrance stage (`.gabay-route-stage`)
- [`src/components/GabayMascot.tsx`](./src/components/GabayMascot.tsx) — **Kiko**, the Gabay compass owl mascot (`sm`, `md`, `lg`), with 5 moods (`idle`, `curious`, `peek`, `celebrate`, `fly`), cursor-tracking pupils, blinking, gentle wing flapping, eye-covering `peek` wings on password focus, and a screen-spanning flight arc (`gabay-fly`) on click/tap.
- [`src/components/CommandPalette.tsx`](./src/components/CommandPalette.tsx) — `⌘K` / `Ctrl+K` searchable command palette across routes and store entities.
- [`src/components/Modal.tsx`](./src/components/Modal.tsx) — Accessible modal (`Escape` & backdrop dismiss, focus trap, focus restoration, smooth fade/scale animations).
- [`src/components/ToastViewport.tsx`](./src/components/ToastViewport.tsx) — Action feedback & Undo toast notifications.
- [`src/components/InlineHelp.tsx`](./src/components/InlineHelp.tsx) — Contextual helper tooltips for scope and cycle predictions.

### Design Tokens & Animations (`src/app/`)
- [`src/app/layout.tsx`](./src/app/layout.tsx) — Loads `material-symbols/outlined.css` before `globals.css`, configures `Inter` + `Spline_Sans_Mono`, runs pre-paint inline theme/density/font script (zero dark-mode FOUC), and mounts `GabayProvider` + `PersistentAppShell`.
- [`src/app/globals.css`](./src/app/globals.css) — Tailwind v4 `@theme` tokens (teal primary `#0F766E` / `#5EEAD4`, warm amber accent `#F59E0B`, module color tokens, light/dark surfaces, dark-mode soft badge overrides), 3D claymorphic card styling (`.gabay-route-stage article`), and custom `@keyframes` / `@utility` animations (`animate-gabay-enter`, `animate-gabay-modal`, `animate-gabay-popover`, `animate-gabay-drawer`, `animate-gabay-float`, `animate-gabay-fly`, `animate-gabay-flap-*`, `animate-gabay-blink`).

---

## 4. Implemented Routes (17 Screens)

| Group | Route | File | Highlights |
|---|---|---|---|
| **Auth** | `/auth` | [`src/app/auth/page.tsx`](./src/app/auth/page.tsx) | Pastel 3D claymorphism diorama, 180° 3D flip card (`Log in` ↔ `Sign up`), `Forgot password?`, `Verify` (6-digit + demo verify), interactive Kiko covering eyes on password focus |
| **Core** | `/` | [`src/app/page.tsx`](./src/app/page.tsx) | 2-tier hero + summary grid, `Personal / Work` toggle, `Day / Week / Month / Year / Custom` date filter, **Edit widgets** reorder/toggle, interactive Kiko greeting |
| **Finance** | `/budget` | [`src/app/budget/page.tsx`](./src/app/budget/page.tsx) | Daily/Weekly/Monthly/Yearly prorated tabs, dynamic over-budget warnings, category chart, Add budget modal |
| **Finance** | `/finances` | [`src/app/finances/page.tsx`](./src/app/finances/page.tsx) | Account balances, cash flow & category charts, searchable/filterable ledger, Add/Edit modal, duplicate/archive/soft-delete with Undo |
| **Finance** | `/savings` | [`src/app/savings/page.tsx`](./src/app/savings/page.tsx) | Progress-ring goal cards, contribution modal, progress line chart, contribution history |
| **Finance** | `/loans` | [`src/app/loans/page.tsx`](./src/app/loans/page.tsx) | Lender cards, payoff progress bar, payment schedule table with Mark paid |
| **Finance** | `/bills` | [`src/app/bills/page.tsx`](./src/app/bills/page.tsx) | List & weekday-aligned Calendar toggle, upcoming-this-week alert, Mark as paid |
| **Productivity** | `/goals` | [`src/app/goals/page.tsx`](./src/app/goals/page.tsx) | Daily/Weekly/Monthly/Yearly filters, interactive milestone checklists, Add goal modal |
| **Productivity** | `/tasks` | [`src/app/tasks/page.tsx`](./src/app/tasks/page.tsx) | List, Kanban Board, Today views, quick-add input, keyboard-accessible rows, detail side panel |
| **Productivity** | `/planner` | [`src/app/planner/page.tsx`](./src/app/planner/page.tsx) | Daily/Weekly/Monthly/Yearly tabs, Spacious/Compact density, time blocks, Top 3 priorities, habits, mood picker, notes |
| **Productivity** | `/calendar` | [`src/app/calendar/page.tsx`](./src/app/calendar/page.tsx) | Month/Week/Day views, accurate weekday offsets, compact mobile dot indicators (`<640px`), Add event modal |
| **Productivity** | `/reminders` | [`src/app/reminders/page.tsx`](./src/app/reminders/page.tsx) | Grouped by Today, Upcoming, Completed; Create reminder modal |
| **Productivity** | `/notes` | [`src/app/notes/page.tsx`](./src/app/notes/page.tsx) | Two-pane notes browser (search, folder tags, pin/archive) + editable note body & checklists |
| **Wellbeing** | `/health` | [`src/app/health/page.tsx`](./src/app/health/page.tsx) | Balanced metric cards (sleep, water, exercise, weight, mood), full Health check-in modal, weekly trend chart, medications checklist |
| **Wellbeing** | `/cycle` | [`src/app/cycle/page.tsx`](./src/app/cycle/page.tsx) | `Private` badge, persisted `Hide this module` toggle, weekday-aligned cycle calendar, symptom quick log, history |
| **Wellbeing** | `/spiritual` | [`src/app/spiritual/page.tsx`](./src/app/spiritual/page.tsx) | Customizable faith-neutral/tradition presets (editable in Settings), habit streaks, Prayer journal (Active/Answered), 10:00 meditation timer |
| **System** | `/settings` | [`src/app/settings/page.tsx`](./src/app/settings/page.tsx) | Profile editor, Light/Dark mode, Font & Density selectors, Spiritual preset selector, Active module toggles, JSON/CSV export & backup |

---

## 5. Recommended Next Steps (Production Readiness)

1. **Supabase Integration:**
   - Replace `localStorage` persistence in [`src/lib/store.tsx`](./src/lib/store.tsx) with Supabase Auth (email/password + verification + reset) and Postgres tables protected by Row-Level Security (`auth.uid() = user_id`).
   - Connect `/auth` form handlers (`signInLocal`, `signUpLocal`, `verifyEmailLocal`, `signOutLocal`) to Supabase Auth + Resend for transactional emails.
2. **PWA & Deployment:**
   - Add a `manifest.json` / service worker if offline PWA installability is desired, and deploy to Vercel.
3. **Design Docs:**
   - Run `/impeccable document` if you want to generate a formal `DESIGN.md` from the current tokens and components.
