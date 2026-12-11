import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { AuthorCard, ownerPerson } from "@/components/AuthorCard";
import { models } from "@/lib/data";
import { PostCard } from "@/components/PostCard";
import { SiteHeader } from "@/components/SiteHeader";
import { allPosts, getPost, TYPE_CLASS, TYPE_LABEL } from "@/lib/blog";
import { dateLabel } from "@/lib/format";
import { site } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return allPosts().map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const { meta } = post;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: `/blog/${slug}/` },
    openGraph: { type: "article", title: meta.title, description: meta.description, publishedTime: meta.date, images: [{ url: meta.cover, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [meta.cover] },
  };
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const { meta, html } = post;
  const related = allPosts()
    .filter((p) => p.slug !== slug)
    .sort((a, b) => Number(b.type === meta.type) - Number(a.type === meta.type))
    .slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": meta.type === "news" ? "NewsArticle" : "BlogPosting",
          headline: meta.title,
          description: meta.description,
          datePublished: meta.date,
          dateModified: meta.date,
          image: [`${site.url}${meta.cover}`],
          mainEntityOfPage: `${site.url}/blog/${slug}/`,
          author: { "@type": "Organization", name: site.name, url: site.url },
          publisher: { "@type": "Organization", name: site.name, founder: ownerPerson, logo: { "@type": "ImageObject", url: `${site.url}/icon-512.png` } },
        }}
      />
      <SiteHeader>
        <div className="max-w-3xl pt-8">
          <nav aria-label="Breadcrumb" className="text-[0.875rem] text-white/65">
            <Link href="/blog/" className="hover:text-white">
              Blog
            </Link>
          </nav>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[0.8125rem]">
            <span className={`rounded-md px-2 py-0.5 font-[650] ${TYPE_CLASS[meta.type]}`}>{TYPE_LABEL[meta.type]}</span>
            <span className="text-white/70">
              {dateLabel(meta.date)}, {meta.readMinutes} min read
            </span>
          </p>
          <h1 className="mt-3 text-[2.125rem] font-[800] leading-[1.1] tracking-[-0.025em] sm:text-[2.75rem]">{meta.title}</h1>
          <p className="mt-3 text-[1.125rem] leading-relaxed text-white/75">{meta.description}</p>
        </div>
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5">
        <article className="mx-auto max-w-3xl">
          {/* Plain img: static export has no image optimizer. */}
          <img
            src={meta.image ?? meta.cover}
            alt={meta.imageAlt ?? ""}
            width={1200}
            height={630}
            className="mt-8 aspect-[1200/630] w-full rounded-2xl border border-rule object-cover"
          />
          {meta.ai && (
            <p className="mt-4 rounded-xl bg-canvas px-4 py-3 text-[0.8125rem] text-slate">
              {meta.type === "news"
                ? "This post was drafted by an AI model from the sources listed below and published automatically. Check the original sources before relying on it."
                : "This post was written with the help of an AI model. All prices come from our daily-checked price data."}{" "}
              Spotted a mistake? Tell us on the <Link href="/contact/" className="text-blue underline">contact page</Link>.
            </p>
          )}
          <div className="prose-blog mt-8" dangerouslySetInnerHTML={{ __html: html }} />

          {meta.sources && meta.sources.length > 0 && (
            <section aria-labelledby="sources" className="mt-10 rounded-2xl border border-rule bg-paper p-5">
              <h2 id="sources" className="text-[1.0625rem] font-[700]">
                Sources
              </h2>
              <ul className="mt-2 space-y-1.5 text-[0.9375rem]">
                {meta.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} rel="nofollow noopener" target="_blank" className="text-blue hover:underline">
                      {s.title}
                    </a>
                    {s.publisher && <span className="text-slate">, {s.publisher}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy p-6 text-white sm:flex-row sm:items-center">
            <div>
              <p className="text-[1.125rem] font-[700]">What would this cost you?</p>
              <p className="mt-1 text-white/75">Price your own AI workload on {models.length} models in seconds.</p>
            </div>
            <Link href="/" className="shrink-0 rounded-xl bg-gold px-4 py-2.5 font-[700] text-ink hover:brightness-105">
              Open the calculator
            </Link>
          </div>
          <AuthorCard variant={meta.ai ? "maintainer" : "author"} />
        </article>

        <AdSlot />

        {related.length > 0 && (
          <section aria-labelledby="more" className="mt-14">
            <h2 id="more" className="text-[1.25rem] font-[700]">
              More from the blog
            </h2>
            <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
