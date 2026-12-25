"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { signOut as authSignOut } from "next-auth/react";
import { ToastViewport } from "@/components/ToastViewport";
import {
  DATA_MODULES,
  HttpError,
  changedModules,
  extractModule,
  fetchAllModules,
  fetchMe,
  importModules,
  modulesToRaw,
  putModule,
  type DataModule,
  type SessionUser,
} from "./server-sync";
import { DEFAULT_DESIGN } from "./letter-design";
import { deletePhoto } from "./photos";
import type {
  AppNotification,
  AuthState,
  BillRecord,
  BudgetCategory,
  CalendarEvent,
  CycleState,
  GabayState,
  GoalItem,
  HealthEntry,
  HealthState,
  LoanItem,
  ModuleKey,
  NoteItem,
  LetterItem,
  LetterDesign,
  PlannerState,
  PlannerTab,
  ReminderItem,
  SavingsContribution,
  SavingsGoal,
  ScheduleBlock,
  SettingsState,
  SpiritualCustomization,
  SpiritualState,
  TaskItem,
  ToastMessage,
  Transaction,
} from "./types";
import {
  TODAY_ISO,
  escapeXml,
  formatCurrency,
  formatDisplayDate,
  hardNavigate,
  toCsvRow,
  THIS_MONTH,
  localTodayISO,
} from "./utils";

export const STORAGE_KEY = "gabay_app_state_v2";
export const LEGACY_STORAGE_KEY = "gabay_app_state_v1";

