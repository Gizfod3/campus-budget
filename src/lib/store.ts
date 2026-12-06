"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Budget, Category, FinanceData, Preferences, Profile, RecurringRule, SavingsContribution, SavingsGoal, Transaction, TxType,
} from "./types";
import { emptyData } from "./defaults";
import { buildDemoData } from "./demo";
import { CAT } from "./categories";
import { currentMonthUB, dateInMonth, monthOf, shiftMonth, todayUB, uid } from "./utils";

export interface TxInput {
  type: TxType;
  amount: number;
  categoryId: string;
  date: string;
  description: string;
  essential: boolean;
  recurring: boolean;
}

export interface OnboardingInput {
  name: string;
  university: string;
  income: number;
  incomeSources: string[];
  expenses: Record<string, number>; // categoryId -> monthly amount
  savingsTarget: number;
}

interface Actions {
  replaceAll: (data: FinanceData) => void;
  addTransaction: (input: TxInput) => Transaction;
  updateTransaction: (id: string, input: TxInput) => void;
  deleteTransaction: (id: string) => Transaction | undefined;
  restoreTransaction: (tx: Transaction) => void;
  materializeRecurring: () => number;
  setRecurringActive: (id: string, active: boolean) => void;
  deleteRecurring: (id: string) => void;
  addCategory: (c: Omit<Category, "id" | "isDefault">) => Category;
  updateCategory: (id: string, patch: Partial<Omit<Category, "id" | "isDefault" | "type">>) => void;
  deleteCategory: (id: string) => void;
  setBudget: (month: string, categoryId: string, amount: number) => void;
  removeBudget: (month: string, categoryId: string) => void;
  copyBudget: (from: string, to: string) => number;
  applyBudgetPlan: (month: string, lines: { categoryId: string; amount: number }[]) => void;
  addGoal: (g: Omit<SavingsGoal, "id" | "createdAt">) => void;
  updateGoal: (id: string, patch: Partial<Omit<SavingsGoal, "id" | "createdAt">>) => void;
  deleteGoal: (id: string) => void;
  addContribution: (c: Omit<SavingsContribution, "id">) => void;
  deleteContribution: (id: string) => void;
  updateProfile: (p: Partial<Profile>) => void;
  updatePreferences: (p: Partial<Preferences>) => void;
  markRead: (ids: string[]) => void;
  dismissNotification: (id: string) => void;
  completeOnboarding: (input: OnboardingInput) => void;
  loadDemo: () => void;
  clearDemo: () => void;
  resetAll: () => void;
}

export type FinanceStore = FinanceData & Actions;

export const STORAGE_PREFIX = "campus-budget:data:";

// Writes are paused while switching between user namespaces so an in-memory reset
// can never overwrite a user's saved data.
let persistPaused = false;
const guardedStorage = createJSONStorage(() => ({
  getItem: (k: string) => localStorage.getItem(k),
  setItem: (k: string, v: string) => { if (!persistPaused) localStorage.setItem(k, v); },
  removeItem: (k: string) => localStorage.removeItem(k),
}));

