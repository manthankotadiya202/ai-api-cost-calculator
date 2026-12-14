---
title: "The cheapest AI model for coding (December 2026)"
description: "We ranked 95 models that can call tools and reason on the cost of a coding-assistant workload. The cheapest costs $4.44 a month; popular flagships cost 20 to 100 times more."
date: "2026-12-14"
type: guide
cover: /blog/cheapest-ai-model-for-coding-cover.png
ai: true
tags: ["Coding", "Costs", "Rankings"]
---

Coding assistants are one of the most expensive everyday uses of AI. They read large files, keep long histories and call tools over and over. The model you pick changes the bill more than anything else: across the 95 models that qualify, the same workload costs anywhere from **$4.44 to $2,520 a month**.

Here is how the cheapest options compare on prices from December 14, 2026. The ranking changes whenever prices do, so the [live version of this list](/cheapest/coding/) is always up to date.

## How we priced it

We used one workload for every model: a coding assistant on a small team.

- **200 requests a day**
- **8,000 tokens in** per request (code, instructions and history), half of it served from the prompt cache
- **1,000 tokens out** (an explanation or a code change)
- Only models that support **tool calling and reasoning**, since coding agents need both. Previews and dated snapshots are left out.

## The 10 cheapest models for coding

| # | Model | Input / output per 1M tokens | Context | Per month |
|---|---|---|---|---|
| 1 | [Mistral Small](/models/mistral/mistral-small/) | $0.10 / $0.30 | 32K | $4.44 |
| 2 | [Gemini 2.5 Flash Lite](/models/google/gemini-2.5-flash-lite/) | $0.10 / $0.40 | 1M | $5.04 |
| 3 | [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) | $0.10 / $0.50 | 1M | $5.64 |
| 4 | [GPT-6 luna](/models/openai/gpt-6-luna/) | $0.10 / $0.50 | 922K | $5.64 |
| 5 | [GLM 5.3 Flash](/models/zai/glm-5.3-flash/) | $0.15 / $0.50 | 1M | $7.32 |
| 6 | [MiniMax M3.1 Flash](/models/minimax/MiniMax-M3.1-Flash/) | $0.15 / $0.60 | 1M | $7.56 |
| 7 | [Mistral Small Latest](/models/mistral/mistral-small-latest/) | $0.15 / $0.60 | 262K | $7.56 |
| 8 | [Mistral Vibe CLI Fast](/models/mistral/mistral-vibe-cli-fast/) | $0.15 / $0.60 | 262K | $7.56 |
| 9 | [DeepSeek V3.2](/models/deepseek/deepseek-v3.2/) | $0.28 / $0.40 | 164K | $9.79 |
| 10 | [GPT-5.6 luna](/models/openai/gpt-5.6-luna/) | $0.20 / $1.20 | 922K | $12.48 |

At the top of the list, a request costs well under a tenth of a cent. $10 covers about 13,500 requests on Mistral Small.

## Watch the context window

The cheapest model is not automatically the best cheap model for code. **Mistral Small has a 32K-token context window**, about 24,000 words. That's fine for single files and short tasks, but too small for an agent that reads several files and keeps a long history.

For bigger codebases, the next three are the better budget picks. **Gemini 2.5 Flash Lite, Claude Haiku 5.5 and GPT-6 luna** cost only 60 cents to $1.20 a month more, and give you a 922K to 1M-token window.

## What the popular models cost for the same job

Most people start with a big-name model. Here is the same workload on the popular models we track, with each one's place among the 95:

| Model | Per month | Rank |
|---|---|---|
| [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) | $5.64 | 3 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) | $14.54 | 11 |
| [Mistral Large 4](/models/mistral/mistral-large-4/) | $31.08 | 24 |
| [Gemini 3.8 Flash](/models/google/gemini-3.8-flash/) | $42.30 | 29 |
| [GPT-5.4 mini](/models/openai/gpt-5.4-mini/) | $46.80 | 31 |
| [Claude Sonnet 5.5](/models/anthropic/claude-sonnet-5-5/) | $110.40 | 55 |
| [GPT-6.2 sol](/models/openai/gpt-6.2-sol/) | $110.40 | 57 |
| [Gemini Pro Latest](/models/google/gemini-pro-latest/) | $124.80 | 61 |
| [Claude Opus 5.5](/models/anthropic/claude-opus-5-5/) | $220.80 | 68 |
| [GPT-6.2 astra](/models/openai/gpt-6.2-astra/) | $441.60 | 82 |

Claude Sonnet 5.5 and GPT-6.2 sol cost about **20 times** the cheapest good-context option. GPT-6.2 astra costs nearly **90 times** as much.

That doesn't make the flagships a bad choice. For hard bugs, unfamiliar codebases and large refactors, a stronger model that gets it right first time can save more developer time than it costs. But for routine work, a budget model is often good enough: writing tests, explaining code, small edits and formatting.

## A setup that saves the most

1. **Default to a budget model with a large context window** for everyday requests.
2. **Switch to a flagship model for the hard tasks.** Many coding tools let you pick the model per request.
3. **Make sure prompt caching is on.** Coding sessions resend the same files and instructions constantly, and caching often takes 90% or more off that repeated text. We show how much it matters for agents in [Why AI agents cost far more than your estimate](/blog/ai-agent-cost/).

To price your own team's usage, open the [calculator with this workload](/?in=8000&out=1000&rpd=200) and change the numbers. Or see the [cheapest models for other jobs](/cheapest/) such as chatbots, summarizing and translation.