export const DEFAULT_STATE: GabayState = {
  version: 2,
  darkMode: false,
  budgets: [
    {
      id: "b1",
      name: "Groceries",
      group: "Essentials",
      icon: "shopping_basket",
      spent: 520,
      limit: 700,
      period: "Monthly",
      scope: "personal",
      colorClass: "bg-module-finance",
      badgeSoftClass: "bg-module-finance-soft",
      badgeTextClass: "text-on-module-finance-soft",
    },
    {
      id: "b2",
      name: "Dining out",
      group: "Lifestyle",
      icon: "restaurant",
      spent: 295,
      limit: 250,
      period: "Monthly",
      scope: "personal",
      colorClass: "bg-danger",
      badgeSoftClass: "bg-danger-soft",
      badgeTextClass: "text-on-danger-soft",
    },
    {
      id: "b3",
      name: "Housing & bills",
      group: "Fixed",
      icon: "home",
      spent: 680,
      limit: 800,
      period: "Monthly",
      scope: "personal",
      colorClass: "bg-light-primary dark:bg-dark-primary",
      badgeSoftClass: "bg-light-primary-container dark:bg-dark-primary-container",
      badgeTextClass: "text-light-on-primary-container dark:text-dark-on-primary-container",
    },
    {
      id: "b4",
      name: "Transport",
      group: "Commute",
      icon: "directions_car",
      spent: 165,
      limit: 300,
      period: "Monthly",
      scope: "work",
      colorClass: "bg-module-tasks",
      badgeSoftClass: "bg-module-tasks-soft",
      badgeTextClass: "text-on-module-tasks-soft",
    },
    {
      id: "b5",
      name: "Health & fitness",
      group: "Wellbeing",
      icon: "favorite",
      spent: 110,
      limit: 250,
      period: "Monthly",
      scope: "personal",
      colorClass: "bg-module-health",
      badgeSoftClass: "bg-module-health-soft",
      badgeTextClass: "text-on-module-health-soft",
    },
    {
      id: "b6",
      name: "Giving & community",
      group: "Spiritual",
      icon: "volunteer_activism",
      spent: 70,
      limit: 300,
      period: "Monthly",
      scope: "personal",
      colorClass: "bg-accent",
      badgeSoftClass: "bg-module-spiritual-soft",
      badgeTextClass: "text-on-module-spiritual-soft",
    },
    {
      id: "b7",
      name: "Work tools & software",
      group: "Work",
      icon: "laptop_mac",
      spent: 95,
      limit: 150,
      period: "Monthly",
      scope: "work",
      colorClass: "bg-module-tasks",
      badgeSoftClass: "bg-module-tasks-soft",
      badgeTextClass: "text-on-module-tasks-soft",
    },
  ],
  transactions: [
    {
      id: "tx1",
      date: "Dec 09",
      dateISO: "2026-12-09",
      description: "Organic Market Groceries",
      category: "Groceries",
      account: "Checking",
      type: "Expense",
      amount: 84.2,
      scope: "personal",
      recurring: false,
    },
    {
      id: "tx2",
      date: "Dec 05",
      dateISO: "2026-12-05",
      description: "Product Design Payroll",
      category: "Salary",
      account: "Checking",
      type: "Income",
      amount: 2425.0,
      scope: "work",
      recurring: true,
    },
    {
      id: "tx3",
      date: "Dec 04",
      dateISO: "2026-12-04",
      description: "Cloud Storage Subscription",
      category: "Utilities",
      account: "E-wallet",
      type: "Expense",
      amount: 9.99,
      scope: "work",
      recurring: true,
    },
  ],
  savingsGoals: [
    {
      id: "sg1",
      name: "Emergency fund",
      saved: 8400,
      target: 10000,
      deadline: "Mar 2027",
      deadlineISO: "2027-03-31",
    },
    {
      id: "sg2",
      name: "Kyoto spring trip",
      saved: 2150,
      target: 3500,
      deadline: "Apr 2027",
      deadlineISO: "2027-04-15",
    },
    {
      id: "sg3",
      name: "Studio laptop",
      saved: 920,
      target: 1200,
      deadline: "Jan 2027",
      deadlineISO: "2027-01-31",
    },
  ],
  savingsHistory: [
    {
      id: "c1",
      goalId: "sg1",
      goalName: "Emergency fund",
      date: "Dec 05",
      dateISO: "2026-12-05",
      amount: 400,
    },
    {
      id: "c2",
      goalId: "sg2",
      goalName: "Kyoto spring trip",
      date: "Dec 02",
      dateISO: "2026-12-02",
      amount: 250,
    },
    {
      id: "c3",
      goalId: "sg3",
      goalName: "Studio laptop",
      date: "Nov 28",
      dateISO: "2026-11-28",
      amount: 150,
    },
    {
      id: "c4",
      goalId: "sg1",
      goalName: "Emergency fund",
      date: "Nov 15",
      dateISO: "2026-11-15",
      amount: 400,
    },
  ],
  loans: [
    {
      id: "l1",
      lender: "Metrobank Auto",
      purpose: "Car Loan",
      total: 18000,
      remaining: 7200,
      interest: "4.5% APR",
      nextDue: "Dec 18",
      nextDueISO: "2026-12-18",
      status: "Due soon",
      schedule: [
        { id: "p1", dueDate: "Nov 18, 2026", dueDateISO: "2026-11-18", amount: 420, status: "Paid" },
        { id: "p2", dueDate: "Dec 18, 2026", dueDateISO: "2026-12-18", amount: 420, status: "Upcoming" },
        { id: "p3", dueDate: "Jan 18, 2027", dueDateISO: "2027-01-18", amount: 420, status: "Upcoming" },
      ],
    },
    {
      id: "l2",
      lender: "Union Education",
      purpose: "Master's Tuition",
      total: 9500,
      remaining: 2850,
      interest: "3.2% APR",
      nextDue: "Dec 28",
      nextDueISO: "2026-12-28",
      status: "Current",
      schedule: [
        { id: "p4", dueDate: "Nov 28, 2026", dueDateISO: "2026-11-28", amount: 265, status: "Paid" },
        { id: "p5", dueDate: "Dec 28, 2026", dueDateISO: "2026-12-28", amount: 265, status: "Upcoming" },
      ],
    },
  ],
  bills: [
    {
      id: "bl1",
      name: "Fiber Internet",
      amount: 65.0,
      dueDate: "Dec 12",
      dueDateISO: "2026-12-12",
      dayOfMonth: 12,
      status: "Due soon",
      recurring: true,
      scope: "personal",
    },
    {
      id: "bl2",
      name: "Electric Utility",
      amount: 118.4,
      dueDate: "Dec 15",
      dueDateISO: "2026-12-15",
      dayOfMonth: 15,
      status: "Due soon",
      recurring: true,
      scope: "personal",
    },
    {
      id: "bl3",
      name: "Water & Sanitation",
      amount: 28.5,
      dueDate: "Dec 08",
      dueDateISO: "2026-12-08",
      dayOfMonth: 8,
      status: "Overdue",
      recurring: true,
      scope: "personal",
    },
    {
      id: "bl4",
      name: "Cloud Storage",
      amount: 9.99,
      dueDate: "Dec 05",
      dueDateISO: "2026-12-05",
      dayOfMonth: 5,
      status: "Paid",
      recurring: true,
      scope: "work",
    },
    {
      id: "bl5",
      name: "Apartment Rent",
      amount: 680.0,
      dueDate: "Dec 01",
      dueDateISO: "2026-12-01",
      dayOfMonth: 1,
      status: "Paid",
      recurring: true,
      scope: "personal",
    },
  ],
  goals: [
    {
      id: "gl1",
      title: "Run 50 km this month",
      timeframe: "Monthly",
      category: "Health",
      scope: "personal",
      deadline: "Dec 31, 2026",
      deadlineISO: "2026-12-31",
      current: 34,
      target: 50,
      unit: "km",
      milestones: [
        { id: "m1", label: "Week 1: 12 km", done: true },
        { id: "m2", label: "Week 2: 12 km", done: true },
        { id: "m3", label: "Week 3: 13 km", done: false },
        { id: "m4", label: "Week 4: 13 km", done: false },
      ],
    },
    {
      id: "gl2",
      title: "Publish portfolio case study",
      timeframe: "Weekly",
      category: "Work",
      scope: "work",
      deadline: "Dec 14, 2026",
      deadlineISO: "2026-12-14",
      current: 4,
      target: 5,
      unit: "steps",
      milestones: [
        { id: "m5", label: "Draft narrative & problem statement", done: true },
        { id: "m6", label: "Export Stitch & Figma visuals", done: true },
        { id: "m7", label: "Deploy live preview", done: false },
      ],
    },
    {
      id: "gl3",
      title: "Read 24 books in 2026",
      timeframe: "Yearly",
      category: "Personal",
      scope: "personal",
      deadline: "Dec 31, 2026",
      deadlineISO: "2026-12-31",
      current: 22,
      target: 24,
      unit: "books",
      milestones: [
        { id: "m8", label: "Q1–Q3: 18 books", done: true },
        { id: "m9", label: "Oct–Nov: 4 books", done: true },
        { id: "m10", label: "December: 2 books", done: false },
      ],
    },
    {
      id: "gl4",
      title: "Evening gratitude & reflection",
      timeframe: "Daily",
      category: "Spiritual",
      scope: "personal",
      deadline: "Today 9:00 PM",
      deadlineISO: TODAY_ISO,
      current: 1,
      target: 2,
      unit: "steps",
      milestones: [
        { id: "m11", label: "Read daily reflection", done: true },
        { id: "m12", label: "Write 3 gratitude lines", done: false },
      ],
    },
  ],
  tasks: [
    {
      id: "tk1",
      title: "Finalize Q4 household budget",
      priority: "High",
      dueDate: "Today",
      dueDateISO: TODAY_ISO,
      category: "Finance",
      status: "To do",
      scope: "personal",
      notes: "Review utility bills and grocery cap before Sunday.",
      subtasks: [
        { id: "st1", text: "Check December electricity bill", done: true },
        { id: "st2", text: "Update dining out allowance", done: false },
      ],
    },
    {
      id: "tk2",
      title: "Pick up vitamin D refill",
      priority: "Medium",
      dueDate: "Today",
      dueDateISO: TODAY_ISO,
      category: "Health",
      status: "In progress",
      scope: "personal",
      recurring: true,
      notes: "Pharmacy near Makati Clinic.",
      subtasks: [],
    },
    {
      id: "tk3",
      title: "Send design system handoff notes",
      priority: "Medium",
      dueDate: "Dec 12",
      dueDateISO: "2026-12-12",
      category: "Work",
      status: "To do",
      scope: "work",
      notes: "Include Tailwind v4 token mapping.",
      subtasks: [{ id: "st3", text: "Verify dark mode contrast", done: false }],
    },
    {
      id: "tk4",
      title: "Morning walk & stretch",
      priority: "Low",
      dueDate: "Today",
      dueDateISO: TODAY_ISO,
      category: "Health",
      status: "Done",
      scope: "personal",
      recurring: true,
      notes: "30 minutes around the park.",
      subtasks: [],
    },
    {
      id: "tk5",
      title: "Review Q1 product roadmap",
      priority: "High",
      dueDate: "Today",
      dueDateISO: TODAY_ISO,
      category: "Work",
      status: "To do",
      scope: "work",
      notes: "Align milestones with engineering leads.",
      subtasks: [],
    },
  ],
  schedule: [
    {
      id: "sc1",
      time: "09:30 AM",
      title: "Product Design Sync",
      meta: "Work · 45 min",
      accentClass: "text-module-planner",
      bgClass: "bg-module-planner-soft/60",
      scope: "work",
    },
    {
      id: "sc2",
      time: "01:00 PM",
      title: "Dental Checkup",
      meta: "Health · Makati Clinic",
      accentClass: "text-module-health",
      bgClass: "bg-module-health-soft/60",
      scope: "personal",
    },
    {
      id: "sc3",
      time: "08:00 PM",
      title: "Evening Gratitude & Reading",
      meta: "Spiritual · 20 min",
      accentClass: "text-module-spiritual",
      bgClass: "bg-module-spiritual-soft/60",
      scope: "personal",
    },
  ],
  planner: {
    activeTab: "Daily",
    priorities: [
      { id: "pr1", text: "Finalize Q4 household budget", done: false, scope: "personal" },
      { id: "pr2", text: "Ship portfolio case study draft", done: true, scope: "work" },
      { id: "pr3", text: "Evening walk & hydration goal", done: false, scope: "personal" },
    ],
    habits: [
      { id: "hb1", label: "Morning reflection & reading", done: true },
      { id: "hb2", label: "8 glasses of water", done: false },
      { id: "hb3", label: "No screens after 10 PM", done: false },
    ],
    mood: "Calm",
    dailyNotes: "Keep the afternoon focused on one deep-work block before errands.",
  },
  calendarEvents: [
    {
      id: "ev1",
      title: "Product Design Sync",
      dateISO: "2026-12-10",
      time: "09:30 AM",
      category: "Work",
      repeat: "Weekly",
      scope: "work",
    },
    {
      id: "ev2",
      title: "Dental Checkup",
      dateISO: "2026-12-10",
      time: "01:00 PM",
      category: "Health",
      repeat: "None",
      scope: "personal",
    },
    {
      id: "ev3",
      title: "Community Circle Gathering",
      dateISO: "2026-12-13",
      time: "09:00 AM",
      category: "Spiritual",
      repeat: "Weekly",
      scope: "personal",
    },
  ],
  reminders: [
    {
      id: "r1",
      title: "Take Magnesium Glycinate",
      dateISO: TODAY_ISO,
      time: "21:00",
      displayTime: "Today · 9:00 PM",
      linkedTo: "Health",
      repeat: "Daily",
      notifyBy: "Push",
      group: "Today",
    },
    {
      id: "r2",
      title: "Pay Fiber Internet bill",
      dateISO: "2026-12-12",
      time: "09:00",
      displayTime: "Dec 12 · 9:00 AM",
      linkedTo: "Bills",
      repeat: "Monthly",
      notifyBy: "Email + Push",
      group: "Upcoming",
    },
    {
      id: "r3",
      title: "Dental Checkup at Makati Clinic",
      dateISO: TODAY_ISO,
      time: "13:00",
      displayTime: "Today · 1:00 PM",
      linkedTo: "Calendar",
      repeat: "None",
      notifyBy: "Push",
      group: "Completed",
    },
  ],
  letters: [],
  notes: [
    {
      id: "n1",
      title: "Kyoto Spring Itinerary",
      body: "Planning a calm 5-day spring trip around Kyoto and Uji. Focus on early morning temple walks before crowds arrive, local tea houses, and slow neighborhood strolls.",
      folder: "Travel",
      date: "Dec 09",
      dateISO: "2026-12-09",
      pinned: true,
      fontStyle: "Inter",
      textSize: "15px",
      checklist: [
        { id: "c1", text: "Reserve Shinkansen seats from Tokyo", done: true },
        { id: "c2", text: "Book ryokan stay near Higashiyama", done: false },
        { id: "c3", text: "Confirm matcha tasting in Uji", done: false },
      ],
    },
    {
      id: "n2",
      title: "Q1 Product Design Goals",
      body: "Design system tokens, accessibility audit, and component handoff checklist for the upcoming release.",
      folder: "Work",
      date: "Dec 07",
      dateISO: "2026-12-07",
      pinned: false,
      fontStyle: "Inter",
      textSize: "15px",
      checklist: [
        { id: "c4", text: "Audit contrast ratios in dark mode", done: true },
        { id: "c5", text: "Document spacing tokens", done: false },
      ],
    },
    {
      id: "n3",
      title: "Sunday Grocery Staples",
      body: "Oat milk, avocados, brown rice, salmon, mixed greens, and berries.",
      folder: "Personal",
      date: "Dec 04",
      dateISO: "2026-12-04",
      pinned: false,
      fontStyle: "Inter",
      textSize: "15px",
      checklist: [],
    },
  ],
  health: {
    waterGlasses: 6,
    waterGoal: 8,
    sleepHours: 7.7,
    sleepGoalHours: 8,
    exerciseMinutes: 42,
    exerciseSummary: "Brisk walk & stretch",
    weightKg: 61.4,
    weightDeltaLabel: "-0.3 kg vs last week",
    mood: "Calm",
    moodLoggedAt: "Logged 2:15 PM",
    medications: [
      { id: "m1", name: "Vitamin D3 (1000 IU)", time: "Taken 8:00 AM", taken: true },
      { id: "m2", name: "Omega-3 Fish Oil", time: "Taken 8:00 AM", taken: true },
      { id: "m3", name: "Magnesium Glycinate", time: "9:00 PM", taken: false },
    ],
    entries: [
      {
        id: "he1",
        dateISO: TODAY_ISO,
        sleepHours: 7.7,
        waterGlasses: 6,
        exerciseMinutes: 42,
        exerciseNote: "Brisk walk & stretch",
        weightKg: 61.4,
        mood: "Calm",
        notes: "Steady energy after morning walk.",
      },
    ],
  },
  cycle: {
    averageLengthDays: 28,
    periodLengthDays: 4,
    lastPeriodStartISO: "2026-12-02",
    selectedTags: ["Light flow"],
    savedToday: false,
    loggedDates: {
      "2026-12-02": ["Light flow"],
      "2026-12-03": ["Cramps"],
      "2026-12-10": ["Light flow"],
    },
    history: [
      { id: "ch1", startISO: "2026-12-02", endISO: "2026-12-05", label: "Dec 02 – Dec 05", lengthDays: 28 },
      { id: "ch2", startISO: "2026-11-04", endISO: "2026-11-08", label: "Nov 04 – Nov 08", lengthDays: 28 },
      { id: "ch3", startISO: "2026-10-07", endISO: "2026-10-10", label: "Oct 07 – Oct 10", lengthDays: 27 },
    ],
  },
  spiritual: {
    markedReadToday: false,
    readingDay: 14,
    readingTotalDays: 30,
    streaks: {
      practice: 14,
      reading: 14,
      meditation: 9,
      gatheringWeeks: 6,
    },
    prayers: [
      { id: "p1", text: "Guidance and clarity for Q1 team transition", answered: false },
      { id: "p2", text: "Healing and strength for Lola's recovery", answered: false },
      { id: "p3", text: "Smooth closing on family apartment lease", answered: true },
    ],
    gratitudeNote: "Grateful for unhurried mornings and a supportive team.",
    givingMonthTotal: 150,
    fastingWindow: "16:8 · 8:00 PM – 12:00 PM",
    gatheringSchedule: "Sun 9:00 AM",
  },
  spiritualConfig: {
    traditionPreset: "mindful",
    traditionLabel: "Mindful Reflection",
    reflectionBadge: "Daily reflection",
    reflectionSource: "Daily Wisdom · Quiet Consistency",
    reflectionQuote:
      "Let your steps be unhurried and your heart steady; wisdom grows in quiet consistency.",
    journalTitle: "Reflection & Gratitude Journal",
    practiceLabel: "Quiet Reflection",
    gatheringLabel: "Community Circle",
    givingLabel: "Generosity",
  },
  settings: {
    fontFamily: "Inter",
    theme: "teal",
    density: "Spacious",
    enabledModules: {
      finance: true,
      tasks: true,
      health: true,
      cycle: true,
      spiritual: true,
    },
    profile: {
      name: "Maya Santos",
      initials: "MS",
      email: "maya.santos@gabay.app",
      photo: "",
      phone: "",
      birthday: "",
      street: "",
      city: "",
      region: "",
      postalCode: "",
      country: "",
    },
    collapsedSidebarGroups: [],
  },
  auth: {
    isSignedIn: true,
    userEmail: "maya.santos@gabay.app",
    userName: "Maya Santos",
    pendingVerificationEmail: null,
  },
  widgetOrder: [
    "budget",
    "cashflow",
    "savings",
    "tasks",
    "schedule",
    "bills",
    "goals",
    "health",
    "spiritual",
  ],
  hiddenWidgets: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function normalizeAndMigrateState(raw: unknown): GabayState {
  if (!isRecord(raw)) {
    return DEFAULT_STATE;
  }

  const isV2 = raw.version === 2;

  const budgets: BudgetCategory[] = Array.isArray(raw.budgets)
    ? raw.budgets.filter(isRecord).map((b, idx) => ({
        id: asString(b.id, `b_mig_${idx}`),
        name: asString(b.name, "Category"),
        group: asString(b.group, "Essentials"),
        icon: asString(b.icon, "category"),
        spent: Math.max(0, asNumber(b.spent, 0)),
        limit: Math.max(1, asNumber(b.limit, 100)),
        period:
          b.period === "Daily" || b.period === "Weekly" || b.period === "Monthly" || b.period === "Yearly"
            ? b.period
            : "Monthly",
        scope: b.scope === "work" ? "work" : "personal",
        colorClass: asString(b.colorClass, "bg-module-finance"),
        badgeSoftClass: asString(b.badgeSoftClass, "bg-module-finance-soft"),
        badgeTextClass: asString(b.badgeTextClass, "text-on-module-finance-soft"),
      }))
    : DEFAULT_STATE.budgets;

  const transactions: Transaction[] = Array.isArray(raw.transactions)
    ? raw.transactions.filter(isRecord).map((tx, idx) => {
        const dateISO = asString(tx.dateISO, TODAY_ISO);
        return {
          id: asString(tx.id, `tx_mig_${idx}`),
          date: asString(tx.date, formatDisplayDate(dateISO)),
          dateISO,
          description: asString(tx.description, "Transaction"),
          category: asString(tx.category, "Other"),
          account: asString(tx.account, "Checking"),
          type: tx.type === "Income" ? "Income" : "Expense",
          amount: Math.max(0, asNumber(tx.amount, 0)),
          scope: tx.scope === "work" ? "work" : "personal",
          recurring: asBoolean(tx.recurring, false),
          archived: asBoolean(tx.archived, false),
        };
      })
    : DEFAULT_STATE.transactions;

  // "Spent" means this month, so it starts over when the month does.
  if (Array.isArray(raw.budgets)) {
    for (const b of budgets) {
      const name = b.name.trim().toLowerCase();
      const total = transactions
        .filter((tx) => isActiveMonthExpense(tx) && tx.category.trim().toLowerCase() === name)
        .reduce((sum, tx) => sum + tx.amount, 0);
      b.spent = Math.round(total * 100) / 100;
    }
  }

  const savingsGoals: SavingsGoal[] = Array.isArray(raw.savingsGoals)
    ? raw.savingsGoals.filter(isRecord).map((g, idx) => ({
        id: asString(g.id, `sg_mig_${idx}`),
        name: asString(g.name, "Savings goal"),
        saved: Math.max(0, asNumber(g.saved, 0)),
        target: Math.max(1, asNumber(g.target, 1000)),
        deadline: asString(g.deadline, "Dec 2027"),
        deadlineISO: asString(g.deadlineISO, "2027-12-31"),
      }))
    : DEFAULT_STATE.savingsGoals;

  const savingsHistory: SavingsContribution[] = Array.isArray(raw.savingsHistory)
    ? raw.savingsHistory.filter(isRecord).map((c, idx) => {
        const dateISO = asString(c.dateISO, TODAY_ISO);
        return {
          id: asString(c.id, `sc_mig_${idx}`),
          goalId: asString(c.goalId, savingsGoals[0]?.id ?? "sg1"),
          goalName: asString(c.goalName, "Savings goal"),
          date: asString(c.date, formatDisplayDate(dateISO)),
          dateISO,
          amount: Math.max(0, asNumber(c.amount, 0)),
        };
      })
    : DEFAULT_STATE.savingsHistory;

  const loans: LoanItem[] = Array.isArray(raw.loans)
    ? raw.loans.filter(isRecord).map((l, idx) => ({
        id: asString(l.id, `l_mig_${idx}`),
        lender: asString(l.lender, "Lender"),
        purpose: asString(l.purpose, "Loan"),
        total: Math.max(1, asNumber(l.total, 1000)),
        remaining: Math.max(0, asNumber(l.remaining, 0)),
        interest: asString(l.interest, "4.0% APR"),
        nextDue: asString(l.nextDue, "Dec 18"),
        nextDueISO: asString(l.nextDueISO, "2026-12-18"),
        status:
          l.status === "Due soon" || l.status === "Overdue" ? l.status : "Current",
        schedule: Array.isArray(l.schedule)
          ? l.schedule.filter(isRecord).map((row, rIdx) => ({
              id: asString(row.id, `lp_mig_${idx}_${rIdx}`),
              dueDate: asString(row.dueDate, "Dec 18, 2026"),
              dueDateISO: asString(row.dueDateISO, "2026-12-18"),
              amount: Math.max(0, asNumber(row.amount, 0)),
              status:
                row.status === "Paid" || row.status === "Overdue"
                  ? row.status
                  : "Upcoming",
            }))
          : [],
      }))
    : DEFAULT_STATE.loans;

  const rawBills = Array.isArray(raw.bills)
    ? raw.bills
    : Array.isArray(raw.upcomingBills)
    ? raw.upcomingBills
    : null;
  const bills: BillRecord[] = rawBills
    ? rawBills.filter(isRecord).map((b, idx) => {
        const dueDateISO = asString(b.dueDateISO, TODAY_ISO);
        const dayFromISO = Number(dueDateISO.split("-")[2]) || 10;
        return {
          id: asString(b.id, `bl_mig_${idx}`),
          name: asString(b.name, "Bill"),
          amount: Math.max(0, asNumber(b.amount, 0)),
          dueDate: asString(b.dueDate, formatDisplayDate(dueDateISO)),
          dueDateISO,
          dayOfMonth: asNumber(b.dayOfMonth, dayFromISO),
          status: b.status === "Paid" ? "Paid" : dueDateISO < TODAY_ISO ? "Overdue" : "Due soon",
          recurring: asBoolean(b.recurring, true),
          scope: b.scope === "work" ? "work" : "personal",
        };
      })
    : DEFAULT_STATE.bills;

  const goals: GoalItem[] = Array.isArray(raw.goals)
    ? raw.goals.filter(isRecord).map((g, idx) => ({
        id: asString(g.id, `gl_mig_${idx}`),
        title: asString(g.title, "Goal"),
        timeframe:
          g.timeframe === "Daily" ||
          g.timeframe === "Weekly" ||
          g.timeframe === "Monthly" ||
          g.timeframe === "Yearly"
            ? g.timeframe
            : "Monthly",
        category:
          g.category === "Work" ||
          g.category === "Personal" ||
          g.category === "Financial" ||
          g.category === "Health" ||
          g.category === "Spiritual"
            ? g.category
            : "Personal",
        scope: g.scope === "work" ? "work" : "personal",
        deadline: asString(g.deadline, "Dec 31, 2026"),
        deadlineISO: asString(g.deadlineISO, "2026-12-31"),
        current: typeof g.current === "number" ? g.current : undefined,
        target: typeof g.target === "number" ? g.target : undefined,
        unit: typeof g.unit === "string" ? g.unit : undefined,
        milestones: Array.isArray(g.milestones)
          ? g.milestones.filter(isRecord).map((m, mIdx) => ({
              id: asString(m.id, `gm_mig_${idx}_${mIdx}`),
              label: asString(m.label, "Milestone"),
              done: asBoolean(m.done, false),
            }))
          : [],
      }))
    : DEFAULT_STATE.goals;

  const tasks: TaskItem[] = Array.isArray(raw.tasks)
    ? raw.tasks.filter(isRecord).map((t, idx) => {
        if (isV2 && typeof t.status === "string") {
          const dueDateISO = asString(t.dueDateISO, TODAY_ISO);
          return {
            id: asString(t.id, `tk_mig_${idx}`),
            title: asString(t.title, "Task"),
            priority:
              t.priority === "High" || t.priority === "Low" ? t.priority : "Medium",
            // "Today" is relative, so it is worked out from the date each time.
            dueDate: dueDateISO === TODAY_ISO ? "Today" : formatDisplayDate(dueDateISO),
            dueDateISO,
            category: asString(t.category, "Personal"),
            status:
              t.status === "Done" || t.status === "In progress" ? t.status : "To do",
            scope: t.scope === "work" ? "work" : "personal",
            recurring: typeof t.recurring === "boolean" ? t.recurring : undefined,
            notes: asString(t.notes, ""),
            subtasks: Array.isArray(t.subtasks)
              ? t.subtasks.filter(isRecord).map((s, sIdx) => ({
                  id: asString(s.id, `st_mig_${idx}_${sIdx}`),
                  text: asString(s.text, "Subtask"),
                  done: asBoolean(s.done, false),
                }))
              : [],
          };
        }
        const completed = asBoolean(t.completed, false);
        const tag = asString(t.tag, "Personal");
        return {
          id: asString(t.id, `tk_v1_${idx}`),
          title: asString(t.title, "Task"),
          priority: t.tagVariant === "danger" ? "High" : "Medium",
          dueDate: "Today",
          dueDateISO: TODAY_ISO,
          category: tag,
          status: completed ? "Done" : "To do",
          scope: t.scope === "work" ? "work" : "personal",
          notes: "",
          subtasks: [],
        };
      })
    : DEFAULT_STATE.tasks;

  const schedule: ScheduleBlock[] = Array.isArray(raw.schedule)
    ? raw.schedule.filter(isRecord).map((s, idx) => ({
        id: asString(s.id, `sc_mig_${idx}`),
        time: asString(s.time, "09:00 AM"),
        title: asString(s.title, "Block"),
        meta: asString(s.meta, "Personal"),
        accentClass: asString(s.accentClass, "text-module-planner"),
        bgClass: asString(s.bgClass, "bg-module-planner-soft/60"),
        scope: s.scope === "work" ? "work" : "personal",
      }))
    : DEFAULT_STATE.schedule;

  const rawPlanner = isRecord(raw.planner) ? raw.planner : {};
  const planner: PlannerState = {
    activeTab:
      rawPlanner.activeTab === "Weekly" ||
      rawPlanner.activeTab === "Monthly" ||
      rawPlanner.activeTab === "Yearly"
        ? rawPlanner.activeTab
        : DEFAULT_STATE.planner.activeTab,
    priorities: Array.isArray(rawPlanner.priorities)
      ? rawPlanner.priorities.filter(isRecord).map((p, idx) => ({
          id: asString(p.id, `pr_mig_${idx}`),
          text: asString(p.text, "Priority"),
          done: asBoolean(p.done, false),
          scope: p.scope === "work" ? "work" : "personal",
        }))
      : DEFAULT_STATE.planner.priorities,
    habits: Array.isArray(rawPlanner.habits)
      ? rawPlanner.habits.filter(isRecord).map((h, idx) => ({
          id: asString(h.id, `hb_mig_${idx}`),
          label: asString(h.label, "Habit"),
          done: asBoolean(h.done, false),
        }))
      : DEFAULT_STATE.planner.habits,
    mood: asString(rawPlanner.mood, DEFAULT_STATE.planner.mood),
    dailyNotes: asString(rawPlanner.dailyNotes, DEFAULT_STATE.planner.dailyNotes),
  };

  const calendarEvents: CalendarEvent[] = Array.isArray(raw.calendarEvents)
    ? raw.calendarEvents.filter(isRecord).map((ev, idx) => ({
        id: asString(ev.id, `ev_mig_${idx}`),
        title: asString(ev.title, "Event"),
        dateISO: asString(ev.dateISO, TODAY_ISO),
        time: asString(ev.time, "10:00 AM"),
        category:
          ev.category === "Work" ||
          ev.category === "Finance" ||
          ev.category === "Health" ||
          ev.category === "Spiritual"
            ? ev.category
            : "Personal",
        repeat:
          ev.repeat === "Daily" ||
          ev.repeat === "Weekly" ||
          ev.repeat === "Monthly" ||
          ev.repeat === "Yearly"
            ? ev.repeat
            : "None",
        scope: ev.scope === "work" ? "work" : "personal",
      }))
    : DEFAULT_STATE.calendarEvents;

  const reminders: ReminderItem[] = Array.isArray(raw.reminders)
    ? raw.reminders.filter(isRecord).map((r, idx) => ({
        id: asString(r.id, `r_mig_${idx}`),
        title: asString(r.title, "Reminder"),
        dateISO: asString(r.dateISO, TODAY_ISO),
        time: asString(r.time, "09:00"),
        displayTime: asString(r.displayTime, "Today · 9:00 AM"),
        linkedTo:
          r.linkedTo === "Bills" ||
          r.linkedTo === "Goals" ||
          r.linkedTo === "Calendar" ||
          r.linkedTo === "Health"
            ? r.linkedTo
            : "Tasks",
        repeat: asString(r.repeat, "None"),
        notifyBy:
          r.notifyBy === "Email" || r.notifyBy === "Email + Push"
            ? r.notifyBy
            : "Push",
        group:
          r.group === "Completed"
            ? "Completed"
            : asString(r.dateISO, TODAY_ISO) > TODAY_ISO
              ? "Upcoming"
              : "Today",
      }))
    : DEFAULT_STATE.reminders;

  const notes: NoteItem[] = Array.isArray(raw.notes)
    ? raw.notes.filter(isRecord).map((n, idx) => {
        const dateISO = asString(n.dateISO, TODAY_ISO);
        return {
          id: asString(n.id, `n_mig_${idx}`),
          title: asString(n.title, "Untitled note"),
          body: asString(n.body, ""),
          folder: asString(n.folder, "Personal"),
          date: asString(n.date, formatDisplayDate(dateISO)),
          dateISO,
          pinned: asBoolean(n.pinned, false),
          archived: asBoolean(n.archived, false),
          fontStyle:
            n.fontStyle === "Serif" || n.fontStyle === "Mono" ? n.fontStyle : "Inter",
          textSize:
            n.textSize === "18px" || n.textSize === "22px" ? n.textSize : "15px",
          checklist: Array.isArray(n.checklist)
            ? n.checklist.filter(isRecord).map((c, cIdx) => ({
                id: asString(c.id, `nc_mig_${idx}_${cIdx}`),
                text: asString(c.text, "Item"),
                done: asBoolean(c.done, false),
              }))
            : [],
        };
      })
    : DEFAULT_STATE.notes;

  const letters: LetterItem[] = Array.isArray(raw.letters)
    ? raw.letters.filter(isRecord).map((l, idx) => ({
        id: asString(l.id, `lt_mig_${idx}`),
        month: asString(l.month, ""),
        to: asString(l.to, ""),
        title: asString(l.title, ""),
        body: asString(l.body, ""),
        signoff: asString(l.signoff, ""),
        given: asBoolean(l.given, false),
        design: { ...DEFAULT_DESIGN, ...(isRecord(l.design) ? (l.design as Partial<LetterDesign>) : {}) },
        photos: Array.isArray(l.photos)
          ? l.photos.filter(isRecord).map((p) => ({ id: asString(p.id, ""), caption: asString(p.caption, "") })).filter((p) => p.id)
          : [],
      }))
    : [];

  const rawHealth = isRecord(raw.health) ? raw.health : {};
  const v1Water = typeof raw.waterGlasses === "number" ? raw.waterGlasses : undefined;
  const health: HealthState = {
    ...DEFAULT_STATE.health,
    waterGlasses: asNumber(
      rawHealth.waterGlasses,
      v1Water ?? DEFAULT_STATE.health.waterGlasses
    ),
    waterGoal: asNumber(rawHealth.waterGoal, DEFAULT_STATE.health.waterGoal),
    sleepHours: asNumber(rawHealth.sleepHours, DEFAULT_STATE.health.sleepHours),
    sleepGoalHours: asNumber(
      rawHealth.sleepGoalHours,
      DEFAULT_STATE.health.sleepGoalHours
    ),
    exerciseMinutes: asNumber(
      rawHealth.exerciseMinutes,
      DEFAULT_STATE.health.exerciseMinutes
    ),
    exerciseSummary: asString(
      rawHealth.exerciseSummary,
      DEFAULT_STATE.health.exerciseSummary
    ),
    weightKg: asNumber(rawHealth.weightKg, DEFAULT_STATE.health.weightKg),
    weightDeltaLabel: asString(
      rawHealth.weightDeltaLabel,
      DEFAULT_STATE.health.weightDeltaLabel
    ),
    mood: asString(rawHealth.mood, DEFAULT_STATE.health.mood),
    moodLoggedAt: asString(
      rawHealth.moodLoggedAt,
      DEFAULT_STATE.health.moodLoggedAt
    ),
    medications: Array.isArray(rawHealth.medications)
      ? rawHealth.medications.filter(isRecord).map((m, idx) => ({
          id: asString(m.id, `med_mig_${idx}`),
          name: asString(m.name, "Medication"),
          time: asString(m.time, "8:00 AM"),
          taken: asBoolean(m.taken, false),
        }))
      : DEFAULT_STATE.health.medications,
    entries: Array.isArray(rawHealth.entries)
      ? rawHealth.entries.filter(isRecord).map((e, idx) => ({
          id: asString(e.id, `he_mig_${idx}`),
          dateISO: asString(e.dateISO, TODAY_ISO),
          sleepHours: asNumber(e.sleepHours, 7.5),
          waterGlasses: asNumber(e.waterGlasses, 6),
          exerciseMinutes: asNumber(e.exerciseMinutes, 30),
          exerciseNote: asString(e.exerciseNote, ""),
          weightKg: asNumber(e.weightKg, 61.4),
          mood: asString(e.mood, "Calm"),
          notes: asString(e.notes, ""),
        }))
      : DEFAULT_STATE.health.entries,
  };

  const rawCycle = isRecord(raw.cycle) ? raw.cycle : {};
  const loggedDates: Record<string, string[]> = {};
  if (isRecord(rawCycle.loggedDates)) {
    for (const [k, v] of Object.entries(rawCycle.loggedDates)) {
      if (Array.isArray(v)) {
        loggedDates[k] = v.filter((item): item is string => typeof item === "string");
      }
    }
  }
  const cycle: CycleState = {
    averageLengthDays: Math.max(
      20,
      asNumber(rawCycle.averageLengthDays, DEFAULT_STATE.cycle.averageLengthDays)
    ),
    periodLengthDays: Math.max(
      1,
      asNumber(rawCycle.periodLengthDays, DEFAULT_STATE.cycle.periodLengthDays)
    ),
    lastPeriodStartISO: asString(
      rawCycle.lastPeriodStartISO,
      DEFAULT_STATE.cycle.lastPeriodStartISO
    ),
    selectedTags: Array.isArray(rawCycle.selectedTags)
      ? rawCycle.selectedTags.filter((s): s is string => typeof s === "string")
      : DEFAULT_STATE.cycle.selectedTags,
    savedToday: asBoolean(rawCycle.savedToday, DEFAULT_STATE.cycle.savedToday),
    loggedDates:
      Object.keys(loggedDates).length > 0
        ? loggedDates
        : DEFAULT_STATE.cycle.loggedDates,
    history: Array.isArray(rawCycle.history)
      ? rawCycle.history.filter(isRecord).map((h, idx) => ({
          id: asString(h.id, `ch_mig_${idx}`),
          startISO: asString(h.startISO, "2026-12-02"),
          endISO: asString(h.endISO, "2026-12-05"),
          label: asString(h.label, "Dec 02 – Dec 05"),
          lengthDays: asNumber(h.lengthDays, 28),
        }))
      : DEFAULT_STATE.cycle.history,
  };

  const rawSpiritual = isRecord(raw.spiritual) ? raw.spiritual : {};
  const rawStreaks = isRecord(rawSpiritual.streaks) ? rawSpiritual.streaks : {};
  const spiritual: SpiritualState = {
    markedReadToday: asBoolean(
      rawSpiritual.markedReadToday,
      DEFAULT_STATE.spiritual.markedReadToday
    ),
    readingDay: asNumber(rawSpiritual.readingDay, DEFAULT_STATE.spiritual.readingDay),
    readingTotalDays: asNumber(
      rawSpiritual.readingTotalDays,
      DEFAULT_STATE.spiritual.readingTotalDays
    ),
    streaks: {
      practice: asNumber(rawStreaks.practice, DEFAULT_STATE.spiritual.streaks.practice),
      reading: asNumber(rawStreaks.reading, DEFAULT_STATE.spiritual.streaks.reading),
      meditation: asNumber(
        rawStreaks.meditation,
        DEFAULT_STATE.spiritual.streaks.meditation
      ),
      gatheringWeeks: asNumber(
        rawStreaks.gatheringWeeks,
        DEFAULT_STATE.spiritual.streaks.gatheringWeeks
      ),
    },
    prayers: Array.isArray(rawSpiritual.prayers)
      ? rawSpiritual.prayers.filter(isRecord).map((p, idx) => ({
          id: asString(p.id, `pr_sp_${idx}`),
          text: asString(p.text, "Reflection"),
          answered: asBoolean(p.answered, false),
        }))
      : DEFAULT_STATE.spiritual.prayers,
    gratitudeNote: asString(
      rawSpiritual.gratitudeNote,
      DEFAULT_STATE.spiritual.gratitudeNote
    ),
    givingMonthTotal: asNumber(
      rawSpiritual.givingMonthTotal,
      DEFAULT_STATE.spiritual.givingMonthTotal
    ),
    fastingWindow: asString(
      rawSpiritual.fastingWindow,
      DEFAULT_STATE.spiritual.fastingWindow
    ),
    gatheringSchedule: asString(
      rawSpiritual.gatheringSchedule,
      DEFAULT_STATE.spiritual.gatheringSchedule
    ),
  };

  const rawSpiritualCfg = isRecord(raw.spiritualConfig) ? raw.spiritualConfig : {};
  const spiritualConfig: SpiritualCustomization = {
    traditionPreset:
      rawSpiritualCfg.traditionPreset === "christian" ||
      rawSpiritualCfg.traditionPreset === "islamic" ||
      rawSpiritualCfg.traditionPreset === "buddhist" ||
      rawSpiritualCfg.traditionPreset === "custom"
        ? rawSpiritualCfg.traditionPreset
        : "mindful",
    traditionLabel: asString(
      rawSpiritualCfg.traditionLabel,
      DEFAULT_STATE.spiritualConfig.traditionLabel
    ),
    reflectionBadge: asString(
      rawSpiritualCfg.reflectionBadge,
      DEFAULT_STATE.spiritualConfig.reflectionBadge
    ),
    reflectionSource: asString(
      rawSpiritualCfg.reflectionSource,
      DEFAULT_STATE.spiritualConfig.reflectionSource
    ),
    reflectionQuote: asString(
      rawSpiritualCfg.reflectionQuote,
      DEFAULT_STATE.spiritualConfig.reflectionQuote
    ),
    journalTitle: asString(
      rawSpiritualCfg.journalTitle,
      DEFAULT_STATE.spiritualConfig.journalTitle
    ),
    practiceLabel: asString(
      rawSpiritualCfg.practiceLabel,
      DEFAULT_STATE.spiritualConfig.practiceLabel
    ),
    gatheringLabel: asString(
      rawSpiritualCfg.gatheringLabel,
      DEFAULT_STATE.spiritualConfig.gatheringLabel
    ),
    givingLabel: asString(
      rawSpiritualCfg.givingLabel,
      DEFAULT_STATE.spiritualConfig.givingLabel
    ),
  };

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const rawModules = isRecord(rawSettings.enabledModules)
    ? rawSettings.enabledModules
    : {};
  const rawProfile = isRecord(rawSettings.profile) ? rawSettings.profile : {};
  const settings: SettingsState = {
    fontFamily:
      rawSettings.fontFamily === "Plus Jakarta Sans" ||
      rawSettings.fontFamily === "Spline Sans Mono"
        ? rawSettings.fontFamily
        : "Inter",
    theme:
      rawSettings.theme === "blue" ||
      rawSettings.theme === "purple" ||
      rawSettings.theme === "red" ||
      rawSettings.theme === "orange"
        ? rawSettings.theme
        : "teal",
    density: rawSettings.density === "Compact" ? "Compact" : "Spacious",
    enabledModules: {
      finance: asBoolean(rawModules.finance, true),
      tasks: asBoolean(rawModules.tasks, true),
      health: asBoolean(rawModules.health, true),
      cycle: asBoolean(rawModules.cycle, true),
      spiritual: asBoolean(rawModules.spiritual, true),
    },
    profile: {
      name: asString(rawProfile.name, DEFAULT_STATE.settings.profile.name),
      initials: asString(
        rawProfile.initials,
        computeInitials(asString(rawProfile.name, DEFAULT_STATE.settings.profile.name))
      ),
      email: asString(rawProfile.email, DEFAULT_STATE.settings.profile.email),
      photo: asString(rawProfile.photo, ""),
      phone: asString(rawProfile.phone, ""),
      birthday: asString(rawProfile.birthday, ""),
      street: asString(rawProfile.street, ""),
      city: asString(rawProfile.city, ""),
      region: asString(rawProfile.region, ""),
      postalCode: asString(rawProfile.postalCode, ""),
      country: asString(rawProfile.country, ""),
    },
    collapsedSidebarGroups: Array.isArray(rawSettings.collapsedSidebarGroups)
      ? rawSettings.collapsedSidebarGroups.filter(
          (g): g is string => typeof g === "string"
        )
      : [],
  };

  const rawAuth = isRecord(raw.auth) ? raw.auth : {};
  const auth: AuthState = {
    isSignedIn: asBoolean(rawAuth.isSignedIn, DEFAULT_STATE.auth.isSignedIn),
    userEmail: asString(rawAuth.userEmail, DEFAULT_STATE.auth.userEmail),
    userName: asString(rawAuth.userName, DEFAULT_STATE.auth.userName),
    pendingVerificationEmail:
      typeof rawAuth.pendingVerificationEmail === "string"
        ? rawAuth.pendingVerificationEmail
        : null,
  };

  const widgetOrder = Array.isArray(raw.widgetOrder)
    ? raw.widgetOrder.filter((w): w is string => typeof w === "string")
    : DEFAULT_STATE.widgetOrder;
  const normalizedWidgetOrder =
    widgetOrder.length > 0 ? widgetOrder : DEFAULT_STATE.widgetOrder;

  const hiddenWidgets = Array.isArray(raw.hiddenWidgets)
    ? raw.hiddenWidgets.filter((w): w is string => typeof w === "string")
    : DEFAULT_STATE.hiddenWidgets;

  return {
    version: 2,
    darkMode: asBoolean(raw.darkMode, DEFAULT_STATE.darkMode),
    budgets,
    transactions,
    savingsGoals,
    savingsHistory,
    loans,
    bills,
    goals,
    tasks,
    schedule,
    planner,
    calendarEvents,
    reminders,
    notes,
    letters,
    health,
    cycle,
    spiritual,
    spiritualConfig,
    settings,
    auth,
    widgetOrder: normalizedWidgetOrder,
    hiddenWidgets,
  };
}

// Module-level external store for React 19 useSyncExternalStore compliance
/** A brand-new account: every list is empty, scalars sit at neutral values. */
export function createEmptyState(name: string, email: string): GabayState {
  const d = DEFAULT_STATE;
  return {
    ...d,
    budgets: [],
    transactions: [],
    savingsGoals: [],
    savingsHistory: [],
    loans: [],
    bills: [],
    goals: [],
    tasks: [],
    schedule: [],
    calendarEvents: [],
    reminders: [],
    notes: [],
    letters: [],
    planner: { ...d.planner, priorities: [], habits: [], mood: "", dailyNotes: "" },
    health: {
      ...d.health,
      waterGlasses: 0,
      sleepHours: 0,
      exerciseMinutes: 0,
      exerciseSummary: "",
      weightKg: 0,
      weightDeltaLabel: "",
      mood: "",
      moodLoggedAt: "",
      medications: [],
      entries: [],
    },
    cycle: { ...d.cycle, lastPeriodStartISO: "", selectedTags: [], savedToday: false, loggedDates: {}, history: [] },
    spiritual: {
      ...d.spiritual,
      markedReadToday: false,
      streaks: { practice: 0, reading: 0, meditation: 0, gatheringWeeks: 0 },
      prayers: [],
      gratitudeNote: "",
      givingMonthTotal: 0,
      fastingWindow: "",
      gatheringSchedule: "",
    },
    settings: {
      ...d.settings,
      profile: {
        ...d.settings.profile,
        name,
        initials: computeInitials(name),
        email,
        photo: "",
        phone: "",
        birthday: "",
        street: "",
        city: "",
        region: "",
        postalCode: "",
        country: "",
      },
    },
    auth: { isSignedIn: false, userEmail: email, userName: name, pendingVerificationEmail: null },
  };
}

// Module-level external store for React 19 useSyncExternalStore compliance.
// Data lives on the server per account; this holds the in-memory copy and pushes
// changes back (see the sync engine below). Nothing sensitive is kept in localStorage.
const EMPTY_STATE: GabayState = createEmptyState("", "");
let currentState: GabayState = EMPTY_STATE;
let serverMode = false;

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): GabayState {
  return EMPTY_STATE;
}

