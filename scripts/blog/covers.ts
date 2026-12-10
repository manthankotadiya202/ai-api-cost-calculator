/** Render any missing cover cards for posts in content/blog. Use after writing a post by hand: `npm run blog:covers`. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { renderCover } from "./cover";
import { humanDate } from "./lib";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const DIR = path.join(ROOT, "content", "blog");
const force = process.argv.includes("--force");

for (const f of readdirSync(DIR).filter((f) => f.endsWith(".md"))) {
  const { data } = matter(readFileSync(path.join(DIR, f), "utf8"));
  const slug = f.replace(/\.md$/, "");
  const cover = String(data.cover ?? `/blog/${slug}-cover.png`);
  const out = path.join(ROOT, "public", cover);
  if (existsSync(out) && !force) continue;
  writeFileSync(out, renderCover(String(data.title), String(data.type ?? "guide"), humanDate(String(data.date))));
  console.log(`Cover written: ${cover}`);
}
