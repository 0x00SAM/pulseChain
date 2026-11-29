# TASK TITLE: Pump Attention On-Chain Momentum Gate

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_27`
- **Task Type:** `implementation` (spikes-first)
- **Priority:** P0
- **Authoritative inputs:**
  - `.cursor/plans/pump_attention_onchain_gate_71b5203d.plan.md`
  - This prompt (binding behavior contract)
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (Python style, spikes-first, PersistenceStore/Redis authority, task completion verification gate)
- **Depends on:** none for sequencing; may run while Event Intelligence cutover docs (`22`/`23`) are open, but must not reopen legacy F1/F2/F3 delivery
- **Parallel track:** none that edits `pumpfun/worker.py` enqueue ownership
- **Finding coverage:** `PUMP-ATT-ONCHAIN-01` … `PUMP-ATT-ONCHAIN-08` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:** Pump Attention Telegram (`PUMP_ATTENTION` and `PUMP_ATTENTION_ANALYZER`) requires livestream attention **and** on-chain momentum; dumping or inactive books must not alert on viewers alone
- **Allowed production change:**
  - `src/degenscope_v2/pumpfun/` (gate, enrich wiring, worker enqueue path)
  - `src/degenscope_v2/core/config.py` (`PumpfunIntelligenceConfig` / nested gate model)
  - `config/config.yaml` (`pumpfun.intelligence` + optional Argus budget tweak justified by spike)
  - Narrow reuse/injection of an existing lifecycle-owned Dex/HTTP enrich surface (verify `web/main.py` + `scopedex/client.py` ownership before wiring)
  - Focused tests under `tests/`
  - Discrepancy log entry under this series `03_discrepancy_log.md`
  - Spike modules under `playground/tests/` and machine-readable artifacts under `playground/out/pump_attention_onchain_gate/`
- **Out of scope:** re-enabling `PUMP_DIRECT_LAUNCH` delivery; rewriting livestream viewer feature math; trading execution; Event Intelligence family cutover; ScopeForge / entity-graph cleanup; inventing a second Redis truth store; Solana-only shortcuts that break multi-chain conventions elsewhere

## 2) Objective and Business Context

Operators observed Telegram rows labeled **Pump Attention Analyzer** for tokens that look dumped or inactive. Prior investigation (plan + live DB/log soak after a clean local redeploy) showed this is structural:

- The Pump Attention path promotes alerts from **viewer-tier / attention-policy** evidence.
- It builds a `MarketSnapshot` that carries mint and curve mcap/price but **not** DexScreener multi-timeframe price-change or buy/sell volume fields.
- ScopeDex primary / OG / graduated-moving lanes already enforce multi-TF and buy-volume materiality via shared helpers in `social/argus_ravn_response.py` before Telegram enqueue. Those helpers are **not** called on the Pump Attention enqueue path.
- Shortly after a clean deploy, alert-worker backlog showed a heavy `PUMP_ATTENTION_ANALYZER` flood (on the order of tens of distinct mints queued within minutes, Argus budget then hitting `cap_per_window=100` for that trigger), while light `PUMP_ATTENTION` was rarer. This is product noise, not a formatter typo.

**Product goal:** keep Pump Attention as a livestream-attention product, but require **on-chain momentum corroboration** so Telegram only fires when attention and market structure agree.

**Architectural goal:** extend proven ScopeDex materiality helpers and Pump fail-closed enqueue suppress patterns. Do not invent a parallel gate language, a per-alert HTTP client, or a Redis-authoritative decision store.

## 3) Investigation Findings Matrix

Treat these as **hypotheses already evidenced in the prior investigation**. Re-open the cited modules and confirm before coding. If live code disagrees, stop, record discrepancy, and replan that slice.

| ID | Finding | Evidence (prior investigation) | Production implication |
| --- | --- | --- | --- |
| `PUMP-ATT-ONCHAIN-01` | Viewer gate can promote `no_op` → `primary_alert` when `should_enqueue_pump_attention_light` passes | `PumpIntelligenceWorker.process_observations` in `src/degenscope_v2/pumpfun/worker.py`; logs `attention_viewer_gate_pass` with `promoted=true` | Viewers alone must not be sufficient for Telegram; on-chain gate must own promotion eligibility |
| `PUMP-ATT-ONCHAIN-02` | Attention `MarketSnapshot` lacks `price_change_*` / `volume_*` / `txns_*` | `_market_snapshot_from_observations` only sets mint, curve mcap/price, observation raw_json | Shared multi-TF helpers cannot pass until snapshot is enriched or a gate-only view is built |
| `PUMP-ATT-ONCHAIN-03` | ScopeDex applies `evaluate_primary_alert_materiality_gate` before primary Telegram enqueue; Pump Attention does not | `scopedex/worker.py` call sites; helpers in `social/argus_ravn_response.py` (`evaluate_primary_alert_materiality_gate`, `evaluate_multi_timeframe_momentum_gates`) | Reuse those helpers for Dex-backed books; do not reimplement m5 / HTF / buy>sell logic |
| `PUMP-ATT-ONCHAIN-04` | Analyzer lane can enqueue without the light viewer re-check | `_queue_argus_ravn_response`: light uses `should_enqueue_pump_attention_light`; analyzer uses `analyzer_adds_material_sections` | On-chain gate must apply to **both** `PUMP_ATTENTION` and `PUMP_ATTENTION_ANALYZER` |
| `PUMP-ATT-ONCHAIN-05` | Attention policies run with `flow=None`, so flow-dependent dump traps stay unknown | `evaluate_policies(..., flow=None)` in `process_observations`; policies in `pumpfun/signals.py` | Do not rely on `attention_trap` alone; add an independent on-chain gate |
| `PUMP-ATT-ONCHAIN-06` | Creator delivery gate is shadow in prod yaml | `config/config.yaml` `creator_delivery_gate_mode: "shadow"` | Serial-launcher hard-block is out of this prompt unless owner expands scope |
| `PUMP-ATT-ONCHAIN-07` | `PUMP_ATTENTION_ANALYZER` format path is livestream-centric, not ScopeDex multi-TF analyzer body | `alert_router` + `format_pump_attention_message` in `alerting/message_formatter.py` | Formatter redesign is secondary; **delivery suppress** is the mandatory fix |
| `PUMP-ATT-ONCHAIN-08` | Clean-deploy soak: many analyzer alerts then Argus budget exhaustion | `alerts_sent` rows with trigger `PUMP_ATTENTION_ANALYZER`; logs `argus_scope_enqueue_suppressed` / `budget_exhausted` for `pumpfun_platform_attention` | After quality gate, optionally lower analyzer Argus cap using spike-justified numbers only |

## 4) Spike Reference Matrix

| Change area | Spike / artifact the agent must produce or consume | What to reuse from existing code |
| --- | --- | --- |
| False-positive quantification | **Required before production defaults:** `playground/tests/pump_attention_onchain_gate_spike.py` → `playground/out/pump_attention_onchain_gate/alert_vs_momentum.json` | Recent `alerts_sent` mints with `PUMP_ATTENTION` / `PUMP_ATTENTION_ANALYZER`; local `pump_curve_snapshots` history; Dex token/pair fields via the same public DexScreener token route shape already used by `ScopeDexClient` enrich |
| Dex multi-TF contract | Consume live helper semantics (no new spike if helpers are repo-verified) | `evaluate_primary_alert_materiality_gate`, `evaluate_multi_timeframe_momentum_gates`, `snapshot_price_change_m5` in `social/argus_ravn_response.py`; ScopeDex `primary_alert_gate` defaults in `config/config.yaml` |
| Volume buy/sell fields | If spike shows token REST alone lacks buy/sell splits needed for h24 buy>sell | `scopedex/pairs_search.py` `fetch_pairs_volume_metrics` / enrich merge patterns already used when ScopeDex attaches `volume_buy_*` / `volume_sell_*` onto snapshots |
| Curve fallback thresholds | Same spike artifact must report pass rates for bonding-curve short-window deltas when Dex fields are missing | `pump_curve_snapshots` repository list APIs already used by Pump alert baseline join (`resolve_pump_curve_baseline_at` / curve list helpers in `pumpfun/`) |
| Argus budget hygiene | Spike section recommending analyzer `cap_per_window` only after suppress rates are known | Existing `pumpfun.intelligence.argus_delivery.budgets` entries for `PUMP_ATTENTION_ANALYZER` |

Spike rules (mandatory):

- Spikes validate and probe; `tests/` assert the final production contract after implementation.
- Machine-readable JSON under `playground/out/pump_attention_onchain_gate/` only; forensic narrative stays in the completion chat.
- Do not promote unspiked numeric defaults into yaml when the spike can measure them from recent alerts.

## 5) Codebase Anchors

Re-open these before editing. Line numbers go stale; function and module names are the anchors.

**Pump Attention hot path**

- `src/degenscope_v2/pumpfun/worker.py` — `PumpIntelligenceWorker.process_observations`, `_queue_argus_ravn_response`, `_market_snapshot_from_observations`, `_market_snapshot_from_flow_window`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `should_enqueue_pump_attention_light`, `organic_fastpath_eligible`, `should_enqueue_pump_direct_lane`, `build_pump_attention_alert`, trigger mapping
- `src/degenscope_v2/pumpfun/attention.py` — viewer velocity / spike features (preserve; do not replace)
- `src/degenscope_v2/pumpfun/signals.py` — `evaluate_policies`
- `src/degenscope_v2/pumpfun/runtime.py` — `PumpEnrichmentRuntime` lifecycle ownership
- `src/degenscope_v2/pumpfun/live_sampler.py` — currently-live discovery
- `src/degenscope_v2/pumpfun/repository.py` — attention / curve / decision persistence

**Proven materiality / enrich patterns to reuse**

- `src/degenscope_v2/social/argus_ravn_response.py` — `evaluate_primary_alert_materiality_gate`, `evaluate_multi_timeframe_momentum_gates`, `snapshot_price_change_m5`, `evaluate_og_pump_gate` / graduated-moving cousins if spike proves they fit (prefer primary-gate first)
- `src/degenscope_v2/scopedex/worker.py` — call order: materiality gate then Argus enqueue for primary alerts
- `src/degenscope_v2/scopedex/client.py` — lifecycle-owned `httpx` client; token URL enrich that populates `MarketSnapshot` price-change fields; pair-details enrich helpers
- `src/degenscope_v2/scopedex/pairs_search.py` — buy/sell volume enrich when pair ids are known
- `src/degenscope_v2/alerting/analyzer_materiality.py` — `analyzer_adds_material_sections`
- `src/degenscope_v2/alerting/argus_delivery.py` — budget resolve / suppress logging
- `src/degenscope_v2/alerting/alert_router.py` — `PUMP_ALERT_TRIGGERS` delivery branch
- `src/degenscope_v2/alerting/message_formatter.py` — `format_pump_attention_message` (secondary only)

**Config / lifecycle**

- `src/degenscope_v2/core/config.py` — `PumpfunIntelligenceConfig`, `PumpfunConfig`, ScopeDex `PrimaryAlertGateConfig` field names for default alignment
- `config/config.yaml` — `pumpfun.intelligence.*`, `scopedex.primary_alert_gate`, Argus budgets under `pumpfun.intelligence.argus_delivery`
- `src/degenscope_v2/web/main.py` — where `ScopeDexClient` and `PumpEnrichmentRuntime` are constructed (verify whether Pump can receive an injected enrich dependency without a second client)

**Persistence / style**

- `src/degenscope_v2/persistence/store.py` — one store owner; no network inside `transactional()`
- `AGENTS.md` / `CLAUDE.md`

## 6) Scope Contract

### In scope

1. Spike-quantify recent Pump Attention alerts against Dex multi-TF / buy-sell and local curve history; write `alert_vs_momentum.json` with proposed defaults and suppress-rate estimates.
2. Add typed `pumpfun.intelligence` on-chain gate configuration (enable flag, Dex multi-TF knobs aligned to proven ScopeDex primary-gate semantics, curve-fallback knobs, stable reason codes).
3. Before enqueueing light or analyzer Pump Attention Telegram, enrich or build a gate-capable market view and apply:
   - Dex-backed shared materiality helpers when price-change fields are present;
   - bonding-curve fallback when Dex fields are unavailable;
   - fail-closed suppress with structured log reason when neither path shows momentum.
4. Stop viewer-only `no_op` → `primary_alert` promotion from being sufficient for delivery without the on-chain gate passing.
5. Apply the same on-chain gate to analyzer enqueue (close lane asymmetry).
6. Optionally lower `PUMP_ATTENTION_ANALYZER` Argus `cap_per_window` only with spike-justified values.
7. Focused tests, discrepancy-log entry, mypy/black/ruff, and a short post-fix soak check of suppress histogram vs remaining alerts.

### Out of scope

- Re-enabling direct-launch Telegram (`direct_launch_delivery_mode` remains owner-controlled; currently `"off"` in yaml)
- Flipping creator delivery gate from `shadow` to `hard_block` without separate owner approval
- Full OG liquidity floors on every livestream (too harsh for early curve unless spike proves a minimal activity floor is necessary)
- Rewriting `format_pump_attention_message` into a ScopeDex analyzer clone (may follow in a later prompt once delivery quality is fixed)
- EI cutover / dual-delivery / schema clean-slate work

### Non-goals

- A second materiality helper family that duplicates `evaluate_multi_timeframe_momentum_gates`
- Per-alert construction of `httpx.AsyncClient` / `ScopeDexClient`
- Using Redis as the authority for gate pass/fail
- Treating missing Dex data as “pass” (viewers-only backdoor)

## 7) Behavior Contract

### Change 1: Spike — alert mints vs on-chain momentum

- **Current:** Operators and logs show many analyzer alerts; there is no machine-readable classification of which would fail ScopeDex primary multi-TF or curve-up checks.
- **Required:** Produce `playground/out/pump_attention_onchain_gate/alert_vs_momentum.json` summarizing, per recent attention alert mint: Dex m5/h1/h6/h24 and buy/sell availability; whether shared primary-gate logic would allow; whether curve short-window delta would allow; classification `dump_or_inactive` / `momentum_ok` / `unknown_needs_manual`. Propose numeric defaults from measured distributions.
- **Pattern reference:** Existing playground spike layout (`playground/tests/` → `playground/out/<spike_name>/`) and Dex token enrich field shape already materialized by `ScopeDexClient` into `MarketSnapshot`.
- **Spike(s):** this prompt’s required spike (no prior artifact yet).
- **Code blocks to re-open:** `alerts_sent` query surface; `pumpfun/repository.py` curve list APIs; `scopedex/client.py` token enrich path; `social/argus_ravn_response.py` gate helpers (for offline classification only in the spike).

### Change 2: Typed configuration for attention on-chain gate

- **Current:** `PumpfunIntelligenceConfig` has viewer floors, organic fastpath, creator gate, Argus budgets — no on-chain momentum gate.
- **Required:** Add nested typed settings under `pumpfun.intelligence` with enable flag defaulting to on for production yaml after spike, Dex multi-TF knobs whose names/semantics align with `scopedex.primary_alert_gate` (m5 floor; non-negative h1/h6/h24; require h24 buy volume greater than sell when both present), and curve-fallback knobs (enable, window, min positive mcap or price change, min samples). Document rollback: set enable false.
- **Pattern reference:** Pydantic v2 nested models on `PumpfunIntelligenceConfig` / `PrimaryAlertGateConfig` in `core/config.py`; yaml nesting under `pumpfun.intelligence` and `scopedex.primary_alert_gate`.
- **Spike(s):** `alert_vs_momentum.json` for numeric defaults.
- **Code blocks to re-open:** `core/config.py` (`PumpfunIntelligenceConfig`), `config/config.yaml` pumpfun + scopedex primary_alert_gate sections.

### Change 3: Lifecycle-owned Dex enrich for attention snapshots

- **Current:** Attention snapshots never receive Dex price-change / volume fields. `ScopeDexClient` is constructed in `web/main.py` for ScopeDex, not obviously injected into `PumpEnrichmentRuntime` / `PumpIntelligenceWorker` (verify at implementation time).
- **Required:** Before attention enqueue, obtain a gate-capable market view for the mint using an **existing lifecycle-owned** HTTP/enrich path. Prefer injecting or sharing the already-started ScopeDex client (or a thin shared enrich helper owned by that client) rather than opening a new client per observation. Merge or overlay `price_change_*`, and when available `volume_*` / `txns_*`, onto the attention snapshot or a dedicated gate DTO. Never await enrich inside `PersistenceStore.transactional()`.
- **Pattern reference:** `ScopeDexClient` token enrich in `scopedex/client.py`; ScopeDex worker enrich-then-gate ordering; optional `pairs_search` volume attach when pair address is known.
- **Spike(s):** spike section on Dex field availability for livestream mints; pairs-search only if token REST lacks buy/sell splits needed for the shared helper.
- **Code blocks to re-open:** `web/main.py` Pump + ScopeDex construction; `pumpfun/runtime.py`; `pumpfun/worker.py` `__init__` / `_queue_argus_ravn_response`; `scopedex/client.py`; `scopedex/pairs_search.py`.

### Change 4: Shared Dex materiality gate on both attention lanes

- **Current:** ScopeDex primary alerts call `evaluate_primary_alert_materiality_gate` (fail-closed on missing m5, then multi-TF + h24 buy>sell). Pump Attention does not.
- **Required:** When Dex price-change fields are present on the gate view, call the shared primary materiality helper (and thus multi-TF helper) with config knobs from Change 2. On failure, suppress **both** light and analyzer enqueue with a stable reason code and structured log event (name must be low-cardinality; include reason, mint prefix, lane). Do not enqueue analyzer as a bypass.
- **Pattern reference:** `scopedex/worker.py` primary-alert materiality check immediately before Argus queue; Pump suppress logging style in `pump_alert_enqueue_suppressed` / `should_enqueue_pump_direct_lane` reason returns.
- **Spike(s):** `alert_vs_momentum.json` pass/fail rates under candidate m5 floors.
- **Code blocks to re-open:** `social/argus_ravn_response.py` gate helpers; `pumpfun/worker.py` `_queue_argus_ravn_response` light and analyzer branches; `pumpfun/alert_payload.py` for optional pure gate function placement.

### Change 5: Bonding-curve fallback when Dex fields are unavailable

- **Current:** Brand-new on-curve livestreams may lack Dex pair books; today that effectively means no on-chain gate at all.
- **Required:** If Dex materiality fields are unavailable, evaluate a Pump-local curve momentum gate over recent `pump_curve_snapshots` for that mint: require enough samples and a positive short-window mcap and/or price delta per spike defaults; fail-closed on flat/down/insufficient history. Log distinct reason codes for missing history vs negative delta. This fallback must not be weaker than “any nonzero viewers.”
- **Pattern reference:** Existing curve snapshot listing and baseline join used for Pump alert mcap honesty (`resolve_pump_curve_baseline_at` / repository curve lists); fail-closed reason tuples from `should_enqueue_pump_attention_light` / `should_enqueue_pump_direct_lane`.
- **Spike(s):** curve delta distributions in `alert_vs_momentum.json`.
- **Code blocks to re-open:** `pumpfun/repository.py`, curve models, `alert_payload.py` or a new small pure module under `pumpfun/` for the fallback evaluator.

### Change 6: Stop viewer-only promotion as a delivery authority

- **Current:** `process_observations` promotes `no_op` to `primary_alert` when the viewer gate passes, then queues Argus response.
- **Required:** Preserve viewer gating as a necessary condition for attention product eligibility, but make on-chain gate (Change 4/5) a necessary condition for Telegram enqueue. Viewer promotion alone must not create delivery when on-chain gate fails. Organic fastpath remains subject to the same on-chain gate.
- **Pattern reference:** Layered gates on ScopeDex (venue/lineage then materiality then Argus budget); Pump direct lane’s `should_enqueue_pump_direct_lane` as a hard pre-enqueue check.
- **Spike(s):** fraction of promoted `no_op` alerts that fail on-chain classification.
- **Code blocks to re-open:** `process_observations` promotion block; `_queue_argus_ravn_response` enqueue branches.

### Change 7: Optional Argus analyzer budget tightening

- **Current:** `PUMP_ATTENTION_ANALYZER` budget is `cap_per_window: 100` / `window_seconds: 900` under `pumpfun_platform_attention`.
- **Required:** After the quality gate lands, if the spike shows residual flood risk, lower only the analyzer cap to a spike-justified value and record rollback in the discrepancy log. Do not starve light `PUMP_ATTENTION` without evidence.
- **Pattern reference:** Existing Argus budget entries and `argus_scope_enqueue_suppressed` logging.
- **Spike(s):** post-gate projected enqueue rate in spike artifact.
- **Code blocks to re-open:** `config/config.yaml` `pumpfun.intelligence.argus_delivery.budgets`.

### Change 8: Tests, discrepancy log, verification

- **Current:** Tests cover viewer enqueue and Pump policies; they do not assert on-chain suppress for dump books on the attention path.
- **Required:** Focused tests for: Dex dump → suppress both lanes; Dex momentum → allow; Dex missing + rising curve → allow via fallback; Dex missing + flat/down curve → suppress; analyzer cannot bypass. Run mypy/black/ruff on `src/`. Add a discrepancy-log entry with evidence, defaults, and rollback. Completion chat must include the AGENTS.md requirement-traceability table and final verification summary. Forensic narrative stays in chat, not under `playground/out/` as markdown.
- **Pattern reference:** Existing Pump / ScopeDex materiality test styles under `tests/`; series discrepancy log format in `03_discrepancy_log.md`.
- **Spike(s):** fixture values derived from spike classifications (redacted).
- **Code blocks to re-open:** relevant `tests/test_pump*` / materiality tests; `03_discrepancy_log.md`.

## 8) Input / Output Contracts

### Gate input (logical)

- Mint identity and chain from the attention observation (`MarketSnapshot.mint` / `candidate_key`, `chain_id`).
- Viewer/policy eligibility already computed (existing attention path).
- Gate-capable market view: either Dex-enriched snapshot fields used by `evaluate_primary_alert_materiality_gate`, or a sequence of recent curve snapshots for fallback.
- Typed config from `PumpfunIntelligenceConfig` nested gate settings.

### Gate output (logical)

- Allow or suppress for **delivery** (both light and analyzer).
- Stable reason code string when suppressed (examples of categories to implement only if they match real branches: missing Dex m5, flat m5, negative HTF, sell-dominated h24, curve history insufficient, curve delta non-positive). Prefer reusing existing primary-gate reason strings when calling shared helpers.
- Structured log event on suppress; no Telegram enqueue on suppress.
- Persistence of attention observations / policy decisions may continue for research; this gate is a **delivery** authority, not a ban on recording features.

### External dependencies

- DexScreener public token/pair HTTP already used by `ScopeDexClient` (rate limits, 403/429 handling patterns must be respected; degrade to curve fallback or fail-closed per contract — verify which is safer against the spike, but never fail-open to viewers-only).
- Optional pairs-search volume enrich (known flaky decode rates in local soak logs); do not make buy/sell enrich a hard dependency if the shared multi-TF helper can still operate on available fields — but when buy and sell h24 are both present, shared helper’s buy>sell rule applies.
- Pump.fun curve snapshots already persisted by the Pump intelligence path.

## 9) Integration and Configuration Considerations

- Keep SQLite durable authority; Redis remains optional acceleration for Argus/dedupe only.
- Do not hold SQLite write locks across Dex HTTP.
- Pump Attention remains Solana pump.fun livestream product scope; do not silently generalize to BSC/TON Pump clones without owner evidence.
- Bags Social Lead, catalyst, and EI product families are untouched.
- Preserve `format_pump_attention_message` behavior unless a minimal metadata field is needed for operator honesty; formatter expansion is not the success criterion.
- Multi-chain repo rule still applies globally: do not introduce Solana-only helpers into shared identity modules.

## 10) Implementation Rules

1. Spikes first for defaults and Dex/curve availability; then production code.
2. Reuse shared ScopeDex materiality helpers; do not copy-paste parallel math.
3. One lifecycle-owned HTTP/enrich owner; inject into Pump worker/runtime after verifying `web/main.py` construction order.
4. Fail-closed delivery when on-chain momentum cannot be shown.
5. Same gate for light and analyzer.
6. Structured logs with stable event names and low-cardinality reasons.
7. Poetry for tests and gates; focused pytest only.
8. Record behavioral config in this series `03_discrepancy_log.md` with rollback path.

## 11) Verification Plan

```bash
poetry run python playground/tests/pump_attention_onchain_gate_spike.py
# confirm playground/out/pump_attention_onchain_gate/alert_vs_momentum.json

