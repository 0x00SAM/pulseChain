# F2 Cashtag Live Pair — Pipeline Design, Research Synthesis, and Production Hardening

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `social_substrate_f2_pipeline_design_01`
- **Priority:** P0
- **Sibling prompt:** [`16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md`](16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md) — Prompt 16 substrate (shipped)
- **Depends on:** Prompt 16 social substrate (shipped): working-set ingest, F1/F2/F3 forward paths, local-first search, armed watch, reverse lookup
- **Sibling constraint:** Must not regress Prompt 15 catalyst corroboration (`min_anchor_engagement: 77`, `passes_corroboration_gate`)
- **Primary output:** End-to-end production-grade F2 pipeline (`SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT`) — research synthesis, spike-backed architecture, then defensible stem ranking, pair selection, abstain rules, and acceptance tests
- **Allowed production change:** `src/degenscope_v2/social/` (stem ranking, forward_paths, substrate_service), `catalyst/cluster_enumerator.py` (search query strategy only if justified), `core/config.py`, `config/config.yaml`, focused tests under `tests/` and spikes under `playground/tests/` → `playground/out/`
- **Out of scope:** Rewriting catalyst cluster fire logic; global untiered outbound Twitter search; internal trade execution
- **Owner constraint:** Groq free-tier account exists; use `GROQ_API_KEY` from `.env` for bounded spikes only — never commit secrets

## Phased Execution Mandate

Execute in order. Do **not** edit `src/` until Phase 0 synthesis is delivered in chat and Phase 1 spike artifacts are reviewable.

| Phase | Goal | Location |
|-------|------|----------|
| **Phase 0** | Research synthesis + architecture design (ADR) | Task completion **chat** only |
| **Phase 1** | Spike validation — Dex query strategies, Groq shadow, metas/macro priors | `playground/tests/f2_hardening/` → `playground/out/f2_hardening/` |
| **Phase 2** | Production promotion | `src/`, `config/`, `tests/` per allowed-change list |

## Research Corpus — Required Pre-reads

Read **before** Phase 0 synthesis or any production edits. These are mandatory inputs, not optional references.

| Artifact | Path | Agent use |
|----------|------|-----------|
| Original question | [`../external/grok_f2_social_signal_ai_model_recommendation.md`](../external/grok_f2_social_signal_ai_model_recommendation.md) | Problem framing |
| ChatGPT | [`../external/ChatGPT_response.md`](../external/ChatGPT_response.md) | Groq + deterministic-first; ~60–75% fixable without LLM |
| Claude | [`../external/Claude_response.md`](../external/Claude_response.md) | All 5 failures fixable by rules; Groq primary for ~20–25% escalation |
| Gemini | [`../external/Gemini_response.md`](../external/Gemini_response.md) | 3-tier cascade; Groq Llama 3.1 8B cost baseline |
| Grok | [`../external/Grok_response.md`](../external/Grok_response.md) | GLiNER + Groq; objective non-self-preferential |
| Groq docs (local snapshots) | [`../external/QROQ/`](../external/QROQ/) | Rate limits, production checklist, chat API, batch, prompting, billing |

**Phase 0 deliverable — Research Synthesis Matrix** (in task completion chat):

- Row per theme: deterministic-first, escalation %, primary provider, NER vs LLM, pair disambiguation, cost
- Column per source: ChatGPT / Claude / Gemini / Grok
- **Locked decision** column with rationale — must cite spike evidence, not vote-count alone

**Phase 0 deliverable — Architecture Decision Record (ADR):**

- Tier boundaries (deterministic vs Groq escalation)
- Thresholds, abstain reason codes, config keys
- Mermaid end-to-end diagram including Dex + optional Groq + alert dedupe
- Explicit **defer** list (e.g. GLiNER self-host) unless spike proves needed after deterministic + Groq shadow

## Cross-Model Consensus — Design Defaults

All four model responses converge on the architecture below. **Challenge this consensus** if Phase 1 spike evidence on F2-FAIL-01…06 disagrees.

