"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  User, Palette, Bell, Tags, ShieldCheck, Database, LogOut, Trash2, Sun, Moon, Monitor, Plus, Pencil, Download, FileJson, Sparkles, KeyRound, Gauge,
} from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/ui/segmented";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryDialog } from "@/components/transactions/category-dialog";
import { Avatar } from "@/components/layout/avatar";
import { confirmAction } from "@/components/ui/confirm";
import { useFinance, useUI } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { exportAllCSV, exportJSON } from "@/lib/export";
import { getData } from "@/lib/store";
import type { Category, NotificationPrefs, Preferences } from "@/lib/types";
import { formatNumber, parseAmount, shiftMonth, currentMonthUB } from "@/lib/utils";

function Section({ id, icon: Icon, title, description, children }: { id: string; icon: typeof User; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-24 p-5 md:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight text-fg">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-sub">{description}</p>}
        </div>
      </div>
      {children}
    </Card>
  );
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Нэрээ оруулна уу.").max(40, "Нэр хэт урт байна."),
  university: z.string().trim().max(80, "Хэт урт байна."),
  income: z.number().int().min(0).max(100_000_000_000),
  savings: z.number().int().min(0).max(100_000_000_000),
});
type ProfileValues = z.infer<typeof profileSchema>;

function ProfileSection() {
  const profile = useFinance((s) => s.profile);
  const updateProfile = useFinance((s) => s.updateProfile);
  const { register, handleSubmit, setValue, watch, formState: { errors, isDirty }, reset } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, university: profile.university, income: profile.monthlyIncomeTarget, savings: profile.monthlySavingsTarget },
  });
  const income = watch("income");
  const savings = watch("savings");
  const save = (v: ProfileValues) => {
    updateProfile({ name: v.name, university: v.university, monthlyIncomeTarget: v.income, monthlySavingsTarget: v.savings });
    reset(v);
    toast.success("Профайл хадгалагдлаа");
  };
  return (
    <Section id="profile" icon={User} title="Профайл" description="Хувийн мэдээлэл болон сарын зорилт">
      <form onSubmit={handleSubmit(save)} className="space-y-4" noValidate>
        <div className="flex items-center gap-3">
          <Avatar name={watch("name")} className="h-14 w-14 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-fg">{watch("name") || "Хэрэглэгч"}</p>
            <p className="truncate text-[13px] text-sub">{profile.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><Label htmlFor="p-name">Нэр</Label><Input id="p-name" {...register("name")} aria-invalid={!!errors.name} /><FieldError>{errors.name?.message}</FieldError></div>
          <div><Label htmlFor="p-uni">Их сургууль <span className="font-normal text-sub/70">(заавал биш)</span></Label><Input id="p-uni" {...register("university")} placeholder="Жишээ нь: МУИС" /><FieldError>{errors.university?.message}</FieldError></div>
          <div>
            <Label htmlFor="p-inc">Сарын хүлээгдэж буй орлого (₮)</Label>
            <Input id="p-inc" inputMode="numeric" className="num" value={income ? formatNumber(income) : ""} placeholder="0" onChange={(e) => setValue("income", parseAmount(e.target.value), { shouldDirty: true })} />
          </div>
          <div>
            <Label htmlFor="p-sav">Сарын хуримтлалын зорилт (₮)</Label>
            <Input id="p-sav" inputMode="numeric" className="num" value={savings ? formatNumber(savings) : ""} placeholder="0" onChange={(e) => setValue("savings", parseAmount(e.target.value), { shouldDirty: true })} />
          </div>
        </div>
        <div className="flex justify-end"><Button type="submit" disabled={!isDirty}>Хадгалах</Button></div>
      </form>
    </Section>
  );
}

function AppearanceSection() {
  const theme = useFinance((s) => s.preferences.theme);
  const update = useFinance((s) => s.updatePreferences);
  return (
    <Section id="appearance" icon={Palette} title="Харагдац" description="Гэрэл эсвэл харанхуй горим сонгоно уу">
      <Segmented<Preferences["theme"]> className="w-full sm:w-auto" value={theme} onChange={(v) => update({ theme: v })} options={[
        { value: "light", label: <><Sun className="h-4 w-4" />Гэрэл</> },
        { value: "dark", label: <><Moon className="h-4 w-4" />Харанхуй</> },
        { value: "system", label: <><Monitor className="h-4 w-4" />Системийн</> },
      ]} />
    </Section>
  );
}

