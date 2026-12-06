"use client";
import { Lightbulb, AlertTriangle, TrendingDown, TrendingUp, Gauge, Sparkles, Info, CheckCircle2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { Insight, MonthStats } from "@/lib/finance";
import { cn, formatMNT } from "@/lib/utils";

const TONE: Record<Insight["tone"], string> = {
  info: "bg-primary/10 text-primary",
  success: "bg-emerald/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-warning/10 text-amber-600 dark:text-amber-400",
  danger: "bg-danger/10 text-danger",
};
const ICON: Record<Insight["kind"], typeof Info> = {
  highest: TrendingUp, saving: Sparkles, overspend: AlertTriangle, budget: AlertTriangle, trend: TrendingDown,
  daily: Gauge, projection: Info, essential: Lightbulb, positive: CheckCircle2,
};

export function InsightRow({ i }: { i: Insight }) {
  const Icon = ICON[i.kind];
  return (
    <li className="flex gap-3 rounded-2xl p-2.5 transition-colors hover:bg-muted/70">
      <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]", TONE[i.tone])}><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-sub">{i.title}</p>
        <p className="mt-0.5 text-[13.5px] leading-snug text-fg">{i.text}</p>
      </div>
    </li>
  );
}

export function InsightsCard({ insights, stats }: { insights: Insight[]; stats: MonthStats }) {
  const order: Insight["kind"][] = ["overspend", "budget", "saving", "highest", "trend", "projection", "essential", "positive", "daily"];
  const list = [...insights].filter((i) => i.kind !== "daily").sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, 4);
  const daily = insights.find((i) => i.kind === "daily");
  return (
    <Card className="flex h-full flex-col p-6">
      <CardHeader title="Ухаалаг зөвлөмж" subtitle="Таны бодит өгөгдөлд үндэслэв"
        icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 text-amber-500"><Lightbulb className="h-5 w-5" /></span>} />
      {insights.length === 0 ? (
        <EmptyState icon={<Lightbulb className="h-6 w-6" />} title="Зөвлөмж гаргахад өгөгдөл хангалтгүй" description="Хэдэн гүйлгээ бүртгэсний дараа танд тохирсон зөвлөмж энд гарч ирнэ." />
      ) : (
        <>
          {stats.isCurrent && daily && stats.recommendedDaily > 0 && (
            <div className="mt-4 rounded-2xl border border-primary/15 bg-primary/[0.05] p-4">
              <p className="text-[12.5px] font-medium text-sub">Өдрийн зөвлөмжит хязгаар</p>
              <p className="num mt-0.5 text-[24px] font-bold tracking-tight text-primary">{formatMNT(stats.recommendedDaily)}</p>
              <p className="text-[12px] text-sub">Сарын үлдсэн {stats.daysLeft} хоногт</p>
            </div>
          )}
          {daily && daily.tone === "danger" && <ul className="mt-3"><InsightRow i={daily} /></ul>}
          <ul className="mt-3 space-y-1">{list.map((i) => <InsightRow key={i.id} i={i} />)}</ul>
        </>
      )}
    </Card>
  );
}
