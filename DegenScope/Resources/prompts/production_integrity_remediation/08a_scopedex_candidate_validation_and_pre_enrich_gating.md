# ScopeDex Candidate Validation and Pre-Enrich Gating

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_08a`
- **Priority:** P1
- **Finding coverage:** SOAK-F07, SOAK-F12 (upstream of Argus enqueue noise)
- **Depends on:** `07_local_soak_remediation_overview.md`
- **Primary output:** invalid ScopeDex candidates rejected or skipped before enrich/Argus/Twitter planning; material reduction in `scopedex_enrich_loop_failed` error storm
- **Allowed production change:** `scopedex/worker.py`, identity validation seams, decision traces, focused tests, sanitized artifacts

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Enrich loop error volume | 4,936 `scopedex_enrich_loop_failed` entries in `logs/errors.log` during soak | repo-verified |
| Invalid TON addresses | Errors from `ton_gainers_h24` preset with truncated or malformed TON keys | repo-verified |
| Invalid Solana addresses | Errors from `solana_trending_h6`, `solana_gainers_h24` with hex-like or truncated keys | repo-verified |
| Wildcard chain id | Errors referencing `Unsupported chain_id: '*'` in enrich path | repo-verified |
| Failure before social planning | Exceptions surface in `_enrich_loop` before Argus/Twitter search request construction succeeds | repo-verified |
| Downstream alert skip coupling | Invalid cross-chain keys later produce `alert_queued` then `alert_queued_skipped_token_not_discovered` | repo-verified |
| Earliest gate location | Whether discovery ingest vs enrich loop is the correct validation boundary | inferred-needs-spike |

## Objective and Business Context

ScopeDex is the Tier-2 market intelligence source. During soak it consumed significant worker capacity throwing per-candidate exceptions for addresses that can never normalize into valid `TokenIdentity` values. This pollutes `errors.log`, generates useless `alert_queued` volume, and starves alert delivery pipelines documented in `07c` and `08b`.

The proposed direction is early candidate validation with explicit skip decisions and decision traces, aligned with route-aware taxonomy from remediation prompt `01`. This is not a catch-all try/except; it is a gating contract at the correct architectural boundary.

## Codebase Anchors

- `src/degenscope_v2/scopedex/worker.py` — `_enrich_loop`, discovery observation handling, requalification and lineage recording
- `src/degenscope_v2/scopedex/models.py` — preset and candidate models
- `src/degenscope_v2/contracts/` — `TokenIdentity` and subject ref normalization (verify exact module path live)
- `src/degenscope_v2/trading/coordinator.py` — global gate patterns for Bags fast lane
- `Resources/prompts/production_integrity_remediation/01_source_taxonomy_and_route_aware_decision_fanin.md`
- `Resources/prompts/modern_degenscope_prompt_pack/16_scopedex_http_ws_discovery_enrich_and_budget_workers.md`
- `logs/errors.log`, `logs/components/scopedex.log`

## Scope Contract

### In Scope

- Identify earliest correct validation point for `candidate_key` and `chain_id` per preset family
- Reject or skip invalid candidates with structured decision trace (`invalid_candidate` or equivalent) instead of exception-per-row
- Prevent or reduce `alert_queued` emission for candidates that cannot satisfy `alert_router` `check_token_exists`
- Focused tests for TON, Solana, EVM, and wildcard chain cases observed in soak
- Sanitized error-class matrix artifact

### Out of Scope

- Disabling ScopeDex presets entirely
- Fixing Argus formatter delivery (`08b`)
- Twitter search worker implementation (`03`, `08c`)
- GeckoTerminal 429 handling (`09a`)

### Non-Goals

- Do not silently swallow enrich failures without a recorded skip decision
- Do not weaken valid candidate processing for healthy keys
- Do not copy DexScreener normalization from external repos as runtime dependency

## Behavior Contract

1. **Pre-enrich candidate validation**
   **Current Behavior:** `_enrich_loop` attempts Argus/social planning on raw `candidate_key`; invalid keys raise `ValueError` logged as `scopedex_enrich_loop_failed` with `exc_info`.
   **Required Behavior:** Investigate and validate candidates before expensive planning; invalid keys produce explicit skip outcome with reason code (invalid address, unsupported chain, wildcard chain) at debug or info level, not error storm.
   **Input/Output Contract:** Input is preset id, chain_id, candidate_key; output is proceed vs skip with stable reason code and optional decision trace row.
   **Integration points:** scopedex worker enrich entry, discovery observation enqueue, ProviderBudget consumption if applicable.
   **Pattern reference:** coordinator `coordinator_global_gate_failed` structured skip logging; prompt `01` route-aware decision traces.

2. **Chain-specific normalization rules**
   **Current Behavior:** Soak shows Solana base58, TON, and EVM-like keys failing `TokenIdentity.from_address` or equivalent validation.
   **Required Behavior:** Use existing DegenScope identity normalization contracts per chain; do not invent new address formats. Document which preset families produce which failure classes and whether DexScreener key shape requires pre-normalization at discovery.
   **Input/Output Contract:** Input is raw provider key; output is normalized identity or classified invalid.
   **Integration points:** contracts identity module, scopedex snapshot models.
   **Pattern reference:** Bags fast-lane mint handling in coordinator; `TokenIdentity` immutable value pattern in `AGENTS.md`.

3. **Downstream alert enqueue reduction**
   **Current Behavior:** Invalid candidates still generate `alert_queued` for Argus payloads with mints that never enter `tokens` table.
   **Required Behavior:** Investigate whether Argus `alert_queued` append should be gated on valid identity or Tier-2 delivery contract (external bot link without `tokens` FK) per PRD — coordinate findings with `08b` if product requires alternate path.
   **Input/Output Contract:** Input is validated candidate; output is no enqueue OR enqueue on approved Tier-2 contract only.
   **Integration points:** scopedex worker alert enqueue, pumpfun worker `_queue_argus_ravn_response` for comparison.
   **Pattern reference:** `alert_router.py` `alert_queued_skipped_token_not_discovered`; successful Bags `SOCIAL_LEAD_SIGNAL` where token exists.

4. **Operational metrics for invalid rate**
   **Current Behavior:** Invalid candidates visible only as error log volume.
   **Required Behavior:** Emit aggregate counters by preset and reason code for soak comparison before/after fix.
   **Input/Output Contract:** Input is skip events; output is low-cardinality metrics/logs exportable to soak artifact.
   **Integration points:** structlog in scopedex worker.
   **Pattern reference:** `07d` backlog health metrics pattern; ProviderBudget observation style if present in scopedex worker.

## Acceptance Criteria

- Bounded soak or test run shows material drop in `scopedex_enrich_loop_failed` rate for same presets
- Invalid candidates produce decision traces or skip logs without stack traces per row
- Valid Solana/EVM/TON candidates (from fixtures) still enrich successfully
- No increase in `alert_queued_skipped_token_not_discovered` for valid Tier-1 mints
- Source gates pass if code changed

## Verification Plan

- poetry run pytest with selectors for scopedex worker, identity validation, enrich gating
- Compare error counts in scopedex component log before/after bounded run
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts (deliver narrative sections in task completion **chat** per `AGENTS.md`; optional machine-readable JSON under `playground/out/scopedex_candidate_gating/` for automation only — **no markdown forensic bundles on disk**):

- invalid_candidate_class_matrix (chat; optional `invalid_candidate_class_matrix.json`)
- preset_failure_samples_redacted (chat; optional `preset_failure_samples_redacted.json`)
- before_after_error_counts (chat; optional `before_after_error_counts.json`)
- enqueue_gate_decision (chat; optional `enqueue_gate_decision.json`)
- redaction_check (chat; optional `redaction_check.json`)

## Deliverables

- Pre-enrich validation implementation
- Tests and metrics
- Enqueue gate recommendation for `08b`
- Sibling scan: scopedex worker/models, contracts identity, alert_router token gate

## Blocking Conditions

- Validation would drop valid candidates without fixture proof
- Cannot identify live `TokenIdentity` module path — stop and record
- Product requires Tier-2 alerts without token rows — must hand off enqueue contract to `08b` instead of silent drop

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F07 | Enrich error rate materially reduced; invalid keys traced not excepted |
| SOAK-F12 | Fewer unlinked mint alert_queued events from invalid ScopeDex keys |

## Scope Signal Remediation Handoff (2026-07-03)

### Already landed outside `08a`

- Invalid Scope alert identities are suppressed at Argus enqueue in `scopedex/worker.py` (`scopedex_scope_alert_enqueue_suppressed`, `scope_alert_enqueue_suppressed_total`) before `alert_queued` append.
- Shared `TokenIdentity` validation now rejects EVM zero address and Solana system program (`contracts/identity.py`).
- Liquidity/quote-token candidates (WETH, USDC, USDT, WBTC, WBNB, WSOL, etc.) are suppressed at ScopeDex alert enqueue via `is_liquidity_token()` in `contracts/identity.py`, wired in `_register_scope_alert_identity` with `reason=liquidity_or_quote_token`. Evidence: 8 soak rows where `candidate_key` was a quote/wrapped token (ethereum WETH/USDC/USDT/WBTC, bsc WBNB/USDT, base WETH/USDC) identified in `playground/tests/scope_signal_outcome_breakdown.py::LIQUIDITY_TOKEN_DENYLIST` and excluded from outcome replay; focused tests in `playground/tests/test_scope_signal_remediation.py`.
- Soak taxonomy artifact: `playground/out/scope_signal_remediation/missing_token_row_taxonomy.md` (40 invalid candidates; 2,848 scopedex Solana missing-discovery rows).

### Still owned by `08a`

- _(none — completed 2026-07-03)_

## Scope Signal Remediation Handoff — Completed `08a` (2026-07-03)

### Landed in this phase

- Pre-enrich gate at `_handle_enrich_target` entry via `evaluate_scopedex_enrich_candidate()` in `scopedex/worker.py`.
- Stable skip reason codes: `wildcard_chain`, `invalid_address`, `unsupported_chain`, `liquidity_or_quote_token`.
- Structured skip logging (`scopedex_candidate_skipped`), metric `scopedex_invalid_candidate_total` (labels: `preset`, `chain`, `reason`), and `NO_OP` decision traces when `source_event_id` is present.
- Validation boundary: enrich handler entry (before cache, ProviderBudget, HTTP enrich, Argus/Twitter planning). Discovery still enqueues raw WS keys for observability; pair/search kinds bypass mint validation except wildcard chain.
- Reuses `TokenIdentity.from_address` and `is_liquidity_token` from `contracts/identity.py` — no new address regex filters.
- Tests: `playground/tests/test_scopedex_candidate_gating.py`.
- Optional machine-readable fixtures: `playground/out/scopedex_candidate_gating/*.json`. Narrative forensic bundle delivered in task completion chat only.

### Handoff to `10b` / `10a` (Telegram extension)

- Pre-enrich gate (`08a`) remains downstream of discovery; **`10b` accepted** (verifier 39, 2026-07-03) — structured WS extraction landed with replay acceptance (no regex fallback at source).
- **`10a` accepted** — mint/pair/pool identity at enqueue and planner; gate-only blocking is not a substitute for lineage or Pump delivery work in `10c`/`10d`.
- Residual historical `invalid_address` rows in snapshots are not backfilled; re-measure skip volume after bounded live WS soak if needed.

### Handoff to `08b`

- Pre-enrich gate stops invalid mint keys before budget/HTTP/planning; alert enqueue suppression in `_register_scope_alert_identity` remains downstream safety net.
- Tier-2 delivery contract unchanged: `upsert_alert_tracking_token` + scope triggers bypass legacy `check_token_exists` (`playground/tests/test_scope_signal_remediation.py`).
- `08b` still owns formatter/dead-letter fixes, bounded materiality caps, and live Telegram delivery proof.
- Residual risk: `pair`/`search` enrich kinds and post-HTTP snapshot mint mismatches may still reach Argus/Twitter planning — consider defense-in-depth in `social/twitter_search.py` only if soak shows residual `scopedex_enrich_loop_failed` after bounded re-run.

## Mandatory Claim Verification Gate

Read `scopedex/worker.py` `_enrich_loop` and trace where `candidate_key` first enters Argus or Twitter planning. Locate live `TokenIdentity` validation API and confirm error types thrown today. Sample three failing `candidate_key` values from soak logs and reproduce classification locally before coding gates. If validation belongs at discovery rather than enrich, document evidence for boundary choice. Do not implement broad regex filters copied from external projects.
