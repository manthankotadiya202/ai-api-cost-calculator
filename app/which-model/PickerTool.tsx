"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { money } from "@/components/tools/Field";
import { NEEDS, VOLUMES, answersToQuery, pickModels, queryToAnswers, type Answers, type Need, type PickerTask } from "@/lib/picker";
import type { ToolModel } from "@/lib/tool-models";

const ctxLabel = (n?: number) => (!n ? "" : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M context` : `${Math.round(n / 1e3)}K context`);

function Choice({ selected, onClick, title, hint, emoji }: { selected: boolean; onClick: () => void; title: string; hint?: string; emoji?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${selected ? "border-blue bg-blue-soft" : "border-rule bg-paper hover:border-slate"}`}
    >
      {emoji && (
        <span aria-hidden="true" className="text-[1.5rem] leading-none">
          {emoji}
        </span>
      )}
      <span>
        <span className="block font-[650]">{title}</span>
        {hint && <span className="mt-0.5 block text-[0.875rem] text-slate">{hint}</span>}
      </span>
    </button>
  );
}

export function PickerTool({ models, tasks, providers }: { models: ToolModel[]; tasks: PickerTask[]; providers: { slug: string; name: string }[] }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({ task: "", volume: 0, needs: [], who: "any" });
  const [copied, setCopied] = useState(false);

  // A shared link opens straight on the results.
  useEffect(() => {
    const shared = queryToAnswers(window.location.search, tasks);
    if (shared) {
      setA(shared);
      setStep(4);
    }
  }, [tasks]);

  const result = useMemo(() => (step === 4 ? pickModels(models, tasks, a) : null), [step, models, tasks, a]);

  useEffect(() => {
    if (step === 4) window.history.replaceState(null, "", `?${answersToQuery(a)}`);
  }, [step, a]);

  const restart = () => {
    setA({ task: "", volume: 0, needs: [], who: "any" });
    setStep(0);
    setCopied(false);
    window.history.replaceState(null, "", window.location.pathname);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const toggleNeed = (n: Need) => setA((x) => ({ ...x, needs: x.needs.includes(n) ? x.needs.filter((y) => y !== n) : [...x.needs, n] }));

  const STEPS = ["What's it for?", "How much will you use it?", "Anything it must do?", "Any provider preference?"];

  return (
    <div className="rounded-2xl border border-rule bg-paper p-5 sm:p-7">
      {step < 4 && (
        <>
          <div className="flex items-center justify-between gap-3 text-[0.875rem] text-slate">
            <span>
              Question {step + 1} of 4
            </span>
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="font-[600] text-blue hover:underline">
                ← Back
              </button>
            )}
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-canvas" aria-hidden="true">
            <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${(step / 4) * 100}%` }} />
          </div>
          <h2 className="mt-5 text-[1.375rem] font-[750]">{STEPS[step]}</h2>
        </>
      )}

      {step === 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {tasks.map((t) => (
            <Choice
              key={t.slug}
              emoji={t.emoji}
              title={t.label}
              hint={t.size}
              selected={a.task === t.slug}
              onClick={() => {
                setA({ ...a, task: t.slug });
                setStep(1);
              }}
            />
          ))}
        </div>
      )}

      {step === 1 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {VOLUMES.map((v) => (
            <Choice
              key={v.value}
              title={v.label}
              hint={v.hint}
              selected={a.volume === v.value}
              onClick={() => {
                setA({ ...a, volume: v.value });
                setStep(2);
              }}
            />
          ))}
        </div>
      )}

      {step === 2 && (
        <>
          <p className="mt-1 text-slate">Pick any that apply, or none.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {NEEDS.map((n) => (
              <Choice key={n.id} title={`${a.needs.includes(n.id) ? "✓ " : ""}${n.label}`} hint={n.hint} selected={a.needs.includes(n.id)} onClick={() => toggleNeed(n.id)} />
            ))}
          </div>
          <button type="button" onClick={() => setStep(3)} className="mt-5 rounded-full bg-ink px-6 py-2.5 font-[650] text-white hover:bg-navy">
            {a.needs.length ? "Next" : "None of these, next"} →
          </button>
        </>
      )}

      {step === 3 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Choice title="Cheapest from anyone" hint="Every provider we track" selected={a.who === "any"} onClick={() => (setA({ ...a, who: "any" }), setStep(4))} />
          <Choice title="Only well-known models" hint="GPT, Claude, Gemini, DeepSeek and other popular picks" selected={a.who === "popular"} onClick={() => (setA({ ...a, who: "popular" }), setStep(4))} />
          {providers.map((p) => (
            <Choice key={p.slug} title={`I use ${p.name}`} hint={`Only ${p.name} models`} selected={a.who === p.slug} onClick={() => (setA({ ...a, who: p.slug }), setStep(4))} />
          ))}
        </div>
      )}

      {step === 4 && result && (
        <div aria-live="polite">
          <p className="text-[0.875rem] font-[650] uppercase tracking-[0.06em] text-slate">Your best matches</p>
          <h2 className="mt-1 text-[1.5rem] font-[750]">
            {result.task.emoji} {result.task.label}
          </h2>
          <p className="mt-1 text-slate">
            {VOLUMES.find((v) => v.value === a.volume)?.hint ?? `${a.volume} requests a day`}
            {a.needs.length ? ` · must ${a.needs.map((n) => NEEDS.find((x) => x.id === n)!.label.toLowerCase()).join(", ")}` : ""}
            {a.who !== "any" ? ` · ${a.who === "popular" ? "well-known models only" : `${providers.find((p) => p.slug === a.who)?.name ?? a.who} only`}` : ""}
          </p>

          {result.top.length === 0 ? (
            <p className="mt-6 rounded-xl border border-amber/40 bg-canvas p-4">
              No model meets all of those needs. Try removing one of the must-haves or choosing &ldquo;Cheapest from anyone&rdquo;.
            </p>
          ) : (
            <ol className="mt-5 grid gap-4 lg:grid-cols-3">
              {result.top.map((p, i) => (
                <li key={p.m.id} className={`rounded-2xl border p-5 ${i === 0 ? "border-blue bg-blue-soft" : "border-rule bg-canvas"}`}>
                  <p className="text-[0.8125rem] font-[700] uppercase tracking-[0.06em] text-slate">{i === 0 ? "🥇 Best value" : i === 1 ? "🥈 Runner-up" : "🥉 Also good"}</p>
                  <h3 className="mt-1 text-[1.25rem] font-[750]">
                    <Link href={p.m.href} className="hover:underline">
                      {p.m.name}
                    </Link>
                  </h3>
                  <p className="text-[0.875rem] text-slate">
                    <span className="mr-1 inline-block size-2 rounded-full" style={{ background: p.m.color }} aria-hidden="true" />
                    {p.m.providerName}
                  </p>
                  <p className="mt-3 text-[1.75rem] font-[800] tabular-nums tracking-[-0.02em]">
                    {money(p.perMonth)}
                    <span className="text-[0.9375rem] font-[600] text-slate"> /month</span>
                  </p>
                  <p className="text-[0.875rem] text-slate">{money(p.perRequest)} per request</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5 text-[0.75rem] font-[600]">
                    {[ctxLabel(p.m.contextWindow), p.m.features.vision && "Images", p.m.features.functionCalling && "Tools", p.m.features.reasoning && "Reasoning", p.m.price.cacheRead !== undefined && "Caching", p.m.price.batchInput !== undefined && "Batch"]
                      .filter(Boolean)
                      .map((f) => (
                        <li key={String(f)} className="rounded-full border border-rule bg-paper px-2 py-0.5">
                          {f}
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}

          {result.popular && result.top[0] && (
            <p className="mt-4 rounded-xl border border-rule bg-canvas p-4 text-[0.9375rem]">
              <strong>For comparison:</strong> the cheapest big-name option is{" "}
              <Link href={result.popular.m.href} className="font-[650] text-blue hover:underline">
                {result.popular.m.name}
              </Link>{" "}
              at {money(result.popular.perMonth)} a month
              {result.popular.perMonth > result.top[0].perMonth * 1.5
                ? `, about ${Math.round(result.popular.perMonth / result.top[0].perMonth)}× the best value pick. Try the cheaper one on a few real examples first.`
                : "."}
            </p>
          )}

          <p className="mt-4 text-[0.875rem] text-slate">
            Ranked on price for {result.task.size.replace(/, \d[\d,]* requests a day$/, "")}, among {result.considered} models that can do the job. We rank on cost and
            features, not output quality, so test the top picks on your own examples.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={share} className="rounded-full bg-ink px-5 py-2.5 font-[650] text-white hover:bg-navy">
              {copied ? "✓ Link copied" : "🔗 Copy link to these results"}
            </button>
            <Link
              href={`/?in=${result.task.inputTokens}&out=${result.task.outputTokens}&rpd=${a.volume}`}
              className="rounded-full border border-rule bg-paper px-5 py-2.5 font-[650] hover:border-slate"
            >
              Fine-tune in the calculator
            </Link>
            <Link href={`/cheapest/${result.task.slug}/`} className="rounded-full border border-rule bg-paper px-5 py-2.5 font-[650] hover:border-slate">
              Full ranking
            </Link>
            <button type="button" onClick={restart} className="rounded-full px-5 py-2.5 font-[650] text-blue hover:underline">
              ↺ Start over
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
