# TASK TITLE: Pons Launch Pipeline Configuration Alignment, Tier 3 Activation, Lineage Timeout Fix, and Observability Enhancements

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior empirical investigation
> of live DegenScope modules, on-chain Robinhood Chain transactions, and SQLite/log forensics
> conducted on `2026-07-31`; you must still **re-verify** each claim before editing (see Mandatory
> Claim Verification Gate). **Fail closed:** if any Codebase Anchor, schema uniqueness rule, or
> filter contract does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language for in-scope behavior.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULES (verbatim, do not paraphrase).**
> Do **not** allow hardcoded Python constants (such as `MIN_BUY_WEI`) to override or decouple from operator configuration in `config/pons/pons.yaml`. The YAML configuration model (`EffectiveConfig.pons`) must be the single authoritative source of truth for dev buy minimums, tier floors, and timeout budgets across all modules (`pons_listener`, `pons_vault_trader`, `pons_strategy`, and `launch_filter`).
> Do **not** misclassify lineage timeouts or HTTP fetch failures (where `DeployerLineage.root.error` is `"timeout"` or starts with `"external_fetch:"` / `"internal_fetch:"`) as `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`. Such transient errors must be classified as `"timeout_or_exception"`, which fails open under `block_unknown_unresolved: false`. The `block_unknown_no_material_lineage: true` setting must fail closed **only** when Blockscout cleanly returns HTTP 200 with zero transaction history (`root.error == "no_funding_found"`).
> Do **not** block Tier 3 (T3) tokens from Telegram alerts, buys, or strategy execution. Update default configuration and strategy classification thresholds so that dev buys down to 0.01 ETH evaluate to `PonsTier.T3` and pass buy and alert tier gates when configured for T3.
> Do **not** omit token or creator identifiers from listener rejection log events. The `pons_launch_rejected_below_min_buy` log event must explicitly include `token`, `creator`, `initial_buy_eth`, and `min_initial_buy_eth` for operational observability.

