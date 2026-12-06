"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthSelector } from "./month-selector";
import { NotificationButton } from "./notification-button";
import { Avatar } from "./avatar";
import { useFinance, useUI } from "@/lib/store";
import { formatDate, greetingByTime, todayUB } from "@/lib/utils";

export function Topbar() {
  const name = useFinance((s) => s.profile.name);
  const openSheet = useUI((s) => s.openSheet);
  return (
    <header className="sticky top-0 z-20 hidden border-b border-line/60 bg-bg/80 backdrop-blur-xl md:block">
      <div className="mx-auto flex h-[76px] max-w-[1400px] items-center gap-4 px-6 lg:px-8">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-semibold tracking-tight text-fg">
            {greetingByTime()}, {name || "найз аа"}!
          </h1>
          <p className="mt-0.5 text-[13px] text-sub">{formatDate(todayUB(), { weekday: true, year: true })}</p>
        </div>
        <MonthSelector />
        <NotificationButton />
        <Link href="/settings" aria-label="Профайл" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:hidden">
          <Avatar name={name} />
        </Link>
        <Button onClick={() => openSheet("expense")} className="hidden sm:inline-flex">
          <Plus className="h-[18px] w-[18px]" /> Гүйлгээ нэмэх
        </Button>
      </div>
    </header>
  );
}
