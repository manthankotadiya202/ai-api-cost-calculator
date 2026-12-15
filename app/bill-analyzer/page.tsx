import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { toolModels } from "@/lib/tool-models";
import { BillTool } from "./BillTool";

export const metadata: Metadata = {
  title: "AI API Bill Analyzer: Could Another Model Cut Your OpenAI or Claude Bill?",
  description:
    "Upload your OpenAI or Claude usage export and see what the same usage would cost on every other model, and how much you could save. Free, private: the file never leaves your browser.",
  alternates: { canonical: "/bill-analyzer/" },
};

const QA = [
  {
    q: "How do I export my OpenAI usage?",
    a: "In the OpenAI platform, open Usage, set the date range, choose to group by model, then use the export button to download a CSV. Drop that file here.",
  },
  {
    q: "How do I export my Claude API usage?",
    a: "In the Claude Console, open Usage, pick the period and choose all models, then use the export button to download a CSV of the data shown. Drop that file here.",
  },
  {
    q: "Is my usage file uploaded?",
    a: "No. The file is read by your browser and the prices are part of the page, so nothing is sent to our server or anyone else.",
  },
  {
    q: "Why is the total different from my invoice?",
    a: "We use public list prices at standard rates. Discounts, credits, Scale Tier or Priority plans, long-prompt tiers, audio and image tokens and taxes can all change your real invoice.",
  },
];

export default function BillAnalyzerPage() {
  return (
    <ToolPage
      path="/bill-analyzer/"
      name="AI API bill analyzer"
      title="AI bill analyzer"
      intro="Drop in your OpenAI or Claude usage export. See what the same tokens would cost on every other model, and how much switching could save. Your file never leaves your browser."
      category="FinanceApplication"
      qa={QA}
      related={[
        { href: "/which-model/", label: "Which AI model should I use?" },
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
        { href: "/blog/cut-ai-api-costs/", label: "5 ways to cut your AI API bill" },
      ]}
    >
      <BillTool models={toolModels()} />
    </ToolPage>
  );
}
