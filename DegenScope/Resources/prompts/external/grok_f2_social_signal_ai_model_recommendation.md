# AI/ML Model Recommendation for Crypto Social Signal Extraction

> **Audience:** Grok on Twitter/X (no codebase access). Copy-paste this entire document into a new Grok thread. Optionally attach screenshots of bad Telegram alerts.

---

## Context (no codebase — product description only)

We run **DegenScope**, a Solana-focused crypto alerting system. We ingest tweets from KOL accounts and launchpad monitors via a webhook pipeline. A subsystem called the **social substrate** stores recent tweets (1-hour TTL) and tries to answer:

> "Which token is this tweet actually about?" — fast enough to alert **before** the 5-minute gainer lane, with high precision for **memecoins / shitcoins / small alts** (roughly sub-$50M market cap launchpad tokens), NOT macro BTC/ETH or large-cap news noise.

## What We Want to Achieve

From a single tweet (often a retweet or quote-tweet), we need to:

1. **Rank candidate token signals** in the text — cashtags (`$PEPE`), launch names (`sparkleware`), phrases (`Meme Rush`), quoted launch announcements, and occasional explicit CAs
2. **Suppress noise** — common words, news tickers, disclaimers (`NFA`, `DYOR`), macro assets (`BTC`), parts of speech (and, the, very), and substring false matches (`B20` vs the meaningful phrase)
3. **Resolve to a live DEX pair** on Solana launchpads (pump.fun-style mints) using public search (DexScreener/GeckoTerminal) — picking the right pair when many exist
4. **Prefer quoted-tweet context** when the anchor tweet is thin (e.g. influencer adds "NFA" but quotes a project launch tweet with the real name and CA)

**Latency budget:** ingest-to-alert ideally under **30–60 seconds** for the forward path; must not block webhook response (async enrichment OK).

**Cost budget:** cents per thousand tweets, not dollars. We process hundreds to low thousands of tweets per day. Heavy multi-second LLM calls per tweet are likely too expensive unless batched or used as a rare escalation tier.

## Current Approach (deterministic, no ML on hot path today)

- Regex cashtag extraction (`$TICKER`)
- ALL-CAPS word extraction (3–10 chars) — **noisy** (picks `NFA`, `AND`, `BTC`)
- Title-case name extraction from quoted tweets
- Take **first alphabetically sorted stem** → search DexScreener with that one word → pick highest-liquidity exact symbol/name match

This is fast and cheap but produces bad alerts (see real failures below).

## Real Failure Examples We Need ML/Heuristics to Fix

1. **Stem `and`** — CGTN Europe macro news tweet; alerted a random pump mint (`8QaRJ3NgCVPrcnpo2WafmbjCHQqKNC99Nv3TkSLhpump`). The word "and" is not the token. Matching tweet: `https://x.com/CGTNEurope/status/2074800309944144222`

2. **Stem `btc`** — Astronomer tweet about macro Bitcoin; alerted a pump.fun token literally named "bitcoin" (`9s2q5FpJudKVDtRasgzkLoBBsJiP5v77DZ5KDXCspump`). We want memecoin launches, not macro replicas. Matching tweet: `https://x.com/astronomer_zero/status/2074803664087335293`

3. **Stem `b20`** — BinanceWallet tweet mentions "Meme Rush" as the meaningful launch phrase; we matched `b20` substring instead (`7CGHmsYkS9vVWZCWS7NATgM27DxFb6GvncCcMFrDpump`). Matching tweet: `https://x.com/BinanceWallet/status/2074799180925862195`

4. **Stem `apple`** — CGTN headline about Broadcom; we matched `apple` instead of `BROADCOM` (`H33XL6HHDReCVRgSApZpsXM7Hy7JGyLztRJaGxjapump`). Matching tweet: `https://x.com/CGTNEurope/status/2074796145386147910`

