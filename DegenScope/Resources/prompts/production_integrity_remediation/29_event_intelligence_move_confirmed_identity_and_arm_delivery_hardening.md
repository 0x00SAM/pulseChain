# TASK TITLE: Event Intelligence — Move Confirmed Identity Integrity and ARM Non-Delivery Hardening

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_29`
- **Task Type:** `implementation`
- **Priority:** P0
- **Incident reference:** Operator Telegram `SOCIAL_MOVE_CONFIRMED` (“Move confirmed”) for token `$PUMPVERSITY` / Base mint `0xc39ee8e07e00f920c645fd5bd4251d84c3adbba3`, source tweet `2077867112345800989` (`@HighlimitHammer`); reason codes included `groq_fail_open_movement`, `RuntimeError`, `starting_move_m5`, `role_b_outage_stem_no_fail_open`, `movement_structure_ok`. Approximate window `2026-07-16T21:44Z`. Local SQLite authority: `data/degenscope.db` (and WAL) on the investigation machine.
- **Depends on (already landed — consume, do not re-implement):**
  - Event Intelligence soak mint-pick / movement gates (`production_integrity_remediation_26`)
  - Aggregator identity bases for `ALERT_NOW` (`AssociationBasis.EXACT_CA` / `CASHTAG` / `ARMED_EVENT` via `_IDENTITY_BASES` in `interpretation/aggregator.py`)
  - Role B constrained fail-open on Groq outage for lane `movement_homonym_disambiguation` (`social/groq_role_gates.py`)
  - Stem-weak Role B outage ARM path (`role_b_outage_stem_no_fail_open` in aggregator)
- **Sibling / downstream:** Catalyst cluster corroboration identity (separate lane); ScopeDex Base/Ethereum gating policy (config authority — not this prompt’s runtime rewrite)
- **Parallel track:** none
- **Finding coverage:** `EI-ID-01` … `EI-ID-12` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  1. A social observation that carries an explicit contract address cannot produce a live Early or Move confirmed Telegram for a **different** mint (including same-ticker cross-chain homonyms).
  2. Aggregator outcomes of `ARM_FOR_MARKET` never enqueue live `SOCIAL_CATALYST_EARLY` or `SOCIAL_MOVE_CONFIRMED` Telegram; only `ALERT_NOW` may.
  3. Move confirmed live delivery additionally requires identity-grade association basis, rejects `ticker_collision`, and when movement market mint is present requires selected mint equality with that market mint.
  4. On market re-evaluation with a chain-scoped stem Dex lookup, tweet exact CAs still enter the linker candidate pool so `TokenLinker.link` exact-CA force-pass remains reachable.
- **Allowed production change:**
  - `src/degenscope_v2/intelligence/alert_contracts.py`
  - `src/degenscope_v2/intelligence/alert_enqueue.py`
  - `src/degenscope_v2/intelligence/event_coordinator.py` (delivery context wiring only: pass market mint / assessment fields already available on `InterpretationResult`)
  - `src/degenscope_v2/intelligence/interpretation/pipeline.py` (exact-CA pool hydration before / alongside stem lookup)
  - `src/degenscope_v2/intelligence/market_lookup.py` and/or thin helper co-located with existing Dex token hydrate — **only if** claim verification shows this is the correct home for mint-address → `LinkablePair` hydration (prefer extending `SocialMarketLookup` / existing ScopeDex token fetch rather than a new parallel market client)
  - Optional pure helper module under `src/degenscope_v2/intelligence/` for delivery identity gates (only if keeping `alert_contracts.py` / `alert_enqueue.py` clearer)
  - Focused tests under `tests/` (especially `test_intelligence_alert_contracts.py`, `test_intelligence_interpretation.py`, and/or new focused identity-delivery tests)
  - Discrepancy-log entry under `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Out of scope:** Redesigning Role B prompts or removing constrained Groq fail-open for ranking/ARM; legacy substrate F2/reverse revival; catalyst cluster corroboration rewrite; trading enablement; intelligence-side TwitterFetcher monitor mutation; flipping ScopeDex Base/Ethereum discovery gates in presets without separate owner decision

