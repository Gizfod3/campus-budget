"use client";
import Link from "next/link";
import { PiggyBank, ArrowRight } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { RingProgress } from "@/components/ui/progress";
import { useFinance } from "@/lib/store";
import type { MonthStats } from "@/lib/finance";
import { formatMNT, formatPct } from "@/lib/utils";

export function SavingsCard({ stats }: { stats: MonthStats }) {
  const target = useFinance((s) => s.profile.monthlySavingsTarget);
  const saved = Math.max(0, stats.net);
  const pct = target ? (saved / target) * 100 : 0;
  const remaining = Math.max(0, target - saved);
  const color = pct >= 100 ? "#10B981" : pct >= 50 ? "#10B981" : "#F59E0B";

  let message: string;
  if (!target) message = "Сарын хуримтлалын зорилтоо тохируулж, ахицаа хянаарай.";
  else if (stats.txCount === 0) message = "Энэ сард гүйлгээ бүртгэгдээгүй байна. Эхний гүйлгээгээ нэмээрэй.";
  else if (pct >= 100) message = "Гайхалтай! Та энэ сарын хуримтлалын зорилгодоо хүрлээ.";
  else if (pct >= 70) message = "Зорилгодоо ойртож байна. Бага зэрэг хэмнэлт хийхэд л хангалттай.";
  else if (stats.isCurrent) message = `Өдөр бүр ${formatMNT(Math.ceil(remaining / Math.max(1, stats.daysLeft) / 100) * 100)} хэмнэвэл зорилгодоо хүрнэ.`;
  else message = "Дараа сард зайлшгүй бус зардлаа багасгаж, зорилгодоо хүрээрэй.";

  return (
    <Card className="flex h-full flex-col p-6">
      <CardHeader
        title="Сарын хуримтлал"
        subtitle={target ? `Зорилт: ${formatMNT(target)}` : "Зорилт тохируулаагүй"}
        icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald/10 text-emerald-600 dark:text-emerald-400"><PiggyBank className="h-5 w-5" /></span>}
        action={<Link href="/savings" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline">Хуримтлал <ArrowRight className="h-3.5 w-3.5" /></Link>}
      />
      <div className="mt-5 flex flex-1 items-center gap-6">
        <RingProgress value={pct} size={128} stroke={11} color={color}>
          <span className="num text-[24px] font-bold text-fg">{formatPct(Math.min(pct, 999))}</span>
          <span className="text-[11.5px] text-sub">биелэлт</span>
        </RingProgress>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-[12.5px] text-sub">Хуримтлуулсан</p>
            <p className="num text-[22px] font-bold tracking-tight text-fg">{formatMNT(saved)}</p>
          </div>
          <div>
            <p className="text-[12.5px] text-sub">Зорилтод хүрэхэд дутуу</p>
            <p className="num text-[16px] font-semibold" style={{ color: remaining ? "#F59E0B" : "#10B981" }}>{formatMNT(remaining)}</p>
          </div>
        </div>
      </div>
      <p className="mt-5 rounded-2xl bg-muted px-3.5 py-2.5 text-[13px] leading-snug text-fg">{message}</p>
    </Card>
  );
}
