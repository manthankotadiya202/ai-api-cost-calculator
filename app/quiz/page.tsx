import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { buildQuiz } from "@/lib/quiz";
import { site } from "@/lib/site";
import { QuizTool } from "./QuizTool";

export const metadata: Metadata = {
  title: "Guess the AI Cost: A 10-Question Quiz on AI API Prices",
  description:
    "How much does a chatbot reply, a translated book or 100 summaries cost on GPT, Claude and Gemini? Test your guesses in a quick quiz built from today's real prices.",
  alternates: { canonical: "/quiz/" },
};

const QA = [
  {
    q: "Where do the quiz answers come from?",
    a: "Every answer is worked out from the same daily price data as the rest of the site, so the quiz stays correct when prices change.",
  },
  {
    q: "Why are AI prices so hard to guess?",
    a: "Models are priced per token, input and output cost different amounts, and prices range over a thousand-fold between the cheapest and most expensive models. Small jobs cost fractions of a cent, while big jobs on flagship models add up fast.",
  },
];

export default function QuizPage() {
  const questions = buildQuiz();
  return (
    <ToolPage
      path="/quiz/"
      name="Guess the AI cost quiz"
      title="Guess the AI cost"
      intro={`${questions.length} quick questions about what AI really costs, built from today's prices. Can you get within a factor of ten?`}
      category="GameApplication"
      qa={QA}
      related={[
        { href: "/which-model/", label: "Which AI model should I use?" },
        { href: "/token-counter/", label: "Token counter" },
        { href: "/blog/what-is-a-token/", label: "What is a token?" },
      ]}
    >
      <QuizTool questions={questions} url={`${site.url}/quiz/`} />
    </ToolPage>
  );
}