export const useFinance = create<FinanceStore>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      replaceAll: (data) => set({ ...data }),

      addTransaction: (input) => {
        const now = new Date().toISOString();
        let recurringId: string | null = null;
        const rules = [...get().recurring];
        if (input.recurring) {
          const rule: RecurringRule = {
            id: uid(), type: input.type, amount: input.amount, categoryId: input.categoryId,
            dayOfMonth: Math.min(28, Number(input.date.slice(8, 10))), description: input.description,
            essential: input.essential, startMonth: monthOf(input.date), active: true, generatedMonths: [monthOf(input.date)],
          };
          rules.push(rule);
          recurringId = rule.id;
        }
        const tx: Transaction = {
          id: uid(), type: input.type, amount: input.amount, categoryId: input.categoryId, date: input.date,
          description: input.description.trim(), essential: input.type === "expense" ? input.essential : false,
          recurringId, isDemo: false, createdAt: now,
        };
        set({ transactions: [tx, ...get().transactions], recurring: rules });
        return tx;
      },

      updateTransaction: (id, input) => {
        const { transactions, recurring } = get();
        const old = transactions.find((t) => t.id === id);
        if (!old) return;
        let recurringId = old.recurringId;
        let rules = recurring;
        if (input.recurring && !recurringId) {
          const rule: RecurringRule = {
            id: uid(), type: input.type, amount: input.amount, categoryId: input.categoryId,
            dayOfMonth: Math.min(28, Number(input.date.slice(8, 10))), description: input.description,
            essential: input.essential, startMonth: monthOf(input.date), active: true, generatedMonths: [monthOf(input.date)],
          };
          rules = [...recurring, rule];
          recurringId = rule.id;
        } else if (!input.recurring && recurringId) {
          // Stop future repetitions; keep history.
          rules = recurring.map((r) => (r.id === recurringId ? { ...r, active: false } : r));
          recurringId = null;
        } else if (input.recurring && recurringId) {
          rules = recurring.map((r) =>
            r.id === recurringId
              ? { ...r, amount: input.amount, categoryId: input.categoryId, description: input.description, essential: input.essential, type: input.type }
              : r,
          );
        }
        set({
          recurring: rules,
          transactions: transactions.map((t) =>
            t.id === id
              ? { ...t, type: input.type, amount: input.amount, categoryId: input.categoryId, date: input.date,
                  description: input.description.trim(), essential: input.type === "expense" ? input.essential : false, recurringId }
              : t,
          ),
        });
      },

      deleteTransaction: (id) => {
        const tx = get().transactions.find((t) => t.id === id);
        set({ transactions: get().transactions.filter((t) => t.id !== id) });
        return tx;
      },

      restoreTransaction: (tx) => {
        if (get().transactions.some((t) => t.id === tx.id)) return;
        set({ transactions: [tx, ...get().transactions] });
      },

      materializeRecurring: () => {
        const today = todayUB();
        const cur = currentMonthUB();
        const { recurring, transactions } = get();
        const created: Transaction[] = [];
        let changed = false;
        const rules = recurring.map((r) => {
          if (!r.active) return r;
          const generated = new Set(r.generatedMonths);
          let m = r.startMonth;
          let guard = 0;
          while (m <= cur && guard++ < 120) {
            const date = dateInMonth(m, r.dayOfMonth);
            const exists = transactions.some((t) => t.recurringId === r.id && monthOf(t.date) === m);
            if (!generated.has(m) && date <= today) {
              if (!exists) {
                created.push({
                  id: uid(), type: r.type, amount: r.amount, categoryId: r.categoryId, date,
                  description: r.description, essential: r.type === "expense" ? r.essential : false,
                  recurringId: r.id, isDemo: false, createdAt: new Date().toISOString(),
                });
              }
              generated.add(m);
              changed = true;
            }
            m = shiftMonth(m, 1);
          }
          return changed ? { ...r, generatedMonths: [...generated].sort() } : r;
        });
        if (changed) set({ recurring: rules, transactions: [...created, ...transactions] });
        return created.length;
      },

      setRecurringActive: (id, active) =>
        set({ recurring: get().recurring.map((r) => (r.id === id ? { ...r, active } : r)) }),

      deleteRecurring: (id) =>
        set({
          recurring: get().recurring.filter((r) => r.id !== id),
          transactions: get().transactions.map((t) => (t.recurringId === id ? { ...t, recurringId: null } : t)),
        }),

      addCategory: (c) => {
        const cat: Category = { ...c, id: uid(), isDefault: false };
        set({ categories: [...get().categories, cat] });
        return cat;
      },

      updateCategory: (id, patch) =>
        set({ categories: get().categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) }),

      deleteCategory: (id) => {
        const cat = get().categories.find((c) => c.id === id);
        if (!cat || cat.isDefault) return;
        const fallback = cat.type === "expense" ? CAT.other : CAT.otherIncome;
        set({
          categories: get().categories.filter((c) => c.id !== id),
          transactions: get().transactions.map((t) => (t.categoryId === id ? { ...t, categoryId: fallback } : t)),
          recurring: get().recurring.map((r) => (r.categoryId === id ? { ...r, categoryId: fallback } : r)),
          budgets: get().budgets.filter((b) => b.categoryId !== id),
        });
      },

      setBudget: (month, categoryId, amount) => {
        const budgets = get().budgets;
        const existing = budgets.find((b) => b.month === month && b.categoryId === categoryId);
        if (existing) {
          set({ budgets: budgets.map((b) => (b.id === existing.id ? { ...b, amount } : b)) });
        } else {
          const b: Budget = { id: uid(), month, categoryId, amount };
          set({ budgets: [...budgets, b] });
        }
      },

      removeBudget: (month, categoryId) =>
        set({ budgets: get().budgets.filter((b) => !(b.month === month && b.categoryId === categoryId)) }),

      copyBudget: (from, to) => {
        const src = get().budgets.filter((b) => b.month === from);
        if (!src.length) return 0;
        const rest = get().budgets.filter((b) => b.month !== to);
        set({ budgets: [...rest, ...src.map((b) => ({ ...b, id: uid(), month: to }))] });
        return src.length;
      },

      applyBudgetPlan: (month, lines) => {
        const rest = get().budgets.filter((b) => b.month !== month);
        set({
          budgets: [
            ...rest,
            ...lines.filter((l) => l.amount > 0).map((l) => ({ id: uid(), month, categoryId: l.categoryId, amount: Math.round(l.amount) })),
          ],
        });
      },

      addGoal: (g) => set({ goals: [...get().goals, { ...g, id: uid(), createdAt: new Date().toISOString() }] }),
      updateGoal: (id, patch) => set({ goals: get().goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }),
      deleteGoal: (id) =>
        set({
          goals: get().goals.filter((g) => g.id !== id),
          contributions: get().contributions.filter((c) => c.goalId !== id),
        }),
      addContribution: (c) => set({ contributions: [...get().contributions, { ...c, id: uid() }] }),
      deleteContribution: (id) => set({ contributions: get().contributions.filter((c) => c.id !== id) }),

      updateProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      updatePreferences: (p) => set({ preferences: { ...get().preferences, ...p } }),

      markRead: (ids) => set({ readNotifications: [...new Set([...get().readNotifications, ...ids])] }),
      dismissNotification: (id) =>
        set({ dismissedNotifications: [...new Set([...get().dismissedNotifications, id])] }),

      completeOnboarding: (input) => {
        const month = currentMonthUB();
        const base = emptyData();
        const email = get().profile.email;
        const budgets: Budget[] = Object.entries(input.expenses)
          .filter(([, v]) => v > 0)
          .map(([categoryId, amount]) => ({ id: uid(), month, categoryId, amount }));
        set({
          ...base,
          onboarded: true,
          isDemo: false,
          profile: {
            name: input.name.trim(), university: input.university.trim(), email,
            monthlyIncomeTarget: input.income, monthlySavingsTarget: input.savingsTarget, incomeSources: input.incomeSources,
          },
          preferences: get().preferences,
          budgets,
        });
      },

      loadDemo: () => {
        const demo = buildDemoData();
        const email = get().profile.email;
        set({ ...demo, profile: { ...demo.profile, email: email || demo.profile.email }, preferences: { ...demo.preferences, theme: get().preferences.theme } });
      },

      clearDemo: () => {
        const s = get();
        set({
          isDemo: false,
          transactions: s.transactions.filter((t) => !t.isDemo),
          recurring: [],
          goals: [],
          contributions: [],
          budgets: [],
          readNotifications: [],
          dismissedNotifications: [],
        });
      },

      resetAll: () => set({ ...emptyData() }),
    }),
    {
      name: `${STORAGE_PREFIX}guest`,
      storage: guardedStorage,
      skipHydration: true,
      version: 1,
      partialize: (s) => {
        // persist data only, not actions
        const { version, onboarded, isDemo, profile, preferences, categories, transactions, recurring, budgets, goals, contributions, readNotifications, dismissedNotifications } = s;
        return { version, onboarded, isDemo, profile, preferences, categories, transactions, recurring, budgets, goals, contributions, readNotifications, dismissedNotifications };
      },
    },
  ),
);

