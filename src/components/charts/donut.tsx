"use client";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector } from "recharts";
import { AnimatePresence, motion } from "framer-motion";
import { formatMNT, formatPct } from "@/lib/utils";

export interface DonutDatum { id: string; name: string; value: number; color: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ActiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return <Sector cx={cx} cy={cy} innerRadius={innerRadius - 2} outerRadius={outerRadius + 6} startAngle={startAngle} endAngle={endAngle} fill={fill} cornerRadius={6} />;
};

export function Donut({
  data, total, centerLabel, size = 220, active, onActive,
}: { data: DonutDatum[]; total: number; centerLabel: string; size?: number; active?: number | null; onActive?: (i: number | null) => void }) {
  const [inner, setInner] = useState<number | null>(null);
  const idx = active !== undefined ? active : inner;
  const set = onActive ?? setInner;
  const cur = idx !== null && idx !== undefined ? data[idx] : null;
  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={size * 0.34}
            outerRadius={size * 0.46}
            paddingAngle={data.length > 1 ? 2.5 : 0}
            cornerRadius={6}
            stroke="none"
            activeIndex={idx ?? undefined}
            activeShape={ActiveShape}
            onMouseEnter={(_, i) => set(i)}
            onMouseLeave={() => set(null)}
            onClick={(_, i) => set(idx === i ? null : i)}
            animationDuration={900}
            animationEasing="ease-out"
            isAnimationActive
          >
            {data.map((d) => <Cell key={d.id} fill={d.color} className="cursor-pointer outline-none" />)}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          <motion.div key={cur?.id ?? "total"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
            <p className="max-w-[120px] truncate text-[12px] font-medium text-sub">{cur ? cur.name : centerLabel}</p>
            <p className="num mt-0.5 text-[20px] font-bold tracking-tight text-fg">{formatMNT(cur ? cur.value : total)}</p>
            {cur && <p className="text-[12px] font-semibold" style={{ color: cur.color }}>{formatPct(total ? (cur.value / total) * 100 : 0, 1)}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
