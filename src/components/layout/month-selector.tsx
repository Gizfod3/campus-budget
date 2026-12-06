"use client";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useUI } from "@/lib/store";
import { currentMonthUB, monthLabel, shiftMonth } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function MonthSelector({ className, compact }: { className?: string; compact?: boolean }) {
  const month = useUI((s) => s.month);
  const setMonth = useUI((s) => s.setMonth);
  const cur = currentMonthUB();
  const canNext = month < shiftMonth(cur, 1);
  return (
    <div className={cn("inline-flex h-10 items-center rounded-btn border border-line bg-card shadow-soft", className)} role="group" aria-label="Сар сонгох">
      <button onClick={() => setMonth(shiftMonth(month, -1))} className="flex h-full w-9 items-center justify-center rounded-l-btn text-sub transition-colors hover:bg-muted hover:text-fg" aria-label="Өмнөх сар">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={() => setMonth(cur)}
        className="flex h-full flex-1 items-center justify-center gap-2 px-2 text-[13.5px] font-semibold text-fg"
        title="Энэ сар руу буцах"
      >
        {!compact && <CalendarDays className="h-4 w-4 text-primary" />}
        <span className="num whitespace-nowrap">{compact ? `${month.slice(0, 4)}.${month.slice(5)}` : monthLabel(month)}</span>
      </button>
      <button onClick={() => canNext && setMonth(shiftMonth(month, 1))} disabled={!canNext} className="flex h-full w-9 items-center justify-center rounded-r-btn text-sub transition-colors hover:bg-muted hover:text-fg disabled:opacity-30" aria-label="Дараагийн сар">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
