"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shares the current page address, which already holds the calculator setup.
 * Uses the phone's share sheet where there is one, otherwise copies the link.
 */
export function ShareButton({ title, text }: { title: string; text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function flash(s: "copied" | "failed") {
    setState(s);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  async function share() {
    const url = window.location.href;
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        // The person closed the share sheet: nothing more to do.
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flash("copied");
    } catch {
      // Clipboard can be blocked; show the link so it can be copied by hand.
      window.prompt("Copy this link:", url);
      flash("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex items-center gap-1.5 rounded-xl border border-rule bg-paper px-3 py-1.5 text-[0.875rem] font-[600] text-ink transition-colors hover:border-blue hover:text-blue"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L10 5" />
        <path d="M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1" />
      </svg>
      <span aria-live="polite">{state === "copied" ? "Link copied" : "Share this estimate"}</span>
    </button>
  );
}
