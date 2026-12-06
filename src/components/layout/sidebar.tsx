"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Moon, Sun, LogOut } from "lucide-react";
import { NAV, isActive } from "./nav";
import { Logo } from "@/components/logo";
import { Avatar } from "./avatar";
import { useFinance } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { confirmAction } from "@/components/ui/confirm";
import { useRouter } from "next/navigation";

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useFinance((s) => s.preferences.theme);
  const update = useFinance((s) => s.updatePreferences);
  const toggle = () => {
    const isDark = document.documentElement.classList.contains("dark");
    update({ theme: isDark ? "light" : "dark" });
  };
  return (
    <button
      onClick={toggle}
      aria-label="Гэрэл/харанхуй горим солих"
      className={cn("inline-flex h-10 w-10 items-center justify-center rounded-btn text-sub transition-colors hover:bg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50", className)}
      data-theme={theme}
    >
      <Sun className="h-[18px] w-[18px] dark:hidden" />
      <Moon className="hidden h-[18px] w-[18px] dark:block" />
    </button>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const profile = useFinance((s) => s.profile);
  const isDemo = useFinance((s) => s.isDemo);
  const { signOut } = useAuth();
  const router = useRouter();

  const logout = async () => {
    if (await confirmAction({ title: "Системээс гарах уу?", description: "Та дахин нэвтэрч өгөгдлөө үзэх боломжтой.", confirmLabel: "Гарах", tone: "primary" })) {
      await signOut();
      router.replace("/login");
    }
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line/70 bg-card/80 px-4 py-6 backdrop-blur-xl lg:flex">
      <Link href="/" className="px-2"><Logo /></Link>
      <nav className="mt-9 flex-1 space-y-1" aria-label="Үндсэн цэс">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-11 items-center gap-3 rounded-btn px-3 text-[14px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                active ? "text-primary dark:text-primary-400" : "text-sub hover:bg-muted hover:text-fg",
              )}
            >
              {active && (
                <motion.span layoutId="sidebar-active" className="absolute inset-0 rounded-btn bg-primary/[0.08] dark:bg-primary/15" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
              )}
              <Icon className="relative h-[18px] w-[18px]" strokeWidth={active ? 2.3 : 2} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mb-4 rounded-2xl border border-line/70 bg-gradient-to-br from-primary/[0.06] to-emerald/[0.06] p-4">
        <p className="text-[12.5px] font-semibold text-fg">Мөнгөө ухаалгаар удирдаж, ирээдүйгээ бүтээ.</p>
        <Link href="/simulator" className="mt-2 inline-block text-[12.5px] font-semibold text-primary hover:underline">Хэмнэлтээ тооцоолох →</Link>
      </div>

      <div className="flex items-center gap-3 rounded-2xl p-2">
        <Link href="/settings" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
          <Avatar name={profile.name} />
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-semibold text-fg">{profile.name || "Хэрэглэгч"}</div>
            <div className="truncate text-[12px] text-sub">{isDemo ? "Демо бүртгэл" : profile.university || profile.email}</div>
          </div>
        </Link>
        <ThemeToggle />
        <button onClick={logout} aria-label="Гарах" className="inline-flex h-10 w-10 items-center justify-center rounded-btn text-sub transition-colors hover:bg-muted hover:text-danger">
          <LogOut className="h-[18px] w-[18px]" />
        </button>
      </div>
    </aside>
  );
}
