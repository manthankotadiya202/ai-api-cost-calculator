import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { toolModels } from "@/lib/tool-models";
import { PromptCostTool } from "./PromptCostTool";

export const metadata: Metadata = {
  title: "Prompt Cost Calculator: What Does Your Prompt Cost on Every Model?",
  description:
    "Paste your system prompt, a user message and a sample reply to see the exact cost per request, per 1,000 requests and per month on GPT, Claude, Gemini, DeepSeek and more. Free, runs in your browser.",
  alternates: { canonical: "/prompt-cost/" },
};

const QA = [
  {
    q: "How do I calculate the cost of a prompt?",
    a: "Count the tokens you send (instructions plus the user's message and any context) and the tokens in the reply, then multiply each by the model's input and output price per million tokens. This tool does that for every model at once, using your real text.",
  },
  {
    q: "Why does the system prompt matter so much?",
    a: "It is sent again with every single request. A long set of instructions on a busy app can cost more than the conversations themselves. Prompt caching bills that repeated text at a large discount on models that support it.",
  },
  {
    q: "Is my prompt sent anywhere?",
    a: "No. Tokens are counted in your browser and the prices are part of the page, so your text never leaves your device.",
  },
];

export default function PromptCostPage() {
  return (
    <ToolPage
      path="/prompt-cost/"
      name="Prompt cost calculator"
      title="Prompt cost checker"
      intro="Paste your real prompt and a sample reply. See exactly what each request costs on every model, and what caching your instructions would save."
      qa={QA}
      related={[
        { href: "/token-counter/", label: "Token counter" },
        { href: "/which-model/", label: "Which AI model should I use?" },
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
      ]}
    >
      <PromptCostTool models={toolModels()} />
    </ToolPage>
  );
}
