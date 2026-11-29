Your problem is much narrower than "understand Twitter." You're doing **structured entity extraction + ranking + abstention** on <1 KB of text. That changes the economics dramatically.

Looking at your failure corpus, I would estimate:

* **60–75%** of errors are fixable with better deterministic ranking + quote-tweet handling.
* **20–30%** require semantic understanding ("this is a disclaimer", "this quoted launch is the actual signal").
* **<10%** require a genuinely capable LLM.

I would **not** put a large LLM in the hot path.

---

# Executive recommendation

## Primary architecture

```
Tweet
    │
    ▼
Deterministic extraction
(regex + phrase mining + stoplists + quote expansion)
    │
    ▼
Candidate ranking
(rule model + lightweight classifier)
    │
confidence > threshold?
    │
 ├── yes → Dex search
 │
 └── no
      ▼
Small structured LLM
(JSON only)
      │
      ▼
Dex pair resolver
```

This is how many production information-extraction systems are built.

Not because LLMs are bad.

Because **90% of requests are easy.**

---

# Biggest issue isn't extraction

The failures are mostly caused by **candidate ordering**.

Example:

```
"NFA"

quoted tweet:

SparkleWare
CA:
...
```

Current system:

```
alphabetically first stem

↓

NFA

↓

Dex search

↓

wrong token
```

No model can rescue that after you've already thrown away the better candidates.

Instead:

```
extract ALL candidates

↓

score

↓

search top 3

↓

pair ranking
```

That alone probably fixes half the corpus.

---

# What I'd change before adding ML

Current:

```
extract

↓

sort alphabetically

↓

search first
```

Instead:

```
extract

↓

candidate scoring

↓

top-K search

↓

pair scoring

↓

best result
```

Huge difference.

---

# Deterministic scoring

Every candidate gets additive features.

Example

| Feature                | Weight |
| ---------------------- | ------ |
| cashtag                | +5     |
| quoted launch title    | +5     |
| explicit CA nearby     | +6     |
| appears in quote tweet | +4     |
| repeated twice         | +2     |
| Title Case             | +2     |
| ALL CAPS               | +1     |
| stopword               | -10    |
| disclaimer             | -8     |
| BTC/ETH/SOL            | -7     |
| common English word    | -8     |
| company name           | -4     |
| macro asset            | -5     |

Then search top 3.

Not one.

---

# Why your failures happen

## "and"

Should score

```
stopword
-10

never searched
```

---

## BTC

Should score

```
macro asset
-7

launch intent low

discard
```

---

## NFA

```
disclaimer

-8

discard
```

---

## B20

Should lose to

```
Meme Rush

phrase

launch announcement

higher score
```

---

## Apple

```
public company

negative prior

Broadcom

headline subject

wins
```

---

None of those require GPT-5-level reasoning.

---

# When ML becomes useful

Exactly one thing:

Understanding context.

Example

```
"NFA"

quote

SparkleWare launches on Virtuals

CA:
...
```

Rules can do this.

But a small LLM is much cleaner.

---

# Best open-weight models

For this task, I would rank:

| Rank | Model             | Why                                    |
| ---- | ----------------- | -------------------------------------- |
| 1    | Qwen3 4B Instruct | Excellent structured extraction, cheap |
| 2    | Qwen3 8B Instruct | Better reasoning, still fast           |
| 3    | Mistral Small 3.x | Strong JSON compliance                 |
| 4    | Llama 3.3 8B      | Good fallback                          |
| 5    | Phi-4 Mini        | Fast CPU inference                     |

I would not deploy a 70B model.

Completely unnecessary.

---

# Self-host recommendation

If self-hosting:

```
Qwen3-4B
GGUF
llama.cpp

JSON mode
```

CPU:

acceptable

GPU:

excellent

Tweets are tiny.

Inference is very fast.

---

# Remote APIs I'd actually consider

## 1. OpenAI GPT-5 nano

Pros

* excellent JSON
* excellent extraction
* inexpensive
* low latency

Good default escalation tier.

---

## 2. Gemini Flash

Very good

Fast

Cheap

Strong structured extraction.

---

## 3. Together AI

Run

* Qwen
* Llama
* Mistral

without hosting.

Very good economics.

---

## 4. Fireworks AI

Excellent for

Qwen

Llama

fast inference.

---

## 5. Groq

Great latency.

Especially for

Llama

Qwen

Mistral.

One of the fastest inference providers.

---

## 6. Cerebras

Ridiculously low latency.

Useful if milliseconds matter.

---

## 7. OpenRouter

Good abstraction layer.

Would not make it my primary provider.

Good fallback.

---

# Providers I would avoid

Not because quality is poor.

Because economics don't fit.

Large frontier models:

* Claude Opus
* GPT-5 full
* Gemini Pro

They're overkill.

You're extracting entities.

Not writing research papers.

---

# NER recommendations

This is where I think people overestimate LLMs.

I'd absolutely use NER first.

Strong options:

## GLiNER

Probably my favorite.

Reasons:

* label-free
* fast
* works on short text
* easy fine-tuning

---

