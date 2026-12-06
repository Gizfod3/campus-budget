import type { FinanceData } from "./types";
import { categoryMap, computeMonth, fallbackCategory, txForMonth } from "./finance";
import { monthLabel } from "./utils";

function csvCell(v: string | number) {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function download(name: string, content: string, mime: string) {
  const blob = new Blob(["﻿" + content], { type: `${mime};charset=utf-8` }); // BOM → Excel reads Cyrillic correctly
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Monthly report CSV: summary block + every transaction of the month. */
export function exportMonthCSV(data: FinanceData, month: string) {
  const s = computeMonth(data, month);
  const cats = categoryMap(data);
  const lines: string[] = [];
  lines.push(`Campus Budget — ${monthLabel(month)}ын санхүүгийн тайлан`);
  lines.push("");
  lines.push(["Үзүүлэлт", "Дүн (₮)"].join(","));
  lines.push(["Нийт орлого", s.income].join(","));
  lines.push(["Нийт зарлага", s.expense].join(","));
  lines.push(["Үлдэгдэл", s.net].join(","));
  lines.push(["Зайлшгүй зардал", s.essential].join(","));
  lines.push(["Зайлшгүй бус зардал", s.nonEssential].join(","));
  lines.push("");
  lines.push(["Ангилал", "Зарлага (₮)", "Хувь (%)"].join(","));
  for (const c of s.expenseByCategory) lines.push([csvCell(c.category.name), c.amount, c.share.toFixed(1)].join(","));
  lines.push("");
  lines.push(["Огноо", "Төрөл", "Ангилал", "Тайлбар", "Дүн (₮)", "Зайлшгүй", "Давтагдах"].join(","));
  for (const t of txForMonth(data, month).sort((a, b) => a.date.localeCompare(b.date))) {
    const c = cats.get(t.categoryId) ?? fallbackCategory(t.categoryId);
    lines.push([
      t.date, t.type === "income" ? "Орлого" : "Зарлага", csvCell(c.name), csvCell(t.description),
      t.type === "income" ? t.amount : -t.amount, t.type === "expense" ? (t.essential ? "Тийм" : "Үгүй") : "", t.recurringId ? "Тийм" : "Үгүй",
    ].join(","));
  }
  download(`campus-budget-${month}.csv`, lines.join("\n"), "text/csv");
}

/** All transactions CSV (data export). */
export function exportAllCSV(data: FinanceData) {
  const cats = categoryMap(data);
  const rows = [["Огноо", "Төрөл", "Ангилал", "Тайлбар", "Дүн (₮)", "Зайлшгүй", "Давтагдах", "Демо"].join(",")];
  for (const t of [...data.transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    const c = cats.get(t.categoryId) ?? fallbackCategory(t.categoryId);
    rows.push([
      t.date, t.type === "income" ? "Орлого" : "Зарлага", csvCell(c.name), csvCell(t.description),
      t.type === "income" ? t.amount : -t.amount, t.type === "expense" ? (t.essential ? "Тийм" : "Үгүй") : "",
      t.recurringId ? "Тийм" : "Үгүй", t.isDemo ? "Тийм" : "Үгүй",
    ].join(","));
  }
  download("campus-budget-guilgee.csv", rows.join("\n"), "text/csv");
}

/** Full JSON backup of the user's data. */
export function exportJSON(data: FinanceData) {
  download("campus-budget-backup.json", JSON.stringify(data, null, 2), "application/json");
}
