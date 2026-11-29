# TASK TITLE: One-Pass Implementation — 2026 SMI Groq Role A / B / C1 + Stage 0 Author Denylist

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_23`
- **Task Type:** `implementation`
- **Priority:** P0 — architectural placement fix for F2 false positives; P0 — TF spam author denylist on webhook ingest; P1 — Role B leading/reverse homonym; P1 — Role C1 catalyst corroboration; P1 — retire ill-posed F2 post-pair Groq and `f2_groq_shadow`
- **Authoritative plan:** [`.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md`](../../../.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md) (reviewed Jul 10, 2026 — do not edit the plan file; implement against it)
- **Parent readiness audit:** Groq utilization vs 2026 SMI vision (Phase 1 + Phase 2 playground complete; owner consensus locked)
- **Depends on:**
  - [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md)
  - [`docs/knowledge-base/08-alerting-catalyst.md`](../../../docs/knowledge-base/08-alerting-catalyst.md)
  - [`docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md`](../../../docs/knowledge-base/REVIEW_2026_social_market_intelligence_stack.md)
  - `AGENTS.md` / `CLAUDE.md` — spikes informed design; production promotion follows spike contracts
  - Phase 2 owner package: [`playground/out/groq_prompt_v2/readiness_report_phase2.json`](../../../playground/out/groq_prompt_v2/readiness_report_phase2.json)
- **Relationship to prompt 22:** Prompt 22 closed partial SMI slice gaps (persistence, shadow decoupling, leading-indicator config, F1/F2 v1 intel). **This prompt supersedes F2 Groq placement** — post-pair v1 SMI on F2 is removed; Role A pre-pair replaces it. Do not re-enable post-pair F2 blocking via `groq_social_market_intel_enabled`.
- **Allowed production change:**
  - `config/content_exclusion/blocked_authors.json` (new)
  - `config/config.yaml` — `twitterfetcher.social_substrate.*`; `scopedex.catalyst_cluster.groq_role_c1_catalyst_enabled`
  - `src/degenscope_v2/core/config.py` — `SocialSubstrateConfig`, `CatalystClusterConfig`
  - `src/degenscope_v2/social/content_exclusion.py`
  - `src/degenscope_v2/social/groq_role_gates.py` (new)
  - `src/degenscope_v2/social/groq_market_intent_gate.py`, `groq_key_pool.py`
  - `src/degenscope_v2/social/forward_paths.py`, `substrate_service.py`, `leading_indicator.py`
  - `src/degenscope_v2/social/twitter_search_worker.py`, `models.py`, `twitterfetcher_adapter.py` (read-only boundary reference)
  - `src/degenscope_v2/catalyst/cluster_evaluator.py`, `social_evidence_consumer.py`
  - `src/degenscope_v2/persistence/migrations/032_social_working_set_author_id.sql`, `schema.sql`, `social_working_set_repository.py`
  - `src/degenscope_v2/web/main.py`
  - Delete or fully retire `src/degenscope_v2/social/f2_groq_shadow.py` after decoupling imports
  - `playground/tests/extract_tf_author_blacklist.py` (regeneration helper only)
  - Focused tests under `tests/`; docs listed in Workstream G
- **Forensic narrative:** task completion chat only — not markdown under `playground/out/`

## 2) Objective and Business Context

Phase 1 and Phase 2 readiness work established that F2 false positives are primarily a **pipeline order bug**, not a post-pair prompt tuning problem. Today `resolve_f2_cashtag_alert` in `forward_paths.py` runs DexSearch (`enumerate_cluster`) before any semantic gate, then `maybe_enqueue_f2` optionally applies v1 social-market-intelligence on lane `f2_cashtag_live_pair` using a tweet-only payload from `build_social_market_intel_payload` in `groq_market_intent_gate.py` — an ill-posed question when lexical stem overlap binds the wrong pair.

Owner-approved correction:

1. **Stage 0** — port Twitter Fetcher launchpad spam author denylist (`blacklist_user_ids` / `blacklist_screen_names`) into a startup-loaded JSON bundle; apply on `tweet_detected`, `new_tweet`, `new_launchpad_tweet`, and search-evidence hydrate.
2. **Role A** — pre-pair Groq gate (`crypto_trading_relevant`) after anchor/quoted text is available, **before** stem ranking and DexSearch; fail-closed before any provider Dex call.
3. **Remove** post-pair F2 v1 SMI blocking unconditionally (not conditional on Role A flag).
4. **Role B** — movement-anchored homonym disambiguation on leading indicator (and optionally reverse stem); fail-open on leading indicator enqueue.
5. **Role C1** — catalyst cluster social corroboration when engagement gate fails; fail-closed consistent with existing `catalyst_corroboration` lane semantics in the gate module.
6. **Retire** `f2_groq_shadow` stem-pick shadow path.

Spike evidence accepted for Role A prompt (no further iteration): 92.5% FP block on six-hour F2 bank; 25% TP kill on four legacy allows (owner accepted borderline).

**Product invariant:** Deterministic rules own pair resolution, chain validation, engagement floors, movement, dedupe, and Argus budgets. Groq returns structured semantics at bounded escalation points only.

## 3) Investigation Findings Matrix

Verified against live branch Jul 10, 2026. Re-verify before edit (§15).

| ID | Finding | Evidence | Production implication |
|----|---------|----------|------------------------|
| **SMI-GROQ-01** | F2 DexSearch before semantic gate | `forward_paths.resolve_f2_cashtag_alert` calls `enumerate_cluster` in loop before return; `substrate_service.maybe_enqueue_f2` applies Groq after pair pick | Role A must insert after `build_f2_ranking_payload`, before `rank_stem_candidates` |
| **SMI-GROQ-02** | Post-pair F2 payload tweet-only | `groq_market_intent_gate.build_social_market_intel_payload` — no pair symbol, mint, or movement | Remove F2 `f2_cashtag_live_pair` blocking; never ask token-catalyst question post-pair on F2 |
| **SMI-GROQ-03** | Role A/B/C1 not in `src/` | No `groq_role_gates.py`; spike contracts in `playground/tests/groq_role_contracts.py` | Promote spike prompts/payloads to production module |
| **SMI-GROQ-04** | Stage 0 no author denylist | `content_exclusion.py` text-only; no `should_exclude_author`; webhook ingest except launchpad text on `new_launchpad_tweet` only | Extend engine; gate all three webhook events |
| **SMI-GROQ-05** | TF denylist source | TF `monitoring.launchpads.{pump_fun,bags_app,printr}.blacklist_user_ids` and screen names in reference `config.yaml` | Union+dedupe into `config/content_exclusion/blocked_authors.json` — **not** TF `monitor_validation.twitter_username_blocked_accounts` (grok/gork only) |
| **SMI-GROQ-06** | `author_id` not persisted | Migration 028 working set has `author_handle` only; adapter sets `SocialEvent.author_id` | Migration 032 + repository + merge rules |
| **SMI-GROQ-07** | `leading_indicator_should_escalate_groq` unused | Defined in `leading_indicator.py`; zero call sites in `src/` | Wire in `handle_leading_indicator` when escalation-only config true |
| **SMI-GROQ-08** | Catalyst no Groq | `CatalystClusterEvaluator` constructor in `web/main.py` has no `groq_gate`; engagement-only `passes_corroboration_gate` | Inject gate; Role C1 on corroboration failure path |
| **SMI-GROQ-09** | Shadow still wired | `_schedule_f2_groq_shadow` in `_evaluate_forward_paths` when shadow enabled and canonical intel disabled | Delete shadow module and call sites; keep historical table |
| **SMI-GROQ-10** | `groq_key_pool` imports shadow URL | `groq_key_pool.py` imports `GROQ_CHAT_COMPLETIONS_URL` from `f2_groq_shadow.py` | Move constant before shadow deletion |
| **SMI-GROQ-11** | Phase 1 post-pair v2 invalid for F2 | `playground/out/groq_prompt_v2/counterfactual_metrics.json` — deprecated for F2 conclusions | Do not promote v2_b post-pair prompt to F2 |
| **SMI-GROQ-12** | Six-hour F2 FP profile | `playground/out/groq_prompt_v2/six_hour_alert_sample.json`, `failure_taxonomy.json` — 54% news-ish authors; 1% anchor cashtag | Stage 0 + Role A address systemic class; do not optimize for single Aliens example |
| **SMI-GROQ-13** | F1 v1 SMI remains valid lane | `_maybe_enqueue_f1` uses `_should_block_on_intel` on lane `f1_exact_ca` with quoted text resolution | **Out of scope to redesign** — keep F1 on v1 SMI gated by `groq_social_market_intel_enabled` only |
| **SMI-GROQ-14** | Per-role flags absent | No `groq_role_a_pre_pair_enabled` etc. in `SocialSubstrateConfig` | Add flags; do not conflate with F1 master flag for Roles A/B/C1 |
| **SMI-GROQ-15** | Insertion map artifact | `playground/out/groq_prompt_v2/insertion_points_map.json` | Cross-check hot-path order against live modules same-day |
| **SMI-GROQ-16** | Author skip-forward-only leaves movement hole | TF downstream blacklist drops tweet at filter; DegenScope can upsert excluded rows while skipping `_evaluate_forward_paths` only | Author-excluded tweets must not enter working set **or** must be excluded from reverse/leading stem lookup — see WS1 under §7 and §7.8 |

### Architectural placement (approved sequence)

**F2 forward:** Stage0 (text + author) → working-set upsert → `build_f2_ranking_payload` → Role A (when enabled) → `rank_stem_candidates` + Option B narrow gates → DexSearch → deterministic enqueue (no post-pair Groq block).

**Movement:** `handle_movement_tick` → reverse lookup / leading indicator → Role B (when enabled) → alert enqueue (leading fail-open).

**Catalyst:** N mints move → evidence collection → `passes_corroboration_gate` → Role C1 if engagement fails (when enabled) → finalize or pend.

## 4) Spike Reference Matrix

Promote spike logic into `src/degenscope_v2.*` — do **not** import `playground/tests` from production. Adapt to lifecycle, typing, and `PersistenceStore` boundaries.

| Workstream | Spike module | Primary artifacts | Reuse instruction |
|------------|--------------|-------------------|-------------------|
| **WS1** Stage 0 author policy design | `playground/tests/stage0_author_policy_spec.py` | `playground/out/groq_prompt_v2/stage0_author_policy.json` | Insertion points and config key names; **seed list is TF denylist, not** `derived_from_6h_f2_sample.candidate_news_wire_handles` |
| **WS1** TF denylist extract | (implement `playground/tests/extract_tf_author_blacklist.py`) | Source: `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/config/config.yaml` launchpad sections | Union pump_fun + bags_app + printr IDs and screen names; dedupe; write `config/content_exclusion/blocked_authors.json` |
| **WS2–3** Role A contract + replay | `playground/tests/groq_role_contracts.py`, `playground/tests/spike_role_a_pre_pair.py` | `role_contracts.json`, `role_a_counterfactual_metrics.json`, `role_a_misclassified_samples.json`, `role_a_results_full.json` | Ship prompt version `role_a_pre_pair_tweet_gate_2026_07_11` verbatim; map production F2 payload from ranking payload fields |
| **WS1** Phase 1 sample | `playground/tests/spike_six_hour_alert_sample.py` | `six_hour_alert_sample.json`, `failure_taxonomy.json` | FP taxonomy context only |
| **WS2** Phase 1 post-pair (deprecated F2) | `playground/tests/spike_groq_counterfactual_v2.py`, `groq_readiness_prompts.py` | `counterfactual_metrics.json`, `prompt_candidates.json` | **Do not** use for F2 enable decisions |
| **WS5** Placement / utilization | `playground/tests/smi_groq_insertion_map.py`, utilization audit | `insertion_points_map.json`, `utilization_matrix.json` | Confirm call order before editing |
| **WS5** Role spike acceptance | `playground/tests/role_spike_acceptance_spec.py` | `role_spike_acceptance.json` | Thresholds: Role A FP block ≥80%, TP kill <20% (owner waived strict TP for ship) |
| **WS7** Owner package | `playground/tests/spike_readiness_phase2_report.py` | `readiness_report_phase2.json` | Enable order and open decisions |
| **Role B** (no dedicated replay) | `leading_indicator.py` spike references in `role_contracts.json` | `unknown-needs-spike` for movement-homonym metrics | Ship behind `groq_role_b_movement_enabled: false` |
| **Role C1** (no dedicated replay) | `playground/tests/spike_s2_catalyst_proceed_gate.py` | `playground/out/catalyst_intent/pending_cases.json` if present | Engagement-first; Groq only on failure path |

TF reference pattern for denylist performance (read-only): `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/workers/tweet_monitor_worker.py` — `_refresh_launchpad_blacklist_cache` at worker init; downstream O(1) `author_id in frozenset` check in launchpad author filter (~7468–7483).

## 5) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, [`Resources/prompts/prompt_structure.md`](../prompt_structure.md)
- [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md)
- [`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`](../modern_degenscope_prompt_pack/03_discrepancy_log.md)
- `config/config.yaml` — `twitterfetcher.social_substrate`
- `src/degenscope_v2/core/config.py` — `SocialSubstrateConfig`
- `src/degenscope_v2/social/content_exclusion.py` — `ContentExclusionEngine`, `ContentExclusionSettings`, `ContentExclusionLane`
- `src/degenscope_v2/social/meta_vocabulary.py` — `try_load_market_prior` / bundle dir resolution pattern
- `src/degenscope_v2/social/substrate_service.py` — `merge_upsert_from_webhook`, `_evaluate_forward_paths`, `maybe_enqueue_f2`, `handle_leading_indicator`, `handle_reverse_movement`, `handle_movement_tick`, `_evaluate_market_intel_for_row`, `_is_groq_market_intel_active`
- `src/degenscope_v2/social/forward_paths.py` — `resolve_f2_cashtag_alert`, `build_f2_ranking_payload` (via `f2_ranking_payload.py`)
- `src/degenscope_v2/social/f2_ranking_payload.py` — anchor/quoted payload for F2
- `src/degenscope_v2/social/groq_market_intent_gate.py` — v1 SMI for F1; lane fail semantics; `evaluate_batch` for catalyst lane string
- `src/degenscope_v2/social/groq_key_pool.py` — `GroqKeyPool.from_env`
- `src/degenscope_v2/social/leading_indicator.py` — `evaluate_leading_indicator`, `leading_indicator_should_escalate_groq`
- `src/degenscope_v2/social/twitter_search_worker.py` — search-evidence hydrate exclusion path
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — `author_id` at parse boundary
- `src/degenscope_v2/web/routes/twitterfetcher.py` — `SUPPORTED_TWITTER_WEBHOOK_EVENTS`
- `src/degenscope_v2/catalyst/cluster_evaluator.py` — corroboration at initial fire and recheck
- `src/degenscope_v2/catalyst/social_evidence_consumer.py` — `passes_corroboration_gate`
- `src/degenscope_v2/persistence/social_working_set_repository.py` — `merge_working_set_row`, upsert
- `src/degenscope_v2/persistence/store.py` — `record_groq_evaluation`
- `src/degenscope_v2/persistence/migrations/031_groq_evaluations_generalized.sql`, `028_social_working_set.sql`
- `src/degenscope_v2/web/main.py` — Groq pool + gate + `CatalystClusterEvaluator` lifecycle
- `src/degenscope_v2/social/f2_groq_shadow.py` — delete target after URL decoupling
- Existing tests: `tests/test_content_exclusion.py`, `tests/test_social_forward_paths.py`, `tests/test_groq_market_intent_gate.py`, `tests/test_groq_intel_persistence.py`, `tests/test_catalyst_cluster_evaluator.py`, `tests/test_catalyst_corroboration_regression.py`

## 6) Scope Contract

### In scope — seven workstreams (implement in dependency order)

**WS1 — Stage 0 TF author denylist**

**WS2 — Production `groq_role_gates` module (Roles A, B, C1)**

**WS3 — F2 reorder + shadow retirement**

**WS4 — Role B (leading indicator + reverse stem)**

**WS5 — Role C1 (catalyst evaluator)**

**WS6 — Tests and quality gates**

**WS7 — Documentation and discrepancy log**

### Out of scope

- 6h news-wire handle tier from `stage0_author_policy.json` `candidate_news_wire_handles` (operator append later)
- Role A prompt iteration or re-spike
- Post-pair v2 prompt promotion to F2
- Post-pair Groq for multi-pair candidate tie-break only
- F1 lane redesign (keep v1 SMI on `f1_exact_ca` with `groq_social_market_intel_enabled`)
- Copycat meta Groq hot path
- `message_formatter.py` changes (no Groq fields in alerts today)
- Option B narrow gate config changes (fields already exist; defaults unchanged)
- Pumpfun movement-hub unification (prompt 22 WS-D); do not block this task on it
- Remote production enable of Role flags without staging soak

### Non-goals

- Do not enable `groq_social_market_intel_enabled` to fix F2 — wrong placement
- Do not import playground modules from `src/`
- Do not weaken text `content_exclusion` to increase hydration overlap
- Do not duplicate author denylist checks in Groq pre-filter if Stage 0 already gated ingest

## 7.8) Critical Implementation Guards (post-review — mandatory)

These seven constraints close gaps identified in prompt review. They are **blocking** — do not ship without satisfying them.

1. **Author exclusion and working-set participation (SMI-GROQ-16):** TF launchpad downstream blacklist prevents the tweet from entering downstream processing. DegenScope must **not** persist author-excluded tweets in a state that reverse stem, leading indicator, or search hydration can consume later. **Required:** on author match, **skip working-set upsert entirely** (same as `content_exclusion_skip_working_set_ingest: true` behavior) regardless of that flag’s global default — **or** persist with an explicit excluded marker and filter such rows out in `handle_reverse_movement`, `handle_leading_indicator`, and any working-set stem lookup used by movement-first paths. Apply identical semantics on search-evidence hydrate. **Anti-pattern:** upsert row + skip `_evaluate_forward_paths` only.

2. **Role A production payload mapping:** Spike Role A used labeled-bank fields; production runs before `rank_stem_candidates`. Map production inputs to spike JSON fields as follows:

| Spike / Groq JSON field | Production source (after `build_f2_ranking_payload`) |
|-------------------------|------------------------------------------------------|
| `anchor` | `anchor_text` from ranking payload (truncated per spike) |
| `quoted` | `quoted_text` when present |
| `author_handle` | `row.author_handle` |
| `tweet_id` | `row.tweet_id` |
| `proposed_stem` | first of `row.name_stems` if any, else null |
| `stem_literal_in_text` | true if `proposed_stem` casefold substring of anchor+quoted combined text |
| `has_cashtag` | `$` in anchor or quoted, or non-empty cashtag list on row |
| `cashtags` | parsed from row / anchor text when available |
| `looks_like_news_wire` | optional deterministic heuristic only if already available pre-rank; do not invent new heuristics in this task |

Phase 2 spike metrics (92.5% FP block) are **indicative, not a production SLA** — staging must re-measure abstain rate after wiring this mapping before enabling `groq_role_a_pre_pair_enabled` in production yaml.

3. **Role A Groq outage semantics:** When `groq_role_a_pre_pair_enabled` and pool/key available but Groq returns error, 429 after pool retry exhaustion, or queue slot denied — abstain F2 with distinct reason code **`role_a_groq_unavailable`** (fail-closed: no DexSearch). When Groq returns successfully with `crypto_trading_relevant=false` — abstain with **`role_a_pre_pair_blocked`**. Persist both with lane `pre_pair_tweet_gate`. Use existing pool throttle/retry from `GroqKeyPool`; do not add unbounded retry loops.

4. **Leading indicator Groq transition matrix:** Do not leave ambiguous overlap between v1 SMI and Role B.

| `groq_social_market_intel_enabled` | `groq_role_b_movement_enabled` | `handle_leading_indicator` Groq behavior |
|-----------------------------------|-------------------------------|----------------------------------------|
| off | off | No Groq HTTP |
| on | off | **Keep existing v1 SMI enrichment** via `_evaluate_market_intel_for_row` lane `leading_indicator` (fail-open enqueue unchanged) |
| off | on | Role B only when escalation gate passes |
| on | on | **Role B only** — do not double-call v1 SMI and Role B on same hit |

Replace `_is_groq_market_intel_active()` check for leading path with explicit branch on `groq_role_b_movement_enabled` first; fall back to v1 only when Role B disabled and F1 master flag on.

5. **Role C1 cluster-level API:** Spike contract `build_role_c1_user_payload` sends **one cluster payload** (`cluster_stem`, `member_count`, `tweet_bullets[]`). Implement dedicated **`evaluate_role_c1_cluster(...)`** (single HTTP call, single JSON in/out). **Do not** reuse per-tweet `evaluate_batch` as N independent v1-style tweet classifiers — that asks the wrong question and wastes TPM.

6. **Role C1 config namespace (fixed):** Add `groq_role_c1_catalyst_enabled: bool = False` to **`CatalystClusterConfig`** under `scopedex.catalyst_cluster` in `core/config.py` and `config/config.yaml`. `CatalystClusterEvaluator` reads this config field; `web/main.py` passes the shared groq facade instance only — do not duplicate the flag on `SocialSubstrateConfig`.

7. **Webhook ingest exclusion default:** Pydantic default for `content_exclusion_apply_to_webhook_ingest` may be `true`, but **`config/config.yaml` must ship `false`** for first deploy. Enable only in staging after denylist JSON is verified, with entry in `03_discrepancy_log.md`. JSON bundle + engine ship in same release; behavioral gate is a separate enable step.

## 7) Behavior Contract

### WS1 — Stage 0 author denylist (TF port)

- **Current:** Text exclusion on `launchpad_webhook` and `search_evidence` lanes only; no author fields on engine; `tweet_detected` and `new_tweet` bypass exclusion; `author_id` dropped before SQLite.
- **Required:** Startup-loaded union of TF launchpad spam IDs and screen names in JSON; O(1) lookup via frozensets on `ContentExclusionEngine`; new lane `webhook_ingest`; author exclusion on all supported webhook events and search hydrate; persist `author_id` on working set.
- **Input:** Webhook `user.id_str` or `meta.monitored_id_str`; `user.screen_name`; search tweet `user.id_str`.
- **Output:** `ContentExclusionResult` with `excluded=true`, `reason_code=author_exclusion_matched`, `bot_class=spam_author` on match; structured log `twitter_content_exclusion_matched` with lane and bot_class.
- **Skip semantics (mandatory — see §7.8 item 1):** On author match, **do not upsert** into working set (return before `repository.upsert_row`) — mirrors TF downstream blacklist intent. If product later needs audit retention, use a dedicated non-queryable store; do not leave excluded rows in `social_tweet_working_set` visible to reverse/leading. Search hydrate: skip upsert on author match with same log event.
- **Pattern reference:** TF launchpad author filter returns `(False, "blacklist_user_id")` before tweet enters downstream pipeline (~7468–7483 `tweet_monitor_worker.py`); `ContentExclusionEngine.from_config` built once in `SocialSubstrateService.__init__`; JSON bundle load like `meta_vocabulary.try_load_market_prior`.
- **Integration:** `merge_upsert_from_webhook`, `twitter_search_worker` hydrate, `SocialWorkingSetRepository`, migration `032`, `schema.sql`.
- **Spike reference:** `stage0_author_policy_spec.py`, `extract_tf_author_blacklist.py` (to author), TF reference config launchpad sections.

### WS2 — Groq role gates module

- **Current:** Single v1 classifier in `GroqSocialMarketIntelligenceGate`; `evaluate_batch` supports lane string `catalyst_corroboration` but no production caller; Role contracts exist only in playground.
- **Required:** New typed module with three prompts (versions from spike), payload builders, parsers, and async evaluate entry points; shared HTTP via existing pool and queue slot limits from gate; persistence adapter mapping role JSON to `record_groq_evaluation` fields.
- **Role A output contract:** `crypto_trading_relevant` (boolean primary gate), plus `homonym_risk`, `explicit_cashtag_or_ca`, `news_wire_primary`, `abstain`, `reason_codes`.
- **Role B output contract:** `discusses_moving_asset`, `homonym_overlap`, `abstain`, `reason_codes`.
- **Role C1 output contract:** `corroborates_cluster`, `abstain`, `reason_codes`.
- **Persistence mapping:** Lane `pre_pair_tweet_gate` ← `crypto_trading_relevant`; `movement_homonym_disambiguation` ← `discusses_moving_asset`; `catalyst_corroboration` ← `corroborates_cluster`; store full JSON in `raw_response`.
- **Pattern reference:** `GroqSocialMarketIntelligenceGate.evaluate` HTTP + pool acquire + JSON parse; `substrate_service._evaluate_market_intel_for_row` persistence pattern (~1186–1298).
- **Integration:** `web/main.py` lifecycle; inject into `SocialSubstrateService` and `CatalystClusterEvaluator`.
- **Spike reference:** `groq_role_contracts.py`, `role_contracts.json`, `spike_role_a_pre_pair.py` for Role A parser expectations.

### WS3 — F2 reorder and shadow retirement

- **Current:** `resolve_f2_cashtag_alert` ranks stems then DexSearches; `maybe_enqueue_f2` may block on v1 intel lane `f2_cashtag_live_pair`; shadow schedules when configured.
- **Required:** Role A optional param/callback on `resolve_f2_cashtag_alert` invoked immediately after `build_f2_ranking_payload` returns and **before** `rank_stem_candidates`; on semantic block — abstain with reason `role_a_pre_pair_blocked`; on Groq outage when Role A active — abstain with `role_a_groq_unavailable` (see §7.8 item 3); zero `enumerate_cluster` calls in either case; unconditionally remove F2 post-pair intel blocking from `maybe_enqueue_f2`; delete shadow module and config keys after moving Groq URL constant.
- **Role A payload:** Build user JSON per §7.8 item 2 mapping table; prompt version frozen at `role_a_pre_pair_tweet_gate_2026_07_11`.
- **Activation:** `groq_role_a_pre_pair_enabled` AND pool non-null — independent of `groq_social_market_intel_enabled`.
- **When Role A disabled:** Deterministic F2 path unchanged except post-pair block remains removed.
- **Pattern reference:** `ForwardPathResult` abstain pattern used by `ranking.abstain` and Option B gates in same function; anti-pattern: Groq after `enumerate_cluster`.
- **Integration:** `substrate_service._evaluate_forward_paths` → `resolve_f2_cashtag_alert`; `maybe_enqueue_f2`.
- **Spike reference:** `spike_role_a_pre_pair.py`, `role_a_counterfactual_metrics.json`; placement map artifact.

### WS4 — Role B movement homonym

- **Current:** `handle_leading_indicator` enriches with v1 SMI when `_is_groq_market_intel_active()`; never calls `leading_indicator_should_escalate_groq`; `handle_reverse_movement` has no Groq; leading enqueue always proceeds (fail-open).
- **Required:** When `groq_role_b_movement_enabled`, use Role B per §7.8 item 4 transition matrix — **do not** remove v1 SMI leading enrichment until Role B flag is on; when Role B on, v1 SMI must not also run on same hit. Honor `leading_indicator_groq_escalation_only` via `leading_indicator_should_escalate_groq` before HTTP. Payload includes moving symbol, optional name, movement bucket, tweet anchor — not chain_id as semantic routing signal. Preserve fail-open on leading indicator alert enqueue. Optional Role B on reverse stem with `reverse_stem_groq_homonym_block_enabled` default false.
- **Pattern reference:** Existing leading-indicator fail-open in `_should_block_on_intel` for lane `leading_indicator`; `handle_movement_tick` ordering (F3 armed watch, reverse, leading).
- **Integration:** `substrate_service.handle_leading_indicator`, `handle_reverse_movement`, `handle_movement_tick`.
- **Spike reference:** `role_contracts.json` role_b_movement contract; `unknown-needs-spike` for reverse blocking metrics.

### WS5 — Role C1 catalyst corroboration

- **Current:** `passes_corroboration_gate` engagement-only; pending/recheck loops in `cluster_evaluator.py`; no groq injection in `web/main.py` constructor.
- **Required:** Pass groq facade into `CatalystClusterEvaluator`; when engagement gate fails and `CatalystClusterConfig.groq_role_c1_catalyst_enabled`, call **`evaluate_role_c1_cluster`** once with cluster stem, member count, and top N tweet bullets per spike `build_role_c1_user_payload` (§7.8 items 5–6). Pass corroboration if `corroborates_cluster=true`. Fail-closed on Groq down. When engagement passes, skip Groq. Respect `allow_market_only_fire`. Surface `reason_codes` in cluster view.
- **Pattern reference:** `passes_corroboration_gate` cheap-first; fail-closed semantics for non-leading lanes in `groq_market_intent_gate.py`. **Anti-pattern:** N per-tweet `evaluate_batch` calls posing as C1.
- **Integration:** `cluster_evaluator.py` initial fire ~260 and recheck ~322; `web/main.py` evaluator construction.
- **Spike reference:** `role_contracts.json` role_c1_catalyst; optional `spike_s2_catalyst_proceed_gate.py` baseline.

### WS6 — Tests

- **Required:** Extend listed test modules; add `tests/test_groq_role_gates.py` for payload/parser parity with spike contracts; mock DexSearch to prove Role A block prevents `enumerate_cluster`; author exclusion id and handle cases; **test that author-excluded tweet is absent from working set (or ignored by reverse/leading lookup)**; catalyst evaluator C1 cluster pass on pending path via `evaluate_role_c1_cluster`.
- **Pattern reference:** Existing `tests/test_social_forward_paths.py` abstain tests; `tests/test_groq_intel_persistence.py` lane persistence.

### WS7 — Documentation

- **Required:** Update architecture audit F2 sequence; `08-alerting-catalyst.md` C1 wiring; `03_discrepancy_log.md` entries for new flags, F2 post-pair removal, enable order; optionally `REVIEW_2026_social_market_intelligence_stack.md` utilization row if stale.

## 8) Configuration Contract

Add to `SocialSubstrateConfig` (defaults **false** except where noted):

| Key | Default | Purpose |
|-----|---------|---------|
| `content_exclusion_blocked_author_bundle` | path to JSON | TF denylist file |
| `content_exclusion_blocked_author_handles` | empty list | inline supplement |
| `content_exclusion_blocked_author_ids` | empty list | inline supplement |
| `content_exclusion_apply_to_webhook_ingest` | **false in yaml** (Pydantic may default true — yaml must ship false) | gate tweet_detected/new_tweet/new_launchpad; enable in staging only |
| `groq_role_a_pre_pair_enabled` | false | F2 Role A |
| `groq_role_b_movement_enabled` | false | Role B |
| `groq_role_c1_catalyst_enabled` | false | on **`CatalystClusterConfig`** (`scopedex.catalyst_cluster`) — see §7.8 item 6 |
| `leading_indicator_groq_escalation_only` | true | selective Role B on leading |
| `reverse_stem_groq_homonym_block_enabled` | false | optional reverse block |

**Flag semantics (mandatory):**

- `groq_social_market_intel_enabled` — **F1 v1 SMI only** after this task; must not gate Role A/B/C1.
- Role active iff role flag true AND `GroqKeyPool` constructed (env keys present).
- Production yaml: keep all role flags false until staging soak.
- Stage 0: ship JSON denylist + engine with `content_exclusion_apply_to_webhook_ingest: false`; enable webhook gate in staging first (§7.8 item 7).

**Enable order (document in discrepancy log):**

1. Deploy JSON denylist + engine (`content_exclusion_apply_to_webhook_ingest: false` in prod yaml)
2. Staging: set `content_exclusion_apply_to_webhook_ingest: true` — monitor ingest volume
3. Staging: `groq_role_a_pre_pair_enabled: true` — re-measure abstain rate per §7.8 item 2
4. Staging Role B + `leading_indicator_enabled`
5. Staging `groq_role_c1_catalyst_enabled` on catalyst clusters
6. Remove shadow config keys from yaml

## 9) Implementation Rules

- Read whole hot-path modules before editing: `substrate_service.py`, `forward_paths.py`, `cluster_evaluator.py`, `content_exclusion.py`.
- Promote spike **prompt text and JSON field names** from `groq_role_contracts.py` — do not paraphrase Role A prompt (owner frozen).
- Strict mypy on `src/`; absolute `degenscope_v2.*` imports; structlog stable event names.
- Use `PersistenceStore.record_groq_evaluation` for all role evals; no ad hoc SQLite.
- Use `PersistenceStore.transactional()` only where existing patterns require multi-statement writes.
- Sync `schema.sql` whenever adding migration 032.
- Record behavioral config in `03_discrepancy_log.md` with rollback path.
- Forensic bundle (enable checklist, abstain reason samples, flag semantics) in **chat only**.

## 10) Verification Plan

Run from repo root via Poetry:

- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`
- Focused pytest: `test_content_exclusion`, `test_social_forward_paths`, `test_groq_market_intent_gate`, `test_groq_intel_persistence`, `test_catalyst_cluster_evaluator`, `test_catalyst_corroboration_regression`, `test_groq_role_gates` (new)
- Ripgrep audits: no `f2_groq_shadow` imports after deletion; no `_evaluate_market_intel_for_row` with lane `f2_cashtag_live_pair` in `maybe_enqueue_f2`; `pre_pair_tweet_gate` persistence present when Role A runs in tests

