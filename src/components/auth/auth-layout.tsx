"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TrendingUp, ShieldCheck, PiggyBank } from "lucide-react";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";
import { useFinance } from "@/lib/store";

function Preview() {
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#6366F1] to-[#4338CA] p-6 text-white shadow-wallet">
        <svg className="absolute -right-12 -top-12 h-56 w-56 opacity-20" viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="100" r="96" fill="none" stroke="white" /><circle cx="100" cy="100" r="64" fill="none" stroke="white" /><circle cx="100" cy="100" r="34" fill="white" fillOpacity=".3" /></svg>
        <p className="text-[13px] text-white/75">Нийт үлдэгдэл</p>
        <p className="num mt-2 text-[40px] font-bold tracking-tight">130,000₮</p>
        <div className="mt-6 grid grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-2xl bg-white/12 bg-white/[0.12] p-3"><p className="text-white/70">Орлого</p><p className="num mt-1 text-[16px] font-bold">1,050,000₮</p></div>
          <div className="rounded-2xl bg-white/[0.12] p-3"><p className="text-white/70">Зарлага</p><p className="num mt-1 text-[16px] font-bold">920,000₮</p></div>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, duration: 0.5 }}
        className="absolute -bottom-10 -right-6 w-56 rounded-2xl border border-line bg-card p-4 shadow-lift">
        <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald/10 text-emerald-600"><PiggyBank className="h-4 w-4" /></span><p className="text-[12.5px] font-semibold text-fg">Хуримтлал</p></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><motion.div className="h-full rounded-full bg-emerald" initial={{ width: 0 }} animate={{ width: "72%" }} transition={{ delay: 0.6, duration: 1 }} /></div>
        <p className="mt-2 text-[11.5px] text-sub">Зөөврийн компьютер · 72%</p>
      </motion.div>
    </div>
  );
}

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const onboarded = useFinance((s) => s.onboarded);
  const router = useRouter();
  useEffect(() => {
    if (status === "authed") router.replace(onboarded ? "/" : "/onboarding");
  }, [status, onboarded, router]);

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 pb-10 pt-safe sm:px-10">
        <div className="pt-6"><Logo /></div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
        <p className="text-center text-[12px] text-sub">© {new Date().getFullYear()} Campus Budget · Мөнгөө ухаалгаар удирдаж, ирээдүйгээ бүтээ.</p>
      </div>
      <div className="relative hidden overflow-hidden border-l border-line/70 bg-gradient-to-br from-primary/[0.06] via-bg to-emerald/[0.06] lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(var(--line))_1px,transparent_0)] [background-size:24px_24px] opacity-60" />
        <div className="relative w-full max-w-[460px]">
          <Preview />
          <div className="mt-20 space-y-4">
            <h2 className="text-[26px] font-bold leading-tight tracking-tight text-fg">Оюутны амьдралын санхүүг нэг дор.</h2>
            <ul className="space-y-3 text-[14px] text-sub">
              <li className="flex items-center gap-3"><TrendingUp className="h-5 w-5 text-primary" />Зардлаа ангиллаар нь хянаж, ухаалаг зөвлөмж аваарай</li>
              <li className="flex items-center gap-3"><PiggyBank className="h-5 w-5 text-emerald" />Сарын төсөв, хуримтлалын зорилгоо төлөвлөөрэй</li>
              <li className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-warning" />Таны өгөгдөл зөвхөн танд харагдана</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
