---
title: "Gemini 3.8 Flash price doubles on January 1, 2027: what it costs you"
description: "Google's introductory Flash pricing ends December 31. Input goes from $0.75 to $1.50 and output from $3.75 to $7.50 per million tokens. Here's what that does to a real bill, and your cheaper options."
date: "2026-12-15"
type: news
cover: /blog/gemini-flash-price-increase-2027-cover.png
ai: true
tags: ["Gemini", "Price changes", "Saving money"]
sources:
  - title: "Generative AI pricing"
    url: "https://cloud.google.com/model-garden/pricing"
    publisher: "Google Cloud"
---

If you use Gemini 3.8 Flash through the API, your bill is about to double. Google's introductory pricing for its Flash models ends on **December 31, 2026**, and the standard rates start on **January 1, 2027**.

The same change applies to Gemini 3.7 Flash and Gemini 3.6 Flash.

## The new prices

Per million tokens, on Google's standard (global) tier:

| | Until Dec 31, 2026 | From Jan 1, 2027 | Change |
|---|---|---|---|
| Input | $0.75 | $1.50 | +100% |
| Cached input | $0.075 | $0.15 | +100% |
| Output | $3.75 | $7.50 | +100% |

These are list prices from Google Cloud's pricing page, checked December 15, 2026. Regional (non-global) endpoints cost about 10% more at both the old and new rates.

This follows the same pattern as Gemini 4 Carbon and Argon, whose introductory prices ended on November 30. Both have cost twice as much since December 1.

## What it does to a real bill

Three common workloads on [Gemini 3.8 Flash](/models/google/gemini-3.8-flash/), per month:

| Workload | Now | From January 1 |
|---|---|---|
| Chatbot: 1,000 replies a day (1,500 tokens in, 400 out) | $78.75 | $157.50 |
| Summarizing: 500 documents a day (about 5,000 words each) | $97.50 | $195 |
| Coding assistant: 200 requests a day (8,000 tokens in, half cached; 1,000 out) | $42.30 | $84.60 |

If you've budgeted for the current price, you'll need twice as much from January.

## Your options

**1. Check Gemini 4 Hydrogen.** From January 1, Gemini 3.8 Flash costs exactly the same per token as [Gemini 4 Hydrogen](/models/google/gemini-4-hydrogen/): $1.50 input and $7.50 output. Hydrogen's cached input stays at $0.075, half Flash's new cached price. If Hydrogen handles your task as well or better, switching costs nothing extra, and it's cheaper for workloads that reuse a lot of context.

**2. Move to a cheaper model from another provider.** For the chatbot workload above (1,000 replies a day), here's what models with the same main features cost. All of these accept images, support tool calling and have a context window of at least 272,000 tokens:

| Model | Input / output per 1M | Chatbot per month |
|---|---|---|
| [GPT-5.4 mini](/models/openai/gpt-5.4-mini/) | $0.75 / $4.50 | $87.75 |
| [Mistral Large 4](/models/mistral/mistral-large-4/) | $0.70 / $2.10 | $56.70 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) | $0.30 / $1.20 at peak | $27.90 ($13.95 off-peak) |
| [GLM 5.3 Flash](/models/zai/glm-5.3-flash/) | $0.15 / $0.50 | $12.75 |
| [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) | $0.10 / $0.50 | $10.50 |
| [GPT-6 luna](/models/openai/gpt-6-luna/) | $0.10 / $0.50 | $10.50 |

DeepSeek charges half price outside its peak hours. Our [DeepSeek peak hours clock](/deepseek-peak-hours/) shows when that is in your time zone.

**3. Stay with Google, but go smaller.** [Gemini 2.5 Flash Lite](/models/google/gemini-2.5-flash-lite/) costs $0.10 per million input tokens and $0.40 output, so the chatbot workload comes to $9.30 a month. That's worth testing for classification, extraction and short replies.

**4. Cut the tokens instead of the model.** Prompt caching, batch processing for work that can wait, and shorter replies all still apply after the change. Our guide to [cutting your AI API bill](/blog/cut-ai-api-costs/) covers each one.

A cheaper model is only a saving if it does the job. Run your own prompts through the top two or three candidates before December 31, so you can switch on day one if one of them works.

## Check your own numbers

- See every announced change, with a countdown, on [upcoming AI price increases](/price-increases/).
- Paste your real prompt into the [prompt cost checker](/prompt-cost/) to compare models on your own text.
- Drop your Google usage export into the [AI bill analyzer](/bill-analyzer/) to see what the same usage costs elsewhere.
- Get an email when a price changes with free [price alerts](/alerts/).
