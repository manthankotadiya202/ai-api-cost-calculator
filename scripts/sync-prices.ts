/**
 * Pulls prices from free public sources, normalizes them, and writes data/models.json
 * only when something actually changed. The daily GitHub Action turns the result into a
 * pull request so a human approves every price change before it goes live.
 *
 *   npm run sync                 # fetch live sources
 *   npm run sync -- --offline    # read LITELLM_FILE / OPENROUTER_FILE from disk
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  applyCrossCheck,
  applyOverrides,
  diffModels,
  indexOpenRouter,
  normalizeLiteLLM,
  warningsFor,
} from "../lib/normalize";
import type { ChangelogEntry, Overrides, PricingData, SourceInfo } from "../lib/types";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
const MODELS_FILE = path.join(DATA, "models.json");
const CHANGELOG_FILE = path.join(DATA, "changelog.json");
const OVERRIDES_FILE = path.join(DATA, "overrides.json");
const RETIRED_FILE = path.join(DATA, "retired.json");
const SUMMARY_FILE = path.join(ROOT, ".sync", "summary.md");

const LITELLM_URL = "https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/models";

const offline = process.argv.includes("--offline");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  if (!existsSync(file)) return fallback;
  return JSON.parse(await readFile(file, "utf8")) as T;
}

async function fetchJson(url: string, fileEnv: string): Promise<unknown | null> {
  try {
    if (offline) {
      const file = process.env[fileEnv];
      if (!file) return null;
      return JSON.parse(await readFile(file, "utf8"));
    }
    const res = await fetch(url, { headers: { "User-Agent": "ai-api-cost-calculator-sync" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`Could not load ${url}: ${(err as Error).message}`);
    return null;
  }
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const prev = await readJson<PricingData | null>(MODELS_FILE, null);
  const changelog = await readJson<ChangelogEntry[]>(CHANGELOG_FILE, []);
  const overrides = await readJson<Overrides>(OVERRIDES_FILE, { providers: {}, hide: [], rename: {}, prices: {} });

  const litellm = await fetchJson(LITELLM_URL, "LITELLM_FILE");
  if (!litellm || typeof litellm !== "object") {
    // Never wipe the site because a source is down. Keep the old data.
    console.error("Primary source (LiteLLM) unavailable. Keeping existing data.");
    return;
  }
  const openrouter = await fetchJson(OPENROUTER_URL, "OPENROUTER_FILE");

  let models = normalizeLiteLLM(litellm as Record<string, unknown>, today);
  models = applyOverrides(models, overrides);
  if (openrouter) models = applyCrossCheck(models, indexOpenRouter(openrouter));

  const sources: SourceInfo[] = [
    { id: "litellm", name: "LiteLLM model price list", url: "https://github.com/BerriAI/litellm", license: "MIT", ok: true },
    { id: "openrouter", name: "OpenRouter models API (cross-check)", url: "https://openrouter.ai/models", license: "Public API", ok: Boolean(openrouter) },
  ];

  const prevModels = prev?.models ?? [];
  const changes = diffModels(prevModels, models);
  // Any difference in the model data (prices, names from overrides, context sizes, cross-checks) is worth saving.
  // Only price changes and added/removed models go into the public changelog.
  const dataChanged = JSON.stringify(prevModels) !== JSON.stringify(models);

  if (prev && !dataChanged) {
    console.log("No changes. Nothing to write.");
    return;
  }

  const data: PricingData = { updatedAt: new Date().toISOString(), sources, models };
  await writeFile(MODELS_FILE, JSON.stringify(data, null, 2) + "\n");

  await recordRetired(prevModels, models, today);

  if (prev && changes.length > 0) {
    changelog.unshift({ date: today, changes });
    await writeFile(CHANGELOG_FILE, JSON.stringify(changelog, null, 2) + "\n");
  } else if (!existsSync(CHANGELOG_FILE)) {
    await writeFile(CHANGELOG_FILE, "[]\n");
  }

  const warnings = warningsFor(prevModels, models, changes);
  await mkdir(path.dirname(SUMMARY_FILE), { recursive: true });
  await writeFile(SUMMARY_FILE, summary(changes, warnings, models.length, Boolean(prev)));

  console.log(`Wrote ${models.length} models, ${changes.length} changes, ${warnings.length} warnings.`);
}

/**
 * Keep the last known details of every model that drops out of the data, so its old page can
 * redirect to a current replacement instead of returning a 404. A model that comes back is
 * taken off the list again.
 */
async function recordRetired(prevModels: PricingData["models"], models: PricingData["models"], today: string) {
  type Entry = { removedOn: string; model: PricingData["models"][number] };
  const file: { _note?: string; models: Entry[] } = existsSync(RETIRED_FILE)
    ? JSON.parse(await readFile(RETIRED_FILE, "utf8"))
    : { _note: "Models the price sync has removed. Kept so their old pages can redirect to a current model.", models: [] };
  const now = new Set(models.map((m) => m.id));
  const known = new Set(file.models.map((e) => e.model.id));
  const gone = prevModels.filter((m) => !now.has(m.id) && !known.has(m.id)).map((model) => ({ removedOn: today, model }));
  const kept = file.models.filter((e) => !now.has(e.model.id));
  if (gone.length === 0 && kept.length === file.models.length) return;
  file.models = [...kept, ...gone];
  await writeFile(RETIRED_FILE, JSON.stringify(file, null, 2) + "\n");
}

function summary(
  changes: ReturnType<typeof diffModels>,
  warnings: string[],
  count: number,
  hadPrev: boolean,
): string {
  const lines: string[] = [];
  lines.push(`Automatic price sync. ${count} models tracked.`, "");
  if (!hadPrev) lines.push("First import of the price data.", "");
  if (warnings.length) {
    lines.push("## ⚠️ Check these before merging", "");
    for (const w of warnings) lines.push(`- ${w}`);
    lines.push("");
  }
  const priced = changes.filter((c) => c.type === "price");
  const added = changes.filter((c) => c.type === "added");
  const removed = changes.filter((c) => c.type === "removed");
  if (priced.length) {
    lines.push("## Price changes (USD per 1M tokens)", "", "| Model | Field | Before | After |", "|---|---|---|---|");
    for (const c of priced) if (c.type === "price") lines.push(`| ${c.id} | ${c.field} | ${c.from ?? "—"} | ${c.to ?? "—"} |`);
    lines.push("");
  }
  if (hadPrev && added.length) lines.push("## New models", "", ...added.map((c) => `- ${c.id}`), "");
  if (removed.length) lines.push("## Removed models", "", ...removed.map((c) => `- ${c.id}`), "");
  lines.push(
    "Before merging: open the official pricing page for each changed model and confirm the numbers.",
    "To correct a wrong price, add it under `prices` in `data/overrides.json`.",
  );
  return lines.join("\n") + "\n";
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
