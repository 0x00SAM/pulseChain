# TASK TITLE: Post-Implementation Review and Closure — 2026 Social–Market Intelligence Stack

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_22`
- **Task Type:** `implementation` (closure + verification; **not** `verification_only`)
- **Priority:** P0 — SMI-04, SMI-05, SMI-07, SMI-10, SMI-16, SMI-17; P1 — remaining SMI rows; P2 defer — SMI-19 (reverse Groq optional)
- **Target:** active branch; uncommitted 2026 SMI slice (~3.5k LOC across social substrate, Groq gate, leading indicator, search hydration)
- **Depends on:**
  - [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md) — architecture phases P0–P3
  - [`Resources/audits/midtask_steer.md`](../../audits/midtask_steer.md) — product philosophy + JSON schema (**filter irrelevant protocols; see §8**)
  - [`docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md`](../../../docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md)
  - `AGENTS.md` spikes-first contract + task-completion verification gate
  - Preliminary spikes S1–S9 via [`playground/out/2026_stack_preliminary/run_summary.json`](../../../playground/out/2026_stack_preliminary/run_summary.json)
- **Orthogonal sibling:** ScopeDex WS preset remediation (`21_*` when authored) — movement-hub health only; do not merge preset URL work into this prompt
- **Allowed production change:**
  - `config/config.yaml` — `twitterfetcher.social_substrate.*`, `argus_delivery.budgets`
  - `src/degenscope_v2/core/config.py` — `SocialSubstrateConfig`, Argus budget defaults
  - `src/degenscope_v2/social/{groq_key_pool,groq_market_intent_gate,leading_indicator,substrate_service,forward_paths,twitter_search_worker,f2_groq_shadow,f2_ranking_payload,signal_ranking}.py`
  - `src/degenscope_v2/catalyst/{social_evidence_consumer,cluster_evaluator}.py` — catalyst intel injection **only** if S2 spike row proceeds
  - `src/degenscope_v2/persistence/social_working_set_repository.py` — multi-chain CA inference for F1/hydration
  - `src/degenscope_v2/persistence/{store.py,migrations/031_groq_evaluations_generalized.sql}`
  - `src/degenscope_v2/pumpfun/listener.py` — movement-hub unify only
  - `src/degenscope_v2/web/main.py`, `src/degenscope_v2/alerting/message_formatter.py`
  - Focused tests under `tests/`; replay spikes under `playground/tests/` → sanitized JSON under `playground/out/2026_smi_closure/`
- **Forensic narrative:** task completion chat only — not markdown under `playground/out/`

## 2) Objective and Business Context

An implementing agent landed a **partial** 2026 Social–Market Intelligence slice: `GroqKeyPool`, `GroqSocialMarketIntelligenceGate` (redefined classifier per mid-task steer), F1/F2 intel hooks, search→working-set hydration, leading-indicator orchestration, migration `031`, and honest formatter headers. Transport and deterministic substrate paths remain primary; AI is one bounded decision component, not the alert decider.

**Product gap:** Jul 9 soak showed ~97% F2 FP, 0% search→WS hydration (S3), Groq shadow on wrong question + TPM exhaustion, and no leading-indicator lane. Architecture target: unified evidence, movement-first routing, compact Groq at escalation points, reverse-stem leading indicator, F2 Option B narrow forward.

**This prompt closes confirmed gaps** between architecture + steer intent and live code. Verify first (Mandatory Claim Verification Gate, §14), then complete workstreams A–E. Do not claim production Groq veto or leading-indicator enable until spike gates and tests pass.

**Runtime vs yaml:** `groq_social_market_intel_enabled` may be **effectively true at runtime** when yaml sets only `forward_f2_groq_shadow_enabled: true` (Pydantic `_sync_groq_intent_aliases` mirrors shadow → canonical when canonical key is absent). Closure must fix validator behavior **and** set explicit yaml keys — do not assume “not in yaml” means disabled.

**Mid-task steer authority (filtered):** treat steer as **actionability ontology + quote-first-class + abstain semantics**. **Do not** treat Virtuals, Moonshot, or other non-DegenScope protocols as launchpad registry truth — bind exemplar launchpads to [`config/launchpads/solana.yaml`](../../../config/launchpads/solana.yaml), [`config/launchpads/bsc.yaml`](../../../config/launchpads/bsc.yaml), and active ScopeDex presets (pump.fun, bags, launchlab, printr, fourmeme, uranus).

## 3) Investigation Findings Matrix

Verified against live branch (Jul 10, 2026). Rows **SMI-01–SMI-20**; closure agent must re-verify before edit (§14).

| ID | Finding | Evidence | Implication |
|----|---------|----------|-------------|
| **SMI-01** | Leading indicator lane dead | `getattr(config, "leading_indicator_enabled", False)` in `substrate_service.handle_movement_tick`; field absent from `SocialSubstrateConfig` and `config.yaml` | `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` never fires |
| **SMI-02** | Wrong engagement floor | `handle_leading_indicator` passes `min_engagement=self.config.min_anchor_engagement` (live **10**) vs architecture §8 **77** | Gordo-class filtering broken |
| **SMI-03** | R2 movement hub not unified | Pumpfun `listener.py` calls `handle_mint_tick` only; leading indicator only from ScopeDex `handle_movement_tick` | Pump-created movement skips leading indicator |
| **SMI-04** | Legacy shadow + new gate conflated | `forward_f2_groq_shadow_enabled: true` in yaml; `_sync_groq_intent_aliases` mirrors shadow → `groq_social_market_intel_enabled` when canonical key absent — **effective intel may be on without explicit yaml key** | Dual Groq paths; violates D1; 429 risk; accidental production veto |
| **SMI-05** | Groq evaluations never persisted | `record_groq_evaluation` in `store.py`; **zero** call sites in `src/` (shadow uses `record_f2_groq_shadow_evaluation` only) | P0 audit trail missing for canonical classifier |
| **SMI-06** | `groq_evaluations` retention unwired | `groq_evaluations_retention_days` in config; `maintenance_tick` prunes traces/search only | Table growth |
| **SMI-07** | F2 Option B narrow gates off | `forward_f2_require_cashtag_or_launch_kw`, `forward_f2_min_pair_score` via `getattr` defaults False/0; not in Pydantic | ~97% FP class unchanged |
| **SMI-08** | F1 quote context missing | `_maybe_enqueue_f1` hardcodes `quoted_text=None`; F2 resolves quoted text in `maybe_enqueue_f2` | Quote-first-class incomplete on F1 |
| **SMI-09** | Catalyst Groq intent missing | No groq/intel integration in `src/degenscope_v2/catalyst/` | P2 incomplete; corroboration engagement-only |
| **SMI-10** | New-module tests missing | Existing social tests (`test_social_forward_paths.py`, `test_social_substrate_*`, etc.) do **not** cover `GroqKeyPool`, `GroqSocialMarketIntelligenceGate`, `leading_indicator`, F2 narrow gates, hydration replay, or intel persistence | `AGENTS.md` blocker for new contracts |
| **SMI-11** | Steer noise in classifier prompt | `SOCIAL_MARKET_INTEL_SYSTEM_PROMPT` lists Virtuals, Moonshot | Scrub; use DegenScope launchpad vocabulary |
| **SMI-12** | Argus budgets incomplete | `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` budget only `chain_id=solana` in `core/config.py` | BSC/TON need chain-scoped rows |
| **SMI-13** | Search hydration unproven | S3 baseline `playground/out/evidence_silo/search_hydration_gap.json` — 0% overlap | Re-run replay before P2 closed |
| **SMI-14** | Groq production gate not met | Architecture §1: v3 50% TP kill; `compact_market_intent_tuned.json` | Keep `groq_social_market_intel_enabled: false` until S8 replay on `v1_social_market_intel_2026_07_10` passes TP kill &lt;20% |
| **SMI-15** | P4 shadow deletes untouched | D1 F2 stem-pick shadow, D2 narrative writer, D3 entity graph | Out of scope unless zero call-site spike proves safe |
| **SMI-16** | F1 intel gate inconsistent with F2 | `_maybe_enqueue_f1` checks only `actionable` / `actionability == "none"`; **does not** call `_should_block_on_intel` | F1/F2 fail-closed semantics diverge when intel enabled |
| **SMI-17** | F2 shadow burns TPM on non-alerts | `_schedule_f2_groq_shadow` runs after **every** `resolve_f2_cashtag_alert`, not only `result.alert_eligible` | Contradicts P0 escalation-only; amplifies 429 pressure |
| **SMI-18** | Leading-indicator syndication flag untyped | `leading_indicator_quote_syndication_mandatory` via `getattr`; absent from `SocialSubstrateConfig` | Mandatory-quote warnings not configurable; ingest syndication still partial |
| **SMI-19** | Reverse-stem Groq not wired | `handle_reverse_movement` enqueues without intel eval; architecture §4 optional Groq on reverse | Defer unless closure capacity (P2 optional) |
| **SMI-20** | `schema.sql` out of sync with migration 031 | `groq_evaluations` in migration only; absent from `persistence/schema.sql` | Fresh-env drift; sync when persisting evals |

### Architecture context (DegenScope-relevant lanes)

```mermaid
flowchart TD
  subgraph ingest [Ingest]
    WH[TwitterFetcherWebhook]
    LP[LaunchpadWebhook]
    WS[SocialEvidenceStore]
    SEARCH[TwitterSearchWorker]
  end
  subgraph movement [MovementHub]
    SDX[ScopeDexWorker handle_movement_tick]
    PMP[PumpfunListener mint_tick]
  end
  subgraph deterministic [DeterministicStage1]
    F1[F1_CAExact]
    F2[F2_NarrowForward]
    ARM[F3_ArmedWatch]
    REV[ReverseStem]
    LEAD[LeadingIndicator]
  end
  subgraph groq [GroqBoundary]
    POOL[GroqKeyPool]
    GATE[GroqSocialMarketIntelligenceGate]
  end
  subgraph market [MarketLanes]
    CAT[CatalystCluster]
    SDXAL[ScopeDexArgus]
    PUMP[PumpfunAttention]
  end
  WH --> WS
  LP --> WS
  SEARCH -->|"S3 hydrate"| WS
  SDX --> LEAD
  PMP --> ARM
  PMP -.->|"SMI-03 gap"| LEAD
  WS --> F1
  WS --> F2
  SDX --> REV
  SDX --> LEAD
  F1 --> GATE
  F2 --> GATE
  LEAD --> GATE
  GATE --> POOL
  CAT -.->|"SMI-09 gap"| GATE
  F1 --> SDXAL
  F2 --> SDXAL
  LEAD --> SDXAL
