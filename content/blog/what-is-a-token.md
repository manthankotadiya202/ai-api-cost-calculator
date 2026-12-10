---
title: "What is a token? A plain-English guide to AI API pricing"
description: "Tokens explained without jargon: how words become tokens, why answers cost more than questions, and how to estimate an AI bill in two minutes."
date: "2026-12-10"
type: guide
cover: /blog/what-is-a-token-cover.png
ai: true
tags: ["Basics"]
---

Every AI API, from OpenAI to Anthropic to Google, sends you a bill based on **tokens**. If you have never worked with them, the prices look strange: "$2.00 per 1M input tokens" tells most people nothing. This guide turns tokens into words, pages and real money.

## A token is a small piece of text

AI models don't read whole words. They split text into small chunks called tokens. A short, common word like "cat" is usually one token. A longer word like "unbelievable" might be three. Spaces and punctuation are often part of a token too.

For English text, these rules of thumb are close enough for budgeting:

| Text | Roughly |
|---|---|
| 1 token | 4 characters, or ¾ of a word |
| 100 words | 130 tokens |
| 1 typed page (500 words) | 670 tokens |
| A 300-page book (90,000 words) | 120,000 tokens |
| 1 million tokens | 750,000 words, about 8 novels |

Other languages usually need more tokens for the same meaning. German, Spanish and French often take 20–40% more. Hindi, Japanese, Chinese and Arabic can take twice as many, so add a safety margin if your users don't write in English.

## You pay for what goes in and what comes out

Every request has two parts, and each has its own price:

- **Input tokens**: everything you send. Your question, plus any instructions, documents or chat history you include.
- **Output tokens**: everything the model writes back.

Output is always the expensive part. On most models it costs **4 to 8 times more** than input, because writing takes more computing work than reading. Claude Sonnet 5.5, for example, charges $2.00 per million input tokens and $10.00 per million output tokens.

## Working out one request by hand

Say you paste a 1,000-word email into Claude Sonnet 5.5 and ask for a 300-word reply.

- Input: 1,000 words ≈ 1,330 tokens × $2.00 per million = **$0.0027**
- Output: 300 words ≈ 400 tokens × $10.00 per million = **$0.0040**
- Total: **about $0.007**, less than one cent

Notice that the short reply cost more than the long email. That is the input/output split in action.

One cent sounds like nothing, but AI apps make thousands of requests. At 1,000 emails a day, the same job costs about $200 a month. Scale is where the real cost hides.

## Three extras that change the bill

**Cached input.** If many requests start with the same text, such as a long set of instructions or the same document, most providers charge much less for the repeated part. On Claude Sonnet 5.5 cached input costs $0.10 per million instead of $2.00, a 95% discount on that slice.

**Batch processing.** If you don't need the answer right away, batch APIs return results within about 24 hours for roughly half price. Perfect for sorting emails or summarizing a backlog.

**Long prompts.** Some models charge a higher rate once one request goes past a size limit, often 100,000 or 200,000 tokens. Check this if you send whole books or codebases.

## Estimate your own bill in two minutes

You don't need to count tokens yourself. Open the [AI Cost Per Token calculator](/), switch the units to **Words** or **Pages**, and enter what a typical request looks like and how many you send a day. It prices the job on every major model at once, including caching and batch discounts, in your own currency.

> **Rule of thumb:** to guess a monthly bill, multiply the cost of one request by your requests per day, then by 30. If the answer surprises you, look at output length first. It is usually the biggest lever.
