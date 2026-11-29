# Copycat Meta-Cluster Alert, Exit Signal, and Outcome Tracking Contract

> **Errata (2026-07-04, `11h` applied):** Claims that “per-copycat Telegram remains
> suppressed” via age-only / `copycat_deprioritized` labels are **superseded** by
> owner rules in `11_alert_decoupling_and_true_copycat_overview.md` and series
> `11a`–`11h` (verifiers `42`/`43`, D75). Meta Confirm/Exit mechanics in this
> prompt remain authoritative; individual Telegram delivery must not be suppressed
> solely for wrong (young/age-only) copycat labels. **P0 live (verifier `42`):**
> `11a`–`11d` removed the Telegram suppress gate, stopped age→`copycat` labeling,
> and unblocked Pump direct/attention without Argus `no_op` short-circuit.
> **`11h`:** runner-less active pending fade via `copycat_meta_legacy_faded`
> (`no_runner_linkage`); body suppress wording below is historical only.

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_08d`
- **Priority:** P1
- **Finding coverage:** SOAK-COPYCAT-01, SOAK-COPYCAT-02, SOAK-COPYCAT-03, SOAK-COPYCAT-04
- **Depends on:** `08a`, `08b`, `07_local_soak_remediation_overview.md`; consumes soak artifacts under `playground/out/scope_signal_remediation/`
- **Primary output:** 3-lane copycat/meta-cluster alert contract (Early / Confirm / Exit-for-every-alerted-entry), persisted outcome-tracking schema for continuous threshold tuning, and GMGN + Sigma + DexScreener/GeckoTerminal link policy wired for Tier-2 external-action alerts
- **Allowed production change:** scopedex/pumpfun cluster evaluator hooks, alerting formatter/keyboard, persistence tables and migrations, config knobs, focused tests, sanitized soak artifacts

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Copycat deprioritization directionally correct | 428-candidate soak replay in `copycat_price_mcap_replay.json`; median mcap change 0% at every horizon | repo-verified |
| Actionable copycat tail exists | 18 tokens >=+10% mcap by +15m; 29 by +60m (`copycat_price_mcap_replay.md`, `missed_winners_price_mcap_analysis.md`) | repo-verified |
| +5m threshold predicts +15m follow-through | +5m >=10% mcap predicts +15m >=15% in 67% of cases; sustains +60m >=25% in 56% (`missed_winners_price_mcap_analysis.md`) | repo-verified |
| Chain/launchpad winner density varies | BSC/PancakeSwap strongest (15 winners >=+10% vs 6 losers); Base/Uniswap cleanest (6 winners, 0 soak losers); Solana/pump.fun highest upside tail but most losers (`soak_winners_losers_breakdown.md`, 283/308 identity-verified) | repo-verified |
| Trailing-drawdown exit basis | SUNBULL peaked +2702% (t+60m) then decayed to +132% ("now") in replay detail | repo-verified |
| Liquidity/quote-token false candidates | 8 soak rows where `candidate_key` was WETH/USDC/USDT/WBTC/WBNB masquerading as surfaced candidate; now gated at enqueue (`08a` handoff, `contracts/identity.py::is_liquidity_token`) | repo-verified |
| Tier-2 external-action only | PRD + technical design addendum: Base/BSC/Ethereum/TON are external-action context only — no internal execution | repo-verified |
| Sigma-only Telegram trading bot | `External_Projects_to_Reference/Twitgram-Bot-Production/config/config.yaml` (owner side project) wires Sigma across solana/bsc/base/eth via `https://t.me/Sigma_buyBot?start=x5797181458-{contract_address}`; TON entry has no `buy_bot_url_template` | repo-verified (owner side project) |
| GMGN terminal URL scheme | Live web: `https://gmgn.ai/{chain}/token/{address}` with slugs `sol/eth/bsc/base`; no TON slug | repo-verified |
| PRD multi-bot list superseded | PRD section 13.3 speculative Maestro/Blazing/Based-bot/BananaGun/BullX list superseded by confirmed Sigma + GMGN policy for this feature | owner-decision |
| `bots/*.yaml` is strategy config | Referenced PRD per-chain bot URL folder is Fortress/Scalping strategy config in this repo, not per-chain bot-link config — record discrepancy | repo-verified |
| `narrative_clusters` reuse ambiguity | Existing `narrative_clusters` / `narrative_cluster_members` tables may belong to a different clustering pipeline with its own `algorithm_version` contract | unknown-needs-spike |

