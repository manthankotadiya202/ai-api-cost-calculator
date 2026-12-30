import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { toolModels } from "@/lib/tool-models";
import { CostPerUserTool, type UserModel } from "./CostPerUserTool";

export const metadata: Metadata = {
  title: "AI Cost per User Calculator: Margin, Pricing and Usage Caps for AI Apps",
  description:
    "Free calculator for AI app builders. See what each user costs you in GPT, Claude, Gemini or DeepSeek tokens, your margin after AI costs, what heavy users do to it, and the price or usage cap that keeps your target margin.",
  alternates: { canonical: "/cost-per-user/" },
};

const QA = [
  {
    q: "How do I work out the AI cost per user?",
    a: "Multiply the cost of one request by how many requests a user makes in a month. The cost of one request is its input tokens times the model's input price plus its output tokens times the output price, with cached input at the lower cached rate. Prices here are per 1M tokens and update daily.",
  },
  {
    q: "Why do heavy users matter so much?",
    a: "With a flat monthly price, every user pays the same but AI cost grows with use. If one user in ten makes five times as many requests as a typical user, they add 40% to your average cost, and each of them can cost more than they pay. Set the share and the multiple from your own usage logs.",
  },
  {
    q: "What margin should an AI app aim for?",
    a: "There is no single right number. Traditional software often keeps most of its revenue as gross margin, while AI apps pay for every request. Pick the margin you need after AI costs, payment fees and hosting, and the calculator shows the price or the monthly usage cap that keeps it.",
  },
  {
    q: "How can I lower the AI cost per user?",
    a: "Use a smaller model for simple requests, cache the instructions and documents you send every time, keep chat history short, cap output length, and put a monthly usage limit on your plans. The table under the results shows the same plan on popular models.",
  },
  {
    q: "What does this leave out?",
    a: "Only the model's token prices go in. Payment processing, hosting, embeddings, vector databases, web search or tool fees, retries and taxes are not included, so add them on top.",
  },
];

export default function CostPerUserPage() {
  const list: UserModel[] = toolModels()
    .map((m) => ({ id: m.id, name: m.name, providerName: m.providerName, href: m.href, popular: m.popular, price: m.price, longContext: m.longContext }))
    .sort((a, b) => Number(b.popular) - Number(a.popular) || a.name.localeCompare(b.name));
  const defaultId = list.some((m) => m.id === "openai/gpt-6.2-sol") ? "openai/gpt-6.2-sol" : list[0].id;

  return (
    <ToolPage
      path="/cost-per-user/"
      name="AI cost per user calculator"
      title="AI cost per user calculator"
      intro="Charging a flat monthly price for an AI feature? See what each user really costs you in tokens, how much of their payment you keep, what heavy users do to your margin, and the price or usage cap that keeps it healthy."
      qa={QA}
      category="FinanceApplication"
      related={[
        { href: "/budget/", label: "Budget planner" },
        { href: "/agent-cost/", label: "Agent & chatbot cost" },
        { href: "/prompt-caching/", label: "Prompt caching calculator" },
      ]}
    >
      <CostPerUserTool models={list} defaultId={defaultId} />
    </ToolPage>
  );
}