## spaCy

Great for

pipeline

tokenization

phrase matcher

custom entity ruler

Very mature.

---

## UniversalNER

Good.

Especially if you later expand chains beyond Solana.

---

## Flair

Still useful.

Less exciting today.

---

# My stack

```
spaCy

+

GLiNER

+

phrase matcher

+

custom stoplists
```

Then only call an LLM if confidence is low.

---

# Quote tweets

This is where LLMs shine.

Input

```
anchor

quote

metadata
```

Prompt

```
Return JSON only.

Rank candidate token names.

Ignore disclaimers.

Ignore macro assets.

Prefer launch announcements.

Return confidence.
```

This is a tiny prompt.

Very cheap.

---

# Pair disambiguation

I do NOT think ML is needed.

I'd score pairs using

```
exact symbol

+

exact name

+

liquidity

+

pair age

+

volume

+

FDV

+

chain match

+

launchpad prior

+

verified socials

+

CA present
```

ML adds very little here.

Wrong stem dominates error.

Correct stem almost always yields correct pair after heuristic ranking.

---

# Recommended cascade

```
Regex

↓

Phrase extraction

↓

GLiNER

↓

merge candidates

↓

rule scoring

↓

confidence

↓

high?

↓

Dex

↓

done
```

Only if

```
confidence <0.65

OR

multiple candidates within 0.15

OR

quoted tweet exists

OR

launch intent unclear

↓

LLM
```

That should keep LLM usage around

5–15%

of tweets.

---

# Realistic costs

Assume

1000 tweets/day

average

350 input tokens

100 output tokens

≈450 tokens/request.

## Pure deterministic

Essentially free.

CPU only.

<$0.05/day electricity.

---

## GLiNER self-host

Also essentially free.

One CPU instance handles this comfortably.

Amortized well under **$0.10 per 1,000 tweets**.

---

## LLM escalation

If only 10% of tweets escalate:

100 requests

≈45k tokens

Modern "mini"/"nano" APIs cost only a small fraction of a dollar.

Rough estimate:

**$0.05–0.30 per 1,000 original tweets**, depending on provider and caching.

---

## Every tweet through an LLM

Still not catastrophic because tweets are tiny, but unnecessary.

Expect roughly

$0.50–2.50 per 1,000 tweets

depending on provider/model.

No accuracy justification for that.

---

# Provider shortlist

| Provider     | Model                           | Strength                          | Typical p50 latency | Best use                  | Would I use?                  |
| ------------ | ------------------------------- | --------------------------------- | ------------------- | ------------------------- | ----------------------------- |
| OpenAI       | GPT-5 nano                      | Excellent JSON extraction         | ~300–700 ms         | Ambiguous cases           | **Yes (primary managed API)** |
| Google       | Gemini 2.5 Flash                | Fast, inexpensive, good reasoning | ~300–800 ms         | Escalation tier           | **Yes**                       |
| Groq         | Qwen/Llama/Mistral endpoints    | Extremely low latency             | ~100–300 ms         | High-throughput inference | **Yes**                       |
| Fireworks AI | Qwen3 4B/8B, Llama              | Fast open-model hosting           | ~150–500 ms         | Open-weight production    | **Yes**                       |
| Together AI  | Qwen3, Mistral, Llama           | Broad model catalog, good value   | ~250–700 ms         | Flexible deployment       | **Yes**                       |
| Cerebras     | Llama/Qwen (supported variants) | Ultra-low latency                 | ~100–300 ms         | Latency-sensitive bursts  | **Conditional**               |
| OpenRouter   | Multiple vendors                | Fallback routing                  | Varies              | Redundancy                | **Fallback only**             |

---

# Final recommendation

I would **not** solve this by "adding AI."

I would solve it by improving the ranking pipeline:

1. Expand quote-tweet text before extraction.
2. Extract **all** candidate entities (not just cashtags).
3. Score candidates with deterministic features and strong negative priors (stopwords, disclaimers, macro assets, common English words).
4. Search the **top 3–5** candidates against DexScreener rather than only the alphabetically first.
5. Rank returned pairs using liquidity, recency, exact name/symbol match, launchpad affinity, and chain-specific heuristics.
6. Escalate only low-confidence or ambiguous cases (roughly 5–15% of tweets) to a small structured-extraction model.
7. Run any ML tier in **shadow mode** first and promote it only after replay on historical failures demonstrates a measurable precision improvement without materially reducing recall.

If I were building DegenScope today, my stack would be:

* **Hot path:** Regex + spaCy + phrase matcher + GLiNER + deterministic scorer.
* **Managed ML escalation:** GPT-5 nano or Gemini 2.5 Flash (JSON-only extraction), with Groq- or Fireworks-hosted Qwen3 4B/8B as an open-weight alternative.
* **Pair resolution:** Pure heuristic ranking; no ML unless future evidence shows pair selection—not candidate extraction—is the dominant source of errors.

That architecture offers the best balance of precision, latency, operational simplicity, and cost for a workload of **500–2,000 tweets/day**, while preserving your requirement that ingest never depends on an AI service being available.
