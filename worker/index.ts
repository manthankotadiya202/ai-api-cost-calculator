/**
 * Cloudflare Worker for the site. Static pages are served straight from out/ (see wrangler.jsonc);
 * only /api/* reaches this code.
 *
 * Price-change email alerts:
 *   POST /api/alerts/subscribe    { email, providers?: string[], website?: "" }  → sends a confirmation email
 *   GET  /api/alerts/confirm?t=…  → confirms, then redirects to /alerts/?s=confirmed
 *   GET  /api/alerts/unsubscribe?t=… → redirects to /alerts/?s=unsubscribe&t=… (a button there POSTs)
 *   POST /api/alerts/unsubscribe?t=… → removes the address (also the one-click List-Unsubscribe target)
 *   Daily cron → emails confirmed subscribers about changes published since the last run.
 *
 * Needs (all set in Cloudflare, nothing secret in the repo):
 *   DB              D1 database binding (schema in worker/schema.sql)
 *   RESEND_API_KEY  secret, from resend.com
 *   MAIL_FROM       e.g. "AI Cost Per Token <alerts@aicostpertoken.com>"
 *   POSTAL_ADDRESS  your mailing address (anti-spam laws such as CASL require one in every email)
 * Without DB or RESEND_API_KEY the endpoints answer 503 and the cron does nothing.
 */
import type { ChangelogEntry, Model, ProviderInfo } from "../lib/types";
import { SITE, alertEmail, changesSince, cleanProviders, confirmEmail, forSubscriber, normalizeEmail } from "./alerts";

// Minimal Cloudflare types, so the project needs no extra type packages.
interface D1Result<T> {
  results: T[];
}
interface D1Prepared {
  bind(...values: unknown[]): D1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1Prepared;
}
interface Fetcher {
  fetch(input: Request | string): Promise<Response>;
}
interface ExecutionContext {
  waitUntil(p: Promise<unknown>): void;
}

export interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  POSTAL_ADDRESS?: string;
}

interface Subscriber {
  email: string;
  token: string;
  providers: string;
  confirmed: number;
  confirm_sent_at: string | null;
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const redirect = (path: string) => new Response(null, { status: 303, headers: { location: `${SITE}${path}`, "cache-control": "no-store" } });
const configured = (env: Env): env is Env & { DB: D1Database; RESEND_API_KEY: string } => Boolean(env.DB && env.RESEND_API_KEY);
const now = () => new Date().toISOString();

function token(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function asset<T>(env: Env, path: string, fallback: T): Promise<T> {
  try {
    const res = await env.ASSETS.fetch(`${SITE}${path}`);
    return res.ok ? ((await res.json()) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function send(env: Env & { RESEND_API_KEY: string }, messages: Record<string, unknown>[]): Promise<boolean> {
  // Resend's batch endpoint takes up to 100 emails per call.
  let ok = true;
  for (let i = 0; i < messages.length; i += 100) {
    try {
      const res = await fetch(messages.length === 1 ? "https://api.resend.com/emails" : "https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify(messages.length === 1 ? messages[0] : messages.slice(i, i + 100)),
      });
      if (!res.ok) {
        ok = false;
        console.error(`Resend failed: HTTP ${res.status} ${await res.text().catch(() => "")}`);
      }
    } catch (err) {
      ok = false;
      console.error(`Resend unreachable: ${(err as Error).message}`);
    }
  }
  return ok;
}

const from = (env: Env) => env.MAIL_FROM || "AI Cost Per Token <alerts@aicostpertoken.com>";

async function subscribe(req: Request, env: Env & { DB: D1Database; RESEND_API_KEY: string }): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, message: "Please send a valid form." }, 400);
  }
  // Bots fill every field; people never see this one.
  if (typeof body.website === "string" && body.website !== "") return json({ ok: true, message: "Check your inbox to confirm." });
  const email = normalizeEmail(body.email);
  if (!email) return json({ ok: false, message: "Please enter a valid email address." }, 400);

  const known = new Set(Object.keys((await asset<Record<string, ProviderInfo>>(env, "/data/providers.json", {})) ?? {}));
  const providers = cleanProviders(body.providers, known).join(",");
  const ok = json({ ok: true, message: "Check your inbox and click the link to confirm." });

  const existing = await env.DB.prepare("SELECT email, token, providers, confirmed, confirm_sent_at FROM subscribers WHERE email = ?").bind(email).first<Subscriber>();
  // Same answer whether or not the address is already on the list, so nobody can probe it.
  if (existing?.confirmed) return ok;
  if (existing?.confirm_sent_at && Date.now() - Date.parse(existing.confirm_sent_at) < 10 * 60_000) return ok;

  // Protect the email quota from floods of fake signups.
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE confirmed = 0 AND confirm_sent_at > ?").bind(new Date(Date.now() - 86400_000).toISOString()).first<{ n: number }>();
  if ((recent?.n ?? 0) >= 60) return json({ ok: false, message: "Too many signups right now. Please try again tomorrow." }, 429);