```mermaid
flowchart TD
    webhook[Tweet ingest] --> tier0[Tier0 deterministic]
    tier0 --> candidates[Multi-candidate extract + rank]
    candidates --> dexSearch[Dex search top N stems or full-text]
    dexSearch --> pairRank[Heuristic pair gates]
    pairRank --> alert[F2 alert or abstain]
    candidates -->|low confidence or quote-heavy| tierML[Tier ML escalation async]
    tierML -->|Groq JSON schema| candidates
    tierML -->|timeout or error| tier0
```

**Non-negotiable design defaults:**

- Do **not** put frontier LLM on hot path; do **not** block webhook ingest on ML
- Fix ordering/ranking before ML (~60–80% of failure corpus per research)
- **Groq** ([groq.com](https://groq.com/)) as preferred managed escalation — validate org limits via [`../external/QROQ/groq_API_rate-limits.md`](../external/QROQ/groq_API_rate-limits.md) (`llama-3.1-8b-instant`: 30 RPM / 6K TPM on free tier)
- **Pair disambiguation:** liquidity + recency + MC ceiling + launchpad suffix — **not LLM**
- **Shadow mode** before enabling ML in config
- **Scoring priority:** cashtag > quoted launch > entities > ALL-CAPS; negative priors for stopword/disclaimer/macro

## Business Context — Why Social Substrate Exists

DegenScope ingests TwitterFetcher webhooks but historically stored social evidence in a write-heavy, read-never shape. Outbound Twitter search returned ~0 rows in soak. The **social substrate** (Prompt 16) is a **1-hour TTL tweet working-set** indexed by normalized stems, CAs, and authors. It powers four lanes:

| Lane | Intent | Direction |
|------|--------|-----------|
| **Local-first search** | Skip expensive outbound search when we already have evidence | Store → catalyst/scopedex |
| **F3 armed watch** | Pre-mint early entry when a notable tweet names a stem before a token exists | Tweet → arm → mint tick |
| **Reverse lookup** | Movement-anchored join: token moves → which recent tweet named it | Movement → store |
| **F1/F2 forward early entry** | Tweet carries actionable identity (CA or cashtag) → alert before movement confirms | Tweet → pair resolution → alert |

**Product focus:** Solana **launchpad memecoins / shitcoins / small alts** — not macro assets (BTC/ETH), not large-cap replicas, not news-ticker noise. Alerts should surface tokens an operator would actually trade, with **high precision** and acceptable recall.

**F2 specifically** (`Cashtag live pair — social early entry`) is the path when a tweet has **no validated launchpad CA** but has cashtag/name stems. It should resolve stem → live launchpad pair → Telegram alert with **Matching Known Tweets** URLs.

Acceptance fixture from Prompt 16: Gordo (`2074584901739761794`) — F3/reverse path, not F2. F2 needs its own regression corpus from **production misses** (below).

## Current F2 Pipeline (repo-verified)

```mermaid
flowchart TD
    webhook[TwitterFetcher webhook] --> ingest[substrate_service.merge_upsert_from_webhook]
    ingest --> stems[extract_stems_merge_only + parsed cashtags/tickers]
    stems --> store[(social_tweet_working_set TTL 1h)]
    ingest --> eval[_evaluate_forward_paths]
    eval --> f2gate{forward_f2_enabled AND no CA AND name_stems AND http client}
    f2gate --> pickStem["stem = name_stems[0] (alphabetically first)"]
    pickStem --> search[enumerate_cluster http stem solana]
    search --> dex[DexScreener + GeckoTerminal search API]
    dex --> disambig[evaluate_f2_cashtag_live_pair]
    disambig --> pickPair["exact symbol/name match; max liquidity + recency"]
    pickPair --> alert[SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT]
```

**Key implementation anchors (read before editing):**

- Stem extraction: [`src/degenscope_v2/social/stem_extract.py`](../../../src/degenscope_v2/social/stem_extract.py) — cashtags, `entities.symbols`, title-case quoted words; min length 4 for merge_only path
- Additional stems: [`src/degenscope_v2/social/twitterfetcher_adapter.py`](../../../src/degenscope_v2/social/twitterfetcher_adapter.py) — `_TICKER_RE` ALL-CAPS words (min 3 chars) merged into `name_stems`
- Stem storage order: [`src/degenscope_v2/social/substrate_service.py`](../../../src/degenscope_v2/social/substrate_service.py) — `name_stems=tuple(sorted(name_stems))`; F2 uses **`name_stems[0]` only**
- F2 evaluation: [`src/degenscope_v2/social/forward_paths.py`](../../../src/degenscope_v2/social/forward_paths.py) — `_pick_live_pair` exact stem match on symbol/name; highest liquidity wins
- Pair universe: [`src/degenscope_v2/catalyst/cluster_enumerator.py`](../../../src/degenscope_v2/catalyst/cluster_enumerator.py) — `enumerate_cluster(http, single_stem_query)`
- Blocklist today: `common_word_stem_blocklist` (btc/eth/sol) applies to **armed watch only**, not F2
- Spike policy: [`playground/out/social_substrate_bakeoff_v2/production_stack_decision.json`](../../../playground/out/social_substrate_bakeoff_v2/production_stack_decision.json) — F2 = cashtag_stem + liquidity_recency_pick; classifier/semantic = defer/shadow

## Observed Production Failures (must reproduce in spike/fixture corpus)

These are real Telegram alerts from dev soak. Each row is a **false or weak F2 fire** the hardened pipeline must abstain on or replace with a better candidate.

| Failure id | Symptom | Alerted stem | Alerted CA (example) | Matching tweet (example) | Likely root cause | Better signal in same tweet |
|------------|---------|--------------|----------------------|--------------------------|-------------------|----------------------------|
| F2-FAIL-01 | News/common word | `and` | `8QaRJ3NgCVPrcnpo2WafmbjCHQqKNC99Nv3TkSLhpump` | `https://x.com/CGTNEurope/status/2074800309944144222` | ALL-CAPS `_TICKER_RE` or substring match; first sorted stem | Other nouns/phrases in CGTN Europe macro news text |
| F2-FAIL-02 | Macro replica | `btc` | `9s2q5FpJudKVDtRasgzkLoBBsJiP5v77DZ5KDXCspump` | `https://x.com/astronomer_zero/status/2074803664087335293` | Blocklist not applied to F2; Dex search returns `bitcoin`-named pump mint | Tweet is about macro BTC, not a memecoin launch |
| F2-FAIL-03 | Substring cashtag | `b20` | `7CGHmsYkS9vVWZCWS7NATgM27DxFb6GvncCcMFrDpump` | `https://x.com/BinanceWallet/status/2074799180925862195` | `$B20` or fragment match beats phrase `Meme Rush` | Phrase/cashtag `Meme Rush` is the weighty launch signal |
| F2-FAIL-04 | Common noun | `apple` | `H33XL6HHDReCVRgSApZpsXM7Hy7JGyLztRJaGxjapump` | `https://x.com/CGTNEurope/status/2074796145386147910` | Title-case / entity noise vs `BROADCOM` ALL-CAPS ticker | `BROADCOM` is the market-moving headline token |
| F2-FAIL-05 | Crypto disclaimer | `nfa` | `92s4n9uWYYWYcSZiGxfTyGp7EaAnxdZMSUdj7MZLpump` | `https://x.com/Cgo_d188/status/2074796066839699644` | `NFA` matches ALL-CAPS ticker regex (Not Financial Advice) | Quoted tweet [sparkleware launch](https://x.com/sparklewarefun/status/2074757962854490157) has actionable name + EVM CA |
| F2-FAIL-06 | POS noise | adverbs, pronouns, adjectives | (varies) | (varies) | No linguistic filtering; equal weight to all extracted tokens | Cashtags, launch phrases, quoted launch context |

**Operator observation:** Manually searching the **full tweet text** on DexScreener often yields **better pairs** than alerting on the first extracted stem. The current pipeline searches **one stem** via `enumerate_cluster`.

**Duplicate alert:** Same CA `8QaRJ3NgCVPrcnpo2WafmbjCHQqKNC99Nv3TkSLhpump` fired twice for stem `and` from different CGTN tweets — suggests missing per-(tweet, stem, mint) dedupe or cooldown.

## DexScreener and Market-Context Data Plane

**External data coordination:** Owner will help fetch bulk data as needed; agent must spike and document contracts before production promotion.

| Source | Purpose in F2 design | Repo touchpoints |
|--------|----------------------|------------------|
| Search API | Stem / full-text pair universe | [`cluster_enumerator.py`](../../../src/degenscope_v2/catalyst/cluster_enumerator.py) — `GET .../latest/dex/search/?q=` |
| Token endpoint | Mint metadata, MC, liquidity | [`scopedex/client.py`](../../../src/degenscope_v2/scopedex/client.py) — `tokens/{mint}` |
| Token profiles | Social/header enrichment | [`profile_enrich.py`](../../../src/degenscope_v2/scopedex/profile_enrich.py) |
| **Metas** | Narrative themes, knockoff/macro noise priors | [DexScreener Metas docs](https://docs.dexscreener.com/metas) — curated categories ([cat](https://dexscreener.com/metas/cat), [dog](https://dexscreener.com/metas/dog), [degen](https://dexscreener.com/metas/degen), [brainrot](https://dexscreener.com/metas/brainrot), [knockoff-legends](https://dexscreener.com/metas/knockoff-legends), [elon-musk](https://dexscreener.com/metas/elon-musk), [meme-hall-of-fame](https://dexscreener.com/metas/meme-hall-of-fame), etc.) |
| Syndication CDN | Tweet + quoted text fixtures | [Syndication CDN section](#syndication-cdn--fetching-tweet-text-for-spike-fixtures) below |

**Spike tasks:**

1. Probe whether metas are consumable via public API vs scrape vs manual seed JSON — document `unknown-needs-spike` until proven
2. Build optional **macro/knockoff name denylist** or **meta-membership prior** from sampled meta pages (sanitized fixtures in `playground/out/f2_hardening/`)
3. Document rate-limit budget: DexScreener ~300 req/min pairs (per Claude response) vs F2 volume 500–2k tweets/day

## Groq Integration Design Requirements

Reference local docs in [`../external/QROQ/`](../external/QROQ/):

| QROQ doc | Use in F2 design |
|----------|------------------|
| [`groq_API_rate-limits.md`](../external/QROQ/groq_API_rate-limits.md) | **Critical** — free-tier RPM/TPM caps escalation %; math vs 500–2k tweets/day |
| [`qroq_prompting.md`](../external/QROQ/qroq_prompting.md) | temp=0 JSON extraction; system/user schema; 300–600 token primer |
| [`qroq_production-ready-checklist.md`](../external/QROQ/qroq_production-ready-checklist.md) | TTFT P95, error rate, circuit breaker, fail-open to deterministic |
| [`qroq_libraries.md`](../external/QROQ/qroq_libraries.md) | `pip install groq`; OpenAI-compatible; lifecycle-owned client |
| [`qroq_optimizing-latency.md`](../external/QROQ/qroq_optimizing-latency.md) | TTFT scales with input size — keep prompts minimal |
| [`qroq_batch.md`](../external/QROQ/qroq_batch.md) | **Spike/replay only** — label failure corpus; not hot-path ingest |
| [`qroq_billing-faqs.md`](../external/QROQ/qroq_billing-faqs.md) | Upgrade path when free tier exhausted |
| [`qroq_api-reference#chat.md`](../external/QROQ/qroq_api-reference#chat.md) | Model IDs: `llama-3.1-8b-instant`, `meta-llama/llama-4-scout-17b-16e-instruct`, `openai/gpt-oss-20b` |

**Integration contract:**

- OpenAI-compatible client: `base_url=https://api.groq.com/openai/v1`
- Structured JSON output / grammar per [`qroq_prompting.md`](../external/QROQ/qroq_prompting.md)
- Production checklist: TTFT, retries, circuit breaker per [`qroq_production-ready-checklist.md`](../external/QROQ/qroq_production-ready-checklist.md)
- Spike actual org limits before assuming production volume

**New module boundary (design target):** optional `social/f2_signal_extractor.py` or `social/groq_escalation.py` — lifecycle-owned httpx/OpenAI client, never per-webhook client; config-gated `forward_f2_groq_shadow_enabled` / `forward_f2_groq_enabled`.

**Models worth spiking for escalation (structured JSON):**

- `llama-3.1-8b-instant` — cheapest/fastest; Gemini cost baseline
- `meta-llama/llama-4-scout-17b-16e-instruct` — Claude primary pick
- `openai/gpt-oss-20b` — Claude alternate

**Optional guard (not hot path):** `meta-llama/llama-prompt-guard-2-22m` — disclaimer/toxicity pre-filter shadow

## Investigation Mandate (do before coding)

1. **Trace end-to-end** for each failure example: ingest → `name_stems` → F2 stem choice → `enumerate_cluster` query → returned pairs → disambiguation winner → alert payload. Use read-only spikes with redacted tweet JSON fixtures under `playground/out/f2_hardening/`. Hydrate missing text via [Syndication CDN](#syndication-cdn--fetching-tweet-text-for-spike-fixtures) when webhook payloads are incomplete.
2. **Compare query strategies** on the same tweets:
   - Current: single stem (`name_stems[0]`)
   - Alternative A: ranked stem list (try stems in priority order until acceptable pair)
   - Alternative B: full-text / phrase query to DexScreener search (operator manual workflow)
   - Alternative C: quoted-tweet-first when anchor is RT/quote-only
3. **Complete Phase 0 synthesis** from the research corpus — document locked decisions in chat ADR before production edits.
4. **Decide abstain gates** appropriate for memecoin focus:
   - Macro ticker blocklist (extend beyond btc/eth/sol)
   - Disclaimer/stopword stems (`nfa`, `dyor`, `imo`, …)
   - Market-cap ceiling (~$50M) and/or macro-name replica detection (`bitcoin`, `ethereum`, … as name not memecoin pattern)
   - Minimum engagement / author quality for F2 (F3 has gate; F2 currently does not)
   - POS / function-word filtering vs cashtag-priority ranking
5. **Assess optional Groq escalation tier** — ship deterministic fixes first if spike shows ≥80% failure-corpus resolution; Groq is optional async escalation per [Groq Escalation & ML Shadow Tier](#groq-escalation--ml-shadow-tier-contract).

## Proposed Solution Space (agent chooses after spike)

Non-prescriptive options to evaluate:

- **Stem ranking layer** — score stems by source (`$cashtag` > `entities.symbols` > quoted launch text > ALL-CAPS ticker), phrase length, blocklist, engagement context; never use `sorted()[0]` as primary stem
- **Multi-stem search cascade** — try ranked stems until a pair passes eligibility gates
- **Full-text search mode** — bounded DexScreener query from salient phrases (e.g. bigrams around `$`, "live", "launched", "CA:")
- **Quoted-tweet priority** — when anchor is thin RT/quote, rank quoted stems/CA higher (sparkleware/NFA case)
- **Pair eligibility filters** — launchpad suffix gate (exists), max MC, min liquidity, recency window, reject exact macro replica names
- **Alert dedupe** — per tweet_id + resolved mint cooldown
- **Structured abstain reason codes** — log why F2 skipped (`no_eligible_stem`, `macro_blocked`, `mc_too_high`, `pos_noise`, …)

Do **not** re-enable global outbound Twitter search. F2 is DexScreener/Gecko pair resolution only.

## Spike-First Contract

Per [`AGENTS.md`](../../../AGENTS.md):

1. Build `playground/tests/f2_hardening/` replay harness with redacted fixtures for each failure row above
2. Run comparative queries (stem vs full-text vs ranked cascade) → JSON artifacts in `playground/out/f2_hardening/`
3. Lock thresholds from spike before changing production defaults
4. Promote to `src/` only after owner-reviewable evidence and `pipeline_stack_decision.json` is reviewable

## Syndication CDN — fetching tweet text for spike fixtures

When building the F2 failure corpus, webhook payloads may be incomplete (truncated `tweet_detected`, missing quoted body). Use Twitter's **auth-free syndication CDN** to hydrate full anchor + quoted text before replaying stem extraction and Dex search strategies.

### URL pattern

```
https://cdn.syndication.twimg.com/tweet-result?id={tweet_id}&token=0
```

- **`token=0` is required** — other values typically fail.
- **`tweet_id`** is the numeric status id from `https://x.com/{handle}/status/{tweet_id}`.
- Production helper: `build_cdn_syndication_url(tweet_id)` in [`src/degenscope_v2/social/tweet_syndication_client.py`](../../../src/degenscope_v2/social/tweet_syndication_client.py).

**Example (Gordo acceptance anchor):** [https://cdn.syndication.twimg.com/tweet-result?id=2074584901739761794&token=0](https://cdn.syndication.twimg.com/tweet-result?id=2074584901739761794&token=0)

**Failure-corpus examples (extract id from status URL):**

| Failure id | Status URL | Syndication fetch |
|------------|------------|-------------------|
| F2-FAIL-01 | `https://x.com/CGTNEurope/status/2074800309944144222` | `...?id=2074800309944144222&token=0` |
| F2-FAIL-02 | `https://x.com/astronomer_zero/status/2074803664087335293` | `...?id=2074803664087335293&token=0` |
| F2-FAIL-03 | `https://x.com/BinanceWallet/status/2074799180925862195` | `...?id=2074799180925862195&token=0` |
| F2-FAIL-04 | `https://x.com/CGTNEurope/status/2074796145386147910` | `...?id=2074796145386147910&token=0` |
| F2-FAIL-05 anchor | `https://x.com/Cgo_d188/status/2074796066839699644` | `...?id=2074796066839699644&token=0` |
| F2-FAIL-05 quoted | `https://x.com/sparklewarefun/status/2074757962854490157` | `...?id=2074757962854490157&token=0` |

For quote-heavy cases (F2-FAIL-05), fetch **both** anchor and quoted ids when comparing Alternative C (quoted-tweet-first).

### Quick fetch (spike / manual)

```bash
# Replace TWEET_ID; use a browser-like User-Agent
curl -sS \
  -H 'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' \
  -H 'Accept: application/json' \
  'https://cdn.syndication.twimg.com/tweet-result?id=TWEET_ID&token=0' \
  | jq '{id_str, text, entities, favorite_count, conversation_count, quoted_tweet: {id_str, text, entities, user: .quoted_tweet.user.screen_name}}'
```

### Spike harness (reuse production parser)

Prefer the lifecycle-owned client in spikes — do not invent a parallel fetch path in `src/`:

```python
import asyncio
import httpx

from degenscope_v2.social.stem_extract import extract_stems_merge_only
from degenscope_v2.social.tweet_syndication_client import (
    TweetSyndicationClient,
    build_cdn_syndication_url,
    parse_syndication_payload,
)

async def fetch_syndication_payload(tweet_id: str) -> dict:
    async with httpx.AsyncClient() as client:
        syndication = TweetSyndicationClient(client, timeout_seconds=10.0, cooldown_seconds=0.0)
        evidence, err = await syndication.fetch_tweet(tweet_id)
        if err is not None:
            raise RuntimeError(f"{err.stage}: {err.reason}")
        assert evidence is not None
        # Re-fetch raw JSON for stem_extract (expects entities + quoted_tweet shape)
        response = await client.get(
            build_cdn_syndication_url(tweet_id),
            headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"},
            timeout=10.0,
        )
        response.raise_for_status()
        return response.json()

# payload = asyncio.run(fetch_syndication_payload("2074800309944144222"))
# stems = extract_stems_merge_only({
#     "text": payload["text"],
#     "entities": payload.get("entities") or {},
#     "quoted_tweet": payload.get("quoted_tweet"),
# })
```

Run via Poetry: `poetry run python playground/tests/f2_hardening/fetch_fixture.py`

### Payload fields useful for F2 spike replay

| Field | Use |
|-------|-----|
| `text` | Full anchor body (Dex full-text search, phrase extraction) |
| `entities.symbols[]` | Cashtags with indices (`text` key per symbol) |
| `quoted_tweet.text` | Quoted launch context (sparkleware, Gordo quoted name) |
| `quoted_tweet.entities` | Quoted cashtags / media |
| `user.screen_name` | Matching Known Tweets URL construction |
| `favorite_count`, `conversation_count` | Engagement gates for F2 abstain experiments |

Reference shape: [`playground/out/social_substrate_bakeoff_v2/fixtures/gordo_syndication_redacted.json`](../../../playground/out/social_substrate_bakeoff_v2/fixtures/gordo_syndication_redacted.json) (sanitized Gordo syndication replay).

### Fixture hygiene

1. Save raw syndication JSON under `playground/out/f2_hardening/fixtures/{failure_id}_syndication.json` for spike replay.
2. **Redact** before commit if needed: profile image URLs, opaque media CDN URLs — keep `text`, `entities`, `quoted_tweet`, engagement counts, `id_str`, `screen_name`.
3. Do **not** source production secrets into fixtures; syndication CDN is unauthenticated.
4. Respect bounded fetch rate in batch spikes (`TweetSyndicationClient` uses a per-id cooldown in production; set `cooldown_seconds=0` only in offline spike scripts).

### Failure handling

| HTTP / parse outcome | Spike action |
|----------------------|--------------|
| 404 / empty | Tweet deleted or id wrong — skip case or use cached fixture |
| Non-JSON | Log and fall back to webhook capture if available |
| Missing `quoted_tweet` | Anchor-only replay; note in spike report |
| Rate limited / timeout | Back off; persist partial corpus and resume |

## Acceptance Criteria

### Design phase (Phase 0 — chat deliverables)

- [ ] Research Synthesis Matrix completed (themes × ChatGPT/Claude/Gemini/Grok × locked decision)
- [ ] Architecture Decision Record (ADR): tiers, thresholds, abstain reason codes, config keys
- [ ] Mermaid end-to-end diagram including Dex + optional Groq + alert dedupe
- [ ] Explicit defer list documented (e.g. GLiNER self-host unless spike proves gap after deterministic + Groq shadow)
- [ ] Groq free-tier capacity analysis (RPM/TPM vs escalation rate at 500–2k tweets/day)

### Spike phase (Phase 1 — artifacts)

- [ ] `playground/out/f2_hardening/research_synthesis.json`
- [ ] `playground/out/f2_hardening/pipeline_stack_decision.json` (extends bakeoff v2 pattern)
- [ ] `playground/out/f2_hardening/query_strategy_report.json` (stem vs ranked vs full-text)
- [ ] `playground/out/f2_hardening/groq_shadow_report.json` (if Groq tier used)
- [ ] Optional `playground/out/f2_hardening/metas_probe.json`

### Implementation phase (Phase 2)

- [ ] Each listed production failure case **abstains** or fires the **correct** token (document which)
- [ ] No F2 alert on: `and`, `nfa`, `btc` (macro context), common disclaimer stems
- [ ] `b20` / `apple` cases resolve to weightier phrase/ticker when a launchpad pair exists, or abstain
- [ ] sparkleware quote case: quoted launch context outranks anchor `NFA` noise (F1 on quoted CA if EVM + policy, or F2 on `sparkleware` stem, or abstain with explicit reason — agent must propose product-correct behavior)
- [ ] Full-text or ranked-stem search **beats** `name_stems[0]` on replay corpus (quantified in spike JSON)
- [ ] Blocklist / eligibility gates apply consistently to F2 (not only armed watch)
- [ ] Focused tests under `tests/test_social_forward_paths.py` + new `tests/test_f2_hardening_*.py`
- [ ] `poetry run mypy src/`, `black`, `ruff` pass
- [ ] Requirement traceability checklist in task completion chat per `AGENTS.md`

## Codebase Anchors

- [`Resources/audits/general-social-substrate.md`](../../audits/general-social-substrate.md) — substrate intent
- [`16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md`](16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md) — F2 original contract
- [`src/degenscope_v2/social/substrate_service.py`](../../../src/degenscope_v2/social/substrate_service.py) — `_evaluate_forward_paths`, `maybe_enqueue_f2`
- [`src/degenscope_v2/social/forward_paths.py`](../../../src/degenscope_v2/social/forward_paths.py) — `evaluate_f2_cashtag_live_pair`
- [`src/degenscope_v2/social/stem_extract.py`](../../../src/degenscope_v2/social/stem_extract.py)
- [`src/degenscope_v2/social/tweet_syndication_client.py`](../../../src/degenscope_v2/social/tweet_syndication_client.py) — CDN fetch, `parse_syndication_payload`, quoted text
- [`src/degenscope_v2/catalyst/cluster_enumerator.py`](../../../src/degenscope_v2/catalyst/cluster_enumerator.py)
- [`src/degenscope_v2/contracts/launchpad_mint_shape.py`](../../../src/degenscope_v2/contracts/launchpad_mint_shape.py) — launchpad admission
- [`config/config.yaml`](../../../config/config.yaml) — `twitterfetcher.social_substrate`, argus budgets
- [`AGENTS.md`](../../../AGENTS.md) / [`CLAUDE.md`](../../../CLAUDE.md)

## Groq Escalation & ML Shadow Tier Contract

Research responses are saved locally — read them in Phase 0; do not wait for a live Grok thread.

| Source | Path |
|--------|------|
| Original question | [`../external/grok_f2_social_signal_ai_model_recommendation.md`](../external/grok_f2_social_signal_ai_model_recommendation.md) |
| ChatGPT | [`../external/ChatGPT_response.md`](../external/ChatGPT_response.md) |
| Claude | [`../external/Claude_response.md`](../external/Claude_response.md) |
| Gemini | [`../external/Gemini_response.md`](../external/Gemini_response.md) |
| Grok | [`../external/Grok_response.md`](../external/Grok_response.md) |
| Groq docs | [`../external/QROQ/`](../external/QROQ/) |

### Research consensus (agent fills locked decision after Phase 0 synthesis)

| Field | Research consensus | Locked decision (agent fills after synthesis + spike) |
|-------|-------------------|--------------------------------------------------------|
| Primary managed API | Groq across all four responses | _fill after Phase 0_ |
| Escalation rate | ~5–25% of tweets (quote-heavy, ambiguous) | _fill after Groq shadow spike_ |
| NER-only sufficient? | GLiNER useful for shadow; defer until deterministic + Groq measured | _fill after spike_ |
| Pair disambiguation needs ML? | **No** — heuristics (liquidity, recency, MC cap, launchpad suffix) | _confirm in ADR_ |
| Cost per 1,000 tweets | Gemini baseline ~$0.037 with Llama 3.1 8B | _fill after org rate-limit math_ |
| When NOT to use AI | Deterministic-first; macro/disclaimer/cashtag-priority rules | _encode in abstain gates_ |

**Sequencing:** Ship deterministic fixes first if spike shows ≥80% failure-corpus resolution. Groq is an **optional async escalation tier**, never a blocking dependency for ingest or F2 abstain logic.

### Shadow-tier implementation requirements (non-negotiable)

1. **Optional tier only** — regex + stem ranking + Dex gates remain authoritative fallback; model timeout or error → abstain or fall back to deterministic ranked stems, never block webhook ingest
2. **Structured output contract** — JSON schema only, no free-form prose on hot path:

```json
{
  "candidates": [{"stem": "string", "score": 0.0, "source": "cashtag|quoted|ticker|phrase"}],
  "launch_intent": 0.0,
  "noise_class": "launch|macro|disclaimer|news|abstain",
  "abstain": false,
  "reason_codes": ["string"]
}
```

3. **Latency budget** — async enrichment after working-set upsert; target p99 < 2s per tweet for small model / API tier; batch where volume allows
4. **Cost ceiling** — document projected daily cost at current tweet volume before enabling in config
5. **Shadow mode first** — log Groq ranking alongside deterministic choice; compare in `playground/out/f2_hardening/groq_shadow_report.json` before `forward_f2_groq_enabled: true`
6. **No narrative prediction** — extraction and ranking only; no "will pump" semantics

### Implementer gate

Do not promote Groq escalation to production until:

- Deterministic spike baseline exists in `playground/out/f2_hardening/`
- Shadow replay shows Groq **improves** precision on F2-FAIL-01 through F2-FAIL-06 without regressing true-positive fixtures
- Phase 0 locked decision documents escalation rate within free-tier RPM/TPM budget
- Owner explicitly approves enabling config keys after shadow evidence

## Forensic Deliverables (chat only)

- Investigation matrix: failure id → root cause → fix → test/spike proof
- Before/after replay table on failure corpus
- Research Synthesis Matrix + ADR summary
- Explicit note on deferred GLiNER / self-host vs Groq-only escalation
- If Groq shadow run: precision/recall delta vs deterministic-only on failure corpus

## How to Run This Prompt

1. Open a **new Cursor agent chat** with repo access
2. Reference this file: `@18_f2_cashtag_live_pair_social_early_entry_hardening.md`
3. **Phase 0:** Read all files in [`../external/`](../external/) (four model responses + original question + [`QROQ/`](../external/QROQ/)); deliver synthesis matrix + ADR in chat — **no `src/` edits**
4. **Phase 1:** Run spikes under `playground/tests/f2_hardening/`; owner may assist with metas bulk fetch
5. **Phase 2:** Implement only after `pipeline_stack_decision.json` is reviewable