**Bounded live assertions (optional staging):**

- `twitter_content_exclusion_matched` with known TF spam author id on synthetic webhook fixture
- `role_a_pre_pair_blocked` abstain without DexSearch log lines for same tweet
- Catalyst pending cluster passes Role C1 when engagement fails but intel passes

## 11) Acceptance Evidence Contract

Deliver requirement traceability table in task completion chat mapping each workstream to files, tests, and spikes.

**Success criteria:**

- TF denylist JSON tracked; engine loads at init; author match skips working-set upsert (or equivalent movement-safe exclusion)
- `author_id` column migrated and populated on ingest/hydrate
- `groq_role_gates.py` ships three roles with spike prompt versions
- Role A inserts before stem rank; DexSearch not called on Role A block in tests
- F2 post-pair v1 block removed unconditionally
- `f2_groq_shadow.py` deleted; historical table retained
- Role B wired with escalation helper; leading remains fail-open
- Role C1 uses `evaluate_role_c1_cluster` on `CatalystClusterConfig` flag
- F1 path unchanged on v1 SMI
- All role flags default false in yaml
- Python gates pass
- Docs and discrepancy log updated

## 12) Requirement Traceability Map

| Workstream | Finding IDs | Primary modules | Verification |
|------------|-------------|-----------------|--------------|
| WS1 Stage 0 | SMI-GROQ-04, 05, 06, **16** | `content_exclusion.py`, `substrate_service.py`, `twitter_search_worker.py`, migration 032 | `test_content_exclusion` + movement-path exclusion test |
| WS2 Role module | SMI-GROQ-03, 10 | `groq_role_gates.py`, `groq_market_intent_gate.py`, `groq_key_pool.py` | `test_groq_role_gates`, mypy |
| WS3 F2 reorder | SMI-GROQ-01, 02, 09, 11 | `forward_paths.py`, `substrate_service.py` | `test_social_forward_paths` |
| WS4 Role B | SMI-GROQ-07 | `substrate_service.py`, `leading_indicator.py` | focused leading tests |
| WS5 Role C1 | SMI-GROQ-08 | `cluster_evaluator.py`, `CatalystClusterConfig`, `web/main.py` | `test_catalyst_cluster_evaluator` |
| WS6 Tests | all | `tests/` | pytest + mypy |
| WS7 Docs | all | audits, KB, discrepancy log | diff review |

