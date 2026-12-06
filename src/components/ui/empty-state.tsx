import { cn } from "@/lib/utils";

export function EmptyState({
  icon, title, description, action, className,
}: { icon: React.ReactNode; title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-primary/5" />
        <div className="absolute inset-0 -m-1.5 rounded-full bg-primary/10" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-card text-primary shadow-lift ring-1 ring-line">
          {icon}
        </div>
      </div>
      <h4 className="text-[15px] font-semibold text-fg">{title}</h4>
      {description ? <p className="mt-1 max-w-xs text-[13.5px] leading-relaxed text-sub">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
