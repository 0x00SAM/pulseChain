# DegenScope 2026 Social–Market Intelligence Stack — Architecture Plan

**Status:** Read-only architecture — post-review polish (Jul 10, 2026)  
**Evidence:** [alerts_audit.md](alerts_audit.md), [2026_stack_spike_artifact_index.md](2026_stack_spike_artifact_index.md), spike artifacts under `playground/out/`  
**Review:** [REVIEW_2026_social_market_intelligence_stack.md](../../docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md) (accuracy pass vs live config/code)  
**Authority:** [AGENTS.md](../../AGENTS.md), deployed [config/config.yaml](../../config/config.yaml)  
**Implementer KB:** [`docs/knowledge-base/README.md`](../../docs/knowledge-base/README.md) (tracked module reference; supplements this audit, does not replace AGENTS.md)

---

## 1. Executive summary

**Multi-chain runtime:** **active** Solana + BSC + TON (ScopeDex presets in [`config/scopedex/presets.yaml`](../../config/scopedex/presets.yaml)); **gated** Base/Ethereum. `project.chain: solana` in config is the Bags-primary historical default, **not** full stack scope. Cross-ref: [`docs/knowledge-base/00-overview.md`](../../docs/knowledge-base/00-overview.md), [`README.md`](../../README.md) runtime model.

DegenScope has **fast Twitter ingress** and **rich multi-chain on-chain/market workers**, but social↔chain interfaces are **siloed**: F2 fires immediate alerts from single tweets (~97% FP on Jul 9 soak), catalyst/copycat embed market structure without consuming F2, **search evidence does not hydrate the working set** (spike S3: 0% overlap), Groq shadow asks the wrong question on a token budget it cannot sustain, and shadow modules (narrative clusterer, entity graph) have no production writers.

**Preliminary spikes (S1–S7, Jul 9):** Gordo leading-indicator logic is feasible on syndication replay but the catalyst tweet was **not in the working set** (S1); catalyst clusters fire without persisted search corroboration (S2); Bags/trading lanes are **isolated** from substrate (S5–S6); F2 stems overlap `meta_stem_index` on only **39%** of sends (S7). See [spike artifact index](2026_stack_spike_artifact_index.md).

**2026 target:** One **Social–Market Intelligence Stack** with:

1. **Unified social evidence** — TTL working set + search hydration + syndication in one read model.
2. **Movement-first routing** — market movement gates alerts; tweet-forward paths are narrow exceptions.
3. **Groq at bounded boundaries** — compact market-intent sync gate (~368 tokens/call), **N-org key pool** with **deterministic TPM capacity** (no soak required to size pool), not stem-pick on every webhook.
4. **Reverse-stem leading indicator** — movement-anchored tweet lookup (Gordo fixture) as a first-class lane alongside catalyst/copycat.
5. **Aggressive deletion** — unwired writers, write-only evidence, F2 stem-pick Groq shadow, duplicate paths.

**Keep:** Substrate hub, F1 CA-exact, narrowed F2, armed watch, reverse/leading-indicator, catalyst cluster, copycat meta, ScopeDex/Pumpfun market lanes, outbound search (rewired), Bags social lead (integrated boundary), trading social (documented parallel).

**Delete or shadow-only:** F2 Groq stem-pick + 14K digest prompt, narrative materialization **writer** (no runtime call sites; read path exists), entity graph runtime (exported, uncalled), launchpad correlation path pending consumer audit, duplicate heavy evidence retention.

**Not ready for production Groq gate:** Spike G2 shows 97% FP block but 50% TP kill on 4 labeled allows — prompt v3 + expanded bank required before advisory veto.

### 1.1 Chain scope

| Chain | Movement hub (ScopeDex) | Social substrate | Wallet intel | Notes |
|-------|-------------------------|------------------|--------------|-------|
| **solana** | 5 gainers + on_curve/graduated families | F1/F2/armed/reverse/leading (primary soak) | — | F2 soak N≈60, Jul 9–10 |
| **bsc** | `bsc_launchpad_gainers_m5`, `bsc_fourmeme_*` | Same lanes; **mint suffix filter required** | eligible | fourmeme `0x..4444` |
| **ton** | `ton_uranus_gainers_m5` + uranus families | Same lanes; chain-specific Argus budgets | deferred | TON budgets in `config.yaml` |
| **base / ethereum** | presets **disabled** | Do not size social work as if active | eligible (base/bsc/eth) | gated until presets enabled |

Gecko `supported_networks`: `solana`, `base`, `bsc`, `eth`, `ton`.

---

## 2. Reference architecture

### 2.1 Control-plane diagram

