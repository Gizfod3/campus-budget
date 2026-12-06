"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CategoryIcon, ICONS } from "@/components/category-icon";
import { CATEGORY_COLORS, ICON_CHOICES } from "@/lib/categories";
import { useFinance } from "@/lib/store";
import type { Category, TxType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryDialog({
  open, onOpenChange, type, editing, onCreated,
}: { open: boolean; onOpenChange: (o: boolean) => void; type: TxType; editing?: Category | null; onCreated?: (c: Category) => void }) {
  const addCategory = useFinance((s) => s.addCategory);
  const updateCategory = useFinance((s) => s.updateCategory);
  const categories = useFinance((s) => s.categories);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [essential, setEssential] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setIcon(editing?.icon ?? "sparkles");
    setColor(editing?.color ?? CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]);
    setEssential(editing?.essential ?? false);
    setError(undefined);
  }, [open, editing]);

  const save = () => {
    const n = name.trim();
    if (n.length < 2) return setError("Ангиллын нэр хамгийн багадаа 2 тэмдэгт байна.");
    if (n.length > 32) return setError("Ангиллын нэр 32 тэмдэгтээс хэтрэхгүй.");
    const t = editing?.type ?? type;
    if (categories.some((c) => c.type === t && c.name.toLowerCase() === n.toLowerCase() && c.id !== editing?.id)) {
      return setError("Ийм нэртэй ангилал аль хэдийн байна.");
    }
    if (editing) {
      updateCategory(editing.id, { name: n, icon, color, essential });
      toast.success("Ангилал шинэчлэгдлээ");
    } else {
      const c = addCategory({ name: n, icon, color, essential: t === "expense" ? essential : false, type: t });
      toast.success("Шинэ ангилал нэмэгдлээ");
      onCreated?.(c);
    }
    onOpenChange(false);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={editing ? "Ангилал засах" : "Шинэ ангилал"} description="Өөрийн ангиллын нэр, дүрс, өнгийг сонгоно уу.">
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
          <CategoryIcon icon={icon} color={color} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-fg">{name || "Ангиллын нэр"}</p>
            <p className="text-[13px] text-sub">{(editing?.type ?? type) === "expense" ? "Зарлагын ангилал" : "Орлогын ангилал"}</p>
          </div>
        </div>
        <div>
          <Label htmlFor="cat-name">Нэр</Label>
          <Input id="cat-name" value={name} onChange={(e) => { setName(e.target.value); setError(undefined); }} placeholder="Жишээ нь: Фитнес" aria-invalid={!!error} autoFocus />
          <FieldError>{error}</FieldError>
        </div>
        <div>
          <Label>Дүрс</Label>
          <div className="grid grid-cols-8 gap-2">
            {ICON_CHOICES.map((k) => {
              const I = ICONS[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIcon(k)}
                  aria-label={k}
                  aria-pressed={icon === k}
                  className={cn("flex aspect-square items-center justify-center rounded-xl border transition-all", icon === k ? "border-transparent text-white" : "border-line text-sub hover:bg-muted")}
                  style={icon === k ? { backgroundColor: color } : undefined}
                >
                  <I className="h-[18px] w-[18px]" />
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <Label>Өнгө</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Өнгө ${c}`} aria-pressed={color === c}
                className="flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110"
                style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px rgb(var(--card)), 0 0 0 4px ${c}` : undefined }}>
                {color === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </div>
        {(editing?.type ?? type) === "expense" && (
          <label className="flex items-center justify-between gap-4 rounded-2xl border border-line p-3.5">
            <div>
              <p className="text-sm font-semibold text-fg">Зайлшгүй зардал</p>
              <p className="text-[12.5px] text-sub">Хэмнэлтийн зөвлөмжид энэ ангиллыг бууруулахгүй.</p>
            </div>
            <Switch checked={essential} onCheckedChange={setEssential} />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Болих</Button>
          <Button onClick={save}>{editing ? "Хадгалах" : "Нэмэх"}</Button>
        </div>
      </div>
    </Modal>
  );
}