function getSnapshot(): GabayState {
  return currentState;
}

function notifyListeners() {
  for (const listener of listeners) listener();
}

// Only non-sensitive display preferences are cached locally, so the page can pick
// the right theme before the account's data has loaded.
const PREFS_KEY = "gabay_prefs";
function cachePrefs(state: GabayState) {
  try {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        darkMode: state.darkMode,
        theme: state.settings.theme,
        density: state.settings.density,
        fontFamily: state.settings.fontFamily,
      })
    );
  } catch {
    // preferences are a nicety; ignore
  }
}

/** The pre-account, browser-only data, if any, offered for one-time import. */
function readLegacyState(): GabayState | null {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
    return raw ? normalizeAndMigrateState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
function clearLegacyState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // ignore
  }
}

// ---- Sync engine -------------------------------------------------------------
export type SyncStatus = "idle" | "saving" | "offline";

const revisions: Partial<Record<DataModule, number>> = {};
const dirtyModules = new Set<DataModule>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
let retryDelay = 4000;
const engineHooks: {
  onStatus: (status: SyncStatus) => void;
  onNotice: (message: string, variant: ToastMessage["variant"]) => void;
  onAuthLost: () => void;
} = {
  onStatus: () => {},
  onNotice: () => {},
  onAuthLost: () => {},
};

