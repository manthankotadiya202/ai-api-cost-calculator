---
title: "Codestral leaves Mistral's API on December 31: what to switch to"
description: "Mistral retires Codestral 25.08, including the codestral-latest alias, on December 31, 2026, and names no replacement. Here's what the move costs on Mistral's other models and DeepSeek."
date: "2026-12-19"
type: news
cover: /blog/codestral-api-shutdown-december-2026-cover.png
ai: true
tags: ["Mistral", "Model shutdowns", "Coding"]
sources:
  - title: "Models overview (deprecated and retired models)"
    url: "https://docs.mistral.ai/models/overview"
    publisher: "Mistral AI"
  - title: "Codestral 25.08 model card"
    url: "https://docs.mistral.ai/models/codestral-25-08"
    publisher: "Mistral AI"
  - title: "API pricing"
    url: "https://docs.mistral.ai/inference/pricing"
    publisher: "Mistral AI"
  - title: "Release notes (Mistral 5 Flash public preview)"
    url: "https://docs.mistral.ai/resources/changelogs"
    publisher: "Mistral AI"
  - title: "Models and pricing"
    url: "https://api-docs.deepseek.com/quick_start/pricing/"
    publisher: "DeepSeek"
---

If your editor, code review bot or script calls **Codestral**, it has about two weeks left. Mistral's model overview lists **Codestral 25.08** as deprecated since November 30, 2026, with retirement on **December 31, 2026**.

The retirement covers every name for that model: `codestral-2508`, `codestral-25-08` and the `codestral-latest` alias, according to the [Codestral model card](https://docs.mistral.ai/models/codestral-25-08). After that date, requests to those names will fail.

## No named replacement

Mistral's table lists no alternative for Codestral, which is unusual. Other retiring Mistral models point to a successor, such as Mistral Large 4 for Mistral Medium 3.5. Codestral has also already been removed from Mistral's [API pricing page](https://docs.mistral.ai/inference/pricing).

That matters most if you use Codestral for **fill-in-the-middle (FIM)** autocomplete, which many editor plugins rely on. Codestral supports both chat and FIM. Before you switch, check that your new model works with the endpoint your tool calls, not only with chat.

## What the alternatives cost

Prices are per 1 million tokens, from Mistral's and DeepSeek's own pricing pages. Codestral's price is the one we tracked before it left the pricing page.

| Model | Input | Output |
|---|---|---|
| [Codestral](/models/mistral/codestral-latest/) (until December 31) | $0.30 | $0.90 |
| [Mistral Small 4](/models/mistral/mistral-small-latest/) | $0.15 | $0.60 |
| [Mistral 5 Flash](/models/mistral/mistral-5-flash/) (public preview) | $0.21 | $0.60 |
| [Mistral Large 4](/models/mistral/mistral-large-4/) | $0.70 | $2.10 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) at peak | $0.30 | $1.20 |
| DeepSeek Flash off-peak | $0.15 | $0.60 |

## What it does to a real bill

Autocomplete sends many short requests. Take a team that makes 50,000 completions a day, each with 1,500 input tokens and 100 output tokens. Over 30 days that's 2.25 billion input tokens and 150 million output tokens, with no caching.

| Model | Per month |
|---|---|
| Codestral | $810 |
| Mistral Small 4 | $427.50 |
| Mistral 5 Flash | $562.50 |
| Mistral Large 4 | $1,890 |
| DeepSeek Flash, all at peak rates | $855 |
| DeepSeek Flash, all off-peak | $427.50 |

The cheaper Mistral models cost less than Codestral on paper. Mistral Large 4 costs more than twice as much. DeepSeek's rate depends on the hour: its peak windows are weekdays, 01:00 to 04:00 and 06:00 to 10:00 UTC, and our [DeepSeek peak hours clock](/deepseek-peak-hours/) shows them in your time zone.

## What to do this week

**1. Find every place you call Codestral.** Search your code and editor settings for `codestral`. Our [model shutdown checker](/model-shutdowns/) flags it, along with other models that end soon.

**2. Test two candidates on your real prompts.** Code completion quality varies a lot between models, so a lower price only helps if the suggestions stay good. Mistral 5 Flash is still in public preview, so it may change.

**3. Check the price before you commit.** Paste a typical request into the [prompt cost checker](/prompt-cost/), or compare all of Mistral's models on the [Mistral provider page](/providers/mistral/).

Other price changes are coming in January too. Gemini 3.8 Flash [doubles in price on January 1](/blog/gemini-flash-price-increase-2027/), and [upcoming AI price increases](/price-increases/) lists every one we know about.
