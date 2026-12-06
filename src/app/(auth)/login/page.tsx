"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout, GoogleIcon } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { useUI } from "@/lib/store";
import { isGoogleEnabled } from "@/lib/supabase/client";
import { currentMonthUB, shiftMonth } from "@/lib/utils";

const schema = z.object({
  email: z.string().trim().email("Имэйл хаяг буруу байна."),
  password: z.string().min(1, "Нууц үгээ оруулна уу."),
});
type V = z.infer<typeof schema>;

export default function LoginPage() {
  const { signIn, enterDemo, signInWithGoogle, mode } = useAuth();
  const setMonth = useUI((s) => s.setMonth);
  const [show, setShow] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string>();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<V>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: V) => {
    setError(undefined);
    try { await signIn(v.email, v.password); toast.success("Тавтай морил!"); }
    catch (e) { setError((e as Error).message); }
  };

  return (
    <AuthLayout>
      <h1 className="text-[28px] font-bold tracking-tight text-fg">Нэвтрэх</h1>
      <p className="mt-1.5 text-[14.5px] text-sub">Санхүүгээ ухаалгаар удирдах аялалаа үргэлжлүүлээрэй.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Имэйл хаяг</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="ner@example.com" {...register("email")} aria-invalid={!!errors.email} />
          <FieldError>{errors.email?.message}</FieldError>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Нууц үг</Label>
            <Link href="/reset-password" className="mb-1.5 text-[12.5px] font-semibold text-primary hover:underline">Нууц үгээ мартсан уу?</Link>
          </div>
          <div className="relative">
            <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" className="pr-11" {...register("password")} aria-invalid={!!errors.password} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-sub hover:text-fg" aria-label={show ? "Нууц үг нуух" : "Нууц үг харах"}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FieldError>{errors.password?.message}</FieldError>
        </div>
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-[13px] font-medium text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}Нэвтрэх
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-[12px] text-sub"><span className="h-px flex-1 bg-line" />эсвэл<span className="h-px flex-1 bg-line" /></div>

      <div className="space-y-3">
        {isGoogleEnabled && (
          <Button variant="outline" size="lg" className="w-full" onClick={() => signInWithGoogle().catch((e) => toast.error((e as Error).message))}>
            <GoogleIcon />Google-ээр нэвтрэх
          </Button>
        )}
        <Button variant="secondary" size="lg" className="w-full" disabled={demoBusy} onClick={async () => {
          setDemoBusy(true);
          await enterDemo();
          setMonth(shiftMonth(currentMonthUB(), -1));
        }}>
          {demoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary" />}Демо хувилбарыг үзэх
        </Button>
      </div>

      <p className="mt-8 text-center text-[14px] text-sub">
        Бүртгэлгүй юу? <Link href="/register" className="font-semibold text-primary hover:underline">Бүртгүүлэх</Link>
      </p>
      {mode === "local" && <p className="mt-4 text-center text-[12px] text-sub/80">Локал горим: бүртгэл, өгөгдөл энэ төхөөрөмжид хадгалагдана.</p>}
    </AuthLayout>
  );
}