function scheduleFlush(delay = 700) {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushDirty();
  }, delay);
}

function replaceModuleFromServer(name: DataModule, data: unknown) {
  const current: Record<string, unknown> = {};
  for (const m of DATA_MODULES) current[m] = extractModule(currentState, m);
  current[name] = data;
  const next = normalizeAndMigrateState({ version: 2, ...modulesToRaw(current) });
  currentState = { ...next, auth: currentState.auth };
  cachePrefs(currentState);
  notifyListeners();
}

async function adoptServerModule(name: DataModule) {
  const modules = await fetchAllModules();
  const doc = modules[name];
  if (!doc) return;
  revisions[name] = doc.revision;
  replaceModuleFromServer(name, doc.data);
  engineHooks.onNotice(`Your ${name} changed on another device, so the latest copy was loaded.`, "warning");
}

async function flushDirty(): Promise<void> {
  if (flushing || !serverMode) return;
  flushing = true;
  engineHooks.onStatus("saving");
  try {
    while (dirtyModules.size > 0) {
      const name = dirtyModules.values().next().value as DataModule;
      dirtyModules.delete(name);
      try {
        revisions[name] = await putModule(name, extractModule(currentState, name), revisions[name] ?? 0);
        retryDelay = 4000;
      } catch (err) {
        if (err instanceof HttpError) {
          if (err.status === 401) {
            dirtyModules.clear();
            engineHooks.onAuthLost();
            return;
          }
          if (err.status === 409) {
            await adoptServerModule(name);
            continue;
          }
          if (err.status === 429) {
            dirtyModules.add(name);
            engineHooks.onStatus("offline");
            scheduleFlush((err.retryAfter ?? 5) * 1000);
            return;
          }
          engineHooks.onNotice(`Couldn't save your ${name}: ${err.message}`, "error");
          continue;
        }
        // Network failure: keep the change and retry with backoff.
        dirtyModules.add(name);
        engineHooks.onStatus("offline");
        retryDelay = Math.min(retryDelay * 2, 60_000);
        scheduleFlush(retryDelay);
        return;
      }
    }
    engineHooks.onStatus("idle");
  } finally {
    flushing = false;
  }
  if (dirtyModules.size > 0) scheduleFlush();
}

