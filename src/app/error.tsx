"use client";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-danger/10 text-danger"><AlertTriangle className="h-8 w-8" /></span>
      <h1 className="mt-6 text-[24px] font-bold tracking-tight text-fg">Алдаа гарлаа</h1>
      <p className="mt-2 max-w-sm text-[14.5px] text-sub">Уучлаарай, ямар нэгэн зүйл буруу боллоо. Таны өгөгдөл хадгалагдсан хэвээр байна.</p>
      <button onClick={reset} className="mt-6 inline-flex h-11 items-center gap-2 rounded-btn bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-600">
        <RotateCcw className="h-4 w-4" />Дахин оролдох
      </button>
    </div>
  );
}