> **Safety class.** This task touches live capital and automated token buy/alert admission on
> Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical.
> Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage
> patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_26`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `15`, `16`, `25` in `Resources/prompts/pons_degenscope_port/`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.constants`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.trading.pons_strategy`, `degenscope_v2.trading.pons_vault_trader`, `degenscope_v2.monitoring.pons_listener`, `degenscope_v2.pons.runtime`
  - Live config: `config/pons/pons.yaml`
- **Depends on:** `pons_degenscope_port_25`
- **Finding coverage:** `PONS-ALIGN-01` … `PONS-ALIGN-08` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `config/pons/pons.yaml` is updated with centralized defaults:
    - `alerts.min_initial_buy_eth`: `0.01`
    - `launch_quality.buy_min_tier`: `t3`
    - `alerts.launch_min_tier`: `t3`
    - `launch_quality.deployer_provenance_timeout_s`: `7.0`
    - `strategy.tier_t3_dev_buy_wei`: `10000000000000000` (0.01 ETH)
  - `PonsVaultTrader._handle_launch_inner()` and `PonsStrategyResolver` derive dev buy floors dynamically from `EffectiveConfig.pons` rather than hardcoded `MIN_BUY_WEI` source constants.
  - `PonsLaunchFilterEngine._apply_provenance_gates()` and `_classify_unknown_lineage_reason()` inspect `lineage.root.error`, correctly classifying timeouts and API fetch errors as `"timeout_or_exception"` (failing open per `block_unknown_unresolved: false`), while reserving `"no_material_lineage"` for clean 0-transaction scans (`"no_funding_found"`).
  - Dev buys down to 0.01 ETH evaluate to `PonsTier.T3` in `tier_from_enrichment()`, and pass tier gates for buying (`buy_min_tier: t3`) and Telegram alerts (`launch_min_tier: t3`).
  - `PonsListener._handle_log()` emits enriched structured log context (`token`, `creator`, `initial_buy_eth`, `min_initial_buy_eth`) for `pons_launch_rejected_below_min_buy`.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

### Background

An empirical investigation of production logs and on-chain Robinhood Chain transactions on `2026-07-31` identified two critical operational issues in the Pons launch pipeline:

1. **False Positive Rejections via Lineage Timeout Misclassification:**
   - Production logs showed multiple launches (e.g. token `0x6B06228e`, `0x4aD93Ca5`, `0x80d5746a`, and 48-hour wallet creator `0xbe675e67`) evaluating for 6.5s to 7.5s before being rejected with `reason="no_material_lineage_blocked"`.
   - Investigation revealed that `PonsDeployerProvenanceClient._resolve_lineage_hop()` catches `TimeoutError` internally and returns `DeployerProvenance(address=creator, error="timeout")`. `resolve_lineage()` returns a `DeployerLineage` object containing this error with `ancestors=()`.
   - In `PonsLaunchFilterEngine._apply_provenance_gates()`, because `resolve_lineage()` returned a `DeployerLineage` object instead of raising an exception, `lineage is not None` evaluated to `True`. The `else:` block (where `pons_lineage_resolution_failed` is logged and `unknown_lineage_reason = "timeout_or_exception"` is set) was never reached.
   - `_classify_unknown_lineage_reason()` checked only `if lineage.ancestors:`. Because `lineage.ancestors` was empty `()`, it ignored `lineage.root.error` and unconditionally classified the timeout as `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`.
   - Under production config (`block_unknown_no_material_lineage: true` and `block_unknown_unresolved: false`), misclassifying an RPC/Blockscout timeout as `"no_material_lineage"` forced the filter to fail closed and reject legitimate 48-hour+ wallets.

2. **Un-alerted Token Launch Case Study (`Carbonhood` / `CBON` - `0x5dd7184e28121837ede59e7a3185c8697f90b172`):**
   - On-chain block `24303709` (`2026-07-31T16:00:11Z`) showed token `CBON` launched via factory transaction `0xd39bcbe9...` with initial creator buy `0.0205 ETH` (20,500,000,000,000,000 wei).
   - In `PonsListener`, `min_initial_buy_eth` was set to `0.05 ETH`. Because `0.0205 ETH < 0.05 ETH`, `PonsListener` dropped the event immediately at the WSS front door, omitting the token address from the log.
   - Furthermore, `PonsVaultTrader` had a hardcoded `MIN_BUY_WEI = 0.05 ETH` check, `pons_strategy.py` evaluated `0.0205 ETH` to `PonsTier.HARD_REJECT` (because `TIER_T3_DEV_BUY_WEI` was 0.05 ETH), `launch_quality.buy_min_tier` was `t2`, and `alerts.launch_min_tier` was `t1`.
   - Multiple hardcoded values across source files decoupled the runtime from YAML configuration, creating a maintainability hazard where operator changes in `config/pons/pons.yaml` were overridden by Python source constants.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| :--- | :--- | :--- | :--- |
| `PONS-ALIGN-01` | `PonsDeployerProvenanceClient` returns `DeployerLineage` with `root.error="timeout"` or `root.error="external_fetch:..."` on transient failures rather than raising `TimeoutError`. | `deployer_provenance.py` `_resolve_lineage_hop` return statements, production log 7s evaluation times | `_apply_provenance_gates` must inspect `lineage.root.error` to classify transient errors as `"timeout_or_exception"`. |
| `PONS-ALIGN-02` | `_classify_unknown_lineage_reason` ignored `lineage.root.error` when `ancestors` was empty `()`, misclassifying timeouts as `no_material_lineage`. | `launch_filter.py` `_classify_unknown_lineage_reason` lines 1558–1572 | Inspect `root.error`; return `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` only when `root.error == "no_funding_found"`. |
| `PONS-ALIGN-03` | Token `0x5dd7184e` (`CBON`) initial buy `0.0205 ETH` was dropped at `pons_listener.py` line 698 due to `min_initial_buy_eth: 0.05`. | Blockscout tx `0xd39bcbe9...` decoded input (`value = 20500000000000000 wei`) | Lower default `min_initial_buy_eth` to `0.01` ETH in `pons.yaml` and harmonize across components. |
| `PONS-ALIGN-04` | `pons_listener.py` `pons_launch_rejected_below_min_buy` logged only `provider_class` and `reason`, omitting token and creator. | `pons_listener.py` line 699, `pons-sniper.log` lines 1467, 1477, 1479 | Enrich `pons_launch_rejected_below_min_buy` log event with `token`, `creator`, `initial_buy_eth`, and `min_initial_buy_eth`. |
| `PONS-ALIGN-05` | `PonsVaultTrader._handle_launch_inner` hardcoded `MIN_BUY_WEI` (0.05 ETH) check, overriding YAML configuration. | `pons_vault_trader.py` line 350 (`if event.initial_buy_amount < MIN_BUY_WEI:`) | Replace source constant check with `config.pons.alerts.min_initial_buy_eth` (in wei) from `EffectiveConfig.pons`. |
| `PONS-ALIGN-06` | `pons_strategy.py` `tier_from_enrichment` checked `dev < MIN_DEV_BUY_WEI` (0.05 ETH), assigning `HARD_REJECT` to buys between 0.01 ETH and 0.05 ETH. | `pons_strategy.py` lines 86–91 | Update `tier_from_enrichment` to use `cfg.tier_t3_dev_buy_wei` from `config.pons.strategy` as the T3 floor. |
| `PONS-ALIGN-07` | `alerts.launch_min_tier` was set to `t1` and `buy_min_tier` was set to `t2`, blocking Tier 3 tokens from buys and Telegram alerts. | `config/pons/pons.yaml` lines 155 & 263 | Set `buy_min_tier: t3` and `launch_min_tier: t3` in `config/pons/pons.yaml` to activate T3 admission. |
| `PONS-ALIGN-08` | Provenance timeout budget of `4.0s` caused frequent timeouts during transient RPC/Blockscout network latency. | `config/pons/pons.yaml` line 169, log 7s evaluation times | Increase `deployer_provenance_timeout_s` to `7.0s` (well under the 45s trade pipeline deadline `BUY_PIPELINE_DEADLINE_S`). |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, `PonsStrategyConfig`, `PonsAlertsConfig`: Pydantic v2 configuration models.
- `src/degenscope_v2/pons/constants.py` — Protocol constants: `MIN_DEV_BUY_WEI`, `TIER_T1_DEV_BUY_WEI`, `TIER_T2_DEV_BUY_WEI`, `TIER_T3_DEV_BUY_WEI`.
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine`: `_apply_provenance_gates()`, `_classify_unknown_lineage_reason()`, `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`.
- `src/degenscope_v2/pons/deployer_provenance.py` — `DeployerProvenance` (fields: `first_seen_ts`, `funder`, `error`), `DeployerLineage` (fields: `root`, `ancestors`, `complete`), `PonsDeployerProvenanceClient`.
- `src/degenscope_v2/trading/pons_strategy.py` — `tier_from_enrichment()`, `launch_tier_allowed()`, `_LAUNCH_TIER_RANK`.
- `src/degenscope_v2/trading/pons_vault_trader.py` — `PonsVaultTrader._handle_launch_inner()`.
- `src/degenscope_v2/monitoring/pons_listener.py` — `PonsListener._handle_log()`.
- `src/degenscope_v2/pons/runtime.py` — `_enqueue_pons_launch_alert()`.
- `config/pons/pons.yaml` — Centralized PONS configuration overlay.

