"use client";

import { useEffect, useState } from "react";

/** Live countdown to a date (midnight UTC). Renders the day count on the server, then ticks. */
export function Countdown({ date }: { date: string }) {
  const target = Date.parse(`${date}T00:00:00Z`);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <span className="tabular-nums">Coming up</span>;
  const ms = target - now;
  if (ms <= 0) return <span className="font-[700]">In effect now</span>;
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const unit = (n: number, label: string) => (
    <span className="inline-flex flex-col items-center rounded-lg bg-ink px-2.5 py-1 text-white">
      <span className="text-[1.375rem] font-[800] leading-none tabular-nums">{String(n).padStart(2, "0")}</span>
      <span className="text-[0.625rem] font-[600] uppercase tracking-[0.08em] text-white/70">{label}</span>
    </span>
  );
  return (
    <span className="inline-flex gap-1.5" role="timer" aria-label={`${d} days, ${h} hours and ${m} minutes to go`}>
      {unit(d, "days")}
      {unit(h, "hrs")}
      {unit(m, "min")}
      {unit(s, "sec")}
    </span>
  );
}
