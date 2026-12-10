"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { estimateTokens } from "@/lib/cost";

export function TokenCounter({ onUse }: { onUse: (n: number) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [exact, setExact] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const estimate = estimateTokens(text);

  async function countExact() {
    setLoading(true);
    try {
      const [{ Tiktoken }, ranks] = await Promise.all([import("js-tiktoken/lite"), import("js-tiktoken/ranks/o200k_base")]);
      setExact(new Tiktoken(ranks.default).encode(text).length);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-start gap-1.5 text-left font-[600] text-blue hover:underline"
      >
        <span aria-hidden="true" className={`inline-block transition-transform ${open ? "rotate-90" : ""}`}>›</span>
        Not sure how many tokens? Paste a prompt to count
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="pt-3">
              <label className="block text-[0.875rem] text-slate" htmlFor="prompt-text">
                Paste a typical prompt. It never leaves your browser.
              </label>
              <textarea
                id="prompt-text"
                rows={4}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setExact(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-rule bg-canvas p-3 text-[0.9375rem]"
              />
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.9375rem]">
                <span>
                  About <strong>{(exact ?? estimate).toLocaleString()}</strong> tokens
                  <span className="text-slate">{exact !== null ? " (exact for OpenAI models)" : " (estimate)"}</span>
                </span>
                <button type="button" disabled={!text || loading} onClick={countExact} className="text-blue underline-offset-2 hover:underline disabled:opacity-50">
                  {loading ? "Counting…" : "Count exactly"}
                </button>
                <button
                  type="button"
                  disabled={!text}
                  onClick={() => onUse(exact ?? estimate)}
                  className="rounded-lg bg-blue px-3 py-1.5 font-[600] text-white disabled:opacity-50"
                >
                  Use as input tokens
                </button>
              </div>
              <p className="mt-1.5 text-[0.8125rem] text-slate">Claude and Gemini split text differently and often count 10–30% more tokens.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
