# Implementation Task Prompt: Pump Attention Alert Quality - Momentum Gates, Exit Guidance, and Delivery Deduplication

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pump_attention_alert_quality_comprehensive_fix`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Target Branch/Range:** current active branch
- **Depends on:** `playground/out/pump_attention_exit_abnormality/findings.md`, `playground/out/pump_attention_declining_token_investigation/findings.md`
- **Parallel track:** none
- **Finding coverage:** Onchain momentum gate failures (declining tokens), exit guidance mcap mismatch, alert spam (no deduplication)
- **Owner Intent / Done-when:** Pump Attention alerts fire only for tokens with sustained positive momentum verified by strengthened multi-timeframe gates; exit guidance displays correct TP/SL targets matching tracking registration; delivery deduplication prevents alert spam
- **Allowed production change:** `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/attention_onchain_gate.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/core/config.py` (AttentionOnchainGateConfig, PumpfunIntelligenceConfig), `src/degenscope_v2/persistence/store.py` (delivery tracking queries)

## 2) Objective and Business Context

**Problem:** Pump Attention alerts fire for declining/choppy tokens, show incorrect exit guidance, and spam operators with duplicate alerts within minutes.

**Evidence from two production incidents:**

**Incident 1 - $BULL:** Entry alert showed mcap $14.8K but exit guidance calculated from ~$7.3K baseline (TP $9.5K, SL $5.8K instead of correct $18.5K/$11.4K). Database confirmed entry_mcap_usd was $14.2-14.3K.

**Incident 2 - $mitush:** Five alerts in 2min 42sec as token oscillated $5.8K → $5.4K → $6.1K → $5.8K → $6.1K. Alerts fired during declining periods (e.g., $6.1K → $5.8K = -5%). Onchain momentum gate (enabled, 2% min over 5min) failed to block despite -12.9% drops mid-window.

**Impact:** Operators lose trust in Pump Attention surface when alerts fire for dumping tokens. Exit guidance mismatch causes confusion when automated EXIT alerts fire at different targets. Alert spam wastes attention and drowns genuine signals.

**Goal:** Strengthen momentum gates to block declining/choppy tokens, fix exit guidance baseline sourcing, add delivery cooldown to prevent spam.

## 3) Investigation Findings Matrix

| Finding ID | Issue                                              | Evidence Status | Priority |
| ---------- | -------------------------------------------------- | --------------- | -------- |
| F1         | Onchain gate thresholds too weak (2% over 5min)    | repo-verified   | P0       |
| F2         | Gate checked after alert built/tracking registered | repo-verified   | P0       |
| F3         | No recent-direction check (last 60s)               | inferred design | P0       |
| F4         | Curve snapshots may be unordered in gate eval      | repo-verified   | P0       |
| F5         | Exit guidance baseline_mcap_usd ~15-20% low        | repo-verified   | P0       |
| F6         | No delivery deduplication/cooldown                 | repo-verified   | P0       |
| F7         | No max-drawdown check within window                | inferred design | P1       |
| F8         | Insufficient gate evaluation logging               | repo-verified   | P1       |

## 4) Codebase Anchors

**Required baseline:**

- `AGENTS.md` — Python style, spike-first, verification gates
- `pyproject.toml` — Poetry execution

**Onchain momentum gate (F1-F4, F7-F8):**

- `src/degenscope_v2/pumpfun/attention_onchain_gate.py` — `evaluate_pump_attention_onchain_gate()`, `evaluate_pump_attention_curve_momentum_gate()`
- `src/degenscope_v2/core/config.py` — `AttentionOnchainGateConfig` (lines 786-806): `enabled`, `min_price_change_m5: 5.0`, `min_curve_mcap_change_pct: 2.0`, `curve_window_seconds: 300.0`, `require_non_negative_h1/h6/h24`
- `src/degenscope_v2/pumpfun/worker.py` — lines 520-542 where gate is checked; lines 638-650 where `onchain_gate_blocks` suppresses enqueue

**Exit guidance mcap (F5):**

- `src/degenscope_v2/pumpfun/worker.py` — lines 608-626 where `build_pump_attention_alert()` called with `exit_guidance_label=attention_exit_guidance_label(config, baseline_mcap_usd=...)`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `attention_exit_guidance_label()` (lines 215-240), `build_pump_attention_alert()` (lines 550-655)
- `src/degenscope_v2/pumpfun/attention_exit_worker.py` — `register_attention_exit_tracking()` (lines 60-115) where `entry_mcap_usd` registered
- `src/degenscope_v2/alerting/exit_guidance.py` — `tp_sl_mcap_guidance_label()` helpers

**Delivery tracking (F6):**

- `src/degenscope_v2/persistence/schema.sql` — `scope_report_deliveries` table with `report_ref`, `trigger`, `delivered_at`
- `src/degenscope_v2/persistence/store.py` — delivery insert/query methods

**Database tables:**

- **Table:** `pump_attention_exit_tracking` (`entry_mcap_usd`, `entry_observed_at`)
- **Table:** `pump_curve_snapshots` (`mint`, `usd_market_cap`, `market_cap`, `observed_at`)
- **Table:** `scope_report_deliveries` (`report_ref`, `trigger`, `delivered_at`, `chain_id`, `candidate_key`)

**Pattern references:**

- `src/degenscope_v2/social/argus_ravn_response.py` — `evaluate_primary_alert_materiality_gate()` shows robust multi-TF gate: `min_price_change_m5: 20.0` (not 5%), `require_non_negative_h1/h6/h24`, `require_buy_volume_greater_h24`; adapt stricter thresholds
- `src/degenscope_v2/scopedex/worker.py` — lines 1585-1595 unified mcap sourcing pattern for exit guidance
- `src/degenscope_v2/pumpfun/attention_exit_worker.py` — `_current_mcap()` method (lines 178-197) shows correct curve snapshot query pattern

**Investigation artifacts:**

- `playground/out/pump_attention_exit_abnormality/findings.md`
- `playground/out/pump_attention_declining_token_investigation/findings.md`

## 5) Scope Contract

### In Scope

**Issue 1 - Strengthen Onchain Momentum Gate (F1-F4, F7-F8):**

1. Increase `min_curve_mcap_change_pct` from 2.0 to 5.0-8.0 to require stronger momentum
2. Increase `curve_window_seconds` from 300 to 600-900 (10-15 min) to detect longer volatility
3. Sort curve snapshots by `observed_at` before taking first/last to fix ordering bug
4. Add recent-direction check: require non-negative delta in last 60-120 seconds
5. Move gate evaluation BEFORE `build_pump_attention_alert()` and `register_attention_exit_tracking()` to avoid wasted work
6. Add enhanced gate logging with curve sample count, calculated delta, which check failed

**Issue 2 - Fix Exit Guidance Baseline Mcap (F5):**

1. Trace data flow: where baseline_mcap_usd vs entry_mcap_usd are sourced
2. Unify sourcing: both must come from same pump_curve_snapshots observation
3. Add logging: `pump_attention_exit_guidance_calculated` and enhance `attention_exit_tracking_registered`
4. Validate mcap positive before guidance/tracking

**Issue 3 - Add Delivery Deduplication (F6):**

1. Before enqueuing Pump Attention alert, query `scope_report_deliveries` for recent deliveries to same mint
2. If delivery exists within configurable cooldown window (default 300s), skip with reason `delivery_cooldown_active`
3. Add config: `attention_delivery_cooldown_seconds` to PumpfunIntelligenceConfig

### Out of Scope

1. **Max-drawdown check (F7):** Defer to follow-up prompt if basic strengthening proves insufficient
2. **Alternative data sources:** Continue using pump_curve_snapshots; do not add ScopeDex market_snapshots dependency
3. **EXIT alert spurious events:** Both incidents showed fake EXIT alerts not in database; investigate separately
4. **Pump Direct Launch alerts:** This prompt covers Pump Attention (livestream viewer-based) only
5. **Creator delivery gate:** Existing creator_gate_blocks logic remains unchanged
6. **Telegram formatting:** Message renderer correctly displays provided exit_guidance_label
7. **Schema migrations:** Use existing tables; no DDL changes

### Non-Goals

- Refactor entire Pump worker pipeline
- Change exit tracking evaluation algorithm
- Modify TP/SL percentage defaults (30%/20% correct)
- Backfill historical tracking rows

## 6) Behavior Contract

### Change 1: Strengthen Curve Momentum Gate Thresholds and Ordering (P0 - F1, F4)

- **Current:** `min_curve_mcap_change_pct: 2.0`, `curve_window_seconds: 300.0`; allows brief 2% bounces in choppy tokens; curve snapshots passed to gate may not be chronologically ordered

- **Required:**
  - Increase `min_curve_mcap_change_pct` default from 2.0 to 6.0
  - Increase `curve_window_seconds` default from 300.0 to 600.0 (10 minutes)
  - In `attention_onchain_gate.py` line 42, sort `in_window` list by `snap.observed_at` before assigning `first/last`
  - Update config field validation: `min_curve_mcap_change_pct: float = Field(default=6.0, ge=5.0)` to prevent weakening below 5%

- **Pattern reference:** `social/argus_ravn_response.py` PrimaryAlertGateConfig uses `min_price_change_m5: 20.0` for ScopeDex primary alerts; Pump Attention curve fallback should be proportionally stricter than current 2%

- **Integration:** Config changes backward-compatible (existing config files without these keys use new defaults); runtime behavior changes immediately to block more choppy tokens

- **Risk:** May reduce Pump Attention alert volume; this is INTENDED to improve quality by filtering low-conviction signals

### Change 2: Add Recent-Direction Momentum Check (P0 - F3)

- **Current:** Gate checks only net delta over full window (e.g., 5-10min); token dumping in last 60s still passes if earlier gains offset recent decline

- **Required:**
  - Add config fields to AttentionOnchainGateConfig: `require_positive_recent_window: bool = True`, `recent_window_seconds: float = Field(default=60.0, gt=0)`
  - In `evaluate_pump_attention_curve_momentum_gate()`, after checking full-window delta, calculate delta over last `recent_window_seconds`
  - If `require_positive_recent_window` and recent delta < 0, return `(False, "recent_direction_negative")`
  - Use same snapshot-sorting logic as main window check

- **Pattern reference:** Multi-timeframe momentum concept from `require_non_negative_h1/h6/h24` in PrimaryAlertGateConfig; adapt to short-window curve data

- **Integration:** Recent window check runs after full-window check passes; both must pass for gate to allow

- **Risk:** Further reduces alert volume for tokens with brief recent dumps; aligns with quality-over-quantity goal

### Change 3: Move Gate Check Before Alert Building (P0 - F2)

- **Current:** In `pumpfun/worker.py` lines 520-650, gate checked AFTER `build_pump_attention_alert()` (lines 608-626) and potentially after tracking registration

- **Required:**
  - Move `_attention_onchain_gate_allows()` call to BEFORE line 608 where alert building begins
  - If gate blocks (`allowed=False`), log `pump_attention_onchain_gate_suppressed` and return early from `_queue_argus_ravn_response()` without building alert or registering tracking
  - Ensure gate still receives enriched snapshot but evaluation happens before expensive downstream work

- **Pattern reference:** Fail-fast validation pattern; check gates before constructing expensive objects

- **Integration:** Affects control flow in `_queue_argus_ravn_response()` method; must coordinate with creator_gate_blocks check which may also occur earlier

- **Risk:** Must ensure all required inputs for gate evaluation (gated_snapshot, curve_history) are available before alert-building logic; verify no logic dependencies reversed

### Change 4: Enhanced Gate Evaluation Logging (P1 - F8)

- **Current:** Gate logs only `pump_attention_onchain_gate_suppressed` with generic reason when blocking; no details on curve samples, calculated delta, or which specific check failed

- **Required:**
  - When gate blocks, log structured event with fields: `curve_samples_count`, `curve_window_delta_pct`, `first_mcap`, `last_mcap`, `recent_window_delta_pct` (if applicable), `failed_check` (e.g., "curve_delta_non_positive", "recent_direction_negative")
  - When gate passes, log `pump_attention_onchain_gate_passed` with same diagnostic fields for calibration analysis
  - Use low-cardinality reason codes suitable for metrics dashboards

- **Pattern reference:** Existing `pump_attention_onchain_gate_suppressed` log event; extend with quantitative fields

- **Integration:** Add logging at end of `evaluate_pump_attention_curve_momentum_gate()` before returning result tuple

- **Risk:** Moderate log volume increase (one event per attention observation); acceptable given bounded observation rate

### Change 5: Unified Market Cap Source for Exit Guidance and Tracking (P0 - F5)

- **Current:** baseline_mcap_usd passed to `attention_exit_guidance_label()` differs from entry_mcap_usd passed to `register_attention_exit_tracking()` by ~15-20%

- **Required:**
  - In `pumpfun/worker.py` around lines 608-626, identify where `curve.usd_market_cap` (or equivalent) is accessed for exit guidance baseline
  - Store this value in a local variable `entry_mcap_for_tracking_and_guidance` ONCE before any branching
  - Pass same variable to both `attention_exit_guidance_label(config, baseline_mcap_usd=entry_mcap_for_tracking_and_guidance)` and `register_attention_exit_tracking(entry_mcap_usd=entry_mcap_for_tracking_and_guidance)`
  - Verify no intermediate conversions, rounding, or calculations transform the value differently for two paths

- **Pattern reference:** `scopedex/worker.py` lines 1585-1595 where baseline_mcap extracted once and passed to both exit_guidance and tracking

- **Integration:** Ensure `curve` (PumpCurveSnapshot) is available at point where gate check occurs and alert is built; mcap must be fetched as early as practical to avoid timing skew

- **Risk:** If curve snapshot fetched at different times in current code, unifying may introduce timing sensitivity; mitigate by fetching once before any async delay

### Change 6: Exit Guidance and Tracking Diagnostic Logging (P1 - F5)

- **Current:** No correlation between mcap used for guidance display vs tracking registration

- **Required:**
  - Add log event `pump_attention_exit_guidance_calculated` with fields: `mint` (truncated), `baseline_mcap_usd`, `tp_target_usd`, `sl_target_usd`, `strategy`, `guidance_enabled`
  - Enhance existing `attention_exit_tracking_registered` log event in `attention_exit_worker.py` to include `entry_mcap_usd` field
  - Both events share same mint identifier for log correlation

- **Pattern reference:** Existing attention_exit_tracking_registered event; add mcap field for audit trail

- **Integration:** Logging occurs in `pumpfun/worker.py` when guidance calculated and in `attention_exit_worker.py` when tracking registered

- **Risk:** Negligible; one log event per alert already bounded by delivery caps

### Change 7: Delivery Cooldown Deduplication (P0 - F6)

- **Current:** Each attention observation meeting viewer threshold triggers alert cycle; no check for recent deliveries to same mint

- **Required:**
  - Add config to PumpfunIntelligenceConfig: `attention_delivery_cooldown_seconds: float = Field(default=300.0, ge=0)` (5 min default)
  - Before enqueuing light alert in `pumpfun/worker.py`, query `scope_report_deliveries` table: `SELECT delivered_at FROM scope_report_deliveries WHERE candidate_key = ? AND trigger LIKE 'PUMP_ATTENTION%' ORDER BY delivered_at DESC LIMIT 1`
  - If most recent delivery within cooldown window, skip enqueue and log `pump_attention_delivery_cooldown_active` with fields: `mint`, `last_delivered_at`, `cooldown_seconds`
  - If cooldown=0 or no recent delivery, proceed normally

- **Pattern reference:** Argus delivery budget windows in `argus_delivery.py`; adapt concept to per-mint cooldown

- **Integration:** Cooldown check occurs after gate passes but before actual enqueue; must not block first delivery or deliveries outside window

- **Risk:** May delay second alert for rapidly changing tokens; acceptable tradeoff for spam prevention; operators can reduce cooldown if needed

## 7) Implementation Rules

- **Atomic coordinated changes:** All three issues touch `pumpfun/worker.py` control flow; implement as single PR to avoid merge conflicts
- **Config backward compatibility:** New config fields have defaults; existing deployments without these keys inherit safe defaults
- **Preserve function signatures:** Prefer passing unified mcap via existing parameters rather than adding new function arguments
- **No hardcoded thresholds:** All momentum/cooldown values configurable in AttentionOnchainGateConfig or PumpfunIntelligenceConfig
- **SQLite/Redis patterns:** Use existing PersistenceStore query methods; follow curve snapshot query pattern from `attention_exit_worker.py._current_mcap()`
- **Structured logging:** All new log events use `structlog.get_logger(__name__)`; low-cardinality fields only; no secrets
- **Type annotations:** Complete mypy strict compliance
- **Error handling:** Gate failures log and block alert; do not swallow exceptions indicating data corruption

## 8) Verification Plan

### Pre-Implementation Verification

1. **Trace gate call flow:** Read `pumpfun/worker.py._queue_argus_ravn_response()` method in full; identify exact line numbers where gate check, alert building, and tracking registration occur; confirm current ordering
2. **Verify curve snapshot ordering:** In `attention_onchain_gate.py`, confirm whether `in_window` snapshots are sorted or assume input order
3. **Trace mcap sourcing:** Identify where `baseline_mcap_usd` parameter to `attention_exit_guidance_label()` vs `entry_mcap_usd` to `register_attention_exit_tracking()` originate; confirm they differ
4. **Check delivery tracking:** Verify `scope_report_deliveries` table schema supports mint-based cooldown query

### Implementation Verification Commands

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q -k "pump_attention or attention_exit or attention_onchain_gate"
```