## Objective and Business Context

Soak replay proved copycat deprioritization was directionally correct (median 0% mcap change) while a real actionable tail remains (18 tokens >=+10% by +15m). Per-copycat Telegram spam would waste operator attention; a bounded meta-cluster alert (one Confirm message per cluster) plus internal Early scalping-prep and Exit tracking for every alerted entry maximizes signal without flooding Tier-2 channels.

Tier-2 trades happen off-system via external bot links DegenScope cannot observe. Exit tracking must therefore cover **every candidate that triggered Early or Confirm**, not only positions opened internally — this produces richer evaluation data for threshold tuning.

This prompt implements the production contract; analysis artifacts already exist under `playground/out/scope_signal_remediation/`.

## Codebase Anchors

- `playground/out/scope_signal_remediation/copycat_price_mcap_replay.json` — primary replay fixture
- `playground/out/scope_signal_remediation/soak_winners_losers_breakdown.md` — chain/launchpad breakdown
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md` — threshold evidence
- `src/degenscope_v2/scopedex/worker.py` — copycat candidate surfacing, alert enqueue
- `src/degenscope_v2/pumpfun/worker.py` — Pump attention copycat route comparison
- `src/degenscope_v2/alerting/message_formatter.py` — `_build_external_action_keyboard`, `describe_chain_action_surface`
- `config/scopedex/chain_profiles.yaml` — `external_bot_templates: {}` extension point
- `src/degenscope_v2/scopedex/chain_profiles.py` — chain profile rendering helpers
- `src/degenscope_v2/persistence/store.py`, `src/degenscope_v2/persistence/sqlite.py` — new bounded tables
- `External_Projects_to_Reference/Twitgram-Bot-Production/config/config.yaml` — Sigma template reference; default referral id `x5797181458` (Twitgram is an owner side project; reuse this id unless config explicitly overrides)
- `Tracked_Resources/modern_degenscope_prd.md` — Tier-2 semantics (section 13.3 button matrix flagged for follow-up doc correction, not silent edit)
- `Resources/prompts/production_integrity_remediation/08a_scopedex_candidate_validation_and_pre_enrich_gating.md` — liquidity-token enqueue gate (landed)
- `Resources/prompts/production_integrity_remediation/08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md` — SCOPE_ALERT delivery plumbing

## Scope Contract

### In Scope

- Cluster detection across Early (T+5m) and Confirm (T+15m) lanes for copycat candidates (`label=copycat`, shared chain + `route_family`, optional shared meta term)
- Internal scalping-prep signal for Early lane (not full Telegram)
- Single bounded Telegram meta-alert for Confirm lane
- Exit lane tracking and delivery for **every** Early- or Confirm-tracked candidate
- Config knobs for cluster thresholds, exit heuristics, and link templates
- New bounded persistence tables and periodic outcome evaluator (pattern reference: `pump_calibration_runs`)
- Link policy wiring: DexScreener + GeckoTerminal (all chains including TON), GMGN terminal (sol/eth/bsc/base only), Sigma Telegram bot (sol/eth/bsc/base only)
- Focused tests and soak/replay fixture proofs derived from existing replay JSON

### Out of Scope

- Internal execution or auto-trading from these alerts (Tier-2 remains external-action-only)
- Solana Bags position lifecycle (`positions` / `position_lifecycle_snapshots` — separate contract)
- Rewriting `Tracked_Resources/modern_degenscope_prd.md` section 13.3 button matrix (flag follow-up for PRD owner)
- Per-copycat Telegram spam (**historical:** age-only suppress via `copycat_deprioritized` is **superseded by `11*`**; individuals may Telegram when entry gates pass; meta Confirm remains runner-linked)
- Axiom, BullX, Photon, Maestro, Blazing, Based-bot, BananaGun buttons anywhere in this feature's output

### Non-Goals

- Do not auto-adjust thresholds from evaluator output without operator review
- Do not couple to unrelated `narrative_clusters` pipeline without explicit verification gate pass
- Do not invent bot URL templates without evidence (Sigma + GMGN only per confirmed policy)

## Behavior Contract

### Lane overview

```mermaid
flowchart TD
  Surface["Copycat candidate surfaces\n(alert_queued, label=copycat)"]
  Surface --> ClusterCheck{"Cluster forms?\ngreater-or-equal 4 same chain+route\nwithin 15m window"}
  ClusterCheck -- no --> Suppressed["Historical: stay suppressed\n(superseded by 11* owner rules)"]
  ClusterCheck -- yes --> Early["Lane 1: Early\nT+5m, each member mcap +10%,\ncluster median +12%"]
  Early --> EarlySignal["Internal scalping-prep signal\n(not Telegram)"]
  Early --> ConfirmCheck{"Confirm at T+15m?\ngreater-or-equal 5 members,\neach +15%, median +15%"}
  ConfirmCheck -- no --> Fade["No delivery;\noutcome recorded as faded"]
  ConfirmCheck -- yes --> Confirm["Lane 2: Confirm\none bounded Telegram meta-alert"]
  Confirm --> EntryPersist["Persist entry snapshot\nper tracked candidate"]
  EarlySignal --> EntryPersist
  EntryPersist --> ExitWatch["Lane 3: Exit\ntrack every alerted candidate\n(Early or Confirm)"]
  ExitWatch --> ExitRule{"First to trigger:\nbreakeven-down, take-profit +25%,\n15% trailing drawdown, 180s momentum stall,\nor 30m time cap (soak-aligned defaults)"}
  ExitRule --> ExitAlert["Exit alert + persisted outcome\n(reason code, realized pct)"]
