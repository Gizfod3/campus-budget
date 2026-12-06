/**
 * Demo dataset for a Mongolian university student.
 * Previous month matches the reference figures exactly:
 *   income 1,050,000₮ · expenses 920,000₮ · remaining 130,000₮.
 * The month before it is used for comparisons; the current month is filled up to today.
 * Every generated record has isDemo = true.
 */
import { CAT, DEFAULT_CATEGORIES } from "./categories";
import type { Budget, FinanceData, RecurringRule, SavingsContribution, SavingsGoal, Transaction } from "./types";
import { currentMonthUB, dateInMonth, daysInMonth, monthOf, shiftMonth, todayUB, uid } from "./utils";
import { defaultPreferences } from "./defaults";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Split total into n parts (multiples of 500) that sum exactly to total. */
function split(total: number, n: number, r: () => number) {
  const weights = Array.from({ length: n }, () => 0.5 + r());
  const wsum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) => Math.max(500, Math.round(((total * w) / wsum) / 500) * 500));
  const diff = total - parts.reduce((a, b) => a + b, 0);
  parts[parts.length - 1] += diff;
  return parts;
}

const DESCRIPTIONS: Record<string, string[]> = {
  [CAT.food]: ["Супермаркетаас хүнс", "Гуанзны үдийн хоол", "Кофе", "Талх, сүү", "Оройн хоол", "Хоол хүргэлт", "Жимс, ногоо", "Цайны газар"],
  [CAT.transport]: ["Автобусны карт цэнэглэлт", "Такси", "Автобусны карт цэнэглэлт"],
  [CAT.supplies]: ["Сурах бичиг", "Дэвтэр, үзэг", "Хэвлэл, хувилалт", "Лабораторийн хэрэглэл"],
  [CAT.fun]: ["Кино театр", "Найзуудтайгаа кафе", "Спорт заалны эрх", "Концертын тасалбар"],
  [CAT.other]: ["Үсчин", "Найздаа бэлэг", "Ахуйн хэрэглээ"],
  [CAT.clothes]: ["Өвлийн малгай, бээлий", "Пүүз"],
  [CAT.health]: ["Эмийн сан"],
};

interface MonthPlan {
  family: number;
  parttime: number[]; // payments
  stipend: number;
  expenses: Partial<Record<keyof typeof CAT, [number, number]>>; // [total, count]
}

const RULE_IDS = {
  rent: "00000000-0000-4000-9000-000000000001",
  family: "00000000-0000-4000-9000-000000000002",
  phone: "00000000-0000-4000-9000-000000000003",
  stipend: "00000000-0000-4000-9000-000000000004",
};