function writeStoreState(updater: (prev: GabayState) => GabayState): {
  ok: boolean;
  quotaError: boolean;
} {
  const prev = getSnapshot();
  const next = updater(prev);
  if (next === prev) {
    return { ok: true, quotaError: false };
  }
  currentState = next;
  if (typeof window !== "undefined") {
    cachePrefs(next);
    if (serverMode) {
      for (const name of changedModules(prev, next)) dirtyModules.add(name);
      if (dirtyModules.size > 0) scheduleFlush();
    }
  }
  notifyListeners();
  return { ok: true, quotaError: false };
}

function isActiveMonthExpense(tx: Transaction): boolean {
  return (
    !tx.archived &&
    tx.type === "Expense" &&
    typeof tx.dateISO === "string" &&
    tx.dateISO.startsWith(THIS_MONTH)
  );
}

function applyBudgetSpentDelta(
  budgets: BudgetCategory[],
  categoryName: string,
  delta: number
): BudgetCategory[] {
  if (delta === 0) return budgets;
  const target = categoryName.trim().toLowerCase();
  return budgets.map((b) => {
    if (b.name.trim().toLowerCase() !== target) return b;
    const nextSpent = Math.max(0, Math.round((b.spent + delta) * 100) / 100);
    return { ...b, spent: nextSpent };
  });
}

function nextId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export interface GabayContextValue {
  state: GabayState;
  toasts: ToastMessage[];
  notifications: AppNotification[];
  showToast: (toast: Omit<ToastMessage, "id"> & { id?: string }) => string;
  dismissToast: (id: string) => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;

  // Theme & Layout
  toggleDarkMode: () => void;
  setDarkMode: (dark: boolean) => void;
  updateSettings: (
    patch: Partial<SettingsState> & {
      profile?: Partial<SettingsState["profile"]>;
    }
  ) => void;
  toggleModule: (key: ModuleKey, enabled?: boolean) => void;
  toggleSidebarGroup: (groupTitle: string) => void;
  toggleWidgetVisibility: (widgetId: string) => void;
  moveWidget: (widgetId: string, direction: "up" | "down") => void;

  // Finances & Budget
  addBudget: (budget: Omit<BudgetCategory, "id">) => void;
  addTransaction: (tx: Omit<Transaction, "id">) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  duplicateTransaction: (id: string) => void;
  archiveTransaction: (id: string) => void;
  deleteTransaction: (id: string) => void;
  restoreTransaction: (tx: Transaction, index: number, toastId?: string) => void;

  // Savings
  addSavingsGoal: (goal: Omit<SavingsGoal, "id">) => void;
  addSavingsContribution: (goalId: string, amount: number) => void;

  // Loans
  markLoanPaymentPaid: (loanId: string, paymentId: string) => void;

  // Bills
  addBill: (bill: Omit<BillRecord, "id">) => void;
  markBillPaid: (id: string) => void;
  toggleBillPaid: (id: string) => void;

  // Goals
  addGoal: (goal: Omit<GoalItem, "id">) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;

  // Tasks
  addTask: (task: Omit<TaskItem, "id">) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  toggleTaskStatus: (id: string) => void;
  toggleTask: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteTask: (id: string) => void;

  // Planner
  setPlannerTab: (tab: PlannerTab) => void;
  togglePriority: (id: string) => void;
  toggleHabit: (id: string) => void;
  setPlannerMood: (mood: string) => void;
  setDailyNotes: (text: string) => void;

  // Calendar
  addCalendarEvent: (ev: Omit<CalendarEvent, "id">) => void;
  deleteCalendarEvent: (id: string) => void;

  // Reminders
  addReminder: (rem: Omit<ReminderItem, "id">) => void;
  toggleReminderComplete: (id: string) => void;

  // Notes
  createNote: (folder?: string) => string;
  updateNote: (id: string, patch: Partial<NoteItem>) => void;
  toggleNotePin: (id: string) => void;
  archiveNote: (id: string) => void;
  toggleNoteChecklist: (noteId: string, itemId: string) => void;
  addNoteChecklistItem: (noteId: string, text: string) => void;
  deleteNoteChecklistItem: (noteId: string, itemId: string) => void;

  // Letters
  createLetter: (month: string) => string;
  updateLetter: (id: string, patch: Partial<LetterItem>) => void;
  addLetterPhoto: (id: string, photo: LetterItem["photos"][number]) => void;
  deleteLetter: (id: string) => void;

  // Health
  incrementWater: () => void;
  logHealthEntry: (entry: Omit<HealthEntry, "id">) => void;
  toggleMedication: (id: string) => void;

  // Cycle
  toggleCycleTag: (tag: string) => void;
  saveCycleTodayLog: () => void;
  setCycleHidden: (hidden: boolean) => void;

  // Spiritual
  toggleSpiritualRead: () => void;
  addPrayer: (text: string) => void;
  togglePrayerAnswered: (id: string) => void;
  updateSpiritualConfig: (patch: Partial<SpiritualCustomization>) => void;

  // Account session and sync
  session: { status: "loading" | "anonymous" | "ready" | "error"; user: SessionUser | null };
  syncStatus: SyncStatus;
  importOffer: boolean;
  acceptImport: () => Promise<void>;
  declineImport: () => void;
  signOutUser: () => Promise<void>;
  /** Re-reads the signed-in user (e.g. after turning two-factor on). */
  refreshSession: () => Promise<void>;

  // Export & Reset
  exportJson: () => void;
  exportCsv: () => void;
  exportExcel: () => void;
  resetWorkspace: () => void;
}

