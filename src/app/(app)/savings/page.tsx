"use client";
import { useEffect, useMemo, useState } from "react";
import { Plus, PiggyBank, Pencil, Trash2, ArrowDownToLine, ArrowUpFromLine, CalendarDays, Info, Check, PartyPopper } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { CategoryIcon, ICONS } from "@/components/category-icon";
import { confirmAction } from "@/components/ui/confirm";
import { useFinance } from "@/lib/store";
import { goalProgress } from "@/lib/finance";
import { CATEGORY_COLORS } from "@/lib/categories";
import type { SavingsGoal } from "@/lib/types";
import { cn, formatDate, formatMNT, formatNumber, formatPct, parseAmount, shiftMonth, todayUB, currentMonthUB } from "@/lib/utils";

const TEMPLATES = [
  { name: "Зөөврийн компьютер авах", icon: "laptop", color: "#6366F1" },
  { name: "Сургалтын төлбөр төлөх", icon: "graduation", color: "#0EA5E9" },
  { name: "Аяллын мөнгө хуримтлуулах", icon: "plane", color: "#F59E0B" },
  { name: "Утас авах", icon: "phone", color: "#EC4899" },
  { name: "Яаралтай хэрэгцээний сан", icon: "shield", color: "#10B981" },
];
const GOAL_ICONS = ["laptop", "graduation", "plane", "phone", "shield", "piggy", "target", "gift", "car", "home", "music", "gamepad"];

