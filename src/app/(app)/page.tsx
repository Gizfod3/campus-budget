"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Receipt, Plus, Gauge, CalendarClock, PieChart } from "lucide-react";
import { motion } from "framer-motion";
import { useMonthData } from "@/hooks/use-month-stats";
import { computeMonth } from "@/lib/finance";
import { shiftMonth, formatMNT, monthOf } from "@/lib/utils";
import { useUI } from "@/lib/store";
import { WalletCard } from "@/components/dashboard/wallet-card";
import { SavingsCard } from "@/components/dashboard/savings-card";
import { ExpenseDonut } from "@/components/dashboard/expense-donut";
import { BudgetOverview } from "@/components/dashboard/budget-overview";
import { SpendingTrend } from "@/components/dashboard/spending-trend";
import { InsightsCard } from "@/components/dashboard/insights-card";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const item = {
  hidden: { opacity: 0, y: 12 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] } }),
};

function Tile({ i, className, children }: { i: number; className: string; children: React.ReactNode }) {
  return (
    <motion.div custom={i} variants={item} initial="hidden" animate="show" className={`min-w-0 ${className}`}>
      {children}
    </motion.div>
  );
}

export default function DashboardPage() {
  const { data, month, stats, lines, insights } = useMonthData();
  const openSheet = useUI((s) => s.openSheet);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const prev = useMemo(() => computeMonth(data, shiftMonth(month, -1)), [data.transactions, data.contributions, month]);
  const recent = useMemo(
    () => data.transactions.filter((t) => monthOf(t.date) === month).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt))).slice(0, 7),
    [data.transactions, month],
  );

  const quick = [
    { label: "Өдрийн дундаж зарлага", value: formatMNT(stats.avgDaily), icon: Gauge, color: "#F59E0B" },
    { label: stats.isCurrent ? "Өдрийн зөвлөмжит хязгаар" : "Сарын үлдэгдэл", value: formatMNT(stats.isCurrent ? stats.recommendedDaily : stats.net), icon: CalendarClock, color: "#3B82F6" },
    { label: "Төсвийн ашиглалт", value: stats.budgetTotal ? `${Math.round(stats.budgetUsedPct)}%` : "—", icon: PieChart, color: "#6366F1" },
    { label: "Гүйлгээний тоо", value: `${stats.txCount}`, icon: Receipt, color: "#10B981" },
  ];

  return (
    <div className="grid grid-cols-12 gap-4 md:gap-5">
      <Tile i={0} className="col-span-12 xl:col-span-7"><WalletCard stats={stats} prev={prev} /></Tile>

      {/* Mobile: horizontally scrollable summaries */}
      <div className="scrollbar-none col-span-12 -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:hidden">
        {quick.map((q) => (
          <div key={q.label} className="w-[44%] min-w-[150px] shrink-0 snap-start rounded-2xl border border-line/70 bg-card p-3.5 shadow-soft">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px]" style={{ backgroundColor: `${q.color}1A`, color: q.color }}><q.icon className="h-4 w-4" /></span>
            <p className="mt-2.5 text-[12px] text-sub">{q.label}</p>
            <p className="num text-[16px] font-bold text-fg">{q.value}</p>
          </div>
        ))}
      </div>

      <Tile i={1} className="col-span-12 xl:col-span-5"><SavingsCard stats={stats} /></Tile>
      <Tile i={2} className="col-span-12 xl:col-span-7"><ExpenseDonut stats={stats} /></Tile>
      <Tile i={3} className="col-span-12 xl:col-span-5"><BudgetOverview lines={lines} /></Tile>
      <Tile i={4} className="col-span-12 xl:col-span-8"><SpendingTrend stats={stats} /></Tile>
      <Tile i={5} className="col-span-12 xl:col-span-4"><InsightsCard insights={insights} stats={stats} /></Tile>
      <Tile i={6} className="col-span-12">
        <Card className="p-5 md:p-6">
          <CardHeader
            title="Сүүлийн гүйлгээ"
            subtitle={`Энэ сард нийт ${stats.txCount} гүйлгээ`}
            action={
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="hidden sm:inline-flex" onClick={() => openSheet("income")}><Plus className="h-4 w-4" />Орлого</Button>
                <Link href="/transactions"><Button size="sm" variant="secondary">Бүх гүйлгээ харах <ArrowRight className="h-4 w-4" /></Button></Link>
              </div>
            }
          />
          <div className="mt-3">
            {recent.length ? (
              <TransactionList items={recent} compact />
            ) : (
              <EmptyState icon={<Receipt className="h-6 w-6" />} title="Энэ сард гүйлгээ алга" description="Орлого, зарлагаа бүртгэж эхэлбэл хяналтын самбар автоматаар шинэчлэгдэнэ."
                action={<Button onClick={() => openSheet("expense")}><Plus className="h-4 w-4" />Гүйлгээ нэмэх</Button>} />
            )}
          </div>
        </Card>
      </Tile>
    </div>
  );
}
