"use client";
import { Eye, EyeOff, TrendingDown, TrendingUp, Wallet, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { useFinance } from "@/lib/store";
import type { MonthStats } from "@/lib/finance";
import { formatMNT, formatPct, monthLabel } from "@/lib/utils";

export function WalletCard({ stats, prev }: { stats: MonthStats; prev: MonthStats }) {
  const hide = useFinance((s) => s.preferences.hideBalance);
  const update = useFinance((s) => s.updatePreferences);
  // Month-over-month change of net balance (income − expenses); savings transfers are excluded.
  const change = prev.net !== 0 ? ((stats.net - prev.net) / Math.abs(prev.net)) * 100 : null;
  const up = (change ?? 0) >= 0;
  const mask = "••••••";

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="relative h-full overflow-hidden rounded-card bg-gradient-to-br from-[#6366F1] via-[#5B5BEA] to-[#4338CA] p-6 text-white shadow-wallet md:p-7"
    >
      {/* abstract geometry */}
      <svg className="pointer-events-none absolute -right-10 -top-16 h-[300px] w-[300px] opacity-[0.16]" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="98" fill="none" stroke="white" strokeWidth="1" />
        <circle cx="100" cy="100" r="70" fill="none" stroke="white" strokeWidth="1" />
        <circle cx="100" cy="100" r="42" fill="white" fillOpacity=".25" />
      </svg>
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rotate-12 rounded-[48px] bg-white/[0.07]" />
      <div className="pointer-events-none absolute bottom-6 right-6 h-16 w-16 rounded-2xl border border-white/20 bg-white/[0.06]" />

      <div className="relative flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><Wallet className="h-5 w-5" /></span>
          <div>
            <p className="text-[13px] font-medium text-white/75">Нийт үлдэгдэл</p>
            <p className="text-[12px] text-white/55">{monthLabel(stats.month)}</p>
          </div>
        </div>
        <button
          onClick={() => update({ hideBalance: !hide })}
          className="rounded-xl bg-white/10 p-2 text-white/85 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          aria-label={hide ? "Үлдэгдэл харуулах" : "Үлдэгдэл нуух"}
        >
          {hide ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>

      <div className="relative mt-6">
        {hide ? (
          <p className="num text-[42px] font-bold leading-none tracking-tight md:text-[52px]">{mask}₮</p>
        ) : (
          <AnimatedNumber value={stats.available} className="num block text-[42px] font-bold leading-none tracking-tight md:text-[52px]" />
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
          {change !== null && prev.txCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 font-semibold">
              {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {up ? "+" : "−"}{formatPct(Math.abs(change), 1)}
            </span>
          ) : null}
          <span className="text-white/65">{prev.txCount > 0 ? "өмнөх сартай харьцуулахад" : "өмнөх сарын өгөгдөл алга"}</span>
          {stats.savingsMoved > 0 && <span className="text-white/65">· хуримтлалд {formatMNT(stats.savingsMoved)}</span>}
        </div>
      </div>

      <div className="relative mt-7 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/[0.12] p-3.5 backdrop-blur-sm">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-white/70"><ArrowDownLeft className="h-3.5 w-3.5 text-emerald-300" />Сарын орлого</p>
          <p className="num mt-1 text-[18px] font-bold md:text-[20px]">{hide ? `${mask}₮` : formatMNT(stats.income)}</p>
        </div>
        <div className="rounded-2xl bg-white/[0.12] p-3.5 backdrop-blur-sm">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-white/70"><ArrowUpRight className="h-3.5 w-3.5 text-rose-300" />Сарын зарлага</p>
          <p className="num mt-1 text-[18px] font-bold md:text-[20px]">{hide ? `${mask}₮` : formatMNT(stats.expense)}</p>
        </div>
      </div>
    </motion.div>
  );
}
