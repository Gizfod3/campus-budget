"use client";
import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { STATUS_COLOR, type BudgetLine } from "@/lib/finance";
import { formatMNT, formatPct } from "@/lib/utils";

export function BudgetOverview({ lines }: { lines: BudgetLine[] }) {
  const planned = lines.filter((l) => l.planned > 0).slice(0, 5);
  return (
    <Card className="h-full p-6">
      <CardHeader
        title="Төсвийн тойм"
        subtitle="Ангилал тус бүрийн зарцуулалт"
        action={<Link href="/budget" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline">Бүгд <ArrowRight className="h-3.5 w-3.5" /></Link>}
      />
      {planned.length === 0 ? (
        <EmptyState icon={<Target className="h-6 w-6" />} title="Төсөв төлөвлөөгүй байна" description="Ангилал бүрт сарын хязгаар тогтоож, зардлаа хянаарай."
          action={<Link href="/budget"><Button size="sm">Төсөв төлөвлөх</Button></Link>} />
      ) : (
        <ul className="mt-5 space-y-4">
          {planned.map((l) => (
            <li key={l.category.id} className="group">
              <div className="flex items-center gap-3">
                <CategoryIcon icon={l.category.icon} color={l.category.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[13.5px] font-semibold text-fg">{l.category.name}</p>
                    <p className="num text-[12.5px] font-semibold" style={{ color: STATUS_COLOR[l.status] }}>{formatPct(l.pct)}</p>
                  </div>
                  <div className="mt-1.5"><Progress value={l.pct} color={STATUS_COLOR[l.status]} height={7} /></div>
                  <div className="mt-1 flex justify-between text-[12px] text-sub">
                    <span className="num">{formatMNT(l.spent)} / {formatMNT(l.planned)}</span>
                    <span className="num" style={l.remaining < 0 ? { color: "#EF4444" } : undefined}>
                      {l.remaining >= 0 ? `${formatMNT(l.remaining)} үлдсэн` : `${formatMNT(-l.remaining)} хэтэрсэн`}
                    </span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
