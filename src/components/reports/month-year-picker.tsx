"use client";
import { Select } from "@/components/ui/input";
import { useUI } from "@/lib/store";
import { currentMonthUB, shiftMonth } from "@/lib/utils";

export function MonthYearPicker() {
  const month = useUI((s) => s.month);
  const setMonth = useUI((s) => s.setMonth);
  const [y, m] = month.split("-");
  const curYear = Number(currentMonthUB().slice(0, 4));
  const years = Array.from({ length: 5 }, (_, i) => curYear - 3 + i + 0).filter((yr) => yr <= curYear + 1);
  const max = shiftMonth(currentMonthUB(), 1);
  return (
    <div className="flex gap-2">
      <Select aria-label="Он сонгох" value={y} onChange={(e) => { const next = `${e.target.value}-${m}`; setMonth(next > max ? max : next); }} className="w-[116px]">
        {years.map((yr) => <option key={yr} value={yr}>{yr} он</option>)}
      </Select>
      <Select aria-label="Сар сонгох" value={m} onChange={(e) => setMonth(`${y}-${e.target.value}`)} className="w-[128px]">
        {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((mm) => (
          <option key={mm} value={mm} disabled={`${y}-${mm}` > max}>{Number(mm)}-р сар</option>
        ))}
      </Select>
    </div>
  );
}
