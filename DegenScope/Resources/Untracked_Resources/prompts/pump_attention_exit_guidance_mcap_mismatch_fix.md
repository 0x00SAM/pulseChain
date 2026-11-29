# Implementation Task Prompt: Fix Pump Attention Alert Quality - Momentum Gates and Exit Guidance

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pump_attention_alert_quality_fix`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Target Branch/Range:** current active branch
- **Depends on:** investigation findings in `playground/out/pump_attention_exit_abnormality/findings.md` and `playground/out/pump_attention_declining_token_investigation/findings.md`
- **Parallel track:** none
- **Finding coverage:** Exit guidance mcap mismatch, onchain momentum gate failures allowing declining tokens, alert spam
- **Owner Intent / Done-when:** Pump Attention alerts fire only for tokens with sustained positive momentum verified by multi-timeframe checks, exit guidance displays correct TP/SL targets matching tracking registration, and delivery deduplication prevents alert spam
- **Allowed production change:** `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/attention_onchain_gate.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/core/config.py` (AttentionOnchainGateConfig), and related modules

## 2) Objective and Business Context

**Problem Summary:** Pump Attention alerts are firing for declining and choppy tokens that should be filtered out by momentum gates, exit guidance shows incorrect TP/SL targets, and multiple duplicate alerts spam operators within minutes.

**Evidence from two incidents:**

**Incident 1: $BULL (GMqrbuxSJX1v7nCScMyTN9A7dJPpLqXaDhQcA1vXpump) on 2026-07-16 11:58-12:01 UTC:**

- Entry alert showed mcap $14.8K with exit guidance TP: $9.5K, SL: $5.8K
- Database registered entry_mcap_usd as $14,215-$14,338 (correct)
- Expected targets: TP $18.5K (30% above), SL $11.4K (20% below)
- **Issue:** baseline_mcap_usd approximately $7.3K (half the correct value) used for exit guidance calculation

**Incident 2: $mitush (6euCCSMStWZGgUntev1ysZKovaYQ9W8oqb3AWD7Bpump) on 2026-07-16 12:28-12:32 UTC:**

- **5 alerts fired in 2 minutes 42 seconds** as mcap oscillated: $5.8K → $5.4K → $6.1K → $5.8K → $6.1K
- Alerts fired during DECLINING periods (e.g., $6.1K → $5.8K = -5% in 40 seconds)
- Pump curve timeline shows choppy/volatile token with no sustained uptrend
- Onchain momentum gate (enabled, min 2% over 5 min) failed to block declining alerts
- **Issues:** Gate thresholds too weak, checked too late, no recent-direction check, no deduplication

**Impact:** Operators receive alerts for low-quality tokens that dump immediately after alert, undermining trust in Pump Attention surface. Exit guidance mismatch causes confusion when automated EXIT alerts fire at different levels than displayed targets. Alert spam wastes operator attention and risks missing genuine opportunities in noise.

**Goal:** Implement robust multi-timeframe momentum filtering that blocks alerts for declining/choppy tokens, fix exit guidance to use correct baseline market cap, and add delivery deduplication to prevent spam.

## 3) Investigation Findings Summary

**Database evidence:**

- All tracking rows for the token show entry_mcap_usd values of $14,215-$14,338
- No EXIT events were recorded (all rows remain in `tracking` status)
- Expected TP/SL targets based on 30%/20% config: $18.5K/$11.4K
- Displayed TP/SL in alert: $9.5K/$5.8K (matches calculation from ~$7.3K baseline)

**Market cap timeline from pump_curve_snapshots:**

- 11:58:21 UTC: $14,215 → Entry 1 registered
- 11:59:00 UTC: $14,334 → Entry 2 registered
- 11:59:38 UTC: $14,338 → Entry 3 registered

**No market_snapshots rows exist** for this token, confirming ScopeDex/GeckoTerminal never tracked it.

**Hypothesis:** The `baseline_mcap_usd` parameter passed to `attention_exit_guidance_label()` is sourced from a different location, timing, or calculation than the `entry_mcap_usd` used for tracking registration, resulting in approximately half the correct value being used for exit guidance display.

## 4) Codebase Anchors

**Required:**

- `AGENTS.md` — Python style baseline, spike-first contract, task completion verification
- `pyproject.toml` — Poetry execution environment

**Primary implementation modules:**

- `src/degenscope_v2/pumpfun/worker.py` — lines 617-625 approximate area where `build_pump_attention_alert()` is called with `exit_guidance_label` parameter
- `src/degenscope_v2/pumpfun/alert_payload.py` — `attention_exit_guidance_label()` function (lines 215-240), `build_pump_attention_alert()` function (lines 550-655)
- `src/degenscope_v2/pumpfun/attention_exit_worker.py` — `register_attention_exit_tracking()` function (lines 60-115) where entry_mcap_usd gets registered

**Exit guidance calculation chain:**

- `src/degenscope_v2/alerting/exit_guidance.py` — `tp_sl_mcap_guidance_label()`, `pct_to_up_multiplier()`, `pct_to_down_multiplier()` helper functions
- `src/degenscope_v2/alerting/message_formatter.py` — `format_pump_attention_message()` function (lines 1596-1700) where exit_guidance_label gets rendered

**Configuration:**

- **Config keys:** `pumpfun.intelligence.attention_exit_guidance_enabled`, `attention_exit_take_profit_pct` (default 30.0), `attention_exit_stop_loss_pct` (default 20.0), `attention_exit_strategy` (default "tp_30_sl_20_first")
- `src/degenscope_v2/core/config.py` — PumpfunIntelligenceConfig class (lines 838-848)

**Database:**

- **Table:** `pump_attention_exit_tracking` with columns `entry_mcap_usd`, `entry_observed_at`, `entry_delivery_ref`
- **Table:** `pump_curve_snapshots` with columns `mint`, `usd_market_cap`, `market_cap`, `observed_at`

**Persistence:**

- `src/degenscope_v2/persistence/attention_exit_repository.py` — AttentionExitRepository.register_tracking() method
- `src/degenscope_v2/persistence/store.py` — PersistenceStore patterns for query execution

**Pattern references:**

- `src/degenscope_v2/scopedex/worker.py` — lines 1585-1595 show analogous pattern where `exit_guidance_label` is calculated from `baseline_mcap` sourced from market data and passed to `scopedex_gainer_exit_guidance_label()`; verify that Pump Attention follows the same pattern of sourcing mcap from the same observation used for tracking registration
- `src/degenscope_v2/pumpfun/attention_exit.py` — `evaluate_attention_exit()` function shows how exit decisions use `entry_mcap_usd` from tracking state; the guidance calculation must use the same entry value

**Investigation artifacts:**

- `playground/out/pump_attention_exit_abnormality/findings.md` — investigation summary
- `playground/tests/investigate_bull_quick.py` — database query spike

## 5) Scope Contract

### In Scope

1. **Identify the source of baseline_mcap_usd discrepancy:** Trace the data flow in `pumpfun/worker.py` where `attention_exit_guidance_label()` is called with `baseline_mcap_usd` parameter; determine what market cap value is being passed and why it differs from the `entry_mcap_usd` used for tracking registration

2. **Ensure single source of truth:** Modify the code so that both the exit guidance calculation and the tracking registration use the same market cap observation from the same data structure at the same point in the flow

3. **Preserve existing data sources:** Continue using `pump_curve_snapshots.usd_market_cap` as the authoritative source for Pump tokens when available (Solana chain_id), falling back to appropriate alternatives only when necessary

4. **Add verification logging:** Emit structured log event when exit guidance is calculated and when tracking is registered, including the mcap value used for each, to enable future diagnosis of discrepancies

5. **Validate calculation correctness:** Ensure that displayed TP/SL targets correctly reflect entry_mcap × 1.30 and entry_mcap × 0.80 respectively (or configured percentages)

### Out of Scope

1. **EXIT alert investigation:** The spurious EXIT alert showing $7.3K → $11.1K is not reproducible in the database and appears to be from a different system or test environment; this prompt does not address EXIT alert generation logic

2. **Tracking worker behavior:** The `AttentionExitWorker` polling and evaluation logic is working correctly; no changes to `attention_exit_worker.py` beyond the registration function signature are needed

3. **Configuration changes:** The 30% TP / 20% SL thresholds are correct as configured; no changes to `attention_exit_take_profit_pct` or `attention_exit_stop_loss_pct` defaults

4. **Alternative data sources:** Do not introduce new market cap sources (ScopeDex market_snapshots, external APIs) for Pump Attention unless the existing pump_curve_snapshots source is proven unavailable

5. **Message formatter changes:** The `format_pump_attention_message()` function correctly renders the exit_guidance_label it receives; no changes to Telegram formatting logic are needed

### Non-Goals

- Refactoring the entire Pump Attention alert generation pipeline
- Changing the exit tracking evaluation algorithm
- Modifying exit threshold configuration defaults or strategy logic
- Adding new database tables or schema migrations
- Backfilling or correcting historical tracking rows with incorrect entry_mcap values

## 6) Behavior Contract

### Change 1: Unified Market Cap Source for Entry Alert and Tracking Registration (P0)

- **Current:** The `baseline_mcap_usd` passed to `attention_exit_guidance_label()` and the `entry_mcap_usd` passed to `register_attention_exit_tracking()` appear to be sourced from different observations, timing, or calculations, resulting in the guidance calculation using approximately half the correct value

- **Required:** Both parameters must be sourced from the same market cap observation. Identify where in `pumpfun/worker.py` the market cap is retrieved (likely from a PumpCoinTypeSnapshot, PumpAttentionObservation, or pump_curve_snapshots query). Store this value in a local variable and pass it to both the `attention_exit_guidance_label()` call and the `register_attention_exit_tracking()` call. Ensure no intermediate calculations or conversions divide, multiply, or otherwise transform the value differently for the two code paths.

- **Pattern reference:** `src/degenscope_v2/scopedex/worker.py` ScopeDex worker enrich response flow where market_cap from MarketSnapshot or ranked_candidates is stored once and passed to both the alert view construction and the tracking registration; adapt this pattern to Pump Attention worker flow ensuring the mcap retrieved from pump_curve_snapshots or attention observation is captured before any branching occurs

- **Integration:** The unified mcap value must be passed through the `build_pump_attention_alert()` call chain via its `exit_guidance_label` parameter (which is already computed by `attention_exit_guidance_label()` before the view is built) and separately to `register_attention_exit_tracking()` as the `entry_mcap_usd` parameter. Verify that no rounding, precision loss, currency conversion, or other transformation happens between these two uses.

- **Risk:** If the market cap value is fetched at slightly different timestamps in the current code, forcing a single fetch may introduce timing sensitivity. Mitigate by ensuring the fetch happens as early as practical in the alert generation flow before any async operations that could cause delay.

### Change 2: Diagnostic Logging for Market Cap Flow (P1)

- **Current:** No structured logging exists to trace the market cap value from source through exit guidance calculation and tracking registration, making diagnosis of future discrepancies difficult

- **Required:** Add two structured log events using `structlog.get_logger(__name__)`:
  1. When `attention_exit_guidance_label()` is called or when exit guidance is computed, log an event such as `pump_attention_exit_guidance_calculated` with fields: `mint` (first 12 chars), `baseline_mcap_usd`, `tp_target_usd`, `sl_target_usd`, `guidance_enabled` (boolean)
  2. When `register_attention_exit_tracking()` is called successfully, ensure the existing `attention_exit_tracking_registered` log event includes the `entry_mcap_usd` value for correlation

- **Pattern reference:** `src/degenscope_v2/pumpfun/attention_exit_worker.py` already logs `attention_exit_tracking_registered` with tracking_id and other context; extend this pattern to include entry_mcap_usd. For guidance calculation, follow the pattern in `src/degenscope_v2/alerting/exit_guidance.py` or similar modules where calculation results are logged with input parameters for audit trail purposes.

- **Integration:** Log events must use low-cardinality fields suitable for metrics aggregation. Use `mint[:12]` or similar truncation for address fields. Ensure no secrets or sensitive data are logged.

- **Risk:** Additional logging has negligible performance impact but ensure log volume remains manageable; these events fire once per Pump Attention entry alert which is already bounded by delivery caps.

### Change 3: Input Validation and Fallback Handling (P1)

- **Current:** If `usd_market_cap` from pump_curve_snapshots is None, zero, or negative, the current code may pass invalid values to tracking registration or guidance calculation, resulting in misleading alerts or tracking failures

- **Required:** Before passing mcap to either `attention_exit_guidance_label()` or `register_attention_exit_tracking()`, validate that the value is a positive number. If invalid:
  1. Skip exit guidance display (pass None to exit_guidance_label parameter)
  2. Skip tracking registration (do not call `register_attention_exit_tracking()`)
  3. Log a structured event such as `pump_attention_exit_guidance_skipped` with reason: `invalid_entry_mcap` and the observed value

- **Pattern reference:** `src/degenscope_v2/pumpfun/attention_exit_worker.py` register_attention_exit_tracking() function already checks `if entry_mcap_usd is None or entry_mcap_usd <= 0` and skips registration with a `attention_exit_register_skipped` log event (lines 82-88); apply the same validation earlier in the worker flow before attempting to calculate guidance or register tracking

- **Integration:** Validation must occur in `pumpfun/worker.py` before any downstream calls. Ensure that a Pump Attention alert can still be delivered without exit guidance if mcap is unavailable (exit_guidance_label remains None and the alert omits the guidance section).

- **Risk:** If current code already handles None mcap gracefully, adding explicit validation may be redundant; verify that all code paths correctly handle None without attempting arithmetic operations.

## 7) Implementation Rules

- **Atomic changes only:** This prompt addresses exit guidance mcap mismatch; do not refactor unrelated Pump Attention worker logic, alert formatting, or EXIT evaluation unless directly required to fix the identified issue

- **Preserve existing function signatures:** If `attention_exit_guidance_label()` or `register_attention_exit_tracking()` signatures must change to accept additional parameters, ensure all call sites are updated atomically in the same commit; prefer passing mcap through existing parameters rather than adding new ones

- **No configuration changes:** The `attention_exit_take_profit_pct: 30.0` and `attention_exit_stop_loss_pct: 20.0` defaults are correct; do not modify config schema or defaults

- **Secrets and configuration:** All config values remain in `config/config.yaml` or `.env`; no hardcoded mcap sources or thresholds

- **SQLite and Redis patterns:** Use existing `PersistenceStore` methods for any database queries; if fetching pump_curve_snapshots, follow the pattern in `attention_exit_worker.py._current_mcap()` method (lines 178-197) where curve snapshots are queried with a single SELECT ordered by observed_at DESC

- **Structured logging:** Use `structlog.get_logger(__name__)` at module scope; emit event names following existing conventions (`pump_attention_*`, `attention_exit_*`); include low-cardinality context fields only

- **Type annotations:** All functions, parameters, and return types must have complete type annotations per `AGENTS.md` strict mypy baseline

- **Error handling:** Do not swallow exceptions that indicate data corruption or unexpected state; log and re-raise or convert to explicit degraded mode (skip guidance/tracking) with clear reason codes

## 8) Verification Plan

### Pre-Implementation Verification

Before making any code changes, the implementing agent must:

1. **Trace the actual data flow:** Read `src/degenscope_v2/pumpfun/worker.py` in full to identify:
   - Where Pump Attention observation or coin type snapshot is received
   - Where market cap is extracted (which field name, which object)
   - Where `attention_exit_guidance_label()` is called and what value is passed as `baseline_mcap_usd`
   - Where `register_attention_exit_tracking()` is called and what value is passed as `entry_mcap_usd`
   - Whether these two values come from the same variable or different sources

2. **Verify investigation findings:** Confirm that the calculation `$7.3K × 1.30 = $9.5K` and `$7.3K × 0.80 = $5.8K` matches the displayed values, establishing that the baseline was approximately $7.3K when the entry was $14.3K

3. **Check for existing logging:** Search for log events that already capture mcap values during Pump Attention alert generation to avoid duplicate instrumentation

4. **Review analogous ScopeDex pattern:** Read the cited scopedex/worker.py lines 1585-1595 to understand how ScopeDex handles baseline_mcap for exit guidance and confirm the pattern is applicable

### Implementation Verification Commands

After implementing changes, run:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q -k "pump_attention or attention_exit"
```

