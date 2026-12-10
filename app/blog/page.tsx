import type { Metadata } from "next";
import { PostCard } from "@/components/PostCard";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { allPosts, TYPE_LABEL, type PostType } from "@/lib/blog";

export const metadata: Metadata = {
  title: "AI Blog: Daily AI News, API Price Reports and Guides",
  description: "Daily AI news in plain English, weekly AI API price reports, new model breakdowns and guides to cutting your AI costs.",
  alternates: { canonical: "/blog/", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogIndex() {
  const posts = allPosts();
  const [lead, ...rest] = posts;
  const counts = posts.reduce<Record<string, number>>((acc, p) => ((acc[p.type] = (acc[p.type] ?? 0) + 1), acc), {});
  return (
    <>
      <SiteHeader>
        <PageTitle
          title="AI news, prices and guides"
          intro="Daily AI news in plain English, weekly reports on what AI APIs cost, and practical guides to spending less."
        />
        <p className="mt-5 flex flex-wrap gap-2 text-[0.8125rem]">
          {(Object.keys(TYPE_LABEL) as PostType[])
            .filter((t) => counts[t])
            .map((t) => (
              <span key={t} className="rounded-full bg-white/10 px-3 py-1">
                {TYPE_LABEL[t]}: {counts[t]}
              </span>
            ))}
          <a href="/blog/rss.xml" className="rounded-full bg-gold px-3 py-1 font-[650] text-ink">
            RSS feed
          </a>
        </p>
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        {!lead ? (
          <p className="rounded-2xl border border-dashed border-rule bg-paper p-8 text-center text-slate">The first posts are on their way.</p>
        ) : (
          <>
            <PostCard post={lead} large />
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
