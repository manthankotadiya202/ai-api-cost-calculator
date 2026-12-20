---
title: "OpenAI shuts down TTS-1 and GPT-4o mini TTS on January 6, 2027: what replaces them"
description: "OpenAI's text-to-speech models stop working on January 6. The named replacement doesn't run on the Speech endpoint and its audio output costs 67% more per token. Here's what changes, and the January 20 audio shutdowns that follow."
date: "2026-12-20"
type: news
cover: /blog/openai-tts-1-shutdown-january-2027-cover.png
ai: true
tags: ["OpenAI", "Model shutdowns", "Price changes"]
sources:
  - title: "Deprecations"
    url: "https://developers.openai.com/api/docs/deprecations"
    publisher: "OpenAI"
  - title: "Text to speech guide"
    url: "https://developers.openai.com/api/docs/guides/text-to-speech"
    publisher: "OpenAI"
  - title: "GPT-Realtime-2.1 mini model page"
    url: "https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini"
    publisher: "OpenAI"
  - title: "Managing Realtime costs"
    url: "https://developers.openai.com/docs/guides/realtime-costs"
    publisher: "OpenAI"
  - title: "API pricing"
    url: "https://developers.openai.com/api/docs/pricing"
    publisher: "OpenAI"
---

If your app turns text into speech with OpenAI, it has about two weeks left on its current model. On **January 6, 2027**, OpenAI shuts down `tts-1`, `tts-1-hd` and every `gpt-4o-mini-tts` snapshot. Requests to them will fail from that day.

## What OpenAI recommends

OpenAI's [deprecations page](https://developers.openai.com/api/docs/deprecations) names **`gpt-realtime-2.1-mini`** as the replacement for all three. This is not a simple model swap. OpenAI's [text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech) says the new model isn't supported on the `/v1/audio/speech` endpoint, so you need to move that code to the **Realtime API**.

Voices change too. The guide advises anyone using the `fable`, `nova` or `onyx` voices to pick a different voice before migrating.

## What it costs

Per million tokens, from OpenAI's [pricing page](https://developers.openai.com/api/docs/pricing) (checked December 20, 2026):

| | GPT-4o mini TTS | GPT-Realtime-2.1 mini | Change |
|---|---|---|---|
| Text input | $0.60 | $0.60 | none |
| Audio output | $12.00 | $20.00 | +67% |

So an app that produces 10 million audio tokens a month goes from **$120 to $200** for the audio, before any input costs.

OpenAI's [Realtime cost guide](https://developers.openai.com/docs/guides/realtime-costs) says model audio uses 1 token per 50 milliseconds, or 1,200 tokens a minute. At $20 per million, a minute of generated speech on `gpt-realtime-2.1-mini` costs about **$0.024**.

`tts-1` ($15 per million characters) and `tts-1-hd` ($30 per million characters) are billed by the character, not the token. OpenAI doesn't publish a conversion, so the fairest test is to run a week of your real text through the new model and read the bill.

## More audio shutdowns on January 20

Two weeks later, on **January 20, 2027**, OpenAI also shuts down its older realtime and audio models:

| Model | Replacement | Price change per 1M tokens |
|---|---|---|
| `gpt-realtime`, `gpt-4o-realtime` | `gpt-realtime-2.1` | Text output $16 → $24; audio unchanged ($32 in, $64 out) |
| `gpt-realtime-mini`, `gpt-4o-mini-realtime` | `gpt-realtime-2.1-mini` | Same prices |
| `gpt-audio`, `gpt-4o-audio` | `gpt-audio-1.5` | Same prices |
| `gpt-audio-mini`, `gpt-4o-mini-audio` | `gpt-audio-1.5` | Audio $10 / $20 → $32 / $64; text $0.60 / $2.40 → $2.50 / $10 |

The last row is the big one: moving from `gpt-audio-mini` to OpenAI's suggested replacement costs about **3.2 times as much** per audio token. `gpt-realtime-2.1-mini` has the same prices as `gpt-audio-mini`, so if your use case fits the Realtime API, it's worth testing before you accept the higher rate.

## What to do now

1. Search your code for `tts-1`, `gpt-4o-mini-tts`, `gpt-realtime`, `gpt-audio` and the `/v1/audio/speech` endpoint.
2. Move speech generation to the Realtime API and test your voices, since some are going away.
3. Measure the real cost on a sample of your own traffic before January 6.

Our [model shutdown checker](/model-shutdowns/) lists every OpenAI model ending soon, and you can compare current prices on the [OpenAI provider page](/providers/openai/). For text models, the [GPT-4o and GPT-4.1 shutdown on January 14](/blog/gpt-4o-gpt-4-1-api-shutdown-january-2027/) is the next deadline to plan for.