function GoalDialog({ open, onOpenChange, goal }: { open: boolean; onOpenChange: (o: boolean) => void; goal: SavingsGoal | null }) {
  const addGoal = useFinance((s) => s.addGoal);
  const updateGoal = useFinance((s) => s.updateGoal);
  const [name, setName] = useState("");
  const [target, setTarget] = useState(0);
  const [initial, setInitial] = useState(0);
  const [date, setDate] = useState("");
  const [icon, setIcon] = useState("piggy");
  const [color, setColor] = useState("#6366F1");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName(goal?.name ?? ""); setTarget(goal?.target ?? 0); setInitial(goal?.initialAmount ?? 0);
    setDate(goal?.targetDate ?? `${shiftMonth(currentMonthUB(), 6)}-01`); setIcon(goal?.icon ?? "piggy"); setColor(goal?.color ?? "#6366F1"); setErrors({});
  }, [open, goal]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (name.trim().length < 2) er.name = "Зорилгын нэрээ оруулна уу.";
    if (target < 1000) er.target = "Зорилтот дүн хамгийн багадаа 1,000₮ байна.";
    if (!goal && initial > target) er.initial = "Эхний дүн зорилтот дүнгээс их байж болохгүй.";
    if (!date || date <= todayUB()) er.date = "Ирээдүйн огноо сонгоно уу.";
    setErrors(er);
    if (Object.keys(er).length) return;
    if (goal) {
      updateGoal(goal.id, { name: name.trim(), target, targetDate: date, icon, color });
      toast.success("Зорилго шинэчлэгдлээ");
    } else {
      addGoal({ name: name.trim(), target, initialAmount: initial, targetDate: date, icon, color });
      toast.success("Шинэ зорилго нэмэгдлээ");
    }
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={goal ? "Зорилго засах" : "Шинэ хуримтлалын зорилго"}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {!goal && (
          <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {TEMPLATES.map((t) => (
              <button type="button" key={t.name} onClick={() => { setName(t.name); setIcon(t.icon); setColor(t.color); }}
                className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-fg transition-colors hover:bg-muted">
                {t.name}
              </button>
            ))}
          </div>
        )}
        <div>
          <Label htmlFor="g-name">Зорилгын нэр</Label>
          <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={48} aria-invalid={!!errors.name} placeholder="Жишээ нь: Зөөврийн компьютер авах" />
          <FieldError>{errors.name}</FieldError>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="g-target">Зорилтот дүн (₮)</Label>
            <Input id="g-target" inputMode="numeric" value={target ? formatNumber(target) : ""} onChange={(e) => setTarget(parseAmount(e.target.value))} aria-invalid={!!errors.target} placeholder="0" className="num" />
            <FieldError>{errors.target}</FieldError>
          </div>
          {!goal && (
            <div>
              <Label htmlFor="g-initial">Одоо байгаа дүн (₮)</Label>
              <Input id="g-initial" inputMode="numeric" value={initial ? formatNumber(initial) : ""} onChange={(e) => setInitial(parseAmount(e.target.value))} aria-invalid={!!errors.initial} placeholder="0" className="num" />
              <FieldError>{errors.initial}</FieldError>
            </div>
          )}
          <div>
            <Label htmlFor="g-date">Зорилтот огноо</Label>
            <Input id="g-date" type="date" value={date} min={todayUB()} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.date} />
            <FieldError>{errors.date}</FieldError>
          </div>
        </div>
        <div>
          <Label>Дүрс ба өнгө</Label>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
            {GOAL_ICONS.map((k) => {
              const I = ICONS[k];
              return (
                <button key={k} type="button" onClick={() => setIcon(k)} aria-pressed={icon === k} aria-label={k}
                  className={cn("flex aspect-square items-center justify-center rounded-xl border transition-all", icon === k ? "border-transparent text-white" : "border-line text-sub hover:bg-muted")}
                  style={icon === k ? { backgroundColor: color } : undefined}>
                  <I className="h-[18px] w-[18px]" />
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {CATEGORY_COLORS.slice(0, 10).map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Өнгө ${c}`} aria-pressed={color === c}
                className="flex h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px rgb(var(--card)), 0 0 0 4px ${c}` : undefined }}>
                {color === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Болих</Button>
          <Button type="submit">{goal ? "Хадгалах" : "Зорилго нэмэх"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ContributionDialog({ goal, open, onOpenChange }: { goal: SavingsGoal | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useFinance();
  const addContribution = useFinance((s) => s.addContribution);
  const [mode, setMode] = useState<"in" | "out">("in");
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayUB());
  const [err, setErr] = useState<string>();
  useEffect(() => { if (open) { setMode("in"); setAmount(0); setDate(todayUB()); setErr(undefined); } }, [open]);
  if (!goal) return null;
  const p = goalProgress(data, goal.id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return setErr("Дүнгээ оруулна уу.");
    if (mode === "out" && amount > p.saved) return setErr(`Хамгийн ихдээ ${formatMNT(p.saved)} гаргах боломжтой.`);
    if (date > todayUB()) return setErr("Ирээдүйн огноо сонгох боломжгүй.");
    addContribution({ goalId: goal.id, amount: mode === "in" ? amount : -amount, date, note: mode === "in" ? "Хуримтлалд нэмсэн" : "Хуримтлалаас гаргасан" });
    const after = p.saved + (mode === "in" ? amount : -amount);
    if (mode === "in" && after >= goal.target && p.saved < goal.target) toast.success("Баяр хүргэе! Та зорилгодоо хүрлээ 🎉");
    else toast.success(mode === "in" ? `${formatMNT(amount)} хуримтлалд нэмэгдлээ` : `${formatMNT(amount)} хуримтлалаас гаргалаа`);
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={goal.name} description={`Одоогийн хуримтлал: ${formatMNT(p.saved)}`}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Segmented className="w-full" value={mode} onChange={setMode} options={[
          { value: "in", label: <><ArrowDownToLine className="h-4 w-4" />Нэмэх</>, color: "#10B981" },
          { value: "out", label: <><ArrowUpFromLine className="h-4 w-4" />Гаргах</>, color: "#EF4444" },
        ]} />
        <div>
          <Label htmlFor="c-amt">Дүн (₮)</Label>
          <Input id="c-amt" inputMode="numeric" autoFocus value={amount ? formatNumber(amount) : ""} onChange={(e) => { setAmount(parseAmount(e.target.value)); setErr(undefined); }} className="num text-lg font-semibold" placeholder="0" aria-invalid={!!err} />
          {mode === "in" && p.monthly > 0 && (
            <button type="button" onClick={() => setAmount(p.monthly)} className="mt-2 text-[12.5px] font-semibold text-primary hover:underline">Зөвлөмжит сарын дүн: {formatMNT(p.monthly)}</button>
          )}
          <FieldError>{err}</FieldError>
        </div>
        <div>
          <Label htmlFor="c-date">Огноо</Label>
          <Input id="c-date" type="date" value={date} max={todayUB()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <p className="flex gap-2 rounded-2xl bg-muted px-3.5 py-2.5 text-[12.5px] text-sub"><Info className="mt-0.5 h-4 w-4 shrink-0" />Хуримтлалд шилжүүлсэн мөнгө зарлагад тооцогдохгүй, зөвхөн боломжит үлдэгдлээс хасагдана.</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Болих</Button>
          <Button type="submit" variant={mode === "in" ? "success" : "danger"}>{mode === "in" ? "Нэмэх" : "Гаргах"}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function SavingsPage() {
  const data = useFinance();
  const deleteGoal = useFinance((s) => s.deleteGoal);
  const deleteContribution = useFinance((s) => s.deleteContribution);
  const [goalDlg, setGoalDlg] = useState<{ open: boolean; goal: SavingsGoal | null }>({ open: false, goal: null });
  const [contrib, setContrib] = useState<{ open: boolean; goal: SavingsGoal | null }>({ open: false, goal: null });

  const goals = useMemo(() => data.goals.map((g) => ({ g, p: goalProgress(data, g.id) })), [data]);
  const totalSaved = goals.reduce((a, x) => a + x.p.saved, 0);
  const totalTarget = goals.reduce((a, x) => a + x.g.target, 0);
  const monthlyNeed = goals.reduce((a, x) => a + x.p.monthly, 0);
  const history = [...data.contributions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);

  return (
    <div>
      <PageHeader title="Хуримтлал" description="Хувийн зорилгоо тодорхойлж, алхам алхмаар хуримтлуулаарай."
        actions={<Button onClick={() => setGoalDlg({ open: true, goal: null })}><Plus className="h-4 w-4" />Зорилго нэмэх</Button>} />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="relative overflow-hidden border-transparent bg-gradient-to-br from-emerald-500 to-emerald-700 p-5 text-white">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <p className="text-[13px] text-white/80">Нийт хуримтлал</p>
          <AnimatedNumber value={totalSaved} className="num mt-1 block text-[28px] font-bold tracking-tight" />
          <p className="mt-1 text-[12.5px] text-white/75">{totalTarget ? `Нийт зорилтын ${formatPct((totalSaved / totalTarget) * 100)}` : "Зорилго нэмээрэй"}</p>
        </Card>
        <Card className="p-5"><p className="text-[13px] text-sub">Нийт зорилтот дүн</p><p className="num mt-1 text-[24px] font-bold text-fg">{formatMNT(totalTarget)}</p><p className="text-[12.5px] text-sub">{goals.length} зорилго</p></Card>
        <Card className="p-5"><p className="text-[13px] text-sub">Сар бүр хуримтлуулах зөвлөмж</p><p className="num mt-1 text-[24px] font-bold text-primary">{formatMNT(monthlyNeed)}</p><p className="text-[12.5px] text-sub">Бүх зорилгодоо цагтаа хүрэхийн тулд</p></Card>
      </div>

      {goals.length === 0 ? (
        <Card><EmptyState icon={<PiggyBank className="h-6 w-6" />} title="Хуримтлалын зорилго алга" description="Зөөврийн компьютер, аялал эсвэл яаралтай хэрэгцээний сан гэх мэт зорилгоо нэмээрэй."
          action={<Button onClick={() => setGoalDlg({ open: true, goal: null })}><Plus className="h-4 w-4" />Эхний зорилгоо нэмэх</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map(({ g, p }, i) => (
            <motion.div key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="group flex h-full flex-col p-5 transition-shadow hover:shadow-lift">
                <div className="flex items-start gap-3">
                  <CategoryIcon icon={g.icon} color={g.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-fg">{g.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-sub"><CalendarDays className="h-3.5 w-3.5" />{formatDate(g.targetDate, { year: true })}</p>
                  </div>
                  <div className="flex">
                    <button onClick={() => setGoalDlg({ open: true, goal: g })} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-fg" aria-label="Зорилго засах"><Pencil className="h-4 w-4" /></button>
                    <button onClick={async () => {
                      if (await confirmAction({ title: "Зорилго устгах уу?", description: `«${g.name}» болон түүний бүх хуримтлалын бүртгэл устгагдана. Энэ үйлдлийг буцаах боломжгүй.` })) { deleteGoal(g.id); toast.success("Зорилго устгагдлаа"); }
                    }} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-danger" aria-label="Зорилго устгах"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-5 flex items-end justify-between">
                  <div>
                    <p className="num text-[24px] font-bold tracking-tight text-fg">{formatMNT(p.saved)}</p>
                    <p className="num text-[12.5px] text-sub">/ {formatMNT(g.target)}</p>
                  </div>
                  <p className="num text-[20px] font-bold" style={{ color: g.color }}>{formatPct(p.pct)}</p>
                </div>
                <div className="mt-3"><Progress value={p.pct} color={g.color} height={10} /></div>
                <div className="mt-4 flex-1 rounded-2xl bg-muted/70 px-3.5 py-2.5 text-[12.5px] text-sub">
                  {p.pct >= 100 ? (
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400"><PartyPopper className="h-4 w-4" />Зорилгодоо хүрсэн!</span>
                  ) : (
                    <>Дутуу <b className="num text-fg">{formatMNT(p.remaining)}</b> · Сар бүр <b className="num text-fg">{formatMNT(p.monthly)}</b> хуримтлуулбал {p.monthsLeft} сарын дотор хүрнэ.</>
                  )}
                </div>
                <Button variant="secondary" className="mt-4 w-full" onClick={() => setContrib({ open: true, goal: g })}>
                  <ArrowDownToLine className="h-4 w-4" />Нэмэх / Гаргах
                </Button>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <Card className="mt-5 p-5 md:p-6">
          <CardHeader title="Сүүлийн хөдөлгөөн" subtitle="Хуримтлалд нэмсэн, гаргасан дүнгүүд" />
          <ul className="mt-3 divide-y divide-line/60">
            {history.map((c) => {
              const g = data.goals.find((x) => x.id === c.goalId);
              return (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  {g && <CategoryIcon icon={g.icon} color={g.color} size="sm" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-fg">{g?.name}</p>
                    <p className="text-[12px] text-sub">{c.note} · {formatDate(c.date)}</p>
                  </div>
                  <span className={cn("num text-[13.5px] font-semibold", c.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-danger")}>{c.amount >= 0 ? "+" : "−"}{formatMNT(Math.abs(c.amount))}</span>
                  <button onClick={async () => {
                    if (await confirmAction({ title: "Бүртгэл устгах уу?", description: "Энэ хуримтлалын бүртгэл устгагдаж, зорилгын дүн шинэчлэгдэнэ." })) { deleteContribution(c.id); toast.success("Бүртгэл устгагдлаа"); }
                  }} className="rounded-lg p-1.5 text-sub hover:bg-muted hover:text-danger" aria-label="Устгах"><Trash2 className="h-4 w-4" /></button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <GoalDialog open={goalDlg.open} goal={goalDlg.goal} onOpenChange={(o) => setGoalDlg((s) => ({ ...s, open: o }))} />
      <ContributionDialog open={contrib.open} goal={contrib.goal} onOpenChange={(o) => setContrib((s) => ({ ...s, open: o }))} />
    </div>
  );
}