  const t = existing?.token ?? token();
  await env.DB.prepare(
    "INSERT INTO subscribers (email, token, providers, confirmed, created_at, confirm_sent_at) VALUES (?, ?, ?, 0, ?, ?) ON CONFLICT(email) DO UPDATE SET providers = excluded.providers, confirm_sent_at = excluded.confirm_sent_at",
  )
    .bind(email, t, providers, now(), now())
    .run();

  const mail = confirmEmail(`${SITE}/api/alerts/confirm?t=${t}`, env.POSTAL_ADDRESS ?? "");
  const sent = await send(env, [{ from: from(env), to: [email], subject: mail.subject, text: mail.text, html: mail.html }]);
  return sent ? ok : json({ ok: false, message: "We couldn't send the email. Please try again later." }, 502);
}

async function confirm(url: URL, env: Env & { DB: D1Database }): Promise<Response> {
  const t = url.searchParams.get("t") ?? "";
  if (!/^[0-9a-f]{48}$/.test(t)) return redirect("/alerts/?s=invalid");
  const row = await env.DB.prepare("SELECT email FROM subscribers WHERE token = ?").bind(t).first<{ email: string }>();
  if (!row) return redirect("/alerts/?s=invalid");
  await env.DB.prepare("UPDATE subscribers SET confirmed = 1, confirmed_at = COALESCE(confirmed_at, ?) WHERE token = ?").bind(now(), t).run();
  return redirect("/alerts/?s=confirmed");
}

async function unsubscribe(req: Request, url: URL, env: Env & { DB: D1Database }): Promise<Response> {
  const t = url.searchParams.get("t") ?? "";
  if (!/^[0-9a-f]{48}$/.test(t)) return req.method === "GET" ? redirect("/alerts/?s=invalid") : json({ ok: false }, 400);
  // GET only shows a page with a button: link scanners in mail apps open links, and must not unsubscribe people.
  if (req.method === "GET") return redirect(`/alerts/?s=unsubscribe&t=${t}`);
  await env.DB.prepare("DELETE FROM subscribers WHERE token = ?").bind(t).run();
  return json({ ok: true, message: "You're unsubscribed. You won't get any more emails." });
}

async function dailyAlerts(env: Env): Promise<void> {
  if (!configured(env)) return;
  const changelog = await asset<ChangelogEntry[]>(env, "/data/changelog.json", []);
  const latest = changelog.reduce((d, e) => (e.date > d ? e.date : d), "");
  const meta = await env.DB.prepare("SELECT value FROM meta WHERE key = 'last_alert_date'").first<{ value: string }>();
  const setLast = (d: string) => env.DB!.prepare("INSERT INTO meta (key, value) VALUES ('last_alert_date', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(d).run();

  // First run: start from now, so nobody gets an email about old history.
  if (!meta) {
    await setLast(latest || new Date().toISOString().slice(0, 10));
    return;
  }
  const changes = changesSince(changelog, meta.value);
  if (changes.length === 0) return;

  const pricing = await asset<{ models: Model[] }>(env, "/data/models.json", { models: [] });
  const providers = await asset<Record<string, ProviderInfo>>(env, "/data/providers.json", {});
  const byId = new Map(pricing.models.map((m) => [m.id, m]));
  const providerName = (s: string) => providers[s]?.name ?? s;

  const subs = await env.DB.prepare("SELECT email, token, providers FROM subscribers WHERE confirmed = 1").all<Subscriber>();
  const messages: Record<string, unknown>[] = [];
  for (const s of subs.results) {
    const mine = forSubscriber(changes, s.providers ? s.providers.split(",") : []);
    if (mine.length === 0) continue;
    const unsub = `${SITE}/api/alerts/unsubscribe?t=${s.token}`;
    const mail = alertEmail({ changes: mine, byId, providerName, unsubscribeUrl: unsub, postalAddress: env.POSTAL_ADDRESS ?? "" });
    messages.push({
      from: from(env),
      to: [s.email],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
  }
  if (messages.length) await send(env, messages);
  // Move on even if some sends failed: resending tomorrow would duplicate the ones that went out.
  await setLast(latest);
  console.log(`Price alerts: ${changes.length} changes, ${messages.length} emails.`);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (url.pathname === "/api/alerts/status") return json({ enabled: configured(env) });
    if (!configured(env)) return json({ ok: false, message: "Price alerts are not available yet." }, 503);
    try {
      if (url.pathname === "/api/alerts/subscribe" && req.method === "POST") return await subscribe(req, env);
      if (url.pathname === "/api/alerts/confirm" && req.method === "GET") return await confirm(url, env);
      if (url.pathname === "/api/alerts/unsubscribe" && (req.method === "GET" || req.method === "POST")) return await unsubscribe(req, url, env);
    } catch (err) {
      console.error(err);
      return json({ ok: false, message: "Something went wrong. Please try again." }, 500);
    }
    return json({ ok: false, message: "Not found." }, 404);
  },

  async scheduled(_controller: unknown, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(dailyAlerts(env));
  },
};