5. **Stem `nfa`** — Influencer disclaimer "NFA" on a quote-tweet (`92s4n9uWYYWYcSZiGxfTyGp7EaAnxdZMSUdj7MZLpump`); the **quoted** [sparkleware launch tweet](https://x.com/sparklewarefun/status/2074757962854490157) was the actionable signal (project name + EVM CA on Virtuals). Anchor tweet: `https://x.com/Cgo_d188/status/2074796066839699644`

**Key insight from operators:** pasting the **full tweet text** into DexScreener search often finds the right pair better than searching a single extracted word.

## Constraints for Any AI/ML Addition

- Must be **optional tier** — deterministic path remains fallback; Redis/SQLite outage or model timeout must not drop ingest
- **No open-ended narrative prediction** ("this tweet will pump") — only structured extraction: ranked entity list, launch intent score, abstain
- Deployment may be **self-hosted** (CPU/small GPU) **or remote hosted API** — we want the best fit for latency × cost × accuracy, not a single deployment religion
- Remote providers are in scope: managed inference APIs (e.g. fast small-model hosts, serverless GPU, major cloud model APIs) when they beat self-hosting on ops or unit economics at our volume
- Short context windows OK (tweets are &lt;500 chars + quoted tweet)
- Output should be **structured JSON** (candidate stems with scores, launch_intent, noise_class) not free-form prose
- We already receive tweet text via webhook + syndication CDN — **live Twitter search inside the model is not required** for the hot path; rank solutions on extraction quality and price, not platform lock-in

Example desired output shape:

```json
{
  "candidates": [
    {"stem": "sparkleware", "score": 0.92, "source": "quoted_name"},
    {"stem": "nfa", "score": 0.05, "source": "ticker", "noise_class": "disclaimer"}
  ],
  "launch_intent": 0.88,
  "noise_class": "launch",
  "abstain": false,
  "reason_codes": ["quoted_launch_context"]
}
```

## Objectivity requirement (read before answering)

You are being asked on Grok/X, which has strong **native Twitter/X context**. That is useful background for your analysis, but **do not default to recommending Grok, xAI, or "use me in the loop"** unless it objectively wins on our criteria below.

Please:

- Compare **at least three non-xAI options** (open-weight self-host **and** remote API providers) alongside any xAI/Grok option
- State **trade-offs explicitly** — where Grok's Twitter adjacency helps vs where a cheap structured-extraction API or local NER is sufficient
- Recommend a **primary** and **fallback** stack, not a single vendor pitch
- If the best answer is **no ML** (deterministic + rules only), say so and explain what % of our failure cases that likely fixes

We will paste your answer into an engineering prompt; we need vendor-neutral technical judgment.

## Questions for You (Grok)

1. What **specific models and hosting options** (2025–2026) are best for this task given speed + cost?
   - **Self-hosted:** small open models (Qwen, Llama, Mistral, Phi), distilled NER, embedding rerankers
   - **Remote hosted APIs:** cost-effective inference providers suited to high-volume short JSON extraction (e.g. fast small-model APIs, serverless GPU hosts, hyperscaler mini models — name concrete services and model slugs)
   - Rank by **latency × cost × accuracy** for short social text entity ranking at **500–2,000 tweets/day**

2. Is **NER + keyword ranking** without a full LLM sufficient for cashtag/launch-phrase extraction, or do we need generative models for quote-tweet context?

3. Recommended **cascade architecture**: regex first → small classifier → remote LLM only on ambiguous cases — what thresholds/industry patterns do crypto alert/trading pipelines use?

4. Any **open-source** pipelines (spaCy, GLiNER, UniversalNER, etc.) that handle crypto cashtags and disclaimer filtering well? When should we host these ourselves vs buy a managed API?

5. For **pair disambiguation** (many DexScreener hits), is ML needed or are liquidity + recency + market-cap gates enough once stems are correct?

6. What is a realistic **cost per 1,000 tweets** for your **top primary recommendation** and your **cheapest acceptable fallback** at our volume? Break down API list price vs self-hosted amortized cost if both are viable.

7. **Provider shortlist:** Give a comparison table (5–8 rows max) of concrete remote providers + model IDs we could call from Python (`httpx`) with estimated p50 latency and $/1M tokens or $/1k requests. Include who you would **not** use and why.

Please be concrete: model names, provider names, approximate latency, and when NOT to use AI (pure deterministic is better).

## What We Will Do With Your Answer

Your response will be pasted into our codebase agent prompt ([`18_f2_cashtag_live_pair_social_early_entry_hardening.md`](../production_integrity_remediation/18_f2_cashtag_live_pair_social_early_entry_hardening.md)) under **Optional ML Shadow Tier Contract** — only if deterministic heuristics alone cannot fix the failure corpus. We will not add ML to the hot path without a shadow replay proving improved precision.
