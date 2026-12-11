import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${site.name} handles data, cookies and advertising.`,
  alternates: { canonical: "/privacy/" },
};

const UPDATED = "December 10, 2026";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Privacy policy" intro={<>Last updated {UPDATED}</>} />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <article className="prose-page rounded-2xl border border-rule bg-paper p-6 sm:p-10">
          <h2 className="first:mt-0">What you type stays in your browser</h2>
      <p>
        The calculator runs entirely in your browser. Numbers you enter and any prompt text you paste into the token counter
        are not sent to our servers. Your workload numbers are added to the page address so you can share the link; nothing
        else is stored.
      </p>

      <h2>Hosting and server logs</h2>
      <p>
        The site is hosted on Cloudflare Pages. Like most web hosts, Cloudflare processes standard request data such as IP address, browser
        type and the page requested, in order to deliver the site and protect it from abuse.
      </p>

      <h2>Advertising and cookies</h2>
      <p>
        This site may show ads served by Google AdSense. Third-party vendors, including Google, use cookies to serve ads based
        on your previous visits to this and other websites. Google&apos;s use of advertising cookies enables it and its
        partners to serve ads to you based on your visits to this site and other sites on the internet.
      </p>
      <p>
        You can opt out of personalized advertising in{" "}
        <a href="https://adssettings.google.com" rel="noopener" target="_blank">Google Ads Settings</a>, or opt out of some
        third-party vendors&apos; cookies at <a href="https://www.aboutads.info/choices" rel="noopener" target="_blank">aboutads.info</a>.
        Learn more about{" "}
        <a href="https://policies.google.com/technologies/partner-sites" rel="noopener" target="_blank">
          how Google uses data from sites that use its services
        </a>
        .
      </p>
      <p>
        Visitors in the European Economic Area, the United Kingdom and Switzerland are asked for consent before personalized
        ads or advertising cookies are used, through a Google-certified consent tool. You can change your choice at any time
        from the privacy link shown by that tool.
      </p>

      <h2>Price alert emails</h2>
      <p>
        If you sign up for price alerts, we store your email address, the providers you chose and the dates you signed up and
        confirmed. The list is kept in a Cloudflare D1 database, and emails are sent through Resend. We use your address only to
        send these alerts, never sell or share it, and send nothing until you confirm by clicking the link in our first email.
        Every alert has a one-click unsubscribe link; unsubscribing deletes your address from our list.
      </p>

      <h2>Public price data</h2>
      <p>
        Our price data is published at <a href="/data/models.json">/data/models.json</a> and{" "}
        <a href="/data/changelog.json">/data/changelog.json</a>. It contains no personal data.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct or delete personal data held about you. Apart from
        price alert sign-ups, we do not collect personal data ourselves, so most requests are best directed to Google (for
        advertising) or Cloudflare (for hosting). You can still contact us using the details on the contact page.
      </p>

      <h2>Changes</h2>
      <p>We will update this page if these practices change, and show the date of the latest change above.</p>
        </article>
      </main>
    </>
  );
}
