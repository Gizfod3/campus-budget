"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Sparkles, Wallet, PiggyBank, TrendingUp, Loader2, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { CategoryIcon } from "@/components/category-icon";
import { useAuth } from "@/lib/auth";
import { useFinance, useUI } from "@/lib/store";
import { CAT, DEFAULT_CATEGORIES } from "@/lib/categories";
import { cn, currentMonthUB, formatMNT, formatNumber, formatPct, parseAmount, shiftMonth } from "@/lib/utils";

const STEPS = ["Тавтай морил", "Хувийн мэдээлэл", "Сарын орлого", "Амьжиргааны зардал", "Хуримтлал", "Бэлэн"];
const EXPENSE_KEYS = [
  { id: CAT.rent, label: "Байрны түрээс" },
  { id: CAT.transport, label: "Унаа, тээвэр" },
  { id: CAT.food, label: "Хоол, хүнс" },
  { id: CAT.supplies, label: "Хичээлийн хэрэгсэл" },
  { id: CAT.other, label: "Бусад зардал" },
];
const INCOME_CATS = DEFAULT_CATEGORIES.filter((c) => c.type === "income");
const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id)!;

function Illustration() {
  return (
    <div className="relative mx-auto h-[210px] w-[280px]">
      <motion.div className="absolute left-4 top-6 h-[150px] w-[230px] rounded-[24px] bg-gradient-to-br from-[#6366F1] to-[#4338CA] p-5 text-white shadow-wallet"
        initial={{ rotate: -8, y: 20, opacity: 0 }} animate={{ rotate: -6, y: 0, opacity: 1 }} transition={{ duration: 0.6 }}>
        <Wallet className="h-6 w-6 opacity-90" />
        <p className="mt-6 text-[11px] text-white/70">Нийт үлдэгдэл</p>
        <p className="num text-[24px] font-bold">350,000₮</p>
      </motion.div>
      <motion.div className="absolute right-2 top-0 flex h-16 w-16 items-center justify-center rounded-2xl bg-card text-emerald shadow-lift ring-1 ring-line"
        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35, type: "spring" }}>
        <PiggyBank className="h-8 w-8" />
      </motion.div>
      <motion.div className="absolute bottom-0 right-6 flex items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-lift ring-1 ring-line"
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
        <TrendingUp className="h-4 w-4 text-emerald" /><span className="text-[12px] font-semibold text-fg">+12% хэмнэлт</span>
      </motion.div>
    </div>
  );
}

function AmountInput({ id, value, onChange, label, autoFocus }: { id: string; value: number; onChange: (v: number) => void; label?: string; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <Input id={id} inputMode="numeric" autoFocus={autoFocus} value={value ? formatNumber(value) : ""} placeholder="0" aria-label={label}
        onChange={(e) => onChange(parseAmount(e.target.value))} className="num h-12 pr-9 text-[17px] font-semibold" />
      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-sub">₮</span>
    </div>
  );
}

