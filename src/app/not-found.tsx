import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-primary/10 text-primary"><Compass className="h-8 w-8" /></span>
      <p className="num mt-6 text-[13px] font-semibold text-primary">404</p>
      <h1 className="mt-1 text-[26px] font-bold tracking-tight text-fg">Хуудас олдсонгүй</h1>
      <p className="mt-2 max-w-sm text-[14.5px] text-sub">Таны хайсан хуудас байхгүй эсвэл зөөгдсөн байна.</p>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-btn bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-600">Нүүр хуудас руу буцах</Link>
    </div>
  );
}
