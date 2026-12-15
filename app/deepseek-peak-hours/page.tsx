import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { dateLabel } from "@/lib/format";
import { deepseekHours } from "@/lib/price-watch";
import { PeakClock } from "./PeakClock";

export const metadata: Metadata = {
  title: "DeepSeek Peak Hours & Off-Peak Pricing: Is It Peak Time Now?",
  description:
    "Live clock showing whether DeepSeek's API is at peak or half-price off-peak rates right now, in your own time zone. Weekly schedule, peak vs off-peak prices and a savings calculator.",
  alternates: { canonical: "/deepseek-peak-hours/" },
};

export default function DeepseekPeakPage() {
  const d = deepseekHours;
  const QA = [
    {
      q: "What are DeepSeek's peak hours?",
      a: "DeepSeek's API charges peak rates from 01:00 to 04:00 and from 06:00 to 10:00 UTC, Monday to Friday. Every other hour is off-peak, and weekends and Chinese public holidays are off-peak all day. The clock above converts these windows to your own time zone.",
    },
    {
      q: "How much cheaper is DeepSeek off-peak?",
      a: `Off-peak rates are half the peak rates. For deepseek-flash, output costs $${d.models[0].offPeak.output} per million tokens off-peak and $${d.models[0].peak.output} at peak.`,
    },
    {
      q: "Do I need to change anything to get off-peak prices?",
      a: "No. DeepSeek bills each request at the rate in force when it runs, so scheduling work outside peak windows is enough.",
    },
  ];
  return (
    <ToolPage
      path="/deepseek-peak-hours/"
      name="DeepSeek peak hours clock"
      title="DeepSeek peak hours"
      intro={`DeepSeek's API costs half as much outside peak hours. See whether it's peak right now in your time zone, the week ahead, and what moving work off-peak would save. Prices checked ${dateLabel(d.checked)}.`}
      qa={QA}
      related={[
        { href: "/providers/deepseek/", label: "All DeepSeek prices" },
        { href: "/price-increases/", label: "Upcoming AI price increases" },
        { href: "/bill-analyzer/", label: "AI bill analyzer" },
      ]}
    >
      <PeakClock peak={d.peak} models={d.models} />
      <p className="mt-4 text-[0.8125rem] text-slate">
        Source:{" "}
        <a href={d.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
          {d.source.title}
        </a>
        .
      </p>
    </ToolPage>
  );
}