## 13) Blocking Conditions

Block completion if any of:

- Post-pair F2 `f2_cashtag_live_pair` blocking remains in `maybe_enqueue_f2`
- Author-excluded tweets persisted in working set and reachable by reverse/leading stem lookup
- Role A placed after `enumerate_cluster` or after stem rank (wrong order)
- Role A Groq outage uses same reason code as semantic block (must distinguish `role_a_groq_unavailable` vs `role_a_pre_pair_blocked`)
- Leading indicator runs both v1 SMI and Role B on same hit when both flags on
- Role C1 implemented as per-tweet `evaluate_batch` instead of `evaluate_role_c1_cluster`
- `groq_role_c1_catalyst_enabled` on `SocialSubstrateConfig` instead of `CatalystClusterConfig`
- `content_exclusion_apply_to_webhook_ingest: true` in production yaml on first deploy
- TF denylist seeded from 6h news-wire heuristic list instead of launchpad blacklists
- `playground/tests` imported from `src/`
- Role A prompt paraphrased instead of spike version `role_a_pre_pair_tweet_gate_2026_07_11`
- `f2_groq_shadow.py` deleted before `GROQ_CHAT_COMPLETIONS_URL` relocated
- Migration 032 without `schema.sql` sync
- Role flags default true in production yaml
- `groq_social_market_intel_enabled` documented or wired as F2 master switch
- Zero tests for new public contracts
- Mandatory Python gates fail without documented cause
- Missing AGENTS.md traceability table in completion chat