## 2) Objective and Business Context

### Incident that triggered this prompt

Operator received a live **Move confirmed** alert:

- Header / why copy from `IntelligenceAlertFamily.SOCIAL_MOVE_CONFIRMED` in `intelligence/alert_contracts.py` (“Move confirmed” / “Recent social call now backed by launch or m5 movement”).
- Token line `$PUMPVERSITY`, chain Base, CA `0xc39ee8…`.
- Source tweet FxTwitter link for status `2077867112345800989`.
- Why-this-fired bullets matched durable decision reason codes on ARM outcome `altdec_1e56ffb1f823eb2fde222826`.

Forensics on local SQLite (`intelligence_observations`, `intelligence_decisions`, `intelligence_policy_evaluations`, `alerts_sent`) showed:

1. The tweet head_json text is about Pumpfun University / PUMPVERSITY and lists **Solana** CA `A7WLqws5kE4kau2nLkc6ehXfiARBRnTssuUyMa2Fpump`, `name_stems` including `pumpversity`, empty `cashtags`.
2. At `21:25:30Z`, social-first decision `altdec_fa8e719018abb14a3553f8c8` correctly selected that Solana mint with `association_basis=exact_ca` and delivered `SOCIAL_CATALYST_EARLY`.
3. At `21:44:12Z`, re-evaluation produced `outcome=arm_for_market` selecting **Base** mint `0xc39ee8…` with `association_basis=stem` and `ticker_collision=true`, reasons including Role B fail-open / stem outage / starting move.
4. Policy evaluation for that ARM decision recorded `family=SOCIAL_MOVE_CONFIRMED`, `telegram_enqueued=1`, same Base mint and stem association.
5. `alerts_sent` row `01kxpe6bnb15gg6bb0ymre8par` status `sent` for trigger `SOCIAL_MOVE_CONFIRMED` on the Base mint.
6. A subsequent abstain at `21:44:15Z` used `association_basis_not_identity` — correct aggregator identity refusal, but Telegram had already been enqueued from the ARM path.

Operator-facing mismatch: the social call’s durable contract identity was Solana; Move confirmed asserted a different-chain same-ticker mint. Aggregator tried to **arm** (not alert) under stem-weak Role B outage; product delivery ignored that distinction.

### What prior investigation already proved (do not re-derive from scratch)

Treat the Investigation Findings Matrix as authoritative for incident facts. Re-verify only live symbol names, signatures, and control flow before editing. Do not spend the task re-querying soak forensics unless claim verification finds the cited modules no longer match.

### Product / architectural goal

Event Intelligence must keep:

- Social-first Early alerts when identity is exact-CA / cashtag-grade and gates pass.
- Market-bridge Move confirmed when a prior social call is corroborated by real movement **on the same mint identity**.
- `ARM_FOR_MARKET` as a durable watch / armed-until state (event revisions, later re-eval), **not** as a live Early/Move Telegram substitute.

This prompt hardens the **delivery and identity seams** that let ARM + STEM + cross-chain homonym reach Telegram. It does not redesign Role B epistemology beyond ensuring fail-open cannot bypass the new delivery identity contract.

## 3) Investigation Findings Matrix

Treat rows as **evidenced hypotheses**. Re-open cited modules and SQLite tables before coding. If live code disagrees, stop, record discrepancy, and replan that slice — do not silently invent a second architecture.

