"use client";
import { formatMNT } from "@/lib/utils";

interface Item { name?: string | number; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }

export function ChartTooltip({
  active, payload, label, labelFormatter, names,
}: { active?: boolean; payload?: Item[]; label?: string | number; labelFormatter?: (l: string | number) => string; names?: Record<string, string> }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] rounded-2xl border border-line bg-card/95 px-3.5 py-2.5 shadow-lift backdrop-blur">
      {label !== undefined && <p className="mb-1.5 text-[12px] font-medium text-sub">{labelFormatter ? labelFormatter(label) : label}</p>}
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-[13px]">
            <span className="flex items-center gap-2 text-sub">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
              {names?.[String(p.dataKey)] ?? p.name}
            </span>
            <span className="num font-semibold text-fg">{formatMNT(Number(p.value))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const axisProps = {
  stroke: "rgb(var(--sub))",
  tick: { fill: "rgb(var(--sub))", fontSize: 11.5 },
  tickLine: false,
  axisLine: false,
} as const;

export function compactTick(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}сая`;
  if (v >= 1000) return `${Math.round(v / 1000)}мян`;
  return `${v}`;
}
