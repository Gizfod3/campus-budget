import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-muted text-sub",
  primary: "bg-primary/10 text-primary dark:text-primary-400",
  success: "bg-emerald/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-warning/10 text-amber-600 dark:text-amber-400",
  danger: "bg-danger/10 text-danger dark:text-red-400",
};

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
