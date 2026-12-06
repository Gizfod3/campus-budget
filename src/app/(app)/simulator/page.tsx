"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Calculator, RotateCcw, Save, Sparkles, Info, CalendarCheck2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { ChartTooltip, axisProps, compactTick } from "@/components/charts/tooltip";
import { confirmAction } from "@/components/ui/confirm";
import { useMonthData } from "@/hooks/use-month-stats";
import { useFinance, useUI } from "@/lib/store";
import { CAT } from "@/lib/categories";
import { goalProgress, minimumFor, txForMonth } from "@/lib/finance";
import { currentMonthUB, formatMNT, formatPct, monthLabel, shiftMonth } from "@/lib/utils";

const SIM_KEYS = ["food", "transport", "fun", "clothes", "other"] as const;
const SIM_LABEL: Record<(typeof SIM_KEYS)[number], string> = {
  food: "Хоол, хүнс", transport: "Унаа, тээвэр", fun: "Үзвэр, үйлчилгээ", clothes: "Хувцас", other: "Бусад зардал",
};

function Stat({ label, value, tone, sub }: { label: string; value: number; tone?: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-card p-4">
      <p className="text-[12.5px] text-sub">{label}</p>
      <AnimatedNumber value={value} duration={0.5} className={`num mt-1 block text-[20px] font-bold tracking-tight md:text-[22px] ${tone ?? "text-fg"}`} />
      {sub && <p className="mt-0.5 text-[11.5px] text-sub">{sub}</p>}
    </div>
  );
}

