"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, LayoutGrid, ArrowLeftRight, PieChart, BarChart3, PiggyBank, Calculator, Settings, Bell, LogOut, Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { isActive } from "./nav";
import { useFinance, useUI } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotificationButton } from "./notification-button";
import { Avatar } from "./avatar";
import { LogoMark } from "@/components/logo";
import { MonthSelector } from "./month-selector";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/dropdown";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { confirmAction } from "@/components/ui/confirm";

const TABS = [
  { href: "/", label: "Нүүр", icon: LayoutGrid },
  { href: "/transactions", label: "Гүйлгээ", icon: ArrowLeftRight },
  null,
  { href: "/budget", label: "Төсөв", icon: PieChart },
  { href: "/reports", label: "Тайлан", icon: BarChart3 },
] as const;

export function MobileHeader() {
  const name = useFinance((s) => s.profile.name);
  const router = useRouter();
  const { signOut } = useAuth();
  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-line/60 bg-bg/85 backdrop-blur-xl md:hidden">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link href="/" aria-label="Нүүр хуудас"><LogoMark className="h-8 w-8" /></Link>
        <div className="min-w-0 flex-1">
          <MonthSelector compact className="h-9 w-full shadow-none" />
        </div>
        <NotificationButton />
        <Dropdown>
          <DropdownTrigger asChild>
            <button aria-label="Профайл цэс" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
              <Avatar name={name} className="h-9 w-9" />
            </button>
          </DropdownTrigger>
          <DropdownContent className="w-56">
            <div className="px-2.5 pb-2 pt-1.5">
              <p className="truncate text-sm font-semibold text-fg">{name || "Хэрэглэгч"}</p>
            </div>
            <DropdownItem onSelect={() => router.push("/savings")}><PiggyBank className="h-4 w-4" /> Хуримтлал</DropdownItem>
            <DropdownItem onSelect={() => router.push("/simulator")}><Calculator className="h-4 w-4" /> Хэмнэлтийн тооцоолуур</DropdownItem>
            <DropdownItem onSelect={() => router.push("/notifications")}><Bell className="h-4 w-4" /> Мэдэгдэл</DropdownItem>
            <DropdownItem onSelect={() => router.push("/settings")}><Settings className="h-4 w-4" /> Тохиргоо</DropdownItem>
            <DropdownItem onSelect={(e) => { e.preventDefault(); const dark = document.documentElement.classList.contains("dark"); useFinance.getState().updatePreferences({ theme: dark ? "light" : "dark" }); }}>
              <Moon className="h-4 w-4 dark:hidden" /><Sun className="hidden h-4 w-4 dark:block" /> <span className="dark:hidden">Харанхуй горим</span><span className="hidden dark:inline">Гэрэл горим</span>
            </DropdownItem>
            <DropdownItem
              danger
              onSelect={async () => {
                if (await confirmAction({ title: "Системээс гарах уу?", description: "Та дахин нэвтэрч өгөгдлөө үзэх боломжтой.", confirmLabel: "Гарах", tone: "primary" })) {
                  await signOut();
                  router.replace("/login");
                }
              }}
            >
              <LogOut className="h-4 w-4" /> Гарах
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>
    </header>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const openSheet = useUI((s) => s.openSheet);
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-card/90 backdrop-blur-xl md:hidden" aria-label="Доод цэс">
      <div className="mx-auto grid h-[68px] max-w-md grid-cols-5 items-center px-2">
        {TABS.map((t, i) => {
          if (!t) {
            return (
              <div key="add" className="flex justify-center">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => openSheet("expense")}
                  aria-label="Гүйлгээ нэмэх"
                  className="-mt-7 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-primary text-white shadow-wallet ring-[5px] ring-bg focus-visible:outline-none focus-visible:ring-primary/40"
                >
                  <Plus className="h-7 w-7" strokeWidth={2.4} />
                </motion.button>
              </div>
            );
          }
          const active = isActive(pathname, t.href);
          const Icon = t.icon;
          return (
            <Link
              key={i}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors", active ? "text-primary" : "text-sub")}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.9} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
