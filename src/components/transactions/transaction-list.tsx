"use client";
import { Pencil, Trash2, Repeat, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { CategoryIcon } from "@/components/category-icon";
import { confirmAction } from "@/components/ui/confirm";
import { Badge } from "@/components/ui/badge";
import { useFinance, useUI } from "@/lib/store";
import { categoryMap, fallbackCategory } from "@/lib/finance";
import type { Transaction } from "@/lib/types";
import { cn, formatDate, formatMNT } from "@/lib/utils";
import { useMemo } from "react";

export function useTxActions() {
  const del = useFinance((s) => s.deleteTransaction);
  const restore = useFinance((s) => s.restoreTransaction);
  const openSheet = useUI((s) => s.openSheet);
  return {
    edit: (t: Transaction) => openSheet(t.type, t.id),
    remove: async (t: Transaction) => {
      const ok = await confirmAction({
        title: "Гүйлгээ устгах уу?",
        description: `${t.description || "Энэ гүйлгээ"} (${formatMNT(t.amount)}) устгагдах бөгөөд тайлан, төсөв шууд шинэчлэгдэнэ.`,
      });
      if (!ok) return;
      const removed = del(t.id);
      toast.success("Гүйлгээ устгагдлаа", removed ? { action: { label: "Буцаах", onClick: () => restore(removed) } } : undefined);
    },
  };
}

function Amount({ t }: { t: Transaction }) {
  return (
    <span className={cn("num font-semibold", t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-fg")}>
      {t.type === "income" ? "+" : "−"}{formatMNT(t.amount)}
    </span>
  );
}

export function TransactionList({ items, compact }: { items: Transaction[]; compact?: boolean }) {
  const categories = useFinance((s) => s.categories);
  const cats = useMemo(() => categoryMap({ categories } as never), [categories]);
  const { edit, remove } = useTxActions();

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-[12px] font-semibold uppercase tracking-wide text-sub">
              <th className="py-3 pl-2 pr-3 font-semibold">Гүйлгээ</th>
              <th className="px-3 py-3 font-semibold">Ангилал</th>
              <th className="px-3 py-3 font-semibold">Огноо</th>
              <th className="px-3 py-3 font-semibold">Төрөл</th>
              <th className="px-3 py-3 text-right font-semibold">Дүн</th>
              <th className="w-[92px] py-3 pl-3 pr-2 text-right font-semibold"><span className="sr-only">Үйлдэл</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => {
              const c = cats.get(t.categoryId) ?? fallbackCategory(t.categoryId);
              return (
                <tr key={t.id} className="group border-b border-line/60 transition-colors last:border-0 hover:bg-muted/50">
                  <td className="py-3 pl-2 pr-3">
                    <div className="flex items-center gap-3">
                      <CategoryIcon icon={c.icon} color={c.color} />
                      <div className="min-w-0">
                        <p className="max-w-[260px] truncate text-[14px] font-semibold text-fg">{t.description || c.name}</p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          {t.recurringId && <span className="inline-flex items-center gap-1 text-[11.5px] text-sub"><Repeat className="h-3 w-3" />Давтагдах</span>}
                          {t.type === "expense" && !t.essential && <span className="text-[11.5px] text-sub">{t.recurringId ? "· " : ""}Зайлшгүй бус</span>}
                          {t.isDemo && <Badge className="!px-1.5 !py-0 text-[10px]">Демо</Badge>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[13.5px] text-sub">{c.name}</td>
                  <td className="num px-3 py-3 text-[13.5px] text-sub">{formatDate(t.date)}</td>
                  <td className="px-3 py-3">
                    {t.type === "income"
                      ? <Badge tone="success"><ArrowDownLeft className="h-3 w-3" />Орлого</Badge>
                      : <Badge tone="primary"><ArrowUpRight className="h-3 w-3" />Зарлага</Badge>}
                  </td>
                  <td className="px-3 py-3 text-right text-[14px]"><Amount t={t} /></td>
                  <td className="py-3 pl-3 pr-2">
                    <div className="flex justify-end gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                      <button onClick={() => edit(t)} className="rounded-lg p-2 text-sub hover:bg-card hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label="Засах"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => remove(t)} className="rounded-lg p-2 text-sub hover:bg-card hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50" aria-label="Устгах"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <ul className={cn("divide-y divide-line/60 md:hidden", compact && "-mx-1")}>
        {items.map((t) => {
          const c = cats.get(t.categoryId) ?? fallbackCategory(t.categoryId);
          return (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <button onClick={() => edit(t)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`${t.description || c.name} засах`}>
                <CategoryIcon icon={c.icon} color={c.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-fg">{t.description || c.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-sub">
                    {t.recurringId && <Repeat className="h-3 w-3 shrink-0" />}{c.name} · {formatDate(t.date)}
                  </p>
                </div>
                <span className="text-[14.5px]"><Amount t={t} /></span>
              </button>
              <button onClick={() => remove(t)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sub active:bg-muted" aria-label="Устгах">
                <Trash2 className="h-[17px] w-[17px]" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
