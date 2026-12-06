/**
 * Campus Budget — rule-based financial engine.
 * Every number in the UI is derived from these pure functions over the user's real data.
 * All amounts are integer MNT.
 */
import type { Category, FinanceData, Transaction } from "./types";
import { CAT } from "./categories";
import {
  currentMonthUB, dayOf, daysInMonth, formatMNT, formatPct, monthLabel, monthOf, monthsBetween, shiftMonth, todayUB,
} from "./utils";

export type BudgetStatus = "ok" | "warn" | "over" | "none";

export function budgetStatus(spent: number, planned: number): BudgetStatus {
  if (!planned) return spent > 0 ? "none" : "none";
  const p = (spent / planned) * 100;
  if (p >= 100) return "over";
  if (p >= 70) return "warn";
  return "ok";
}

export const STATUS_COLOR: Record<BudgetStatus, string> = {
  ok: "#10B981",
  warn: "#F59E0B",
  over: "#EF4444",
  none: "#94A3B8",
};

export function txForMonth(data: FinanceData, month: string) {
  return data.transactions.filter((t) => monthOf(t.date) === month);
}

export interface CategoryAmount {
  category: Category;
  amount: number;
  count: number;
  share: number; // % of total
}

export interface DailyPoint {
  day: number;
  label: string;
  expense: number;
  income: number;
  prevExpense: number;
  cumExpense: number;
  cumIncome: number;
  prevCumExpense: number;
}

export interface MonthStats {
  month: string;
  income: number;
  expectedIncome: number;
  expense: number;
  net: number; // income - expense
  savingsMoved: number; // net contributions to goals this month (transfers, not expenses)
  available: number; // net - savingsMoved
  essential: number;
  nonEssential: number;
  expenseByCategory: CategoryAmount[];
  incomeByCategory: CategoryAmount[];
  daily: DailyPoint[];
  daysInMonth: number;
  daysElapsed: number;
  daysLeft: number;
  isCurrent: boolean;
  isPast: boolean;
  avgDaily: number;
  projectedExpense: number;
  projectedBalance: number;
  recommendedDaily: number;
  budgetTotal: number;
  budgetUsedPct: number;
  highest: CategoryAmount | null;
  txCount: number;
}