### Incident replay (SQLite-verified on investigation machine)

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `EI-ID-01` | Tweet `2077867112345800989` encodes Solana CA `A7WL…pump`, stem `pumpversity`, empty cashtags | `intelligence_observations.head_json` | local `data/degenscope.db` | Source tweet identity is Solana exact CA, not Base |
| `EI-ID-02` | Social-first Early correctly selected Solana mint with `exact_ca` | decision `altdec_fa8e…`, `alerts_sent` Early row | same DB | Exact-CA path works when pool contains the mint |
| `EI-ID-03` | Later decision selected Base `0xc39ee8…` with `stem` + `ticker_collision=true` | decision `altdec_1e56…` `selected_candidate_json` | same DB | Homonym STEM pick on re-eval |
| `EI-ID-04` | That decision outcome was `arm_for_market` with Role B fail-open + `role_b_outage_stem_no_fail_open` + `starting_move_m5` | `reason_codes_json` | same DB | Aggregator refused ALERT_NOW; intended ARM |
| `EI-ID-05` | Policy preview still mapped family `SOCIAL_MOVE_CONFIRMED` with `telegram_enqueued=1` | `intelligence_policy_evaluations.policy_context_json` | same DB | Delivery seam treats ARM as live product |
| `EI-ID-06` | Telegram actually sent Base Move confirmed | `alerts_sent` trigger `SOCIAL_MOVE_CONFIRMED` | same DB | Operator-visible defect confirmed |
| `EI-ID-07` | Immediate follow-up abstain used `association_basis_not_identity` | decision `altdec_48af…` | same DB | Identity refusal exists but after ARM delivery |

### Live code seams (repo-verified at investigation time — re-check before edit)

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `EI-ID-08` | `map_decision_to_family` allows both `ALERT_NOW` and `ARM_FOR_MARKET` for Early / Move confirmed; narrative emergence already requires `ALERT_NOW` only | `alert_contracts.map_decision_to_family` | `src/degenscope_v2/intelligence/alert_contracts.py` | Align Early/Move with narrative’s ALERT_NOW-only product rule |
| `EI-ID-09` | `IntelligenceAlertEnqueue.maybe_deliver_from_decision` does not require `decision.outcome == ALERT_NOW` before live enqueue; existing skips include `invalid_identity`, `mint_suffix_unrecognized`, Argus, duplicate claim | `alert_enqueue.py` | same | Add ARM / identity skips in the same skip-reason persistence pattern |
| `EI-ID-10` | Aggregator blocks STEM from ALERT_NOW via `_IDENTITY_BASES` and returns ARM on stem-weak Role B outage | `interpretation/aggregator.py` | same | Delivery must honor ARM ≠ live Early/Move |
| `EI-ID-11` | Market re-eval passes `chain_id=market_obs.chain_id` into `InterpretationPipeline.interpret`; `SocialMarketLookup.lookup` is stem + resolved chain; `TokenLinker.link` exact-CA wins only when mint is present in candidate pool | `event_coordinator._evaluate_ranked_social`; `market_lookup.lookup`; `token_linker.link`; pipeline exact_ca_mints construction | listed modules | Chain-scoped stem lookup can omit tweet Solana CA from pool → STEM Base pick |
| `EI-ID-12` | Source tweets on EI alerts are always the triggering `SocialObservation` (`match_kind=intelligence_source`); no second ticker cross-check at format time | `alert_enqueue._build_payload`; `message_formatter.format_intelligence_alert_message` | listed modules | Fix identity before enqueue; do not paper over in formatter |

### Related patterns deliberately left alone (unless claim verification forces a one-line call-site adjust)

| ID | Finding | Evidence | Production implication |
| --- | --- | --- | --- |
| `EI-ID-R1` | Role B Groq exception returns `discusses_moving_asset=True` with reason `groq_fail_open_movement` | `groq_role_gates.evaluate_role_b_movement` | Keep for ranking/ARM; must not alone authorize Telegram after this prompt |
| `EI-ID-R2` | `HIGH_ALPHA_AUTHOR_SIGNAL` mapping still allows `ARM_FOR_MARKET` | `map_decision_to_family` high-alpha branch | Preserve unless claim verification shows live high-alpha ARM delivery is also defective; do not silently change without evidence |
| `EI-ID-R3` | Existing unit test asserts MARKET_FIRST + `ARM_FOR_MARKET` maps to `SOCIAL_MOVE_CONFIRMED` | `tests/test_intelligence_alert_contracts.py` `test_mapper_early_confirmed_narrative_risk_high_alpha` | **Intentional contract change** — update test; do not “preserve” the buggy expectation |

## 4) Spike Reference Matrix

