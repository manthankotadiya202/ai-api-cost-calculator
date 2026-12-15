"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { QuizQuestion } from "@/lib/quiz";

const BEST_KEY = "aicpt-quiz-best";

function verdict(score: number, total: number) {
  const r = score / total;
  if (r === 1) return { emoji: "🏆", text: "Perfect score. You could run an AI budget meeting." };
  if (r >= 0.8) return { emoji: "🔥", text: "Excellent. You know your tokens." };
  if (r >= 0.5) return { emoji: "👍", text: "Not bad. A few prices surprised you." };
  return { emoji: "😮", text: "AI pricing is full of surprises. Now you know." };
}

export function QuizTool({ questions, url }: { questions: QuizQuestion[]; url: string }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const done = i >= questions.length;
  const q = questions[i];

  useEffect(() => {
    try {
      const v = window.localStorage.getItem(BEST_KEY);
      if (v !== null) setBest(Number(v));
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    if (!done) return;
    try {
      const prev = Number(window.localStorage.getItem(BEST_KEY) ?? -1);
      if (score > prev) window.localStorage.setItem(BEST_KEY, String(score));
    } catch {
      /* storage unavailable */
    }
  }, [done, score]);

  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setI((x) => x + 1);
  };

  const restart = () => {
    setI(0);
    setPicked(null);
    setScore(0);
    setCopied(false);
    try {
      const v = window.localStorage.getItem(BEST_KEY);
      if (v !== null) setBest(Number(v));
    } catch {
      /* storage unavailable */
    }
  };

  const shareText = `I scored ${score}/${questions.length} on the "Guess the AI cost" quiz. Can you beat me?`;
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Guess the AI cost", text: shareText, url });
        return;
      }
      await navigator.clipboard.writeText(`${shareText} ${url}`);
      setCopied(true);
    } catch {
      /* cancelled */
    }
  };

  if (done) {
    const v = verdict(score, questions.length);
    return (
      <div className="rounded-2xl border border-rule bg-paper p-6 text-center sm:p-10" aria-live="polite">
        <p className="text-[3rem] leading-none" aria-hidden="true">
          {v.emoji}
        </p>
        <h2 className="mt-3 text-[2rem] font-[800] tabular-nums">
          {score} / {questions.length}
        </h2>
        <p className="mt-1 text-[1.125rem] text-slate">{v.text}</p>
        {best !== null && best >= 0 && <p className="mt-1 text-[0.875rem] text-slate">Your best before this: {best} / {questions.length}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={share} className="rounded-full bg-ink px-5 py-2.5 font-[650] text-white hover:bg-navy">
            {copied ? "✓ Copied, paste it anywhere" : "Share your score"}
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener"
            className="rounded-full border border-rule bg-paper px-5 py-2.5 font-[650] hover:border-slate"
          >
            Post on X
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener"
            className="rounded-full border border-rule bg-paper px-5 py-2.5 font-[650] hover:border-slate"
          >
            Share on LinkedIn
          </a>
          <button type="button" onClick={restart} className="rounded-full px-5 py-2.5 font-[650] text-blue hover:underline">
            ↺ Play again
          </button>
        </div>
        <p className="mt-6 text-slate">
          Want the real numbers for your own app? Try the{" "}
          <Link href="/" className="font-[650] text-blue hover:underline">
            cost calculator
          </Link>{" "}
          or the{" "}
          <Link href="/which-model/" className="font-[650] text-blue hover:underline">
            model picker
          </Link>
          .
        </p>
      </div>
    );
  }

  const right = picked !== null && picked === q.answer;
  return (
    <div className="rounded-2xl border border-rule bg-paper p-5 sm:p-7">
      <div className="flex items-center justify-between text-[0.875rem] text-slate">
        <span>
          Question {i + 1} of {questions.length}
        </span>
        <span className="tabular-nums">Score: {score}</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-canvas" aria-hidden="true">
        <div className="h-full rounded-full bg-blue transition-all" style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <h2 className="mt-5 text-[1.375rem] font-[750] leading-snug">{q.prompt}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {q.options.map((o, k) => {
          const state = picked === null ? "" : k === q.answer ? "border-mint bg-mint-soft" : k === picked ? "border-amber bg-canvas opacity-80" : "opacity-60";
          return (
            <button
              key={o}
              type="button"
              onClick={() => choose(k)}
              disabled={picked !== null}
              className={`rounded-xl border border-rule bg-canvas p-4 text-left text-[1.0625rem] font-[650] transition-colors enabled:hover:border-slate ${state}`}
            >
              {picked !== null && k === q.answer ? "✓ " : picked === k ? "✗ " : ""}
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="mt-5 rounded-xl border border-rule bg-canvas p-4" aria-live="polite">
          <p className="font-[750]">{right ? "Correct!" : "Not quite."}</p>
          <p className="mt-1 leading-relaxed text-slate">{q.explain}</p>
          {q.link && (
            <Link href={q.link.href} className="mt-2 inline-block text-[0.875rem] font-[650] text-blue hover:underline">
              {q.link.label} →
            </Link>
          )}
          <div className="mt-4">
            <button type="button" onClick={next} className="rounded-full bg-ink px-6 py-2.5 font-[650] text-white hover:bg-navy">
              {i + 1 === questions.length ? "See my score" : "Next question →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
