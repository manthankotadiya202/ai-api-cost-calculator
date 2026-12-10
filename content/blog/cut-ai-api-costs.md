---
title: "5 ways to cut your AI API bill, with real numbers"
description: "Smaller models, prompt caching, batch processing, shorter answers and leaner prompts. How much each one saves, worked out on real 2026 prices."
date: "2026-12-10"
type: guide
cover: /blog/cut-ai-api-costs-cover.png
ai: true
tags: ["Saving money", "Costs"]
---

AI API bills grow quietly. Each request costs a fraction of a cent, then traffic grows and the monthly invoice suddenly matters. Here are five changes that make a real difference, from biggest to smallest, with savings worked out on current prices.

Our example throughout is a support desk handling **3,000 conversations a day**, with about 1,500 tokens in and 300 tokens out per request. On [Claude Sonnet 5.5](/models/anthropic/claude-sonnet-5-5/) that costs **$540 a month**.

## 1. Use the smallest model that does the job

This is by far the biggest lever. The same support desk costs:

- $540 a month on Claude Sonnet 5.5
- $223 a month on [GPT-5.4 mini](/models/openai/gpt-5.4-mini/)
- $27 a month on [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/)

That is up to **95% less** for the same traffic. Smaller models are not always as good, so test before you switch: run 50 real requests through both models and compare the answers side by side. A common pattern is to send easy questions to a small model and only the hard ones to a big one.

## 2. Turn on prompt caching

If every request starts with the same text, such as your instructions, a product catalogue or a help-center article, most providers bill that repeated part at a deep discount. On Claude Sonnet 5.5, cached input costs $0.10 per million tokens instead of $2.00.

If 70% of each request is repeated text, the support desk drops from $540 to **$360 a month**, a saving of a third. The trick is to put the text that never changes at the start of your prompt and the part that changes, like the customer's question, at the end.

## 3. Use the batch API for anything that can wait

Sorting emails, tagging documents, writing product descriptions overnight: none of this needs an answer in seconds. Batch APIs take your requests and return the results within about 24 hours for roughly **half price**.

Sorting 5,000 emails a day on [GPT-6.2 sol](/models/openai/gpt-6.2-sol/) costs $91.50 a month normally and **$45.75** through the batch API. Not every model offers batch pricing, so check the model's page first.

## 4. Ask for shorter answers

Output tokens cost far more than input: $10 against $2 per million on Claude Sonnet 5.5. In our support desk, the 300-token replies make up **half the bill** even though they are only a sixth of the text.

Cutting replies from 300 to 200 tokens saves about $90 a month on Sonnet. Simple instructions like "answer in three sentences or fewer" or a maximum output length in your API call do the job. Your users will often prefer the shorter answers anyway.

## 5. Send less history and context

Chatbots resend the entire conversation with every new message, so a 20-message chat pays for message one twenty times. Summarize older messages, keep only the last few turns, and only include the documents a question actually needs. Trimming input from 1,500 to 1,000 tokens saves about another $90 a month on Sonnet.

## Measure before and after

Every change above is easy to try in the [AI Cost Per Token calculator](/): set your workload once, then change the model, caching share, batch switch or answer length and watch the monthly total move. It also shows the cheapest model with the same features as the one you use today.