Mypy must pass with no new errors.

### Runtime Verification

1. **Gate strengthening:** Deploy to test environment; trigger attention observation for choppy token; verify gate blocks with detailed log event showing curve delta < 6% or recent direction negative
2. **Exit guidance fix:** Trigger legitimate attention alert; verify log events show matching baseline_mcap_usd and entry_mcap_usd; verify Telegram TP/SL match expected entry × 1.30 / 0.80
3. **Delivery cooldown:** Trigger two attention observations for same mint within 5 minutes; verify second skipped with `delivery_cooldown_active` log event
4. **No false negatives:** Trigger observation for token with strong sustained momentum (>6% over 10min, positive last 60s); verify alert delivers and tracking registers

### Regression Prevention

- AttentionExitWorker exit evaluation unaffected
- Pump Direct Launch alerts unaffected
- ScopeDex gainer alerts unaffected
- Guidance-disabled mode (`attention_exit_guidance_enabled: false`) still delivers alerts without guidance section

## 9) Acceptance Evidence Contract

Follow `AGENTS.md` and `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`.

### Minimum completion report:

1. **Implemented changes:** Files modified with one-line intent
2. **Behavior delta:**
   - **Before:** 2% gate over 5min allowed choppy tokens; baseline_mcap ~15-20% low; no cooldown caused 5 alerts in <3min
   - **After:** 6% gate over 10min with recent-direction check blocks declining tokens; unified mcap shows correct TP/SL; cooldown prevents spam