**Mypy must pass with no new errors.** Record any pre-existing failures separately.

### Runtime Verification

1. **Log inspection:** After deploying to a test environment, trigger a Pump Attention alert and verify that:
   - `pump_attention_exit_guidance_calculated` log event appears with baseline_mcap_usd value
   - `attention_exit_tracking_registered` log event appears with entry_mcap_usd value
   - Both values are identical to within floating-point precision

2. **Telegram alert inspection:** Verify that displayed TP/SL targets match the formulas:
   - TP = entry_mcap × (1 + attention_exit_take_profit_pct / 100)
   - SL = entry_mcap × (1 - attention_exit_stop_loss_pct / 100)

3. **Database inspection:** Query `pump_attention_exit_tracking` for newly created rows and confirm `entry_mcap_usd` matches the mcap displayed in the corresponding alert message

### Regression Prevention

- **No impact on EXIT alert generation:** Verify that AttentionExitWorker.\_process_tracking_exits() continues to evaluate exits correctly using the tracked entry_mcap_usd
- **No impact on other alert types:** Pump Direct Launch, ScopeDex gainers, and other alert families must remain unaffected
- **No impact when guidance disabled:** If `attention_exit_guidance_enabled: false`, alerts must still be delivered without exit guidance sections

## 9) Acceptance Evidence Contract

