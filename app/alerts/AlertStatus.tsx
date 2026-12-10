"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type S = "confirmed" | "unsubscribe" | "invalid" | null;

/** Reads ?s=… after a confirm or unsubscribe link, since this page is a static file. */
export function AlertStatus() {
  const [s, setS] = useState<S>(null);
  const [t, setT] = useState("");
  const [unsub, setUnsub] = useState<"idle" | "sending" | "done" | "error">("idle");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const v = p.get("s");
    setS(v === "confirmed" || v === "unsubscribe" || v === "invalid" ? v : null);
    setT(p.get("t") ?? "");
  }, []);

  async function unsubscribe() {
    setUnsub("sending");
    try {
      const res = await fetch(`/api/alerts/unsubscribe?t=${encodeURIComponent(t)}`, { method: "POST" });
      setUnsub(res.ok ? "done" : "error");
    } catch {
      setUnsub("error");
    }
  }

  if (!s) return null;
  const box = "mb-6 rounded-2xl border p-5";
  if (s === "confirmed")
    return (
      <div role="status" className={`${box} border-mint bg-mint-soft`}>
        <p className="font-[700] text-mint">You&apos;re subscribed.</p>
        <p className="mt-1 text-ink">We&apos;ll email you when AI API prices change. Every email has a one-click unsubscribe link.</p>
        <Link href="/" className="mt-3 inline-block font-[600] text-blue underline underline-offset-2">
          Back to the calculator
        </Link>
      </div>
    );
  if (s === "invalid")
    return (
      <div role="status" className={`${box} border-rule bg-paper`}>
        <p className="font-[700]">That link has expired or was already used.</p>
        <p className="mt-1 text-slate">If you meant to subscribe, sign up again below.</p>
      </div>
    );
  return (
    <div className={`${box} border-rule bg-paper`}>
      {unsub === "done" ? (
        <p role="status" className="font-[700]">
          You&apos;re unsubscribed. You won&apos;t get any more emails.
        </p>
      ) : (
        <>
          <p className="font-[700]">Unsubscribe from price alerts?</p>
          <button
            type="button"
            onClick={unsubscribe}
            disabled={unsub === "sending"}
            className="mt-3 rounded-xl bg-ink px-4 py-2 font-[650] text-white hover:brightness-125 disabled:opacity-60"
          >
            {unsub === "sending" ? "Unsubscribing…" : "Yes, unsubscribe me"}
          </button>
          {unsub === "error" && <p className="mt-2 text-[0.875rem] text-amber">That didn&apos;t work. Please try again, or reply to any alert email.</p>}
        </>
      )}
    </div>
  );
}