```

1. **Lane 1 — Early (T+5m)**
   **Current Behavior (historical):** Copycat candidates surface with `copycat_deprioritized`; no cluster aggregation or timed re-check (**age-only label/suppress superseded by `11*`**).
   **Required Behavior:** When >=4 copycats share `chain_id` + `route_family` (optional shared meta term) within a 15-minute window, and each has `market_cap_change_pct >= +10%` at the +5m snapshot with cluster median `>= +12%`, emit an internal scalping-prep aggregate signal only (not Telegram). Immediately persist entry tracking for Lane 3.
   The alert should include the list of those token contract addresses ( formatted such that they are copyable), their tickers and name too.
   **Input/Output Contract:** Input is copycat candidate snapshots at T+5m; output is internal signal + persisted cluster/member rows with threshold values in effect.
   **Integration points:** scopedex/pumpfun worker post-enrich, market snapshot reads, internal signal bus or existing scalping-prep hook.
   **Pattern reference:** Pump calibration bounded delivery caps; scopedex requalification materiality decisions.

2. **Lane 2 — Confirm (T+15m)**
   **Current Behavior (historical):** No meta-alert; per-copycat Telegram suppressed via age-only labels (**superseded by `11*`**).
   **Required Behavior:** When >=5 members of the same cluster have +15m mcap `>= +15%` each and cluster median `>= +15%` **and runner linkage holds** (`11f`/`11h`), deliver one bounded Telegram meta-alert (e.g. "5 BSC copycats +18% median mcap in 15m") referencing cluster/meta subject. Individual Telegram is **not** suppressed solely for wrong (age-only) copycat labels (`11a`–`11h`). The alert should include the list of those token contract addresses ( formatted such that they are copyable), their tickers and name too.
   **Input/Output Contract:** Input is cluster members at T+15m; output is single Confirm alert payload + persisted cluster fire record.
   **Integration points:** alert_router, message_formatter, `alert_queued` with distinct trigger or sub-trigger for meta-cluster Confirm.
   **Pattern reference:** `08b` SCOPE_ALERT delivery path; `format_scope_alert_message` field contract.

3. **Lane 3 — Exit (every alerted entry)**
   **Current Behavior:** No exit tracking for Tier-2 copycat alerts.
   **Required Behavior:** Track every candidate that triggered Lane 1 or Lane 2 forward regardless of whether a trade was taken. Exit on whichever condition is met first (all config knobs; **shipped defaults** calibrated from soak replay + `bots/scalping.yaml` on 2026-07-03):
   - **Breakeven-down:** mcap falls back to `<=` T0 entry baseline.
   - **Take-profit:** realized mcap gain `>= +25%` (soak +15m ≥10% winner median ≈21.3%).
   - **Trailing drawdown:** current mcap retraces `>= 15%` from highest mcap since entry (scalping trailing stop).
   - **Momentum stall:** no new peak for `180s` after last peak (scalping silence timeout).
   - **Time cap:** `1800s` (30m) elapsed since entry (soak median time-to-peak for +15m winners).
   Original prompt draft used 30% / 4h — superseded by owner soak+scalping alignment; knobs remain tunable via `scopedex.copycat_meta`.
   **Input/Output Contract:** Input is tracked candidate + periodic market snapshots; output is Exit Telegram alert (or internal-only if product gates Early-only exits — default: deliver Exit for Confirm-tracked and configurable for Early-only) with `reason_code` (`breakeven_down` | `take_profit` | `trailing_drawdown` | `momentum_stall` | `time_cap`) and realized `%`.
   **Integration points:** persistence outcome rows, periodic evaluator worker, alert_router Exit trigger.
   **Pattern reference:** Scalping (`trailing_stop_pct: 15`, `timeout_seconds: 180`); Fortress pre-migration stop context; soak `missed_winners_price_mcap_analysis.md`.

4. **Alert shape (Confirm and Exit)**
   **Required fields:** `chain_id`, dex/launchpad, token symbol + name + contract address (verified base-token identity, not pair/quote), entry price + mcap + timestamp, current price + mcap + % change, cluster size / meta theme label, threshold(s) hit, action links per link policy below.
   **Integration points:** `message_formatter.py`, Scope alert view models.

5. **Link policy (confirmed evidence only)**
   **Chart links (all chains including TON):** DexScreener + GeckoTerminal via `ScopeDexChainProfile.render_dexscreener_url` / `render_terminal_url` (extend for GeckoTerminal if not already unified).
   **Trading terminal (Solana + Base + BSC + Ethereum only):** GMGN button `https://gmgn.ai/{sol|eth|bsc|base}/token/{address}`. No GMGN for TON (unsupported slug).
   **Telegram trading bot (Solana + Base + BSC + Ethereum only):** Sigma via template `https://t.me/Sigma_buyBot?start={referral_id}-{contract_address}`. Default `referral_id` is `x5797181458` from Twitgram-Bot-Production config (Twitgram is an owner side project; this is the confirmed production default). Expose as a config knob for future override, but ship with `x5797181458` unless operator changes it. No Sigma for TON.
   **TON trading bot (shipped 2026-07-03):** Stonks via `https://t.me/stonks_sniper_bot?start=twitgram={address}` — owner decision during implementation; DexScreener + GeckoTerminal chart links only otherwise.
   **Wire point:** populate `external_bot_templates` in `config/scopedex/chain_profiles.yaml` and render in `_build_external_action_keyboard`.
   **Explicitly drop:** Axiom, BullX, Photon, Maestro, Blazing, Based-bot, BananaGun from this feature's keyboard output.