Follow `AGENTS.md` task completion verification gate and `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`.

### Minimum completion report must include:

1. **Implemented changes:** List modified files with one-line intent per change

2. **Behavior delta:**
   - **Before:** baseline_mcap_usd and entry_mcap_usd sourced from different observations/calculations resulting in guidance showing ~$9.5K/$5.8K when entry was ~$14.3K
   - **After:** Both values sourced from same market cap observation; guidance correctly shows ~$18.5K/$11.4K for same entry

3. **Evidence:**
   - Full output of `poetry run mypy src/`
   - Full output of `poetry run black src/ --check`
   - Full output of `poetry run ruff check src/`
   - Sample log output showing `pump_attention_exit_guidance_calculated` and `attention_exit_tracking_registered` with matching mcap values
   - Database query result showing `entry_mcap_usd` from `pump_attention_exit_tracking` matches the calculated guidance targets

4. **Source claims re-verified:** Confirm that all module paths, function names, config keys, and table columns referenced in this prompt match the live codebase

5. **Discrepancies:** If any claim in this prompt disagrees with observed code, document in completion report with proposed resolution

6. **Risks/follow-ups:** Concrete next steps if any edge cases or partial implementations remain

7. **Python baseline:** Report any skipped or pre-existing mypy/black/ruff failures with cause

