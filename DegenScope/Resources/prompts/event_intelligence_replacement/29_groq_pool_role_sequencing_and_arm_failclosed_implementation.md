# TASK TITLE: Groq Pool Death-Spiral Break, Role A→S Sequencing, Persistence, and Arm Fail-Closed

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_29`
- **Task Type:** `implementation` (spikes-first only where a claim remains `unknown-needs-spike` after re-reading live modules + prior soak SQLite/logs; most contracts below are already claim-verified in investigation)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding behavior contract)
  - `.cursor/plans/soak_feedback_forensics_24a3fd85.plan.md` §2a (forensic narrative; do not re-derive TPM/probe math from scratch)
  - Investigation Findings Matrix and Spike Reference Matrix below
  - Live modules in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (Python style, spikes-first, PersistenceStore/Redis authority, task completion verification gate)
  - Free-tier rate-limit authority: `Resources/prompts/external/GROQ/groq_API_rate-limits.md`
  - Capacity model comments and constants in `src/degenscope_v2/social/groq_key_pool.py`
  - Sibling Early hardening already in flight or landed: prompt `28` (Role S **SKIPPED** fail-closed, news-wire raise-bar, OCR identity). This prompt owns **FAILED/UNAVAILABLE** arm fail-closed, pool 429 behavior, Role A persistence, and A→S sequencing. Coordinate if both edit `DecisionAggregator._decide_outcome` / `InterpretationPipeline.interpret` in the same branch.
- **Depends on:** Event Intelligence sole Telegram owner (`20`/`21` lineage); does **not** depend on Pump Attention (`27`)
- **Parallel track:** `26` (soak semantic/mint/UI) and `28` (Early news-wire/OCR) — do not regress their contracts; do not reopen legacy F2 delivery
- **Finding coverage:** `GROQ-POOL-01` … `GROQ-POOL-08`, `ROLE-SEQ-01` … `ROLE-SEQ-05`, `ARM-FC-01` … `ARM-FC-04`, `ROLE-S-HOLE-01` … `ROLE-S-HOLE-05` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  1. Provider-healthy free-tier orgs no longer enter a self-sustaining `keys_in_circuit=5` death spiral from cross-org 429 fan-out.
  2. Role A results are durably persisted like Role S so allow/block rate is measurable.
  3. Within one observation, Role S Groq HTTP runs only after Role A succeeds and does not block; Role S payload may be prepared concurrently for latency; other observations remain event-driven and non-blocking.
  4. Dual-lane material-hash re-eval remains for real text/entity enrichment but does not double-spend Groq when only `tweet_kind` / `text_complete` churns with unchanged text.
  5. When Role A or Role S is FAILED/UNAVAILABLE, Early / `arm_despite_role_block` cannot fire merely because a mint is selected; reason codes that say fail-closed must match behavior.
  6. Equity / cashtag-grounding / protocol Early holes from the Role S 2h sample are closed at aggregator (and Role S post-normalize where already patterned).
- **Allowed production change:**
  - `src/degenscope_v2/social/groq_key_pool.py`
  - `src/degenscope_v2/social/groq_role_gates.py` (`_call_groq_with_pool`, Role A evaluate path, structured 429 logging)
  - `src/degenscope_v2/social/groq_eval_claim.py` (claim/dedupe scoping for Role A parity and dual-lane spend policy)
  - `src/degenscope_v2/intelligence/interpretation/pipeline.py` (per-observation Role A then Role S sequencing; cross-observation concurrency preserved)
  - `src/degenscope_v2/intelligence/interpretation/role_s.py` (exception message logging; optional post-normalize grounding when local cashtags exist; persist path already present)
  - `src/degenscope_v2/intelligence/interpretation/aggregator.py` (real fail-closed for FAILED/UNAVAILABLE; equity risk_flag parity; protocol/major force-abstain)
  - `src/degenscope_v2/intelligence/material_hash.py` and/or dual-lane re-eval gate in `observation_ingest.py` / merge consumers only if required to implement “text/entity churn only” re-eval without inventing a second hash system
  - `src/degenscope_v2/persistence/store.py` (`record_groq_evaluation` / `has_groq_evaluation` consumers for Role A lane)
  - `src/degenscope_v2/core/config.py` + `config/config.yaml` for typed knobs with rollback defaults (429 alternate policy, dual-lane re-eval policy, sequential roles enable)
  - Focused tests under `tests/`
  - Optional bounded spike under `playground/tests/` → `playground/out/groq_pool_role_seq_spike/` (machine JSON only)
  - Discrepancy log entry in this series `03_discrepancy_log.md`
- **Out of scope:** applying content-exclusion keywords to curated user-tweet lanes (operator intentional); inventing a max-age “stale tweet” hard gate as the pool root fix; TwitterFetcher monitor mutation; trading enablement; paying Groq tier upgrades as a code change; rewriting Role S system prompt version unless a grounding post-normalize is insufficient; Scout vision model swap; editing legacy F2 pair resolution

## 2) Objective and Business Context

### What triggered this prompt

During pre-cutover soak, the five independent free-tier Groq orgs entered prolonged `groq_pool_exhausted` / `keys_in_circuit=5` states. Product Telegram continued to enqueue Early alerts with why-lines containing `role_a_unavailable_fail_closed`, `role_s_unavailable_fail_closed`, **and** `arm_despite_role_block` (example mint `Bgp5CHQ4NLssx944PDs55pPK29BkiWERPGqZJm1tpump`, observation `2077833076974260418`, decided `2026-07-16T19:09:51Z`). Operators correctly expected: (a) independent orgs do not share capacity; (b) when provider remaining TPM looks healthy, the process should recover; (c) “fail closed” must mean no Early.

A prior investigation (plan §2a + live SQLite/logs/header probes) already answered capacity vs stampede vs product holes. **Do not re-probe all five keys or re-sum the 15:43 burst unless live code disagrees with the Findings Matrix.**

### What the prior investigation already proved (consume; do not re-derive)

1. Five env keys resolve to five distinct secret values (`GROQ_API_KEY`, `_2`…`_5`; no `_1`). Live chat-completions headers match free-tier `llama-3.1-8b-instant`: TPM limit 6000, RPD limit 14400 (`x-ratelimit-limit-requests` is RPD per Groq docs). Pool constants in `groq_key_pool.py` match those limits.
2. While the process was thrashing, external pings still returned HTTP 200 with remaining TPM ≈5956 and RPD ≈14399 — provider capacity was not “empty for the day.”
3. The first large Role S success burst was `2026-07-16T15:42:48Z`–`15:44:04Z` (19 Role S successes ≈ 21k tokens in SQLite lane `semantic_claim_classifier`). Role A ran in parallel via `InterpretationPipeline` `asyncio.gather` but was never persisted, so SQLite understates org spend.
4. Cross-org amplification: `_call_groq_with_pool` on HTTP 429 calls `record_429` then retries other orgs (`max_retries=3`). At restart cascade `17:42:39Z`, all five `env_name`s opened circuits within ≈1.3s with distinct `retry_after` values — per-org provider signals, then pool-wide blackout.
5. Death spiral thereafter: circuit expiry → backlog of observations → concurrent Role A/S acquires → fan-out 429 → `keys_in_circuit=5` again. RPM (30/org) is the plausible binder when TPM remaining headers still look full.
6. Dual-lane material-hash re-eval is intentional when contents enrich, but the same tweet id can pay Role S twice when hashes differ (evidence: `2077781021446074779`, two successes ≈39ms apart, two `material_revision_hash` values). Role A has no `should_invoke_groq_evaluation` claim.
7. Aggregator labels `role_*_unavailable_fail_closed` only set blocked flags; `_credible_for_arm` still returns true when `selected is not None`, enabling `arm_despite_role_block`.
8. Last-2h Role S success sample (45 rows): ≈33 obvious correct `non_crypto` news. Capacity waste is mostly **correct non-actionable classification still paying Role S** (and parallel Role A), not mass Role S hallucination. Questionable holes are listed under `ROLE-S-HOLE-*`.
9. Operator consensus locked: persist Role A; per observation A HTTP then S HTTP only if A allows; S payload may be precomputed; cross-observation pipelines stay concurrent/event-driven; do not treat user-tweet term exclusion as a bug; do not treat ancient payload `source_occurred_at` as the pool root cause.

### Product goal

Restore trustworthy Early under free-tier Groq: spend Groq only when the cheaper Role A gate allows, stop stampeding independent orgs on 429, make fail-closed real, and close the equity/cashtag/protocol Early holes evidenced in the sample — without serializing the entire webhook pipeline behind one tweet.

### Architectural goal

Reuse existing pool acquire/record APIs, Role S `record_groq_evaluation` persistence, `should_invoke_groq_evaluation` claim helpers, and aggregator hard-abstain branches. Do not invent a second rate-limiter, a Redis-authoritative trade decision, or a new role model.

## 3) Investigation Findings Matrix

Treat these as **already evidenced**. Re-open cited modules before coding. If live code disagrees, stop, record discrepancy, and replan that slice.

| ID | Finding | Evidence (prior investigation) | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `GROQ-POOL-01` | Five keys are distinct orgs; live TPM/RPD headers match pool assumptions | Sequential ping all env keys; headers `limit-tokens=6000`, `limit-requests=14400` | `groq_key_pool.py`; `Resources/prompts/external/GROQ/groq_API_rate-limits.md` | Do not “fix” capacity by inventing shared quotas; fix client stampede/policy |
| `GROQ-POOL-02` | Provider remaining TPM can be nearly full while process reports `keys_in_circuit=5` | Live ping during thrash vs `groq_pool_429_circuit_open` / `groq_pool_exhausted` log volume | `logs/degenscope.log`, `logs/social.log` | Recovery is a client death-spiral problem, not “keys empty forever” |
| `GROQ-POOL-03` | 15:43 Role S burst stressed aggregate TPM; Role A spend invisible | SQLite `groq_evaluations` success token sums; pipeline `gather` | `data/degenscope.db`; `interpretation/pipeline.py` | Persist Role A; reduce parallel S spend |
| `GROQ-POOL-04` | 429 handling fans out across orgs and opens long circuits | `_call_groq_with_pool` 429 branch; `record_429` cap 120s; cascade timestamps 17:42:39Z | `groq_role_gates.py`; `groq_key_pool.py` | Stop multi-org rotate-on-429; fail the call after bounded alternate |
| `GROQ-POOL-05` | Circuit expiry + backlog re-creates blackout (death spiral) | Repeated `keys_in_circuit=5` after 18:40Z; Role S error≫success | soak logs + SQLite | Admission/cooldown on release; do not stampede RPM |
| `GROQ-POOL-06` | 429 bodies / which limit fired are not logged | 429 path logs only `retry_after` + env_name | `groq_role_gates.py` | Log redacted 429 message + rate-limit headers (no secrets) |
| `GROQ-POOL-07` | Media vision shares the same pool; Scout model has separate provider limits | `intelligence/media/vision.py` acquire via pool; model scout | `vision.py`; Groq docs scout row | Do not open 8b circuits from Scout 429 without model-aware accounting (bounded fix; secondary to fan-out) |
| `GROQ-POOL-08` | Exact-CA path already skips Role A+S | `EventCoordinator.evaluate_social_observation` `evaluate_role_a/s=False` when exact CA | `event_coordinator.py` | Preserve; sequencing change must not break exact-CA skip |
| `ROLE-SEQ-01` | Normal social path runs Role A and Role S concurrently | `InterpretationPipeline.interpret` builds gather for both | `pipeline.py` | Role A is not a spend gate today |
| `ROLE-SEQ-02` | Role S is persisted; Role A is not | `RoleSEvaluator.evaluate` → `store.record_groq_evaluation`; Role A path logs failure only | `role_s.py`; `groq_role_gates.py`; `store.py` | Persist Role A with lane `pre_pair_tweet_gate` (or existing Role A lane constant) |
| `ROLE-SEQ-03` | Dual-lane re-eval is hash-scoped; kind/complete churn can double Role S | `material_hash.py` fields; `has_groq_evaluation` hash match; tweet `2077781021446074779` | `material_hash.py`; `groq_eval_claim.py`; SQLite | Re-eval when text/entities change; suppress Groq when only kind/complete changes |
| `ROLE-SEQ-04` | Role A has no claim/dedupe helper | Only Role S calls `should_invoke_groq_evaluation` | `role_s.py`; `groq_eval_claim.py` | Role A must use the same claim helper (lane + hash policy aligned) |
| `ROLE-SEQ-05` | ≈92% of a broader Role S success window and most of last-2h successes are correctly non-actionable news | SQLite semantic_target mix; operator sample 33/45 CORRECT `non_crypto` | SQLite `groq_evaluations.raw_response_json` | Sequential A→S is the primary spend cut; do not “fix” Role S prompt first |
| `ARM-FC-01` | `role_*_unavailable_fail_closed` is a label; arm still occurs | Decision reasons for `2077833076974260418` include fail-closed **and** `arm_despite_role_block` | `intelligence_decisions`; `aggregator.py` | FAILED/UNAVAILABLE must abstain (no selected-only arm) |
| `ARM-FC-02` | `_credible_for_arm` returns true whenever `selected is not None` (except prompt-28 skip flag path) | `DecisionAggregator._credible_for_arm` | `aggregator.py` | Narrow credibility when roles FAILED/UNAVAILABLE; coordinate with `28` SKIPPED contract |
| `ARM-FC-03` | `$SPY` / TrendSpider class Early under unavailable roles | Soak Early + soak plan §2a | alerts + decisions | Same fail-closed as Bgp5 case |
| `ARM-FC-04` | Prompt `28` already targets Role S **SKIPPED** fail-closed | `28` findings `EI-EARLY-04`…`07` | prompt `28` | Do not regress SKIPPED handling; extend FAILED/UNAVAILABLE similarly |
| `ROLE-S-HOLE-01` | Equity `risk_flags: equity_headline` with `abstain=false` bypasses hard abstain that checks `reason_codes` only | `@jimcramer` tweets `2077833374131994654`, `2077819440951898484` | SQLite Role S raw + `aggregator.py` equity branch | Treat equity_headline in risk_flags **or** reason_codes; force abstain for SUCCESS `major_asset` even if model abstain=false |
| `ROLE-S-HOLE-02` | Local cashtags present but Role S emits `phrase_not_ticker` / `non_crypto` / `token_reference_strength=none` | `@sandyXBT` `2077824230465658930` `$ANSEM`; cashtags_json `[ansem]` | SQLite observation + Role S raw | Post-normalize / grounding: entities must not be denied as phrase-not-ticker without override |
| `ROLE-S-HOLE-03` | `protocol_product` + `abstain=false` can proceed toward Early without exact CA | `@sheriffexchange` `2077810779974218057`; `@PythNetwork` `2077812165864796547` | SQLite | No Early/arm for protocol_product without exact-CA force identity (align with existing major/protocol hard abstain patterns) |
| `ROLE-S-HOLE-04` | Thin `generic_crypto` replies with no cashtag/CA still `abstain=false` | `@ZoomerOracle` `2077816121026122159`; `@vanillafunk713` `2077814431011021020` | SQLite | No arm; A→S should often skip S if A blocks; aggregator must not arm without identity |
| `ROLE-S-HOLE-05` | AI product `@GeminiApp` labeled `protocol_product` but abstained correctly | `2077812539480748035` | SQLite | Prefer A block before S; optional semantic cleanup is secondary |

## 4) Spike Reference Matrix

| Change area | Spike / artifact (consume or extend) | What to reuse from existing code |
| --- | --- | --- |
| Pool capacity model | Consume: `05_latency_groq_market_budget_spike.md` + `05_spike_artifact_reference.md`; `Resources/prompts/external/GROQ/groq_API_rate-limits.md`; comments/constants in `groq_key_pool.py` | N-org TPM/RPM math; do not change busy_timeout or invent Redis rate authority |
| Pool budget envelopes | Consume if present: `playground/out/` groq pool budget artifacts referenced by `estimated_tokens_for_groq_lane` comments (`ROLE_A_TOKEN_ESTIMATE`, `ROLE_S_TOKEN_ESTIMATE`) | Lane reservation sizes already used by acquire |
| Role S contract | Consume: `08a_spike_artifact_reference.md`, `playground/out/role_s_spike/*` | Persistence lane naming, lean payload, claim helper |
| Dual-lane merge / hash | Consume: `04_spike_artifact_reference.md`, `material_hash.py` locked field list | Hash fields already define what “material” means |
| Early fail-closed sibling | Consume: prompt `28` + `playground/out/ei_gate_contract_spike/*` if present | SKIPPED fail-closed and news-wire raise-bar — extend, do not fork |
| Soak forensics narrative | Consume: `.cursor/plans/soak_feedback_forensics_24a3fd85.plan.md` §2a; this prompt’s Findings Matrix | Do not re-run full key census unless discrepancy |
| Optional validation spike | **Only if** 429 alternate/admission defaults cannot be chosen from logs: `playground/tests/groq_pool_role_seq_spike.py` → `playground/out/groq_pool_role_seq_spike/*.json` | Measure fan-out vs fail-fast under replayed 429 headers; no production import |

Spike rules (mandatory):

- Prefer evidence-first; new spikes only for unresolved provider/threshold questions.
- Machine-readable JSON under `playground/out/<spike>/` only; forensic narrative in completion chat.
- Do not import `playground/tests` into production.

## 5) Codebase Anchors

- `src/degenscope_v2/social/groq_key_pool.py`
- `src/degenscope_v2/social/groq_role_gates.py`
- `src/degenscope_v2/social/groq_eval_claim.py`
- `src/degenscope_v2/social/tweet_kind.py`
- `src/degenscope_v2/intelligence/interpretation/pipeline.py`
- `src/degenscope_v2/intelligence/interpretation/role_s.py`
- `src/degenscope_v2/intelligence/interpretation/aggregator.py`
- `src/degenscope_v2/intelligence/interpretation/role_adapters.py`
- `src/degenscope_v2/intelligence/event_coordinator.py`
- `src/degenscope_v2/intelligence/observation_ingest.py`
- `src/degenscope_v2/intelligence/material_hash.py`
- `src/degenscope_v2/intelligence/merge.py`
- `src/degenscope_v2/persistence/store.py` (`record_groq_evaluation`, `has_groq_evaluation`)
- `src/degenscope_v2/persistence/schema.sql` (`groq_evaluations`)
- `src/degenscope_v2/core/config.py` + `config/config.yaml` (`event_intelligence`, `groq_allowed_tweet_kinds`)
- `src/degenscope_v2/intelligence/media/vision.py` (shared pool; secondary)
- `Resources/prompts/external/GROQ/groq_API_rate-limits.md`
- `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md`
- `Resources/prompts/event_intelligence_replacement/28_ei_early_news_wire_ocr_arm_hardening_implementation.md`
- `.cursor/plans/soak_feedback_forensics_24a3fd85.plan.md`

## 6) Scope Contract

### In scope

- Break cross-org 429 fan-out death spiral with proven pool primitives.
- Persist Role A evaluations durably.
- Per-observation Role A then conditional Role S HTTP; preserve cross-observation concurrency.
- Tighten dual-lane Groq re-eval to text/entity material changes.
- Real aggregator fail-closed for FAILED/UNAVAILABLE; equity/protocol/cashtag grounding holes from Findings Matrix.
- Structured 429 / Role S exception observability (no secrets).
- Focused tests + mandatory Poetry gates; discrepancy log.

### Out of scope

- User-tweet keyword content exclusion; TF monitor CRUD; trading; paid Groq plan purchase as code; Role S full prompt rewrite; Scout model replacement; F2 ranking; re-deriving soak TPM tables already in Findings Matrix.

## 7) Implementation Changes (ordered)

### Change 1 — Real arm fail-closed when Role A/S FAILED or UNAVAILABLE

- **Findings:** `ARM-FC-01` … `ARM-FC-04`, `GROQ-POOL` product hole
- **Pattern reference:** Existing aggregator hard-abstain returns for major/protocol/non_crypto on Role S SUCCESS; prompt `28` contract that Role S SKIPPED must not arm via selected-only credibility (`_credible_for_arm` / `early_role_s_skip_fail_closed`). Extend the same fail-closed philosophy to FAILED/UNAVAILABLE without inventing a second outcome enum.
- **Behavior:** If Role A or Role S status is FAILED or UNAVAILABLE, do not return `ARM_FOR_MARKET` with `arm_despite_role_block` solely because a token candidate is selected. Abstain (epistemic / provider unavailable). Exact-CA force-identity paths that already skip roles remain governed by coordinator skip flags — verify live `event_coordinator` exact-CA behavior before changing.
- **Why:** Operator why-lines already claim fail-closed while Early still fires (Bgp5 sample).
- **Deliverable:** Aggregator decision contract + focused tests proving unavailable roles cannot Early-arm on selected mint alone.

### Change 2 — Break 429 cross-org fan-out and circuit death spiral

- **Findings:** `GROQ-POOL-02` … `GROQ-POOL-06`
- **Pattern reference:** Existing `GroqKeyPool.acquire` / `record_429` / `record_success` / per-org circuit fields; structured pool logs (`groq_pool_429_circuit_open`, `groq_pool_exhausted`). Keep SQLite out of the hot acquire path.
- **Behavior:** On HTTP 429 for an org, open that org’s circuit using provider `retry-after` (existing cap). Do **not** rotate through the remaining orgs for the same logical call in a way that can open all five circuits within one second. Prefer fail-fast for that call (raise/exhaust) after at most one carefully justified alternate under config, with default chosen to stop the observed stampede. Add admission/cooldown so simultaneous circuit expiry cannot release an unbounded backlog of acquires in one tick. Log 429 response error message (redacted) plus `x-ratelimit-*` and `retry-after` headers without logging Authorization or raw keys.
- **Why:** Independent orgs were blacked out by client fan-out while remaining TPM looked healthy externally.
- **Deliverable:** Updated `_call_groq_with_pool` + pool policy; tests for fan-out non-occurrence / single-org circuit isolation; discrepancy log for any default that differs from prior `max_retries=3` rotate-all behavior.

### Change 3 — Persist Role A to `groq_evaluations`

- **Findings:** `ROLE-SEQ-02`, `GROQ-POOL-03`
- **Pattern reference:** `RoleSEvaluator.evaluate` success/error persistence via `PersistenceStore.record_groq_evaluation` (lane, model, prompt_version, token fields, raw_response_json, material_revision_hash, status). Reuse the same store method and table; do not add a parallel table.
- **Behavior:** Every Role A HTTP attempt that completes or fails at the Groq boundary records a durable row with lane consistent with Role A’s existing lane name (`pre_pair_tweet_gate` / `ROLE_A_PROMPT_VERSION` contract). Include material_revision_hash when available from the intelligence observation. Success rows must carry usage tokens when the provider returns them.
- **Why:** Without Role A rows, block rate and org spend are unmeasurable; soak forensics were Role-S-blind on half the traffic.
- **Deliverable:** Role A persistence on success and classified failure; tests that a Role A evaluate writes a queryable row.

### Change 4 — Per-observation Role A then conditional Role S (cross-tweet non-blocking)

- **Findings:** `ROLE-SEQ-01`, `ROLE-SEQ-05`, operator consensus
- **Pattern reference:** `InterpretationPipeline.interpret` already isolates role tasks and uses async concurrency across coordinator invocations from ingest. Preserve event-driven ingest → coordinator per observation. Replace **within-observation** `asyncio.gather` of A and S with: await Role A; if A blocks (`crypto_trading_relevant` false / abstain / failed per existing Role A result semantics), skip Role S HTTP and surface a skipped/unavailable Role S assessment with explicit reason codes; if A allows, then Role S HTTP. Role S **user payload may be built before or during A** for latency, but `_call_groq_with_pool` for Role S must not run until A allows.
- **Why:** Most Role S successes in soak were correctly non-actionable; parallel S paid full TPM for work A should have gated.
- **Concurrency invariant:** One observation awaiting A must not block other observations’ pipelines (no global single-flight lock around all Groq). Per-org pool locks/acquire already serialize reservation; do not add a process-wide “one tweet at a time” gate.
- **Deliverable:** Pipeline sequencing + tests (A block ⇒ no Role S HTTP / no new Role S success row; A allow ⇒ Role S may run; two observations can proceed concurrently).

### Change 5 — Dual-lane Groq re-eval: text/entity material only; Role A claim parity

- **Findings:** `ROLE-SEQ-03`, `ROLE-SEQ-04`
- **Pattern reference:** `compute_material_revision_hash` locked fields; `should_invoke_groq_evaluation` + `has_groq_evaluation` hash scoping; dual-lane merge in `merge.py` / `observation_ingest` material revision re-eval. Keep intentional re-eval when text or entity sets change.
- **Behavior:** When the only material hash deltas are non-content fields such as `tweet_kind` and/or `text_complete` while `text`, cashtags, CAs, and name stems are unchanged, do not spend a second Role A+S pair. Implement via the smallest proven seam (hash policy, claim helper, or re-eval predicate) after Mandatory Claim Verification — do not invent a second fingerprint system. Role A must call the same claim helper family as Role S so dual-lane cannot double Role A unbounded.
- **Why:** Operator accepts richer `new_tweet` re-eval but soak showed near-simultaneous double Role S on hash churn.
- **Deliverable:** Documented predicate + tests with dual revisions that only flip kind/complete vs text change.

### Change 6 — Role S / aggregator holes from 2h sample

- **Findings:** `ROLE-S-HOLE-01` … `ROLE-S-HOLE-05`
- **Pattern reference:** Aggregator already hard-abstains when `"equity_headline" in role_s.reason_codes` and when Role S SUCCESS target is `major_asset` / `non_crypto` / `protocol_product` on some branches; pipeline already forces Role A `explicit_cashtag_or_ca=false` when no entities (EI-SOAK-07). Extend symmetrically.
- **Behavior:**
  1. Equity: hard abstain when `equity_headline` appears in **reason_codes or risk_flags**; when Role S SUCCESS `semantic_target=major_asset`, force abstain path even if model `abstain=false`.
  2. Cashtag grounding: when observation local cashtags are non-empty, do not accept Role S `phrase_not_ticker` + `token_reference_strength=none` as final epistemic denial without a deterministic override/normalize step (sandyXBT `$ANSEM` class).
  3. Protocol: `protocol_product` without exact-CA force identity must not Early-arm (`abstain=false` insufficient).
  4. Thin `generic_crypto` without cashtag/CA must not arm.
- **Why:** Sampled holes are concrete Early/risk paths even when pool is healthy.
- **Deliverable:** Aggregator (and Role S normalize if that is the live pattern) + regression tests named to the sample tweet ids / fixtures.

### Change 7 — Observability and config rollback

- **Findings:** `GROQ-POOL-06`, `ROLE-SEQ-02`
- **Pattern reference:** Existing structlog event names on pool/roles; `event_intelligence` config nesting in `config.yaml` / Pydantic models.
- **Behavior:** Role S failure logs must include exception message string (not only `error_type`) without secrets. Add typed config flags for sequential roles, 429 alternate policy, and dual-lane re-eval tighten with safe rollback defaults recorded in `03_discrepancy_log.md`.
- **Deliverable:** Logging + config + discrepancy entry.

## 8) Input / Output Contracts

### Role A persistence row

- **Input:** Role A evaluate request tied to observation id, material_revision_hash when on intelligence path, model/prompt version, provider usage or error.
- **Output:** Durable `groq_evaluations` row queryable by tweet_id + lane (+ hash when provided), mirroring Role S durability semantics.

### Per-observation role sequencing

- **Input:** `SocialObservation` (+ existing pipeline flags `evaluate_role_a` / `evaluate_role_s`).
- **Output:** Role A assessment always attempted when enabled; Role S assessment either SUCCESS/FAILED from HTTP, or SKIPPED/unavailable with explicit reason when A blocked or S disabled; never Role S HTTP before A allow when both enabled.

### Pool 429

- **Input:** HTTP 429 from Groq chat completions for one org key.
- **Output:** That org circuit opens; other orgs are not bulk-opened by rotate-all; caller receives explicit exhaustion/429 failure; structured log includes limit headers + redacted error body fields.

### Aggregator fail-closed

- **Input:** Role A/S assessments with status FAILED/UNAVAILABLE and optional selected candidate.
- **Output:** `ABSTAIN` (or non-arming outcome consistent with existing enums) — not `ARM_FOR_MARKET` + `arm_despite_role_block` from selected-only credibility.

## 9) Configuration and Integration

- Prefer `config/config.yaml` `event_intelligence` nested keys + `core/config.py` Pydantic validation.
- Defaults must stop the death spiral and false Early without requiring a paid Groq plan.
- Record behavioral default changes and rollback in `03_discrepancy_log.md`.
- Coordinate with prompt `28` if `early_role_s_skip_fail_closed` or `_credible_for_arm` already changed on the branch.

## 10) External Dependencies

- Groq Chat Completions HTTP API and rate-limit headers (documented in `Resources/prompts/external/GROQ/`).
- Existing `GroqKeyPool.from_env` secret loading (`SecretStr`, no key logging).
- SQLite via `PersistenceStore` only.
- Redis claim-once for Groq eval claims (fail-closed for spend as today’s helper documents).

## 11) Tests and Verification

Minimum focused coverage:

1. Unavailable Role A/S ⇒ no `arm_despite_role_block` / Early when mint selected.
2. Equity `risk_flags: equity_headline` and SUCCESS `major_asset` with `abstain=false` ⇒ abstain.
3. Local cashtag present ⇒ cannot finalize as `phrase_not_ticker` denial without override.
4. Protocol product without exact CA ⇒ no Early.
5. Role A persistence write on success/failure.
6. A blocks ⇒ Role S HTTP not called (mock pool/http).
7. Dual revision kind/complete-only ⇒ second Groq pair suppressed; text change ⇒ allowed.
8. 429 on org0 does not open circuits on all five via rotate-all (unit/fake transport).

Mandatory gates after Python edits:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Plus targeted `poetry run pytest` for the new tests. Record skipped/pre-existing failures with cause.

## 12) Acceptance Criteria

- Findings Matrix items each map to an implemented change or an explicit discrepancy deferral with owner.
- No Early why-line can jointly claim role unavailable fail-closed and `arm_despite_role_block` for FAILED/UNAVAILABLE roles.
- Pool policy no longer exhibits all-five circuit open from a single call’s retry rotation under test.
- Role A rows exist in `groq_evaluations` after evaluates.
- Pipeline is A-then-conditional-S per observation; cross-observation concurrency preserved.
- Dual-lane kind/complete-only churn does not double Groq spend.
- Equity/cashtag/protocol sample holes have regression tests.
- Discrepancy log updated; Poetry gates pass or failures recorded with cause.

## 13) Requirement Traceability (for completion report)

| Requirement | Implemented in | Verified by | Gaps / follow-up |
| --- | --- | --- | --- |
| Real fail-closed FAILED/UNAVAILABLE | Change 1 | tests + decision fixture | Coordinate `28` SKIPPED |
| Break 429 fan-out / death spiral | Change 2 | unit tests + log contract | Optional spike if defaults contested |
| Persist Role A | Change 3 | store/integration test | — |
| A→S sequencing, cross-tweet concurrent | Change 4 | unit tests | — |
| Dual-lane spend tighten + Role A claim | Change 5 | unit tests | — |
| Role S sample holes | Change 6 | regression tests | Prompt `26` mint/UI remains separate |
| Observability + config rollback | Change 7 | log assertions + discrepancy | — |

## 14) Mandatory Claim Verification Gate

Before writing any production code:

1. Re-read this prompt’s Findings Matrix and Spike Reference Matrix end-to-end.
2. Open every Codebase Anchor module cited for a Change you will touch; confirm symbol names, call order, and current fail-open/fail-closed behavior against live code (line anchors in chat plans go stale — trust live modules).
3. Confirm prompt `28`’s current branch state for `_credible_for_arm` / SKIPPED fail-closed so Changes 1 and 6 do not regress it.
4. Confirm `record_groq_evaluation` / `has_groq_evaluation` signatures and whether Role A lane defaults already exist in schema comments.
5. Confirm `_call_groq_with_pool` retry/exclude behavior and `record_429` circuit semantics before changing fan-out.
6. Confirm `compute_material_revision_hash` field set before implementing dual-lane spend tighten.
7. Re-verify sample tweet ids still exist in local SQLite if you use them as fixtures; otherwise rebuild fixtures from the Findings Matrix text contracts.
8. If any Pattern reference target does not exist or behaves differently than described, **stop that slice**, record it in `03_discrepancy_log.md`, and choose the nearest proven seam — do not invent a parallel rate limiter, role, or alert path.
9. Do not re-run multi-org TPM burn archaeology already settled in Findings Matrix unless live code contradicts it.
10. Only after the above checks pass for the slice in hand may implementation begin.

## 15) Completion Report Requirements

Follow the Task completion verification gate in `AGENTS.md` / `CLAUDE.md`: requirement traceability table, gates run, tests run, discrepancies, residual risks, and handoff notes for `26`/`28` overlap. Forensic narrative in chat only; machine JSON only under `playground/out/` when a spike was required.
