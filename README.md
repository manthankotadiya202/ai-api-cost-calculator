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
| `NEXT_PUBLIC_ALERTS` | `1` | After price alerts are set up (below). Shows the signup form |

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
| Monthly price report | 1st of each month, about the month before | Built from the price data (records, cheapest by provider, everyday job costs); AI writes only the intro. Written even in a quiet month |
| New model explainer | When a new model appears | Built from the price data; AI writes only the intro |

Every post also gets a branded cover card (`scripts/blog/cover.ts`), used as its share image.

**Safety checks before anything goes live:** the AI text must be valid, the right length, contain no links or HTML, and must not copy 10+ words in a row from a source. Then tests and a full site build must pass. If everything passes, the post is pushed to `main` and Cloudflare redeploys. If a check fails, the job opens a **"Blog posts need review"** pull request instead.

**Setup (one time):** in GitHub → Settings → Secrets and variables → Actions, add:

- `CF_ACCOUNT_ID`: your Cloudflare account ID
- `CF_API_TOKEN`: a Cloudflare API token with **Workers AI: Read** and **Workers AI: Edit**

Without these, the news digest is skipped; price reports and model explainers still run.

To write the monthly report now: Actions → Daily blog → Run workflow → tick **force_monthly**.

**Pause the blog:** add a repository *variable* `BLOG_PAUSED` = `1`. **Write a post by hand:** add `content/blog/my-post.md` (copy the front matter from an existing post), run `npm run blog:covers`, commit.

The same job also refreshes exchange rates in `data/fx.json` from the European Central Bank (via frankfurter.dev).

## Sharing an estimate

The calculator keeps the workload, chosen model, currency and compared models in the page address, so any setup is a link. The **Share this estimate** button copies it (or opens the share sheet on phones).

## Public price data

Every build copies the data to `/data/models.json`, `/data/changelog.json` and `/data/providers.json` (`scripts/public-data.mjs`, run by `npm run build`). Anyone can use them; the files allow cross-origin requests.

## Price alerts (email)

`worker/index.ts` is a small Cloudflare Worker that only handles `/api/*`; everything else is still served as static files. People sign up on the home page, `/changes/` or `/alerts/`, confirm by email (double opt-in), and get at most one email a day listing price changes for the providers they chose. Every email has a one-click unsubscribe. Until it's set up, the form is hidden and the API answers 503.

**One-time setup:**

1. **Database.** Cloudflare → Storage & databases → D1 → Create → name it `price-alerts`. Open it → Console, paste `worker/schema.sql`, run it. Copy the database ID into `wrangler.jsonc` (already done for this site):
   `"d1_databases": [{ "binding": "DB", "database_name": "price-alerts", "database_id": "<id>" }]`
2. **Email sending.** Create a free account at resend.com → Domains → add `aicostpertoken.com` and add the DNS records it shows in Cloudflare (Resend can do this automatically). Then API Keys → create one with **Sending access**.
3. **Worker settings.** Cloudflare → Workers & Pages → ai-api-cost-calculator → Settings → Variables and secrets (runtime, not Build):
   - `RESEND_API_KEY` (type **Secret**): the key from step 2
   - `POSTAL_ADDRESS` (Text): a mailing address for the email footer. Anti-spam laws such as Canada's CASL and the US CAN-SPAM Act require one in every commercial email; a PO box works.
4. **Show the form.** Settings → Build → Variables and secrets: `NEXT_PUBLIC_ALERTS` = `1`. Redeploy.

Check it: `https://aicostpertoken.com/api/alerts/status` should say `{"enabled":true}`. Sign up with your own address and confirm.

**How sending works:** a daily cron (14:07 UTC) compares the live `changelog.json` with the date it last emailed about. The first run only records today's date, so nobody gets emails about old history. Resend's free plan sends 100 emails a day and 3,000 a month; upgrade when the list outgrows that.

## License

The code is released under the [MIT License](LICENSE), © 2026 Manthan Kotadiya.

Price data comes from third-party sources listed above, which keep their own licenses (LiteLLM's price list is MIT-licensed). Model and company names are trademarks of their owners.