---

## 5) Scope Contract

### In Scope

1. Updating `config/pons/pons.yaml` with centralized T3 activation and timeout parameters:
   - `alerts.min_initial_buy_eth: 0.01`
   - `launch_quality.buy_min_tier: t3`
   - `alerts.launch_min_tier: t3`
   - `launch_quality.deployer_provenance_timeout_s: 7.0`
   - `strategy.tier_t3_dev_buy_wei: 10000000000000000` (0.01 ETH)
   - `strategy.tier_t3_min_socials: 0`
2. Updating `PonsLaunchQualityConfig`, `PonsStrategyConfig`, and `PonsAlertsConfig` in `src/degenscope_v2/core/config.py` to add helper properties and ensure default field values reflect T3 alignment.
3. Updating `MIN_DEV_BUY_WEI` and `TIER_T3_DEV_BUY_WEI` in `src/degenscope_v2/pons/constants.py` to `10_000_000_000_000_000` (0.01 ETH).
4. Updating `PonsVaultTrader._handle_launch_inner()` in `src/degenscope_v2/trading/pons_vault_trader.py` to read `config.pons.alerts.min_initial_buy_eth` (in wei) dynamically from `EffectiveConfig.pons` instead of hardcoded `MIN_BUY_WEI`.
5. Updating `tier_from_enrichment()` in `src/degenscope_v2/trading/pons_strategy.py` to use `cfg.tier_t3_dev_buy_wei` as the T3 floor, assigning `PonsTier.T3` for qualifying dev buys $\ge 0.01\text{ ETH}$.
6. Updating `_apply_provenance_gates()` and `_classify_unknown_lineage_reason()` in `src/degenscope_v2/pons/launch_filter.py`:
   - Inspect `lineage.root.error`. When `root.error` indicates a transient timeout or HTTP fetch error (`"timeout"`, `"external_fetch:..."`, `"internal_fetch:"`), classify as `"timeout_or_exception"`.
   - Log `pons_lineage_resolution_failed` with `token`, `creator`, and `error=lineage.root.error`.
   - Reserve `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` for clean 0-transaction scans (`root.error == "no_funding_found"`).
