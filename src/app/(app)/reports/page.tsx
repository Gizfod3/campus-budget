"use client";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart, Legend } from "recharts";
import { FileDown, FileText, ArrowDownLeft, ArrowUpRight, Wallet, Target, TrendingUp, TrendingDown, Sparkles, BarChart3, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Donut } from "@/components/charts/donut";
import { ChartTooltip, axisProps, compactTick } from "@/components/charts/tooltip";
import { CategoryIcon } from "@/components/category-icon";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { MonthYearPicker } from "@/components/reports/month-year-picker";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { confirmAction } from "@/components/ui/confirm";
import { useMonthData } from "@/hooks/use-month-stats";
import { useFinance, useUI } from "@/lib/store";
import { compareWithPrevious, computeMonth, monthlySummary, recommendedBudget, savingOpportunities, STATUS_COLOR } from "@/lib/finance";
import { exportMonthCSV } from "@/lib/export";
import { cn, formatMNT, formatPct, monthLabel, monthShort, shiftMonth } from "@/lib/utils";

export default function ReportsPage() {
  const { data, month, stats, lines } = useMonthData();
  const setMonth = useUI((s) => s.setMonth);
  const applyBudgetPlan = useFinance((s) => s.applyBudgetPlan);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("month");
    if (m && /^\d{4}-\d{2}$/.test(m)) setMonth(m);
    setReady(true);
  }, [setMonth]);

  /* eslint-disable react-hooks/exhaustive-deps */
  const trend = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const m = shiftMonth(month, i - 5);
    const s = computeMonth(data, m);
    return { name: monthShort(m), income: s.income, expense: s.expense };
  }), [data.transactions, month]);
  const changes = useMemo(() => compareWithPrevious(data, month), [data.transactions, month]);
  const opps = useMemo(() => savingOpportunities(data, month), [data.transactions, data.preferences.minimums, month]);
  const rec = useMemo(() => recommendedBudget(data, month), [data.transactions, month]);
  const summary = useMemo(() => monthlySummary(data, month), [data.transactions, month]);
  const prev = useMemo(() => computeMonth(data, shiftMonth(month, -1)), [data.transactions, month]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const planned = lines.filter((l) => l.planned > 0);
  const budgetTotal = planned.reduce((a, l) => a + l.planned, 0);
  const essentialData = [
    { id: "ess", name: "Зайлшгүй", value: stats.essential, color: "#6366F1" },
    { id: "non", name: "Зайлшгүй бус", value: stats.nonEssential, color: "#EC4899" },
  ].filter((d) => d.value > 0);
  const delta = (cur: number, p: number) => (p ? ((cur - p) / p) * 100 : null);

  const exportPdf = () => {
    const w = window.open(`/report/print?month=${month}`, "_blank", "noopener");
    if (!w) toast.error("Шинэ цонх нээгдсэнгүй. Хөтчийн popup хоригийг шалгана уу.");
  };

  const applyRec = async () => {
    const next = shiftMonth(month, 1);
    if (await confirmAction({ title: "Зөвлөмжит төсвийг хэрэгжүүлэх үү?", description: `${monthLabel(next)}ын төсөв зөвлөмжийн дагуу тогтоогдоно.`, confirmLabel: "Хэрэгжүүлэх", tone: "primary" })) {
      applyBudgetPlan(next, rec.map((r) => ({ categoryId: r.category.id, amount: r.amount })));
      toast.success(`${monthLabel(next)}ын төсөв тогтоогдлоо`);
    }
  };

  if (!ready) return null;

  const kpis = [
    { label: "Нийт орлого", value: stats.income, prev: prev.income, icon: ArrowDownLeft, color: "#10B981", goodUp: true },
    { label: "Нийт зарлага", value: stats.expense, prev: prev.expense, icon: ArrowUpRight, color: "#6366F1", goodUp: false },
    { label: "Сарын үлдэгдэл", value: stats.net, prev: prev.net, icon: Wallet, color: "#0EA5E9", goodUp: true },
    { label: "Төсвийн гүйцэтгэл", value: stats.budgetUsedPct, prev: null, icon: Target, color: "#F59E0B", pct: true },
  ];

  return (
    <div>
      <PageHeader
        title="Санхүүгийн тайлан"
        description={`${monthLabel(month)}ын орлого, зарлагын дэлгэрэнгүй шинжилгээ`}
        actions={
          <>
            <MonthYearPicker />
            <Button variant="outline" onClick={() => { exportMonthCSV(data, month); toast.success("CSV файл татагдлаа"); }} disabled={!stats.txCount}><FileDown className="h-4 w-4" />CSV</Button>
            <Button onClick={exportPdf} disabled={!stats.txCount}><FileText className="h-4 w-4" />PDF тайлан</Button>
          </>
        }
      />

      {!stats.txCount ? (
        <Card><EmptyState icon={<BarChart3 className="h-6 w-6" />} title={`${monthLabel(month)}д өгөгдөл алга`} description="Энэ сард гүйлгээ бүртгэгдээгүй тул тайлан гаргах боломжгүй байна. Өөр сар сонгоно уу." /></Card>
      ) : (
        <div className="grid grid-cols-12 gap-4 md:gap-5 [&>*]:min-w-0">
          {summary && (
            <Card className="col-span-12 overflow-hidden border-primary/15 bg-gradient-to-br from-primary/[0.07] via-card to-emerald/[0.05] p-6">
              <div className="flex items-start gap-4">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white sm:flex"><Sparkles className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-tight text-fg">{stats.isCurrent ? "Таны энэ сарын санхүүгийн тойм" : `${monthLabel(month)}ын санхүүгийн тойм`}</h3>
                  <p className="mt-2 max-w-4xl text-[14.5px] leading-relaxed text-fg/90">{summary}</p>
                  {stats.isCurrent && <p className="mt-2 text-[12.5px] text-sub">Сар дуусаагүй тул тойм өдөр бүр шинэчлэгдэнэ.</p>}
                </div>
              </div>
            </Card>
          )}

          {kpis.map((k) => {
            const d = k.prev !== null ? delta(k.value, k.prev) : null;
            const good = d !== null && (k.goodUp ? d >= 0 : d <= 0);
            return (
              <Card key={k.label} className="col-span-6 p-4 md:p-5 xl:col-span-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: `${k.color}1A`, color: k.color }}><k.icon className="h-[18px] w-[18px]" /></span>
                  {d !== null && prev.txCount > 0 && (
                    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", good ? "bg-emerald/10 text-emerald-600 dark:text-emerald-400" : "bg-danger/10 text-danger")}>
                      {d >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{Math.abs(d).toFixed(1)}%
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[12.5px] text-sub">{k.label}</p>
                {k.pct
                  ? <p className="num text-[20px] font-bold text-fg md:text-[24px]">{budgetTotal ? formatPct(k.value) : "—"}</p>
                  : <AnimatedNumber value={k.value} className="num block text-[18px] font-bold tracking-tight text-fg md:text-[24px]" />}
                {k.pct && budgetTotal > 0 && <p className="num text-[11.5px] text-sub">{formatMNT(stats.expense)} / {formatMNT(budgetTotal)}</p>}
              </Card>
            );
          })}

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-7">
            <CardHeader title="Орлого ба зарлага" subtitle="Сүүлийн 6 сарын харьцуулалт" />
            <div className="mt-4 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
                  <CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeDasharray="3 6" />
                  <XAxis dataKey="name" {...axisProps} />
                  <YAxis {...axisProps} tickFormatter={compactTick} width={52} />
                  <Tooltip content={<ChartTooltip names={{ income: "Орлого", expense: "Зарлага" }} />} cursor={{ fill: "rgb(var(--muted))" }} />
                  <Legend formatter={(v) => <span className="text-[12.5px] text-sub">{v === "income" ? "Орлого" : "Зарлага"}</span>} iconType="circle" iconSize={8} />
                  <Bar dataKey="income" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={30} />
                  <Bar dataKey="expense" fill="#6366F1" radius={[8, 8, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-5">
            <CardHeader title="Зайлшгүй ба зайлшгүй бус" subtitle="Зарлагын бүтэц" />
            <div className="mt-4 flex flex-col items-center gap-4">
              <Donut data={essentialData} total={stats.expense} centerLabel="Нийт зарлага" size={200} />
              <div className="grid w-full grid-cols-2 gap-3">
                {[{ l: "Зайлшгүй", v: stats.essential, c: "#6366F1" }, { l: "Зайлшгүй бус", v: stats.nonEssential, c: "#EC4899" }].map((x) => (
                  <div key={x.l} className="rounded-2xl bg-muted p-3">
                    <p className="flex items-center gap-1.5 text-[12px] text-sub"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: x.c }} />{x.l}</p>
                    <p className="num mt-0.5 text-[15px] font-bold text-fg">{formatMNT(x.v)}</p>
                    <p className="num text-[11.5px] text-sub">{formatPct(stats.expense ? (x.v / stats.expense) * 100 : 0, 1)}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="col-span-12 p-5 md:p-6">
            <CardHeader title="Өдөр тутмын зарлага" subtitle={`Өдрийн дундаж: ${formatMNT(stats.avgDaily)}`} />
            <div className="mt-4 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.daily} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rExp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366F1" stopOpacity={0.25} /><stop offset="100%" stopColor="#6366F1" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeDasharray="3 6" />
                  <XAxis dataKey="day" {...axisProps} minTickGap={12} />
                  <YAxis {...axisProps} tickFormatter={compactTick} width={52} />
                  <Tooltip content={<ChartTooltip labelFormatter={(l) => `${Number(month.slice(5))}-р сарын ${l}`} names={{ expense: "Зарлага", prevExpense: "Өмнөх сар" }} />} />
                  <Area type="monotone" dataKey="prevExpense" stroke="#94A3B8" strokeDasharray="5 5" strokeWidth={1.5} fill="none" />
                  <Area type="monotone" dataKey="expense" stroke="#6366F1" strokeWidth={2.5} fill="url(#rExp)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-7">
            <CardHeader title="Ангиллын задаргаа ба төсвийн гүйцэтгэл" />
            <ul className="mt-4 space-y-3.5">
              {stats.expenseByCategory.map((c) => {
                const line = lines.find((l) => l.category.id === c.category.id);
                return (
                  <li key={c.category.id} className="flex items-center gap-3">
                    <CategoryIcon icon={c.category.icon} color={c.category.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2 text-[13.5px]">
                        <span className="truncate font-semibold text-fg">{c.category.name}</span>
                        <span className="num font-semibold text-fg">{formatMNT(c.amount)} <span className="font-normal text-sub">· {formatPct(c.share, 1)}</span></span>
                      </div>
                      <div className="mt-1.5"><Progress value={line?.planned ? line.pct : c.share} color={line?.planned ? STATUS_COLOR[line.status] : c.category.color} height={6} /></div>
                      <p className="num mt-1 text-[11.5px] text-sub">{line?.planned ? `Төсөв ${formatMNT(line.planned)} · ${formatPct(line.pct)} ашигласан` : "Төсөв төлөвлөөгүй"}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-5">
            <CardHeader title="Өмнөх сартай харьцуулалт" subtitle={`${monthLabel(shiftMonth(month, -1))}тай`} />
            {prev.txCount === 0 ? (
              <p className="mt-4 text-[13.5px] text-sub">Өмнөх сарын өгөгдөл байхгүй байна.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line/60">
                {changes.slice(0, 7).map((c) => (
                  <li key={c.category.id} className="flex items-center gap-3 py-2.5">
                    <CategoryIcon icon={c.category.icon} color={c.category.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-fg">{c.category.name}</span>
                    <span className="num text-[12.5px] text-sub">{formatMNT(c.previous)} → {formatMNT(c.current)}</span>
                    <span className={cn("num w-16 text-right text-[12.5px] font-semibold", c.diff > 0 ? "text-danger" : c.diff < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-sub")}>
                      {c.previous ? `${c.diff > 0 ? "+" : c.diff < 0 ? "−" : ""}${Math.abs(c.change).toFixed(0)}%` : "шинэ"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-6">
            <CardHeader title="Хэмнэх боломж" subtitle="Зайлшгүй бус зардалд үндэслэв" icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald/10 text-emerald-600 dark:text-emerald-400"><Sparkles className="h-5 w-5" /></span>} />
            {opps.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 text-[13.5px] text-sub"><CheckCircle2 className="h-4 w-4 text-emerald" />Энэ сард хэмнэх томоохон боломж илрээгүй. Сайн байна!</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {opps.map((o) => (
                  <li key={o.category.id} className="flex items-center gap-3 rounded-2xl bg-muted/70 p-3">
                    <CategoryIcon icon={o.category.icon} color={o.category.color} size="sm" />
                    <p className="flex-1 text-[13.5px] leading-snug text-fg">«{o.category.name}» ангиллын зардлаа {formatPct(o.reducePct)}-иар бууруулбал</p>
                    <span className="num whitespace-nowrap text-[14px] font-bold text-emerald-600 dark:text-emerald-400">+{formatMNT(o.saving)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-6">
            <CardHeader title="Дараа сарын зөвлөмжит төсөв" subtitle="Сүүлийн саруудын дундаж, хэмнэлтийн боломжийг тооцов"
              action={rec.length > 0 ? <Button size="sm" onClick={applyRec}>Хэрэгжүүлэх</Button> : undefined} />
            {rec.length === 0 ? <p className="mt-4 text-[13.5px] text-sub">Зөвлөмж гаргах өгөгдөл хангалтгүй.</p> : (
              <>
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {rec.map((r) => (
                    <li key={r.category.id} className="flex items-center gap-2.5 rounded-xl border border-line/70 px-3 py-2">
                      <CategoryIcon icon={r.category.icon} color={r.category.color} size="sm" className="!h-7 !w-7" />
                      <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{r.category.name}</span>
                      <span className="num text-[13px] font-semibold text-fg">{formatMNT(r.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="num mt-3 text-right text-[13px] text-sub">Нийт: <b className="text-fg">{formatMNT(rec.reduce((a, r) => a + r.amount, 0))}</b></p>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