6. **Persistence for continuous evaluation**
   **New bounded tables (implementer owns exact DDL/migration):**
   - `copycat_meta_alert_clusters`: `cluster_key`, `chain_id`, `route_family`, `meta_theme_guess`, member candidate keys, `first_seen_at`/`last_seen_at`, lane fired, threshold values at fire time.
   - `copycat_meta_alert_signal_outcomes`: one row per tracked candidate — entry snapshot (price/mcap/timestamp/source: `market_snapshots` or `pump_curve_snapshots`), scheduled re-checks (+5/+15/+30/+60m+), exit snapshot (price/mcap/timestamp/`reason_code`), realized `%`, config-knob values active at alert time.
   **Reuse gate:** Before reusing `narrative_clusters` / `narrative_cluster_members`, verify they are live, algorithm-version-stable, and semantically aligned with copycat meta clustering. Default: new bounded tables to avoid coupling.
   **Periodic evaluator:** Recompute hit-rate/precision per threshold combination from persisted outcomes; write soak artifact (pattern: `pump_calibration_runs`). Does not auto-adjust thresholds.

## Acceptance Criteria

- Cluster detection produces at least one Early and one Confirm signal against a bounded soak/replay fixture derived from `copycat_price_mcap_replay.json`
- Exit tracking closes every Early/Confirm-tracked candidate with a recorded `reason_code` in bounded test run (no candidate left open without time-cap safety net)
- Alert shape includes all required fields verified via formatter snapshot test
- Link rendering: GMGN and Sigma present for sol/eth/bsc/base, both absent for TON (DexScreener/GeckoTerminal only); no Axiom/BullX/Photon/Maestro/Blazing/Based-bot/BananaGun buttons in this feature's output
- Persistence rows queryable to reproduce hit-rate table style in `missed_winners_price_mcap_analysis.md`
- Source gates pass: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`

## Verification Plan

- poetry run pytest with selectors for cluster detection, exit evaluator, formatter link snapshots, persistence round-trips
- Replay subset of `copycat_price_mcap_replay.json` through cluster/exit logic in `playground/tests/` spike or focused test module
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts (deliver narrative sections in task completion **chat** per `AGENTS.md`; optional machine-readable JSON under `playground/out/copycat_meta_alert_contract/` for automation only — **no markdown forensic bundles on disk**):

- early_confirm_fixture_results.json (optional on disk)
- exit_reason_distribution (chat)
- formatter_link_snapshot (chat)
- threshold_hit_rate_table (chat)
- narrative_clusters_reuse_decision (chat)
- redaction_check (chat)

## Deliverables

- 3-lane cluster/exit implementation with config knobs
- Persistence DDL, store methods, periodic evaluator
- Link policy wiring in chain profiles and message formatter
- Tests and replay fixture proofs
- Sibling scan: scopedex worker, pumpfun worker, alert_router, message_formatter, chain_profiles, persistence store

## Blocking Conditions

- `narrative_clusters` reuse ambiguity unresolved — default to new tables and document decision
- Any product ask for internal execution from copycat meta alerts — reject (Tier-2 external-action only)
- Quality gates fail without documented cause

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-COPYCAT-01 | Early/Confirm cluster detection reproduces >=1 signal each on replay fixture |
| SOAK-COPYCAT-02 | Exit lane closes all tracked candidates with reason code |
| SOAK-COPYCAT-03 | Link policy matches GMGN + Sigma + chart links; TON excludes GMGN/Sigma |
| SOAK-COPYCAT-04 | Outcome persistence supports hit-rate reproduction from SQL/query |

## Scope Signal Remediation Handoff (2026-07-03)

### Upstream artifacts (read-only inputs)

- `playground/out/scope_signal_remediation/copycat_price_mcap_replay.json` (428 candidates)
- `playground/out/scope_signal_remediation/soak_winners_losers_breakdown.md`
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`
- `playground/out/scope_signal_remediation/copycat_meta_analysis.md`
- `playground/out/scope_signal_remediation/requirement_traceability.md`

