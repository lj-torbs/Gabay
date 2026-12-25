export type WorkspaceScope = "personal" | "work";
export type DateRange = "Day" | "Week" | "Month" | "Year" | "Custom";
export type BudgetPeriod = "Daily" | "Weekly" | "Monthly" | "Yearly";
export type TransactionType = "Income" | "Expense";

export type ModuleKey = "finance" | "tasks" | "health" | "cycle" | "spiritual";

export type ThemeSetting = "teal" | "blue" | "purple" | "red" | "orange";
export type FontFamilySetting = "Inter" | "Plus Jakarta Sans" | "Spline Sans Mono";
export type LayoutDensity = "Spacious" | "Compact";

export interface BudgetCategory {
  id: string;
  name: string;
  group: string;
  icon: string;
  spent: number;
  limit: number;
  period: BudgetPeriod;
  scope: WorkspaceScope;
  colorClass: string;
  badgeSoftClass: string;
  badgeTextClass: string;
}

export interface Transaction {
  id: string;
  date: string; // Display label e.g. "Dec 09"
  dateISO: string; // "YYYY-MM-DD" e.g. "2026-12-09"
  description: string;
  category: string;
  account: "Checking" | "High-yield savings" | "E-wallet" | string;
  type: TransactionType;
  amount: number; // Positive magnitude; sign determined by type
  scope: WorkspaceScope;
  recurring: boolean;
  archived?: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  saved: number;
  target: number;
  deadline: string; // e.g. "Mar 2027"
  deadlineISO: string; // e.g. "2027-03-31"
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  goalName: string;
  date: string;
  dateISO: string;
  amount: number;
}

export interface LoanPaymentRow {
  id: string;
  dueDate: string;
  dueDateISO: string;
  amount: number;
  status: "Paid" | "Upcoming" | "Overdue";
}

export interface LoanItem {
  id: string;
  lender: string;
  purpose: string;
  total: number;
  remaining: number;
  interest: string;
  nextDue: string;
  nextDueISO: string;
  status: "Current" | "Due soon" | "Overdue";
  schedule: LoanPaymentRow[];
}

export interface BillRecord {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // Display e.g. "Dec 12"
  dueDateISO: string; // "YYYY-MM-DD" e.g. "2026-12-12"
  dayOfMonth: number;
  status: "Paid" | "Due soon" | "Overdue";
  recurring: boolean;
  scope: WorkspaceScope;
}

export type GoalTimeframe = "Daily" | "Weekly" | "Monthly" | "Yearly";
export type GoalCategory = "Work" | "Personal" | "Financial" | "Health" | "Spiritual";

export interface GoalMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  timeframe: GoalTimeframe;
  category: GoalCategory;
  scope: WorkspaceScope;
  deadline: string;
  deadlineISO: string;
  current?: number;
  target?: number;
  unit?: string;
  milestones: GoalMilestone[];
}

export type TaskStatus = "To do" | "In progress" | "Done";
export type TaskPriority = "High" | "Medium" | "Low";

export interface SubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  priority: TaskPriority;
  dueDate: string; // "Today" | "Dec 12" | formatted date
  dueDateISO: string; // "YYYY-MM-DD"
  category: string;
  status: TaskStatus;
  scope: WorkspaceScope;
  recurring?: boolean;
  notes: string;
  subtasks: SubtaskItem[];
}

export type PlannerTab = "Daily" | "Weekly" | "Monthly" | "Yearly";

export interface ScheduleBlock {
  id: string;
  time: string;
  title: string;
  meta: string;
  accentClass: string;
  bgClass: string;
  scope: WorkspaceScope;
}

export interface PlannerState {
  activeTab: PlannerTab;
  priorities: { id: string; text: string; done: boolean; scope: WorkspaceScope }[];
  habits: { id: string; label: string; done: boolean }[];
  mood: string;
  dailyNotes: string;
}

export type CalendarEventCategory = "Work" | "Finance" | "Health" | "Spiritual" | "Personal";

export interface CalendarEvent {
  id: string;
  title: string;
  dateISO: string; // "YYYY-MM-DD"
  time: string;
  category: CalendarEventCategory;
  repeat: "None" | "Daily" | "Weekly" | "Monthly" | "Yearly";
  scope: WorkspaceScope;
}

export type ReminderGroup = "Today" | "Upcoming" | "Completed";

export interface ReminderItem {
  id: string;
  title: string;
  dateISO: string;
  time: string;
  displayTime: string;
  linkedTo: "Tasks" | "Bills" | "Goals" | "Calendar" | "Health";
  repeat: string;
  notifyBy: "Push" | "Email" | "Email + Push";
  group: ReminderGroup;
}