| Deliverable | Spike / forensic source | Machine-readable / durable evidence |
| --- | --- | --- |
| Incident identity split (Solana tweet CA vs Base selected) | Read-only SQLite forensics (investigation chat) | Tables: `intelligence_observations`, `intelligence_decisions`, `intelligence_policy_evaluations`, `alerts_sent` for observation `2077867112345800989` |
| Move / Early materiality already gated in EI | Prompt 26 soak hardening | `Resources/prompts/production_integrity_remediation/26_event_intelligence_soak_mint_pick_semantic_and_observability_hardening.md` (`EI-SOAK-10`) |
| Dex token-by-mint hydrate reference | Existing ScopeDex client token momentum fetch | `scopedex/client.py` `fetch_token_momentum_snapshot` (Dex `/latest/dex/tokens/{mint}`) — **reference for hydrate**, not a new trading path |

**Spike posture for this prompt:** Evidence-first investigation already closed the open questions (ARM delivery + cross-chain STEM pick). **No new spike is required** before production edits unless Mandatory Claim Verification finds that mint-address → `LinkablePair` hydration has no reusable client/helper and would invent an unspiked provider contract. In that case only, add a bounded read-only probe under `playground/tests/` → `playground/out/` and stop promotion until PROCEED.

## 5) Codebase Anchors (verify before edit)

**Required:**

- `AGENTS.md` / `CLAUDE.md` — Python baseline, spikes-first, PersistenceStore / Redis authority, verification gate
- `src/degenscope_v2/intelligence/alert_contracts.py` — `IntelligenceAlertFamily`, `map_decision_to_family`, `FamilyMappingContext`, operator headers/why for Move confirmed
- `src/degenscope_v2/intelligence/alert_enqueue.py` — `IntelligenceAlertEnqueue.maybe_deliver_from_decision`, `_build_payload`, `_persist_delivery_evaluation`, `admit_social_launchpad_mint` pre-enqueue gate
- `src/degenscope_v2/intelligence/event_coordinator.py` — `evaluate_market_observation`, `_evaluate_ranked_social`, `_maybe_deliver_product_alert` (already passes `market_timing` from `interpretation.market`)
- `src/degenscope_v2/intelligence/interpretation/pipeline.py` — `interpret`, exact_ca_mints union from observation CAs / extractors, `SocialMarketLookup` call with `chain_id`, `TokenLinker.link`
- `src/degenscope_v2/intelligence/interpretation/token_linker.py` — exact-CA force-pass when mint in pool; STEM association; `ticker_collision` when symbol matches stem under STEM basis
- `src/degenscope_v2/intelligence/interpretation/aggregator.py` — `_IDENTITY_BASES`, `association_basis_not_identity`, stem-weak Role B outage ARM
- `src/degenscope_v2/intelligence/market_lookup.py` — `SocialMarketLookup.lookup(stems, chain_id)`
- `src/degenscope_v2/intelligence/assessments.py` — `MarketAssessment.mint` / `chain_id` / `timing_state`
- `src/degenscope_v2/intelligence/candidates.py` — `TokenCandidate.association_basis`, `ticker_collision`, `normalized_address`, `symbol`
- `src/degenscope_v2/intelligence/enums.py` — `AlertDecisionOutcome`, `AssociationBasis`, `EventFamily`, `MarketTimingState`
- `src/degenscope_v2/social/groq_role_gates.py` — Role B fail-open reason `groq_fail_open_movement` (do not redesign; constrain delivery)
- `src/degenscope_v2/contracts/launchpad_mint_shape.py` — social admit helpers already used at enqueue
- `src/degenscope_v2/scopedex/client.py` — `fetch_token_momentum_snapshot` / Dex tokens-by-mint hydrate pattern
- `config/config.yaml` — `event_intelligence.alert_family_modes` (Move confirmed / Early live modes)
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — behavioral contract entry + rollback
- `tests/test_intelligence_alert_contracts.py` — mapper expectations including ARM→Move confirmed (must change intentionally)
- `tests/test_intelligence_interpretation.py` — interpretation / linker regressions

**Tables / durable rows (forensic only):**

