"use client";
import { useMemo } from "react";
import { useFinance, useUI } from "@/lib/store";
import { buildInsights, budgetLines, computeMonth } from "@/lib/finance";

/** Memoised month analytics for the selected month. Recomputes whenever data changes. */
export function useMonthData(monthOverride?: string) {
  const data = useFinance();
  const selected = useUI((s) => s.month);
  const month = monthOverride ?? selected;
  const deps = [data.transactions, data.budgets, data.categories, data.contributions, data.profile.monthlySavingsTarget, data.preferences.minimums, month];
  /* eslint-disable react-hooks/exhaustive-deps */
  const stats = useMemo(() => computeMonth(data, month), deps);
  const lines = useMemo(() => budgetLines(data, month), deps);
  const insights = useMemo(() => buildInsights(data, month), deps);
  /* eslint-enable react-hooks/exhaustive-deps */
  return { data, month, stats, lines, insights };
}
