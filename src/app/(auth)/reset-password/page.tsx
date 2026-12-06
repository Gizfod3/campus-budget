"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MailCheck, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";

export default function ResetPasswordPage() {
  const { requestReset, updatePassword, mode, status } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<"request" | "update">("request");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("step") === "update") setStep("update");
  }, []);

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Имэйл хаяг буруу байна.");
    setBusy(true); setErr(undefined);
    try { await requestReset(email); setSent(true); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const update = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return setErr("Нууц үг хамгийн багадаа 8 тэмдэгт байна.");
    if (pw !== pw2) return setErr("Нууц үг таарахгүй байна.");
    setBusy(true); setErr(undefined);
    try { await updatePassword(pw); toast.success("Нууц үг шинэчлэгдлээ"); router.replace("/"); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <Logo className="mb-8" />
      <Card className="w-full max-w-[420px] p-7">
        {step === "update" ? (
          <form onSubmit={update} className="space-y-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><KeyRound className="h-6 w-6" /></span>
            <h1 className="text-[22px] font-bold tracking-tight text-fg">Шинэ нууц үг</h1>
            {status !== "authed" && <p className="text-[13px] text-sub">Холбоосыг шалгаж байна…</p>}
            <div><Label htmlFor="np">Шинэ нууц үг</Label><Input id="np" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
            <div><Label htmlFor="np2">Нууц үг давтах</Label><Input id="np2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
            <FieldError>{err}</FieldError>
            <Button type="submit" size="lg" className="w-full" disabled={busy || status !== "authed"}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Хадгалах</Button>
          </form>
        ) : sent ? (
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald/10 text-emerald-600"><MailCheck className="h-7 w-7" /></span>
            <h1 className="mt-4 text-[22px] font-bold tracking-tight text-fg">Имэйлээ шалгана уу</h1>
            <p className="mt-2 text-[14px] text-sub">Хэрэв <b className="text-fg">{email}</b> хаягаар бүртгэл байгаа бол нууц үг сэргээх холбоос илгээгдлээ.</p>
          </div>
        ) : (
          <form onSubmit={request} className="space-y-4" noValidate>
            <h1 className="text-[22px] font-bold tracking-tight text-fg">Нууц үг сэргээх</h1>
            <p className="text-[14px] text-sub">Бүртгэлтэй имэйл хаягаа оруулбал нууц үг сэргээх холбоос илгээнэ.</p>
            {mode === "local" && (
              <p className="rounded-xl bg-warning/10 px-3.5 py-2.5 text-[13px] text-amber-700 dark:text-amber-300">
                Локал горимд имэйл илгээх боломжгүй. Supabase тохируулсны дараа энэ боломж идэвхжинэ.
              </p>
            )}
            <div><Label htmlFor="re">Имэйл хаяг</Label><Input id="re" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} /></div>
            <FieldError>{err}</FieldError>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Холбоос илгээх</Button>
          </form>
        )}
        <Link href="/login" className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-primary hover:underline"><ArrowLeft className="h-4 w-4" />Нэвтрэх хуудас руу буцах</Link>
      </Card>
    </div>
  );
}
