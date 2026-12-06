"use client";
import { useState } from "react";
import { PieChart as PieIcon } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Donut } from "@/components/charts/donut";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useUI } from "@/lib/store";
import type { MonthStats } from "@/lib/finance";
import { cn, formatMNT, formatPct } from "@/lib/utils";

export function ExpenseDonut({ stats }: { stats: MonthStats }) {
  const [active, setActive] = useState<number | null>(null);
  const openSheet = useUI((s) => s.openSheet);
  // keep top 5 categories and group the rest under "Бусад"
  const top = stats.expenseByCategory.slice(0, 5);
  const restTotal = stats.expenseByCategory.slice(5).reduce((a, c) => a + c.amount, 0);
  const data = [
    ...top.map((c) => ({ id: c.category.id, name: c.category.name, value: c.amount, color: c.category.color })),
    ...(restTotal ? [{ id: "rest", name: "Бусад ангилал", value: restTotal, color: "#CBD5E1" }] : []),
  ];

  return (
    <Card className="h-full p-6">
      <CardHeader title="Зарлагын шинжилгээ" subtitle="Ангиллаар задалсан зарлага" />
      {data.length === 0 ? (
        <EmptyState icon={<PieIcon className="h-6 w-6" />} title="Зарлага бүртгэгдээгүй байна" description="Зарлагаа бүртгэснээр мөнгө хаашаа зарцуулагдаж байгааг харах боломжтой."
          action={<Button size="sm" onClick={() => openSheet("expense")}>Зарлага нэмэх</Button>} />
      ) : (
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
          <Donut data={data} total={stats.expense} centerLabel="Нийт зарлага" size={220} active={active} onActive={setActive} />
          <ul className="w-full flex-1 space-y-1">
            {data.map((d, i) => (
              <li key={d.id}>
                <button
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(active === i ? null : i)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors", active === i ? "bg-muted" : "hover:bg-muted/60")}
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="flex-1 truncate text-[13.5px] font-medium text-fg">{d.name}</span>
                  <span className="num text-[13.5px] font-semibold text-fg">{formatMNT(d.value)}</span>
                  <span className="num w-12 text-right text-[12.5px] text-sub">{formatPct((d.value / stats.expense) * 100)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
