"use client";

import Link from "next/link";
import { useState } from "react";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";


export function AlertSignup({ providers, compact = false }: { providers: { slug: string; name: string }[]; compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<{ status: "idle" | "sending" | "done" | "error"; message?: string }>({ status: "idle" });

  // Shown only when NEXT_PUBLIC_ALERTS=1 is set at build time.
  if (!site.alertsEnabled) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/alerts/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, providers: picked, website }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      setState(j.ok ? { status: "done", message: j.message } : { status: "error", message: j.message ?? "Something went wrong. Please try again." });
    } catch {
      setState({ status: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  const toggle = (slug: string) => setPicked((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : [...p, slug]));

  return (
    <section aria-labelledby="alerts-title" className={`rounded-2xl border border-rule bg-paper p-5 sm:p-6 ${compact ? "" : "mt-16"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="alerts-title" className="text-[1.25rem] font-[700]">
            <span aria-hidden="true">🔔 </span>Get an email when AI API prices change
          </h2>
          <p className="mt-1 max-w-[60ch] text-[0.9375rem] text-slate">Price cuts, increases and new models, at most once a day. Free, and you can unsubscribe in one click.</p>
        </div>
      </div>

      {state.status === "done" ? (
        <p role="status" className="mt-4 rounded-xl bg-mint-soft px-4 py-3 font-[600] text-mint">
          {state.message ?? "Check your inbox and click the link to confirm."}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <fieldset className="min-w-0">
            <legend className="text-[0.875rem] font-[650]">Which providers? <span className="font-[450] text-slate">Leave all off for every provider.</span></legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {providers.map((p) => {
                const on = picked.includes(p.slug);
                return (
                  <button
                    key={p.slug}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(p.slug)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.875rem] font-[550] transition-colors ${
                      on ? "border-ink bg-ink text-white" : "border-rule bg-paper text-ink hover:border-slate"
                    }`}
                  >
                    <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: providerColor(p.slug) }} />
                    {p.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Email address</span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-rule bg-canvas px-3.5 py-2.5 text-[1rem]"
              />
            </label>
            {/* Honeypot: hidden from people, filled in by bots. */}
            <label aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              Website
              <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
            <button
              type="submit"
              disabled={state.status === "sending"}
              className="rounded-xl bg-blue px-5 py-2.5 font-[650] text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {state.status === "sending" ? "Sending…" : "Email me price changes"}
            </button>
          </div>
          {state.status === "error" && (
            <p role="alert" className="mt-2 text-[0.875rem] text-amber">
              {state.message}
            </p>
          )}
          <p className="mt-2 text-[0.8125rem] text-slate">
            We&apos;ll send one email to confirm. We only use your address for these alerts. See our{" "}
            <Link href="/privacy/" className="underline underline-offset-2">
              privacy policy
            </Link>
            .
          </p>
        </form>
      )}
    </section>
  );
}