- `intelligence_observations`, `intelligence_decisions`, `intelligence_policy_evaluations`, `intelligence_events`, `alerts_sent`

**Log / reason codes (stable strings to preserve or add):**

- Existing: `role_b_outage_stem_no_fail_open`, `groq_fail_open_movement`, `starting_move_m5`, `association_basis_not_identity`, `movement_structure_ok`
- New skip reasons (names subject to claim verification for collision; prefer snake_case consistent with enqueue skips): `arm_not_alert_now`, `ticker_collision_block`, `tweet_ca_mismatch`, `market_mint_mismatch` (reuse `association_basis_not_identity` where the same semantic already exists)

## 6) Scope Contract

### In Scope

1. Product-family mapping: Early and Move confirmed require `ALERT_NOW` (mirror narrative emergence’s ALERT_NOW-only rule).
2. Enqueue defense-in-depth: live Early / Move confirmed cannot Telegram-enqueue on `ARM_FOR_MARKET`.
3. Delivery identity gates for Early / Move confirmed live path: identity-grade association basis; reject `ticker_collision`; when observation CAs non-empty, selected mint must match one; for Move confirmed when market mint is available on interpretation/market context, selected mint must match it.
4. Exact-CA pool reachability on chain-scoped market re-eval so linker exact-CA force-pass is not starved by stem-only Base/Solana/etc. lookup.
5. Focused tests updating the intentional ARM→Move confirmed mapper expectation; coverage for CA mismatch and ARM non-delivery.
6. Discrepancy log behavioral entry with rollback.

### Out of Scope

- Changing Role B prompt text, evidence-field flags, or fail-open boolean semantics for ranking/ARM.
- Catalyst `passes_corroboration_gate` / working-set stem substring policy.
- Formatter-only “hide source tweet” workarounds.
- Preset-level Base/Ethereum discovery enable/disable redesign.
- Broad refactor of candidate ranking / lived-book weights (owned by prompt 26).

### Non-Goals

- Making ARM invisible in event state / armed_until persistence.
- Requiring Groq Role B SUCCESS for every Move confirmed when exact-CA identity already proves mint equality.
- Multi-tweet corroboration search at enqueue (source tweet remains the triggering observation).

## 7) Behavior Contract

Implement in dependency order. Each change must keep **Pattern reference** as the implementation authority.

### Change 1: Early / Move confirmed product mapping requires `ALERT_NOW` (P0)

- **Current:** `map_decision_to_family` treats `ARM_FOR_MARKET` as product-eligible for `SOCIAL_CATALYST_EARLY` and `SOCIAL_MOVE_CONFIRMED` when timing / event family match. Narrative emergence already requires `ALERT_NOW` only. High-alpha mapping separately allows ARM.
- **Required:** For Early and Move confirmed mapping only, require `decision.outcome == ALERT_NOW`. ARM must return non-product (`None`) for those families. Preserve high-alpha ARM eligibility unless claim verification proves it must change. Preserve risk-warning and narrative rules.
- **Pattern reference:** `map_decision_to_family` narrative branch already requiring `AlertDecisionOutcome.ALERT_NOW` for `NARRATIVE_EMERGENCE` — apply the same product-outcome discipline to Early / Move confirmed.
- **Integration:** `EventCoordinator._maybe_deliver_product_alert` → `IntelligenceAlertEnqueue.maybe_deliver_from_decision`; policy preview family becomes non-product for ARM Early/Move.
- **Risk:** Existing test `test_mapper_early_confirmed_narrative_risk_high_alpha` currently expects ARM→Move confirmed — update as intentional contract change; search for sibling assertions.

### Change 2: Enqueue defense-in-depth — ARM never live-delivers Early / Move confirmed (P0)

