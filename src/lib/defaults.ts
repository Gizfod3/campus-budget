import { DEFAULT_CATEGORIES } from "./categories";
import type { FinanceData, Preferences } from "./types";

export function defaultPreferences(): Preferences {
  return {
    theme: "system",
    hideBalance: false,
    notifications: { budget: true, rent: true, recurring: true, goal: true, report: true, unusual: true },
    minimums: {},
  };
}

export function emptyData(): FinanceData {
  return {
    version: 1,
    onboarded: false,
    isDemo: false,
    profile: { name: "", university: "", email: "", monthlyIncomeTarget: 0, monthlySavingsTarget: 0, incomeSources: [] },
    preferences: defaultPreferences(),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    recurring: [],
    budgets: [],
    goals: [],
    contributions: [],
    readNotifications: [],
    dismissedNotifications: [],
  };
}