## 14) Relationship to Prompt 22 — Do Not Regress

Prompt 22 may have landed persistence (`record_groq_evaluation` in `substrate_service._evaluate_market_intel_for_row`), F1 quoted-text resolution, F1 `_should_block_on_intel`, typed `leading_indicator_enabled`, and `leading_indicator_min_engagement` wiring. **Preserve those behaviors.** This prompt **replaces** F2 intel placement only. If live code differs from prompt 22 findings (e.g. persistence already wired), verify live state — do not re-implement or break working paths.

## 15) Mandatory Claim Verification Gate

**Before writing a single line of production code**, the implementing agent must verify every anchor below against the live repository. Stop and record discrepancies in task completion chat and `03_discrepancy_log.md` before proceeding. Do not trust this prompt, the plan file, or Phase 2 artifacts if grep/read shows different reality.

1. **F2 call order:** Read `forward_paths.resolve_f2_cashtag_alert` — confirm where `build_f2_ranking_payload`, `rank_stem_candidates`, and `enumerate_cluster` occur relative to each other.
2. **F2 post-pair Groq:** Read `substrate_service.maybe_enqueue_f2` — confirm whether `_evaluate_market_intel_for_row` with lane `f2_cashtag_live_pair` still exists.
3. **F1 path:** Read `_maybe_enqueue_f1` — confirm quoted text resolution and `_should_block_on_intel` usage; commit to leaving F1 on v1 SMI unchanged.
4. **Content exclusion:** Read `content_exclusion.py` and `merge_upsert_from_webhook` — confirm current lanes and which webhook events are gated.
5. **Author fields:** Read `twitterfetcher_adapter._build_social_event` and `_build_row_from_webhook` — confirm `author_id` availability and persistence gap.
6. **Working set schema:** Read migration 028 and `schema.sql` — confirm `author_id` absent; confirm next migration number is 032 not taken.
7. **Groq pool lifecycle:** Read `web/main.py` — confirm when `GroqKeyPool` and gate are constructed relative to substrate and catalyst evaluator.
8. **Catalyst evaluator:** Read `CatalystClusterEvaluator.__init__` and corroboration call sites — confirm no groq parameter today.
9. **Leading indicator:** Read `handle_leading_indicator` — confirm whether v1 SMI or Role B would replace; confirm `leading_indicator_should_escalate_groq` has no callers.
10. **Shadow path:** Read `_evaluate_forward_paths` and `f2_groq_shadow.py` — confirm shadow guard conditions; read `groq_key_pool.py` import of URL constant.
11. **TF denylist source:** Read TF reference `config.yaml` launchpad `blacklist_user_ids` under `pump_fun`, `bags_app`, `printr` — confirm counts and that `monitor_validation.twitter_username_blocked_accounts` is unrelated.
12. **Spike contracts:** Read `playground/tests/groq_role_contracts.py` and `playground/out/groq_prompt_v2/role_contracts.json` — confirm prompt versions and JSON field names to promote.
13. **Role A spike metrics:** Read `role_a_counterfactual_metrics.json` — confirm gate_pass and metric split (`metrics_six_hour_fp` vs `metrics_tp_validation`).
14. **Config flags:** Read `SocialSubstrateConfig` — confirm per-role flags absent pre-implementation; confirm `leading_indicator_enabled` and `groq_social_market_intel_enabled` current defaults in yaml.
15. **Persistence:** Read `store.record_groq_evaluation` signature — confirm field mapping plan for three role outputs.
16. **Movement hole:** Read `handle_reverse_movement` and working-set lookup paths — confirm whether excluded-author rows could still match movement events if only forward paths are skipped.
17. **C1 config owner:** Read `CatalystClusterConfig` in `core/config.py` — confirm `groq_role_c1_catalyst_enabled` absent pre-implementation.

Label any behavior not re-verified on live providers `unknown-needs-spike`. Structural completion (files exist) is not semantic proof (correct abstain reasons, zero Dex calls on block, catalyst fires only when intended, excluded authors invisible to movement paths).

**Caveat (mandatory):** If any module name, function signature, insertion line, config key, spike artifact path, or architectural relationship stated in this prompt does not match the codebase as read on the implementation day, **stop**, document the mismatch with file path and observed reality, update the discrepancy log if the implementation contract changes, and only then proceed with a corrected approach. Prefer live grep and full-file reads of hot-path modules over assumptions from investigation summaries or stale prompt packs.
