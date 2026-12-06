"use client";
import Link from "next/link";
import { AlertTriangle, Bell, CalendarClock, PartyPopper, Repeat, FileBarChart, TrendingUp, X } from "lucide-react";
import type { AppNotification } from "@/lib/notifications";
import { useFinance } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";

const ICON = { budget: AlertTriangle, rent: CalendarClock, recurring: Repeat, goal: PartyPopper, report: FileBarChart, unusual: TrendingUp };
const TONE = {
  info: "bg-primary/10 text-primary",
  success: "bg-emerald/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-warning/10 text-amber-600 dark:text-amber-400",
  danger: "bg-danger/10 text-danger",
};

export function NotificationItem({ n, onNavigate, dismissible }: { n: AppNotification; onNavigate?: () => void; dismissible?: boolean }) {
  const markRead = useFinance((s) => s.markRead);
  const dismiss = useFinance((s) => s.dismissNotification);
  const Icon = ICON[n.kind] ?? Bell;
  return (
    <div className={cn("group relative flex gap-3 rounded-2xl p-3 transition-colors hover:bg-muted", !n.read && "bg-primary/[0.04]")}>
      <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", TONE[n.tone])}>
        <Icon className="h-[17px] w-[17px]" />
      </span>
      <Link
        href={n.href}
        onClick={() => { markRead([n.id]); onNavigate?.(); }}
        className="min-w-0 flex-1 pr-6 focus-visible:outline-none"
      >
        <div className="flex items-center gap-2">
          <p className="truncate text-[13.5px] font-semibold text-fg">{n.title}</p>
          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Уншаагүй" />}
        </div>
        <p className="mt-0.5 text-[13px] leading-snug text-sub">{n.body}</p>
        <p className="mt-1 text-[11.5px] text-sub/80">{formatDate(n.date)}</p>
      </Link>
      {dismissible && (
        <button
          onClick={() => dismiss(n.id)}
          className="absolute right-2 top-2 rounded-lg p-1 text-sub transition-opacity hover:bg-card hover:text-fg md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
          aria-label="Мэдэгдэл устгах"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