export default function SimulatorPage() {
  const selected = useUI((s) => s.month);
  const all = useFinance();
  const cur = currentMonthUB();
  const prevMonth = shiftMonth(cur, -1);
  // An unfinished current month is a poor baseline; use the last complete month when it has data.
  const baseMonth = selected === cur && txForMonth(all, prevMonth).length ? prevMonth : selected;
  const { data, month, stats } = useMonthData(baseMonth);
  const applyBudgetPlan = useFinance((s) => s.applyBudgetPlan);
  const [cuts, setCuts] = useState<Record<string, number>>({});

  const rows = useMemo(() => SIM_KEYS.map((k) => {
    const id = CAT[k];
    const cat = data.categories.find((c) => c.id === id)!;
    const current = stats.expenseByCategory.find((c) => c.category.id === id)?.amount ?? 0;
    const min = minimumFor(data, id, current);
    const maxCut = current ? Math.floor(((current - min) / current) * 100) : 0;
    const cut = Math.min(cuts[id] ?? 0, maxCut);
    const simulated = Math.round((current * (100 - cut)) / 100 / 100) * 100;
    return { key: k, id, cat, label: SIM_LABEL[k], current, min, maxCut, cut, simulated, saving: current - simulated };
  }), [data, stats.expenseByCategory, cuts]);

  const extra = rows.reduce((a, r) => a + r.saving, 0);
  const current = stats.expense;
  const projected = current - extra;
  const newBalance = stats.income - projected;
  const baseMonthly = Math.max(0, stats.net);
  const nextMonth = month < cur ? shiftMonth(cur, 1) : shiftMonth(month, 1);

  const chartData = rows.filter((r) => r.current > 0).map((r) => ({ name: r.label, current: r.current, simulated: r.simulated }));

  const goalImpact = data.goals.map((g) => {
    const p = goalProgress(data, g.id);
    const before = baseMonthly > 0 ? Math.ceil(p.remaining / baseMonthly) : null;
    const after = baseMonthly + extra > 0 ? Math.ceil(p.remaining / (baseMonthly + extra)) : null;
    return { g, p, before, after };
  }).filter((x) => x.p.remaining > 0);

  const save = async () => {
    const existing = data.budgets.some((b) => b.month === nextMonth);
    const ok = await confirmAction({
      title: "Дараа сарын төсөв болгон хадгалах уу?",
      description: `${monthLabel(nextMonth)}ын төсөв энэхүү тооцооллоор ${existing ? "солигдоно" : "үүснэ"}. Бусад ангиллын төсөв энэ сарын бодит зарлагаар тогтоогдоно.`,
      confirmLabel: "Хадгалах", tone: "primary",
    });
    if (!ok) return;
    const simMap = new Map(rows.map((r) => [r.id, r.simulated]));
    const lines = stats.expenseByCategory.map((c) => ({ categoryId: c.category.id, amount: simMap.get(c.category.id) ?? c.amount }));
    applyBudgetPlan(nextMonth, lines.map((l) => ({ ...l, amount: Math.round(l.amount / 1000) * 1000 })));
    toast.success(`${monthLabel(nextMonth)}ын төсөв хадгалагдлаа`, { description: `Сард ойролцоогоор ${formatMNT(extra)} хэмнэх төлөвлөгөө` });
  };


  return (
    <div>
      <PageHeader
        title="Хэмнэлтийн тооцоолуур"
        description={`Зардлаа бууруулбал хэр их хэмнэх боломжтойг туршиж үзээрэй. Суурь өгөгдөл: ${monthLabel(month)}${month !== selected ? " (сүүлийн бүтэн сар)" : ""}.`}
        actions={
          <>
            <Button variant="outline" onClick={() => setCuts({})} disabled={extra === 0}><RotateCcw className="h-4 w-4" />Шинэчлэх</Button>
            <Button onClick={save} disabled={stats.expense === 0}><Save className="h-4 w-4" />Дараа сарын төсөв болгох</Button>
          </>
        }
      />

      {stats.expense === 0 ? (
        <Card><EmptyState icon={<Calculator className="h-6 w-6" />} title="Тооцоолоход зарлагын өгөгдөл алга" description="Сонгосон сард зарлага бүртгэгдээгүй байна. Өөр сар сонгох эсвэл зарлагаа бүртгээрэй." /></Card>
      ) : (
        <div className="grid grid-cols-12 gap-4 md:gap-5 [&>*]:min-w-0">
          <Card className="col-span-12 p-5 md:p-6 xl:col-span-7">
            <CardHeader title="Зардлаа тохируулах" subtitle="Гулсуулагчаар бууруулах хувиа сонгоно уу" />
            <ul className="mt-5 space-y-6">
              {rows.map((r) => (
                <li key={r.id}>
                  <div className="flex items-center gap-3">
                    <CategoryIcon icon={r.cat.icon} color={r.cat.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[14px] font-semibold text-fg">{r.label}</p>
                        <p className="num text-[13px] font-semibold" style={{ color: r.cut ? "#10B981" : undefined }}>
                          {r.cut ? `−${r.cut}%` : "0%"}
                        </p>
                      </div>
                      <p className="num text-[12.5px] text-sub">
                        {formatMNT(r.current)} → <span className="font-semibold text-fg">{formatMNT(r.simulated)}</span>
                        {r.saving > 0 && <span className="text-emerald-600 dark:text-emerald-400"> (+{formatMNT(r.saving)})</span>}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 pl-[52px]">
                    {r.current === 0 ? (
                      <p className="text-[12.5px] text-sub">Энэ сард энэ ангилалд зарлага гараагүй.</p>
                    ) : (
                      <>
                        <Slider
                          value={[r.cut]} min={0} max={Math.max(r.maxCut, 1)} step={1} disabled={r.maxCut === 0}
                          onValueChange={([v]) => setCuts((c) => ({ ...c, [r.id]: v }))}
                          color={r.cat.color} aria-label={`${r.label} бууруулах хувь`}
                        />
                        <p className="mt-1.5 text-[11.5px] text-sub">Доод хэмжээ: {formatMNT(r.min)} (хамгийн ихдээ {r.maxCut}% бууруулах)</p>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-muted px-3.5 py-3 text-[12.5px] leading-relaxed text-sub">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Доод хэмжээг Тохиргоо → «Зардлын доод хэмжээ» хэсгээс өөрчилж болно. Зайлшгүй зардлыг хэт бууруулахыг зөвлөдөггүй.
            </p>
          </Card>

          <div className="col-span-12 space-y-4 xl:col-span-5">
            <Card className="relative overflow-hidden border-transparent bg-gradient-to-br from-emerald-500 to-emerald-700 p-6 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <p className="text-[13px] font-medium text-white/85">Сарын нэмэлт хэмнэлт</p>
                <Badge className="!bg-white/15 !text-white">Тооцоолол</Badge>
              </div>
              <AnimatedNumber value={extra} duration={0.5} className="num mt-2 block text-[40px] font-bold leading-none tracking-tight" />
              <p className="mt-3 text-[13px] text-white/80">Жилийн боломжит нэмэлт хэмнэлт</p>
              <AnimatedNumber value={extra * 12} duration={0.5} className="num block text-[22px] font-bold" />
            </Card>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Одоогийн зарлага" value={current} />
              <Stat label="Хэмнэлт хийсний дараах зарлага" value={projected} tone="text-primary" sub="ойролцоо тооцоо" />
              <Stat label="Одоогийн үлдэгдэл" value={stats.net} tone={stats.net >= 0 ? "text-fg" : "text-danger"} />
              <Stat label="Шинэ үлдэгдэл" value={newBalance} tone={newBalance >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-danger"} sub="ойролцоо тооцоо" />
            </div>
          </div>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-7">
            <CardHeader title="Одоогийн ба тооцоолсон зарлага" subtitle="Ангилал тус бүрээр харьцуулав" />
            <div className="mt-4 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={4}>
                  <CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeDasharray="3 6" />
                  <XAxis dataKey="name" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
                  <YAxis {...axisProps} tickFormatter={compactTick} width={52} />
                  <Tooltip content={<ChartTooltip names={{ current: "Одоогийн", simulated: "Тооцоолсон" }} />} cursor={{ fill: "rgb(var(--muted))" }} />
                  <Legend formatter={(v) => <span className="text-[12.5px] text-sub">{v === "current" ? "Одоогийн" : "Тооцоолсон"}</span>} iconType="circle" iconSize={8} />
                  <Bar dataKey="current" fill="#C7D2FE" radius={[8, 8, 0, 0]} maxBarSize={36} animationDuration={500} />
                  <Bar dataKey="simulated" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={36} animationDuration={500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="col-span-12 p-5 md:p-6 xl:col-span-5">
            <CardHeader title="Хуримтлалын зорилгод үзүүлэх нөлөө" subtitle="Сар бүр ижил хэмнэлт хийвэл (тооцоолол)"
              icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><CalendarCheck2 className="h-5 w-5" /></span>} />
            {goalImpact.length === 0 ? (
              <p className="mt-4 text-[13.5px] text-sub">Идэвхтэй хуримтлалын зорилго алга. Хуримтлал хэсгээс зорилго нэмээрэй.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {goalImpact.map(({ g, p, before, after }) => (
                  <li key={g.id} className="flex items-center gap-3 rounded-2xl border border-line/70 p-3">
                    <CategoryIcon icon={g.icon} color={g.color} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-fg">{g.name}</p>
                      <p className="num text-[12px] text-sub">Дутуу: {formatMNT(p.remaining)} · {formatPct(p.pct)} биелсэн</p>
                    </div>
                    <div className="text-right">
                      {after !== null ? (
                        <>
                          <p className="num text-[14px] font-bold text-fg">≈ {after} сар</p>
                          {before !== null && before > after
                            ? <p className="text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">{before - after} сараар эрт</p>
                            : before === null ? <p className="text-[11.5px] text-sub">хэмнэлтгүйгээр хүрэхгүй</p> : <p className="text-[11.5px] text-sub">өөрчлөлтгүй</p>}
                        </>
                      ) : <p className="text-[12px] text-sub">Хэмнэлт хэрэгтэй</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[11.5px] leading-relaxed text-sub">Бүх үр дүн нь {monthLabel(month)}ын бодит зарлагад суурилсан ойролцоо тооцоолол бөгөөд бодит үр дүн өөр байж болно.</p>
          </Card>
        </div>
      )}
    </div>
  );
}