3. **Evidence:**
   - Full mypy/black/ruff output
   - Sample log events: gate blocked (with delta details), gate passed, guidance calculated, tracking registered (matching mcap), cooldown active
   - Database query: tracking row entry_mcap matches guidance TP/SL calculation
   - Timeline test: two observations <5min apart, second blocked by cooldown
4. **Source claims re-verified:** All paths/symbols confirmed against live code
5. **Discrepancies:** Any prompt claim mismatches documented
6. **Risks/follow-ups:** Edge cases or deferred items (e.g., max-drawdown check)
7. **Python baseline:** Pre-existing vs new failures separated

### Acceptance criteria checklist:

- [ ] Gate default thresholds: `min_curve_mcap_change_pct: 6.0`, `curve_window_seconds: 600.0`
- [ ] Gate checks recent-direction (last 60s non-negative when enabled)
- [ ] Gate evaluated BEFORE alert building and tracking registration
- [ ] Curve snapshots sorted by observed_at before first/last assignment
- [ ] Enhanced gate logging includes curve_samples_count, delta_pct, failed_check reason
- [ ] Exit guidance baseline_mcap_usd equals entry_mcap_usd (within float precision)
- [ ] Diagnostic logging: `pump_attention_exit_guidance_calculated` and enhanced `attention_exit_tracking_registered`
- [ ] Delivery cooldown blocks second alert within 300s window
- [ ] Config validation: min_curve_mcap_change_pct >= 5.0
- [ ] Mypy/black/ruff pass; relevant tests pass
- [ ] No regression in EXIT evaluation, other alert types, guidance-disabled mode

