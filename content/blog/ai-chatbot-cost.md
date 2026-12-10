---
title: "How much does an AI chatbot cost to run? Real numbers for 2026"
description: "We priced a small-shop chatbot and a busy support desk on 14 popular AI models. Monthly costs range from under $2 to over $2,000."
date: "2026-12-10"
type: guide
cover: /blog/ai-chatbot-cost-cover.png
ai: true
tags: ["Chatbots", "Costs"]
---

"How much will the AI cost?" is usually the first question when someone plans a chatbot, and the honest answer is: it depends almost entirely on which model you choose. Using prices from our December 10, 2026 data, we worked out two common setups on 14 popular models.

All costs are in US dollars and assume a 30-day month. Your own numbers will differ, so treat these as a starting point and [check yours in the calculator](/).

## Setup 1: a chatbot for a small online shop

- **300 conversations a day**
- Each request sends the customer's question plus the shop's FAQ and returns policy: about **600 words (800 tokens)**
- Each reply is about **150 words (200 tokens)**

| Model | Monthly cost | With 60% prompt caching |
|---|---|---|
| [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) | $1.62 | $1.23 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) | $4.32 | $3.05 |
| [Mistral Large 4](/models/mistral/mistral-large-4/) | $8.82 | $6.10 |
| [Gemini 3.8 Flash](/models/google/gemini-3.8-flash/) | $12.15 | $9.23 |
| [GPT-5.4 mini](/models/openai/gpt-5.4-mini/) | $13.50 | $10.58 |
| [Claude Sonnet 5.5](/models/anthropic/claude-sonnet-5-5/) | $32.40 | $24.19 |
| [GPT-6.2 sol](/models/openai/gpt-6.2-sol/) | $32.40 | $24.19 |
| [Claude Opus 5.5](/models/anthropic/claude-opus-5-5/) | $64.80 | $48.38 |

For a small shop, **even the premium models cost less than a cheap website plan**. The budget models cost about the same as a coffee. At this size, pick the model that gives the best answers. The price difference hardly matters.

Prompt caching helps because the FAQ and policy text is identical in every request. Most providers bill that repeated part at a fraction of the normal input price.

## Setup 2: a busy customer support desk

- **3,000 conversations a day**
- Each request sends the conversation so far plus help-center articles: about **1,100 words (1,500 tokens)**
- Each reply is about **225 words (300 tokens)**

| Model | Monthly cost | With 70% prompt caching |
|---|---|---|
| [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) | $27 | $18 |
| [DeepSeek Flash](/models/deepseek/deepseek-flash/) | $73 | $45 |
| [Mistral Large 4](/models/mistral/mistral-large-4/) | $151 | $92 |
| [Gemini 3.8 Flash](/models/google/gemini-3.8-flash/) | $203 | $139 |
| [GPT-5.4 mini](/models/openai/gpt-5.4-mini/) | $223 | $159 |
| [Claude Sonnet 5.5](/models/anthropic/claude-sonnet-5-5/) | $540 | $360 |
| [Claude Opus 5.5](/models/anthropic/claude-opus-5-5/) | $1,080 | $721 |
| [GPT-6.2 astra](/models/openai/gpt-6.2-astra/) | $2,160 | $1,442 |

Now the choice matters. The gap between the cheapest and most expensive model on this list is **80 times**, or more than $2,000 a month.

## What actually drives the bill

1. **The model.** Nothing else comes close. Moving from a premium to a small model often cuts costs by 90% or more.
2. **Reply length.** Output tokens cost 4–8 times more than input. Asking for shorter answers is the cheapest optimization there is.
3. **How much history you resend.** Chatbots send the whole conversation every turn, so long chats get more expensive with every message.
4. **Caching.** If the same instructions or documents open every request, caching cuts 30–40% off the bill in setups like these.

## How to choose without overspending

Start with a mid-priced model and test it on 50 real questions from your customers. Then try the next cheaper model on the same questions. If the answers are just as good, switch. Many teams also route only the hard questions to an expensive model and send everything else to a cheap one.

You can repeat every number in this post, and try your own setup in any currency, in the [AI Cost Per Token calculator](/). Pick the **Chatbot for a small online shop** example to start.
