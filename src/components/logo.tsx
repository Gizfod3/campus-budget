import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9", className)} aria-hidden>
      <defs>
        <linearGradient id="cb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#cb-g)" />
      <path d="M11 17.5 20 12l9 5.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="11" y="20" width="18" height="9" rx="3" fill="none" stroke="#fff" strokeWidth="2.4" />
      <circle cx="24.5" cy="24.5" r="1.8" fill="#34D399" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-none">
        <div className="text-[15px] font-bold tracking-tight text-fg">Campus Budget</div>
        <div className="mt-1 text-[11px] font-medium text-sub">Оюутны төсөв</div>
      </div>
    </div>
  );
}
