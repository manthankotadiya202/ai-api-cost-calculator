---
title: "Claude Opus 4.5 shuts down in the API on January 22, 2027: what moving costs"
description: "Anthropic retires Claude Opus 4.5 on January 22. Its replacement, Claude Opus 5.6, is 20% cheaper per token, but the same text takes about 30% more tokens. Here's what that does to a real bill."
date: "2026-12-23"
type: news
cover: /blog/claude-opus-4-5-api-shutdown-january-2027-cover.png
ai: true
tags: ["Anthropic", "Model shutdowns", "Saving money"]
sources:
  - title: "Model deprecations"
    url: "https://platform.claude.com/docs/en/about-claude/model-deprecations"
    publisher: "Anthropic"
  - title: "Pricing"
    url: "https://platform.claude.com/docs/en/about-claude/pricing"
    publisher: "Anthropic"
  - title: "Claude Opus 5.6 migration guide"
    url: "https://platform.claude.com/docs/en/models/opus-5-6/migration-guide"
    publisher: "Anthropic"
---

On **January 22, 2027**, Anthropic retires **Claude Opus 4.5** on the Claude API. The retirement covers both `claude-opus-4-5-20251101` and the short name `claude-opus-4-5`. After that date, requests to either name fail with a 404 error.

Anthropic's [deprecation page](https://platform.claude.com/docs/en/about-claude/model-deprecations) names [Claude Opus 5.6](/models/anthropic/claude-opus-5-6/) as the replacement, or [Claude Opus 5.5](/models/anthropic/claude-opus-5-5/) if your organization can't meet Opus 5.6's data retention rule (more on that below). The dates apply to the Claude API and Anthropic-operated platforms. Amazon Bedrock and Google-managed Claude on Google Cloud set their own schedules.

## The prices

Per million tokens, from Anthropic's [pricing page](https://platform.claude.com/docs/en/about-claude/pricing):

| Model | Input | Cache write (5 min) | Cache hit | Output |
|---|---|---|---|---|
| [Claude Opus 4.5](/models/anthropic/claude-opus-4-5/) | $5 | $6.25 | $0.50 | $25 |
| Claude Opus 5.6 | $4 | $5 | $0.20 | $20 |
| Claude Opus 5.5 | $4 | $5 | $0.20 | $20 |
| [Claude Sonnet 5.6](/models/anthropic/claude-sonnet-5-6/) | $2 | $2.50 | $0.10 | $10 |

On paper, Opus 5.6 is 20% cheaper, and cache hits cost 60% less.

## The catch: more tokens for the same text

Claude 4.7 and later models use a newer tokenizer. Anthropic's pricing page says it "produces approximately 30% more tokens for the same text", and the Opus 5.6 migration guide says "up to about 35 percent". Opus 4.5 uses the older tokenizer, so the same prompt and reply count as more tokens after you move.

Take an app that makes 10,000 requests a day, each with 3,000 input tokens and 500 output tokens as counted on Opus 4.5. Over 30 days, with no caching:

| Model | Per month |
|---|---|
| Claude Opus 4.5 | $8,250 |
| Claude Opus 5.6, if token counts stayed the same | $6,600 |
| Claude Opus 5.6, with 30% more tokens | $8,580 |
| Claude Sonnet 5.6, with 30% more tokens | $4,290 |

So the move to Opus 5.6 could cost about the same as today, or a little more. If much of your input is cached, the much cheaper cache hits work in your favor. Measure your own prompts with Anthropic's token counting endpoint rather than relying on our estimate.

## Code changes to plan for

The migration guide lists several requests that work on Opus 4.5 but return a 400 error on Opus 5.6. The ones most likely to affect you:

- **Data retention.** Opus 5.6 requires 30-day data retention unless your organization is eligible for zero data retention with it. If you can't meet that, use Opus 5.5.
- **Sampling settings.** Remove `temperature`, `top_p` and `top_k`.
- **Prefill.** Requests that end with an assistant message are rejected.
- **Thinking budgets.** Fixed `budget_tokens` values are rejected. Use adaptive thinking with an effort level instead.

## What to do this month

1. Search your code and settings for `claude-opus-4-5`. Our [model shutdown checker](/model-shutdowns/) flags it, along with other models that end soon.
2. Run a sample of real requests on Opus 5.6 (or 5.5) and compare both the answers and the token counts.
3. Put your real numbers into the [prompt cost checker](/prompt-cost/) to see the new bill, and try Sonnet 5.6 if the work doesn't need Opus.

GPT-4o and GPT-4.1 also [shut down on January 14](/blog/gpt-4o-gpt-4-1-api-shutdown-january-2027/), and [upcoming AI price increases](/price-increases/) lists every price change we know about.