### Already landed outside `08d`

- Liquidity/quote-token enqueue suppression (`contracts/identity.py::is_liquidity_token`, scopedex `_register_scope_alert_identity`, `reason=liquidity_or_quote_token`) — shared root cause with 8 false soak candidates.
- Tier-2 alert-tracking identity contract and Scope alert router bypass (`08b` handoff).
- Soak replay and breakdown scripts: `playground/tests/scope_signal_outcome_replay.py`, `scope_signal_outcome_breakdown.py`.
- **`08c` alert-family matrix:** `playground/out/pump_social_fee_alert_matrix/alert_family_matrix.json` — Pump `pumpfun_*` route families ~9,260 `SCOPE_ALERT`/`SCOPE_ANALYZER` enqueued, 0 sent in historical soak (pre-`08b` delivery fixes). Copycat cluster volume aligns with `copycat_meta_analysis.md` (9,260 rows / 41 candidates). Use for Confirm-lane materiality context; do not conflate with `08d` Early/Confirm/Exit product contract.

### Still owned by `08d`

- _(none — completed 2026-07-03; see **Completed in 08d pass** below)_

### Completed in 08d pass (2026-07-03)

- **3-lane contract:** `CopycatMetaClusterWorker` + `copycat_meta_cluster.py` (Early internal `copycat_meta_early` event, Confirm/Exit `SCOPE_ALERT` with `copycat_meta_cluster_alert` payload); scopedex + pumpfun registration. **Historical note:** “per-copycat Telegram remains suppressed unless Confirm fires” is **superseded by `11*`** (individuals may fire when entry gates pass; Confirm is runner-linked; `11h` fades runner-less active pending).
- **Persistence:** migration `024_copycat_meta_alert_contract.sql`, `CopycatMetaRepository` via `PersistenceStore.execute_with_retry` + `commit` (no ad hoc SQLite sessions). **Reuse decision:** new bounded tables; `narrative_clusters` not coupled.
- **Exit defaults (soak + scalping):** 15% trailing, 25% take-profit, 180s momentum stall, 30m time cap, 30s poll — `config/config.yaml` `scopedex.copycat_meta`.
- **Link policy:** DexScreener + GeckoTerminal all chains; GMGN + Sigma sol/eth/bsc/base; TON Stonks only (`chain_profiles.yaml`). Rich BAGS-style Telegram formatter with copyable CAs and cluster token list.
- **Calibration:** `copycat_meta_calibration_runs` periodic hit-rate JSON via `run_copycat_meta_calibration` (does not auto-tune thresholds).
- **Tests (untracked until commit):** `tests/test_copycat_meta_*.py`, `playground/tests/test_copycat_meta_replay_fixture.py` — 18 passing focused cases.
- **Gates:** `poetry run mypy src/`, `black --check`, `ruff check` clean on verification pass.

