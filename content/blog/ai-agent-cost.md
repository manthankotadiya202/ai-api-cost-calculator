---
title: "Why AI agents cost far more than your estimate"
description: "A tool-using agent can cost 5 to 33 times a simple per-message estimate. We show where the extra tokens come from, with real numbers, and how caching brings the bill back down."
date: "2026-12-14"
type: guide
cover: /blog/ai-agent-cost-cover.png
ai: true
tags: ["Agents", "Costs", "Saving money"]
---

Most AI cost estimates go like this: count the user's messages, multiply by the prompt and reply size, apply the price per token. For a plain chatbot that is roughly right. For an agent that calls tools, reads files or searches documents, it can be wrong by a factor of 30 or more.

Here is where the extra tokens come from, with numbers worked out on current prices (December 14, 2026). We explain chatbot costs in [How much does an AI chatbot cost to run?](/blog/ai-chatbot-cost/); this article is about what changes once an AI starts taking several steps on its own.

## Three things the simple estimate misses

**1. The whole conversation is sent again every turn.** Models don't remember anything between requests. To answer the fifth message, the app sends the instructions plus the first four messages and replies again. A 10-message chat sends its opening instructions ten times.

**2. Every tool call is another full request.** When an agent searches, reads a file or calls an API, the model writes the tool call, the app runs it, and the result goes back to the model in a new request. That request carries everything that came before. Five tool calls in one turn means six model requests, each one longer than the last.

**3. Tool definitions and tool results are big.** Describing a set of tools to the model can take thousands of tokens, and that text goes out with every request. Results are often larger still: a search result or a file can be thousands of tokens, and it stays in the history for the rest of the conversation.

Failed calls that get retried add a few percent more.

## Four workloads, priced properly

We priced four common setups on [Claude Sonnet 5.5](/models/anthropic/claude-sonnet-5-5/). [GPT-6.2 sol](/models/openai/gpt-6.2-sol/) has the same list prices, so its numbers are identical. "Simple estimate" counts one request per user message, with nothing resent.

| Workload | Conversations a day | Model requests per conversation | Simple estimate | Real cost, with caching | Real cost, no caching |
|---|---|---|---|---|---|
| Support chatbot (6 messages) | 300 | 6 | $247/mo | $132/mo | $305/mo |
| Chat with your documents (5 questions, 1 search each) | 200 | 10 | $125/mo | $344/mo | $1,077/mo |
| Tool-using agent (4 tasks, 5 tool calls each) | 100 | 25 | $86/mo | $461/mo | $2,878/mo |
| Coding agent (8 steps, 6 tool calls each) | 40 | 59 | $137/mo | $1,256/mo | $12,482/mo |

The simple chatbot comes in *under* the estimate once caching is on, because its long fixed instructions are billed at the cached rate. Everything with tools goes the other way:

- The **document chat** costs about **2.7×** the estimate with caching, and about 8.6× without.
- The **tool-using agent** costs about **5.4×**, and about 33× without.
- The **coding agent** costs about **9×**, and about 91× without. Without caching it would be over $12,000 a month for 40 sessions a day.

## Caching does most of the work

Look at the last two columns. Prompt caching bills text the model has already seen at a fraction of the normal input price: 95% off on Claude Sonnet 5.5. In an agent, most of every request is already-seen text: instructions, tool definitions and earlier steps. Caching it cuts the tool-using agent from $2,878 to $461 a month, and the coding agent from $12,482 to $1,256.

Discounts vary a lot by model. On [DeepSeek Flash](/models/deepseek/deepseek-flash/), the same tool-using agent costs **$429 a month without caching and $18 with it**. On [Claude Haiku 5.5](/models/anthropic/claude-haiku-5-5/) it costs $144 without and $30 with. Check that your model has a cached-input price, and that your code or framework actually turns caching on.

## Five more ways to cut an agent's bill

1. **Trim tool results before sending them back.** Return the 20 relevant lines of a file, not all 2,000. This is often the biggest saving after caching.
2. **Only describe the tools the current step needs.** Thirty tool definitions on every request is expensive padding.
3. **Cap the number of steps.** Set a limit on tool calls per task so a confused agent can't loop for 50 steps.
4. **Summarize long histories.** After a few turns, replace the early conversation with a short summary.
5. **Use a cheaper model for simple steps.** Routing, extracting fields and formatting rarely need a flagship model.

## Price your own agent

Every number above comes from our free [AI agent cost calculator](/agent-cost/). Pick a preset or enter your own instructions size, tool calls and result sizes. It shows the real monthly cost on any model, how much of it is history being resent, and the same workload across popular models. For a quick check of a simpler setup, the [main calculator](/) and [5 ways to cut your AI API bill](/blog/cut-ai-api-costs/) are good next steps.