function groupByCategory(txs: Transaction[], cats: Map<string, Category>, total: number): CategoryAmount[] {
  const m = new Map<string, { amount: number; count: number }>();
  for (const t of txs) {
    const cur = m.get(t.categoryId) ?? { amount: 0, count: 0 };
    cur.amount += t.amount;
    cur.count += 1;
    m.set(t.categoryId, cur);
  }
  const out: CategoryAmount[] = [];
  for (const [id, v] of m) {
    const category = cats.get(id) ?? fallbackCategory(id);
    out.push({ category, amount: v.amount, count: v.count, share: total ? (v.amount / total) * 100 : 0 });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

export function fallbackCategory(id: string): Category {
  return { id, type: "expense", name: "Устсан ангилал", icon: "dots", color: "#94A3B8", essential: false, isDefault: false };
}

export function categoryMap(data: FinanceData) {
  return new Map(data.categories.map((c) => [c.id, c]));
}

export function budgetsFor(data: FinanceData, month: string) {
  return data.budgets.filter((b) => b.month === month);
}

export function computeMonth(data: FinanceData, month: string, savingsTarget = data.profile.monthlySavingsTarget): MonthStats {
  const cats = categoryMap(data);
  const txs = txForMonth(data, month);
  const prevTxs = txForMonth(data, shiftMonth(month, -1));
  const incomes = txs.filter((t) => t.type === "income");
  const expenses = txs.filter((t) => t.type === "expense");
  const income = sum(incomes.map((t) => t.amount));
  const expense = sum(expenses.map((t) => t.amount));
  const essential = sum(expenses.filter((t) => t.essential).map((t) => t.amount));
  const savingsMoved = sum(data.contributions.filter((c) => monthOf(c.date) === month).map((c) => c.amount));

  const today = todayUB();
  const cur = currentMonthUB();
  const dim = daysInMonth(month);
  const isCurrent = month === cur;
  const isPast = month < cur;
  const daysElapsed = isCurrent ? dayOf(today) : isPast ? dim : 0;
  const daysLeft = isCurrent ? dim - dayOf(today) : isPast ? 0 : dim;

  // daily series
  const prevDim = daysInMonth(shiftMonth(month, -1));
  const daily: DailyPoint[] = [];
  let cum = 0;
  let cumInc = 0;
  let prevCum = 0;
  for (let d = 1; d <= dim; d++) {
    const dayExp = sum(expenses.filter((t) => dayOf(t.date) === d).map((t) => t.amount));
    const dayInc = sum(incomes.filter((t) => dayOf(t.date) === d).map((t) => t.amount));
    const prevExp = d <= prevDim
      ? sum(prevTxs.filter((t) => t.type === "expense" && dayOf(t.date) === d).map((t) => t.amount))
      : 0;
    cum += dayExp;
    cumInc += dayInc;
    prevCum += prevExp;
    daily.push({ day: d, label: `${d}`, expense: dayExp, income: dayInc, prevExpense: prevExp, cumExpense: cum, cumIncome: cumInc, prevCumExpense: prevCum });
  }

  // Fixed costs (rent, tuition, recurring) are not extrapolated when projecting.
  const isFixed = (t: Transaction) => t.recurringId !== null || t.categoryId === CAT.rent || t.categoryId === CAT.tuition;
  const variable = sum(expenses.filter((t) => !isFixed(t)).map((t) => t.amount));
  const avgDaily = daysElapsed ? expense / daysElapsed : 0;
  const avgVariable = daysElapsed ? variable / daysElapsed : 0;
  const projectedExpense = isCurrent ? Math.round(expense + avgVariable * daysLeft) : expense;
  // Expected income for the rest of the current month: active recurring income not yet received,
  // and at least the monthly income the user declared in their profile.
  let expectedIncome = income;
  if (isCurrent) {
    const pending = sum(data.recurring
      .filter((r) => r.active && r.type === "income" && !r.generatedMonths.includes(month) && r.startMonth <= month)
      .map((r) => r.amount));
    expectedIncome = Math.max(income + pending, data.profile.monthlyIncomeTarget || 0);
  }
  const projectedBalance = expectedIncome - projectedExpense;
  const spendable = expectedIncome - expense - Math.max(0, savingsTarget);
  const recommendedDaily = isCurrent && daysLeft > 0 ? Math.max(0, Math.floor(spendable / daysLeft / 100) * 100) : 0;

  const monthBudgets = budgetsFor(data, month);
  const budgetTotal = sum(monthBudgets.map((b) => b.amount));
  const expenseByCategory = groupByCategory(expenses, cats, expense);

  return {
    month,
    income,
    expectedIncome,
    expense,
    net: income - expense,
    savingsMoved,
    available: income - expense - savingsMoved,
    essential,
    nonEssential: expense - essential,
    expenseByCategory,
    incomeByCategory: groupByCategory(incomes, cats, income),
    daily,
    daysInMonth: dim,
    daysElapsed,
    daysLeft,
    isCurrent,
    isPast,
    avgDaily: Math.round(avgDaily),
    projectedExpense,
    projectedBalance,
    recommendedDaily,
    budgetTotal,
    budgetUsedPct: budgetTotal ? (expense / budgetTotal) * 100 : 0,
    highest: expenseByCategory[0] ?? null,
    txCount: txs.length,
  };
}

export interface BudgetLine {
  category: Category;
  planned: number;
  spent: number;
  remaining: number;
  pct: number;
  status: BudgetStatus;
  budgetId: string | null;
}

export function budgetLines(data: FinanceData, month: string): BudgetLine[] {
  const cats = categoryMap(data);
  const spentBy = new Map<string, number>();
  for (const t of txForMonth(data, month)) {
    if (t.type !== "expense") continue;
    spentBy.set(t.categoryId, (spentBy.get(t.categoryId) ?? 0) + t.amount);
  }
  const lines: BudgetLine[] = [];
  const seen = new Set<string>();
  for (const b of budgetsFor(data, month)) {
    const category = cats.get(b.categoryId);
    if (!category) continue;
    const spent = spentBy.get(b.categoryId) ?? 0;
    seen.add(b.categoryId);
    lines.push({
      category, planned: b.amount, spent, remaining: b.amount - spent,
      pct: b.amount ? (spent / b.amount) * 100 : 0, status: budgetStatus(spent, b.amount), budgetId: b.id,
    });
  }
  // Categories with spending but no budget
  for (const [id, spent] of spentBy) {
    if (seen.has(id)) continue;
    const category = cats.get(id) ?? fallbackCategory(id);
    lines.push({ category, planned: 0, spent, remaining: -spent, pct: 0, status: "none", budgetId: null });
  }
  return lines.sort((a, b) => b.planned - a.planned || b.spent - a.spent);
}

export interface CategoryChange {
  category: Category;
  current: number;
  previous: number;
  change: number; // %
  diff: number;
}

export function compareWithPrevious(data: FinanceData, month: string): CategoryChange[] {
  const cats = categoryMap(data);
  const cur = new Map<string, number>();
  const prev = new Map<string, number>();
  const prevMonth = shiftMonth(month, -1);
  for (const t of data.transactions) {
    if (t.type !== "expense") continue;
    const m = monthOf(t.date);
    if (m === month) cur.set(t.categoryId, (cur.get(t.categoryId) ?? 0) + t.amount);
    else if (m === prevMonth) prev.set(t.categoryId, (prev.get(t.categoryId) ?? 0) + t.amount);
  }
  const ids = new Set([...cur.keys(), ...prev.keys()]);
  return [...ids]
    .map((id) => {
      const c = cur.get(id) ?? 0;
      const p = prev.get(id) ?? 0;
      return { category: cats.get(id) ?? fallbackCategory(id), current: c, previous: p, diff: c - p, change: p ? ((c - p) / p) * 100 : 0 };
    })
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
}

/** Minimum the user is willing to spend in a category; never recommend cutting below it. */
export function minimumFor(data: FinanceData, categoryId: string, current: number) {
  const explicit = data.preferences.minimums[categoryId];
  if (typeof explicit === "number") return Math.min(explicit, current);
  const cat = data.categories.find((c) => c.id === categoryId);
  // Defaults: essentials keep 80% of current spending, non-essentials 40%.
  return Math.round(current * (cat?.essential ? 0.8 : 0.4));
}

export interface SavingOpportunity {
  category: Category;
  current: number;
  reducePct: number;
  saving: number;
}

export function savingOpportunities(data: FinanceData, month: string): SavingOpportunity[] {
  const stats = computeMonth(data, month);
  const out: SavingOpportunity[] = [];
  for (const c of stats.expenseByCategory) {
    if (c.category.essential || c.amount < 10_000) continue;
    const min = minimumFor(data, c.category.id, c.amount);
    const reducePct = 25;
    const saving = Math.min(Math.round((c.amount * reducePct) / 100 / 1000) * 1000, c.amount - min);
    if (saving >= 1000) out.push({ category: c.category, current: c.amount, reducePct: Math.round((saving / c.amount) * 100), saving });
  }
  return out.sort((a, b) => b.saving - a.saving);
}

export type InsightTone = "info" | "success" | "warning" | "danger";
export interface Insight {
  id: string;
  tone: InsightTone;
  kind: "highest" | "saving" | "overspend" | "budget" | "trend" | "daily" | "projection" | "essential" | "positive";
  title: string;
  text: string;
  amount?: number;
}

const q = (name: string) => `«${name}»`;

/** Build recommendations strictly from the user's data. Returns [] when there is nothing to say. */
export function buildInsights(data: FinanceData, month: string): Insight[] {
  const s = computeMonth(data, month);
  const out: Insight[] = [];
  if (s.txCount === 0) return out;

  if (s.highest) {
    out.push({
      id: "highest", tone: "info", kind: "highest", title: "Хамгийн их зардал",
      text: `${s.isCurrent ? "Энэ сард" : `${monthLabel(month)}д`} та ${q(s.highest.category.name)} ангилалд ${formatMNT(s.highest.amount)} зарцуулсан нь нийт зарлагын ${formatPct(s.highest.share)} байна.`,
      amount: s.highest.amount,
    });
  }

  if (s.isCurrent && s.daysLeft > 0 && s.income > 0) {
    if (s.recommendedDaily > 0) {
      out.push({
        id: "daily", tone: "info", kind: "daily", title: "Өдрийн зарцуулалтын хязгаар",
        text: `Сарын үлдсэн ${s.daysLeft} хоногт өдөрт ${formatMNT(s.recommendedDaily)}-өөс хэтрүүлэхгүй зарцуулахыг зөвлөж байна.`,
        amount: s.recommendedDaily,
      });
    } else {
      out.push({
        id: "daily", tone: "danger", kind: "daily", title: "Хуримтлалын зорилт эрсдэлтэй",
        text: `Энэ сарын хуримтлалын зорилтоо биелүүлэхийн тулд сарын үлдсэн хугацаанд нэмэлт зардал гаргахгүй байхыг зөвлөж байна.`,
      });
    }
  }

  const over = budgetLines(data, month).filter((l) => l.planned > 0 && l.spent > l.planned);
  const overTotal = s.budgetTotal ? s.expense - s.budgetTotal : 0;
  if (s.budgetTotal && overTotal > 0) {
    out.push({
      id: "overspend", tone: "danger", kind: "overspend", title: "Төсөв хэтэрсэн",
      text: `Сарын нийт төсвөө ${formatMNT(overTotal)}-өөр хэтрүүлсэн байна.`, amount: overTotal,
    });
  } else if (over.length) {
    const top = over.sort((a, b) => b.spent - b.planned - (a.spent - a.planned))[0];
    out.push({
      id: "overspend", tone: "danger", kind: "overspend", title: "Ангиллын төсөв хэтэрсэн",
      text: `${q(top.category.name)} ангиллын төсвийг ${formatMNT(top.spent - top.planned)}-өөр хэтрүүлсэн байна.`,
      amount: top.spent - top.planned,
    });
  }

  const warn = budgetLines(data, month).filter((l) => l.status === "warn").sort((a, b) => b.pct - a.pct)[0];
  if (warn) {
    out.push({
      id: "budget", tone: "warning", kind: "budget", title: "Төсвийн анхааруулга",
      text: `${q(warn.category.name)} ангиллын төсвийн ${formatPct(warn.pct)}-ийг зарцуулсан байна.${s.isCurrent ? " Сарын үлдсэн хугацаанд зардлаа хянахыг зөвлөж байна." : ""}`,
    });
  }

  const opp = savingOpportunities(data, month)[0];
  if (opp) {
    out.push({
      id: "saving", tone: "success", kind: "saving", title: "Хэмнэх боломж",
      text: `${q(opp.category.name)} ангиллын зардлаа ${formatPct(opp.reducePct)}-иар бууруулбал ${formatMNT(opp.saving)} хэмнэх боломжтой.`,
      amount: opp.saving,
    });
  }

  const prevHas = data.transactions.some((t) => monthOf(t.date) === shiftMonth(month, -1));
  if (prevHas && !s.isCurrent) {
    const changes = compareWithPrevious(data, month).filter((c) => c.previous > 0 && c.current > 0 && Math.abs(c.change) >= 5);
    const down = changes.filter((c) => c.change < 0).sort((a, b) => a.change - b.change)[0];
    const up = changes.filter((c) => c.change > 0).sort((a, b) => b.diff - a.diff)[0];
    if (down) {
      out.push({
        id: "trend-down", tone: "success", kind: "trend", title: "Эерэг өөрчлөлт",
        text: `Өмнөх сартай харьцуулахад ${q(down.category.name)} ангиллын зардал ${formatPct(Math.abs(down.change))}-иар буурсан байна.`,
      });
    }
    if (up) {
      out.push({
        id: "trend-up", tone: "warning", kind: "trend", title: "Зардал өссөн",
        text: `Өмнөх сартай харьцуулахад ${q(up.category.name)} ангиллын зардал ${formatPct(up.change)}-иар өссөн байна.`,
      });
    }
  }

  if (s.isCurrent && s.daysElapsed >= 3 && s.income > 0) {
    out.push({
      id: "projection", tone: s.projectedBalance >= 0 ? "info" : "danger", kind: "projection", title: "Сарын эцсийн төсөөлөл",
      text: s.projectedBalance >= 0
        ? `Одоогийн хурдаар зарцуулбал сарын эцэст ойролцоогоор ${formatMNT(s.projectedBalance)} үлдэх төлөвтэй байна${s.expectedIncome > s.income ? " (хүлээгдэж буй орлогыг тооцов)" : ""}.`
        : `Одоогийн хурдаар зарцуулбал сарын эцэст ойролцоогоор ${formatMNT(Math.abs(s.projectedBalance))}-өөр дутах төлөвтэй байна.`,
      amount: s.projectedBalance,
    });
  }

  if (s.expense > 0 && s.nonEssential / s.expense >= 0.25) {
    out.push({
      id: "essential", tone: "warning", kind: "essential", title: "Зайлшгүй бус зардал",
      text: `Нийт зарлагын ${formatPct((s.nonEssential / s.expense) * 100)} нь зайлшгүй бус зардал байна. Энэ хэсгийг багасгаснаар хуримтлалаа нэмэгдүүлэх боломжтой.`,
    });
  }

  if (s.isPast && s.income > 0 && s.net > 0) {
    out.push({
      id: "positive", tone: "success", kind: "positive", title: "Сайн үр дүн",
      text: `Та орлогынхоо ${formatPct((s.net / s.income) * 100, 1)} буюу ${formatMNT(s.net)}-ийг хэмнэж чадсан байна.`,
      amount: s.net,
    });
  }

  return out;
}

export function monthlySummary(data: FinanceData, month: string): string | null {
  const s = computeMonth(data, month);
  if (!s.txCount) return null;
  const when = s.isCurrent ? "Та энэ сард" : `Та ${monthLabel(month)}д`;
  const parts: string[] = [];
  parts.push(`${when} ${formatMNT(s.income)}-ийн орлого олж, ${formatMNT(s.expense)} зарцуулсан байна.`);
  if (s.income > 0 && s.net >= 0) {
    parts.push(`Нийт орлогын ${formatPct((s.net / s.income) * 100, 1)} буюу ${formatMNT(s.net)} нь үлдсэн байна.`);
  } else if (s.net < 0) {
    parts.push(`Зарлага орлогоос ${formatMNT(Math.abs(s.net))}-өөр давсан байна.`);
  }
  const opps = savingOpportunities(data, month).slice(0, 2);
  if (opps.length) {
    const names = opps.map((o) => q(o.category.name)).join(" болон ");
    parts.push(`Дараа сард ${names} ангиллын зардлаа зохицуулснаар хуримтлалаа ${formatMNT(sum(opps.map((o) => o.saving)))} хүртэл нэмэгдүүлэх боломжтой.`);
  }
  return parts.join(" ");
}

/** Suggest next month's budget: average of last up-to-3 months, trimmed by saving opportunities. */
export function recommendedBudget(data: FinanceData, month: string) {
  const cur = currentMonthUB();
  const withData = [0, -1, -2].map((d) => shiftMonth(month, d)).filter((m) => m <= cur && data.transactions.some((t) => monthOf(t.date) === m));
  // An unfinished current month would drag the averages down, so prefer completed months.
  const complete = withData.filter((m) => m < cur);
  const months = complete.length ? complete : withData;
  const totals = new Map<string, number>();
  for (const m of months) {
    for (const t of txForMonth(data, m)) {
      if (t.type !== "expense") continue;
      totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
    }
  }
  const opp = new Map(savingOpportunities(data, month).map((o) => [o.category.id, o.reducePct]));
  const cats = categoryMap(data);
  return [...totals.entries()]
    .map(([id, total]) => {
      const avg = total / Math.max(1, months.length);
      const cut = opp.get(id) ?? 0;
      const amount = Math.round((avg * (1 - cut / 100)) / 5000) * 5000;
      return { category: cats.get(id) ?? fallbackCategory(id), amount: Math.max(amount, 0) };
    })
    .filter((x) => x.amount > 0 && cats.has(x.category.id))
    .sort((a, b) => b.amount - a.amount);
}

export function goalProgress(data: FinanceData, goalId: string) {
  const g = data.goals.find((x) => x.id === goalId);
  if (!g) return { saved: 0, pct: 0, remaining: 0, monthly: 0, monthsLeft: 0 };
  const saved = g.initialAmount + sum(data.contributions.filter((c) => c.goalId === goalId).map((c) => c.amount));
  const remaining = Math.max(0, g.target - saved);
  const monthsLeft = Math.max(1, monthsBetween(currentMonthUB(), g.targetDate.slice(0, 7)) + 1);
  return {
    saved,
    pct: g.target ? Math.min(100, (saved / g.target) * 100) : 0,
    remaining,
    monthly: remaining ? Math.ceil(remaining / monthsLeft / 1000) * 1000 : 0,
    monthsLeft,
  };
}

/** Months that have any data, newest first (always includes the current month). */
export function availableMonths(data: FinanceData) {
  const set = new Set<string>([currentMonthUB()]);
  for (const t of data.transactions) set.add(monthOf(t.date));
  for (const b of data.budgets) set.add(b.month);
  return [...set].sort().reverse();
}

export function sum(xs: number[]) {
  let s = 0;
  for (const x of xs) s += x;
  return s;
}
