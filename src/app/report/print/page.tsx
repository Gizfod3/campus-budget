"use client";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Printer } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useFinance } from "@/lib/store";
import { budgetLines, compareWithPrevious, computeMonth, monthlySummary, recommendedBudget, savingOpportunities } from "@/lib/finance";
import { currentMonthUB, formatDate, formatMNT, formatPct, monthLabel, monthShort, shiftMonth, todayUB } from "@/lib/utils";
import { LogoMark } from "@/components/logo";
import { compactTick } from "@/components/charts/tooltip";

export default function PrintReport() {
  const { status } = useAuth();
  const data = useFinance();
  const [month, setMonth] = useState<string | null>(null);

  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("month");
    setMonth(m && /^\d{4}-\d{2}$/.test(m) ? m : currentMonthUB());
    document.documentElement.classList.remove("dark");
  }, []);

  useEffect(() => {
    const auto = new URLSearchParams(window.location.search).get("noprint") === null;
    if (status === "authed" && month && auto) {
      const t = setTimeout(() => window.print(), 900);
      return () => clearTimeout(t);
    }
    if (status === "anon") window.location.replace("/login");
  }, [status, month]);

  /* eslint-disable react-hooks/exhaustive-deps */
  const r = useMemo(() => {
    if (!month) return null;
    return {
      s: computeMonth(data, month),
      prev: computeMonth(data, shiftMonth(month, -1)),
      lines: budgetLines(data, month),
      changes: compareWithPrevious(data, month).slice(0, 6),
      opps: savingOpportunities(data, month),
      rec: recommendedBudget(data, month),
      summary: monthlySummary(data, month),
      trend: Array.from({ length: 6 }, (_, i) => {
        const m = shiftMonth(month, i - 5);
        const x = computeMonth(data, m);
        return { name: monthShort(m), income: x.income, expense: x.expense };
      }),
    };
  }, [data.transactions, data.budgets, month]);
  /* eslint-enable react-hooks/exhaustive-deps */

  if (status !== "authed" || !r || !month) return <p className="p-10 text-center text-sub">Тайлан бэлтгэж байна…</p>;
  const { s, prev, lines, changes, opps, rec, summary, trend } = r;

  const Th = ({ children, right }: { children: React.ReactNode; right?: boolean }) => <th className={`border-b border-slate-200 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${right ? "text-right" : "text-left"}`}>{children}</th>;
  const Td = ({ children, right, bold }: { children: React.ReactNode; right?: boolean; bold?: boolean }) => <td className={`border-b border-slate-100 py-1.5 text-[12.5px] ${right ? "num text-right" : ""} ${bold ? "font-semibold" : ""}`}>{children}</td>;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
        <p className="text-sm text-slate-600">Хэвлэх цонхонд «PDF болгон хадгалах»-ыг сонгоно уу.</p>
        <button onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"><Printer className="h-4 w-4" />Хэвлэх / PDF</button>
      </div>
      <article className="mx-auto max-w-[780px] px-8 py-10 print:px-0 print:py-0">
        <header className="flex items-center justify-between border-b-2 border-primary pb-5">
          <div className="flex items-center gap-3">
            <LogoMark className="h-11 w-11" />
            <div>
              <p className="text-lg font-bold">Campus Budget</p>
              <p className="text-[12px] text-slate-500">Мөнгөө ухаалгаар удирдаж, ирээдүйгээ бүтээ.</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[20px] font-bold">Сарын санхүүгийн тайлан</p>
            <p className="text-[13px] text-slate-500">{monthLabel(month)} · {data.profile.name}{data.profile.university ? `, ${data.profile.university}` : ""}</p>
          </div>
        </header>

        {data.isDemo && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Анхааруулга: Энэхүү тайлан демо өгөгдөлд суурилсан болно.</p>}

        <section className="mt-6 grid grid-cols-4 gap-3">
          {[
            ["Нийт орлого", formatMNT(s.income)],
            ["Нийт зарлага", formatMNT(s.expense)],
            ["Үлдэгдэл", formatMNT(s.net)],
            ["Хэмнэлтийн хувь", s.income ? formatPct((s.net / s.income) * 100, 1) : "—"],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">{l}</p>
              <p className="num mt-1 text-[16px] font-bold">{v}</p>
            </div>
          ))}
        </section>

        {summary && (
          <section className="mt-6 rounded-xl bg-indigo-50 p-4">
            <h2 className="text-[14px] font-bold text-indigo-900">Санхүүгийн тойм</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-indigo-950">{summary}</p>
          </section>
        )}

        <section className="mt-6 grid grid-cols-2 gap-6" style={{ breakInside: "avoid" }}>
          <div>
            <h2 className="mb-2 text-[14px] font-bold">Орлого ба зарлага (6 сар)</h2>
            <BarChart width={350} height={190} data={trend} margin={{ top: 5, right: 0, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#6B7280" }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={compactTick} tick={{ fontSize: 10, fill: "#6B7280" }} tickLine={false} axisLine={false} width={48} />
              <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="expense" fill="#6366F1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
            <p className="text-[11px] text-slate-500"><span className="text-emerald-600">■</span> Орлого  <span className="text-indigo-500">■</span> Зарлага</p>
          </div>
          <div>
            <h2 className="mb-2 text-[14px] font-bold">Зарлагын бүтэц</h2>
            <div className="flex items-center gap-3">
              <PieChart width={150} height={150}>
                <Pie data={s.expenseByCategory.map((c) => ({ name: c.category.name, value: c.amount, color: c.category.color }))} dataKey="value" innerRadius={42} outerRadius={70} stroke="none" isAnimationActive={false}>
                  {s.expenseByCategory.map((c) => <Cell key={c.category.id} fill={c.category.color} />)}
                </Pie>
              </PieChart>
              <ul className="space-y-1 text-[11.5px]">
                {s.expenseByCategory.slice(0, 7).map((c) => (
                  <li key={c.category.id} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.category.color }} />{c.category.name} — {formatPct(c.share)}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-6" style={{ breakInside: "avoid" }}>
          <h2 className="mb-2 text-[14px] font-bold">Ангиллын задаргаа ба төсвийн гүйцэтгэл</h2>
          <table className="w-full">
            <thead><tr><Th>Ангилал</Th><Th right>Төсөв</Th><Th right>Зарцуулсан</Th><Th right>Үлдэгдэл</Th><Th right>Ашиглалт</Th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.category.id}>
                  <Td>{l.category.name}</Td>
                  <Td right>{l.planned ? formatMNT(l.planned) : "—"}</Td>
                  <Td right bold>{formatMNT(l.spent)}</Td>
                  <Td right>{l.planned ? formatMNT(l.remaining) : "—"}</Td>
                  <Td right>{l.planned ? formatPct(l.pct) : "—"}</Td>
                </tr>
              ))}
              <tr>
                <Td bold>Нийт</Td><Td right bold>{formatMNT(s.budgetTotal)}</Td><Td right bold>{formatMNT(s.expense)}</Td>
                <Td right bold>{formatMNT(s.budgetTotal - s.expense)}</Td><Td right bold>{s.budgetTotal ? formatPct(s.budgetUsedPct) : "—"}</Td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="mt-6 grid grid-cols-2 gap-6" style={{ breakInside: "avoid" }}>
          <div>
            <h2 className="mb-2 text-[14px] font-bold">Өмнөх сартай харьцуулалт</h2>
            {prev.txCount ? (
              <table className="w-full">
                <thead><tr><Th>Ангилал</Th><Th right>Өмнөх</Th><Th right>Энэ сар</Th><Th right>Өөрчлөлт</Th></tr></thead>
                <tbody>{changes.map((c) => (
                  <tr key={c.category.id}><Td>{c.category.name}</Td><Td right>{formatMNT(c.previous)}</Td><Td right>{formatMNT(c.current)}</Td><Td right>{c.previous ? `${c.diff >= 0 ? "+" : "−"}${Math.abs(c.change).toFixed(0)}%` : "шинэ"}</Td></tr>
                ))}</tbody>
              </table>
            ) : <p className="text-[12.5px] text-slate-500">Өмнөх сарын өгөгдөл байхгүй.</p>}
          </div>
          <div>
            <h2 className="mb-2 text-[14px] font-bold">Зайлшгүй ба зайлшгүй бус</h2>
            <p className="text-[12.5px]">Зайлшгүй: <b className="num">{formatMNT(s.essential)}</b> ({formatPct(s.expense ? (s.essential / s.expense) * 100 : 0, 1)})</p>
            <p className="text-[12.5px]">Зайлшгүй бус: <b className="num">{formatMNT(s.nonEssential)}</b> ({formatPct(s.expense ? (s.nonEssential / s.expense) * 100 : 0, 1)})</p>
            <h2 className="mb-2 mt-4 text-[14px] font-bold">Хэмнэх боломж</h2>
            {opps.length ? <ul className="list-disc space-y-1 pl-4 text-[12.5px]">{opps.map((o) => <li key={o.category.id}>«{o.category.name}» ангиллын зардлаа {formatPct(o.reducePct)}-иар бууруулбал {formatMNT(o.saving)} хэмнэх боломжтой.</li>)}</ul>
              : <p className="text-[12.5px] text-slate-500">Томоохон хэмнэх боломж илрээгүй.</p>}
          </div>
        </section>

        {rec.length > 0 && (
          <section className="mt-6" style={{ breakInside: "avoid" }}>
            <h2 className="mb-2 text-[14px] font-bold">Дараа сарын зөвлөмжит төсөв</h2>
            <div className="grid grid-cols-3 gap-2 text-[12.5px]">
              {rec.map((x) => <div key={x.category.id} className="flex justify-between rounded-lg border border-slate-200 px-3 py-1.5"><span>{x.category.name}</span><b className="num">{formatMNT(x.amount)}</b></div>)}
            </div>
          </section>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
          Бүрдүүлсэн огноо: {formatDate(todayUB(), { year: true })} (Улаанбаатарын цагаар) · Тооцооллууд нь хэрэглэгчийн бүртгэсэн бодит өгөгдөлд суурилсан бөгөөд төсөөллүүд ойролцоо утгатай.
        </footer>
      </article>
    </div>
  );
}
