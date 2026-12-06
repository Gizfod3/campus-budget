"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Repeat, ShieldCheck, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryDialog } from "./category-dialog";
import { useFinance, useUI } from "@/lib/store";
import { cn, formatMNT, formatNumber, parseAmount, todayUB } from "@/lib/utils";
import type { TxType } from "@/lib/types";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number({ invalid_type_error: "Дүнгээ оруулна уу." }).int().min(1, "Дүн 0-ээс их байх ёстой.").max(100_000_000_000, "Дүн хэт их байна."),
  categoryId: z.string().min(1, "Ангилал сонгоно уу."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Огноо буруу байна.").refine((d) => d <= "2100-01-01" && d >= "2000-01-01", "Огноо буруу байна."),
  description: z.string().max(120, "Тайлбар 120 тэмдэгтээс хэтрэхгүй."),
  essential: z.boolean(),
  recurring: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

export function TransactionSheet() {
  const { open, type: initialType, editId } = useUI((s) => s.sheet);
  const closeSheet = useUI((s) => s.closeSheet);
  const categories = useFinance((s) => s.categories);
  const transactions = useFinance((s) => s.transactions);
  const recurring = useFinance((s) => s.recurring);
  const addTransaction = useFinance((s) => s.addTransaction);
  const updateTransaction = useFinance((s) => s.updateTransaction);
  const editing = editId ? transactions.find((t) => t.id === editId) : undefined;
  const [catDialog, setCatDialog] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "expense", amount: 0, categoryId: "", date: todayUB(), description: "", essential: true, recurring: false },
  });
  const { control, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitting } } = form;
  const type = watch("type");
  const categoryId = watch("categoryId");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const rule = editing.recurringId ? recurring.find((r) => r.id === editing.recurringId) : undefined;
      reset({
        type: editing.type, amount: editing.amount, categoryId: editing.categoryId, date: editing.date,
        description: editing.description, essential: editing.essential, recurring: Boolean(rule?.active),
      });
    } else {
      reset({ type: initialType, amount: 0, categoryId: "", date: todayUB(), description: "", essential: true, recurring: false });
    }
    setTimeout(() => amountRef.current?.focus(), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editId]);

  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);

  const onSubmit = (v: FormValues) => {
    const input = { ...v, description: v.description ?? "" };
    if (editing) {
      updateTransaction(editing.id, input);
      toast.success("Гүйлгээ шинэчлэгдлээ");
    } else {
      addTransaction(input);
      toast.success(v.type === "income" ? "Орлого нэмэгдлээ" : "Зарлага нэмэгдлээ", {
        description: `${formatMNT(v.amount)} · ${categories.find((c) => c.id === v.categoryId)?.name ?? ""}`,
      });
    }
    closeSheet();
  };

  const accent = type === "income" ? "#10B981" : "#6366F1";

  return (
    <>
      <Modal
        open={open}
        onOpenChange={(o) => !o && closeSheet()}
        title={editing ? "Гүйлгээ засах" : "Гүйлгээ нэмэх"}
        description={editing ? undefined : "Орлого эсвэл зарлагаа хурдан бүртгээрэй."}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Segmented<TxType>
                className="w-full"
                value={field.value}
                onChange={(v) => { field.onChange(v); setValue("categoryId", ""); setValue("essential", v === "expense"); }}
                options={[
                  { value: "expense", label: <><ArrowUpRight className="h-4 w-4" />Зарлага</>, color: "#6366F1" },
                  { value: "income", label: <><ArrowDownLeft className="h-4 w-4" />Орлого</>, color: "#10B981" },
                ]}
              />
            )}
          />

          <div className="rounded-[20px] border border-line bg-muted/60 px-4 py-5 text-center">
            <label htmlFor="amount" className="text-[12.5px] font-medium text-sub">Дүн</label>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <div className="mt-1 flex items-center justify-center">
                  <input
                    id="amount"
                    ref={amountRef}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={field.value ? formatNumber(field.value) : ""}
                    onChange={(e) => field.onChange(parseAmount(e.target.value))}
                    aria-invalid={!!errors.amount}
                    className="num min-w-0 max-w-full bg-transparent text-center text-[40px] font-bold leading-tight tracking-tight text-fg placeholder:text-sub/40 focus:outline-none"
                    style={{ caretColor: accent, width: `${Math.max(1, (field.value ? formatNumber(field.value) : "0").length) * 0.62 + 0.3}em` }}
                  />
                  <span className="ml-1 text-[32px] font-bold text-sub/60">₮</span>
                </div>
              )}
            />
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {[5000, 10000, 20000, 50000].map((q) => (
                <button key={q} type="button" onClick={() => setValue("amount", (watch("amount") || 0) + q, { shouldValidate: true })}
                  className="rounded-full border border-line bg-card px-3 py-1 text-[12.5px] font-semibold text-sub transition-colors hover:border-primary/40 hover:text-fg">
                  +{formatNumber(q)}
                </button>
              ))}
            </div>
            <FieldError>{errors.amount?.message}</FieldError>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label className="mb-0">Ангилал</Label>
              <button type="button" onClick={() => setCatDialog(true)} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline">
                <Plus className="h-3.5 w-3.5" /> Шинэ ангилал
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Ангилал">
              {cats.map((c) => {
                const active = categoryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setValue("categoryId", c.id, { shouldValidate: true });
                      if (c.type === "expense") setValue("essential", c.essential);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-2.5 text-center transition-all duration-150",
                      active ? "border-transparent shadow-soft" : "border-line hover:border-line hover:bg-muted",
                    )}
                    style={active ? { backgroundColor: `${c.color}14`, boxShadow: `inset 0 0 0 1.5px ${c.color}` } : undefined}
                  >
                    <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                    <span className="line-clamp-2 text-[11.5px] font-medium leading-tight text-fg">{c.name}</span>
                  </button>
                );
              })}
            </div>
            <FieldError>{errors.categoryId?.message}</FieldError>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="tx-date">Огноо</Label>
              <Controller control={control} name="date" render={({ field }) => (
                <Input id="tx-date" type="date" {...field} aria-invalid={!!errors.date} />
              )} />
              <FieldError>{errors.date?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="tx-desc">Тайлбар <span className="font-normal text-sub/70">(заавал биш)</span></Label>
              <Controller control={control} name="description" render={({ field }) => (
                <Input id="tx-desc" placeholder={type === "income" ? "Жишээ нь: Цагийн ажил" : "Жишээ нь: Үдийн хоол"} maxLength={120} {...field} />
              )} />
              <FieldError>{errors.description?.message}</FieldError>
            </div>
          </div>

          <div className="space-y-2">
            {type === "expense" && (
              <Controller control={control} name="essential" render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald/10 text-emerald-600 dark:text-emerald-400"><ShieldCheck className="h-[18px] w-[18px]" /></span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-fg">Зайлшгүй зардал</span>
                    <span className="block text-[12.5px] text-sub">{field.value ? "Амьдралын үндсэн хэрэгцээ" : "Зайлшгүй бус, хойшлуулж болох"}</span>
                  </span>
                  <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Зайлшгүй зардал" />
                </label>
              )} />
            )}
            <Controller control={control} name="recurring" render={({ field }) => (
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Repeat className="h-[18px] w-[18px]" /></span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-fg">Сар бүр давтагдах</span>
                  <span className="block text-[12.5px] text-sub">Дараагийн сарууд автоматаар нэг удаа бүртгэгдэнэ.</span>
                </span>
                <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Сар бүр давтагдах" />
              </label>
            )} />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button variant="outline" size="lg" onClick={closeSheet}>Болих</Button>
            <Button type="submit" size="lg" disabled={isSubmitting} style={{ backgroundColor: accent }}>
              {editing ? "Хадгалах" : type === "income" ? "Орлого нэмэх" : "Зарлага нэмэх"}
            </Button>
          </div>
        </form>
      </Modal>
      <CategoryDialog
        open={catDialog}
        onOpenChange={setCatDialog}
        type={type}
        onCreated={(c) => { setValue("categoryId", c.id, { shouldValidate: true }); if (c.type === "expense") setValue("essential", c.essential); }}
      />
    </>
  );
}
