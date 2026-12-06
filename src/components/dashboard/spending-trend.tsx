"use client";
import { useMemo, useState } from "react";
import { Area, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart } from "recharts";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { ChartTooltip, axisProps, compactTick } from "@/components/charts/tooltip";
import type { MonthStats } from "@/lib/finance";
import { cn, formatMNT, monthShort, shiftMonth } from "@/lib/utils";

type Range = "all" | "first" | "second";
type Mode = "cum" | "daily";

export function SpendingTrend({ stats }: { stats: MonthStats }) {
  const [showExpense, setShowExpense] = useState(true);
  const [showIncome, setShowIncome] = useState(false);
  const [showPrev, setShowPrev] = useState(true);
  const [range, setRange] = useState<Range>("all");
  const [mode, setMode] = useState<Mode>("cum");
  const k = mode === "cum" ? { exp: "cumExpense", inc: "cumIncome", prev: "prevCumExpense" } : { exp: "expense", inc: "income", prev: "prevExpense" };

  const data = useMemo(() => {
    // Future days of the current month have no data yet: leave them empty instead of drawing a flat line.
    const d = stats.isCurrent
      ? stats.daily.map((x) => (x.day > stats.daysElapsed ? { ...x, expense: null, income: null, cumExpense: null, cumIncome: null } : x))
      : stats.daily;
    if (range === "first") return d.filter((x) => x.day <= 15);
    if (range === "second") return d.filter((x) => x.day > 15);
    return d;
  }, [stats.daily, range, stats.isCurrent, stats.daysElapsed]);

  const elapsed = data.filter((d) => d.expense !== null);
  const total = elapsed.reduce((a, d) => a + (d.expense ?? 0), 0);
  const prevTotal = elapsed.reduce((a, d) => a + d.prevExpense, 0);
  const diff = prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null;
  const prevName = `${monthShort(shiftMonth(stats.month, -1))} (өмнөх сар)`;

  const Chip = ({ on, set, color, children, dashed }: { on: boolean; set: (v: boolean) => void; color: string; children: React.ReactNode; dashed?: boolean }) => (
    <button
      onClick={() => set(!on)}
      aria-pressed={on}
      className={cn("inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12.5px] font-semibold transition-all", on ? "border-transparent bg-muted text-fg" : "border-line text-sub opacity-70 hover:opacity-100")}
    >
      <span className={cn("h-0.5 w-3.5 rounded-full", dashed && "border-t-2 border-dashed bg-transparent")} style={dashed ? { borderColor: color } : { backgroundColor: color }} />
      {children}
    </button>
  );

  return (
    <Card className="h-full p-6">
      <CardHeader
        title="Сарын зарцуулалтын хандлага"
        subtitle={
          <span className="num">
            Сонгосон хугацаанд {formatMNT(total)}
            {diff !== null && showPrev && (
              <span className={diff > 0 ? "text-danger" : "text-emerald-600 dark:text-emerald-400"}>
                {" "}· өмнөх сараас {diff > 0 ? "+" : "−"}{Math.abs(diff).toFixed(1)}%
              </span>
            )}
          </span>
        }
        action={
          <Segmented<Range> size="sm" value={range} onChange={setRange} options={[
            { value: "all", label: "Бүтэн сар" }, { value: "first", label: "1–15" }, { value: "second", label: "16–сүүл" },
          ]} />
        }
      />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Segmented<Mode> size="sm" value={mode} onChange={setMode} options={[{ value: "cum", label: "Хуримтлагдсан" }, { value: "daily", label: "Өдрөөр" }]} />
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
        <Chip on={showExpense} set={setShowExpense} color="#6366F1">Зарлага</Chip>
        <Chip on={showIncome} set={setShowIncome} color="#10B981">Орлого</Chip>
        <Chip on={showPrev} set={setShowPrev} color="#94A3B8" dashed>Өмнөх сар</Chip>
      </div>
      <div className="mt-4 h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366F1" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgb(var(--line))" strokeDasharray="3 6" />
            <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
            <YAxis {...axisProps} tickFormatter={compactTick} width={52} />
            <Tooltip
              content={<ChartTooltip labelFormatter={(l) => `${stats.month.slice(5).replace(/^0/, "")}-р сарын ${l}`} names={{ [k.exp]: mode === "cum" ? "Нийт зарлага" : "Зарлага", [k.inc]: mode === "cum" ? "Нийт орлого" : "Орлого", [k.prev]: prevName }} />}
              cursor={{ stroke: "rgb(var(--line))", strokeWidth: 1.5 }}
            />
            {showPrev && <Line type="monotone" dataKey={k.prev} stroke="#94A3B8" strokeWidth={1.75} strokeDasharray="5 5" dot={false} animationDuration={700} />}
            {showIncome && <Area type="monotone" dataKey={k.inc} stroke="#10B981" strokeWidth={2.25} fill="url(#gInc)" animationDuration={800} />}
            {showExpense && <Area type="monotone" dataKey={k.exp} stroke="#6366F1" strokeWidth={2.5} fill="url(#gExp)" activeDot={{ r: 5, strokeWidth: 2, stroke: "rgb(var(--card))" }} animationDuration={800} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