### Acceptance criteria checklist:

- [ ] Exit guidance TP/SL targets displayed in Pump Attention entry alerts correctly reflect entry_mcap × 1.30 and entry_mcap × 0.80
- [ ] `baseline_mcap_usd` passed to `attention_exit_guidance_label()` equals `entry_mcap_usd` passed to `register_attention_exit_tracking()`
- [ ] Structured log events emitted for guidance calculation and tracking registration with mcap values for audit trail
- [ ] Invalid (None, zero, negative) mcap values handled gracefully by skipping guidance and tracking with clear log reason
- [ ] All mypy, black, ruff gates pass
- [ ] Relevant pytest tests pass without new failures
- [ ] No impact on EXIT alert evaluation, other alert types, or guidance-disabled configuration

## 10) Deliverables

1. **Implementation:** Modified `pumpfun/worker.py` and any related modules to unify market cap sourcing for exit guidance and tracking registration

2. **Logging instrumentation:** New or enhanced log events capturing mcap values at guidance calculation and tracking registration points

3. **Validation logic:** Input validation for mcap values before downstream usage with appropriate skip/fallback behavior

4. **Completion report:** Detailed evidence following §9 Acceptance Evidence Contract format in task completion chat

5. **No artifacts required:** This is a code fix, not a spike; no `playground/out/` deliverables needed unless optional diagnostic scripts are written for testing