export function buildDemoData(): FinanceData {
  const now = new Date().toISOString();
  const cur = currentMonthUB();
  const prev = shiftMonth(cur, -1);
  const prev2 = shiftMonth(cur, -2);
  const today = todayUB();
  const r = rng(20261);
  const txs: Transaction[] = [];

  const add = (
    type: "income" | "expense", amount: number, categoryId: string, date: string, description: string,
    recurringId: string | null = null,
  ) => {
    if (date > today) return;
    const cat = DEFAULT_CATEGORIES.find((c) => c.id === categoryId)!;
    txs.push({
      id: uid(), type, amount, categoryId, date, description, essential: type === "expense" ? cat.essential : false,
      recurringId, isDemo: true, createdAt: now,
    });
  };

  const plans: [string, MonthPlan][] = [
    [prev2, {
      family: 600_000, parttime: [175_000, 175_000], stipend: 100_000,
      expenses: { food: [300_000, 24], transport: [65_000, 9], supplies: [95_000, 4], fun: [70_000, 6], other: [40_000, 3] },
    }],
    [prev, {
      family: 600_000, parttime: [175_000, 175_000], stipend: 100_000,
      expenses: { food: [280_000, 22], transport: [60_000, 8], supplies: [75_000, 4], fun: [80_000, 5], other: [50_000, 3] },
    }],
    [cur, {
      family: 600_000, parttime: [175_000, 175_000], stipend: 100_000,
      expenses: { food: [265_000, 22], transport: [58_000, 8], supplies: [60_000, 3], fun: [70_000, 5], other: [45_000, 3] },
    }],
  ];

  for (const [month, plan] of plans) {
    const dim = daysInMonth(month);
    // fixed & recurring
    add("expense", 350_000, CAT.rent, dateInMonth(month, 1), "Сарын байрны түрээс", RULE_IDS.rent);
    add("expense", 25_000, CAT.phone, dateInMonth(month, 5), "Утасны дата багц", RULE_IDS.phone);
    add("income", plan.family, CAT.family, dateInMonth(month, 1), "Гэрээс илгээсэн мөнгө", RULE_IDS.family);
    add("income", plan.stipend, CAT.stipend, dateInMonth(month, 10), "Сургуулийн тэтгэлэг", RULE_IDS.stipend);
    add("income", plan.parttime[0], CAT.parttime, dateInMonth(month, 15), "Кофе шопын цагийн ажил");
    add("income", plan.parttime[1], CAT.parttime, dateInMonth(month, dim), "Кофе шопын цагийн ажил");

    for (const [key, spec] of Object.entries(plan.expenses)) {
      if (!spec) continue;
      const [total, count] = spec;
      const catId = CAT[key as keyof typeof CAT];
      const parts = split(total, count, r);
      const descs = DESCRIPTIONS[catId] ?? ["Бусад зардал"];
      parts.forEach((amount, i) => {
        const day = Math.min(dim, Math.max(1, Math.round(((i + 0.5 + (r() - 0.5) * 0.8) / count) * dim)));
        add("expense", amount, catId, dateInMonth(month, day), descs[i % descs.length]);
      });
    }
  }


  const recurring: RecurringRule[] = [
    { id: RULE_IDS.rent, type: "expense", amount: 350_000, categoryId: CAT.rent, dayOfMonth: 1, description: "Сарын байрны түрээс", essential: true, startMonth: prev2, active: true, generatedMonths: [] },
    { id: RULE_IDS.phone, type: "expense", amount: 25_000, categoryId: CAT.phone, dayOfMonth: 5, description: "Утасны дата багц", essential: true, startMonth: prev2, active: true, generatedMonths: [] },
    { id: RULE_IDS.family, type: "income", amount: 600_000, categoryId: CAT.family, dayOfMonth: 1, description: "Гэрээс илгээсэн мөнгө", essential: false, startMonth: prev2, active: true, generatedMonths: [] },
    { id: RULE_IDS.stipend, type: "income", amount: 100_000, categoryId: CAT.stipend, dayOfMonth: 10, description: "Сургуулийн тэтгэлэг", essential: false, startMonth: prev2, active: true, generatedMonths: [] },
  ];

  for (const rule of recurring) {
    rule.generatedMonths = [...new Set(txs.filter((t) => t.recurringId === rule.id).map((t) => monthOf(t.date)))];
  }

  const plan: [keyof typeof CAT, number][] = [
    ["rent", 350_000], ["food", 260_000], ["transport", 70_000], ["supplies", 80_000],
    ["phone", 25_000], ["fun", 70_000], ["other", 50_000],
  ];
  const budgets: Budget[] = [];
  for (const m of [prev2, prev, cur]) {
    for (const [k, amount] of plan) budgets.push({ id: uid(), month: m, categoryId: CAT[k], amount });
  }

  const goals: SavingsGoal[] = [
    { id: uid(), name: "Зөөврийн компьютер авах", target: 2_500_000, initialAmount: 750_000, targetDate: `${shiftMonth(cur, 6)}-30`.replace(/-(29|30|31)$/, "-28"), icon: "laptop", color: "#6366F1", createdAt: now },
    { id: uid(), name: "Яаралтай хэрэгцээний сан", target: 500_000, initialAmount: 220_000, targetDate: `${shiftMonth(cur, 3)}-28`, icon: "shield", color: "#10B981", createdAt: now },
    { id: uid(), name: "Зуны аялал", target: 800_000, initialAmount: 60_000, targetDate: `${shiftMonth(cur, 7)}-15`, icon: "plane", color: "#F59E0B", createdAt: now },
  ];
  const contributions: SavingsContribution[] = [
    { id: uid(), goalId: goals[0].id, amount: 50_000, date: dateInMonth(prev2, 28), note: "Хуримтлалд нэмсэн" },
    { id: uid(), goalId: goals[1].id, amount: 30_000, date: dateInMonth(prev2, 28), note: "Хуримтлалд нэмсэн" },
    { id: uid(), goalId: goals[2].id, amount: 20_000, date: dateInMonth(prev2, 29), note: "Хуримтлалд нэмсэн" },
  ];

  return {
    version: 1,
    onboarded: true,
    isDemo: true,
    profile: {
      name: "Тэмүүлэн",
      university: "Монгол Улсын Их Сургууль",
      email: "demo@campusbudget.mn",
      monthlyIncomeTarget: 1_050_000,
      monthlySavingsTarget: 150_000,
      incomeSources: [CAT.family, CAT.parttime, CAT.stipend],
    },
    preferences: defaultPreferences(),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: txs.sort((a, b) => (a.date < b.date ? 1 : -1)),
    recurring,
    budgets,
    goals,
    contributions,
    readNotifications: [],
    dismissedNotifications: [],
  };
}