/** Point the persisted store at a specific user's namespace and load it. */
export async function bindStoreToUser(userId: string) {
  persistPaused = true;
  // reset in-memory state before loading the new namespace so data never leaks between users
  useFinance.setState({ ...emptyData() });
  useFinance.persist.setOptions({ name: `${STORAGE_PREFIX}${userId}` });
  persistPaused = false;
  await useFinance.persist.rehydrate();
}

export function unbindStore() {
  persistPaused = true;
  useFinance.setState({ ...emptyData() });
  useFinance.persist.setOptions({ name: `${STORAGE_PREFIX}guest` });
  persistPaused = false;
}

export function getData(): FinanceData {
  const s = useFinance.getState();
  return {
    version: s.version, onboarded: s.onboarded, isDemo: s.isDemo, profile: s.profile, preferences: s.preferences,
    categories: s.categories, transactions: s.transactions, recurring: s.recurring, budgets: s.budgets, goals: s.goals,
    contributions: s.contributions, readNotifications: s.readNotifications, dismissedNotifications: s.dismissedNotifications,
  };
}

/* ---------------- UI state ---------------- */

interface UIState {
  month: string;
  setMonth: (m: string) => void;
  sheet: { open: boolean; type: TxType; editId: string | null };
  openSheet: (type?: TxType, editId?: string | null) => void;
  closeSheet: () => void;
}

export const useUI = create<UIState>()((set) => ({
  month: currentMonthUB(),
  setMonth: (month) => set({ month }),
  sheet: { open: false, type: "expense", editId: null },
  openSheet: (type = "expense", editId = null) => set({ sheet: { open: true, type, editId } }),
  closeSheet: () => set((s) => ({ sheet: { ...s.sheet, open: false } })),
}));