const NOTIF_LABELS: { key: keyof NotificationPrefs; title: string; desc: string }[] = [
  { key: "budget", title: "Төсвийн хязгаарын анхааруулга", desc: "Ангиллын төсвийн 80%-д хүрэх болон хэтрэх үед" },
  { key: "rent", title: "Байрны түрээсийн сануулга", desc: "Төлөх өдрөөс 5 хоногийн өмнө" },
  { key: "recurring", title: "Давтагдах гүйлгээ", desc: "Давтагдах гүйлгээ автоматаар бүртгэгдэх үед" },
  { key: "goal", title: "Хуримтлалын амжилт", desc: "Зорилгынхоо 50% болон 100%-д хүрэх үед" },
  { key: "report", title: "Сарын тайлан", desc: "Өмнөх сарын тайлан бэлэн болох үед" },
  { key: "unusual", title: "Огцом өссөн зардал", desc: "Ангиллын зардал өмнөх сараас мэдэгдэхүйц өсөх үед" },
];

function NotificationSection() {
  const prefs = useFinance((s) => s.preferences.notifications);
  const update = useFinance((s) => s.updatePreferences);
  return (
    <Section id="notifications" icon={Bell} title="Мэдэгдлийн тохиргоо" description="Ямар мэдэгдэл авахаа сонгоно уу">
      <ul className="divide-y divide-line/60">
        {NOTIF_LABELS.map((n) => (
          <li key={n.key}>
            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span><span className="block text-[14px] font-medium text-fg">{n.title}</span><span className="block text-[12.5px] text-sub">{n.desc}</span></span>
              <Switch checked={prefs[n.key]} onCheckedChange={(v) => update({ notifications: { ...prefs, [n.key]: v } })} aria-label={n.title} />
            </label>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function CategoriesSection() {
  const categories = useFinance((s) => s.categories);
  const deleteCategory = useFinance((s) => s.deleteCategory);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [dlg, setDlg] = useState<{ open: boolean; editing: Category | null }>({ open: false, editing: null });
  const list = categories.filter((c) => c.type === type);
  return (
    <Section id="categories" icon={Tags} title="Ангилал" description="Өөрийн ангилал үүсгэж, дүрс, өнгийг нь тохируулаарай">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={type} onChange={setType} options={[{ value: "expense", label: "Зарлага" }, { value: "income", label: "Орлого" }]} />
        <Button size="sm" onClick={() => setDlg({ open: true, editing: null })}><Plus className="h-4 w-4" />Ангилал нэмэх</Button>
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line/70 p-2.5">
            <CategoryIcon icon={c.icon} color={c.color} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold text-fg">{c.name}</p>
              <p className="text-[11.5px] text-sub">{c.isDefault ? "Үндсэн" : "Хувийн"}{c.type === "expense" ? ` · ${c.essential ? "Зайлшгүй" : "Зайлшгүй бус"}` : ""}</p>
            </div>
            <button onClick={() => setDlg({ open: true, editing: c })} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-fg" aria-label={`${c.name} засах`}><Pencil className="h-4 w-4" /></button>
            {!c.isDefault && (
              <button onClick={async () => {
                if (await confirmAction({ title: "Ангилал устгах уу?", description: `«${c.name}» ангиллын гүйлгээнүүд «Бусад» ангилалд шилжинэ.` })) { deleteCategory(c.id); toast.success("Ангилал устгагдлаа"); }
              }} className="rounded-lg p-2 text-sub hover:bg-muted hover:text-danger" aria-label={`${c.name} устгах`}><Trash2 className="h-4 w-4" /></button>
            )}
          </li>
        ))}
      </ul>
      <CategoryDialog open={dlg.open} onOpenChange={(o) => setDlg((d) => ({ ...d, open: o }))} type={type} editing={dlg.editing} />
    </Section>
  );
}

function MinimumsSection() {
  const categories = useFinance((s) => s.categories);
  const minimums = useFinance((s) => s.preferences.minimums);
  const update = useFinance((s) => s.updatePreferences);
  const [draft, setDraft] = useState<Record<string, number>>(minimums);
  useEffect(() => setDraft(minimums), [minimums]);
  const exp = categories.filter((c) => c.type === "expense");
  const dirty = JSON.stringify(draft) !== JSON.stringify(minimums);
  return (
    <Section id="minimums" icon={Gauge} title="Зардлын доод хэмжээ" description="Зөвлөмж болон тооцоолуур эдгээр дүнгээс доош бууруулахыг санал болгохгүй. Хоосон бол автоматаар тооцно.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {exp.map((c) => (
          <div key={c.id} className="flex items-center gap-3">
            <CategoryIcon icon={c.icon} color={c.color} size="sm" />
            <label htmlFor={`min-${c.id}`} className="min-w-0 flex-1 truncate text-[13.5px] text-fg">{c.name}</label>
            <Input id={`min-${c.id}`} inputMode="numeric" className="num h-10 w-[130px] text-right" placeholder="Авто"
              value={draft[c.id] !== undefined ? formatNumber(draft[c.id]) : ""}
              onChange={(e) => {
                const v = e.target.value.trim();
                setDraft((d) => { const n = { ...d }; if (!v) delete n[c.id]; else n[c.id] = parseAmount(v); return n; });
              }} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end"><Button disabled={!dirty} onClick={() => { update({ minimums: draft }); toast.success("Доод хэмжээ хадгалагдлаа"); }}>Хадгалах</Button></div>
    </Section>
  );
}

function SecuritySection() {
  const { updatePassword, user, mode } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  if (user?.isDemo) {
    return (
      <Section id="security" icon={ShieldCheck} title="Аюулгүй байдал">
        <p className="text-[13.5px] text-sub">Демо горимд нууц үг ашиглагддаггүй. Өөрийн бүртгэл үүсгэвэл өгөгдөл тань нууц үгээр хамгаалагдана.</p>
      </Section>
    );
  }
  return (
    <Section id="security" icon={ShieldCheck} title="Аюулгүй байдал" description={mode === "supabase" ? "Таны өгөгдөл зөвхөн танд харагдахаар хамгаалагдсан (Row Level Security)." : "Локал горим: өгөгдөл зөвхөн энэ төхөөрөмжид хадгалагдана."}>
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 8) return setErr("Нууц үг хамгийн багадаа 8 тэмдэгт байна.");
        if (pw !== pw2) return setErr("Нууц үг таарахгүй байна.");
        setBusy(true);
        try { await updatePassword(pw); toast.success("Нууц үг шинэчлэгдлээ"); setPw(""); setPw2(""); setErr(undefined); }
        catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
      }}>
        <div><Label htmlFor="s-pw">Шинэ нууц үг</Label><Input id="s-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div><Label htmlFor="s-pw2">Нууц үг давтах</Label><Input id="s-pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        <Button type="submit" disabled={busy || !pw}><KeyRound className="h-4 w-4" />Солих</Button>
        <div className="sm:col-span-3"><FieldError>{err}</FieldError></div>
      </form>
    </Section>
  );
}

