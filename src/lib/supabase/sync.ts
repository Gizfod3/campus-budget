"use client";
/**
 * Two-way bridge between the local Zustand store and Supabase/PostgreSQL.
 * - pull(): loads every row the signed-in user owns (RLS guarantees no one else's rows are visible)
 * - startPush(): watches store changes and upserts/deletes only the rows that changed.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useFinance } from "../store";
import { emptyData, defaultPreferences } from "../defaults";
import type { FinanceData } from "../types";

type Collection = "transactions" | "categories" | "recurring" | "budgets" | "goals" | "contributions";
const TABLES: Record<Collection, string> = {
  transactions: "transactions",
  categories: "categories",
  recurring: "recurring_transactions",
  budgets: "monthly_budgets",
  goals: "savings_goals",
  contributions: "savings_contributions",
};

const snake = (k: string) => k.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function toRow(obj: object, userId: string) {
  const row: Record<string, unknown> = { user_id: userId };
  for (const [k, v] of Object.entries(obj)) row[snake(k)] = v;
  return row;
}
function fromRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (k !== "user_id") out[camel(k)] = v;
  return out as T;
}

export async function pull(sb: SupabaseClient, userId: string, email: string): Promise<FinanceData> {
  const data = emptyData();
  const [profile, prefs, notif, ...rest] = await Promise.all([
    sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
    sb.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
    sb.from("notifications").select("*").eq("user_id", userId),
    ...(Object.keys(TABLES) as Collection[]).map((c) => sb.from(TABLES[c]).select("*").eq("user_id", userId)),
  ]);
  const err = [profile, prefs, notif, ...rest].find((r) => r.error)?.error;
  if (err) throw err;

  if (profile.data) {
    const p = profile.data as Record<string, unknown>;
    data.onboarded = Boolean(p.onboarded);
    data.isDemo = Boolean(p.is_demo);
    data.profile = {
      name: String(p.name ?? ""), university: String(p.university ?? ""), email,
      monthlyIncomeTarget: Number(p.monthly_income_target ?? 0), monthlySavingsTarget: Number(p.monthly_savings_target ?? 0),
      incomeSources: (p.income_sources as string[]) ?? [],
    };
  } else {
    data.profile.email = email;
  }
  if (prefs.data) {
    const p = prefs.data as Record<string, unknown>;
    data.preferences = {
      ...defaultPreferences(),
      theme: (p.theme as FinanceData["preferences"]["theme"]) ?? "system",
      hideBalance: Boolean(p.hide_balance),
      notifications: { ...defaultPreferences().notifications, ...((p.notifications as object) ?? {}) },
      minimums: (p.minimums as Record<string, number>) ?? {},
    };
  }
  for (const n of (notif.data ?? []) as { id: string; read: boolean; dismissed: boolean }[]) {
    if (n.read) data.readNotifications.push(n.id);
    if (n.dismissed) data.dismissedNotifications.push(n.id);
  }
  (Object.keys(TABLES) as Collection[]).forEach((c, i) => {
    const rows = (rest[i].data ?? []) as Record<string, unknown>[];
    if (c === "categories" && rows.length === 0) return; // keep defaults; they will be pushed
    (data as unknown as Record<string, unknown>)[c] = rows.map((r) => {
      const o = fromRow<Record<string, unknown>>(r);
      if ("amount" in o) o.amount = Number(o.amount);
      if ("target" in o) o.target = Number(o.target);
      if ("initialAmount" in o) o.initialAmount = Number(o.initialAmount);
      return o;
    });
  });
  return data;
}

export function startPush(sb: SupabaseClient, userId: string, onError: (msg: string) => void) {
  const queue = new Map<string, () => Promise<unknown>>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    const jobs = [...queue.values()];
    queue.clear();
    // Sequential so parents (goals) are written before children (contributions).
    (async () => { for (const j of jobs) await j(); })()
      .catch((e: { message?: string }) => onError(e?.message ?? "Синк хийхэд алдаа гарлаа"));
  };
  const schedule = (key: string, job: () => Promise<unknown>) => {
    queue.set(key, job);
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, 400);
  };
  const check = (r: { error: { message: string } | null }) => {
    if (r.error) throw r.error;
    return r;
  };

  const pushCollection = (c: Collection, next: { id: string }[], prev: { id: string }[]) => {
    const prevMap = new Map(prev.map((x) => [x.id, x]));
    const nextIds = new Set(next.map((x) => x.id));
    const upserts = next.filter((x) => prevMap.get(x.id) !== x);
    const deletes = prev.filter((x) => !nextIds.has(x.id)).map((x) => x.id);
    if (upserts.length) {
      const rows = upserts.map((x) => toRow(x, userId));
      schedule(`${c}:up:${upserts.map((u) => u.id).join(",")}`, async () =>
        check(await sb.from(TABLES[c]).upsert(rows, { onConflict: "user_id,id" })));
    }
    if (deletes.length) {
      schedule(`${c}:del:${deletes.join(",")}`, async () =>
        check(await sb.from(TABLES[c]).delete().eq("user_id", userId).in("id", deletes)));
    }
  };

  const pushProfile = (s: FinanceData) =>
    schedule("profile", async () =>
      check(await sb.from("profiles").upsert({
        id: userId, name: s.profile.name, university: s.profile.university,
        monthly_income_target: s.profile.monthlyIncomeTarget, monthly_savings_target: s.profile.monthlySavingsTarget,
        income_sources: s.profile.incomeSources, onboarded: s.onboarded, is_demo: s.isDemo,
      })));
  const pushPrefs = (s: FinanceData) =>
    schedule("prefs", async () =>
      check(await sb.from("user_preferences").upsert({
        user_id: userId, theme: s.preferences.theme, hide_balance: s.preferences.hideBalance,
        notifications: s.preferences.notifications, minimums: s.preferences.minimums,
      })));
  const pushNotifs = (s: FinanceData) =>
    schedule("notifs", async () => {
      const ids = new Set([...s.readNotifications, ...s.dismissedNotifications]);
      const rows = [...ids].map((id) => ({
        user_id: userId, id, read: s.readNotifications.includes(id), dismissed: s.dismissedNotifications.includes(id),
      }));
      if (rows.length) check(await sb.from("notifications").upsert(rows, { onConflict: "user_id,id" }));
      return null;
    });

  const unsub = useFinance.subscribe((s, p) => {
    (Object.keys(TABLES) as Collection[]).forEach((c) => {
      if (s[c] !== p[c]) pushCollection(c, s[c] as { id: string }[], p[c] as { id: string }[]);
    });
    if (s.profile !== p.profile || s.onboarded !== p.onboarded || s.isDemo !== p.isDemo) pushProfile(s);
    if (s.preferences !== p.preferences) pushPrefs(s);
    if (s.readNotifications !== p.readNotifications || s.dismissedNotifications !== p.dismissedNotifications) pushNotifs(s);
  });

  return {
    stop: () => { unsub(); if (timer) { clearTimeout(timer); flush(); } },
    /** Push the whole current state (used after first sign-in to seed default categories). */
    pushAll: () => {
      const s = useFinance.getState();
      (Object.keys(TABLES) as Collection[]).forEach((c) => pushCollection(c, s[c] as { id: string }[], []));
      pushProfile(s);
      pushPrefs(s);
    },
  };
}
