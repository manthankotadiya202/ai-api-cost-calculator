/**
 * Pure helpers for price-change alert emails. No Cloudflare APIs here, so they can be unit-tested.
 */
import type { Change, ChangelogEntry, Model } from "../lib/types";

export const SITE = "https://aicostpertoken.com";
export const SITE_NAME = "AI Cost Per Token";

const FIELD: Record<string, string> = {
  input: "Input",
  output: "Output",
  cacheRead: "Cached input",
  cacheWrite: "Cache write",
  batchInput: "Batch input",
  batchOutput: "Batch output",
};

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const e = raw.trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

/** Keeps only known provider slugs, sorted and de-duplicated. Empty means "all providers". */
export function cleanProviders(raw: unknown, known: Set<string>): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((p): p is string => typeof p === "string" && known.has(p)))].sort();
}

/** Changes in entries dated after `since` (YYYY-MM-DD), oldest first. */
export function changesSince(changelog: ChangelogEntry[], since: string): { date: string; change: Change }[] {
  return changelog
    .filter((e) => e.date > since)
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((e) => e.changes.map((change) => ({ date: e.date, change })));
}

/** The changes one subscriber cares about. `providers` empty = all. */
export function forSubscriber(changes: { date: string; change: Change }[], providers: string[]) {
  if (providers.length === 0) return changes;
  const want = new Set(providers);
  return changes.filter((c) => want.has(c.change.id.split("/")[0]));
}

const perM = (n: number | null) => (n === null ? "—" : n === 0 ? "Free" : `$${n < 1 ? n.toFixed(3).replace(/0$/, "") : n.toFixed(2)}`);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface Line {
  text: string;
  html: string;
}

export function describe(c: Change, byId: Map<string, Model>, providerName: (slug: string) => string): Line {
  const m = byId.get(c.id);
  const [prov, ...rest] = c.id.split("/");
  const name = m?.name ?? rest.join("/");
  const who = `${name} (${providerName(prov)})`;
  const url = m ? `${SITE}/models/${m.provider}/${encodeURIComponent(m.model)}/` : `${SITE}/changes/`;
  const link = `<a href="${esc(url)}" style="color:#3B5BFF">${esc(who)}</a>`;
  if (c.type === "added") {
    const p = m ? `: ${perM(m.price.input)} input, ${perM(m.price.output)} output per 1M tokens` : "";
    return { text: `New model: ${who}${p}`, html: `<strong>New model:</strong> ${link}${esc(p)}` };
  }
  if (c.type === "removed") return { text: `Retired: ${who}`, html: `<strong>Retired:</strong> ${esc(who)}` };
  const up = c.from !== null && c.to !== null && c.to > c.from;
  const pct = c.from && c.to !== null ? ` (${up ? "+" : ""}${Math.round(((c.to - c.from) / c.from) * 100)}%)` : "";
  const what = `${FIELD[c.field] ?? c.field} ${perM(c.from)} → ${perM(c.to)} per 1M tokens${pct}`;
  return { text: `${up ? "Price up" : "Price cut"}: ${who}, ${what}`, html: `<strong>${up ? "Price up" : "Price cut"}:</strong> ${link}, ${esc(what)}` };
}

export function subjectFor(lines: number, cuts: number, ups: number, added: number): string {
  const bits = [cuts && `${cuts} price cut${cuts > 1 ? "s" : ""}`, ups && `${ups} price increase${ups > 1 ? "s" : ""}`, added && `${added} new model${added > 1 ? "s" : ""}`].filter(Boolean);
  return `AI API prices changed: ${bits.length ? bits.join(", ") : `${lines} update${lines > 1 ? "s" : ""}`}`;
}

export function alertEmail(opts: {
  changes: { date: string; change: Change }[];
  byId: Map<string, Model>;
  providerName: (slug: string) => string;
  unsubscribeUrl: string;
  postalAddress: string;
}) {
  const { changes, byId, providerName, unsubscribeUrl, postalAddress } = opts;
  const max = 40;
  const shown = changes.slice(0, max);
  const lines = shown.map((c) => describe(c.change, byId, providerName));
  const more = changes.length - shown.length;
  const price = changes.filter((c) => c.change.type === "price") as { change: Extract<Change, { type: "price" }> }[];
  const cuts = price.filter((c) => c.change.from !== null && c.change.to !== null && c.change.to < c.change.from).length;
  const ups = price.filter((c) => c.change.from !== null && c.change.to !== null && c.change.to > c.change.from).length;
  const added = changes.filter((c) => c.change.type === "added").length;
  const subject = subjectFor(changes.length, cuts, ups, added);
  const footer = `You get this email because you asked for price alerts on ${SITE_NAME}. Unsubscribe: ${unsubscribeUrl}${postalAddress ? `\n${SITE_NAME}, ${postalAddress}` : ""}`;

  const text = [
    "Here's what changed in AI API pricing:",
    "",
    ...lines.map((l) => `- ${l.text}`),
    ...(more > 0 ? [`- and ${more} more: ${SITE}/changes/`] : []),
    "",
    `See every change: ${SITE}/changes/`,
    `Price your own workload: ${SITE}/`,
    "",
    footer,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#F6F7FB;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1B1F4B">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="font-size:13px;color:#5B6280;margin:0 0 8px">${esc(SITE_NAME)}</p>
<h1 style="font-size:20px;margin:0 0 16px">${esc(subject)}</h1>
<ul style="padding-left:18px;margin:0 0 16px;line-height:1.6;font-size:15px">${lines.map((l) => `<li>${l.html}</li>`).join("")}${more > 0 ? `<li>and ${more} more on the <a href="${SITE}/changes/" style="color:#3B5BFF">price changes page</a></li>` : ""}</ul>
<p style="margin:0 0 24px"><a href="${SITE}/" style="display:inline-block;background:#3B5BFF;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Price your workload</a></p>
<p style="font-size:12px;color:#5B6280;line-height:1.5">You get this email because you asked for price alerts on ${esc(SITE_NAME)}. <a href="${esc(unsubscribeUrl)}" style="color:#5B6280">Unsubscribe</a> at any time.${postalAddress ? `<br>${esc(SITE_NAME)}, ${esc(postalAddress)}` : ""}</p>
</div></body></html>`;

  return { subject, text, html };
}

export function confirmEmail(confirmUrl: string, postalAddress: string) {
  const subject = `Confirm your ${SITE_NAME} price alerts`;
  const text = [
    "Please confirm that you want an email when AI API prices change.",
    "",
    `Confirm: ${confirmUrl}`,
    "",
    "If you didn't ask for this, ignore this email and you won't hear from us again.",
    ...(postalAddress ? ["", `${SITE_NAME}, ${postalAddress}`] : []),
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#F6F7FB;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1B1F4B">
<div style="max-width:560px;margin:0 auto;padding:24px">
<h1 style="font-size:20px;margin:0 0 12px">Confirm your price alerts</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 20px">Click below to get an email when AI API prices change on ${esc(SITE_NAME)}.</p>
<p style="margin:0 0 24px"><a href="${esc(confirmUrl)}" style="display:inline-block;background:#3B5BFF;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Confirm my email</a></p>
<p style="font-size:12px;color:#5B6280;line-height:1.5">If you didn't ask for this, ignore this email and you won't hear from us again.${postalAddress ? `<br>${esc(SITE_NAME)}, ${esc(postalAddress)}` : ""}</p>
</div></body></html>`;
  return { subject, text, html };
}