## 11) Requirement Traceability

Before sign-off, produce a table:

| Requirement                                   | Implemented               | Verified               | Gaps / follow-up |
| --------------------------------------------- | ------------------------- | ---------------------- | ---------------- |
| Unified mcap source for guidance and tracking | Files + approach          | Log output + DB query  | None             |
| Diagnostic logging for mcap flow              | Event names + fields      | Sample log lines       | None             |
| Input validation for invalid mcap             | Validation logic location | Test case or log event | None             |
| No regression in EXIT evaluation              | No changes to worker      | Existing tests pass    | None             |
| Correct TP/SL calculation                     | Guidance label formula    | Alert inspection       | None             |

**Cross-cutting verification pass — confirm when relevant:**

- Matches original objective; no scope drift beyond mcap mismatch fix
- PersistenceStore and Redis patterns preserved (no new connection handling)
- No duplicate parallel code paths introduced
- No hardcoded values where config should be used
- Taxonomy uses canonical names (`pump_attention`, not operator-facing display terms)

## 12) Mandatory Claim Verification Gate

**CRITICAL — Read this section before writing any code:**

Before writing or changing code, re-open every path and symbol named in this prompt. Line numbers may have shifted. Confirm:

- `src/degenscope_v2/pumpfun/worker.py` exists and contains Pump Attention alert generation logic
- `attention_exit_guidance_label()` function exists in `pumpfun/alert_payload.py` with signature accepting `config` and `baseline_mcap_usd` parameter
- `register_attention_exit_tracking()` function exists in `pumpfun/attention_exit_worker.py` with signature accepting `entry_mcap_usd` parameter
- `build_pump_attention_alert()` function exists in `pumpfun/alert_payload.py` and accepts `exit_guidance_label` parameter
- Config keys `attention_exit_take_profit_pct`, `attention_exit_stop_loss_pct`, `attention_exit_guidance_enabled` exist in `PumpfunIntelligenceConfig`
- Database table `pump_attention_exit_tracking` exists with column `entry_mcap_usd`
- Database table `pump_curve_snapshots` exists with column `usd_market_cap`
- `tp_sl_mcap_guidance_label()`, `pct_to_up_multiplier()`, `pct_to_down_multiplier()` functions exist in `alerting/exit_guidance.py`
- Log event names `attention_exit_tracking_registered`, `attention_exit_register_skipped` already exist in `attention_exit_worker.py`

If any claim disagrees with live code, **stop** and record:

- **Prompt claim:** <what this prompt stated>
- **Observed code reality:** <what actually exists>
- **Proposed adjustment or blocking question:** <how to proceed>

Confirm that the investigation findings in `playground/out/pump_attention_exit_abnormality/findings.md` are based on real database queries against the production or development database, not hypothetical scenarios.

Confirm that the ScopeDex pattern reference in `scopedex/worker.py` lines 1585-1595 actually exists and demonstrates the claimed unified mcap sourcing behavior before adapting it to Pump Attention.

**Do not proceed with implementation if you cannot verify these claims.** Request clarification or updated prompt if discrepancies are found.
