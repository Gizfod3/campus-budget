"use client";
import { useMemo } from "react";
import { useFinance } from "@/lib/store";
import { buildNotifications } from "@/lib/notifications";

export function useNotifications() {
  const s = useFinance();
  const list = useMemo(
    () => buildNotifications(s),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.transactions, s.budgets, s.goals, s.contributions, s.recurring, s.readNotifications, s.dismissedNotifications, s.preferences.notifications],
  );
  return { list, unread: list.filter((n) => !n.read).length };
}
