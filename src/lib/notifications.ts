import type { FinanceData, NotificationKind } from "./types";
import { budgetLines, compareWithPrevious, goalProgress, txForMonth } from "./finance";
import { currentMonthUB, dateInMonth, dayOf, daysInMonth, formatMNT, formatPct, monthLabel, shiftMonth, todayUB } from "./utils";
import { CAT } from "./categories";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  tone: "info" | "success" | "warning" | "danger";
  title: string;
  body: string;
  date: string;
  href: string;
  read: boolean;
}

/** Derive notifications from the user's real financial data. */
export function buildNotifications(data: FinanceData): AppNotification[] {
  const prefs = data.preferences.notifications;
  const month = currentMonthUB();
  const today = todayUB();
  const out: Omit<AppNotification, "read">[] = [];

  if (prefs.budget) {
    for (const l of budgetLines(data, month)) {
      if (!l.planned) continue;
      if (l.spent === l.planned) continue; // a fully paid fixed cost (e.g. rent) is expected, not an alert
      if (l.pct >= 100) {
        out.push({
          id: `budget:${month}:${l.category.id}:over`, kind: "budget", tone: "danger",
          title: l.spent === l.planned ? "Төсөв бүрэн зарцуулагдлаа" : "Төсөв хэтэрлээ",
          body: l.spent === l.planned
            ? `«${l.category.name}» ангиллын сарын төсвийг бүрэн зарцуулсан байна.`
            : `«${l.category.name}» ангиллын төсвийг ${formatMNT(l.spent - l.planned)}-өөр хэтрүүлсэн байна.`,
          date: today, href: "/budget",
        });
      } else if (l.pct >= 80) {
        out.push({
          id: `budget:${month}:${l.category.id}:warn`, kind: "budget", tone: "warning",
          title: "Төсвийн хязгаарт ойртож байна",
          body: `«${l.category.name}» ангиллын төсвийн ${formatPct(l.pct)}-ийг зарцуулсан байна. Сарын үлдсэн хугацаанд зардлаа хянахыг зөвлөж байна.`,
          date: today, href: "/budget",
        });
      }
    }
  }

  // Upcoming rent: based on the active rent rule, or on last month's rent payment day.
  if (prefs.rent) {
    const rule = data.recurring.find((r) => r.active && r.type === "expense" && r.categoryId === CAT.rent);
    const lastRent = data.transactions.filter((t) => t.categoryId === CAT.rent).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const day = rule?.dayOfMonth ?? (lastRent ? dayOf(lastRent.date) : null);
    const amount = rule?.amount ?? lastRent?.amount ?? 0;
    if (day) {
      const paidThisMonth = txForMonth(data, month).some((t) => t.categoryId === CAT.rent);
      let due = paidThisMonth ? dateInMonth(shiftMonth(month, 1), day) : dateInMonth(month, day);
      if (!paidThisMonth && due < today) due = today;
      const daysUntil = diffDays(today, due);
      if (daysUntil >= 0 && daysUntil <= 5) {
        out.push({
          id: `rent:${due}`, kind: "rent", tone: "warning",
          title: "Байрны түрээс төлөх хугацаа ойртлоо",
          body: daysUntil === 0
            ? `Өнөөдөр ${formatMNT(amount)}-ийн байрны түрээс төлөх өдөр байна.`
            : `${daysUntil} хоногийн дараа ${formatMNT(amount)}-ийн байрны түрээс төлөх хугацаа болно.`,
          date: today, href: "/transactions",
        });
      }
    }
  }

  if (prefs.recurring) {
    for (const t of txForMonth(data, month)) {
      if (!t.recurringId) continue;
      const rule = data.recurring.find((r) => r.id === t.recurringId);
      if (!rule) continue;
      out.push({
        id: `recurring:${t.id}`, kind: "recurring", tone: "info",
        title: t.type === "income" ? "Давтагдах орлого бүртгэгдлээ" : "Давтагдах зарлага бүртгэгдлээ",
        body: `${t.description || "Давтагдах гүйлгээ"} — ${formatMNT(t.amount)} автоматаар бүртгэгдлээ.`,
        date: t.date, href: "/transactions",
      });
    }
  }

  if (prefs.goal) {
    for (const g of data.goals) {
      const p = goalProgress(data, g.id);
      if (p.pct >= 100) {
        out.push({ id: `goal:${g.id}:100`, kind: "goal", tone: "success", title: "Зорилгодоо хүрлээ!", body: `«${g.name}» зорилгодоо бүрэн хүрлээ. Баяр хүргэе!`, date: today, href: "/savings" });
      } else if (p.pct >= 50) {
        out.push({ id: `goal:${g.id}:50`, kind: "goal", tone: "success", title: "Хуримтлалын шинэ амжилт", body: `«${g.name}» зорилгынхоо ${formatPct(p.pct)}-ийг биелүүллээ.`, date: today, href: "/savings" });
      }
    }
  }

  if (prefs.report) {
    const prev = shiftMonth(month, -1);
    if (txForMonth(data, prev).length) {
      out.push({
        id: `report:${prev}`, kind: "report", tone: "info",
        title: "Сарын тайлан бэлэн боллоо",
        body: `${monthLabel(prev)}ын санхүүгийн тайлан бэлэн боллоо. Орлого, зарлагын тоймоо хараарай.`,
        date: `${month}-01`, href: `/reports?month=${prev}`,
      });
    }
  }

  if (prefs.unusual) {
    const elapsedShare = dayOf(today) / daysInMonth(month);
    for (const c of compareWithPrevious(data, month)) {
      if (c.previous <= 0) continue;
      // Already above last month's full amount early in the month, by a meaningful margin.
      if (c.current > c.previous * 1.3 && c.current - c.previous >= 20_000) {
        out.push({
          id: `unusual:${month}:${c.category.id}`, kind: "unusual", tone: "warning",
          title: "Зардал огцом өслөө",
          body: `«${c.category.name}» ангиллын зардал өмнөх сарынхаас ${formatPct(c.change)}-иар өссөн байна.`,
          date: today, href: "/reports",
        });
      } else if (elapsedShare < 0.5 && c.current > c.previous * 0.8 && c.current >= 50_000 && !c.category.essential) {
        out.push({
          id: `unusual:${month}:${c.category.id}:pace`, kind: "unusual", tone: "warning",
          title: "Зарцуулалт хурдацтай байна",
          body: `Сарын эхний хагаст «${c.category.name}» ангилалд өмнөх сарын нийт зардлын ${formatPct((c.current / c.previous) * 100)}-ийг зарцуулжээ.`,
          date: today, href: "/reports",
        });
      }
    }
  }

  const read = new Set(data.readNotifications);
  const dismissed = new Set(data.dismissedNotifications);
  return out
    .filter((n) => !dismissed.has(n.id))
    .map((n) => ({ ...n, read: read.has(n.id) }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function diffDays(a: string, b: string) {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}