poetry run pytest -q tests/test_pump_attention_onchain_gate.py   # or the focused file names you add
# plus any existing pump attention enqueue tests you must update

poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-deploy soak checks (local or owner environment):

- `PUMP_ATTENTION_ANALYZER` enqueue/sent rate drops vs pre-fix flood.
- Suppress histogram shows on-chain reasons dominating viewer-only promotions.
- Remaining sent alerts correspond to Dex multi-TF pass or curve-fallback pass in logs/spike replay.
- No new `no such table` / import / lifecycle double-client errors.

## 12) Acceptance Evidence Contract

Completion chat must include:

1. Investigation claim re-verification notes (what was confirmed vs corrected).
2. Spike artifact path and key rates (Dex missing %, dump %, proposed defaults).
3. Requirement traceability table (requirement → implemented → verified → gaps).
4. Exact gate/test commands and results.
5. Discrepancy-log entry summary (enable flag, defaults, Argus cap change if any, rollback).
6. Residual risks (pairs-search flake, Dex 403, brand-new curve cold start) with owner/stop condition.
7. Confirmation that analyzer cannot bypass the on-chain gate.

## 13) Deliverables

- Spike module + `alert_vs_momentum.json`
- Typed config + yaml defaults
- Pump Attention enrich + on-chain gate on both delivery lanes
- Focused tests
- Discrepancy log entry
- Verification summary in chat (no forensic markdown under `playground/out/`)