export default function OnboardingPage() {
  const { status } = useAuth();
  const onboarded = useFinance((s) => s.onboarded);
  const profile = useFinance((s) => s.profile);
  const completeOnboarding = useFinance((s) => s.completeOnboarding);
  const loadDemo = useFinance((s) => s.loadDemo);
  const setMonth = useUI((s) => s.setMonth);
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [income, setIncome] = useState(0);
  const [sources, setSources] = useState<string[]>([]);
  const [expenses, setExpenses] = useState<Record<string, number>>({});
  const [savings, setSavings] = useState(0);
  const [err, setErr] = useState<string>();
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    if (status === "authed" && onboarded && !finishing) router.replace("/");
  }, [status, onboarded, router, finishing]);
  useEffect(() => { if (profile.name && !name) setName(profile.name); }, [profile.name, name]);

  const totalExp = Object.values(expenses).reduce((a, b) => a + b, 0);
  const leftover = income - totalExp;

  const go = (d: number) => {
    setErr(undefined);
    if (d > 0) {
      if (step === 1 && name.trim().length < 2) return setErr("Нэрээ оруулна уу.");
      if (step === 2 && income <= 0) return setErr("Сарын хүлээгдэж буй орлогоо оруулна уу.");
      if (step === 2 && sources.length === 0) return setErr("Дор хаяж нэг орлогын эх үүсвэр сонгоно уу.");
      if (step === 3 && totalExp <= 0) return setErr("Дор хаяж нэг зардлын дүн оруулна уу.");
      if (step === 4 && savings > Math.max(0, leftover)) return setErr("Хуримтлалын зорилт сарын үлдэгдлээс их байна.");
      if (step === 3 && savings === 0 && leftover > 0) setSavings(Math.round((leftover * 0.5) / 5000) * 5000);
    }
    setDir(d);
    setStep((s) => Math.min(STEPS.length - 1, Math.max(0, s + d)));
  };

  const finish = () => {
    setFinishing(true);
    completeOnboarding({ name, university, income, incomeSources: sources, expenses, savingsTarget: savings });
    setMonth(currentMonthUB());
    toast.success("Таны хяналтын самбар бэлэн боллоо!");
    router.replace("/");
  };

  const skip = () => {
    setFinishing(true);
    loadDemo();
    setMonth(shiftMonth(currentMonthUB(), -1));
    toast.success("Демо горим идэвхжлээ", { description: "Жишээ өгөгдлийг Тохиргоо хэсгээс устгаж болно." });
    router.replace("/");
  };

  if (status !== "authed") {
    return <div className="flex min-h-dvh items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }


  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-safe mx-auto flex w-full max-w-2xl items-center justify-between px-5 py-5">
        <Logo />
        {step < STEPS.length - 1 && <Button variant="ghost" size="sm" onClick={skip}>Алгасаад демо үзэх</Button>}
      </header>

      <div className="mx-auto w-full max-w-2xl px-5">
        <div className="flex gap-1.5" aria-label={`Алхам ${step + 1}/${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <div key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full bg-primary" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.35 }} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] font-medium text-sub">Алхам {step + 1}/{STEPS.length} · {STEPS[step]}</p>
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-8 pt-6">
        <div className="relative flex-1">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={step} custom={dir}
              initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              {step === 0 && (
                <div className="pt-4 text-center">
                  <Illustration />
                  <h1 className="mt-10 text-[30px] font-bold leading-tight tracking-tight text-fg md:text-[36px]">Санхүүгээ ухаалгаар удирдаарай</h1>
                  <p className="mx-auto mt-3 max-w-md text-[15.5px] leading-relaxed text-sub">Өдөр тутмын зардлаа хянаж, сарын төсвөө төлөвлөн, хуримтлал үүсгээрэй.</p>
                </div>
              )}
              {step === 1 && (
                <div>
                  <h2 className="text-[26px] font-bold tracking-tight text-fg">Танилцъя!</h2>
                  <p className="mt-1.5 text-[15px] text-sub">Таныг хэн гэж дуудах вэ?</p>
                  <div className="mt-8 space-y-4">
                    <div><Label htmlFor="o-name">Нэр</Label><Input id="o-name" autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Жишээ нь: Тэмүүлэн" className="h-12 text-[16px]" /></div>
                    <div><Label htmlFor="o-uni">Их сургууль <span className="font-normal text-sub/70">(заавал биш)</span></Label><Input id="o-uni" value={university} maxLength={80} onChange={(e) => setUniversity(e.target.value)} placeholder="Жишээ нь: МУИС, ШУТИС" className="h-12 text-[16px]" /></div>
                  </div>
                </div>
              )}
              {step === 2 && (
                <div>
                  <h2 className="text-[26px] font-bold tracking-tight text-fg">Сарын орлого</h2>
                  <p className="mt-1.5 text-[15px] text-sub">Сард ойролцоогоор хэдэн төгрөгийн орлого олдог вэ?</p>
                  <div className="mt-8"><Label htmlFor="o-inc">Сарын хүлээгдэж буй орлого</Label><AmountInput id="o-inc" value={income} onChange={setIncome} autoFocus /></div>
                  <p className="mb-2 mt-6 text-[13px] font-medium text-sub">Орлогын эх үүсвэр</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {INCOME_CATS.map((c) => {
                      const on = sources.includes(c.id);
                      return (
                        <button key={c.id} type="button" aria-pressed={on} onClick={() => setSources((s) => on ? s.filter((x) => x !== c.id) : [...s, c.id])}
                          className={cn("flex items-center gap-3 rounded-2xl border p-3 text-left transition-all", on ? "border-primary bg-primary/[0.05]" : "border-line hover:bg-muted")}>
                          <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                          <span className="flex-1 text-[14px] font-medium text-fg">{c.name}</span>
                          <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border", on ? "border-primary bg-primary text-white" : "border-line")}>{on && <Check className="h-3 w-3" />}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {step === 3 && (
                <div>
                  <h2 className="text-[26px] font-bold tracking-tight text-fg">Амьжиргааны зардал</h2>
                  <p className="mt-1.5 text-[15px] text-sub">Сар бүр ойролцоогоор хэдийг зарцуулдаг вэ? Эдгээр нь таны анхны төсөв болно.</p>
                  <div className="mt-7 space-y-3">
                    {EXPENSE_KEYS.map((e, i) => {
                      const c = catOf(e.id);
                      return (
                        <div key={e.id} className="flex items-center gap-3">
                          <CategoryIcon icon={c.icon} color={c.color} />
                          <label htmlFor={`o-exp-${e.id}`} className="w-40 shrink-0 text-[14px] font-medium text-fg sm:w-48">{e.label}</label>
                          <div className="flex-1"><AmountInput id={`o-exp-${e.id}`} label={e.label} value={expenses[e.id] ?? 0} onChange={(v) => setExpenses((x) => ({ ...x, [e.id]: v }))} autoFocus={i === 0} /></div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-6 flex items-center justify-between rounded-2xl bg-muted px-4 py-3 text-[14px]">
                    <span className="text-sub">Нийт зардал</span><span className="num font-bold text-fg">{formatMNT(totalExp)}</span>
                  </div>
                  {income > 0 && (
                    <p className={cn("mt-2 text-right text-[13px] font-medium", leftover >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-danger")}>
                      {leftover >= 0 ? `Сард ${formatMNT(leftover)} үлдэнэ` : `Орлогоос ${formatMNT(-leftover)}-өөр давж байна`}
                    </p>
                  )}
                </div>
              )}
              {step === 4 && (
                <div>
                  <h2 className="text-[26px] font-bold tracking-tight text-fg">Сарын хуримтлалын зорилт</h2>
                  <p className="mt-1.5 text-[15px] text-sub">Сар бүр хэдэн төгрөг хуримтлуулахыг хүсэж байна вэ?</p>
                  <div className="mt-8 rounded-[24px] border border-line bg-card p-6 text-center shadow-soft">
                    <p className="num text-[40px] font-bold tracking-tight text-emerald-600 dark:text-emerald-400">{formatMNT(savings)}</p>
                    <p className="text-[13px] text-sub">{income ? `Орлогын ${formatPct((savings / income) * 100, 1)}` : ""}</p>
                    <div className="mt-6">
                      <Slider value={[savings]} min={0} max={Math.max(5000, leftover)} step={5000} color="#10B981" onValueChange={([v]) => setSavings(v)} aria-label="Сарын хуримтлалын зорилт" />
                    </div>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {[0.1, 0.15, 0.2].map((p) => {
                        const v = Math.round((income * p) / 5000) * 5000;
                        return (
                          <button key={p} type="button" disabled={v > leftover} onClick={() => setSavings(v)}
                            className="rounded-full border border-line px-3 py-1.5 text-[12.5px] font-semibold text-fg transition-colors hover:bg-muted disabled:opacity-40">
                            {p * 100}% · {formatMNT(v)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <p className="mt-4 text-[13px] leading-relaxed text-sub">Санхүүгийн зөвлөхүүд орлогынхоо 10–20%-ийг хуримтлуулахыг зөвлөдөг. {leftover > 0 ? `Таны төлөвлөсөн зардлын дараа сард ${formatMNT(leftover)} үлдэж байна.` : "Зардлаа багасгаснаар хуримтлал үүсгэх боломжтой."}</p>
                </div>
              )}
              {step === 5 && (
                <div className="text-center">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}
                    className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lift">
                    <PartyPopper className="h-10 w-10" />
                  </motion.span>
                  <h2 className="mt-6 text-[28px] font-bold tracking-tight text-fg">Бүх зүйл бэлэн боллоо, {name.trim()}!</h2>
                  <p className="mx-auto mt-2 max-w-md text-[15px] text-sub">Таны оруулсан мэдээлэлд үндэслэн анхны хяналтын самбар болон сарын төсвийг үүсгэлээ.</p>
                  <div className="mx-auto mt-8 grid max-w-md grid-cols-3 gap-3 text-left">
                    {[["Орлого", income, "#10B981"], ["Төсөв", totalExp, "#6366F1"], ["Хуримтлал", savings, "#F59E0B"]].map(([l, v, c]) => (
                      <div key={l as string} className="rounded-2xl border border-line bg-card p-3">
                        <p className="text-[12px] text-sub">{l}</p>
                        <p className="num mt-1 text-[14.5px] font-bold" style={{ color: c as string }}>{formatMNT(v as number)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <FieldError>{err}</FieldError>
        <div className="mt-8 flex items-center gap-3">
          {step > 0 && step < STEPS.length - 1 && (
            <Button variant="outline" size="lg" onClick={() => go(-1)} aria-label="Буцах"><ArrowLeft className="h-4 w-4" /></Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button size="lg" className="flex-1" onClick={() => go(1)}>
              {step === 0 ? <>Эхлэх<Sparkles className="h-4 w-4" /></> : <>Үргэлжлүүлэх<ArrowRight className="h-4 w-4" /></>}
            </Button>
          ) : (
            <Button size="lg" className="flex-1" onClick={finish}>Хяналтын самбар руу орох<ArrowRight className="h-4 w-4" /></Button>
          )}
        </div>
      </main>
    </div>
  );
}
