/**
 * Runs before every build (npm "prebuild"). Writes a tiny, self-contained price card for every model to
 * public/embed/<provider>/<model>/index.html, for other sites to show in an <iframe>.
 * Plain HTML and inline CSS, no scripts, so it loads instantly and is safe to embed anywhere.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { modelHref, models, pricing, providerInfo } from "../lib/data";
import { dateLabel, perM, tokens } from "../lib/format";
import { providerColor } from "../lib/providers";
import { site } from "../lib/site";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public", "embed");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function card(m: (typeof models)[number]): string {
  const p = providerInfo(m.provider).name;
  const url = `${site.url}${modelHref(m)}?ref=embed`;
  const rate = (label: string, value: string) => `<div class="r"><span>${label}</span><b>${value}</b></div>`;
  const rates = [
    rate("Input", perM(m.price.input)),
    rate("Output", perM(m.price.output)),
    m.price.cacheRead !== undefined ? rate("Cached input", perM(m.price.cacheRead)) : "",
    m.contextWindow ? rate("Context", `${tokens(m.contextWindow)} tokens`) : "",
  ].join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><link rel="canonical" href="${esc(`${site.url}${modelHref(m)}`)}">
<title>${esc(m.name)} API price</title>
<style>
*{box-sizing:border-box;margin:0}
body{font:14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1B1F4B;background:transparent}
a{color:inherit;text-decoration:none}
.c{display:block;border:1px solid #E3E6F0;border-radius:14px;background:#fff;padding:14px 16px;max-width:420px}
.c:hover{border-color:#3B5BFF}
.h{display:flex;align-items:center;gap:8px}
.d{width:10px;height:10px;border-radius:50%;flex:none}
.n{font-weight:750;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p{color:#5B6280;font-size:12px;margin-left:auto;white-space:nowrap}
.g{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:10px}
.r{display:flex;flex-direction:column}
.r span{color:#5B6280;font-size:11.5px}
.r b{font-size:17px;font-weight:750;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.f{display:flex;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid #E3E6F0;color:#5B6280;font-size:11.5px}
.f strong{color:#3B5BFF;font-weight:650}
</style></head><body>
<a class="c" href="${esc(url)}" target="_blank" rel="noopener">
<div class="h"><span class="d" style="background:${providerColor(m.provider)}"></span><span class="n">${esc(m.name)}</span><span class="p">${esc(p)}</span></div>
<div class="g">${rates}</div>
<div class="f"><span>USD per 1M tokens · ${esc(dateLabel(pricing.updatedAt))}</span><strong>${esc(site.name)} ↗</strong></div>
</a></body></html>`;
}

await rm(OUT, { recursive: true, force: true });
for (const m of models) {
  const dir = path.join(OUT, m.provider, m.model);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), card(m));
}
console.log(`Embeds written for ${models.length} models.`);
