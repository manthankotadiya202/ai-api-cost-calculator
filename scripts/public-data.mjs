/**
 * Runs before every build (npm "prebuild"). Copies the price data into public/data/ so it is served at
 *   /data/models.json      every model and its prices (USD per 1M tokens)
 *   /data/changelog.json   every recorded price change, by date
 *   /data/providers.json   provider display names and official pricing pages
 * The price-alert Worker reads these files, and anyone can use them (please link back).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public", "data");

const read = async (f) => JSON.parse(await readFile(path.join(ROOT, "data", f), "utf8"));

await mkdir(OUT, { recursive: true });
const overrides = await read("overrides.json");
await writeFile(path.join(OUT, "models.json"), JSON.stringify(await read("models.json")));
await writeFile(path.join(OUT, "changelog.json"), JSON.stringify(await read("changelog.json")));
await writeFile(path.join(OUT, "providers.json"), JSON.stringify(overrides.providers ?? {}));
console.log("Public data written to public/data/.");