## 14) Requirement Traceability (template for completion)

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Spike before defaults | | | |
| Dex shared multi-TF gate | | | |
| Curve fallback when Dex missing | | | |
| Both lanes gated | | | |
| No viewer-only delivery | | | |
| Lifecycle-owned enrich | | | |
| Tests + mypy/black/ruff | | | |
| Discrepancy + rollback | | | |
| Optional Argus cap | | | formatter honesty / creator hard-block deferred |

## 15) Mandatory Claim Verification Gate

**Before writing a single line of production code**, the implementing agent must:

1. Re-read `.cursor/plans/pump_attention_onchain_gate_71b5203d.plan.md` and this prompt end-to-end.
2. Open every Codebase Anchor module and confirm that named functions, classes, config keys, route families (`pumpfun_platform_attention`), and triggers (`PUMP_ATTENTION`, `PUMP_ATTENTION_ANALYZER`) still exist and match the described call order.
3. Confirm whether `PumpEnrichmentRuntime` / `PumpIntelligenceWorker` currently receive any Dex enrich dependency from `web/main.py`. If not, design injection against the existing lifecycle pattern; do not invent a second long-lived client without registering it for shutdown.
4. Confirm `evaluate_primary_alert_materiality_gate` fail-closed semantics on missing m5 and how that interacts with brand-new pump lives (this is why curve fallback exists).
5. Confirm analyzer enqueue branch does not already call a hidden materiality gate (prior investigation says it does not — verify).
6. Flag any discrepancy between this prompt and live code in `03_discrepancy_log.md` **before** encoding the wrong contract.
7. Label unresolved provider behavior `unknown-needs-spike` and run the spike rather than guessing defaults.

If any claim in the Investigation Findings Matrix cannot be confirmed, **stop that slice**, report the mismatch, and do not “fix forward” on a stale diagnosis.

## 16) Caveat to the Coding Agent

Double-check every claim and assumption in this prompt against the live repository before implementation. Module names, function signatures, config keys, Argus route families, and architectural relationships were traced during a prior investigation and plan pass; they can drift. Prefer reading the whole Pump Attention enqueue path and the ScopeDex primary-alert materiality path the same day you edit. When uncertain, spike or ask — do not invent parallel gate math, per-request HTTP clients, or a viewers-only fail-open. Success is fewer dumping/inactive Pump Attention Telegrams with reusable, battle-tested materiality semantics — not a new subsystem.