export type NoteFontStyle = "Inter" | "Serif" | "Mono";
export type NoteTextSize = "15px" | "18px" | "22px";

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  folder: "Work" | "Travel" | "Personal" | string;
  date: string;
  dateISO: string;
  pinned: boolean;
  archived?: boolean;
  fontStyle?: NoteFontStyle;
  textSize?: NoteTextSize;
  checklist: { id: string; text: string; done: boolean }[];
}

/** How a letter looks. Empty `paper` / `ink` mean "use the theme's color". */
export interface LetterDesign {
  theme: string;
  paper: string;
  ink: string;
  font: string;
  align: "left" | "center";
  pattern: "none" | "hearts" | "dots" | "lines" | "grid";
  frame: "polaroid" | "rounded" | "plain";
  stickers: string[];
}

/** A monthly letter. `month` is the month it's written for, "YYYY-MM". */
export interface LetterItem {
  id: string;
  month: string;
  to: string;
  title: string;
  body: string;
  signoff: string;
  design: LetterDesign;
  /** Ids of photos stored by /api/letters/photos. */
  photos: { id: string; caption: string }[];
  /** Set once the letter has been handed over. */
  given: boolean;
}

export interface MedicationItem {
  id: string;
  name: string;
  time: string;
  taken: boolean;
}

export interface HealthEntry {
  id: string;
  dateISO: string;
  sleepHours: number;
  waterGlasses: number;
  exerciseMinutes: number;
  exerciseNote: string;
  weightKg: number;
  mood: string;
  notes: string;
}

export interface HealthState {
  waterGlasses: number;
  waterGoal: number;
  sleepHours: number;
  sleepGoalHours: number;
  exerciseMinutes: number;
  exerciseSummary: string;
  weightKg: number;
  weightDeltaLabel: string;
  mood: string;
  moodLoggedAt: string;
  medications: MedicationItem[];
  entries: HealthEntry[];
}

export interface CycleHistoryItem {
  id: string;
  startISO: string;
  endISO: string;
  label: string;
  lengthDays: number;
}

export interface CycleState {
  averageLengthDays: number;
  periodLengthDays: number;
  lastPeriodStartISO: string;
  selectedTags: string[];
  savedToday: boolean;
  loggedDates: Record<string, string[]>;
  history: CycleHistoryItem[];
}

export interface PrayerEntry {
  id: string;
  text: string;
  answered: boolean;
}

export interface SpiritualCustomization {
  traditionPreset: "mindful" | "christian" | "islamic" | "buddhist" | "custom";
  traditionLabel: string;
  reflectionBadge: string;
  reflectionSource: string;
  reflectionQuote: string;
  journalTitle: string;
  practiceLabel: string;
  gatheringLabel: string;
  givingLabel: string;
}

export interface SpiritualState {
  markedReadToday: boolean;
  readingDay: number;
  readingTotalDays: number;
  streaks: {
    practice: number;
    reading: number;
    meditation: number;
    gatheringWeeks: number;
  };
  prayers: PrayerEntry[];
  gratitudeNote: string;
  givingMonthTotal: number;
  fastingWindow: string;
  gatheringSchedule: string;
}

export interface SettingsState {
  fontFamily: FontFamilySetting;
  theme: ThemeSetting;
  density: LayoutDensity;
  enabledModules: Record<ModuleKey, boolean>;
  profile: {
    name: string;
    initials: string;
    email: string;
    /** Resized JPEG data URL, or "" when no photo is set. */
    photo: string;
    phone: string;
    /** ISO date (YYYY-MM-DD) or "". */
    birthday: string;
    street: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  };
  collapsedSidebarGroups: string[];
}

export interface AuthState {
  isSignedIn: boolean;
  userEmail: string;
  userName: string;
  pendingVerificationEmail: string | null;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  severity: "danger" | "warning" | "info";
  href: string;
  moduleKey: ModuleKey;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: "success" | "info" | "warning" | "error";
  actionLabel?: string;
  onAction?: () => void;
}

export interface GabayState {
  version: 2;
  darkMode: boolean;
  budgets: BudgetCategory[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  savingsHistory: SavingsContribution[];
  loans: LoanItem[];
  bills: BillRecord[];
  goals: GoalItem[];
  tasks: TaskItem[];
  schedule: ScheduleBlock[];
  planner: PlannerState;
  calendarEvents: CalendarEvent[];
  reminders: ReminderItem[];
  notes: NoteItem[];
  letters: LetterItem[];
  health: HealthState;
  cycle: CycleState;
  spiritual: SpiritualState;
  spiritualConfig: SpiritualCustomization;
  settings: SettingsState;
  auth: AuthState;
  widgetOrder: string[];
  hiddenWidgets: string[];
}
