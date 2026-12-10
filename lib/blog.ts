/**
 * Blog posts live as Markdown files in content/blog/<slug>.md and are read at build time.
 * Front matter: title, description, date (YYYY-MM-DD), type, cover, image?, imageAlt?, sources?, tags?, ai?
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked } from "marked";

export type PostType = "news" | "report" | "model" | "guide";

export interface Source {
  title: string;
  url: string;
  publisher?: string;
}

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  type: PostType;
  /** Branded 1200x630 card, also the share image. */
  cover: string;
  /** Optional illustration shown at the top of the post. */
  image?: string;
  imageAlt?: string;
  sources?: Source[];
  tags?: string[];
  /** True when an AI model drafted the text. Shown to readers. */
  ai?: boolean;
  readMinutes: number;
}

export const TYPE_LABEL: Record<PostType, string> = {
  news: "AI news",
  report: "Price report",
  model: "New model",
  guide: "Guide",
};

export const TYPE_CLASS: Record<PostType, string> = {
  news: "bg-blue-soft text-blue",
  report: "bg-mint-soft text-mint",
  model: "bg-violet-soft text-[#6D3FE0]",
  guide: "bg-gold-soft text-amber",
};

const DIR = path.join(process.cwd(), "content", "blog");

const marked = new Marked({ gfm: true });

function read(slug: string): { meta: PostMeta; body: string } | null {
  const file = path.join(DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  if (data.draft) return null;
  const words = content.split(/\s+/).filter(Boolean).length;
  return {
    meta: {
      slug,
      title: String(data.title),
      description: String(data.description),
      date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date),
      type: (data.type ?? "guide") as PostType,
      cover: String(data.cover ?? `/blog/${slug}-cover.png`),
      image: data.image ? String(data.image) : undefined,
      imageAlt: data.imageAlt ? String(data.imageAlt) : undefined,
      sources: Array.isArray(data.sources) ? (data.sources as Source[]) : undefined,
      tags: Array.isArray(data.tags) ? (data.tags as string[]) : undefined,
      ai: Boolean(data.ai),
      readMinutes: Math.max(1, Math.round(words / 220)),
    },
    body: content,
  };
}

export function allPosts(): PostMeta[] {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => read(f.replace(/\.md$/, ""))?.meta)
    .filter((m): m is PostMeta => Boolean(m))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getPost(slug: string): { meta: PostMeta; html: string } | null {
  const p = read(slug);
  if (!p) return null;
  return { meta: p.meta, html: marked.parse(p.body) as string };
}
