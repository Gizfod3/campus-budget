export type TxType = "income" | "expense";

export interface Category {
  id: string;
  type: TxType;
  name: string;
  icon: string; // lucide icon key from ICONS map
  color: string; // hex
  essential: boolean; // default classification for expenses
  isDefault: boolean;
  key?: string; // stable key for built-in categories
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number; // integer MNT
  categoryId: string;
  date: string; // YYYY-MM-DD (Asia/Ulaanbaatar)
  description: string;
  essential: boolean; // only meaningful for expenses
  recurringId: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  dayOfMonth: number; // 1-28
  description: string;
  essential: boolean;
  startMonth: string; // YYYY-MM
  active: boolean;
  generatedMonths: string[]; // months already materialised — prevents duplicates even after a user deletes one
}

export interface Budget {
  id: string;
  month: string; // YYYY-MM
  categoryId: string;
  amount: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  initialAmount: number;
  targetDate: string; // YYYY-MM-DD
  icon: string;
  color: string;
  createdAt: string;
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amount: number; // positive = deposit, negative = withdraw
  date: string;
  note: string;
}

export type NotificationKind =
  | "budget"
  | "rent"
  | "recurring"
  | "goal"
  | "report"
  | "unusual";

export interface NotificationPrefs {
  budget: boolean;
  rent: boolean;
  recurring: boolean;
  goal: boolean;
  report: boolean;
  unusual: boolean;
}

export interface Profile {
  name: string;
  university: string;
  email: string;
  monthlyIncomeTarget: number;
  monthlySavingsTarget: number;
  incomeSources: string[];
}

export interface Preferences {
  theme: "light" | "dark" | "system";
  hideBalance: boolean;
  notifications: NotificationPrefs;
  minimums: Record<string, number>; // categoryId -> min monthly amount the user will not go below
}

export interface FinanceData {
  version: number;
  onboarded: boolean;
  isDemo: boolean;
  profile: Profile;
  preferences: Preferences;
  categories: Category[];
  transactions: Transaction[];
  recurring: RecurringRule[];
  budgets: Budget[];
  goals: SavingsGoal[];
  contributions: SavingsContribution[];
  readNotifications: string[];
  dismissedNotifications: string[];
}
