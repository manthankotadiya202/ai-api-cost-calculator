import type { Metadata } from "next";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { AlertSignup } from "@/components/AlertSignup";
import { site } from "@/lib/site";
import { providers } from "@/lib/data";
import { AlertStatus } from "./AlertStatus";

export const metadata: Metadata = {
  title: "AI API Price Alerts: Get an Email When Prices Change",
  description: "Free email alerts for AI API price cuts, increases and new models from OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral and more.",
  alternates: { canonical: "/alerts/" },
  // Until email sending is set up, this page only handles confirm and unsubscribe links.
  robots: site.alertsEnabled ? undefined : { index: false, follow: true },
};

export default function AlertsPage() {
  const options = providers().map((p) => ({ slug: p.slug, name: p.info.name }));
  return (
    <>
      <SiteHeader>
        <PageTitle title="Price alerts" intro="Get an email when an AI API price goes up or down, or a new model launches." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <AlertStatus />
        {site.alertsEnabled ? (
          <AlertSignup providers={options} compact />
        ) : (
          <p className="rounded-2xl border border-dashed border-rule bg-paper p-6 text-slate">Email alerts are coming soon. Meanwhile, see every change on the price changes page.</p>
        )}
      </main>
    </>
  );
}
