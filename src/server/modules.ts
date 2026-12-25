import { z } from "zod";

/**
 * Server-side shape of every per-user document. Mirrors src/lib/types.ts. Strings
 * are length-capped and arrays size-capped so one account cannot store unbounded
 * data. Unknown keys are stripped, not stored.
 */
const str = (max = 500) => z.string().max(max);
const id = z.string().min(1).max(80);
const scope = z.enum(["personal", "work"]);
const num = z.number().finite();
const arr = <T extends z.ZodTypeAny>(item: T, max = 5000) => z.array(item).max(max);

const budgets = arr(
  z.object({
    id, name: str(120), group: str(120), icon: str(60), spent: num, limit: num,
    period: z.enum(["Daily", "Weekly", "Monthly", "Yearly"]), scope,
    colorClass: str(160), badgeSoftClass: str(160), badgeTextClass: str(160),
  })
);

const transactions = arr(
  z.object({
    id, date: str(40), dateISO: str(10), description: str(300), category: str(120),
    account: str(120), type: z.enum(["Income", "Expense"]), amount: num, scope,
    recurring: z.boolean(), archived: z.boolean().optional(),
  }),
  20000
);

const savingsGoals = arr(
  z.object({ id, name: str(160), saved: num, target: num, deadline: str(40), deadlineISO: str(10) })
);
const savingsHistory = arr(
  z.object({ id, goalId: id, goalName: str(160), date: str(40), dateISO: str(10), amount: num }),
  20000
);

const loans = arr(
  z.object({
    id, lender: str(160), purpose: str(300), total: num, remaining: num, interest: str(60),
    nextDue: str(40), nextDueISO: str(10), status: z.enum(["Current", "Due soon", "Overdue"]),
    schedule: arr(
      z.object({
        id, dueDate: str(40), dueDateISO: str(10), amount: num,
        status: z.enum(["Paid", "Upcoming", "Overdue"]),
      }),
      600
    ),
  })
);

const bills = arr(
  z.object({
    id, name: str(160), amount: num, dueDate: str(40), dueDateISO: str(10),
    dayOfMonth: num, status: z.enum(["Paid", "Due soon", "Overdue"]),
    recurring: z.boolean(), scope,
  })
);

const goals = arr(
  z.object({
    id, title: str(200), timeframe: z.enum(["Daily", "Weekly", "Monthly", "Yearly"]),
    category: z.enum(["Work", "Personal", "Financial", "Health", "Spiritual"]), scope,
    deadline: str(40), deadlineISO: str(10),
    current: num.optional(), target: num.optional(), unit: str(40).optional(),
    milestones: arr(z.object({ id, label: str(300), done: z.boolean() }), 200),
  })
);

const tasks = arr(
  z.object({
    id, title: str(300), priority: z.enum(["High", "Medium", "Low"]), dueDate: str(40),
    dueDateISO: str(10), category: str(120), status: z.enum(["To do", "In progress", "Done"]),
    scope, recurring: z.boolean().optional(), notes: str(10000),
    subtasks: arr(z.object({ id, text: str(300), done: z.boolean() }), 200),
  }),
  20000
);

const schedule = arr(
  z.object({ id, time: str(40), title: str(200), meta: str(300), accentClass: str(160), bgClass: str(160), scope })
);

const planner = z.object({
  activeTab: z.enum(["Daily", "Weekly", "Monthly", "Yearly"]),
  priorities: arr(z.object({ id, text: str(300), done: z.boolean(), scope }), 200),
  habits: arr(z.object({ id, label: str(200), done: z.boolean() }), 200),
  mood: str(60),
  dailyNotes: str(20000),
});

const calendarEvents = arr(
  z.object({
    id, title: str(200), dateISO: str(10), time: str(40),
    category: z.enum(["Work", "Finance", "Health", "Spiritual", "Personal"]),
    repeat: z.enum(["None", "Daily", "Weekly", "Monthly", "Yearly"]), scope,
  }),
  20000
);

const reminders = arr(
  z.object({
    id, title: str(300), dateISO: str(10), time: str(40), displayTime: str(60),
    linkedTo: z.enum(["Tasks", "Bills", "Goals", "Calendar", "Health"]),
    repeat: str(60), notifyBy: z.enum(["Push", "Email", "Email + Push"]),
    group: z.enum(["Today", "Upcoming", "Completed"]),
  }),
  20000
);