```mermaid
flowchart TB
  subgraph ingress [Ingest]
    WH[TwitterFetcherWebhook]
    LP[LaunchpadWebhook]
    WS[SocialEvidenceStore]
  end

  subgraph movement [MovementHub multi-chain]
    SDX["ScopeDexWorker solana bsc ton"]
    PMP[PumpfunListener solana]
    GTK["GeckoTerminalHook solana base bsc eth ton"]
  end

  subgraph routing [IntentRouter]
    MR[MovementFirstRouter]
    DET[DeterministicStage1]
    GROQ[GroqMarketIntentGate]
  end

  subgraph lanes [AlertLanes]
    F1[F1_CAExact]
    F2N[F2_NarrowForward]
    ARM[F3_ArmedWatch]
    LEAD[LeadingIndicator_ReverseStem]
    CAT[CatalystCluster]
    COPY[CopycatMeta]
    BAGS[BagsSocialLead]
    SDXAL[ScopeDexArgus]
    PUMP[PumpfunAttention]
  end

  subgraph search [SearchLoop]
    LFS[LocalFirstLookup]
    TSW[TwitterSearchWorker]
  end

  subgraph delivery [Delivery]
    AR[AlertRouter]
    TG[Telegram]
  end

  WH --> WS
  LP --> WS
  SDX --> movement
  PMP --> movement
  GTK --> movement
  movement --> MR
  WS --> DET
  MR --> DET
  DET --> GROQ
  GROQ --> F1
  GROQ --> F2N
  GROQ --> ARM
  GROQ --> LEAD
  GROQ --> CAT
  movement --> COPY
  movement --> SDXAL
  movement --> PUMP
  CAT --> LFS
  LFS --> WS
  LFS -->|miss| TSW
  TSW --> WS
  F1 --> AR
  F2N --> AR
  ARM --> AR
  LEAD --> AR
  CAT --> AR
  COPY --> AR
  BAGS --> AR
  SDXAL --> AR
  PUMP --> AR
  AR --> TG
```

#### Active ScopeDex presets (`enabled: true`)

| Chain | Presets |
|-------|---------|
| **solana** | `solana_launchpad_gainers_m5`, `solana_pumpfun_gainers_m5`, `solana_bags_gainers_m5`, `solana_launchlab_gainers_m5`, `solana_printr_gainers_m5` + on_curve/graduated families |
| **bsc** | `bsc_launchpad_gainers_m5`, `bsc_fourmeme_gainers_m5` + fourmeme on_curve/graduated |
| **ton** | `ton_uranus_gainers_m5` + uranus on_curve/graduated |
| **gated** | `base_launchpad_gainers_m5`, `ethereum_launchpad_gainers_m5`, `ton_launchpad_gainers_m5`, generic `solana_gainers_m5`, etc. (`enabled: false`) |

### 2.2 Data-flow narrative

