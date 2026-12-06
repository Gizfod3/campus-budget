"use client";
import { useMemo, useState } from "react";
import { Search, Plus, Receipt, Repeat, SlidersHorizontal, X, Pause, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { TransactionList } from "@/components/transactions/transaction-list";
import { CategoryIcon } from "@/components/category-icon";
import { confirmAction } from "@/components/ui/confirm";
import { Badge } from "@/components/ui/badge";
import { useFinance, useUI } from "@/lib/store";
import { formatMNT, monthLabel, monthOf } from "@/lib/utils";
import { cn } from "@/lib/utils";

type TypeFilter = "all" | "income" | "expense";
type Sort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";
type Scope = "month" | "all";

export default function TransactionsPage() {
  const transactions = useFinance((s) => s.transactions);
  const categories = useFinance((s) => s.categories);
  const recurring = useFinance((s) => s.recurring);
  const setRecurringActive = useFinance((s) => s.setRecurringActive);
  const deleteRecurring = useFinance((s) => s.deleteRecurring);
  const month = useUI((s) => s.month);
  const openSheet = useUI((s) => s.openSheet);

  const [q, setQ] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState<Sort>("date-desc");
  const [scope, setScope] = useState<Scope>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(30);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const catName = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
    let list = transactions.filter((t) => {
      if (scope === "month" && monthOf(t.date) !== month) return false;
      if (type !== "all" && t.type !== type) return false;
      if (cat && t.categoryId !== cat) return false;
      if (from && t.date < from) return false;
      if (to && t.date > to) return false;
      if (query && !(t.description.toLowerCase().includes(query) || catName.get(t.categoryId)?.includes(query) || String(t.amount).includes(query.replace(/[^\d]/g, "") || "§"))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "date-asc": return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case "amount-desc": return b.amount - a.amount;
        case "amount-asc": return a.amount - b.amount;
        default: return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });
    return list;
  }, [transactions, categories, q, type, cat, sort, scope, month, from, to]);

  const income = filtered.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
  const expense = filtered.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);
  const activeFilters = [cat, from, to].filter(Boolean).length + (type !== "all" ? 1 : 0);
  const clear = () => { setQ(""); setType("all"); setCat(""); setFrom(""); setTo(""); };

  const catOptions = categories.filter((c) => type === "all" || c.type === type);

  return (
    <div>
      <PageHeader
        title="Гүйлгээ"
        description="Орлого, зарлагаа бүртгэж, хайж, шүүж, засварлаарай."
        actions={
          <>
            <Button variant="outline" onClick={() => openSheet("income")}><Plus className="h-4 w-4" />Орлого</Button>
            <Button onClick={() => openSheet("expense")}><Plus className="h-4 w-4" />Зарлага</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-3 gap-3">
        {[
          { l: "Орлого", v: income, c: "text-emerald-600 dark:text-emerald-400" },
          { l: "Зарлага", v: expense, c: "text-fg" },
          { l: "Зөрүү", v: income - expense, c: income - expense >= 0 ? "text-primary" : "text-danger" },
        ].map((x) => (
          <Card key={x.l} className="p-4">
            <p className="text-[12.5px] text-sub">{x.l}</p>
            <p className={cn("num mt-1 truncate text-[16px] font-bold md:text-[20px]", x.c)}>{formatMNT(x.v)}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 md:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Тайлбар, ангилал, дүнгээр хайх" className="pl-10" aria-label="Гүйлгээ хайх" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<Scope> value={scope} onChange={setScope} options={[{ value: "month", label: monthLabel(month) }, { value: "all", label: "Бүх хугацаа" }]} />
            <Segmented<TypeFilter> value={type} onChange={(v) => { setType(v); setCat(""); }} options={[{ value: "all", label: "Бүгд" }, { value: "income", label: "Орлого" }, { value: "expense", label: "Зарлага" }]} />
            <Button variant={showFilters ? "secondary" : "outline"} onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
              <SlidersHorizontal className="h-4 w-4" />Шүүлтүүр{activeFilters > 0 && <Badge tone="primary">{activeFilters}</Badge>}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-muted/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="f-cat">Ангилал</Label>
              <Select id="f-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">Бүх ангилал</option>
                {catOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="f-from">Эхлэх огноо</Label>
              <Input id="f-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value) setScope("all"); }} />
            </div>
            <div>
              <Label htmlFor="f-to">Дуусах огноо</Label>
              <Input id="f-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); if (e.target.value) setScope("all"); }} />
            </div>
            <div>
              <Label htmlFor="f-sort">Эрэмбэлэх</Label>
              <Select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="date-desc">Огноо: шинэ нь эхэндээ</option>
                <option value="date-asc">Огноо: хуучин нь эхэндээ</option>
                <option value="amount-desc">Дүн: ихээс бага</option>
                <option value="amount-asc">Дүн: багаас их</option>
              </Select>
            </div>
            {activeFilters > 0 && (
              <div className="sm:col-span-2 lg:col-span-4">
                <Button variant="ghost" size="sm" onClick={clear}><X className="h-4 w-4" />Шүүлтүүр цэвэрлэх</Button>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          {filtered.length ? (
            <>
              <TransactionList items={filtered.slice(0, limit)} />
              {filtered.length > limit && (
                <div className="mt-4 flex justify-center">
                  <Button variant="secondary" onClick={() => setLimit((l) => l + 30)}>Цааш үзэх ({filtered.length - limit})</Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title={transactions.length ? "Илэрц олдсонгүй" : "Гүйлгээ бүртгэгдээгүй байна"}
              description={transactions.length ? "Хайлт эсвэл шүүлтүүрээ өөрчлөөд дахин оролдоно уу." : "Эхний орлого, зарлагаа нэмж санхүүгээ хянаж эхлээрэй."}
              action={transactions.length ? <Button variant="outline" onClick={() => { clear(); setScope("all"); }}>Шүүлтүүр цэвэрлэх</Button> : <Button onClick={() => openSheet("expense")}><Plus className="h-4 w-4" />Гүйлгээ нэмэх</Button>}
            />
          )}
        </div>
      </Card>

      <Card className="mt-5 p-5 md:p-6">
        <CardHeader title="Давтагдах гүйлгээ" subtitle="Сар бүр автоматаар нэг удаа бүртгэгдэнэ. Давхардал үүсэхгүй."
          icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Repeat className="h-5 w-5" /></span>} />
        {recurring.length === 0 ? (
          <p className="mt-4 text-[13.5px] text-sub">Давтагдах гүйлгээ алга. Гүйлгээ нэмэхдээ «Сар бүр давтагдах» сонголтыг идэвхжүүлээрэй.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line/60">
            {recurring.map((r) => {
              const c = categories.find((x) => x.id === r.categoryId);
              return (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  {c && <CategoryIcon icon={c.icon} color={c.color} />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-fg">{r.description || c?.name}</p>
                    <p className="text-[12.5px] text-sub">Сар бүр · Өдөр: {r.dayOfMonth} · {r.type === "income" ? "Орлого" : "Зарлага"}</p>
                  </div>
                  <span className={cn("num text-[14px] font-semibold", r.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-fg")}>{formatMNT(r.amount)}</span>
                  {!r.active && <Badge>Зогссон</Badge>}
                  <button
                    onClick={() => { setRecurringActive(r.id, !r.active); toast.success(r.active ? "Давталт зогслоо" : "Давталт сэргэлээ"); }}
                    className="rounded-lg p-2 text-sub hover:bg-muted hover:text-fg" aria-label={r.active ? "Түр зогсоох" : "Сэргээх"}
                  >
                    {r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={async () => {
                      if (await confirmAction({ title: "Давталтыг устгах уу?", description: "Өмнө бүртгэгдсэн гүйлгээнүүд хэвээр үлдэнэ. Цаашид автоматаар бүртгэгдэхгүй." })) {
                        deleteRecurring(r.id);
                        toast.success("Давтагдах гүйлгээ устгагдлаа");
                      }
                    }}
                    className="rounded-lg p-2 text-sub hover:bg-muted hover:text-danger" aria-label="Устгах"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
