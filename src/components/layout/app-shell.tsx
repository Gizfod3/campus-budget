"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useFinance } from "@/lib/store";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { BottomNav, MobileHeader } from "./mobile-nav";
import { TransactionSheet } from "@/components/transactions/transaction-sheet";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { useState } from "react";

function DemoBanner() {
  const isDemo = useFinance((s) => s.isDemo);
  const [hidden, setHidden] = useState(false);
  if (!isDemo || hidden) return null;
  return (
    <div className="mx-auto mb-4 flex max-w-[1400px] items-center gap-3 rounded-2xl border border-primary/20 bg-primary/[0.06] px-4 py-2.5 text-[13px] text-fg">
      <Sparkles className="h-4 w-4 shrink-0 text-primary" />
      <p className="flex-1"><span className="font-semibold">Демо өгөгдөл.</span> Энд харагдаж буй бүх гүйлгээ жишээ өгөгдөл юм. Тохиргоо хэсгээс устгаж, өөрийн өгөгдлөөр эхлэх боломжтой.</p>
      <button onClick={() => setHidden(true)} aria-label="Хаах" className="rounded-lg p-1 text-sub hover:bg-card hover:text-fg"><X className="h-4 w-4" /></button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const onboarded = useFinance((s) => s.onboarded);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "authed" && !onboarded) router.replace("/onboarding");
  }, [status, onboarded, router]);

  // Generate due recurring transactions when the day changes while the app is open.
  useEffect(() => {
    if (status !== "authed") return;
    const t = setInterval(() => useFinance.getState().materializeRecurring(), 60_000);
    return () => clearInterval(t);
  }, [status]);

  const ready = status === "authed" && onboarded;

  return (
    <div className="min-h-dvh">
      <Sidebar />
      <div className="lg:pl-[264px]">
        <MobileHeader />
        <Topbar />
        <main className="px-4 pb-28 pt-4 md:px-6 md:pb-12 md:pt-6 lg:px-8">
          {ready ? (
            <>
              <DemoBanner />
              <AnimatePresence mode="wait">
                <motion.div
                  key={pathname}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="mx-auto max-w-[1400px]"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </>
          ) : (
            <div className="mx-auto max-w-[1400px]"><DashboardSkeleton /></div>
          )}
        </main>
      </div>
      <BottomNav />
      {ready && <TransactionSheet />}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-[26px] font-bold tracking-tight text-fg md:text-[28px]">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-sub">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
