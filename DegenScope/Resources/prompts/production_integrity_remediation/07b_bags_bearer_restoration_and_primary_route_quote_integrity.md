# Bags Bearer Restoration and Primary Route Quote Integrity

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_07b`
- **Priority:** P0
- **Finding coverage:** SOAK-F03, SOAK-F16 (buy path degradation)
- **Depends on:** `07_local_soak_remediation_overview.md`; coordinate with `07a` but may run in parallel
- **Primary output:** validated Bags API bearer contract; restored primary Bags quote/execution when credentials are correct; operator-visible degradation when primary route unavailable
- **Allowed production change:** config validation/docs, bounded `bags_dbc_trader`/`core/config` fixes if code gap proven, soak verification artifacts — no secret values in repo

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Bags API 401 storm | 751 `bags_api_authentication_failed` events in soak logs; critical level with note CHECK BAGS_BEARER_TOKEN IN .env | repo-verified |
| Quote fallback during buy policy | `policy_bags_quote_failed_falling_back` in coordinator `evaluate_buy_policy` for multiple mints including `BbqcCT…` | repo-verified |
| Primary execution failure → Jupiter | `bags_execution_exception` then `triggering_jupiter_fallback`; `route_decision` with `FALLBACK_JUPITER` and `fallback_triggered=true` | repo-verified |
| Tradeability degraded by stale quote | Capital/tradeability decisions showed `quote_stale_or_impact_excessive` and downsized amounts during manual buy attempts (separate operator scenario) | repo-verified |
| Jupiter buy still succeeded | `coordinator_buy_executed` for `BbqcCT…` at `2026-07-02T15:19:29Z` | repo-verified |
| Config references bearer in env | `config/config.yaml` documents `BAGS_BEARER_TOKENS` in `.env`; `bags_dbc_trader.get_quote` emits auth failure | repo-verified |
| Root cause split unknown | Invalid bearer may be operator `.env` mistake vs code loading/rotation bug | inferred-needs-spike |

## Objective and Business Context

Bags.fm is the primary Solana launch route for Tier 1 fast-lane execution. During soak, invalid bearer tokens forced nearly every Bags quote and primary execution attempt to fail, pushing live trades through Jupiter fallback. Fallback preserved execution but degraded quote quality, tradeability evaluation, and operator confidence in route truth.

This prompt requires distinguishing configuration failure from code regression, restoring primary-route integrity when credentials are valid, and making degradation visible to operators. Jupiter fallback must remain a documented safe path, not a silent default.

## Codebase Anchors

- `src/degenscope_v2/trading/bags_dbc_trader.py` — `get_quote`, `execute_buy`, authentication error logging
- `src/degenscope_v2/trading/router.py` — `execute_buy`, `triggering_jupiter_fallback`, `route_decision` logging
- `src/degenscope_v2/trading/coordinator.py` — `evaluate_buy_policy`, `policy_bags_quote_failed_falling_back`
- `src/degenscope_v2/core/config.py` — secret loading for Bags bearer tokens
- `config/config.yaml` — non-secret Bags trader settings and env interpolation references
- `.env` — operator credential location (inspect contract only; never commit secrets)
- `logs/errors.log`, `logs/components/trading.log` — 401 evidence

## Scope Contract

### In Scope

- Verify env/config contract for Bags bearer token(s): names, pluralization, interpolation, and runtime consumption path
- Determine whether 401 during soak is explained by invalid/missing operator credential vs code defect
- If config-only: produce soak operator checklist for bearer rotation and verification (redacted artifacts)
- If code gap: align secret loading, rotation, or error surfacing with existing Pydantic `SecretStr` patterns
- Propose operator-visible signal when primary Bags route is unavailable (distinct from silent Jupiter fallback)
- Bounded live or spike proof that Bags quote succeeds with valid bearer

### Out of Scope

- Removing Jupiter fallback
- Changing Scalping entry thresholds
- Coordinator runner idempotency (`07a`)
- Alert delivery (`07c`, `07d`)
- Remote production deploy

### Non-Goals

- Do not hardcode bearer tokens in source or artifacts
- Do not treat every Jupiter fallback as a defect when Bags route is genuinely unavailable
- Do not weaken tradeability gates solely to force buys through degraded quotes

## Behavior Contract

1. **Bearer credential contract verification**
   **Current Behavior:** `bags_api_authentication_failed` logs 401 Invalid Token provided; config references env bearer tokens; soak had persistent 401s.
   **Required Behavior:** Investigate and document the exact credential type, env variable name(s), config overlay resolution order, and runtime call site that attaches bearer auth to Bags API requests. Confirm whether soak failure is fully explained by invalid operator credential.
   **Input/Output Contract:** Input is effective config at runtime; output is verified contract map and pass/fail checklist without secret values.
   **Integration points:** `core/config.py`, `config/config.yaml`, `bags_dbc_trader.py` quote and execution methods.
   **Pattern reference:** existing `SecretStr` and `get_secret_value()` usage in `core/config.py` per `AGENTS.md`.

2. **Primary route preference with explicit fallback**
   **Current Behavior:** Router attempts PRIMARY_BAGS, logs exception, triggers Jupiter fallback, logs `route_decision` with `fallback_triggered=true`.
   **Required Behavior:** Preserve fallback semantics; when bearer is valid, primary Bags route should succeed without unnecessary fallback; when bearer invalid, failure must be explicit in logs and operator-facing degradation signals.
   **Input/Output Contract:** Input is buy request with route policy; output is route decision with primary/fallback reason codes suitable for metrics and operator alerts.
   **Integration points:** `trading/router.py`, `bags_dbc_trader.py`, Jupiter trader adapter.
   **Pattern reference:** `route_decision_start`, `triggering_jupiter_fallback`, and `route_decision` events in soak trading logs; remediation `02b` aggregator fallback boundary.

3. **Tradeability quote integrity**
   **Current Behavior:** Buy policy evaluates Bags quote; 401 causes fallback quote path and `quote_stale_or_impact_excessive` degradations in tradeability decisions.
   **Required Behavior:** Investigate whether tradeability evaluation should distinguish auth failure from market stale/impact failures so operator messaging and capital downsizing reflect the true cause.
   **Input/Output Contract:** Input is quote attempt result; output is tradeability reason codes that separate auth, stale quote, and impact excess where evidence supports it.
   **Integration points:** `coordinator.evaluate_buy_policy`, tradeability decision persistence, capital allocation downstream.
   **Pattern reference:** `tradeability_decisions` and `capital_allocation_decisions` tables; manual buy policy errors in `telegram/trade_executor.py`.

4. **Operator degradation visibility**
   **Current Behavior:** Fallback may succeed without a Telegram operator alert explaining primary Bags unavailability.
   **Required Behavior:** Propose bounded operator-visible degradation (log metric, optional alert hook for `09b`) when primary Bags auth fails persistently during live trading window.
   **Input/Output Contract:** Input is classified Bags API failure; output is low-cardinality operational signal without secret leakage.
   **Integration points:** structured logging, optional alert enqueue for operator channel.
   **Pattern reference:** `bags_api_authentication_failed` critical log fields; `shared/logging_config.py` redaction path.

## Acceptance Criteria

- Credential contract documented with env key names and config path (no secret values)
- With valid bearer, bounded proof shows Bags quote success and PRIMARY_BAGS route decision without 401
- With invalid bearer, proof shows explicit auth classification and preserved safe fallback behavior
- No regression to Jupiter fallback when Bags primary is healthy
- If code changed: mypy, black, ruff gates pass

## Verification Plan

- Inspect live `.env` contract and effective config resolution (redact values in notes)
- poetry run pytest with selectors for bags trader, router fallback, and config loading
- Optional bounded spike: single quote call with valid bearer using existing Poetry entrypoint
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/ if source changed

Save sanitized artifacts under `playground/out/bags_bearer_quote_integrity/`:

- credential_contract.md
- primary_vs_fallback_matrix.md
- tradeability_reason_code_review.md
- redaction_check.md

## Deliverables

- Root-cause classification: operator config vs code defect
- Implementation or operator runbook accordingly
- Sanitized verification artifacts
- Sibling scan: `bags_dbc_trader.py`, `router.py`, `coordinator.py`, `core/config.py`

## Blocking Conditions

- Valid bearer unavailable and owner declines ephemeral credential for bounded proof — record hard blocker with credential type/location
- Fix would remove Jupiter fallback entirely
- Fix would log or persist bearer token values
- Quality gates cannot run when source changes are made

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F03 | Valid bearer restores primary Bags quote; auth failures explicitly classified |
| SOAK-F16 | Reference buy path would not degrade solely due to 401 when credentials are correct |

## Mandatory Claim Verification Gate

Before changing code or declaring config-only closure, re-read `bags_dbc_trader.py` auth header construction, `core/config.py` Bags bearer field definitions, and `config/config.yaml` env references. Confirm the env variable names in this prompt match live code. Run a redacted config resolution check in the local environment and record whether 401 reproduces with the current `.env`. If the credential path differs from this prompt, update evidence and stop until the contract is re-established. Do not assume the soak 401 was operator error without verification.
