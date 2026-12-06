"use client";
import { useEffect, useMemo, useState } from "react";
import { Copy, Pencil, Plus, Target, AlertTriangle, AlertOctagon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress, RingProgress } from "@/components/ui/progress";
import { Modal } from "@/components/ui/modal";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { CategoryIcon } from "@/components/category-icon";
import { confirmAction } from "@/components/ui/confirm";
import { useMonthData } from "@/hooks/use-month-stats";
import { useFinance } from "@/lib/store";
import { STATUS_COLOR, type BudgetLine } from "@/lib/finance";
import { formatMNT, formatNumber, formatPct, monthLabel, parseAmount, shiftMonth } from "@/lib/utils";

const STATUS_LABEL = { ok: "Хэвийн", warn: "Анхаарах", over: "Хэтэрсэн", none: "Төсөвгүй" } as const;

function BudgetEditor({
  open, onOpenChange, month, line,
}: { open: boolean; onOpenChange: (o: boolean) => void; month: string; line: BudgetLine | null }) {
  const categories = useFinance((s) => s.categories);
  const budgets = useFinance((s) => s.budgets);
  const setBudget = useFinance((s) => s.setBudget);
  const [catId, setCatId] = useState("");
  const [amount, setAmount] = useState(0);
  const [err, setErr] = useState<string>();
  const available = categories.filter((c) => c.type === "expense" && !budgets.some((b) => b.month === month && b.categoryId === c.id));

  useEffect(() => {
    if (!open) return;
    setCatId(line?.category.id ?? available[0]?.id ?? "");
    setAmount(line?.planned ?? 0);
    setErr(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, line]);

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={line ? "Төсөв засах" : "Төсөв нэмэх"} description={monthLabel(month)}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!catId) return setErr("Ангилал сонгоно уу.");
          if (amount <= 0) return setErr("Төсвийн дүн 0-ээс их байх ёстой.");
          setBudget(month, catId, amount);
          toast.success("Төсөв хадгалагдлаа");
          onOpenChange(false);
        }}
      >
        {line ? (
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
            <CategoryIcon icon={line.category.icon} color={line.category.color} />
            <div>
              <p className="font-semibold text-fg">{line.category.name}</p>
              <p className="text-[12.5px] text-sub">Зарцуулсан: {formatMNT(line.spent)}</p>
            </div>
          </div>
        ) : (
          <div>
            <Label htmlFor="b-cat">Ангилал</Label>
            <Select id="b-cat" value={catId} onChange={(e) => setCatId(e.target.value)}>
              {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
        )}
        <div>
          <Label htmlFor="b-amt">Сарын төсөв</Label>
          <div className="relative">
            <Input id="b-amt" inputMode="numeric" value={amount ? formatNumber(amount) : ""} placeholder="0" onChange={(e) => { setAmount(parseAmount(e.target.value)); setErr(undefined); }} className="num pr-9 text-lg font-semibold" aria-invalid={!!err} autoFocus />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-sub">₮</span>
          </div>
          <FieldError>{err}</FieldError>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Болих</Button>
          <Button type="submit">Хадгалах</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function BudgetPage() {
  const { data, month, stats, lines } = useMonthData();
  const copyBudget = useFinance((s) => s.copyBudget);
  const removeBudget = useFinance((s) => s.removeBudget);
  const [editor, setEditor] = useState<{ open: boolean; line: BudgetLine | null }>({ open: false, line: null });

  const planned = lines.filter((l) => l.planned > 0);
  const unplanned = lines.filter((l) => l.planned === 0);
  const totalPlanned = planned.reduce((a, l) => a + l.planned, 0);
  const totalSpent = planned.reduce((a, l) => a + l.spent, 0);
  const totalPct = totalPlanned ? (totalSpent / totalPlanned) * 100 : 0;
  const prevMonth = shiftMonth(month, -1);
  const prevCount = useMemo(() => data.budgets.filter((b) => b.month === prevMonth).length, [data.budgets, prevMonth]);
  const warnings = planned.filter((l) => l.pct >= 70).sort((a, b) => b.pct - a.pct);
  const totalStatus = totalPct >= 100 ? "over" : totalPct >= 70 ? "warn" : "ok";

  const copyPrev = async () => {
    if (!prevCount) return toast.error(`${monthLabel(prevMonth)}д төсөв төлөвлөөгүй байна.`);
    if (planned.length && !(await confirmAction({ title: "Өмнөх сарын төсвийг хуулах уу?", description: "Энэ сарын одоогийн төсөв өмнөх сарын төсвөөр солигдоно.", confirmLabel: "Хуулах", tone: "primary" }))) return;
    const n = copyBudget(prevMonth, month);
    toast.success(`${n} ангиллын төсөв хуулагдлаа`);
  };

  return (
    <div>
      <PageHeader
        title="Сарын төсөв"
        description="Ангилал бүрт сарын зарцуулалтын хязгаар тогтоож, зардлаа хяналтандаа байлгаарай."
        actions={
          <>
            <Button variant="outline" onClick={copyPrev}><Copy className="h-4 w-4" />Өмнөх сарынхыг хуулах</Button>
            <Button onClick={() => setEditor({ open: true, line: null })}><Plus className="h-4 w-4" />Төсөв нэмэх</Button>
          </>
        }
      />

      <div className="grid grid-cols-12 gap-4 md:gap-5 [&>*]:min-w-0">
        <Card className="col-span-12 flex flex-col items-center gap-6 p-6 sm:flex-row xl:col-span-5">
          <RingProgress value={totalPct} size={140} stroke={12} color={STATUS_COLOR[totalStatus]}>
            <span className="num text-[26px] font-bold text-fg">{formatPct(totalPct)}</span>
            <span className="text-[12px] text-sub">ашиглалт</span>
          </RingProgress>
          <div className="w-full flex-1 space-y-3">
            <div><p className="text-[12.5px] text-sub">Нийт төсөв</p><p className="num text-[22px] font-bold text-fg">{formatMNT(totalPlanned)}</p></div>
            <div className="grid grid-cols-2 gap-3">
              <div><p className="text-[12.5px] text-sub">Зарцуулсан</p><p className="num text-[15px] font-semibold text-fg">{formatMNT(totalSpent)}</p></div>
              <div><p className="text-[12.5px] text-sub">{totalPlanned - totalSpent >= 0 ? "Үлдсэн" : "Хэтэрсэн"}</p><p className="num text-[15px] font-semibold" style={{ color: totalPlanned - totalSpent >= 0 ? "#10B981" : "#EF4444" }}>{formatMNT(Math.abs(totalPlanned - totalSpent))}</p></div>
            </div>
            {stats.income > 0 && <p className="text-[12.5px] text-sub">Сарын орлогын {formatPct((totalPlanned / stats.income) * 100)}-ийг төлөвлөсөн</p>}
          </div>
        </Card>

        <Card className="col-span-12 p-6 xl:col-span-7">
          <h3 className="text-[15px] font-semibold text-fg">Анхааруулга</h3>
          {warnings.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-emerald/10 px-4 py-3 text-[13.5px] text-emerald-700 dark:text-emerald-300">
              {planned.length ? "Бүх ангиллын зарцуулалт хэвийн түвшинд байна. Сайн байна!" : "Төсөв төлөвлөсний дараа анхааруулга энд харагдана."}
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {warnings.slice(0, 4).map((l) => (
                <li key={l.category.id} className="flex gap-3 rounded-2xl px-3.5 py-3" style={{ backgroundColor: `${STATUS_COLOR[l.status]}14` }}>
                  {l.status === "over" ? <AlertOctagon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-danger" /> : <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-warning" />}
                  <p className="text-[13.5px] leading-snug text-fg">
                    {l.status === "over" && l.spent === l.planned
                      ? <>«{l.category.name}» ангиллын сарын төсвийг бүрэн зарцуулсан байна. Энэ ангилалд нэмэлт зардал гаргахгүй байхыг зөвлөж байна.</>
                      : l.status === "over"
                      ? <>«{l.category.name}» ангиллын төсвийг <b className="num">{formatMNT(l.spent - l.planned)}</b>-өөр хэтрүүлсэн байна. Дараагийн зардлаа сайтар төлөвлөөрэй.</>
                      : <>«{l.category.name}» ангиллын төсвийн <b className="num">{formatPct(l.pct)}</b>-ийг зарцуулсан байна. Сарын үлдсэн хугацаанд зардлаа хянахыг зөвлөж байна.</>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {planned.length === 0 ? (
          <Card className="col-span-12">
            <EmptyState icon={<Target className="h-6 w-6" />} title={`${monthLabel(month)}д төсөв төлөвлөөгүй байна`} description="Ангилал бүрт хязгаар тогтоох эсвэл өмнөх сарын төсвийг хуулж эхлээрэй."
              action={<div className="flex flex-wrap justify-center gap-2"><Button variant="outline" onClick={copyPrev}><Copy className="h-4 w-4" />Өмнөх сарынхыг хуулах</Button><Button onClick={() => setEditor({ open: true, line: null })}><Plus className="h-4 w-4" />Төсөв нэмэх</Button></div>} />
          </Card>
        ) : (
          planned.map((l, i) => (
            <motion.div key={l.category.id} className="col-span-12 sm:col-span-6 xl:col-span-4"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3 }}>
              <Card className="group h-full p-5 transition-shadow duration-200 hover:shadow-lift">
                <div className="flex items-start gap-3">
                  <CategoryIcon icon={l.category.icon} color={l.category.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-fg">{l.category.name}</p>
                    <span className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: STATUS_COLOR[l.status] }}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[l.status] }} />{STATUS_LABEL[l.status]}
                    </span>
                  </div>
                  <div className="flex gap-0.5">
                    <button onClick={() => setEditor({ open: true, line: l })} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-fg" aria-label={`${l.category.name} төсөв засах`}><Pencil className="h-4 w-4" /></button>
                    <button onClick={async () => {
                      if (await confirmAction({ title: "Төсөв устгах уу?", description: `«${l.category.name}» ангиллын энэ сарын төсөв устгагдана. Гүйлгээнүүд хэвээр үлдэнэ.` })) {
                        removeBudget(month, l.category.id); toast.success("Төсөв устгагдлаа");
                      }
                    }} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-danger" aria-label={`${l.category.name} төсөв устгах`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-5 flex items-end justify-between">
                  <div>
                    <p className="text-[12px] text-sub">Зарцуулсан</p>
                    <p className="num text-[22px] font-bold tracking-tight text-fg">{formatMNT(l.spent)}</p>
                  </div>
                  <p className="num text-[13px] text-sub">/ {formatMNT(l.planned)}</p>
                </div>
                <div className="mt-3"><Progress value={l.pct} color={STATUS_COLOR[l.status]} height={10} /></div>
                <div className="mt-2.5 flex justify-between text-[12.5px]">
                  <span className="num font-semibold" style={{ color: STATUS_COLOR[l.status] }}>{formatPct(l.pct)} ашигласан</span>
                  <span className="num text-sub">{l.remaining >= 0 ? `${formatMNT(l.remaining)} үлдсэн` : `${formatMNT(-l.remaining)} хэтэрсэн`}</span>
                </div>
              </Card>
            </motion.div>
          ))
        )}

        {unplanned.length > 0 && (
          <Card className="col-span-12 p-5">
            <h3 className="text-[14px] font-semibold text-fg">Төсөвгүй зардал</h3>
            <p className="text-[12.5px] text-sub">Эдгээр ангилалд зарлага гарсан ч төсөв төлөвлөөгүй байна.</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {unplanned.map((l) => (
                <li key={l.category.id}>
                  <button onClick={() => setEditor({ open: true, line: l })} className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-[13px] transition-colors hover:bg-muted">
                    <CategoryIcon icon={l.category.icon} color={l.category.color} size="sm" className="!h-7 !w-7" />
                    <span className="font-medium text-fg">{l.category.name}</span>
                    <span className="num text-sub">{formatMNT(l.spent)}</span>
                    <Plus className="h-3.5 w-3.5 text-primary" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <BudgetEditor open={editor.open} onOpenChange={(o) => setEditor((e) => ({ ...e, open: o }))} month={month} line={editor.line} />
    </div>
  );
}
