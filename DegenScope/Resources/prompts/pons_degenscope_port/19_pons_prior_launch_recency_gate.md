# TASK TITLE: Pons Prior Launch Recency Gate — Serial Developer Launch Quality Filter

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior investigation of live
> DegenScope modules; you must still **re-verify** each claim before editing (see Mandatory
> Claim Verification Gate). **Fail closed:** if any Codebase Anchor, schema uniqueness rule,
> or filter contract does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language for in-scope behavior — wire **complete** production-ready
> recency filter quality gating.
> Follow `AGENTS.md` / `CLAUDE.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** invent new database tables, storage schemas, or persistence queries when `PriorLaunchRow.launched_at` timestamps are already recorded in `CreatorSummary`.
> Do **not** modify Telegram alert formatting for tokens that fail the launch recency gate; filtered tokens fail closed (`buy_allowed=False`, `alert_allowed=False`) and will not generate alerts.
> Do **not** evaluate recency against the current token being launched; exclude `event.token` from prior launch recency comparisons.
> Do **not** alter Solana lane or ScopeDex gainer scoring pipelines; scope recency gating to `PonsLaunchFilterEngine` quality checks and known-entity enrichment.

> **Safety class.** This task touches live capital and automated token buy/alert admission. Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality and deployer provenance age check patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_19`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md` / `CLAUDE.md`
  - Prompt `15` (`pons_degenscope_port_15_pons_launch_filter_and_social_quality.md`)
  - Prompt `16` (`pons_degenscope_port_16_pons_graduate_admission_and_deployer_provenance.md`)
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.repository`, `degenscope_v2.alerting.known_entity_enrichment`
- **Depends on:** `pons_degenscope_port_15`, `pons_degenscope_port_16`
- **Finding coverage:** `PONS-RECENCY-01` … `PONS-RECENCY-05` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsLaunchQualityConfig` in `degenscope_v2.core.config` contains a configurable recency field `max_prior_launch_recency_s` (default `86400.0` seconds / 24 hours).
  - In `PonsLaunchFilterEngine._evaluate_launch_impl()` in `degenscope_v2.pons.launch_filter`, when quality checks are enabled, the engine evaluates creator prior launches from `summary.prior_launches` (excluding `event.token`).
  - If any prior launch occurred within `max_prior_launch_recency_s` seconds of the launch reference clock (or current UTC time if omitted), the launch is rejected with `buy_allowed=False`, `alert_allowed=False`, `reject_reason="recent_prior_launch"`, `reject_detail` containing the age in seconds, and `quality_flags=("recent_prior_launch",)`.
  - Setting `max_prior_launch_recency_s = 0.0` explicitly disables recency rejection while preserving prior launch count checks.
  - `attach_creator_prior_launches()` in `degenscope_v2.alerting.known_entity_enrichment` includes `"detected_at": row.get("detected_at")` in each attached prior launch dictionary row.
  - Focused unit tests in `tests/test_pons_launch_filter.py` verify rejection for launches within 24 hours, admission when prior launches are older than 24 hours, and disablement when configured to `0.0`.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

Serial developers operating automated scripts frequently launch successive tokens in quick succession (e.g. 10 minutes apart) after abandoning or rugging a prior token.

An investigation of the live PONS launch quality filter engine (`degenscope_v2.pons.launch_filter`) revealed that `PonsLaunchFilterEngine._evaluate_launch_impl()` evaluates `effective_prior_launch_count(summary, current_token=event.token)` against `max_creator_prior_launches` (default 2). However, it does not check the **creation timestamp** (`launched_at`) of those prior launches. Consequently, if a developer launches a second token 10 minutes after their first token, the prior launch count is `1`, which passes the `max_creator_prior_launches` threshold of 2, allowing the rapid follow-up launch to qualify for trading and alerting.

This task implements a dedicated **Prior Launch Recency Gate** in `PonsLaunchFilterEngine` using existing `PriorLaunchRow.launched_at` timestamps already persisted in `CreatorSummary`. It requires zero schema or database changes and operates fail-closed before trade admission or alert dispatch.

---

## 3) Investigation Findings Matrix

| ID | Finding | Evidence (claimed paths — verify) | Production implication |
| --- | --- | --- | --- |
| `PONS-RECENCY-01` | Rapid serial developer launches (e.g. 10m apart) evade `max_creator_prior_launches` count check when prior count is below max limit | `pons/launch_filter.py` lines 221–232 | Add time-window recency check against `PriorLaunchRow.launched_at` in `_evaluate_launch_impl()` |
| `PONS-RECENCY-02` | `PriorLaunchRow` and `CreatorSummary` already persist `launched_at: datetime` for prior launches in SQLite and Redis summary mirror | `pons/models.py` line 87, `pons/repository.py` lines 889–909 & 946–960 | Read existing `launched_at` in memory; do not create new tables or storage queries |
| `PONS-RECENCY-03` | `PonsLaunchQualityConfig` lacks a `max_prior_launch_recency_s` parameter for configuring the recency window | `core/config.py` `PonsLaunchQualityConfig` lines 1577–1630 | Add `max_prior_launch_recency_s: float = Field(default=86400.0, ge=0.0)` |
| `PONS-RECENCY-04` | `known_entity_enrichment.py` fetches `detected_at` from `get_known_tokens_for_wallet()` but omits timestamp from attached dictionary | `alerting/known_entity_enrichment.py` lines 35–39 vs `persistence/store.py` lines 876–901 | Include `"detected_at": row.get("detected_at")` in attached creator prior launch dicts |
| `PONS-RECENCY-05` | Recency rejection must fail closed (`buy_allowed=False`, `alert_allowed=False`), suppressing both execution and Telegram alerts | `pons/launch_filter.py` `_reject_decision()` lines 80–112 | Set `buy_allowed=False` and `alert_allowed=False` on `recent_prior_launch` rejection |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig` Pydantic model
- `src/degenscope_v2/pons/models.py` — `PriorLaunchRow`, `CreatorSummary`, `LaunchFilterDecision` dataclasses
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._evaluate_launch_impl()`, `effective_prior_launch_count()`, `_reject_decision()`
- `src/degenscope_v2/pons/repository.py` — `PonsLedgerRepository._load_creator_summary_sqlite()`, `_read_creator_summary_mirror()`
- `src/degenscope_v2/alerting/known_entity_enrichment.py` — `attach_creator_prior_launches()` helper
- `tests/test_pons_launch_filter.py` — Unit test suite for PONS launch quality engine

---

## 5) Scope Contract

### In Scope

1. Adding `max_prior_launch_recency_s: float = Field(default=86400.0, ge=0.0)` to `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`.
2. Implementing prior launch recency evaluation in `PonsLaunchFilterEngine._evaluate_launch_impl()` in `src/degenscope_v2/pons/launch_filter.py`:
   - Inspecting `summary.prior_launches` excluding `event.token`.
   - Computing elapsed time in seconds between `row.launched_at` and `launch_reference_at` (or `datetime.now(UTC)`).
   - Rejecting with `buy_allowed=False`, `alert_allowed=False`, `reject_reason="recent_prior_launch"`, `reject_detail=f"prior_launch_age_s={int(age_s)}"`, and `quality_flags=("recent_prior_launch",)` when any prior launch age is <= `max_prior_launch_recency_s`.
3. Updating `attach_creator_prior_launches()` in `src/degenscope_v2/alerting/known_entity_enrichment.py` to preserve `"detected_at": row.get("detected_at")` in creator prior launch dictionaries.
4. Adding focused unit tests in `tests/test_pons_launch_filter.py` covering recency rejection within 24h, admission past 24h, and feature disablement (`max_prior_launch_recency_s = 0.0`).

### Out of Scope

- Modifying Telegram alert formatters or message layouts (filtered tokens are suppressed before alerting).
- Adding new SQLite tables, migration steps, or Redis storage keys.
- Changing `PonsVaultTrader`, `PonsManualTrader`, or swap execution logic.
- Altering Solana lane or ScopeDex gainer scoring rules.

---

## 6) Behavior Contract

### Change 1: Adding `max_prior_launch_recency_s` Config Parameter

- **Current:** `PonsLaunchQualityConfig` in `degenscope_v2.core.config` defines `max_creator_prior_launches: int = Field(default=2, ge=0)`, but has no field for recency duration.
- **Required:**
  - Add `max_prior_launch_recency_s: float = Field(default=86400.0, ge=0.0)` to `PonsLaunchQualityConfig`.
  - Add descriptive docstring explaining that setting `0.0` disables recency rejection.
- **Pattern reference:** `deployer_min_age_reject_s` and `fingerprint_ttl_s` fields in `PonsLaunchQualityConfig` (`degenscope_v2.core.config`).
- **Integration:** Exposes configurable prior launch recency window to `PonsLaunchFilterEngine`.

### Change 2: Recency Evaluation Gate in `PonsLaunchFilterEngine`

- **Current:** In `_evaluate_launch_impl()` (`pons/launch_filter.py` lines 221–232), `summary` is fetched via `self._ledger.get_pons_creator_summary(event.creator, chain_id=chain_id)`. The engine checks `prior_count >= self._quality.max_creator_prior_launches`, but ignores `summary.prior_launches` timestamps.
- **Required:**
  - In `_evaluate_launch_impl()`, when `quality_enabled` is True and `self._quality.max_prior_launch_recency_s > 0`:
    - Filter `summary.prior_launches` to exclude `event.token` (case-insensitive address check).
    - Determine reference clock `ref_time = launch_reference_at if launch_reference_at is not None else datetime.now(UTC)`.
    - For each `row` in filtered prior launches:
      - Compute `age_s = (ref_time - row.launched_at).total_seconds()`.
      - If `0 <= age_s <= self._quality.max_prior_launch_recency_s`:
        - Return `_reject_decision(tier=tier, stake_weth=stake_weth, reason="recent_prior_launch", detail=f"prior_launch_age_s={int(age_s)}", flags=("recent_prior_launch",))`.
- **Pattern reference:** Deployer provenance age evaluation in `_apply_provenance_gates()` (`pons/launch_filter.py` lines 569–589), which uses `wallet_age_s(provenance.first_seen_ts, launch_reference_at)` and compares against `self._quality.deployer_min_age_reject_s`.
- **Integration:** Rejects serial developer launches created within the recency window before buy presigning or Telegram alert enqueueing.

### Change 3: Preserving `detected_at` in Known Entity Enrichment

- **Current:** `attach_creator_prior_launches()` in `degenscope_v2.alerting.known_entity_enrichment` (lines 35–39) constructs prior launch dictionaries as `{"mint": row["mint"], "symbol": row.get("symbol")}` even though `store.get_known_tokens_for_wallet()` returns `detected_at`.
- **Required:**
  - Update dictionary construction in `attach_creator_prior_launches()` to include `"detected_at": row.get("detected_at")`.
- **Pattern reference:** `get_known_tokens_for_wallet()` in `PersistenceStore` (`degenscope_v2.persistence.store` lines 876–901) which selects `mint, detected_at, symbol`.
- **Integration:** Ensures creator prior launch metadata carries creation timestamp facts across alert enrichment pipelines.

### Change 4: Focused Unit Test Coverage

- **Required:**
  - Add unit tests in `tests/test_pons_launch_filter.py`:
    - `test_recent_prior_launch_within_24h_rejects()`: Configure `CreatorSummary` with a prior launch 10 minutes prior to `launch_reference_at`. Assert `decision.buy_allowed is False`, `decision.alert_allowed is False`, and `decision.reject_reason == "recent_prior_launch"`.
    - `test_prior_launch_older_than_24h_allowed()`: Configure `CreatorSummary` with a prior launch 25 hours prior to `launch_reference_at`. Assert recency gate does not reject.
    - `test_recent_prior_launch_disabled()`: Configure `max_prior_launch_recency_s = 0.0` with a prior launch 10 minutes ago. Assert recency gate is skipped.
- **Pattern reference:** `test_serial_creator_rejects_buy_and_alert` and `test_deployer_wallet_age_ge_max_rejects` in `tests/test_pons_launch_filter.py`.
- **Integration:** Verifies prior launch recency filter behavior across all time boundaries.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Add `max_prior_launch_recency_s` to `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`.
3. Add recency evaluation logic to `PonsLaunchFilterEngine._evaluate_launch_impl()` in `src/degenscope_v2/pons/launch_filter.py`.
4. Update `attach_creator_prior_launches()` in `src/degenscope_v2/alerting/known_entity_enrichment.py`.
5. Add unit tests in `tests/test_pons_launch_filter.py`.
6. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` lines 1577–1630.
3. Confirm `PonsLaunchFilterEngine._evaluate_launch_impl()` in `src/degenscope_v2/pons/launch_filter.py` lines 201–233 and `_apply_provenance_gates()` lines 569–589.
4. Confirm `PriorLaunchRow` and `CreatorSummary` definitions in `src/degenscope_v2/pons/models.py` lines 83–101.
5. Confirm `attach_creator_prior_launches()` in `src/degenscope_v2/alerting/known_entity_enrichment.py` lines 14–46.
6. Verify that no claimed module path, class name, or function signature has changed.
7. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report the discrepancy before editing.

---

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsLaunchQualityConfig` and `PonsLaunchFilterEngine` changes.
3. Summary of `attach_creator_prior_launches` enrichment update.
4. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
