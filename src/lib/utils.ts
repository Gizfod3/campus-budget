import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TZ = "Asia/Ulaanbaatar";

/** Format integer MNT as 1,050,000₮ */
export function formatMNT(value: number, opts: { sign?: boolean; compact?: boolean } = {}) {
  const v = Math.round(value);
  const abs = Math.abs(v);
  let body: string;
  if (opts.compact && abs >= 1_000_000) {
    body = (abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace(/\.0$/, "") + " сая";
  } else if (opts.compact && abs >= 10_000) {
    body = Math.round(abs / 1000).toLocaleString("en-US") + "мян";
  } else {
    body = abs.toLocaleString("en-US");
  }
  const sign = v < 0 ? "−" : opts.sign && v > 0 ? "+" : "";
  return `${sign}${body}₮`;
}

export function formatNumber(value: number) {
  return Math.round(value).toLocaleString("en-US");
}

/** Parse a user-typed amount into integer MNT */
export function parseAmount(input: string): number {
  const digits = input.replace(/[^\d]/g, "");
  return digits ? Math.min(parseInt(digits, 10), 999_999_999_999) : 0;
}

export function pct(part: number, whole: number) {
  if (!whole) return 0;
  return (part / whole) * 100;
}

export function formatPct(v: number, digits = 0) {
  return `${v.toFixed(digits).replace(/\.0+$/, "")}%`;
}

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/* ---------- Dates (Asia/Ulaanbaatar) ---------- */

export function todayUB(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // YYYY-MM-DD
}

export function currentMonthUB(): string {
  return todayUB().slice(0, 7);
}

export function monthOf(date: string) {
  return date.slice(0, 7);
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function dateInMonth(month: string, day: number) {
  const d = Math.min(Math.max(1, day), daysInMonth(month));
  return `${month}-${String(d).padStart(2, "0")}`;
}

const MONTHS_MN = [
  "1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар",
  "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар",
];

export function monthLabel(month: string, withYear = true) {
  const [y, m] = month.split("-").map(Number);
  return withYear ? `${y} оны ${MONTHS_MN[m - 1]}` : MONTHS_MN[m - 1];
}

export function monthShort(month: string) {
  const m = Number(month.split("-")[1]);
  return MONTHS_MN[m - 1];
}

const WEEKDAYS_MN = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

export function formatDate(date: string, opts: { weekday?: boolean; year?: boolean } = {}) {
  const [y, m, d] = date.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const base = `${opts.year ? `${y} оны ` : ""}${m}-р сарын ${d}`;
  return opts.weekday ? `${base}, ${WEEKDAYS_MN[wd]}` : base;
}

export function formatDateShort(date: string) {
  const [, m, d] = date.split("-");
  return `${m}.${d}`;
}

export function dayOf(date: string) {
  return Number(date.slice(8, 10));
}

export function monthsBetween(from: string, to: string) {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function greetingByTime() {
  const h = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hour12: false }).format(new Date()),
  );
  if (h < 5) return "Сайн байна уу";
  if (h < 12) return "Өглөөний мэнд";
  if (h < 18) return "Сайн байна уу";
  return "Оройн мэнд";
}
