"use client";
import { useEffect, useState } from "react";

interface CounterProps {
  to: number;
  durationMs?: number;
  suffix?: string;
  label?: string;
}

export default function AnimatedCounter({ to, durationMs = 1200, suffix = "", label }: CounterProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (to <= 0) {
      setValue(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * to));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, durationMs]);

  return (
    <div className="text-center">
      <div className="font-display text-3xl font-bold text-brand-navy sm:text-4xl">
        {value.toLocaleString()}{suffix}
      </div>
      {label && <div className="mt-1 text-xs uppercase tracking-wider text-slate-500">{label}</div>}
    </div>
  );
}