7. Enriching `pons_launch_rejected_below_min_buy` structured log event in `src/degenscope_v2/monitoring/pons_listener.py` with `token`, `creator`, `initial_buy_eth`, and `min_initial_buy_eth`.
8. Adding comprehensive unit tests in `tests/test_pons_pipeline_alignment.py` verifying config authority, T3 tier activation, lineage timeout fail-open, and clean 0-tx fail-closed behavior.

### Out of Scope

- Modifying `block_unknown_no_material_lineage: true` or `block_unknown_unresolved: false` semantics in production config.
- Modifying `PonsCreatorGraphStore`, `PonsExitRepository`, or trade execution mechanics.
- Modifying non-Pons lanes (ScopeDex, Bags, Pumpfun).

---

## 6) Behavior Contract

### Change 1: Configuration Centralization & Authority Alignment

- **Pattern reference:** Pydantic v2 configuration binding in `degenscope_v2.core.config` (`EffectiveConfig.pons`) and YAML overlay merging pattern in `config/pons/pons.yaml`.
- **Requirement:**
  - `config/pons/pons.yaml` is the single source of truth.
  - In `src/degenscope_v2/trading/pons_vault_trader.py`, `_handle_launch_inner()` must compare `event.initial_buy_amount` against `int(Decimal(str(self._config.pons.alerts.min_initial_buy_eth)) * Decimal(10**18))` (or unified config property) rather than hardcoded `MIN_BUY_WEI`.
  - In `src/degenscope_v2/trading/pons_strategy.py`, `tier_from_enrichment()` must compare `dev` against `cfg.tier_t3_dev_buy_wei` from `config.pons.strategy`.

### Change 2: Tier 3 (T3) Activation for Buys & Telegram Alerts

- **Pattern reference:** Tier classification logic in `tier_from_enrichment()` (`pons_strategy.py`) and tier gate checking in `launch_tier_allowed()` (`pons_strategy.py`) / `_enqueue_pons_launch_alert()` (`runtime.py`).
- **Requirement:**
  - Set `tier_t3_dev_buy_wei` in `config/pons/pons.yaml` and `PonsStrategyConfig` to `10_000_000_000_000_000` (0.01 ETH).
  - Set `tier_t3_min_socials` to `0`.
  - When `dev_buy_wei >= 0.01 ETH`, `tier_from_enrichment()` must assign `PonsTier.T3` with reason `"t3_dev_buy"`.
  - In `config/pons/pons.yaml`, set `buy_min_tier: t3` and `launch_min_tier: t3`.
  - `launch_tier_allowed(PonsTier.T3, "t3")` must return `True`, allowing T3 launches to generate `PONS_LAUNCH` Telegram alerts and pass buy tier admission without being blocked.

### Change 3: Lineage Timeout Classification & Fail-Open Fix

- **Pattern reference:** Transient error classification in `_resolve_lineage()` / `_resolve_provenance()` (`launch_filter.py`) and exception logging pattern in `pons_lineage_resolution_failed`.
- **Requirement:**
  - Define transient error classifier helper: an error is unresolved if `root.error` is present and NOT in `{"no_funding_found", "no_inbound_value"}` (e.g. `"timeout"`, `"external_fetch:TimeoutException"`, `"internal_fetch:HTTPStatusError"`).
  - In `_apply_provenance_gates()`, if `lineage is None` OR `root.error` is an unresolved error:
    - Log `pons_lineage_resolution_failed` with `token=event.token[:10]`, `creator=event.creator[:10]`, `error=lineage.root.error`.
    - Set `unknown_lineage_reason = "timeout_or_exception"`.
  - `_unknown_lineage_allowed("timeout_or_exception")` evaluates `not block_unknown_unresolved` (`True`), allowing transient RPC/Blockscout timeouts to **fail open**.
  - When Blockscout returns clean HTTP 200 with 0 transactions (`root.error == "no_funding_found"`), `_classify_unknown_lineage_reason()` returns `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`. `_unknown_lineage_allowed("no_material_lineage")` evaluates `not block_unknown_no_material_lineage` (`False`), correctly **failing closed** (`no_material_lineage_blocked`).
  - Increase `deployer_provenance_timeout_s` in `config/pons/pons.yaml` to `7.0s`.

### Change 4: Structured Logging & Observability Enhancements