### Deferred follow-up (outside closed `08d` scope — slot to downstream prompts)

| Item | Owner prompt | Notes |
| --- | --- | --- |
| Populate `horizon_results_json` during exit polling (+5/+15/+30/+60m snapshots) | `09a` hot-path / `06` closure evidence | `scheduled_horizons_json` stored; results array not yet written at poll time |
| `launchpad_dex` on `CopycatMetaClusterMember` blocks | `09b` operator visibility | Field exists; not sourced from snapshots yet |
| Early-lane formatted operator surface (beyond structured event) | `09b` | Early lane is internal event + structlog; member CAs in JSON payload |
| T+30m escalation lane from soak analysis | future scope-signal prompt | Not in original `08d` acceptance criteria |
| Live bounded soak proof of Confirm+Exit Telegram delivery | `04` soak ops / `06` closure | Replay fixture proves detection; live Argus delivery proof pending owner soak |
| Copycat meta worker SQLite read pressure at 30s poll | `09a` | `list_tracking_outcomes` + `get_latest_market_snapshot_for_candidate` per tracked row each cycle |

## Mandatory Claim Verification Gate

Read `copycat_price_mcap_replay.json` schema and confirm `candidate_key`, `chain_id`, `route_family`, and horizon mcap fields match cluster evaluator inputs. Inspect `message_formatter.py` `_build_external_action_keyboard` and `chain_profiles.yaml` before adding templates. Read Twitgram-Bot-Production Sigma config and confirm TON has no buy-bot template. Query live schema for `narrative_clusters` / `narrative_cluster_members` and document reuse vs new-table decision before DDL. Verify `is_liquidity_token` gate is active so quote-token rows cannot enter cluster tracking. Do not ship invented URL templates or PRD speculative bot names.
