---
title: "Gemini 4 starts charging for cache writes on January 12, 2027"
description: "Storing a prompt in Gemini 4's cache will cost 1.25x the input price from January 12, and caching stays on by default. Who pays more, who barely notices, and how to opt out."
date: "2026-12-16"
type: news
cover: /blog/gemini-4-cache-write-fee-january-2027-cover.png
ai: true
tags: ["Gemini", "Price changes", "Prompt caching"]
sources:
  - title: "Context caching"
    url: "https://aistudio.google.com/docs/caching"
    publisher: "Google"
  - title: "Gemini API release notes"
    url: "https://aistudio.google.com/docs/changelog"
    publisher: "Google"
  - title: "Gemini platform pricing"
    url: "https://cloud.google.com/model-garden/pricing"
    publisher: "Google Cloud"
---

From **January 12, 2027**, Google will charge extra when a Gemini 4 model saves your prompt to its cache. A cache write will cost **1.25 times the normal input price**. Today there's no surcharge.

Caching is on by default, so this applies to you unless you turn it off.

## The new prices

Per million tokens, standard tier:

| Model | Normal input | Cache write from Jan 12 | Cache read |
|---|---|---|---|
| [Gemini 4 Hydrogen](/models/google/gemini-4-hydrogen/) | $1.50 | $1.875 | $0.075 |
| [Gemini 4 Neon](/models/google/gemini-4-neon/) | $3.00 | $3.75 | $0.15 |
| [Gemini 4 Carbon](/models/google/gemini-4-carbon/) | $4.00 | $5.00 | $0.20 |

Reading from the cache keeps its 95% discount. Gemini 3 and older models don't change, and Batch API jobs stay free of write charges for now.

One thing to check if you use Carbon through Google Cloud: Google's Gemini API documentation says the fee covers all Gemini 4 models, but the Google Cloud price list shows "N/A" for Carbon cache writes. The $5.00 above is 1.25 times Carbon's input price.

## Who pays more

**Prompts you send once.** Say you process 500 different documents a day, 8,000 tokens each. Nothing is ever reused, so every token is written to the cache for no benefit. Input costs over 30 days:

| Model | Now | From January 12 |
|---|---|---|
| Gemini 4 Hydrogen | $180 | $225 |
| Gemini 4 Neon | $360 | $450 |
| Gemini 4 Carbon | $480 | $600 |

**Prompts you reuse a lot.** Now take a chatbot that sends the same 10,000 tokens of instructions 1,000 times a day, and finds them in the cache 90% of the time. On Hydrogen, that shared text goes from $65.25 to $76.50 a month. Without caching it would cost $450, so caching is still well worth it.

The break-even point is a hit rate of about **21%**. If more than about one in five of your cacheable tokens is read back from the cache, leave caching on. Below that, you'd pay less with it off.

## What you get for the fee

Until now, Google has kept cached prompts on a best-effort basis, with no promise about how long they last. From January 12, the default minimum lifetime is 5 minutes. If your requests arrive further apart than that, don't count on a cache hit.

Prompts under 4,096 tokens are too short to be cached on these models, so they aren't affected.

## What to do before January 12

1. **Check your hit rate.** Compare cached tokens with total input tokens in your usage data. Your current rate may not hold after the change, so check again in January.
2. **Turn writes off for one-off jobs.** Google lets you set `cache_control` to off on a request. You then pay the normal input price, and can still read anything already in the cache. You can add the setting now.
3. **Keep the start of your prompt identical.** A date or user name at the top of a prompt can stop the rest from matching. Put the parts that change at the end.

## Plan the rest of your bill

- The [agent and chatbot cost calculator](/agent-cost/) shows how much caching matters in long conversations.
- Gemini Flash prices also double on January 1. See [upcoming AI price increases](/price-increases/).
- Our guide to [cutting your AI API bill](/blog/cut-ai-api-costs/) covers caching, batching and smaller models.