const notes = arr(
  z.object({
    id, title: str(300), body: str(200000), folder: str(120), date: str(40), dateISO: str(10),
    pinned: z.boolean(), archived: z.boolean().optional(),
    fontStyle: z.enum(["Inter", "Serif", "Mono"]).optional(),
    textSize: z.enum(["15px", "18px", "22px"]).optional(),
    checklist: arr(z.object({ id, text: str(300), done: z.boolean() }), 500),
  }),
  10000
);

const letters = arr(
  z.object({
    id, month: str(7), to: str(120), title: str(300), body: str(100000), signoff: str(200), given: z.boolean(),
    design: z.object({
      theme: str(20), paper: str(7), ink: str(7), font: str(20), align: z.enum(["left", "center"]),
      pattern: z.enum(["none", "hearts", "dots", "lines", "grid"]), frame: z.enum(["polaroid", "rounded", "plain"]),
      stickers: arr(str(16), 8),
    }),
    photos: arr(z.object({ id, caption: str(200) }), 24),
  }),
  2000
);

const health = z.object({
  waterGlasses: num, waterGoal: num, sleepHours: num, sleepGoalHours: num,
  exerciseMinutes: num, exerciseSummary: str(300), weightKg: num, weightDeltaLabel: str(120),
  mood: str(60), moodLoggedAt: str(60),
  medications: arr(z.object({ id, name: str(200), time: str(40), taken: z.boolean() }), 200),
  entries: arr(
    z.object({
      id, dateISO: str(10), sleepHours: num, waterGlasses: num, exerciseMinutes: num,
      exerciseNote: str(300), weightKg: num, mood: str(60), notes: str(5000),
    }),
    20000
  ),
});

const cycle = z.object({
  averageLengthDays: num, periodLengthDays: num, lastPeriodStartISO: str(10),
  selectedTags: arr(str(60), 100), savedToday: z.boolean(),
  loggedDates: z.record(str(10), arr(str(60), 100)),
  history: arr(
    z.object({ id, startISO: str(10), endISO: str(10), label: str(120), lengthDays: num }),
    2000
  ),
});

const spiritual = z.object({
  markedReadToday: z.boolean(), readingDay: num, readingTotalDays: num,
  streaks: z.object({ practice: num, reading: num, meditation: num, gatheringWeeks: num }),
  prayers: arr(z.object({ id, text: str(2000), answered: z.boolean() }), 5000),
  gratitudeNote: str(5000), givingMonthTotal: num, fastingWindow: str(200), gatheringSchedule: str(300),
});

const spiritualConfig = z.object({
  traditionPreset: z.enum(["mindful", "christian", "islamic", "buddhist", "custom"]),
  traditionLabel: str(120), reflectionBadge: str(120), reflectionSource: str(200),
  reflectionQuote: str(2000), journalTitle: str(160), practiceLabel: str(120),
  gatheringLabel: str(120), givingLabel: str(120),
});

const settings = z.object({
  fontFamily: z.enum(["Inter", "Plus Jakarta Sans", "Spline Sans Mono"]),
  theme: z.enum(["teal", "blue", "purple", "red", "orange"]),
  density: z.enum(["Spacious", "Compact"]),
  enabledModules: z.object({
    finance: z.boolean(), tasks: z.boolean(), health: z.boolean(),
    cycle: z.boolean(), spiritual: z.boolean(),
  }),
  profile: z.object({
    name: str(120), initials: str(8), email: str(254),
    // Resized JPEG data URL (client caps it near 200 KB); reject anything else.
    photo: z.string().max(400_000).refine((v) => v === "" || v.startsWith("data:image/jpeg;base64,"), "Photo must be a JPEG."),
    phone: str(40), birthday: str(10), street: str(200), city: str(120),
    region: str(120), postalCode: str(20), country: str(120),
  }),
  collapsedSidebarGroups: arr(str(80), 50),
});

const ui = z.object({
  darkMode: z.boolean(),
  widgetOrder: arr(str(80), 100),
  hiddenWidgets: arr(str(80), 100),
});

export const MODULE_SCHEMAS = {
  budgets, transactions, savingsGoals, savingsHistory, loans, bills, goals, tasks,
  schedule, planner, calendarEvents, reminders, notes, letters, health, cycle, spiritual,
  spiritualConfig, settings, ui,
} as const;

export type ModuleName = keyof typeof MODULE_SCHEMAS;
export const MODULE_NAMES = Object.keys(MODULE_SCHEMAS) as ModuleName[];

export function isModuleName(value: string): value is ModuleName {
  return Object.prototype.hasOwnProperty.call(MODULE_SCHEMAS, value);
}