```

## 4) Spike Reference Matrix

| Workstream | Spike / replay | Artifact path | Reuse instruction |
|------------|----------------|---------------|-------------------|
| P0 prompt quality | S8 / G2 counterfactual | `playground/out/f2_intent_counterfactual/compact_market_intent_tuned.json` | Re-run on `v1_social_market_intel_2026_07_10` before enabling gate; record TP kill / FP block |
| P0 capacity | S9 | `playground/out/groq_shadow_delivery/five_key_soak.json` | Document 1 org vs target N≥5; do not claim capacity PASS |
| P2 hydration | S3 | `playground/out/evidence_silo/search_hydration_gap.json` | Re-run after hydration code; target overlap &gt; 0, idempotent upsert |
| P3 Gordo | S1 | `playground/out/leading_indicator/gordo_replay.json` | Replay with syndication + engagement 77 |
| P2 catalyst | S2 | `playground/out/catalyst_intent/pending_cases.json` | Baseline before catalyst Groq; PROCEED row required for Workstream C catalyst slice |
| Stratified bank | Architecture §10 | `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` + operator soak labels | FP block ≥80%, TP kill &lt;20% before production enable |
| Inventory | run summary | `playground/out/2026_stack_preliminary/run_summary.json` | Cross-check spike ids before claiming closed |

New closure artifacts (if authored): `playground/out/2026_smi_closure/{hydration_replay,gordo_replay_v2,intel_counterfactual_v1}.json`

## 5) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, [`Resources/prompts/prompt_structure.md`](../prompt_structure.md)
- [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md) — phases P0–P4, interface matrix, lane catalog §4
- [`Resources/audits/midtask_steer.md`](../../audits/midtask_steer.md) — filtered per §2 and §8
- [`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`](../modern_degenscope_prompt_pack/03_discrepancy_log.md)
- `config/config.yaml` — `twitterfetcher.social_substrate`, `argus_delivery.budgets`
- `config/launchpads/solana.yaml`, `config/launchpads/bsc.yaml`
- `src/degenscope_v2/core/config.py` — `SocialSubstrateConfig`, `ArgusDeliveryBudgetRule`
- `src/degenscope_v2/social/groq_key_pool.py` — `GroqKeyPool`, `config_lint_groq_pool`
- `src/degenscope_v2/social/groq_market_intent_gate.py` — `GroqSocialMarketIntelligenceGate`, `GROQ_COMPACT_PROMPT_VERSION`
- `src/degenscope_v2/social/leading_indicator.py` — `evaluate_leading_indicator`
- `src/degenscope_v2/social/substrate_service.py` — `handle_movement_tick`, `handle_leading_indicator`, `_evaluate_market_intel_for_row`, `_maybe_enqueue_f1`, `maybe_enqueue_f2`
- `src/degenscope_v2/social/forward_paths.py` — `resolve_f2_cashtag_alert` narrow parameters
- `src/degenscope_v2/social/f2_groq_shadow.py` — legacy stem-pick shadow (D1 delete target); persists via `record_f2_groq_shadow_evaluation` while canonical path does not
- `src/degenscope_v2/social/f2_ranking_payload.py` — F2 ranking payload builder used by forward paths
- `src/degenscope_v2/social/signal_ranking.py` — deterministic F2 ranking (Groq does not replace)
- `src/degenscope_v2/social/twitter_search_worker.py` — `_hydrate_working_set_from_search_tweet`
- `src/degenscope_v2/catalyst/social_evidence_consumer.py` — `passes_corroboration_gate`
- `src/degenscope_v2/catalyst/cluster_evaluator.py` — corroboration call sites (~260, ~322); catalyst intel injection target
- `src/degenscope_v2/persistence/social_working_set_repository.py` — WS upsert + multi-chain CA inference
- `src/degenscope_v2/persistence/store.py` — `record_groq_evaluation`, `prune_groq_evaluations`, `record_f2_groq_shadow_evaluation`
- `src/degenscope_v2/persistence/migrations/031_groq_evaluations_generalized.sql`, `src/degenscope_v2/persistence/schema.sql` — keep in sync
- `src/degenscope_v2/scopedex/worker.py` — `handle_movement_tick` caller
- `src/degenscope_v2/pumpfun/listener.py` — mint tick → substrate
- `src/degenscope_v2/web/main.py` — Groq pool + gate lifecycle
- `src/degenscope_v2/alerting/message_formatter.py` — `_social_substrate_default_header`
- `docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md` — update §2.4 (leading indicator exists, flag-gated) and §4 lane catalog stale “PROPOSED” row
- `docs/knowledge-base/08-alerting-catalyst.md` — sync only if closure changes catalyst/social lane copy
- Existing tests (non-regression): `tests/test_social_forward_paths.py`, `tests/test_social_substrate_mint_suffix.py`, `tests/test_social_movement_single_fire.py`, `tests/test_catalyst_corroboration_regression.py`

## 6) Scope Contract

### In scope — five workstreams

**A — P0 Groq classifier closure (SMI-04, SMI-05, SMI-06, SMI-11, SMI-14, SMI-16, SMI-17, SMI-20, E)**

- Persist **every** evaluation via `PersistenceStore.record_groq_evaluation` — success, `pre_filter`, provider error, fail-closed, fail-open — including deterministic pre-filter short-circuits inside `GroqSocialMarketIntelligenceGate.evaluate`; inject `store` at substrate or gate boundary
- Wire `prune_groq_evaluations` into `SocialSubstrateService.maintenance_tick` using `groq_evaluations_retention_days`
- Sync `groq_evaluations` DDL into `persistence/schema.sql` to match migration `031` (integrity baseline for new checkouts)
- Set `forward_f2_groq_shadow_enabled: false` in yaml; guard `_schedule_f2_groq_shadow` — run **only** when shadow explicitly enabled **and** canonical intel disabled; never on every F2 resolve when `alert_eligible` is false
- Fix `_sync_groq_intent_aliases`: **do not** auto-enable `groq_social_market_intel_enabled` from shadow flag; document rollback in `03_discrepancy_log.md`
- Enforce `groq_queue_limit_per_min` in gate or pool before provider HTTP (config field exists on `SocialSubstrateConfig`)
- Unify F1 blocking with F2: `_maybe_enqueue_f1` must use `_should_block_on_intel` (actionability threshold + optional signal allowlist)
- Scrub Virtuals/Moonshot from `SOCIAL_MARKET_INTEL_SYSTEM_PROMPT` and `_ACTIONABLE_MARKERS`; align exemplars with live launchpad registry
- Explicit `groq_social_market_intel_enabled: false` in yaml until S8 replay PASS

**B — P1 F2 narrow + formatter (SMI-07, SMI-10)**

- Add typed `SocialSubstrateConfig` fields: `forward_f2_require_cashtag_or_launch_kw`, `forward_f2_min_pair_score` (schema default **80**), `forward_f2_disable_fuzzy_without_literal`, `forward_f2_launch_keywords`
- Yaml: ship **off-by-default** with commented soak-recommended Option B values (architecture §2.3 Option B)
- Replace `getattr` hacks in `substrate_service._evaluate_forward_paths` with typed config
- Focused pytest: phrase-only / fuzzy-meta abstain; `pair_score_below_floor`; formatter honest header for Alert 19 class

**C — P2 Search hydration + catalyst intel (SMI-09, SMI-13)**

- Re-run S3 hydration replay; prove content exclusion (I7) before WS upsert, idempotent upsert by `tweet_id`, overlap &gt; 0 vs baseline
- Catalyst Groq: inject gate at `cluster_evaluator.py` corroboration escalation (after `passes_corroboration_gate` / pending path) **only** if S2 spike documents PROCEED; otherwise record `unknown-needs-spike` in chat — no guesswork

**D — P3 Leading indicator production wire (SMI-01, SMI-02, SMI-03, SMI-08, SMI-12, SMI-18)**

- Add typed config: `leading_indicator_enabled`, `leading_indicator_min_engagement` (default **77**), `leading_indicator_quote_syndication_mandatory`
- Fix `handle_leading_indicator` to use `leading_indicator_min_engagement`, not `min_anchor_engagement`
- Unify movement entry: route Pumpfun mint ticks through `handle_movement_tick` (build `MovementAnchor` from mint tick) preserving F3 armed-watch priority — when armed watch **fires**, leading indicator correctly skips (spec); when armed **abstains**, leading + reverse still run
- Wire F1 quoted text: resolve via syndication or quoted row like F2/leading paths — remove hardcoded `quoted_text=None` in `_maybe_enqueue_f1`
- Add Argus `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` budget rows for `chain_id` **bsc** and **ton** (mirror Solana cap pattern)
- Gordo replay spike + focused pytest for engagement floor and abstain paths

**E — P0 production safety defaults**

- Document enable checklist in chat + discrepancy log: N-org pool lint, S8 replay PASS, persistence wired, tests green, shadow disabled
- Update stale REVIEW doc §2.4 (leading indicator now in code, flag-gated)

### Out of scope

- P4 narrative clusterer writer delete, entity graph runtime delete (D2/D3) — follow-up spike
- Trading webhook / execution path changes (P3 execution-isolated)
- ScopeDex WS preset remediation (`21_*`)
- Remote deploy; enabling `groq_social_market_intel_enabled: true` without S8 PASS
- Forensic markdown under `playground/out/`

### Non-goals

- Do not weaken `content_exclusion` globally to fix hydration
- Do not reintroduce F2 stem-pick digest prompt as hot path
- Do not claim AI decides Telegram delivery — deterministic pipeline remains authoritative

## 7) Behavior Contract

### Workstream A — Groq classifier persistence and shadow decoupling

- **Current:** Gate evaluates in-process; shadow schedules on **every** F2 resolve when `forward_f2_groq_shadow_enabled: true` (shadow persists via `record_f2_groq_shadow_evaluation`); canonical path has **no** `record_groq_evaluation` writes; validator may mirror shadow → canonical intel; F1 skips `_should_block_on_intel`
- **Required:** Every eval persisted (including pre_filter); shadow off or alert_eligible-only; canonical intel decoupled; F1/F2 share `_should_block_on_intel`; `schema.sql` aligned with migration `031`; prompt vocabulary DegenScope-accurate; intel disabled by default until S8 PASS
- **Input/output:** `MarketIntelligenceResult` → `record_groq_evaluation` row with lane, status, actionable, actionability, market_signal_type, reason_codes, prompt_version
- **Pattern reference:** `store.record_groq_evaluation`; anti-pattern: `_schedule_f2_groq_shadow` + canonical gate both hot
- **Integration:** `GroqSocialMarketIntelligenceGate.evaluate`, `substrate_service.maintenance_tick`, `web/main.py` lifecycle

### Workstream B — F2 Option B narrow forward

- **Current:** Narrow parameters exist in `forward_paths.resolve_f2_cashtag_alert` but config defaults leave gates off
- **Required:** Typed config fields; phrase-only / fuzzy-only abstain when `forward_f2_require_cashtag_or_launch_kw`; `pair_score &lt; forward_f2_min_pair_score` abstains; formatter does not imply `$` cashtag on phrase stems
- **Pattern reference:** architecture §2.3 Option B; `message_formatter._social_substrate_default_header`
- **Integration:** `substrate_service._evaluate_forward_paths` → `maybe_enqueue_f2`

### Workstream C — Search hydration and catalyst intel

- **Current:** `_hydrate_working_set_from_search_tweet` implemented; S3 baseline 0% overlap; catalyst corroboration engagement-only
- **Required:** Replay proves hydration + exclusion; catalyst intel only with S2 PROCEED
- **Pattern reference:** `twitter_search_worker._hydrate_working_set_from_search_tweet`; `social_evidence_consumer.passes_corroboration_gate`
- **Integration:** search worker → `social_tweet_working_set`; catalyst cluster evaluator

### Workstream D — Leading indicator lane

- **Current:** `evaluate_leading_indicator` + `handle_leading_indicator` + formatter branch exist; disabled; wrong engagement wiring; pump path calls `handle_mint_tick` only; syndication mandatory flag untyped
- **Required:** Config-enabled lane fires `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` on movement + stem match with floor 77; pump and ScopeDex share `handle_movement_tick`; F1 passes quoted context; per-chain Argus budgets; armed-watch fire still suppresses leading (by design)
- **Pattern reference:** `leading_indicator.evaluate_leading_indicator`; `substrate_service.handle_movement_tick` F3-then-reverse-then-leading order
- **Integration:** `scopedex/worker.py`, `pumpfun/listener.py`, `message_formatter`

### Workstream E — Production safety defaults

- **Current:** Implicit enable via validator mirror; no documented enable checklist
- **Required:** Explicit false defaults; discrepancy log entry for shadow/intel split; REVIEW doc stale row fixed
- **Pattern reference:** architecture §9 P0 gates; `03_discrepancy_log.md` rollback entries

## 8) Implementation Rules

- **Spikes-first:** re-run or extend matrix spikes before claiming P2/P3/P0 prompt gates closed (`AGENTS.md`)
- **Mid-task steer filter:** Virtuals, Moonshot, and other non-registry protocols are **steer examples only** — production prompt and markers use bags, pump.fun, launchlab, printr, fourmeme, uranus per `config/launchpads/*.yaml`
- **AI boundary:** Groq returns structured semantics; deterministic rules own pair resolution, liquidity, chain validation, engagement, movement, dedupe, Argus budgets
- **Fail semantics:** F1/F2 fail-closed when intel enabled and `_should_block_on_intel` returns true; leading indicator fail-open (enrichment only); gate flag on without injected pool → log `substrate_market_intel_enabled_without_gate`, deterministic path continues
- **Imports:** `degenscope_v2.*` absolute only; strict mypy on `src/`
- **Persistence:** use `PersistenceStore`; no ad hoc SQLite from social modules
- **Config changes:** record in `03_discrepancy_log.md` with rollback path
- **Tests:** add focused pytest for every new public contract touched; no trivial asserts
- **Multi-chain:** preserve BSC fourmeme mint suffix filtering on F2/catalyst (`filter_cluster_members_by_mint_suffix` / `mint_suffix_filter`) — non-regression on existing `test_social_substrate_mint_suffix.py`
- **Forensic bundle:** failure taxonomy, enable checklist, operator message samples — **chat only**

## 9) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
poetry run pytest tests/test_social_forward_paths.py tests/test_social_substrate_mint_suffix.py tests/test_social_movement_single_fire.py tests/test_catalyst_corroboration_regression.py -q
poetry run pytest tests/ -k 'groq or leading_indicator or f2_narrow or search_hydration or market_intel' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "record_groq_evaluation|record_f2_groq_shadow|forward_f2_groq_shadow_enabled|groq_social_market_intel_enabled|leading_indicator_enabled|forward_f2_min_pair_score|leading_indicator_min_engagement|_should_block_on_intel" src/ config/
rg -n "Virtuals|Moonshot" src/degenscope_v2/social/groq_market_intent_gate.py
# Re-run spikes per §4 matrix; write sanitized JSON to playground/out/2026_smi_closure/
```

**Bounded live assertions (when service + credentials available):**

- `groq_pool_initialized` log with keys_configured; `substrate_market_intel_evaluated` on F2 replay fixture
- `search_hydration_upserted` after outbound search hit
- `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` plan only when `leading_indicator_enabled: true` in test config — not production enable without S1+S8

## 10) Acceptance Evidence Contract

Deliver **requirement traceability table** in task completion chat:

| Requirement | Implemented | Verified | Gaps / follow-up |
|-------------|-------------|----------|------------------|
| SMI-01 … SMI-20 | file/symbol refs | test, spike, or gate command | owner prompt or deferred |

**Success criteria summary:**

- Shadow disabled or alert_eligible-only; canonical intel decoupled from shadow validator mirror
- `record_groq_evaluation` called on all eval paths (including pre_filter); prune wired; `schema.sql` synced
- F1 uses `_should_block_on_intel` same as F2
- F2 narrow fields in Pydantic + tests; defaults preserve pre-change behavior when flags false
- S3 hydration replay shows overlap improvement; exclusion before upsert proven
- Leading indicator config exists; engagement 77; movement hub unified; Argus BSC/TON rows
- F1 passes quoted context to intel gate
- `groq_social_market_intel_enabled: false` in yaml unless S8 documents PASS
- Python gates pass; focused pytest added
- `03_discrepancy_log.md` updated for behavioral config changes

## 11) Deliverables

- Code + config closure for workstreams A–E (as applicable per spike gates)
- Focused tests under `tests/`
- Sanitized replay JSON under `playground/out/2026_smi_closure/` (machine-readable only)
- `03_discrepancy_log.md` entries for shadow/intel split and any enable posture
- Stale fix: `REVIEW_2026_social_market_intelligence_stack.md` §2.4 and architecture audit §4 leading-indicator “PROPOSED” row
- Forensic artifact bundle in **chat** (not disk markdown)

## 12) Requirement Traceability Map

| Architecture phase | Finding IDs | Workstream | Verification |
|------------------|-------------|------------|--------------|
| P0 Groq pool + gate + persist | SMI-04, SMI-05, SMI-06, SMI-11, SMI-14, SMI-16, SMI-17, SMI-20 | A, E | S8, S9, `record_groq_evaluation` rg, mypy |
| P1 F2 narrow + formatter | SMI-07, SMI-10 | B | pytest narrow gates, formatter samples |
| P2 Hydrate + catalyst | SMI-09, SMI-13 | C | S3 replay, S2 gate |
| P3 Leading indicator | SMI-01, SMI-02, SMI-03, SMI-08, SMI-12, SMI-18 | D | S1 Gordo replay, pytest, Argus rg |
| Optional reverse Groq | SMI-19 | defer | architecture §4 optional lane |
| P4 Delete/shadow | SMI-15 | deferred | call-site spike |

## 13) Blocking Conditions

Block completion if any of:

- `groq_social_market_intel_enabled: true` in yaml without S8 replay PASS on `v1_social_market_intel_2026_07_10`
- Legacy `_schedule_f2_groq_shadow` still hot on non-`alert_eligible` F2 resolves when shadow enabled
- `record_groq_evaluation` missing on any eval path (including pre_filter) after Workstream A
- F1 intel blocking does not use `_should_block_on_intel` after Workstream A
- `leading_indicator_enabled: true` with engagement floor still wired to `min_anchor_engagement` (10)
- F2 narrow shipped enabled in production yaml without soak-recommended values documented in discrepancy log
- Catalyst Groq landed without S2 PROCEED row
- Hydration claimed fixed without S3 re-run artifact
- Zero focused tests for new public contracts
- Virtuals/Moonshot remain in production classifier prompt
- Mandatory Python gates skipped without documented cause
- Missing AGENTS.md traceability table in completion chat

## 14) Mandatory Claim Verification Gate

Before any edit, the agent **must** confirm live repository state matches this prompt. Stop and record prompt claim vs observed reality in chat + `03_discrepancy_log.md` if mismatched.

1. **Groq persistence:** `rg record_groq_evaluation src/` — expect canonical call sites **zero** pre-fix; shadow may call `record_f2_groq_shadow_evaluation` only; read `store.record_groq_evaluation` signature; confirm migration `031` applied (`schema_migrations` or table exists)
2. **Shadow vs intel:** read yaml `forward_f2_groq_shadow_enabled`; load config via Pydantic and print **effective** `groq_social_market_intel_enabled` after `_sync_groq_intent_aliases` — do not trust yaml absence alone
3. **F2 shadow scope:** confirm `_schedule_f2_groq_shadow` runs before `alert_eligible` check in `_evaluate_forward_paths`
4. **Leading indicator:** `rg leading_indicator_enabled` — confirm absent from Pydantic/yaml; read `handle_leading_indicator` `min_engagement=` argument
5. **Movement hub:** read `pumpfun/listener.py` (`handle_mint_tick`) vs `scopedex/worker.py` (`handle_movement_tick`)
6. **F1 quotes + blocking:** read `_maybe_enqueue_f1` (`quoted_text=None`, intel block path) vs `maybe_enqueue_f2` (`_should_block_on_intel`)
7. **Classifier prompt:** read `SOCIAL_MARKET_INTEL_SYSTEM_PROMPT` for Virtuals/Moonshot
8. **Argus budgets:** `rg SCOPE_SOCIAL_LEADING_INDICATOR_ALERT config/ src/degenscope_v2/core/config.py`
9. **Tests:** list `tests/test_social_*.py` — confirm no groq/leading/narrow coverage pre-fix
10. **Spike baselines:** open `search_hydration_gap.json`, `gordo_replay.json`, `compact_market_intent_tuned.json`, `sent_alert_cohort.json` under `playground/out/f2_intent_counterfactual/` — do not assume PASS
11. **Schema sync:** `rg groq_evaluations src/degenscope_v2/persistence/schema.sql` — expect miss pre-fix
12. **Steer filter:** cross-check launchpad exemplars against `config/launchpads/solana.yaml`

Label any unspiked provider behavior `unknown-needs-spike`. Structural success (files exist) is not semantic proof (lane fires, persistence writes, gates enforce).
