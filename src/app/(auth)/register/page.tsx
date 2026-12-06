"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout, GoogleIcon } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { isGoogleEnabled } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const schema = z.object({
  email: z.string().trim().email("Имэйл хаяг буруу байна."),
  password: z.string().min(8, "Нууц үг хамгийн багадаа 8 тэмдэгт байна.").max(72, "Нууц үг хэт урт байна.")
    .regex(/[A-Za-zА-Яа-яӨөҮүЁё]/, "Нууц үгэнд үсэг орсон байх ёстой.").regex(/\d/, "Нууц үгэнд тоо орсон байх ёстой."),
  confirm: z.string(),
  agree: z.literal(true, { errorMap: () => ({ message: "Үйлчилгээний нөхцөлийг зөвшөөрнө үү." }) }),
}).refine((v) => v.password === v.confirm, { message: "Нууц үг таарахгүй байна.", path: ["confirm"] });
type V = z.infer<typeof schema>;

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<string | null>(null);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<V>({ resolver: zodResolver(schema) });
  const pw = watch("password") ?? "";
  const checks = [
    { ok: pw.length >= 8, label: "8+ тэмдэгт" },
    { ok: /[A-Za-zА-Яа-яӨөҮүЁё]/.test(pw), label: "Үсэг" },
    { ok: /\d/.test(pw), label: "Тоо" },
  ];

  const onSubmit = async (v: V) => {
    setError(undefined);
    try {
      const r = await signUp(v.email, v.password);
      if (r.needsConfirm) setSent(v.email);
      else toast.success("Бүртгэл амжилттай үүслээ");
    } catch (e) { setError((e as Error).message); }
  };

  if (sent) {
    return (
      <AuthLayout>
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald/10 text-emerald-600"><MailCheck className="h-7 w-7" /></span>
          <h1 className="mt-5 text-[24px] font-bold tracking-tight text-fg">Имэйлээ шалгана уу</h1>
          <p className="mt-2 text-[14.5px] text-sub"><b className="text-fg">{sent}</b> хаяг руу баталгаажуулах холбоос илгээлээ. Холбоос дээр дарж бүртгэлээ идэвхжүүлнэ үү.</p>
          <Link href="/login"><Button variant="secondary" className="mt-6">Нэвтрэх хуудас руу буцах</Button></Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1 className="text-[28px] font-bold tracking-tight text-fg">Бүртгүүлэх</h1>
      <p className="mt-1.5 text-[14.5px] text-sub">Хэдхэн минутад санхүүгийн хяналтын самбараа үүсгээрэй.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Имэйл хаяг</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="ner@example.com" {...register("email")} aria-invalid={!!errors.email} />
          <FieldError>{errors.email?.message}</FieldError>
        </div>
        <div>
          <Label htmlFor="password">Нууц үг</Label>
          <Input id="password" type="password" autoComplete="new-password" {...register("password")} aria-invalid={!!errors.password} />
          <div className="mt-2 flex gap-2">
            {checks.map((c) => (
              <span key={c.label} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium transition-colors", c.ok ? "bg-emerald/10 text-emerald-600 dark:text-emerald-400" : "bg-muted text-sub")}>
                <Check className="h-3 w-3" />{c.label}
              </span>
            ))}
          </div>
          <FieldError>{errors.password?.message}</FieldError>
        </div>
        <div>
          <Label htmlFor="confirm">Нууц үг давтах</Label>
          <Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} aria-invalid={!!errors.confirm} />
          <FieldError>{errors.confirm?.message}</FieldError>
        </div>
        <label className="flex items-start gap-2.5 text-[13px] text-sub">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-line accent-primary" {...register("agree")} />
          <span>Би үйлчилгээний нөхцөл болон нууцлалын бодлогыг зөвшөөрч байна.</span>
        </label>
        <FieldError>{errors.agree?.message}</FieldError>
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-[13px] font-medium text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}Бүртгүүлэх</Button>
        {isGoogleEnabled && (
          <Button variant="outline" size="lg" className="w-full" onClick={() => signInWithGoogle().catch((e) => toast.error((e as Error).message))}><GoogleIcon />Google-ээр үргэлжлүүлэх</Button>
        )}
      </form>
      <p className="mt-8 text-center text-[14px] text-sub">Бүртгэлтэй юу? <Link href="/login" className="font-semibold text-primary hover:underline">Нэвтрэх</Link></p>
    </AuthLayout>
  );
}
