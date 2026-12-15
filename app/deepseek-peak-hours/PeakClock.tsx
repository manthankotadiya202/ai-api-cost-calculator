"use client";

import { useEffect, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { isPeak, nextSwitch, type TimeModel } from "@/lib/price-watch";

type Peak = { days: number[]; windowsUtc: number[][]; note: string };

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const timeFmt = (d: Date, tz?: string) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: tz });

function until(ms: number) {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function PeakClock({ peak, models }: { peak: Peak; models: TimeModel[] }) {
  const now = useNow();
  const [modelId, setModelId] = useState(models[0].id);
  const [inM, setInM] = useState(100);
  const [outM, setOutM] = useState(20);
  const [hit, setHit] = useState(50);

  const tz = useMemo(() => (now ? Intl.DateTimeFormat().resolvedOptions().timeZone : ""), [now]);

  // Week grid in local time: Monday..Sunday of the current local week, 24 local hours each.
  const grid = useMemo(() => {
    if (!now) return null;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return DAYS.map((label, di) => ({
      label,
      hours: Array.from({ length: 24 }, (_, h) => {
        const t = new Date(monday);
        t.setDate(monday.getDate() + di);
        t.setHours(h, 30, 0, 0); // middle of the hour; windows start on the hour in UTC
        return { peak: isPeak(t, peak), current: t.getDate() === now.getDate() && t.getHours() === now.getHours() };
      }),
    }));
  }, [now, peak]);

  // The two UTC windows as local clock times (using a weekday so they apply).
  const windows = useMemo(() => {
    if (!now) return [];
    return peak.windowsUtc.map(([a, b]) => {
      const s = new Date(Date.UTC(2026, 11, 16, a)); // a Wednesday
      const e = new Date(Date.UTC(2026, 11, 16, b));
      return `${timeFmt(s)} – ${timeFmt(e)}`;
    });
  }, [now, peak]);

  const m = models.find((x) => x.id === modelId)!;
  const cost = (r: TimeModel["peak"]) => (inM * (hit / 100) * (r.cacheRead ?? r.input) + inM * (1 - hit / 100) * r.input + outM * r.output);
  const peakShare = (peak.days.length * peak.windowsUtc.reduce((s, [a, b]) => s + (b - a), 0)) / (7 * 24);
  const allPeak = cost(m.peak);
  const allOff = cost(m.offPeak);
  const even = allPeak * peakShare + allOff * (1 - peakShare);
  const officeHours = allPeak; // worst case: everything runs inside peak windows

  const peakNow = now ? isPeak(now, peak) : null;
  const flip = now ? nextSwitch(now, peak) : null;

  return (
    <div className="space-y-6">
      <section aria-labelledby="now-title" className={`rounded-2xl border p-6 sm:p-8 ${peakNow === null ? "border-rule bg-paper" : peakNow ? "border-amber/60 bg-paper" : "border-mint/50 bg-mint-soft"}`}>
        <h2 id="now-title" className="text-[0.8125rem] font-[700] uppercase tracking-[0.06em] text-slate">
          DeepSeek pricing right now
        </h2>
        {now === null ? (
          <p className="mt-2 text-[2rem] font-[800]">Checking the time…</p>
        ) : (
          <div aria-live="polite">
            <p className="mt-1 text-[2.5rem] font-[850] leading-tight tracking-[-0.02em]">{peakNow ? "🔥 Peak: full price" : "🌙 Off-peak: half price"}</p>
            <p className="mt-2 text-[1.0625rem] text-slate">
              It&rsquo;s {timeFmt(now)} in {tz.replace(/_/g, " ")} ({timeFmt(now, "UTC")} UTC).{" "}
              {flip && (
                <>
                  {peakNow ? "Off-peak starts" : "Peak starts"} at <strong className="text-ink">{flip.toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" })}</strong>, in{" "}
                  {until(flip.getTime() - now.getTime())}.
                </>
              )}
            </p>
            {windows.length > 0 && (
              <p className="mt-1 text-slate">
                Peak in your time zone: <strong className="text-ink">{windows.join(" and ")}</strong>, Monday to Friday in UTC. The grid below shows exactly which of your days that falls on.
              </p>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="week-title" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="week-title" className="text-[1.125rem] font-[700]">
          This week in your time zone
        </h2>
        <p className="text-[0.875rem] text-slate">Each square is one of your local hours. Saturday and Sunday in UTC are off-peak all day, so depending on your time zone a weekend evening can still be peak.</p>
        {grid && (
          <div className="mt-3 overflow-x-auto">
            <table className="border-separate border-spacing-[3px] text-[0.75rem]">
              <thead>
                <tr>
                  <th />
                  {Array.from({ length: 24 }, (_, h) => (
                    <th key={h} className="w-5 font-[500] text-slate">
                      {h % 3 === 0 ? new Date(2026, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric" }).replace(/\s/g, "") : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.map((d) => (
                  <tr key={d.label}>
                    <th scope="row" className="pr-2 text-left font-[650]">
                      {d.label}
                    </th>
                    {d.hours.map((h, i) => (
                      <td
                        key={i}
                        title={h.peak ? "Peak" : "Off-peak"}
                        className={`h-5 w-5 rounded-[4px] ${h.peak ? "bg-amber" : "bg-mint/40"} ${h.current ? "outline outline-2 outline-ink" : ""}`}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 flex flex-wrap gap-4 text-[0.8125rem] text-slate">
              <span>
                <span className="mr-1 inline-block size-3 rounded-[3px] bg-amber align-middle" /> Peak (full price)
              </span>
              <span>
                <span className="mr-1 inline-block size-3 rounded-[3px] bg-mint/40 align-middle" /> Off-peak (half price)
              </span>
              <span>
                <span className="mr-1 inline-block size-3 rounded-[3px] outline outline-2 outline-ink align-middle" /> Now
              </span>
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="rates-title" className="rounded-2xl border border-rule bg-paper p-5">
          <h2 id="rates-title" className="text-[1.125rem] font-[700]">
            Peak vs off-peak prices
          </h2>
          <p className="text-[0.875rem] text-slate">US dollars per 1 million tokens.</p>
          <table className="mt-3 w-full text-[0.9375rem]">
            <thead className="text-left text-[0.8125rem] text-slate">
              <tr>
                <th className="py-1 font-[600]">Model</th>
                <th className="py-1 font-[600]" />
                <th className="py-1 text-right font-[600]">Peak</th>
                <th className="py-1 text-right font-[600]">Off-peak</th>
              </tr>
            </thead>
            <tbody>
              {models.map((x) =>
                (
                  [
                    ["Input", "input"],
                    ["Cached input", "cacheRead"],
                    ["Output", "output"],
                  ] as const
                ).map(([label, k], i) => (
                  <tr key={x.id + k} className={i === 0 ? "border-t border-rule" : ""}>
                    <td className="py-1.5 pr-2 font-[650]">{i === 0 ? x.label : ""}</td>
                    <td className="py-1.5 pr-2 text-slate">{label}</td>
                    <td className={`py-1.5 text-right tabular-nums ${peakNow ? "font-[750]" : "text-slate"}`}>${x.peak[k]}</td>
                    <td className={`py-1.5 text-right tabular-nums ${peakNow === false ? "font-[750]" : "text-slate"}`}>${x.offPeak[k]}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="save-title" className="rounded-2xl border border-rule bg-paper p-5">
          <h2 id="save-title" className="text-[1.125rem] font-[700]">
            How much would off-peak save you?
          </h2>
          <label className="mt-3 block text-[0.875rem] font-[600]">
            Model
            <select value={modelId} onChange={(e) => setModelId(e.target.value)} className="mt-1 block w-full rounded-lg border border-rule bg-canvas px-3 py-2">
              {models.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Input (M tokens/mo)" value={inM} onChange={setInM} step={10} />
            <Field label="Output (M tokens/mo)" value={outM} onChange={setOutM} step={5} />
            <Field label="Cache hits (%)" value={hit} onChange={(v) => setHit(Math.min(100, Math.max(0, v)))} step={10} />
          </div>
          <dl className="mt-4 space-y-2 text-[0.9375rem]">
            <div className="flex justify-between gap-3">
              <dt>All during peak hours</dt>
              <dd className="font-[650] tabular-nums">{money(officeHours)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Spread evenly round the clock</dt>
              <dd className="font-[650] tabular-nums">{money(even)}</dd>
            </div>
            <div className="flex justify-between gap-3 rounded-lg bg-mint-soft px-2 py-1">
              <dt className="font-[650]">All off-peak</dt>
              <dd className="font-[800] tabular-nums">{money(allOff)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[0.875rem] text-slate">
            Moving peak-hour work to off-peak saves {money(allPeak - allOff)} a month on this usage. Jobs that can wait, like batch processing, evaluations and backfills,
            are the easiest to move.
          </p>
        </section>
      </div>
      <p className="text-[0.8125rem] text-slate">{peak.note} This clock doesn&rsquo;t know China&rsquo;s holiday calendar, so on those days it may show peak when DeepSeek bills off-peak.</p>
    </div>
  );
}