## 10) Deliverables

1. **Modified modules:** `pumpfun/worker.py`, `attention_onchain_gate.py`, `core/config.py` (AttentionOnchainGateConfig, PumpfunIntelligenceConfig)
2. **Enhanced logging:** Gate evaluation details, guidance/tracking mcap correlation, cooldown activation
3. **Completion report:** Detailed evidence in task completion chat per §9
4. **No new artifacts:** Code fix only; no playground/out/ deliverables unless diagnostic scripts written for testing

## 11) Requirement Traceability

| Requirement                            | Implemented             | Verified                            | Gaps |
| -------------------------------------- | ----------------------- | ----------------------------------- | ---- |
| Strengthen gate thresholds (6%, 10min) | Config changes          | Log events + alert volume drop      | None |
| Recent-direction check                 | Gate logic + config     | Log event with recent_delta         | None |
| Move gate before alert building        | Worker control flow     | No wasted alert builds when blocked | None |
| Fix curve snapshot ordering            | Sort in_window list     | No out-of-order first/last          | None |
| Enhanced gate logging                  | Log fields added        | Sample log output                   | None |
| Unified mcap source                    | Worker variable reuse   | Matching log values + DB query      | None |
| Guidance/tracking logging              | Log events added        | Correlation by mint                 | None |
| Delivery cooldown                      | Cooldown query + config | Second alert blocked <5min          | None |