function DataSection() {
  const isDemo = useFinance((s) => s.isDemo);
  const clearDemo = useFinance((s) => s.clearDemo);
  const loadDemo = useFinance((s) => s.loadDemo);
  const resetAll = useFinance((s) => s.resetAll);
  const count = useFinance((s) => s.transactions.length);
  const setMonth = useUI((s) => s.setMonth);
  const router = useRouter();
  return (
    <Section id="data" icon={Database} title="Өгөгдөл" description="Санхүүгийн өгөгдлөө татаж авах, удирдах">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button variant="outline" disabled={!count} onClick={() => { exportAllCSV(getData()); toast.success("CSV файл татагдлаа"); }}><Download className="h-4 w-4" />Бүх гүйлгээ (CSV)</Button>
        <Button variant="outline" onClick={() => { exportJSON(getData()); toast.success("Нөөц файл татагдлаа"); }}><FileJson className="h-4 w-4" />Бүрэн нөөц (JSON)</Button>
        {isDemo ? (
          <Button variant="outline" onClick={async () => {
            if (await confirmAction({ title: "Демо өгөгдлийг устгах уу?", description: "Бүх жишээ гүйлгээ, төсөв, зорилго устгагдаж, таны өөрийн нэмсэн гүйлгээ л үлдэнэ.", confirmLabel: "Устгах" })) {
              clearDemo(); toast.success("Демо өгөгдөл устгагдлаа");
            }
          }}><Sparkles className="h-4 w-4" />Демо өгөгдөл устгах</Button>
        ) : (
          <Button variant="outline" onClick={async () => {
            if (await confirmAction({ title: "Демо өгөгдөл ачаалах уу?", description: "Таны одоогийн өгөгдөл демо өгөгдлөөр солигдоно. Эхлээд нөөц файлаа татаж авахыг зөвлөж байна.", confirmLabel: "Ачаалах", tone: "primary" })) {
              loadDemo(); setMonth(shiftMonth(currentMonthUB(), -1)); toast.success("Демо өгөгдөл ачааллаа");
            }
          }}><Sparkles className="h-4 w-4" />Демо өгөгдөл ачаалах</Button>
        )}
        <Button variant="outline" className="text-danger" onClick={async () => {
          if (await confirmAction({ title: "Бүх өгөгдлийг устгах уу?", description: "Бүх гүйлгээ, төсөв, хуримтлалын зорилго бүрмөсөн устгагдана. Энэ үйлдлийг буцаах боломжгүй.", confirmLabel: "Бүгдийг устгах" })) {
            resetAll(); toast.success("Өгөгдөл устгагдлаа"); router.replace("/onboarding");
          }
        }}><Trash2 className="h-4 w-4" />Бүх өгөгдлийг устгах</Button>
      </div>
    </Section>
  );
}