- **Current:** After family mapping, live mode + identity_valid + mint admit + Argus can enqueue without checking outcome.
- **Required:** Before live Telegram enqueue for `SOCIAL_CATALYST_EARLY` and `SOCIAL_MOVE_CONFIRMED`, if outcome is not `ALERT_NOW`, persist delivery evaluation with skip reason `arm_not_alert_now` (or verified equivalent), `telegram_enqueued=false`, and return. Do not claim Redis delivery key as success path for that skip if existing claim ordering would strand retries — follow the same claim/skip ordering pattern already used for `invalid_identity` / `mint_suffix_unrecognized` after claim verification of claim timing.
- **Pattern reference:** Existing pre-enqueue skips in `IntelligenceAlertEnqueue.maybe_deliver_from_decision` (`invalid_identity`, `mint_suffix_unrecognized`, `argus_suppressed`) + `_persist_delivery_evaluation` skip_reason field.
- **Integration:** Must have blocked incident decision `altdec_1e56…` even if mapping had still labeled a family.
- **Risk:** Preview / evaluation_preview modes must remain non-sending; do not break shadow family modes.

### Change 3: Delivery identity gates for live Early / Move confirmed (P0)

- **Current:** Aggregator enforces `_IDENTITY_BASES` before ALERT_NOW, but ARM delivery bypassed that. `ticker_collision` is computed on `TokenCandidate` but not consulted at enqueue. Observation CAs are not compared to selected mint at delivery. Market mint on `MarketAssessment` is not passed into enqueue.
- **Required:** For live Early / Move confirmed enqueue (after identity_valid / before or with mint admit — choose the earliest safe point consistent with existing skip ordering), enforce:
  1. Selected `association_basis` must be one of exact_ca, cashtag, armed_event (same set as aggregator `_IDENTITY_BASES`).
  2. Reject when `ticker_collision` is true.
  3. When `observation.cas` is non-empty, selected normalized mint must equal one observation CA under the same normalization rules already used for token identity elsewhere (`TokenIdentity` / existing mint normalize helpers — verify which helper the linker and admit paths already use; do not invent a third normalizer).
  4. For `SOCIAL_MOVE_CONFIRMED` only: when market mint is available from interpretation market assessment (wire from `_maybe_deliver_product_alert`, which already reads `interpretation.market` for timing), selected mint must equal that market mint under the same normalization.
- **Pattern reference:** Aggregator `_IDENTITY_BASES` + reason `association_basis_not_identity`; enqueue’s existing `admit_social_launchpad_mint` hard gate; coordinator already threading `interpretation.market.timing_state` into delivery — extend that threading for mint, do not create a parallel delivery bus.
- **Integration:** Skip reasons must be persisted via `_persist_delivery_evaluation` for soak forensics. Operator Telegram must not send.
- **Risk:** Move confirmed with missing market mint on some social-first timing paths — if market mint is absent, gate 4 is inactive; gates 1–3 still apply. Do not invent a market mint from selected candidate (that would tautologically pass).

### Change 4: Exact-CA candidate pool reachability under chain-scoped stem lookup (P0)

- **Current:** Pipeline builds `exact_ca_mints` from observation CAs and extractors, then often fills pairs via `SocialMarketLookup(lookup_stems, chain_id)`. Lookup resolves a single chain and returns stem/cache/Dex roster pairs. `TokenLinker.link` exact-CA force-pass only selects CAs present in that pool. Market re-eval with Base chain can therefore omit a Solana tweet CA and fall through to STEM.
- **Required:** When `exact_ca_mints` is non-empty, ensure those mints are hydrated into the `LinkablePair` candidate list used by `TokenLinker.link` (merge with stem lookup results). Prefer reusing ScopeDex / Dex tokens-by-mint hydration already present in `scopedex/client.py` (`fetch_token_momentum_snapshot` or the shared tokens URL pattern) adapted into `LinkablePair` the same way `SocialMarketLookup` already builds pairs from Dex/cache members. Stem lookup may remain chain-preferenced; it must not erase exact-CA pairs.
- **Pattern reference:** `TokenLinker.link` exact-CA branch (force_pass when mint in pool); `SocialMarketLookup` pair construction / admit filtering; ScopeDex tokens-by-mint fetch. Extend, do not add a second linker.
- **Integration:** Social-first Early that already works must not regress. Market-first / re-eval must be able to keep Solana exact CA when that is the tweet identity even if the moving market tick is a different chain — in that case Change 3 market-mint / tweet-CA gates correctly prevent Move confirmed Telegram for the wrong mint while still allowing correct ARM/abstain outcomes upstream.
- **Risk:** Provider shape / multi-chain token response — if claim verification cannot find a repo-verified hydrate path, stop and spike; do not guess Dex response fields.