| Stage | Responsibility |
|-------|----------------|
| **Ingest** | All Twitter paths (user tweets, launchpad, syndication backfill) write **minimal rows** to `SocialEvidenceStore` with stem/CA/author indexes and 1h TTL (SQLite authority, Redis mirror). |
| **Movement hub** | ScopeDex gainers (Solana/BSC/TON presets), Pumpfun mint ticks (`handle_mint_tick`), Gecko pool observations register **movement events** with known `chain_id`, symbol/name/CA. **Two entry points today:** ScopeDex `handle_movement_tick`, Pumpfun `handle_mint_tick` (unify in R2). |
| **Movement-first router** | Default path: movement → cluster eligibility (catalyst/copycat) → social corroboration → alert. Tweet-only paths require **explicit narrow gates**. |
| **Deterministic Stage 1** | Stem extraction, RapidFuzz/meta index, Dex pair enumeration, engagement floors, **mint suffix filter** (BSC fourmeme) — fast, replayable ([general-social-substrate.md](general-social-substrate.md) bakeoff policy). |
| **Groq Stage 2** | Compact market-intent JSON only on **escalation points** (`alert_eligible`, catalyst pending corroboration, leading-indicator qualification). |
| **Search loop** | Local-first against evidence store (`local_first_search_enabled: true` live); outbound TwitterFetcher search on miss; **results hydrate store** (fixes today's silo). |
| **Delivery** | `AlertRouter` + honest formatters per lane; `latency_samples` on all social triggers. **Argus budgets** keyed by `platform\|chain_id\|route_family\|trigger\|window` — most-specific rule wins (`config/config.yaml` includes TON-specific and Solana-specific rows). New `SCOPE_SOCIAL_*` triggers must register **chain-scoped** budget entries when wired. |

### 2.3 Lane routing decision (recommended default)

**Recommended:** **Option B — F2 becomes narrow forward + movement override**

| Option | Description | Migration cost | FP impact |
|--------|-------------|----------------|-----------|
| A | F2 evidence-only (no direct Telegram) | High formatter/operator change | Highest FP reduction |
| **B (recommended)** | F2 fires only when: (`anchor_cashtag` OR exact CA OR launch keyword) AND `pair_score ≥ floor` AND Groq `allow_alert` | Medium | High; preserves cashtag TPs |
| C | F2 unchanged + Groq veto | Low | Insufficient alone (50% TP kill) |

F2 **must not** run Dex cascade on phrase-only or fuzzy-meta stems without cashtag unless movement lane already fired (prevents `watch→match` class).

---

## 3. Interface Resolution Matrix

| ID | Domain | Module(s) | Direction | Current | 2026 verdict | Consumer | Retention |
|----|--------|-----------|-----------|---------|--------------|----------|-----------|
| **INGEST** |
| I1 | TwitterFetcher webhook | `web/routes/twitterfetcher.py` | tweet→store | Production | **Keep** | `SocialSubstrateService.ingest` | Dedupe Redis + WS TTL |
| I2 | Launchpad webhook | same + `launchpad_correlation.py` | tweet→store | Production | **Keep** ingest; **merge** correlation into evidence model | Substrate + catalyst seed | WS TTL |
| I3 | Working set SQLite | `social_tweet_working_set`, stem/CA indexes | store | Production | **Keep** (reshape minimal fields) | All social lanes | `working_set_ttl_seconds` (3600) |
| I4 | Redis mirror | `persistence/redis_cache.py` `ds2:substrate:*` | cache | Production optional | **Keep** fail-open | reverse, armed, local-first | TTL match SQLite |
| I5 | Stem extraction | `stem_extract.py`, `twitterfetcher_adapter.py` | tweet→stems | Production | **Merge** enhance quoted-text via syndication | All lanes | derived per tweet |
| I6 | Syndication | `tweet_syndication_client.py` | id→text | Production | **Keep**; mandatory for quotes | F2 ranking, catalyst, leading-indicator | none (fetch cache optional) |
| I7 | Content exclusion | `content_exclusion.py` | gate | Production (`content_exclusion_enabled: true`; `apply_to_launchpad_webhooks: true`; `apply_to_search_evidence: true`; `skip_working_set_ingest: false`) | **Keep** on ingest + search paths | ingest, search evidence, launchpad | n/a |
| I8 | Heavy traces | `source_decision_traces`, `social_search_runs` | write-heavy | Production | **Keep** with retention | debug only | 7d per config |
| **FORWARD** |
| F1 | CA-exact | `forward_paths.evaluate_f1_ca_exact` | tweet→alert | Production | **Keep** | Pam/CA catalyst | WS |
| F2 | Cashtag live-pair | `forward_paths.resolve_f2_cashtag_alert`, `signal_ranking.py` | tweet→Dex→alert | Production | **Merge** → narrow F2 (Option B) + **Role A pre-pair** (Prompt 23) | Groq Role A / no post-pair v1 | WS |

**F2 forward sequence (Prompt 23, Jul 2026):** Stage0 text + author denylist → working-set upsert → `build_f2_ranking_payload` → **Role A** (`groq_role_a_pre_pair_enabled`) fail-closed before Dex → `rank_stem_candidates` + Option B narrow gates → DexSearch → deterministic enqueue (**no post-pair v1 SMI block**). `f2_groq_shadow` hot path retired.
| F3 | Armed watch | `armed_watch.py`, `handle_mint_tick` | tweet+mint | Production | **Keep** | mint tick join | WS |
| F4 | Launchpad correlation | `launchpad_correlation.py`, `substrate_service._correlate_launchpad_tweet()` | tweet→relations | **Wired** at ingest (`correlate_signal_to_candidates`; logs `substrate_launchpad_correlation`). Standalone `launchpad_correlation` module has no other prod callers | **Merge** into evidence + catalyst seed; verify consumer before prune | catalyst evaluator | 24h or inline |
| **REVERSE** |
| R1 | Reverse stem | `reverse_lookup.py` | chain→tweet | Production (`reverse_lookup_enabled: true`) | **Keep** | `SCOPE_SOCIAL_REVERSE_STEM_ALERT` | WS |
| R2 | Movement tick hub | `scopedex/worker.py` (`handle_movement_tick`), `pumpfun/listener.py` (`handle_mint_tick`) | chain→substrate | Production | **Keep**; unify entry API | armed, reverse, leading | n/a |
| R3 | Leading indicator | *new orchestration atop R1+R2* | chain→tweet→alert | Design target | **Keep** (new lane) | `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` (rename TBD) | WS + movement event |
| **MARKET + SOCIAL** |
| M1 | Catalyst cluster | `catalyst/cluster_evaluator.py` | chain→social→alert | Production; OG = oldest among **moving** tokens (`select_og_member`), not oldest same-ticker | **Keep** | `SCOPE_CATALYST_CLUSTER_*` | durable cluster tables |
| M2 | Catalyst corroboration | `social_evidence_consumer.passes_corroboration_gate` | social→gate | engagement-only | **Merge** Groq intent + quote/CA rules | cluster fire | evidence rows |
| M3 | ScopeDex Argus | `scopedex/worker.py`, `argus_ravn_response.py` | market→alert | Production | **Keep**; fix synthetic social correlation | `SCOPE_*` | market snapshots |
| M4 | Copycat meta | `copycat_meta_worker.py` | market→alert | Production | **Keep** (no Twitter); label requires `true_copycat_eligible` / runner evidence — age alone never qualifies ([`08-alerting-catalyst.md`](../../docs/knowledge-base/08-alerting-catalyst.md)) | theme Early/Confirm/Exit | cluster tables |
| M5 | Pumpfun | `pumpfun/worker.py`, `runtime.py` | chain→alert | Production | **Keep**; document social stub | `PUMP_*` | pump tables |
| M6 | Exit lanes | `scopedex/gainer_exit.py`, `gainer_exit_worker.py`, `pumpfun/attention_exit.py`, `attention_exit_worker.py` | market→exit | Production | **Keep** market-only | exit triggers | outcomes |
| M7 | Gecko→catalyst | `catalyst/observation_hooks.py` | aux→cluster | Production weak | **Keep** aux; spike stem quality | catalyst registry | ephemeral |
| **SEARCH** |
| S1 | Twitter search worker | `twitter_search_worker.py` | chain→evidence | Production | **Keep**; **merge** hydrate WS; event-gated allowlist + one search per `cluster_key` ([`06-incidents-gordo.md`](../../docs/knowledge-base/06-incidents-gordo.md)) | catalyst + store | run retention 7d |
| S2 | Search allowlist | `search_allowlist.py` | gate | Production | **Keep** event-gated | enqueue only | n/a |
| S3 | Webhook search | `twitterfetcher.py` | skipped | **Dormant** | **Delete** dead path or explicit never | n/a | n/a |
| S4 | Local-first skip | `substrate_service.local_first_meets_threshold` | suppress search | Production (`reverse_lookup_enabled: true`, `local_first_search_enabled: true` — **both enabled live**) | **Keep** | search cost control | n/a |
| **PARALLEL** |
| P1 | Bags social lead | `scoring_resolver.py` | creator→alert | Production | **Keep**; integrate evidence store for profiles | `SOCIAL_LEAD_SIGNAL` | scoring tables |
| P2 | Enrichment | `enrichment_worker.py`, `twitter_profiles` | token→profile | Production | **Merge** feed ranking/Groq context | Bags + future KOL gate | durable profiles |
| P3 | Trading catalyst | `trading/webhook_handler.py` | tweet→position | Production **execution-isolated** | **Keep** parallel; shared ingest limited to profile/evidence enrichment (P2), **not** alert routing | `tweet_catalyst_detected` | positions |
| P4 | Trade monitors | `twitter_monitor_manager.py` | trade→monitor | Production | **Keep** isolated | coordinator | `twitter_monitors` |
| P5 | ScopeForge narrative refs | `scopeforge/repository.py`, `analysis/narrative_cluster_presenter.py` | read | **Read path live** (Argus, observability); **writer** `persist_narrative_cluster_materialization` has **no runtime call sites** | **Shadow** P4: wire writer as identity layer **or delete** after call-site spike | recommendations, formatter | n/a |
| P6 | Argus narrative DTO | `argus_ravn_response.py` | presentation | Production | **Keep** label only; rename to avoid confusion | formatter copy | n/a |
| **SHADOW / DELETE** |
| D1 | F2 Groq stem-pick | `f2_groq_shadow.py`, `GROQ_SYSTEM_PROMPT_BASE`+digest | shadow | 86% 429 | **Delete** hot path; **replace** with compact intent gate | SQLite audit | 30d |
| D2 | Narrative clusterer writer | `narrative/clusterer.py`, `persist_narrative_cluster_materialization` | shadow | writer exists, **no production call sites** (grep verified); read/presenter path live | **Shadow** P4: wire as identity layer **or delete** after mandatory call-site spike | observability, Argus copy | cluster tables |
| D3 | Entity graph | `analysis/entity_graph.py` (`materialize_launch_entity_graph`) | dormant | exported, **uncalled**; schema FK migration exists | **Delete** runtime P4 only after call-site spike | none | migrate drop |
| D4 | Provider events write-only | `record_provider_event` | auxiliary | no alert consumer | **Merge** into evidence or **delete** bulk | debug | 7d |

---

## 4. Alert Lane Catalog

| Trigger | Route family | chain_id (typical) | Prerequisites | Gates | Formatter | Groq |
|---------|--------------|-------------------|---------------|-------|-----------|------|
| `SCOPE_SOCIAL_CA_EXACT_ALERT` | social_substrate | movement anchor chain (Solana primary soak) | CA in tweet/quote | content exclusion | CA-exact honest | Optional if ambiguous quote |
| `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` | social_substrate | movement anchor chain | **Narrow:** cashtag OR launch kw; not phrase-only | `pair_score ≥ 80`, Groq `allow_alert`, no fuzzy-only | **Fix:** header reflects cashtag vs stem ([`message_formatter.py`](../../src/degenscope_v2/alerting/message_formatter.py) — today says "Cashtag live pair" even when no cashtag, Alert 19 class) | **Required** on `alert_eligible` |
| `SCOPE_SOCIAL_ARMED_WATCH_ALERT` | social_substrate | Solana (mint tick) | prior stem + mint tick | engagement, armed TTL | armed watch | No |
| `SCOPE_SOCIAL_REVERSE_STEM_ALERT` | social_substrate | per movement anchor | movement + stem in WS | engagement floor | reverse stem | Optional v3 |
| **`SCOPE_SOCIAL_LEADING_INDICATOR_ALERT`** | social_substrate | per movement anchor | **PROPOSED — not in codebase** (grep: trigger absent from `src/`). movement + stem match; engagement ≥77; verified optional | author_history boost; Groq news-wire disambiguation | leading indicator | Escalation on viral-news shape |
| `SCOPE_CATALYST_CLUSTER_ALERT` | catalyst | per cluster `chain_id` | ≥2–5 mints movement | social corroboration + `allow_market_only_fire: false` | cluster copy | **Required** intent on pending set |
| `SCOPE_CATALYST_CLUSTER_ANALYZER` | catalyst | per cluster | heavy tier | same | analyzer | Batch replay ok |
| `SCOPE_ALERT` / `SCOPE_ANALYZER` | scopedex | multi (`solana`, `bsc`, `ton`, wildcards via Argus) | Argus plan | market gates | Argus | No hot path |
| `SCOPE_OG_*` | scopedex | Solana (typical) | OG pump | catalyst search plans | OG | No |
| `SCOPE_REVIEW` | scopedex | any | operator QA | manual | review | No |
| `PUMP_ATTENTION*` / `PUMP_DIRECT_*` | pumpfun | solana | WS/mint | pump policy | pump | No |
| `SOCIAL_LEAD_SIGNAL` | bags | solana | creator score | follower tier | social lead | No |
| `SCOPE_GAINER_EXIT_*` / `PUMP_ATTENTION_EXIT_*` | exit | per position chain | position/market | market only | exit | No |

---

## 5. Unified Social Evidence Model

### 5.1 Design

Replace parallel silos with **`SocialEvidenceStore`** (evolution of working set + search hydration):

| Field group | Fields | Consumer |
|-------------|--------|----------|
| Identity | `tweet_id`, `author_handle`, `created_at` | all |
| Text | `text_trunc`, `quoted_tweet_id`, `quoted_text` (syndication) | Groq, ranker |
| Engagement | fav, reply, rt, quote, `engagement_total` | corroboration, leading-indicator |
| Indexes | `cashtags[]`, `cas[]`, `name_stems[]` | reverse, F2, search |
| Provenance | `source_monitor_type`, `author_history_json` | KOL/reputation |
| TTL | `expires_at` | 3600s default |

**Search hydration rule:** `TwitterSearchWorker` on success **upserts** into `social_tweet_working_set` (same schema), not evidence-only rows invisible to reverse/F2. **Apply `content_exclusion` before WS upsert** when `content_exclusion_apply_to_search_evidence: true` — S3 silo fix must not bypass I7. **Spike S3 confirmed today's silo:** 76 `social_search_result` evidence rows → 6 unique tweet ids, **0%** overlap with `social_tweet_working_set`.

**Account reputation (durable, low cardinality):** per-author `tweeted_stem → movement_hit` counters seeded from TwitterFetcher `author_history` ([general-social-substrate.md](general-social-substrate.md) Part A).

### 5.2 Redis role

- Hot mirror for stem/CA indexes and dedupe.
- Outage: fall back to SQLite; lanes document fail-open vs fail-closed.

### 5.3 Multi-chain + mint shape

- **`filter_cluster_members_by_mint_suffix()`** ([`contracts/launchpad_mint_shape.py`](../../src/degenscope_v2/contracts/launchpad_mint_shape.py), full suffix table in [`02-contracts.md`](../../docs/knowledge-base/02-contracts.md)) runs on F2 pair resolution and catalyst enumerate — required for BSC fourmeme (`0x..4444`) before corroboration/pair scoring.
- **`chain_id`** on movement anchors and alert payloads for all new social triggers.
- **Production enqueue path:** `SocialSubstrateService._enqueue_social_alert()` already calls `resolve_argus_budget()` + `mint_suffix_filter` before `alert_queued` ([`07-social-substrate.md`](../../docs/knowledge-base/07-social-substrate.md)).
- Catalyst evaluator already reads syndication + `social_search_result` evidence + working set, but S3 shows WS hydration gap — P2 must unify writes ([`08-alerting-catalyst.md`](../../docs/knowledge-base/08-alerting-catalyst.md) steps 4–5).
- Catalyst path: run mint suffix filter **before** `passes_corroboration_gate` on multi-chain clusters.

---

## 6. Groq 2026 Subsystem Design

### 6.1 Key pool and capacity model

Groq limits are **org-scoped and documented** ([groq_API_rate-limits.md](../prompts/external/GROQ/groq_API_rate-limits.md)). For `llama-3.1-8b-instant` on the Developer tier:

| Limit | Per org | Notes |
|-------|---------|-------|
| **TPM** | **6,000** | Input + output tokens per rolling minute — **binding** for compact gate |
| **RPM** | **30** | Requests per minute |
| **RPD** | **14,400** | Requests per day — not hot-path binding at compact budget |
| **TPD** | **500,000** | Tokens per day |

**Multi-key rule:** additional API keys on the **same Groq org share one quota**. Capacity multiplies only with **separate orgs/accounts**, not key count within one org.

| Env var | Role |
|---------|------|
| `GROQ_API_KEY_1` … `GROQ_API_KEY_5` | One key per **Groq org** (production target **N ≥ 5**) |
| `GROQ_API_KEY` | Legacy primary; migrate to numbered pool |

**Deterministic capacity (no webhook soak required to size pool):**

Let `N` = count of distinct configured org keys, `T_call` = measured tokens per compact eval (spike G2: **~368** total; budget **~520** with headroom).

```
aggregate_tpm(N)     = N × 6_000
sustainable_evals/min = min(N × 30, floor(aggregate_tpm(N) / T_call))
```

| N (orgs) | Aggregate TPM | Sustainable compact evals/min @ 368 tok | Notes |
|----------|---------------|----------------------------------------|-------|
| 1 | 6,000 | **~16** | TPM-bound; matches G2 spike |
| 3 | 18,000 | **~48** | |
| **5** | **30,000** | **~81** | Production target; RPM (150) not binding |

Reserve **~1,000 TPM/org headroom** for retries and latency jitter → plan **~75 evals/min** at N=5, not 81.

**Groq TPM pool is org-global; Argus delivery caps remain per `chain_id`** — implementers size both dimensions independently.

**Current vs target (Jul 9 snapshot):** [`five_key_soak.json`](../../playground/out/groq_shadow_delivery/five_key_soak.json) records **1 org** configured; production target **N ≥ 5**. Snapshot is config inventory, not a capacity soak — arithmetic at any N remains valid.

**`GroqKeyPool`:** round-robin across orgs with per-org token buckets; on 429 honor `retry-after`, rotate org; persist failure row (`groq_evaluations` generalized beyond F2).

**Config validation (replaces “five-key soak” as P0 gate):** count distinct non-empty `GROQ_API_KEY_*` env vars; optional **one** minimal connectivity probe per org at deploy (latency/401 check only). **Do not** require a full-rate webhook soak to prove N-org capacity — limits are known; queue sizing is arithmetic.

### 6.2 Queue

- Global **token-budget semaphore** sized from `aggregate_tpm(N)` minus headroom.
- Compact call budget: **~400 input + 120 output** tokens (G2 measured **~368** total).
- Schedule: only `alert_eligible` + catalyst pending + leading-indicator candidates (not every webhook).
- At N=5, queue should target **≤75 compact evals/min** sustained; burst absorption via per-org buckets + `retry-after`.

### 6.3 Prompt contract (v3 target)

Replace stem-pick with:

```json
{
  "allow_alert": false,
  "market_intent": "none|low|medium|high",
  "tweet_type": "meme_catalyst|news_wire|macro|promo|political|sports|polymarket|equities|other",
  "abstain": true,
  "requires_quote_context": false,
  "reason_codes": ["..."]
}
```

**v3 rule additions (from soak + S8 focus cases):**
- `explicit_cashtag` + `author_class=crypto_native` → lean allow (`gram` fix).
- `stem_literal_in_text=false` without matching `$cashtag` → abstain (`peng`, `glove` fuzzy latch).
- `author_class=equities` or stock promo patterns → abstain (`peng` fix).
- `polymarket` + crypto-native author → operator policy flag (`weare26`).

**v3 prompt acceptance (S8 / G2):** run counterfactual on isolated org key (`GROQ_API_KEY_2`) or Batch API — **not** on production shadow TPM. Capacity for the run is guaranteed by `sustainable_evals/min` above; partial S8 artifact (429 on shared production key) is **not** a prompt-quality signal.

System prompt ≤300 tokens; user JSON ≤250 tokens; **no** meta digest on hot path.

### 6.4 Sync vs Batch

| Path | Mode | Latency |
|------|------|---------|
| Hot alert gate | Sync + queue | ≤2s advisory hold configurable |
| Catalyst corroboration batch | Sync | within cluster eval window |
| Prompt A/B, labeled bank expansion | Batch API | 24h–7d; offline only |

### 6.5 Failure semantics

| Lane | 429 / Groq down |
|------|-----------------|
| F2 narrow forward | **Fail-closed** (no alert) when gate enabled |
| Catalyst corroboration | **Fail-closed** (no cluster fire) |
| Leading indicator | **Fail-open** to deterministic-only if movement+engagement pass |
| Shadow/replay | Batch retry |

### 6.6 Observability

- `groq_evaluations`: `tweet_id`, `lane`, `status`, `retry_after`, `usage`, `allow_alert`, `abstain`.
- Metrics: evals/min, 429 rate, tokens/call, FP/TP confusion by lane.

---

## 7. AI Two-Stage Contract

Per [chatgpt_chat_1.md](../prompts/external/chatgpt_chat_1.md):

| Stage | Owner | Input | Output |
|-------|-------|-------|--------|
| **Stage 1 — Deterministic** | Python | tweet text, quotes, movement anchor | stems, pair candidates, engagement, meta boosts (boost-only) |
| **Stage 2 — Groq** | `GroqMarketIntentGate` | compact JSON + Stage 1 summary | `allow_alert`, `abstain`, `tweet_type` |

**Groq does not:** pick stems, browse Dex, invent mints, replace RapidFuzz/fuzzy policy.

**Groq does:** disambiguate quote context, news vs meme catalyst, equities vs memecoin cashtag, Polymarket sports vs tradable narrative.

**Semantic similarity slot:** remains deferred per bakeoff; Groq covers escalation subset only.

---

## 8. Reverse-stem leading indicator (first-class)

### 8.1 Contract

1. **Movement event** arrives (ScopeDex gainer, Pumpfun create, catalyst observation) with known **`chain_id`**, `symbol`/`name`/`mint`.
2. Normalize stem via `normalize_stem` (same as catalyst).
3. **Reverse lookup** in evidence store (+ syndication for quoted names).
4. Apply gates: `engagement ≥ 77` (configurable), blue-verified optional, `author_history` boost, movement magnitude threshold.
5. Groq escalation when `looks_like_news_wire` but viral-animal pattern (Pam/Punch class).
6. Fire **`SCOPE_SOCIAL_LEADING_INDICATOR_ALERT`** with tweet + token + latency stamp.

### 8.2 Acceptance fixtures

| Fixture | Source | Expected | Spike status |
|---------|--------|----------|--------------|
| Gordo | [general-social-substrate.md](general-social-substrate.md), S1 | stem `gordo` from quote; movement confirms; fire **before** OG detect (~2.25 min) | **Algorithm OK**; WS ingest gap — catalyst tweet absent from `social_tweet_working_set` |
| Ansem/Cupsey | soak TPs | tweet-first timing metric | G2 TP partial |
| Pam wire + degen CA | viral_news_replay | wire alone no fire; quote+CA → F1 | replay module exists |

### 8.3 Latency SLO

- Target: discovery → Telegram **≤ ScopeDex 5m gainer lane** on Gordo-class replay (**Solana-specific** fixture).
- Per-chain SLO **TBD** for BSC fourmeme and TON uranus — movement timing may differ from Solana 5m gainer presets.
- Instrument via `latency_samples` with `source_received_at` → `alert_delivered_at`.

---

## 9. Deletion and Migration Map

### Phase P0 — Groq delivery + compact intent (weeks 1–2)

| Action | Detail |
|--------|--------|
| Implement `GroqKeyPool` + token queue | sized from `aggregate_tpm(N)`; **target N ≥ 5** distinct Groq orgs |
| Replace F2 shadow with compact gate on `alert_eligible` only | delete digest prompt hot path |
| Persist all Groq failures | generalize `f2_groq_shadow_evaluations` |
| **P0 gate — capacity** | **Current snapshot:** 1 org configured (`five_key_soak.json`); **target:** N ≥ 5. Config lint counts org keys; queue limit ≤ `sustainable_evals/min`; 429 rate <5% **after** queue enforcement (not before) |
| **P0 gate — prompt** | G2 + v3 counterfactual on **isolated org** or Batch; ≥95% eval completion on 38-alert cohort; TP kill <20% on expanded labels |

### Phase P1 — F2 narrow + formatter truth (weeks 2–4)

| Action | Detail |
|--------|--------|
| F2 entry: require cashtag OR launch kw OR exact stem in text | blocks phrase/fuzzy-only |
| `forward_f2_min_pair_score: 80` | blocks IMF/34-score class |
| Formatter honest headers | cashtag vs stem vs reverse |
| Disable fuzzy-meta without literal stem unless knockoff policy explicit | Alert 1 class |
| Spike gate | FP rate ↓ on soak; TP kill <20% on expanded labels |

### Phase P2 — Unified evidence + catalyst intent (weeks 4–6)

| Action | Detail |
|--------|--------|
| Search results hydrate evidence store | fixes silo S3 (0% hydration today); **content exclusion before WS upsert** |
| Groq on `passes_corroboration_gate` | engagement + intent |
| Launchpad correlation → catalyst seed | consolidate wired path (`substrate_service._correlate_launchpad_tweet`); keep or prune after consumer audit |
| Spike gate | catalyst pending confusion matrix; S2 baseline: corroboration context empty — may reflect local-first skip, search queue backlog (`pending≈1059` in S3), or missing persistence |

### Phase P3 — Leading indicator lane (weeks 6–8)

| Action | Detail |
|--------|--------|
| Quoted-text syndication mandatory on ingest | Gordo fix (S1 WS gap) |
| `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` wire | movement-first |
| Gordo + Cupsey replay spikes | latency vs gainer |
| Spike gate | Gordo passes on syndication replay; crime FP does not; WS contains catalyst tweets in production |

### Phase P4 — Wire or delete shadow modules (weeks 8–10)

| Action | Detail |
|--------|--------|
| Narrative clusterer: wire to copycat/catalyst identity **or delete** tables | D2 — **pre-P4 call-site spike** (`grep persist_narrative_cluster_materialization`) mandatory |
| Entity graph: delete runtime **or** spike justification | D3 — **pre-P4 call-site spike** (`grep materialize_launch_entity_graph`) mandatory |
| Enrichment profiles → ranking context | P2 |
| Trading/substrate boundary doc | P3 **execution-isolated**; S6 confirms no mint overlap today; shared ingest = profile/evidence only |
| Prune `source_decision_traces` volume | I8 |

**No big-bang:** each phase ships behind config flags; rollback per phase.

---

## 10. Stratified Acceptance Bank

| Bucket | Fixtures | Source |
|--------|----------|--------|
| F2 FP crime/news | Alerts 19–21, 37–38 | sent_alert_cohort.json |
| F2 TP/debatable | ansom, gram, cupsey, weare26 | operator labels |
| F1 Pam catalyst | `2074516692881825935` | viral_news_replay |
| Viral animal wire | Pam/Punch IDs | viral_news_replay.json |
| Gordo leading | `2074584901739761794` | S1 + [`06-incidents-gordo.md`](../../docs/knowledge-base/06-incidents-gordo.md) — feasible; WS ingest required |
| Catalyst pending | DB replay | S2 `pending_cases.json` — 0/80 corroboration pass on sampled rows |
| Armed watch | mint tick + stem | S4 — single send, low N |
| Bags social lead | scoring_resolver paths | S5 — 9 sends, isolated lane |
| Trading catalyst | open position + tweet | S6 — 0 overlap with substrate alerts |
| Narrative ↔ F2 overlap | meta_stem_index | S7 — 39% stem hit rate |
| Equities false cashtag | Alert 24 peng | compact_market_intent_tuned |
| BSC fourmeme suffix | movement + cluster enumerate | unknown-needs-spike per chain |
| TON uranus movement | ScopeDex preset timing | unknown-needs-spike per chain |

**Gate:** FP block ≥80%, TP kill <20% on ≥50 labeled events before production Groq veto.

---

## 11. Open operator decisions

| ID | Decision | Options | Recommendation |
|----|----------|---------|----------------|
| OD1 | F2 lane fork | A evidence-only / B narrow / C status quo | **B narrow** |
| OD2 | `weare26` Polymarket class | allow / abstain / separate lane | Defer to product; default allow with `polymarket` tag |
| OD3 | Knockoff vs cashtag (Alert 1) | cashtag wins / knockoff wins / operator flag | Cashtag wins when live pairs exist on both |
| OD4 | Viral news abstain | blanket news block / movement exception | **Movement exception** (Pam/Punch) |
| OD5 | Leading-indicator verified requirement | required / optional boost | optional boost first |
| OD6 | Groq fail-closed on F2 | yes / no | **yes** when gate enabled |
| OD7 | Narrative clusterer | wire P4 / delete | S7: 39% F2↔meta overlap — wire only if identity layer adds signal |

---

## 12. Risks and unknown-needs-spike

| Risk | Mitigation |
|------|------------|
| Groq v3 still kills TPs | Expand label bank; prompt iteration on isolated org / Batch; human review queue |
| Under-provisioned org count | Size pool with `sustainable_evals/min` formula; alert when queue depth exceeds capacity |
| Same-org key rotation mistaken for capacity | Document: only **distinct orgs** multiply TPM; config lint counts org keys |
| **Solana-only implementer drift** | §1.1 chain scope table; match `presets.yaml` + README before sizing Argus/social work |
| Search hydration duplicates | idempotent upsert by `tweet_id` |
| **Search hydration bypassing content exclusion** | Apply I7 before WS upsert on search path (§5.1) |
| Leading-indicator noise on `btc`/`eth` stems | macro stem blocklist (exists); movement quality gate |
| Catalyst Groq latency | async corroboration window ≤30s |
| Copycat/F2 double alerts | dedupe by mint + route_family priority |
| Enrichment API cost | batch enrichment; cache profiles |
| Gordo-class miss despite correct reverse logic | mandatory WS ingest for monitored catalyst tweets (S1) |
| BSC cluster mixing without suffix filter | `filter_cluster_members_by_mint_suffix` on F2 + catalyst (§5.3) |

**Resolved by preliminary spikes (Jul 9):** search silo (S3), Bags isolation (S5), trading boundary (S6), narrative overlap histogram (S7), Gordo algorithm feasibility (S1).

**Still unknown-needs-spike:** v3 prompt quality on gram/peng/weare26 (S8 rerun on isolated org — capacity is not the blocker); armed-watch policy at scale (S4 low N); live catalyst cluster with search tweets persisted in context; S2 empty corroboration may be local-first skip / queue backlog, not single root cause.

---

## 13. Verification checklist (architecture plan)

- [x] Every Section 4 domain addressed in Interface Resolution Matrix
- [x] Soak findings from [alerts_audit.md](alerts_audit.md) reflected (F2 FP, Groq TPM, compact spike metrics)
- [x] Reverse-stem leading indicator first-class (Section 8)
- [x] Groq N-org pool + compact intent specified (Section 6)
- [x] Delete candidates named with consumer rule (Section 3, 9)
- [x] Preliminary spikes S1–S7 reflected; Groq capacity model documented (Section 6.1)
- [x] No implementation claimed as done — plan only
- [x] Multi-chain scope (§1.1) matches `presets.yaml` + README (post-review Jul 10)
- [x] F4, P5, D2/D3 claims match live call-site grep (post-review Jul 10)
- [x] Content exclusion flags documented (I7)
- [x] Review doc + KB companion links (§14.1)

---

## 14. Evidence index (quick reference)

### 14.1 Knowledge base (implementer modules)

| KB file | Use when implementing |
|---------|----------------------|
| [`README.md`](../../docs/knowledge-base/README.md) | KB index + conventions |
| [`00-overview.md`](../../docs/knowledge-base/00-overview.md) | Chain model, runtime, HTTP/event surface |
| [`02-contracts.md`](../../docs/knowledge-base/02-contracts.md) | `TokenIdentity`, mint suffix ingress, provider budgets |
| [`05-scopedex-pipeline.md`](../../docs/knowledge-base/05-scopedex-pipeline.md) | Enrich gate order, skip-reason taxonomy |
| [`06-incidents-gordo.md`](../../docs/knowledge-base/06-incidents-gordo.md) | Gordo invariants, search discipline, public endpoints |
| [`07-social-substrate.md`](../../docs/knowledge-base/07-social-substrate.md) | Substrate 26-module map, F1/F2/F3, search worker |
| [`08-alerting-catalyst.md`](../../docs/knowledge-base/08-alerting-catalyst.md) | Argus budgets, catalyst/copycat flows, product labels |
| [`12-config-ref-and-spikes.md`](../../docs/knowledge-base/12-config-ref-and-spikes.md) | `config.yaml` key map, spike taxonomy |

### 14.2 Spikes, audits, and ops artifacts

| Artifact | Path |
|----------|------|
| **Architecture review (Jul 10)** | [REVIEW_2026_social_market_intelligence_stack.md](../../docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md) |
| **Spike artifact index (S1–S9, G2, Gordo)** | [2026_stack_spike_artifact_index.md](2026_stack_spike_artifact_index.md) |
| Living soak audit | [alerts_audit.md](alerts_audit.md) |
| Per-alert forensics | [f2_cashtag_live_pair_sent_alerts_20260709.md](f2_cashtag_live_pair_sent_alerts_20260709.md) |
| Compact Groq spike (G2) | `playground/out/f2_intent_counterfactual/compact_market_intent_tuned.json` |
| Groq v3 counterfactual (S8) | `playground/out/f2_intent_counterfactual/compact_market_intent_v3.json` |
| Groq pool config snapshot (S9) | `playground/out/groq_shadow_delivery/five_key_soak.json` |
| Leading indicator (S1) | `playground/out/leading_indicator/gordo_replay.json` |
| Search silo (S3) | `playground/out/evidence_silo/search_hydration_gap.json` |
| Cohort fixture | `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` |
| Substrate vision | [general-social-substrate.md](general-social-substrate.md) |
| AI notes | [chatgpt_chat_1.md](../prompts/external/chatgpt_chat_1.md) |
| Groq rate limits | [groq_API_rate-limits.md](../prompts/external/GROQ/groq_API_rate-limits.md) |
| Spike code | `playground/tests/f2_groq_spike/`, `playground/tests/2026_stack_preliminary_spikes/` |

---

*End of architecture plan. Implementation tasks belong in phased prompts P0–P4 with spike gates.*