function AccountSection() {
  const { signOut, deleteAccount, user, mode } = useAuth();
  const router = useRouter();
  return (
    <Section id="account" icon={LogOut} title="Бүртгэл" description={user?.isDemo ? "Демо бүртгэл" : user?.email}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="secondary" onClick={async () => {
          if (await confirmAction({ title: "Системээс гарах уу?", description: "Та дахин нэвтэрч өгөгдлөө үзэх боломжтой.", confirmLabel: "Гарах", tone: "primary" })) { await signOut(); router.replace("/login"); }
        }}><LogOut className="h-4 w-4" />Гарах</Button>
        <Button variant="danger" onClick={async () => {
          const ok = await confirmAction({
            title: "Бүртгэлээ бүрмөсөн устгах уу?",
            description: `Таны бүртгэл болон бүх санхүүгийн өгөгдөл ${mode === "supabase" && !user?.isDemo ? "серверээс " : ""}бүрмөсөн устгагдана. Энэ үйлдлийг буцаах боломжгүй.`,
            confirmLabel: "Бүрмөсөн устгах",
          });
          if (!ok) return;
          try { await deleteAccount(); toast.success("Бүртгэл устгагдлаа"); router.replace("/login"); }
          catch (e) { toast.error((e as Error).message); }
        }}><Trash2 className="h-4 w-4" />Бүртгэл устгах</Button>
      </div>
      {mode === "local" && <p className="mt-3 text-[12.5px] text-sub"><Badge>Локал горим</Badge> Supabase тохируулаагүй тул өгөгдөл зөвхөн энэ хөтөчид хадгалагдаж байна.</p>}
    </Section>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Тохиргоо" description="Профайл, харагдац, мэдэгдэл болон өгөгдлөө удирдаарай." />
      <div className="space-y-5">
        <ProfileSection />
        <AppearanceSection />
        <NotificationSection />
        <CategoriesSection />
        <MinimumsSection />
        <SecuritySection />
        <DataSection />
        <AccountSection />
      </div>
    </div>
  );
}
