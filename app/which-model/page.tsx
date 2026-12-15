import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { TASKS } from "@/lib/cheapest";
import { models, providerInfo } from "@/lib/data";
import type { PickerTask } from "@/lib/picker";
import { toolModels } from "@/lib/tool-models";
import { PickerTool } from "./PickerTool";

export const metadata: Metadata = {
  title: "Which AI Model Should I Use? Free Model Picker by Price",
  description:
    "Answer 4 quick questions and get the 3 best-value AI models for your job, with the monthly cost. Compares GPT, Claude, Gemini, DeepSeek, Mistral and more. Free, no sign-up.",
  alternates: { canonical: "/which-model/" },
};

const LABELS: Record<string, { emoji: string; label: string }> = {
  chatbot: { emoji: "💬", label: "A chatbot or assistant" },
  coding: { emoji: "🧑‍💻", label: "Coding" },
  summarizing: { emoji: "📝", label: "Summarizing documents" },
  "long-documents": { emoji: "📚", label: "Very long documents" },
  translation: { emoji: "🌍", label: "Translation" },
  "image-input": { emoji: "🖼️", label: "Reading images" },
  reasoning: { emoji: "🧠", label: "Hard reasoning tasks" },
};

const QA = [
  {
    q: "Which AI model should I use?",
    a: "Start with the cheapest model that can do your job and has the features you need, then test it on a few real examples. For most everyday work a small, low-cost model is good enough; switch to a bigger model only for the tasks where it clearly does better.",
  },
  {
    q: "How does this model picker choose?",
    a: "It keeps only the models that support what the job needs (for example tool calling for coding, or image input for screenshots), applies your must-haves and provider choice, then ranks what is left by monthly cost at your volume using today's list prices.",
  },
  {
    q: "Does it rank models by quality?",
    a: "No. It ranks by price and features, which can be measured exactly. Quality depends on your task, so try the top picks on your own examples before you commit.",
  },
];

export default function WhichModelPage() {
  const tasks: PickerTask[] = TASKS.map((t) => ({
    slug: t.slug,
    emoji: LABELS[t.slug]?.emoji ?? "✨",
    label: LABELS[t.slug]?.label ?? t.short,
    title: t.title,
    short: t.short,
    size: t.size,
    inputTokens: t.inputTokens,
    outputTokens: t.outputTokens,
    cachedShare: t.cachedShare,
    batch: t.batch,
    ids: models.filter((m) => t.needs(m)).map((m) => m.id),
  }));
  const list = toolModels();
  const providers = ["openai", "anthropic", "google"]
    .filter((p) => list.some((m) => m.provider === p))
    .map((slug) => ({ slug, name: providerInfo(slug).name }));
  return (
    <ToolPage
      path="/which-model/"
      name="Which AI model should I use? Model picker"
      title="Which AI model should I use?"
      intro="Answer 4 quick questions and get the three best-value models for your job, with what each would cost you a month."
      qa={QA}
      related={[
        { href: "/cheapest/", label: "Cheapest model for every job" },
        { href: "/prompt-cost/", label: "Prompt cost checker" },
        { href: "/budget/", label: "Budget planner" },
      ]}
    >
      <PickerTool models={list} tasks={tasks} providers={providers} />
    </ToolPage>
  );
}
