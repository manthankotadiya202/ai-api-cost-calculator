---
title: "GPT-4o and GPT-4.1 shut down in the API on January 14, 2027: what moving costs"
description: "OpenAI stops serving GPT-4o, GPT-4o mini, GPT-4.1 and GPT-4.1 mini on January 14. Its suggested replacement, GPT-6 Luna, is cheaper per token. Here's the cost side by side, and one setting to check."
date: "2026-12-17"
type: news
cover: /blog/gpt-4o-gpt-4-1-api-shutdown-january-2027-cover.png
ai: true
tags: ["OpenAI", "Model retirements", "Saving money"]
sources:
  - title: "Deprecations"
    url: "https://developers.openai.com/api/docs/deprecations"
    publisher: "OpenAI"
  - title: "GPT-6 Luna model page"
    url: "https://developers.openai.com/api/docs/models/gpt-6-luna"
    publisher: "OpenAI"
  - title: "API pricing"
    url: "https://developers.openai.com/api/docs/pricing"
    publisher: "OpenAI"
  - title: "Reasoning models guide"
    url: "https://developers.openai.com/api/docs/guides/reasoning"
    publisher: "OpenAI"
---

On **January 14, 2027**, OpenAI stops accepting API requests for four of its older models: GPT-4o, GPT-4o mini, GPT-4.1 and GPT-4.1 mini. If one of those names is in your code, requests to it will fail from that day. OpenAI names the same replacement for all four: [GPT-6 Luna](/models/openai/gpt-6-luna/).

The good news is that Luna's list price is lower than all of them.

## What's going away

These model names stop working in the standard API:

- `gpt-4o`, `gpt-4o-2024-08-06` and `gpt-4o-2024-11-20`
- `gpt-4o-mini` and `gpt-4o-mini-2024-07-18`
- `gpt-4.1` and `gpt-4.1-2025-04-14`
- `gpt-4.1-mini` and `gpt-4.1-mini-2025-04-14`

Fine-tuned versions follow the same date as the model they were built on. If you use these models through another cloud company, check that company's own dates.

## What it costs before and after

Prices are per million tokens. The last column is a chatbot that sends 1,000 replies a day (1,500 tokens in, 400 out) for 30 days.

| Model | Input | Output | Chatbot per month |
|---|---|---|---|
| GPT-4o | $2.50 | $10.00 | $232.50 |
| GPT-4.1 | $2.00 | $8.00 | $186.00 |
| GPT-4.1 mini | $0.40 | $1.60 | $37.20 |
| GPT-4o mini | $0.15 | $0.60 | $13.95 |
| **GPT-6 Luna** | **$0.10** | **$0.50** | **$10.50** |

## The setting to check first

GPT-6 Luna is a reasoning model, and its reasoning effort is set to medium unless you change it. Reasoning tokens are billed as output, so the same reply can use more tokens than it did on GPT-4o.

For example, if Luna used 500 reasoning tokens per reply on top of the 400 you see, the chatbot above would cost $18.00 a month instead of $10.50. That's still far below GPT-4o, but more than GPT-4o mini costs today. Luna also accepts a reasoning effort of `none`, which is the closest match to how the older models work.

Very long prompts cost more too. Above 272,000 input tokens, Luna charges double for input and 1.5 times for output on the whole request.

## If Luna isn't good enough

A lower price only helps if the answers hold up. Run your own prompts through Luna first. If it falls short, these are the next steps up from OpenAI, for the same chatbot:

- [GPT-6.1 Terra](/models/openai/gpt-6.1-terra/): $1.00 input and $5.00 output, or $105 a month.
- [GPT-6.2 Sol](/models/openai/gpt-6.2-sol/): $2.00 input and $10.00 output, or $210 a month. That's still below GPT-4o.

## What to do before January 14

1. Search your code, settings and no-code tools for the names above.
2. Test Luna on real prompts, with reasoning effort at `none` and at `medium`.
3. Compare token use as well as quality, because that decides your bill.
4. Switch a few days early, so a problem doesn't become an outage.

To price your own text, paste a prompt and reply into the [prompt cost checker](/prompt-cost/), or put your usage export through the [AI bill analyzer](/bill-analyzer/).
