"use client";
import Link from "next/link";
import { useState } from "react";
import { Bell, BellOff } from "lucide-react";
import * as Popover from "@radix-ui/react-dropdown-menu";
import { useNotifications } from "@/hooks/use-notifications";
import { NotificationItem } from "@/components/notifications/notification-item";
import { useFinance } from "@/lib/store";

export function NotificationButton() {
  const { list, unread } = useNotifications();
  const markRead = useFinance((s) => s.markRead);
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-btn border border-line bg-card text-sub shadow-soft transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={`Мэдэгдэл${unread ? `, ${unread} уншаагүй` : ""}`}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10.5px] font-bold text-white ring-2 ring-bg">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={10} className="z-50 w-[min(380px,calc(100vw-24px))] rounded-[22px] border border-line bg-card p-2 shadow-lift">
          <div className="flex items-center justify-between px-3 pb-1 pt-2">
            <p className="text-[15px] font-semibold text-fg">Мэдэгдэл</p>
            {unread > 0 && (
              <button onClick={() => markRead(list.map((n) => n.id))} className="text-[12.5px] font-semibold text-primary hover:underline">
                Бүгдийг уншсан болгох
              </button>
            )}
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {list.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <BellOff className="h-6 w-6 text-sub" />
                <p className="mt-2 text-[13px] text-sub">Шинэ мэдэгдэл алга байна.</p>
              </div>
            ) : (
              list.slice(0, 5).map((n) => <NotificationItem key={n.id} n={n} onNavigate={() => setOpen(false)} />)
            )}
          </div>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="mt-1 flex h-10 items-center justify-center rounded-xl text-[13px] font-semibold text-primary hover:bg-muted"
          >
            Бүх мэдэгдэл харах
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