**Cross-cutting verification:**

- Matches objective; no scope drift
- PersistenceStore patterns preserved
- No duplicate code paths
- No hardcoded values where config applies
- Canonical taxonomy (`pump_attention`)

## 12) Mandatory Claim Verification Gate

**CRITICAL — Verify before coding:**

Re-open every path and symbol. Line numbers may have shifted. Confirm:

- `src/degenscope_v2/pumpfun/attention_onchain_gate.py` exists with `evaluate_pump_attention_curve_momentum_gate()` at approximate lines shown
- `src/degenscope_v2/core/config.py` has `AttentionOnchainGateConfig` with fields `min_curve_mcap_change_pct`, `curve_window_seconds`, `enabled`
- `src/degenscope_v2/pumpfun/worker.py` has `_attention_onchain_gate_allows()` call around line 520-542 and alert building around 608-626
- `attention_exit_guidance_label()` in `pumpfun/alert_payload.py` accepts `baseline_mcap_usd` parameter
- `register_attention_exit_tracking()` in `attention_exit_worker.py` accepts `entry_mcap_usd` parameter
- `scope_report_deliveries` table has columns `candidate_key`, `trigger`, `delivered_at`
- `pump_curve_snapshots` table has columns `mint`, `usd_market_cap`, `observed_at`
- Investigation findings in `playground/out/pump_attention_declining_token_investigation/findings.md` based on real database queries

If any claim disagrees, **stop** and record:

- **Prompt claim:** <what stated>
- **Observed reality:** <what exists>
- **Adjustment:** <how to proceed>

Confirm ScopeDex pattern reference `scopedex/worker.py` lines 1585-1595 actually demonstrates unified mcap sourcing before adapting.

**Do not proceed if claims unverified.** Request clarification if discrepancies found.
