"use client";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { formatMNT } from "@/lib/utils";

/** Smoothly counts to the new value whenever it changes. */
export function AnimatedNumber({
  value, format = (v) => formatMNT(v), className, duration = 0.9,
}: { value: number; format?: (v: number) => string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const mv = useMotionValue(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      if (ref.current) ref.current.textContent = format(value);
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(Math.round(v)); },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{format(0)}</span>;
}