### Change 5: Focused tests and discrepancy log (P0)

- **Current:** Mapper test encodes ARM→Move confirmed as desired; enqueue identity mismatch class under-tested.
- **Required:**
  1. Update mapper tests: ARM + starting_move / market_first must not map to Move confirmed; ALERT_NOW still maps.
  2. Enqueue / identity helper tests: ARM does not telegram-enqueue Early/Move; STEM + ticker_collision skips; observation CA vs different selected mint skips; Move confirmed market mint mismatch skips.
  3. Linker/pipeline test: when exact CA pairs are present alongside chain-stem pairs, exact CA wins (existing force-pass behavior preserved).
  4. Discrepancy log entry describing ARM non-delivery + identity gates + rollback (revert mapping/enqueue gates / feature flags if any typed config is introduced — prefer zero new config unless necessary).
- **Pattern reference:** `tests/test_intelligence_alert_contracts.py` structure; discrepancy log entry shape from prompt 28 / prompt 26 entries in `03_discrepancy_log.md`.

## 8) Input / Output Contracts

- **Inputs:**
  - `AlertDecision` with `outcome`, `reason_codes`, `selected_candidate` (`association_basis`, `ticker_collision`, `normalized_address`, `chain_id`, `symbol`)
  - `SocialObservation` with `cas`, `cashtags`, `name_stems`, `text`, `observation_id`, author handle
  - `EventFamily`, `MarketTimingState`
  - Optional market mint / chain from `MarketAssessment` on `InterpretationResult.market`
  - Existing `EventIntelligenceConfig.alert_family_modes`, Argus budget config, mint suffix filter
- **Outputs:**
  - Product family mapping: Early / Move confirmed only for `ALERT_NOW` when other mapping predicates hold
  - Delivery result: `telegram_enqueued` true only when live mode + ALERT_NOW + identity gates + existing admit/Argus/claim gates pass
  - Persisted policy evaluation rows with honest skip_reason values for blocked ARM / identity mismatches
  - Interpretation candidates: exact-CA mints remain linkable when present on the observation even under chain-scoped stem lookup
- **External dependencies:** DexScreener token/pair surfaces already used by `SocialMarketLookup` / ScopeDex client; Groq Role B unchanged; SQLite via `PersistenceStore`; Redis claim-once remains acceleration for delivery dedupe (fail-open semantics unchanged — do not make Redis the identity authority)
- **Config / integration:** Prefer enforcing in code against existing enums/reason codes. Introduce typed config only if a rollback flag is necessary; default-safe must block the incident class. Record any flag in discrepancy log with rollback.

## 9) Implementation Rules

- Bounded atomic diffs; no opportunistic refactors outside cited modules.
- Absolute package imports `degenscope_v2.*`; Python 3.12; strict mypy; Black 88 / Ruff.
- Cite and follow `AGENTS.md` for PersistenceStore, secrets, structured logging.
- Do not import `playground/tests` from production.
- Do not weaken launchpad admit, movement structure gates, or lived-book dormancy rules while fixing identity delivery.
- Preserve positive control: Solana exact-CA Early for the incident tweet class must still be deliverable when outcome is ALERT_NOW and gates pass.
- Forensic narrative in completion chat only; optional machine-readable fixtures under `playground/out/` only if a spike became necessary.

## 10) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_alert_contracts.py tests/test_intelligence_interpretation.py
# plus any new focused identity/enqueue test module created by this task
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

**Task-specific assertions:**

