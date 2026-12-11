# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual everyday users managing both personal and work responsibilities in one place, balancing finances, daily tasks, long-term goals, planning, health, and spiritual habits.

## Product Purpose

Provide a single, calm, all-in-one personal management web application ("Gabay") so users can track money, organize work and personal commitments, care for their health, and maintain spiritual rhythms without juggling disconnected tools. Success means users can review their whole day or month from one dashboard and act across modules without friction.

## Positioning

One unified, privacy-conscious workspace covering finances (budget, transactions, savings, loans, bills), productivity (goals, tasks, planner, calendar, reminders, notes), and wellbeing (health, private cycle tracker, spiritual life) in a single coherent system.

## Operating Context

- Responsive web app used across desktop (collapsible sidebar), tablet, and mobile (bottom tab bar), with a Personal / Work scope toggle and Day / Week / Month / Year / Custom date filtering.
- Cross-module workflows: bills and tasks surface on the Dashboard and link into Calendar and Reminders; Notes support folders, tags, and checklists.
- Current phase runs locally in the browser (`localStorage` + sample data) with planned production persistence via Supabase (Postgres + row-level security + auth), Resend for email, and Vercel PWA hosting.

## Capabilities and Constraints

- **17 core modules:** Auth (sign up, login, email verification, password reset), Dashboard, Budget, Finances, Savings, Loans, Bills, Goals, Tasks, Digital Planner, Calendar, Reminders & Notifications, Notes, Health Tracker, Cycle Tracker, Spiritual, and Settings.
- **Privacy & sensitivity:** Per-user private data storage; Cycle Tracker is marked Private with a hide-module option; Spiritual module uses faith-neutral wording with customizable labels.
- **Data portability & customization:** Search, sorting, and filtering on lists; recurring tasks, transactions, bills, and reminders; light and dark mode; module on/off toggles; CSV/Excel/JSON export and backup.
- **Placeholder brand:** "Gabay" is currently a placeholder product name and may be swapped before public launch.

## Brand Commitments

- Placeholder name: **Gabay** (swappable).
- Calm, respectful, non-judgmental tone across sensitive modules (Cycle Tracker, Spiritual, Finances).
- Privacy commitment on auth and sensitive health surfaces: "Your data is private and encrypted."

## Evidence on Hand

- Implemented Next.js (App Router) + TypeScript + Tailwind CSS v4 codebase in `c:\React\gabay` with all 17 routes built and verified (`src/app/`), shared `AppShell`, and `localStorage` state in `src/lib/store.tsx`.
- Product handoff specification and Google Stitch screen definitions provided by the user.
- No live backend, external user testimonials, or production analytics yet (local prototype stage).

## Product Principles

- **Unified over fragmented:** Connect finances, productivity, health, and spiritual reflection in one consistent mental model.
- **Calm clarity:** Prioritize scanability, clear status indicators, and low-friction daily check-ins over clutter.
- **Respect privacy and sensitivity:** Keep sensitive health and spiritual spaces discreet, customizable, and under user control.
- **Work and life together, cleanly scoped:** Let users switch between Personal and Work contexts without maintaining separate accounts.

## Accessibility & Inclusion

- Responsive across desktop, tablet, and mobile viewports with keyboard-accessible controls, ARIA labels/roles on interactive tabs, dialogs, and navigation, and light/dark mode support.
