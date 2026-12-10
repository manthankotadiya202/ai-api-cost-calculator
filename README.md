# AI Cost Per Token (aicostpertoken.com)

Compare what a workload costs on every major AI API: OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, Mistral, Cohere, Moonshot, Z.ai and MiniMax. Prices per 1M tokens, cached input, batch and long-context tiers.

Built with Next.js (static export), TypeScript and Tailwind. Hosted on Cloudflare (Workers static assets): `npm run build` writes plain HTML to `out/`.

## How prices stay current

You never type prices by hand. Every day:

1. **GitHub Action** (`.github/workflows/sync-prices.yml`, 06:17 UTC) runs `npm run sync`.
2. The script downloads two free public sources:
   - [LiteLLM's model price list](https://github.com/BerriAI/litellm) (MIT licence): main source
   - [OpenRouter's public models API](https://openrouter.ai/api/v1/models): second source used to cross-check
3. It keeps only first-party APIs, converts everything to USD per 1M tokens, removes duplicate snapshots, and compares with `data/models.json`.
4. **No change → nothing happens.** If something changed, it opens a pull request called **"Price update for review"** that lists every change and flags anything suspicious:
   - a price that moved 3x or more
   - more than 20% of models disappearing (usually a broken source)
   - the two sources disagreeing
5. You review and **merge**. Cloudflare rebuilds automatically and the change appears on the site and on `/changes`.

If a source is down, the script keeps the existing data. It never wipes the site.

### Your daily check (about 2 minutes)

1. Open the repo's **Pull requests** tab. No "Price update for review" PR means nothing changed.
2. Read the **"⚠️ Check these before merging"** section first, if there is one.
3. For each changed model, open the provider's official pricing page (linked on every model page) and confirm the numbers.
4. All correct → **Merge**. Something wrong → fix it in `data/overrides.json` (below), commit to the same branch, then merge.

## Fixing data by hand: `data/overrides.json`

Overrides always win over the sources and survive every daily sync.

```json
{
  "hide": ["mistral/ministral-3-3b-2512"],
  "rename": { "cohere/command-r7b-12-2024": "Command R7B" },
  "prices": { "openai/gpt-4.1": { "input": 2, "output": 8 } }
}
```

- `hide`: model ids to leave off the site (duplicates, odd entries)
- `rename`: better display names
- `prices`: correct a wrong price (USD per 1M tokens). Fields: `input`, `output`, `cacheRead`, `cacheWrite`, `batchInput`, `batchOutput`
- `providers`: display name and official pricing link for each provider

After editing, run `npm run sync` locally (or wait for the next daily run) to rebuild `data/models.json`.

## Run locally

```bash
npm install
npm run sync      # fetch the latest prices
npm run dev       # http://localhost:3000
npm test          # unit tests for the price maths and data cleanup
npm run build     # static export to out/
npm run preview   # serve out/ locally
```

## Cloudflare Pages setup

Workers & Pages → Create → Import a repository → pick this repo, then:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Build variables (Advanced settings) | `NODE_VERSION` = `22`, `NEXT_PUBLIC_SITE_URL` = the site's address |

`wrangler.jsonc` tells Cloudflare to serve the static files in `out/`. Unknown URLs get `out/404.html`. Response headers are in `public/_headers`.

## Settings (Cloudflare → your project → Settings → Build → Variables and secrets)

These are read at **build** time, so set them as build variables, then redeploy.

| Name | Example | When |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://aicostpertoken.com` | Only to override the default domain |
| `NEXT_PUBLIC_SITE_NAME` | `AI Cost Per Token` | Only to override the default name |
| `NEXT_PUBLIC_CONTACT_EMAIL` | a personal email | Before applying to AdSense |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | `ca-pub-123…` | After AdSense approval |
| `NEXT_PUBLIC_ADSENSE_SLOT` | `1234567890` | After you create an ad unit |

Ads, `ads.txt` and the AdSense script stay off until the AdSense values are set.

## Project layout

```
app/                    pages (calculator, model pages, providers, changes, legal)
components/             Calculator, PriceTable, AdSlot
lib/normalize.ts        source cleanup, cross-check, diff, warnings
lib/cost.ts             cost maths (cache, batch, long-context tiers)
scripts/sync-prices.ts  daily sync job
data/models.json        current prices (generated, reviewed via PR)
data/changelog.json     every price change, powers /changes and price history
data/overrides.json     your manual corrections
```

## Blog (auto-published daily)

`.github/workflows/blog.yml` runs every day at 11:23 UTC and calls `npm run blog` (`scripts/blog/run.ts`):

| Post | When | How it's written |
|---|---|---|
| AI news digest | Daily, if 3+ fresh AI stories | Headlines and snippets from public RSS feeds → Cloudflare Workers AI writes short summaries in its own words with source links, plus an AI illustration |
| Weekly price report | Mondays, if prices changed | Built from `data/changelog.json`; AI writes only the intro |
| New model explainer | When a new model appears | Built from the price data; AI writes only the intro |

Every post also gets a branded cover card (`scripts/blog/cover.ts`), used as its share image.

**Safety checks before anything goes live:** the AI text must be valid, the right length, contain no links or HTML, and must not copy 10+ words in a row from a source. Then tests and a full site build must pass. If everything passes, the post is pushed to `main` and Cloudflare redeploys. If a check fails, the job opens a **"Blog posts need review"** pull request instead.

**Setup (one time):** in GitHub → Settings → Secrets and variables → Actions, add:

- `CF_ACCOUNT_ID`: your Cloudflare account ID
- `CF_API_TOKEN`: a Cloudflare API token with **Workers AI: Read** and **Workers AI: Edit**

Without these, the news digest is skipped; price reports and model explainers still run.

**Pause the blog:** add a repository *variable* `BLOG_PAUSED` = `1`. **Write a post by hand:** add `content/blog/my-post.md` (copy the front matter from an existing post), run `npm run blog:covers`, commit.

The same job also refreshes exchange rates in `data/fx.json` from the European Central Bank (via frankfurter.dev).