- **Pattern reference:** `structlog` event logging in `pons_listener.py` (`_handle_log()`) and `launch_filter.py` (`_apply_provenance_gates()`).
- **Requirement:**
  - Update `pons_launch_rejected_below_min_buy` in `pons_listener.py` to log:
    `token=event.token[:10]`, `creator=event.creator[:10]`, `initial_buy_eth=float(event.initial_buy_amount)/1e18`, `min_initial_buy_eth=float(self.min_initial_buy_wei)/1e18`.
  - In `launch_filter.py`, log `pons_lineage_classified` containing `token`, `reason_code`, `root_error`, `ancestors_count`, `complete`, and `duration_s`.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§9).
2. Update `config/pons/pons.yaml` with centralized T3 settings and 7.0s provenance timeout.
3. Update Pydantic config models in `src/degenscope_v2/core/config.py` and constants in `src/degenscope_v2/pons/constants.py`.
4. Update `PonsVaultTrader._handle_launch_inner()` in `src/degenscope_v2/trading/pons_vault_trader.py` to use dynamic config min buy.
5. Update `tier_from_enrichment()` in `src/degenscope_v2/trading/pons_strategy.py` for T3 dev buy alignment.
6. Update `_apply_provenance_gates()` and `_classify_unknown_lineage_reason()` in `src/degenscope_v2/pons/launch_filter.py` for lineage timeout error handling and logging.
7. Update `PonsListener._handle_log()` in `src/degenscope_v2/monitoring/pons_listener.py` for enriched log output.
8. Create `tests/test_pons_pipeline_alignment.py` and run mandatory source gates.

---

## 8) Structured Log Events Contract

| Rejection / Event | Level | Event Name | Required Fields |
| :--- | :--- | :--- | :--- |
| Below Listener Min Buy | `info` | `pons_launch_rejected_below_min_buy` | `token`, `creator`, `initial_buy_eth`, `min_initial_buy_eth`, `provider_class` |
| Lineage Resolution Failed | `info` | `pons_lineage_resolution_failed` | `token`, `creator`, `error` |
| Lineage Classification Audit | `info` | `pons_lineage_classified` | `token`, `reason_code`, `root_error`, `ancestors_count`, `complete`, `duration_s` |
| Alert Skipped Tier | `info` | `pons_launch_alert_skipped_tier` | `token`, `tier`, `launch_min_tier` |

---

## 9) Mandatory Claim Verification Gate (before writing any code)

Before writing a single line of production code, the coding agent **must**:

1. Open and inspect `src/degenscope_v2/core/config.py`. Locate `PonsLaunchQualityConfig`, `PonsStrategyConfig`, and `PonsAlertsConfig`. Confirm exact field names and defaults.
2. Open and inspect `src/degenscope_v2/pons/constants.py`. Confirm `MIN_DEV_BUY_WEI` and `TIER_T3_DEV_BUY_WEI`.
3. Open and inspect `src/degenscope_v2/pons/launch_filter.py`. Locate `_apply_provenance_gates()` and `_classify_unknown_lineage_reason()`. Confirm line numbers and variable names (`lineage`, `refreshed`, `snapshot`).
4. Open and inspect `src/degenscope_v2/trading/pons_strategy.py`. Locate `tier_from_enrichment()` and `launch_tier_allowed()`. Confirm `_LAUNCH_TIER_RANK` mapping.
5. Open and inspect `src/degenscope_v2/trading/pons_vault_trader.py`. Locate `_handle_launch_inner()`. Confirm the `initial_buy_amount < MIN_BUY_WEI` check.
6. Open and inspect `src/degenscope_v2/monitoring/pons_listener.py`. Locate `_handle_log()`. Confirm `pons_launch_rejected_below_min_buy` call site.
7. Open and inspect `config/pons/pons.yaml`. Confirm existing `min_initial_buy_eth`, `buy_min_tier`, `launch_min_tier`, `deployer_provenance_timeout_s` lines.
8. If ANY module path, function signature, or variable name does NOT match live code, **do not make assumptions**. Stop execution, append a dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md` detailing the discrepancy, and request clarification before editing.

---

## 10) Acceptance Evidence Contract

Task completion report must include:

1. **Verification outcome of Mandatory Claim Verification Gate** — list each item from §9 as confirmed with exact line numbers.
2. **Requirement traceability table** — mapping each Finding ID (`PONS-ALIGN-01` … `PONS-ALIGN-08`) to implemented source change, file/function, and test case.
3. **Config diff summary** — exact YAML updates in `config/pons/pons.yaml`.
4. **Source gate outcomes** — clean output from `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and `poetry run pytest tests/test_pons_pipeline_alignment.py`.