const GabayContext = createContext<GabayContextValue | null>(null);

export function GabayProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<string[]>([]);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Sync DOM attributes only — zero setState inside useEffect
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", state.darkMode);
    root.dataset.density = state.settings.density;
    root.dataset.font = state.settings.fontFamily;
    root.dataset.theme = state.settings.theme;
  }, [state.darkMode, state.settings.density, state.settings.fontFamily, state.settings.theme]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existing = toastTimersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, "id"> & { id?: string }) => {
      const id = toast.id ?? nextId("toast");
      const entry: ToastMessage = { ...toast, id };
      setToasts((prev) => [...prev.filter((t) => t.id !== id), entry]);
      const duration = toast.actionLabel ? 6500 : 4500;
      const existing = toastTimersRef.current.get(id);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      toastTimersRef.current.set(id, timer);
      return id;
    },
    []
  );

  const commit = useCallback(
    (updater: (prev: GabayState) => GabayState, toastMessage?: string) => {
      writeStoreState(updater);
      if (toastMessage) showToast({ message: toastMessage, variant: "success" });
    },
    [showToast]
  );

  // ---- Account session, loading and syncing ------------------------------
  const [session, setSession] = useState<GabayContextValue["session"]>({ status: "loading", user: null });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [importOffer, setImportOffer] = useState(false);

  useEffect(() => {
    engineHooks.onStatus = setSyncStatus;
    engineHooks.onNotice = (message, variant) => showToast({ message, variant });
    engineHooks.onAuthLost = () => {
      serverMode = false;
      hardNavigate("/auth");
    };
    return () => {
      engineHooks.onStatus = () => {};
      engineHooks.onNotice = () => {};
      engineHooks.onAuthLost = () => {};
    };
  }, [showToast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const user = await fetchMe();
        if (cancelled) return;
        if (!user) {
          setSession({ status: "anonymous", user: null });
          return;
        }
        const docs = await fetchAllModules();
        if (cancelled) return;
        const base = createEmptyState(user.name, user.email);
        const stored: Record<string, unknown> = {};
        for (const [name, doc] of Object.entries(docs)) {
          stored[name] = doc.data;
          revisions[name as DataModule] = doc.revision;
        }
        const baseModules: Record<string, unknown> = {};
        for (const m of DATA_MODULES) baseModules[m] = extractModule(base, m);
        const next = normalizeAndMigrateState({ version: 2, ...modulesToRaw({ ...baseModules, ...stored }) });
        serverMode = true;
        currentState = {
          ...next,
          auth: { isSignedIn: true, userEmail: user.email, userName: user.name, pendingVerificationEmail: null },
        };
        cachePrefs(currentState);
        notifyListeners();
        setSession({ status: "ready", user });
        if (Object.keys(docs).length === 0 && readLegacyState()) setImportOffer(true);
      } catch {
        if (!cancelled) setSession({ status: "error", user: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Push pending changes as soon as the tab is hidden or closed.
  useEffect(() => {
    const flushNow = () => {
      if (document.visibilityState === "hidden" && dirtyModules.size > 0) void flushDirty();
      // Left open overnight: start again so "today" is right, once everything is saved.
      else if (document.visibilityState === "visible" && localTodayISO() !== TODAY_ISO && dirtyModules.size === 0) {
        window.location.reload();
      }
    };
    document.addEventListener("visibilitychange", flushNow);
    window.addEventListener("pagehide", flushNow);
    return () => {
      document.removeEventListener("visibilitychange", flushNow);
      window.removeEventListener("pagehide", flushNow);
    };
  }, []);

  const acceptImport = useCallback(async () => {
    const legacy = readLegacyState();
    if (!legacy) {
      setImportOffer(false);
      return;
    }
    try {
      const modules: Record<string, unknown> = {};
      for (const m of DATA_MODULES) modules[m] = extractModule(legacy, m);
      await importModules(modules);
      for (const m of DATA_MODULES) revisions[m] = 1;
      currentState = { ...legacy, auth: currentState.auth };
      cachePrefs(currentState);
      notifyListeners();
      clearLegacyState();
      setImportOffer(false);
      showToast({ message: "Your data from this browser is now saved to your account.", variant: "success" });
    } catch (err) {
      showToast({
        message: err instanceof HttpError ? `Import failed: ${err.message}` : "Import failed. Check your connection.",
        variant: "error",
      });
    }
  }, [showToast]);

  const declineImport = useCallback(() => {
    clearLegacyState();
    setImportOffer(false);
  }, []);

  const signOutUser = useCallback(async () => {
    if (dirtyModules.size > 0) await flushDirty();
    serverMode = false;
    try {
      await authSignOut({ redirect: false });
    } finally {
      hardNavigate("/auth");
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const user = await fetchMe();
      if (user) setSession({ status: "ready", user });
    } catch {
      // Keep showing what we have; the next navigation will retry.
    }
  }, []);

  // Notifications derived from live state & enabledModules
  const notifications = useMemo<AppNotification[]>(() => {
    const list: AppNotification[] = [];
    const enabled = state.settings.enabledModules;

    if (enabled.finance) {
      for (const bill of state.bills) {
        if (bill.status === "Overdue") {
          list.push({
            id: `notif_bill_overdue_${bill.id}`,
            title: `${bill.name} is overdue`,
            detail: `${formatCurrency(bill.amount)} was due on ${bill.dueDate}.`,
            severity: "danger",
            href: "/bills",
            moduleKey: "finance",
          });
        } else if (bill.status === "Due soon") {
          list.push({
            id: `notif_bill_due_${bill.id}`,
            title: `${bill.name} due soon`,
            detail: `${formatCurrency(bill.amount)} is due on ${bill.dueDate}.`,
            severity: "warning",
            href: "/bills",
            moduleKey: "finance",
          });
        }
      }

      for (const budget of state.budgets) {
        if (budget.spent > budget.limit) {
          const over = budget.spent - budget.limit;
          list.push({
            id: `notif_budget_over_${budget.id}`,
            title: `${budget.name} over budget`,
            detail: `${formatCurrency(over)} over your ${formatCurrency(budget.limit)} monthly limit.`,
            severity: "danger",
            href: "/budget",
            moduleKey: "finance",
          });
        }
      }

      for (const loan of state.loans) {
        if (loan.status === "Overdue" || loan.status === "Due soon") {
          list.push({
            id: `notif_loan_${loan.id}`,
            title: `${loan.lender} installment ${loan.status.toLowerCase()}`,
            detail: `Next payment due ${loan.nextDue} (${formatCurrency(loan.remaining)} remaining).`,
            severity: loan.status === "Overdue" ? "danger" : "warning",
            href: "/loans",
            moduleKey: "finance",
          });
        }
      }
    }

    if (enabled.tasks) {
      for (const rem of state.reminders) {
        if (rem.group === "Today") {
          list.push({
            id: `notif_rem_${rem.id}`,
            title: rem.title,
            detail: `${rem.displayTime} · ${rem.linkedTo}`,
            severity: "info",
            href: "/reminders",
            moduleKey: "tasks",
          });
        }
      }
    }

    return list.filter((n) => !dismissedNotificationIds.includes(n.id));
  }, [
    state.bills,
    state.budgets,
    state.loans,
    state.reminders,
    state.settings.enabledModules,
    dismissedNotificationIds,
  ]);

  const dismissNotification = useCallback((id: string) => {
    setDismissedNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const clearNotifications = useCallback(() => {
    setDismissedNotificationIds((prev) => {
      const next = new Set(prev);
      for (const n of notifications) next.add(n.id);
      return Array.from(next);
    });
  }, [notifications]);

  // Theme & Layout
  const toggleDarkMode = useCallback(() => {
    commit((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, [commit]);

  const setDarkMode = useCallback(
    (dark: boolean) => {
      commit((prev) => (prev.darkMode === dark ? prev : { ...prev, darkMode: dark }));
    },
    [commit]
  );

  const updateSettings = useCallback(
    (
      patch: Partial<SettingsState> & {
        profile?: Partial<SettingsState["profile"]>;
      }
    ) => {
      commit(
        (prev) => {
          const nextProfile = patch.profile
            ? {
                ...prev.settings.profile,
                ...patch.profile,
                initials:
                  patch.profile.initials ??
                  (patch.profile.name
                    ? computeInitials(patch.profile.name)
                    : prev.settings.profile.initials),
              }
            : prev.settings.profile;
          return {
            ...prev,
            settings: {
              ...prev.settings,
              ...patch,
              profile: nextProfile,
            },
          };
        },
        "Settings updated."
      );
    },
    [commit]
  );

  const toggleModule = useCallback(
    (key: ModuleKey, enabled?: boolean) => {
      commit((prev) => {
        const nextVal = enabled ?? !prev.settings.enabledModules[key];
        return {
          ...prev,
          settings: {
            ...prev.settings,
            enabledModules: {
              ...prev.settings.enabledModules,
              [key]: nextVal,
            },
          },
        };
      }, "Module visibility updated.");
    },
    [commit]
  );

  const toggleSidebarGroup = useCallback(
    (groupTitle: string) => {
      commit((prev) => {
        const exists = prev.settings.collapsedSidebarGroups.includes(groupTitle);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            collapsedSidebarGroups: exists
              ? prev.settings.collapsedSidebarGroups.filter((g) => g !== groupTitle)
              : [...prev.settings.collapsedSidebarGroups, groupTitle],
          },
        };
      });
    },
    [commit]
  );

  const toggleWidgetVisibility = useCallback(
    (widgetId: string) => {
      commit((prev) => {
        const exists = prev.hiddenWidgets.includes(widgetId);
        return {
          ...prev,
          hiddenWidgets: exists
            ? prev.hiddenWidgets.filter((w) => w !== widgetId)
            : [...prev.hiddenWidgets, widgetId],
        };
      });
    },
    [commit]
  );

  const moveWidget = useCallback(
    (widgetId: string, direction: "up" | "down") => {
      commit((prev) => {
        const idx = prev.widgetOrder.indexOf(widgetId);
        if (idx === -1) return prev;
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.widgetOrder.length) return prev;
        const next = [...prev.widgetOrder];
        [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
        return { ...prev, widgetOrder: next };
      });
    },
    [commit]
  );

  // Finances & Budget
  const addBudget = useCallback(
    (budget: Omit<BudgetCategory, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          budgets: [...prev.budgets, { ...budget, id: nextId("b") }],
        }),
        `Added "${budget.name}" budget category.`
      );
    },
    [commit]
  );

  const addTransaction = useCallback(
    (tx: Omit<Transaction, "id">) => {
      const created: Transaction = { ...tx, id: nextId("tx") };
      commit(
        (prev) => {
          const nextBudgets = isActiveMonthExpense(created)
            ? applyBudgetSpentDelta(prev.budgets, created.category, created.amount)
            : prev.budgets;
          return {
            ...prev,
            transactions: [created, ...prev.transactions],
            budgets: nextBudgets,
          };
        },
        `Saved "${tx.description}".`
      );
    },
    [commit]
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Transaction>) => {
      commit(
        (prev) => {
          const oldTx = prev.transactions.find((t) => t.id === id);
          if (!oldTx) return prev;
          const updated: Transaction = { ...oldTx, ...patch };
          let nextBudgets = prev.budgets;
          if (isActiveMonthExpense(oldTx)) {
            nextBudgets = applyBudgetSpentDelta(nextBudgets, oldTx.category, -oldTx.amount);
          }
          if (isActiveMonthExpense(updated)) {
            nextBudgets = applyBudgetSpentDelta(nextBudgets, updated.category, updated.amount);
          }
          return {
            ...prev,
            transactions: prev.transactions.map((t) => (t.id === id ? updated : t)),
            budgets: nextBudgets,
          };
        },
        "Transaction updated."
      );
    },
    [commit]
  );

  const duplicateTransaction = useCallback(
    (id: string) => {
      commit(
        (prev) => {
          const target = prev.transactions.find((t) => t.id === id);
          if (!target) return prev;
          const copy: Transaction = { ...target, id: nextId("tx") };
          const nextBudgets = isActiveMonthExpense(copy)
            ? applyBudgetSpentDelta(prev.budgets, copy.category, copy.amount)
            : prev.budgets;
          return {
            ...prev,
            transactions: [copy, ...prev.transactions],
            budgets: nextBudgets,
          };
        },
        "Transaction duplicated."
      );
    },
    [commit]
  );

  const archiveTransaction = useCallback(
    (id: string) => {
      const existing = getSnapshot().transactions.find((t) => t.id === id);
      if (!existing) return;
      const message = !existing.archived
        ? "Transaction archived."
        : "Transaction unarchived.";
      commit(
        (prev) => {
          const target = prev.transactions.find((t) => t.id === id);
          if (!target) return prev;
          const nextArchived = !target.archived;
          const updated: Transaction = { ...target, archived: nextArchived };
          let nextBudgets = prev.budgets;
          if (isActiveMonthExpense(target)) {
            nextBudgets = applyBudgetSpentDelta(nextBudgets, target.category, -target.amount);
          }
          if (isActiveMonthExpense(updated)) {
            nextBudgets = applyBudgetSpentDelta(nextBudgets, updated.category, updated.amount);
          }
          return {
            ...prev,
            transactions: prev.transactions.map((t) => (t.id === id ? updated : t)),
            budgets: nextBudgets,
          };
        },
        message
      );
    },
    [commit]
  );

  const restoreTransaction = useCallback(
    (tx: Transaction, index: number, toastId?: string) => {
      let restored = false;
      commit((prev) => {
        if (prev.transactions.some((t) => t.id === tx.id)) {
          return prev;
        }
        restored = true;
        const nextList = [...prev.transactions];
        nextList.splice(Math.min(Math.max(0, index), nextList.length), 0, tx);
        const nextBudgets = isActiveMonthExpense(tx)
          ? applyBudgetSpentDelta(prev.budgets, tx.category, tx.amount)
          : prev.budgets;
        return {
          ...prev,
          transactions: nextList,
          budgets: nextBudgets,
        };
      });
      if (toastId) {
        dismissToast(toastId);
      }
      if (restored) {
        showToast({ message: `Restored "${tx.description}".`, variant: "success" });
      }
    },
    [commit, dismissToast, showToast]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const snapshot = getSnapshot();
      const idx = snapshot.transactions.findIndex((t) => t.id === id);
      if (idx === -1) return;
      const target = snapshot.transactions[idx];

      commit((prev) => {
        const currentIdx = prev.transactions.findIndex((t) => t.id === id);
        if (currentIdx === -1) return prev;
        const removed = prev.transactions[currentIdx];
        const nextBudgets = isActiveMonthExpense(removed)
          ? applyBudgetSpentDelta(prev.budgets, removed.category, -removed.amount)
          : prev.budgets;
        return {
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
          budgets: nextBudgets,
        };
      });

      const toastId = nextId("undo_tx");
      showToast({
        id: toastId,
        message: `Deleted "${target.description}".`,
        variant: "info",
        actionLabel: "Undo",
        onAction: () => restoreTransaction(target, idx, toastId),
      });
    },
    [commit, restoreTransaction, showToast]
  );

  // Savings
  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          savingsGoals: [...prev.savingsGoals, { ...goal, id: nextId("sg") }],
        }),
        `Added savings goal "${goal.name}".`
      );
    },
    [commit]
  );

  const addSavingsContribution = useCallback(
    (goalId: string, amount: number) => {
      const cleanAmt = Math.max(0.01, Math.round(amount * 100) / 100);
      commit(
        (prev) => {
          const target = prev.savingsGoals.find((g) => g.id === goalId);
          if (!target) return prev;
          const entry: SavingsContribution = {
            id: nextId("sc"),
            goalId,
            goalName: target.name,
            date: formatDisplayDate(TODAY_ISO),
            dateISO: TODAY_ISO,
            amount: cleanAmt,
          };
          return {
            ...prev,
            savingsGoals: prev.savingsGoals.map((g) =>
              g.id === goalId ? { ...g, saved: g.saved + cleanAmt } : g
            ),
            savingsHistory: [entry, ...prev.savingsHistory],
          };
        },
        `Added ${formatCurrency(cleanAmt)} contribution.`
      );
    },
    [commit]
  );

  // Loans
  const markLoanPaymentPaid = useCallback(
    (loanId: string, paymentId: string) => {
      commit(
        (prev) => ({
          ...prev,
          loans: prev.loans.map((loan) => {
            if (loan.id !== loanId) return loan;
            const target = loan.schedule.find((p) => p.id === paymentId);
            if (!target || target.status === "Paid") return loan;
            const nextSchedule = loan.schedule.map((p) =>
              p.id === paymentId ? { ...p, status: "Paid" as const } : p
            );
            const nextRemaining = Math.max(0, loan.remaining - target.amount);
            const nextUpcoming = nextSchedule.find((p) => p.status !== "Paid");
            return {
              ...loan,
              remaining: nextRemaining,
              nextDue: nextUpcoming ? formatDisplayDate(nextUpcoming.dueDateISO) : "Paid off",
              nextDueISO: nextUpcoming ? nextUpcoming.dueDateISO : loan.nextDueISO,
              status: nextUpcoming
                ? nextUpcoming.status === "Overdue"
                  ? "Overdue"
                  : "Current"
                : "Current",
              schedule: nextSchedule,
            };
          }),
        }),
        "Loan installment marked paid."
      );
    },
    [commit]
  );

  // Bills
  const addBill = useCallback(
    (bill: Omit<BillRecord, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          bills: [...prev.bills, { ...bill, id: nextId("bl") }],
        }),
        `Added bill "${bill.name}".`
      );
    },
    [commit]
  );

  const markBillPaid = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          bills: prev.bills.map((b) =>
            b.id === id ? { ...b, status: "Paid" } : b
          ),
        }),
        "Bill marked as paid."
      );
    },
    [commit]
  );

  const toggleBillPaid = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          bills: prev.bills.map((b) => {
            if (b.id !== id) return b;
            const nextStatus =
              b.status === "Paid"
                ? b.dueDateISO < TODAY_ISO
                  ? "Overdue"
                  : "Due soon"
                : "Paid";
            return { ...b, status: nextStatus };
          }),
        }),
        "Bill status updated."
      );
    },
    [commit]
  );

  // Goals
  const addGoal = useCallback(
    (goal: Omit<GoalItem, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          goals: [...prev.goals, { ...goal, id: nextId("gl") }],
        }),
        `Added goal "${goal.title}".`
      );
    },
    [commit]
  );

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMilestones = g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, done: !m.done } : m
          );
          return { ...g, milestones: nextMilestones };
        }),
      }), "Milestone updated.");
    },
    [commit]
  );

  // Tasks
  const addTask = useCallback(
    (task: Omit<TaskItem, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          tasks: [{ ...task, id: nextId("tk") }, ...prev.tasks],
        }),
        `Added task "${task.title}".`
      );
    },
    [commit]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<TaskItem>) => {
      commit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }),
        "Task updated."
      );
    },
    [commit]
  );

  const toggleTaskStatus = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id
            ? { ...t, status: t.status === "Done" ? "To do" : "Done" }
            : t
        ),
      }), "Task status updated.");
    },
    [commit]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === subtaskId ? { ...s, done: !s.done } : s
                ),
              }
            : t
        ),
      }));
    },
    [commit]
  );

  const deleteTask = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
        }),
        "Task deleted."
      );
    },
    [commit]
  );

  // Planner
  const setPlannerTab = useCallback(
    (activeTab: PlannerTab) => {
      commit((prev) => ({
        ...prev,
        planner: { ...prev.planner, activeTab },
      }));
    },
    [commit]
  );

  const togglePriority = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        planner: {
          ...prev.planner,
          priorities: prev.planner.priorities.map((p) =>
            p.id === id ? { ...p, done: !p.done } : p
          ),
        },
      }));
    },
    [commit]
  );

  const toggleHabit = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        planner: {
          ...prev.planner,
          habits: prev.planner.habits.map((h) =>
            h.id === id ? { ...h, done: !h.done } : h
          ),
        },
      }));
    },
    [commit]
  );

  const setPlannerMood = useCallback(
    (mood: string) => {
      commit(
        (prev) => ({
          ...prev,
          planner: { ...prev.planner, mood },
        }),
        `Planner mood set to ${mood}.`
      );
    },
    [commit]
  );

  const setDailyNotes = useCallback(
    (dailyNotes: string) => {
      commit((prev) => ({
        ...prev,
        planner: { ...prev.planner, dailyNotes },
      }));
    },
    [commit]
  );

  // Calendar
  const addCalendarEvent = useCallback(
    (ev: Omit<CalendarEvent, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          calendarEvents: [...prev.calendarEvents, { ...ev, id: nextId("ev") }],
        }),
        `Added "${ev.title}" to calendar.`
      );
    },
    [commit]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
        }),
        "Calendar event removed."
      );
    },
    [commit]
  );

  // Reminders
  const addReminder = useCallback(
    (rem: Omit<ReminderItem, "id">) => {
      commit(
        (prev) => ({
          ...prev,
          reminders: [{ ...rem, id: nextId("rem") }, ...prev.reminders],
        }),
        `Created reminder "${rem.title}".`
      );
    },
    [commit]
  );

  const toggleReminderComplete = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          reminders: prev.reminders.map((r) => {
            if (r.id !== id) return r;
            const nextGroup =
              r.group === "Completed"
                ? r.dateISO > TODAY_ISO
                  ? "Upcoming"
                  : "Today"
                : "Completed";
            return { ...r, group: nextGroup };
          }),
        }),
        "Reminder updated."
      );
    },
    [commit]
  );

  // Notes
  const createNote = useCallback(
    (folder = "Personal") => {
      const id = nextId("n");
      const newNote: NoteItem = {
        id,
        title: "Untitled note",
        body: "",
        folder,
        date: formatDisplayDate(TODAY_ISO),
        dateISO: TODAY_ISO,
        pinned: false,
        fontStyle: "Inter",
        textSize: "15px",
        checklist: [],
      };
      commit(
        (prev) => ({
          ...prev,
          notes: [newNote, ...prev.notes],
        }),
        "Created new note."
      );
      return id;
    },
    [commit]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<NoteItem>) => {
      commit((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      }));
    },
    [commit]
  );

  const toggleNotePin = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id ? { ...n, pinned: !n.pinned } : n
          ),
        }),
        "Updated note pin."
      );
    },
    [commit]
  );

  const archiveNote = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id ? { ...n, archived: true } : n
          ),
        }),
        "Note archived."
      );
    },
    [commit]
  );

  const toggleNoteChecklist = useCallback(
    (noteId: string, itemId: string) => {
      commit((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? {
                ...n,
                checklist: n.checklist.map((c) =>
                  c.id === itemId ? { ...c, done: !c.done } : c
                ),
              }
            : n
        ),
      }));
    },
    [commit]
  );

  const addNoteChecklistItem = useCallback(
    (noteId: string, text: string) => {
      if (!text.trim()) return;
      commit(
        (prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  checklist: [
                    ...n.checklist,
                    { id: nextId("nc"), text: text.trim(), done: false },
                  ],
                }
              : n
          ),
        }),
        "Checklist item added."
      );
    },
    [commit]
  );

  const deleteNoteChecklistItem = useCallback(
    (noteId: string, itemId: string) => {
      commit((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? {
                ...n,
                checklist: n.checklist.filter((c) => c.id !== itemId),
              }
            : n
        ),
      }));
    },
    [commit]
  );

  // Health
  const incrementWater = useCallback(() => {
    commit(
      (prev) => ({
        ...prev,
        health: {
          ...prev.health,
          waterGlasses:
            prev.health.waterGlasses < 12
              ? prev.health.waterGlasses + 1
              : prev.health.waterGlasses,
        },
      }),
      "Water intake logged."
    );
  }, [commit]);

  const logHealthEntry = useCallback(
    (entry: Omit<HealthEntry, "id">) => {
      const created: HealthEntry = { ...entry, id: nextId("he") };
      commit(
        (prev) => ({
          ...prev,
          health: {
            ...prev.health,
            waterGlasses: created.waterGlasses,
            sleepHours: created.sleepHours,
            exerciseMinutes: created.exerciseMinutes,
            exerciseSummary:
              created.exerciseNote.trim() || prev.health.exerciseSummary,
            weightKg: created.weightKg,
            mood: created.mood,
            moodLoggedAt: `Logged ${created.dateISO}`,
            entries: [created, ...prev.health.entries],
          },
        }),
        "Health entry logged."
      );
    },
    [commit]
  );

  const toggleMedication = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          health: {
            ...prev.health,
            medications: prev.health.medications.map((m) =>
              m.id === id ? { ...m, taken: !m.taken } : m
            ),
          },
        }),
        "Medication status updated."
      );
    },
    [commit]
  );

  // Cycle
  const toggleCycleTag = useCallback(
    (tag: string) => {
      commit((prev) => {
        const exists = prev.cycle.selectedTags.includes(tag);
        const nextTags = exists
          ? prev.cycle.selectedTags.filter((t) => t !== tag)
          : [...prev.cycle.selectedTags, tag];
        return {
          ...prev,
          cycle: {
            ...prev.cycle,
            selectedTags: nextTags,
            savedToday: false,
          },
        };
      });
    },
    [commit]
  );

  const saveCycleTodayLog = useCallback(() => {
    commit(
      (prev) => ({
        ...prev,
        cycle: {
          ...prev.cycle,
          savedToday: true,
          loggedDates: {
            ...prev.cycle.loggedDates,
            [TODAY_ISO]: [...prev.cycle.selectedTags],
          },
        },
      }),
      "Cycle check-in saved."
    );
  }, [commit]);

  const setCycleHidden = useCallback(
    (hidden: boolean) => {
      commit(
        (prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            enabledModules: {
              ...prev.settings.enabledModules,
              cycle: !hidden,
            },
          },
        }),
        hidden ? "Cycle tracker hidden." : "Cycle tracker restored."
      );
    },
    [commit]
  );

  // Spiritual
  const toggleSpiritualRead = useCallback(() => {
    commit(
      (prev) => {
        const nextMarked = !prev.spiritual.markedReadToday;
        return {
          ...prev,
          spiritual: {
            ...prev.spiritual,
            markedReadToday: nextMarked,
            readingDay: nextMarked
              ? prev.spiritual.readingDay + 1
              : Math.max(1, prev.spiritual.readingDay - 1),
          },
        };
      },
      "Daily reflection progress updated."
    );
  }, [commit]);

  const addPrayer = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      commit(
        (prev) => ({
          ...prev,
          spiritual: {
            ...prev.spiritual,
            prayers: [
              { id: nextId("pr"), text: text.trim(), answered: false },
              ...prev.spiritual.prayers,
            ],
          },
        }),
        "Reflection entry added."
      );
    },
    [commit]
  );

  const togglePrayerAnswered = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          spiritual: {
            ...prev.spiritual,
            prayers: prev.spiritual.prayers.map((p) =>
              p.id === id ? { ...p, answered: !p.answered } : p
            ),
          },
        }),
        "Reflection status updated."
      );
    },
    [commit]
  );

  // Letters
  const createLetter = useCallback(
    (month: string) => {
      const id = nextId("lt");
      commit((prev) => ({
        ...prev,
        // Carry the recipient's name over so it only has to be typed once.
        letters: [
          {
            id,
            month,
            to: prev.letters[0]?.to ?? "",
            title: "",
            body: "",
            signoff: prev.letters[0]?.signoff ?? "",
            // Start from the last design so a favorite look carries over.
            design: prev.letters[0] ? { ...prev.letters[0].design } : DEFAULT_DESIGN,
            photos: [],
            given: false,
          },
          ...prev.letters,
        ],
      }));
      return id;
    },
    [commit]
  );

  const updateLetter = useCallback(
    (id: string, patch: Partial<LetterItem>) => {
      commit((prev) => ({
        ...prev,
        letters: prev.letters.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    [commit]
  );

  // Appends against the latest state: several uploads finish one after another.
  const addLetterPhoto = useCallback(
    (id: string, photo: LetterItem["photos"][number]) => {
      commit((prev) => ({
        ...prev,
        letters: prev.letters.map((l) => (l.id === id ? { ...l, photos: [...l.photos, photo] } : l)),
      }));
    },
    [commit]
  );

  const deleteLetter = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, letters: prev.letters.filter((l) => l.id !== id) }), "Letter deleted.");
    },
    [commit]
  );

  const updateSpiritualConfig = useCallback(
    (patch: Partial<SpiritualCustomization>) => {
      commit(
        (prev) => ({
          ...prev,
          spiritualConfig: {
            ...prev.spiritualConfig,
            ...patch,
          },
        }),
        "Reflection settings updated."
      );
    },
    [commit]
  );

  // Export & Reset
  const downloadFile = (content: string, filename: string, mimeType: string) => {
    if (typeof window === "undefined") return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportJson = useCallback(() => {
    const snap = getSnapshot();
    downloadFile(
      JSON.stringify(snap, null, 2),
      "gabay-backup.json",
      "application/json;charset=utf-8"
    );
    showToast({ message: "Exported gabay-backup.json.", variant: "success" });
  }, [showToast]);

  const exportCsv = useCallback(() => {
    const snap = getSnapshot();
    const lines: string[] = [];
    lines.push(
      toCsvRow([
        "Section",
        "ID",
        "Date",
        "Title / Description",
        "Category / Group",
        "Scope",
        "Status / Type",
        "Amount / Progress",
      ])
    );
    for (const tx of snap.transactions) {
      lines.push(
        toCsvRow([
          "Transaction",
          tx.id,
          tx.dateISO,
          tx.description,
          tx.category,
          tx.scope,
          tx.archived ? `${tx.type} (Archived)` : tx.type,
          tx.type === "Expense" ? -tx.amount : tx.amount,
        ])
      );
    }
    for (const b of snap.budgets) {
      lines.push(
        toCsvRow([
          "Budget",
          b.id,
          TODAY_ISO,
          b.name,
          b.group,
          b.scope,
          b.period,
          `${b.spent}/${b.limit}`,
        ])
      );
    }
    for (const bill of snap.bills) {
      lines.push(
        toCsvRow([
          "Bill",
          bill.id,
          bill.dueDateISO,
          bill.name,
          "Bills",
          bill.scope,
          bill.status,
          bill.amount,
        ])
      );
    }
    for (const t of snap.tasks) {
      lines.push(
        toCsvRow([
          "Task",
          t.id,
          t.dueDateISO,
          t.title,
          t.category,
          t.scope,
          t.status,
          t.priority,
        ])
      );
    }
    for (const g of snap.goals) {
      lines.push(
        toCsvRow([
          "Goal",
          g.id,
          g.deadlineISO,
          g.title,
          g.category,
          g.scope,
          g.timeframe,
          `${g.milestones.filter((m) => m.done).length}/${g.milestones.length} milestones`,
        ])
      );
    }
    // UTF-8 BOM for Excel compatibility + RFC 4180 CRLF
    downloadFile(
      "\uFEFF" + lines.join("\r\n"),
      "gabay-export.csv",
      "text/csv;charset=utf-8"
    );
    showToast({ message: "Exported gabay-export.csv.", variant: "success" });
  }, [showToast]);

  const exportExcel = useCallback(() => {
    const snap = getSnapshot();
    const txRows = snap.transactions
      .map(
        (tx) =>
          `<Row>` +
          `<Cell><Data ss:Type="String">${escapeXml(tx.dateISO)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(tx.description)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(tx.category)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(tx.account)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(tx.type)}</Data></Cell>` +
          `<Cell><Data ss:Type="Number">${tx.type === "Expense" ? -tx.amount : tx.amount}</Data></Cell>` +
          `</Row>`
      )
      .join("");

    const taskRows = snap.tasks
      .map(
        (t) =>
          `<Row>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.dueDateISO)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.title)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.category)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.scope)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.status)}</Data></Cell>` +
          `<Cell><Data ss:Type="String">${escapeXml(t.priority)}</Data></Cell>` +
          `</Row>`
      )
      .join("");

    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Transactions">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">Date</Data></Cell>
    <Cell><Data ss:Type="String">Description</Data></Cell>
    <Cell><Data ss:Type="String">Category</Data></Cell>
    <Cell><Data ss:Type="String">Account</Data></Cell>
    <Cell><Data ss:Type="String">Type</Data></Cell>
    <Cell><Data ss:Type="String">Amount</Data></Cell>
   </Row>
   ${txRows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Tasks">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">Due Date</Data></Cell>
    <Cell><Data ss:Type="String">Title</Data></Cell>
    <Cell><Data ss:Type="String">Category</Data></Cell>
    <Cell><Data ss:Type="String">Scope</Data></Cell>
    <Cell><Data ss:Type="String">Status</Data></Cell>
    <Cell><Data ss:Type="String">Priority</Data></Cell>
   </Row>
   ${taskRows}
  </Table>
 </Worksheet>
</Workbook>`;

    downloadFile(
      xml,
      "gabay-export.xls",
      "application/vnd.ms-excel;charset=utf-8"
    );
    showToast({ message: "Exported gabay-export.xls.", variant: "success" });
  }, [showToast]);

  const resetWorkspace = useCallback(() => {
    setDismissedNotificationIds([]);
    deletePhoto();
    commit(
      (prev) => ({
        ...createEmptyState(prev.auth.userName, prev.auth.userEmail),
        darkMode: prev.darkMode,
        settings: { ...prev.settings },
        auth: prev.auth,
      }),
      "All data cleared. Your profile and appearance settings were kept."
    );
  }, [commit]);

  const value: GabayContextValue = {
    state,
    toasts,
    notifications,
    showToast,
    dismissToast,
    dismissNotification,
    clearNotifications,
    toggleDarkMode,
    setDarkMode,
    updateSettings,
    toggleModule,
    toggleSidebarGroup,
    toggleWidgetVisibility,
    moveWidget,
    addBudget,
    addTransaction,
    updateTransaction,
    duplicateTransaction,
    archiveTransaction,
    deleteTransaction,
    restoreTransaction,
    addSavingsGoal,
    addSavingsContribution,
    markLoanPaymentPaid,
    addBill,
    markBillPaid,
    toggleBillPaid,
    addGoal,
    toggleGoalMilestone,
    addTask,
    updateTask,
    toggleTaskStatus,
    toggleTask: toggleTaskStatus,
    toggleSubtask,
    deleteTask,
    setPlannerTab,
    togglePriority,
    toggleHabit,
    setPlannerMood,
    setDailyNotes,
    addCalendarEvent,
    deleteCalendarEvent,
    addReminder,
    toggleReminderComplete,
    createNote,
    updateNote,
    toggleNotePin,
    archiveNote,
    toggleNoteChecklist,
    addNoteChecklistItem,
    deleteNoteChecklistItem,
    createLetter,
    updateLetter,
    addLetterPhoto,
    deleteLetter,
    incrementWater,
    logHealthEntry,
    toggleMedication,
    toggleCycleTag,
    saveCycleTodayLog,
    setCycleHidden,
    toggleSpiritualRead,
    addPrayer,
    togglePrayerAnswered,
    updateSpiritualConfig,
    session,
    syncStatus,
    importOffer,
    acceptImport,
    declineImport,
    signOutUser,
    refreshSession,
    exportJson,
    exportCsv,
    exportExcel,
    resetWorkspace,
  };

  return (
    <GabayContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </GabayContext.Provider>
  );
}

export function useGabay() {
  const ctx = useContext(GabayContext);
  if (!ctx) throw new Error("useGabay must be used inside GabayProvider");
  return ctx;
}
