"use client";

import { useId } from "react";

/** A labelled number input used by the free tools. */
export function Field({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  suffix,
  prefix,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  prefix?: string;
}) {
  const id = useId();
  return (
    <div className="rounded-xl border border-rule bg-canvas p-3">
      <label htmlFor={id} className="block text-[0.875rem] font-[650]">
        {label}
      </label>
      {hint && <p className="text-[0.75rem] text-slate">{hint}</p>}
      <div className="mt-1.5 flex items-baseline gap-1.5">
        {prefix && <span className="text-[1.125rem] font-[700] text-slate">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            onChange(Number.isFinite(v) ? Math.max(min, max !== undefined ? Math.min(max, v) : v) : min);
          }}
          className="w-full min-w-0 bg-transparent text-[1.375rem] font-[800] tabular-nums tracking-[-0.02em] outline-none"
        />
        {suffix && <span className="shrink-0 text-[0.8125rem] text-slate">{suffix}</span>}
      </div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-rule bg-canvas p-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4 accent-blue" />
      <span>
        <span className="block text-[0.875rem] font-[650]">{label}</span>
        {hint && <span className="block text-[0.75rem] text-slate">{hint}</span>}
      </span>
    </label>
  );
}

export function money(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  if (n < 0.01) return `$${n.toFixed(4)}`;
  if (n < 1) return `$${n.toFixed(3)}`;
  if (n < 1000) return `$${n.toFixed(2)}`;
  return `$${Math.round(n).toLocaleString("en-US")}`;
}
