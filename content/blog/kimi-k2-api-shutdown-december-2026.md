---
title: "Kimi K2.6 and K2.7 Code leave the API at the end of December: what switching costs"
description: "Moonshot plans to take every Kimi K2 model offline at the end of December 2026. Kimi K3 costs about three times as much per token. Here's what that does to a real bill, and the cheaper options."
date: "2026-12-18"
type: news
cover: /blog/kimi-k2-api-shutdown-december-2026-cover.png
ai: true
tags: ["Kimi", "Model shutdowns", "Price changes"]
sources:
  - title: "Kimi API pricing (K3 series and K2 retirement notice)"
    url: "https://platform.kimi.ai/docs/pricing/chat-k3.md"
    publisher: "Moonshot AI"
  - title: "Kimi K2.7 Code pricing"
    url: "https://www.kimi.com/resources/kimi-k2-7-code-pricing"
    publisher: "Moonshot AI"
  - title: "Kimi K3 pricing"
    url: "https://kimi.com/resources/kimi-k3-pricing"
    publisher: "Moonshot AI"
  - title: "Models and pricing"
    url: "https://api-docs.deepseek.com/quick%5Fstart/pricing/"
    publisher: "DeepSeek"
  - title: "Generative AI pricing"
    url: "https://cloud.google.com/model-garden/pricing"
    publisher: "Google Cloud"
---

If your app calls **Kimi K2.6** or **Kimi K2.7 Code**, you have about two weeks to move. Moonshot's API pricing page says it plans to retire **all K2 series models by the end of December 2026**.

New accounts already lost access on October 31. Existing users kept it, which is why many teams haven't noticed yet. Moonshot hasn't published an exact day, so plan for December 31 at the latest and test a replacement before then.

## What Moonshot recommends

Moonshot's migration guide points to **Kimi K3.1 Pro** (model ID `kimi-k3.1-pro`). We couldn't read its price on Moonshot's own pages today, so check the [Kimi pricing page](https://platform.kimi.ai/docs/pricing/chat-k3.md) before you budget for it.

The other K3 model, [Kimi K3](/models/moonshot/kimi-k3/), has published prices. It's a big step up from K2.7 Code:

| Per 1M tokens | Kimi K2.7 Code | Kimi K3 | Change |
|---|---|---|---|
| Input | $0.95 | $3.00 | about 3.2× |
| Cached input | $0.19 | $0.30 | about 1.6× |
| Output | $4.00 | $15.00 | 3.75× |

Prices are from Moonshot's [K2.7 Code](https://www.kimi.com/resources/kimi-k2-7-code-pricing) and [K3](https://kimi.com/resources/kimi-k3-pricing) pricing pages. K2 models also have a smaller context window: 262,144 tokens, against 1,048,576 for the K3 series.

## What it does to a real bill

Take a coding assistant that makes 1,000 requests a day, each with 10,000 input tokens and 1,000 output tokens, with no caching. Over 30 days that's 300 million input tokens and 30 million output tokens.

| Model | Per month |
|---|---|
| [Kimi K2.7 Code](/models/moonshot/kimi-k2.7-code/) (until it's retired) | $405 |
| [Kimi K3](/models/moonshot/kimi-k3/) | $1,350 |
| [Gemini 3.8 Flash](/models/google/gemini-3.8-flash/) today | $337.50 |
| Gemini 3.8 Flash from January 1 | $675 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) at peak rates | $126 |
| DeepSeek Flash off-peak | $63 |

Moving the same work to Kimi K3 more than triples the bill. Caching helps a little: K3's cached input is $0.30, so prompts that repeat a long system message or codebase cost less than the table shows.

## Your options

**1. Stay with Moonshot.** If K2.7 Code's quality is what you depend on, test K3.1 Pro and K3 on your own prompts first. Budget for roughly three times the current cost until you've confirmed K3.1 Pro's price.

**2. Look at cheaper coding models.** [DeepSeek Flash](/models/deepseek/deepseek-flash/) costs $0.30 input and $1.20 output per million tokens at peak, and half that off-peak. Our [DeepSeek peak hours clock](/deepseek-peak-hours/) shows when the cheaper rates apply in your time zone. Gemini 3.8 Flash costs less than K2.7 Code today, but its price [doubles on January 1](/blog/gemini-flash-price-increase-2027/), so don't plan on today's rate.

**3. Cut tokens before you switch.** Shorter prompts, caching and batching work on any model. Our guide to [cutting your AI API bill](/blog/cut-ai-api-costs/) covers each one.

A cheaper model only saves money if it does the job. Run your real prompts through two or three candidates now, so you're not choosing on the day the old model stops answering.

## Check your own numbers

- Compare every Moonshot model on the [Moonshot provider page](/providers/moonshot/).
- Paste a real prompt into the [prompt cost checker](/prompt-cost/) to see what it costs on each model.
- Use the [model shutdown checker](/model-shutdowns/) to find other models in your code that are ending soon.
- See every announced increase, with a countdown, on [upcoming AI price increases](/price-increases/).