- Mapper: `ARM_FOR_MARKET` + `MARKET_FIRST` / `starting_move` does not yield `SOCIAL_MOVE_CONFIRMED`.
- Mapper: `ALERT_NOW` + starting_move / market_first still yields Move confirmed when other predicates hold.
- Enqueue: ARM decision cannot set `telegram_enqueued` true for Early/Move in live family mode.
- Identity: observation CA Solana + selected Base → skip, no enqueue.
- Identity: `ticker_collision` true → skip.
- Identity: Move confirmed with market mint M and selected mint N≠M → skip.
- Linker: exact CA present in pool wins over STEM homonym.
- Replay mental check against incident ids: ARM decision class must not reach `alerts_sent`.

**If verification fails:** record exact failure; separate pre-existing vs newly introduced; do not claim clean by omission.

## 11) Acceptance Evidence Contract

Follow `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` and §8 of `Resources/prompts/prompt_structure.md`.

In completion chat:

1. Requirement traceability table for each `EI-ID-*` finding → files → tests → residual gaps.
2. Explicit statement that Role B fail-open ranking behavior was **not** redesigned; delivery identity + ARM non-delivery are the controls.
3. Explicit statement that high-alpha ARM mapping was preserved or intentionally changed with evidence.
4. Commands + results for mypy / black / ruff / focused pytest.
5. Discrepancy log entry path + rollback instructions.
6. Confirmation that formatter source-tweet attachment was left as triggering observation and identity is enforced pre-enqueue.

**Acceptance criteria:**

1. Live Early / Move confirmed require `ALERT_NOW`.
2. Incident class (STEM Base homonym + ARM + Solana tweet CA) cannot Telegram-enqueue Move confirmed.
3. Exact-CA pool hydration restores linker reachability for observation CAs under chain-scoped stem lookup.
4. Mandatory source gates pass or failures are itemized with cause.
5. Discrepancy log updated.

## 12) Deliverables

- Production changes for Changes 1–4
- Focused tests including intentional mapper contract update
- Discrepancy log entry
- Completion chat forensic summary (no markdown forensics under `playground/out/`)

## 13) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| ARM cannot live-deliver Early/Move | | | |
| Early/Move mapping ALERT_NOW-only | | | |
| STEM / ticker_collision blocked at delivery | | | |
| Tweet CA ↔ selected mint consistency | | | |
| Move confirmed market mint pin when market mint present | | | |
| Exact-CA pool hydration on re-eval | | | |
| Role B fail-open left for ranking/ARM only | | | |
| Discrepancy log + gates | | | |

## 14) Out-of-Scope Guardrails

- Do not “fix” the incident by dropping source tweets from Telegram copy while still asserting the wrong mint.
- Do not remove `ARM_FOR_MARKET` from event persistence / armed_until.
- Do not re-enable gated Base discovery as a substitute for identity correctness.
- Do not treat FxTwitter display quirks as the root cause — durable SQLite identity split is authoritative for this incident.

## 15) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent must:

1. Re-read this prompt’s Investigation Findings Matrix and re-open every cited module path on the **current** branch.
2. Confirm that module names, class names, and function signatures still match: `map_decision_to_family`, `IntelligenceAlertEnqueue.maybe_deliver_from_decision`, `EventCoordinator._maybe_deliver_product_alert`, `EventCoordinator._evaluate_ranked_social`, `InterpretationPipeline.interpret`, `TokenLinker.link`, `SocialMarketLookup.lookup`, aggregator `_IDENTITY_BASES`, `MarketAssessment.mint`, `TokenCandidate.ticker_collision`.
3. Confirm enqueue skip/claim ordering so new skips cannot create duplicate-send or stranded-claim hazards relative to existing `claim_once` usage.
4. Confirm the Dex / ScopeDex tokens-by-mint hydrate path that will feed exact-CA `LinkablePair`s is the live one (symbol + return shape), or stop and spike if absent / ambiguous.
5. Confirm `tests/test_intelligence_alert_contracts.py` expectations that will intentionally change, and list them before editing.
6. Flag any discrepancy between this prompt and live code in the completion chat **before** implementing; do not silently reinterpret the incident.
7. Re-state the done-when criteria in one short paragraph after verification, then implement Changes 1→5 in order.

If any claim cannot be verified, label it `unknown-needs-spike` or `blocked-claim-mismatch`, and do not encode it as production truth.
