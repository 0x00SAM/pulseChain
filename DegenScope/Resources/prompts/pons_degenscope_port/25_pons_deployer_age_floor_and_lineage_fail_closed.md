# TASK TITLE: Pons Deployer Age Floor Gate, Fail-Closed Lineage on No-Material-Lineage, and Direct-Funder Burst Detection

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior empirical investigation
> of live DegenScope modules and SQLite forensics conducted on `2026-07-31`; you must still
> **re-verify** each claim before editing (see Mandatory Claim Verification Gate). **Fail
> closed:** if any Codebase Anchor, schema uniqueness rule, or filter contract does not match
> live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language for in-scope behavior.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULES (verbatim, do not paraphrase).**
> Do **not** allow a launch to proceed when `_resolve_lineage` returns an empty result
> (no ancestors, `complete=False`) due to Blockscout returning no transaction history for
> the creator wallet. This state — `unknown_lineage_reason = UNKNOWN_REASON_NO_MATERIAL_LINEAGE`
> — must be treated as fail-closed when the new config field
> `block_unknown_no_material_lineage` is `true`. The existing `block_unknown_unresolved`
> field must retain its current semantics (covering timeout and graph-write-failure paths
> only) and must remain `false` in production config; it must not be repurposed to cover
> the no-material-lineage case.
> Do **not** allow a launch to proceed when the creator wallet age (derived from
> `provenance.first_seen_ts` and `launch_reference_at`) is less than the new config field
> `deployer_min_age_required_s`. The age-floor check must emit a structured log event and
> reject with `reason="deployer_wallet_too_fresh"`. The existing `deployer_min_age_reject_s`
> ceiling check is retained unchanged.
> Do **not** introduce a separate Blockscout HTTP request to check ancestor wallet provenance;
> the direct-funder burst check must use `inbound_transfer_count` and `distinct_funder_count`
> fields already populated on the `DeployerProvenance` returned for the direct funder from
> the existing `_resolve_provenance` or `_resolve_lineage` call within the existing timeout
> budget.
> Do **not** modify `allow_unknown_partial_lineage`, the `UNKNOWN_REASON_PARTIAL_LINEAGE`
> path, or any behavior in `_reject_feeder_syndicate_if_needed` beyond the direct-funder
> burst check addition. Those paths are verified-correct from the forensic baseline.

> **Safety class.** This task touches live capital and automated token buy/alert admission on
> Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical.
> Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage
> patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_25`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `22`, `23`, `24` in `Resources/prompts/pons_degenscope_port/`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.creator_graph`
  - Live config: `config/pons/pons.yaml`
  - Live database: `data/degenscope.db` (tables: `pons_creator_risk_snapshots`, `pons_creator_funding_edges`, `pons_creator_launches`, `pons_trade_outcomes`, `pons_exit_tracking`)
- **Depends on:** `pons_degenscope_port_22`, `pons_degenscope_port_24`
- **Finding coverage:** `PONS-AGE-01` … `PONS-AGE-07` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsLaunchQualityConfig` in `degenscope_v2.core.config` contains two new fields:
    `deployer_min_age_required_s: int = 300` (age floor) and
    `block_unknown_no_material_lineage: bool = True` (fail-closed on Blockscout-empty lineage).
  - `PonsLaunchFilterEngine._apply_provenance_gates()` rejects launches with
    `reason="deployer_wallet_too_fresh"` when the resolved wallet age is below the floor,
    and rejects with `reason="no_material_lineage_blocked"` when lineage produces no
    ancestor evidence and `block_unknown_no_material_lineage` is `true`.
  - `PonsLaunchFilterEngine._reject_feeder_syndicate_if_needed()` additionally checks
    the direct funder's `inbound_transfer_count` and `distinct_funder_count` against the
    existing configured thresholds, rejecting with `reason="feeder_syndicate_detected"` and
    blacklisting the funder when either threshold is exceeded.
  - `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, and
    `_unknown_lineage_block_flag()` in `PonsLaunchFilterEngine` are updated to branch
    distinctly on `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` versus other unknown reasons,
    using `block_unknown_no_material_lineage` for the former and the existing
    `block_unknown_unresolved` for the latter.
  - `config/pons/pons.yaml` is updated with `deployer_min_age_required_s: 300` and
    `block_unknown_no_material_lineage: true`.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`
    exit `0`.

---

## 2) Objective and Context

### Background

A forensic investigation of Robinhood Chain rug events on `2026-07-31` revealed two structural gaps in the Pons launch filter that allowed freshly-deployed deployer wallets to pass admission without any resistance from the lineage and age gates.

The investigation examined the following confirmed rug tokens and their deployer wallet ages at launch time, derived from `pons_creator_funding_edges` `root_first_seen_ts` in the `creator_exit_backfill` metadata and the `launched_at` timestamps in `pons_creator_launches`:

- Token `0x3999155f` (FROG): creator `0xaad00272` funded **54 seconds** before launch.
- Token `0xb42f53b3` (LONGBOW): creator `0x5cf3cbde` funded **70 seconds** before launch.

Both creator wallets were funded through a rapid multi-hop fan-out pattern: a root accumulator wallet dispersed ETH through a 2–4 hop chain of intermediate wallets, each created within seconds of each other, before reaching the creator. For FROG, the intermediate chain timestamps (`0x7be72ef7` first_seen `1785501594`, `0x4048670b` first_seen `1785501595`, creator first_seen `1785501598`) show the entire 3-hop funding chain assembled in under 4 seconds.

### Gap 1 — No minimum age floor

The existing `deployer_min_age_reject_s` field (currently `604800`, i.e. 7 days) rejects wallets _older than_ the ceiling. It is enforced in `_apply_provenance_gates()` via `age_s >= float(self._quality.deployer_min_age_reject_s)` (line ~1039 in `launch_filter.py`). There is no corresponding floor check. A creator wallet that is 54 seconds old passes this check identically to one that is 6 days old. The fix is a new `deployer_min_age_required_s` field providing a minimum age floor, checked immediately after the existing ceiling check using the same `age_s` value.

### Gap 2 — `NO_MATERIAL_LINEAGE` allowed through when `block_unknown_unresolved = false`

When Blockscout returns no transaction history for the creator wallet (because the funding transaction has not been indexed yet at admission time), `_resolve_lineage()` returns a `DeployerLineage` with no ancestors and `complete=False`. This triggers `unknown_lineage_reason = UNKNOWN_REASON_NO_MATERIAL_LINEAGE`. The existing helper `_unknown_lineage_allowed()` checks only `block_unknown_unresolved` for all non-partial reasons. Since `block_unknown_unresolved` is `false` in production config (correct — it covers infrastructure transients), the `NO_MATERIAL_LINEAGE` case is allowed through. The fix is a dedicated config field `block_unknown_no_material_lineage` that independently controls the Blockscout-returned-nothing case, leaving `block_unknown_unresolved` semantics intact.

### Gap 3 — Age check unreachable for `NO_MATERIAL_LINEAGE` wallets

Even with an age floor added, a creator wallet so fresh that Blockscout has no record of it will not have a resolvable `first_seen_ts` — `provenance` will be `None` in the `NO_MATERIAL_LINEAGE` branch, so the age check cannot fire. The two gaps must therefore be closed together: Gap 2 (fail-closed lineage) is the primary gate; Gap 1 (age floor) catches wallets where Blockscout did return data but the wallet is still young.

### Gap 4 — Intermediate fan-out wallets not checked for inbound burst

The existing feeder syndicate check in `_reject_feeder_syndicate_if_needed()` evaluates `provenance.inbound_transfer_count` and `provenance.distinct_funder_count` on the **creator wallet** only. For the FROG pattern, the creator wallet (`0xaad00272`) received only a single inbound transfer from its direct funder (`0x4048670b`) and passed the feeder check. However, the direct funder `0x4048670b` was itself funded via `0x7be72ef7`, which ran 10+ transactions within 3 minutes — a classic collector/disperser burst. The fix is to check the direct funder's provenance metrics in addition to the creator's, using the lineage ancestors that are already resolved during `_resolve_lineage()`, without making any additional Blockscout HTTP requests.

### Why this timing attack works

Robinhood Chain produces approximately 1 block per second. The Blockscout indexing lag for a freshly-submitted transaction is typically 5–30 seconds behind the chain tip. A deployer wallet funded 54 seconds before launch sits at the boundary of this window: at the time the filter calls `_resolve_lineage()` with a 4-second timeout, the funding transaction may not yet appear in Blockscout's `/v2/addresses/{addr}/transactions` endpoint, returning an empty `items` list. The deployer provenance client returns `DeployerLineage(root=DeployerProvenance(address=creator, error="no_funding_found"), ancestors=(), complete=False)`. The `record_terminal_resolution()` call writes a self-edge to `pons_creator_funding_edges`. The `unknown_lineage_reason = NO_MATERIAL_LINEAGE` path is then allowed through because `block_unknown_unresolved = false`.

---

## 3) Investigation Findings Matrix

| ID            | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Empirical Evidence                                                                                                                  | Production Implication                                                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PONS-AGE-01` | Creator `0xaad00272` (FROG, `0x3999155f`) was **54 seconds** old at launch. `creator_exit_backfill` metadata: `root_first_seen_ts=1785501598`, `launched_at=2026-07-31T12:40:52Z` (unix `1785501652`); delta = 54s. No floor gate existed.                                                                                                                                                                                                                                                                                                                                                                                    | `pons_creator_funding_edges` backfill metadata, `pons_creator_launches.launched_at`                                                 | Add `deployer_min_age_required_s` floor; reject with `reason="deployer_wallet_too_fresh"` when `age_s < floor`                                                            |
| `PONS-AGE-02` | Creator `0x5cf3cbde` (LONGBOW, `0xb42f53b3`) was **70 seconds** old at launch. `root_first_seen_ts=1785501254`, `launched_at=2026-07-31T12:35:24Z` (unix `1785501324`); delta = 70s. Backfill found funder `0xaf0d0e59` but the full root `0x78c41320` was never traced (absent from graph).                                                                                                                                                                                                                                                                                                                                  | `pons_creator_funding_edges` backfill metadata                                                                                      | Age floor of 300s catches both; `block_unknown_no_material_lineage=true` closes the Blockscout-lag race                                                                   |
| `PONS-AGE-03` | At admission time for both tokens, `_resolve_lineage()` returned empty ancestry — Blockscout had not indexed the funding tx. `terminal_resolution` self-edge recorded at the same timestamp as `creator_exit_backfill`. `pons_creator_risk_snapshots` showed `status=unknown` for both creators at `source_updated_at` matching launch time; snapshot was promoted to `blacklisted` only after the dump (FROG at `12:45:16Z`, LONGBOW at `12:38:57Z` — both after the `12:35:34Z` and `12:41:03Z` exits).                                                                                                                     | `pons_creator_risk_snapshots.source_updated_at` vs `pons_trade_outcomes.closed_at`                                                  | `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` path must be fail-closed via `block_unknown_no_material_lineage=true`                                                                |
| `PONS-AGE-04` | FROG funding chain: root `0xaf237aa6` → `0x0333b40f` (first_seen `1785501385`, 267s before launch) → `0x7be72ef7` (first_seen `1785501594`, 58s before launch) → `0x4048670b` (first_seen `1785501595`, 57s before launch) → creator `0xaad00272` (first_seen `1785501598`, 54s before launch). Entire 3-hop chain assembled in under 4 seconds. Root `0xaf237aa6` is absent from `pons_creator_risk_snapshots` entirely.                                                                                                                                                                                                     | `pons_creator_funding_edges` backfill `ancestors` JSON, `pons_creator_risk_snapshots` absence                                       | Direct-funder burst check on lineage ancestors catches collector/disperser wallets                                                                                        |
| `PONS-AGE-05` | `block_unknown_unresolved = false` in `config/pons/pons.yaml` is correct for its stated purpose: covering Blockscout **timeout** and graph-write **failure** paths, which are infrastructure transients where fail-open is appropriate. The DB evidence shows 1,787 `terminal_resolution` + `status=unknown` creators on Jul 31, **all with no fingerprint and no trade** — they were blocked by earlier gates (tier, supply, decode). Flipping `block_unknown_unresolved` would block those too, adding no rug protection.                                                                                                   | 1,787-row count from `pons_creator_funding_edges` + `pons_creator_risk_snapshots` + `pons_launch_fingerprints` join on Jul 31       | Introduce separate `block_unknown_no_material_lineage` field; leave `block_unknown_unresolved` semantics and value unchanged                                              |
| `PONS-AGE-06` | Direct funder `0x4048670b` of FROG creator received only 1 inbound transfer (from `0x7be72ef7`), so the creator-level feeder check did not trigger. However `0x7be72ef7` ran 10+ transactions in ~3 minutes — a burst pattern matching `max_deployer_inbound_transfers`. The existing `all_funders` tuple on the creator's `DeployerProvenance` contains `0x4048670b`; lineage ancestors are already resolved in `_resolve_lineage()`. Checking the direct funder's provenance using the existing `_resolve_provenance()` call (which is already made inside the deadline) catches this without any additional HTTP requests. | `pons_creator_funding_edges` metadata, `DeployerProvenance.all_funders`, `_reject_feeder_syndicate_if_needed` in `launch_filter.py` | Add direct-funder burst check in `_reject_feeder_syndicate_if_needed()` using `_resolve_provenance()` on the creator's direct funder, within the existing deadline budget |
| `PONS-AGE-07` | 10 traded tokens on Jul 31 had `terminal_resolution` + `status=unknown` at admission; **0 were dump_watch exits**, 4 had `max_hold_timeout` at `+0.41%` average. Enabling fail-closed on `NO_MATERIAL_LINEAGE` would block these 4 at a cost of +0.41% average foregone. All tokens with creator wallet age < 100s that were dumped (Roscoe -37.5%, Brisa -20.4%, FROG +2.9%, LONGBOW -2%) had fresh wallets that were either unindexed or trivially traceable to rapid fan-out chains.                                                                                                                                       | `pons_trade_outcomes` join with `pons_creator_funding_edges` and `pons_creator_risk_snapshots` on Jul 31                            | `deployer_min_age_required_s = 300` and `block_unknown_no_material_lineage = true` closes the attack surface with acceptable opportunity cost                             |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`: contains `deployer_min_age_reject_s`, `block_unknown_unresolved`, `allow_unknown_partial_lineage`, `deployer_provenance_timeout_s`, `deployer_lineage_max_hops`, `max_deployer_inbound_transfers`, `max_deployer_distinct_funders`, `max_deployer_outbound_transfers`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine`: contains `_apply_provenance_gates()`, `_reject_feeder_syndicate_if_needed()`, `_resolve_lineage()`, `_resolve_provenance()`, `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, `_unknown_lineage_block_flag()`, `_unknown_lineage_allow_flag()`, `_classify_unknown_lineage_reason()`
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`: contains `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`, `UNKNOWN_REASON_PARTIAL_LINEAGE`, `PonsCreatorRiskStatus`, `mark_blacklisted()`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`: contains `resolve()`, `resolve_lineage()`, `_resolve_lineage_hop()`, `DeployerProvenance` (with `first_seen_ts`, `inbound_transfer_count`, `distinct_funder_count`, `all_funders`, `funder`), `wallet_age_s()`, `SOFT_PREFER_AGE_MIN_S`, `SOFT_PREFER_AGE_MAX_S`
- `config/pons/pons.yaml` — `pons.launch_quality` section: currently contains `deployer_min_age_reject_s: 604800`, `block_unknown_unresolved: false`, `allow_unknown_partial_lineage: true`, `deployer_provenance_timeout_s: 4.0`, `deployer_lineage_max_hops: 3`, `max_deployer_inbound_transfers: 5`, `max_deployer_distinct_funders: 3`

---

## 5) Scope Contract

### In Scope

1. Adding `deployer_min_age_required_s: int` to `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`.
2. Adding `block_unknown_no_material_lineage: bool` to `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`.
3. Updating `_apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py` to:
   - Enforce the age floor using `deployer_min_age_required_s`.
   - Enforce fail-closed lineage for `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` using `block_unknown_no_material_lineage`.
4. Updating `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, `_unknown_lineage_block_flag()`, and `_unknown_lineage_allow_flag()` in `src/degenscope_v2/pons/launch_filter.py` to branch distinctly on `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`.
5. Updating `_reject_feeder_syndicate_if_needed()` in `src/degenscope_v2/pons/launch_filter.py` to check the direct funder's provenance burst metrics.
6. Updating `config/pons/pons.yaml` with the two new fields at their production-safe defaults.
7. Running mandatory source gates.

### Out of Scope

- Modifying `block_unknown_unresolved` semantics, default, or behavior in any way.
- Modifying `allow_unknown_partial_lineage` or the `UNKNOWN_REASON_PARTIAL_LINEAGE` code path.
- Modifying `SOFT_PREFER_AGE_MIN_S`, `SOFT_PREFER_AGE_MAX_S`, or the soft-prefer quality flag logic.
- Modifying `deployer_min_age_reject_s` (ceiling) or the `deployer_wallet_age_ge_max` rejection path.
- Adding new Blockscout HTTP requests beyond the existing `_resolve_provenance()` / `_resolve_lineage()` calls.
- Modifying `PonsCreatorGraphStore`, `DeployerProvenance`, or `PonsDeployerProvenanceClient`.
- Modifying the Solana lane, ScopeDex gainer pipelines, or any non-Pons module.
- Modifying Telegram alert message templates or inline keyboards.

---

## 6) Behavior Contract

### Change 1: `deployer_min_age_required_s` — Age Floor in `PonsLaunchQualityConfig`

- **Current:** `PonsLaunchQualityConfig` contains `deployer_min_age_reject_s: int = Field(default=604_800, ge=0)`. This is the ceiling: launches are rejected when wallet age `>=` this value. There is no floor. A wallet funded 54 seconds before launch passes.
- **Required:** Add `deployer_min_age_required_s: int = Field(default=300, ge=0)` to `PonsLaunchQualityConfig`. A value of `0` disables the floor check (fail-open). The description must state clearly that this is a minimum age floor enforced in seconds: a creator wallet whose age at launch is less than this value is rejected. Default `300` (5 minutes) is calibrated against the forensic evidence: FROG creator was 54s old, LONGBOW was 70s old; 300s provides margin above the Blockscout indexing lag without blocking legitimate new wallets that have measurable on-chain history.
- **Pattern reference:** `deployer_min_age_reject_s` field definition and Pydantic v2 `Field` usage in `PonsLaunchQualityConfig` (`degenscope_v2.core.config`). The new field follows the identical Field pattern with `ge=0` and a concise description.

### Change 2: `block_unknown_no_material_lineage` — Fail-Closed Lineage in `PonsLaunchQualityConfig`

- **Current:** `block_unknown_unresolved: bool = Field(default=False)` covers all cases where bounded lineage hydration produced no material ancestor evidence, including Blockscout-returned-nothing (fresh wallet), Blockscout timeout, and graph write failure. Its description in the live code is "Block launches when bounded lineage hydration produced no material ancestor evidence, such as self-edge-only, timeout, or fetch failure." The field is `false` in production because fail-open on timeouts and infra failures is correct.
- **Required:** Add `block_unknown_no_material_lineage: bool = Field(default=True)` to `PonsLaunchQualityConfig`. This field controls exclusively the case where `unknown_lineage_reason == UNKNOWN_REASON_NO_MATERIAL_LINEAGE` — meaning Blockscout returned no transaction history for the creator wallet (fresh wallet, below indexing lag). It must default `True` (fail-closed). Update the description of `block_unknown_unresolved` to clarify that it now covers only timeout and graph-write-failure paths, not the Blockscout-empty case.
- **Pattern reference:** `block_unknown_unresolved` field definition in `PonsLaunchQualityConfig` and `allow_unknown_partial_lineage` field definition immediately adjacent. The new field follows the same Field pattern.

### Change 3: Age Floor Enforcement in `_apply_provenance_gates()`

- **Current:** In `_apply_provenance_gates()`, after `provenance.age_resolved` is confirmed true and `launch_reference_at` is confirmed non-None, `age_s = wallet_age_s(provenance.first_seen_ts, launch_reference_at)` is computed. The only age check is `if age_s >= float(self._quality.deployer_min_age_reject_s)` which rejects wallets at or above the ceiling and emits `reason="deployer_wallet_age_ge_max"`. There is no floor check.
- **Required:** Immediately after the existing ceiling check, add a floor check: when `deployer_min_age_required_s > 0` and `age_s < float(self._quality.deployer_min_age_required_s)`, return a reject decision with `reason="deployer_wallet_too_fresh"`, `detail=f"age_s={int(age_s)}"`, and flag `"deployer_wallet_too_fresh"`. Log the event using the same structured log pattern as the ceiling check (`pons_deployer_provenance_skipped` with `reason` and `token` fields).
- **Pattern reference:** The existing ceiling check block starting at `age_s >= float(self._quality.deployer_min_age_reject_s)` in `_apply_provenance_gates()` (`degenscope_v2.pons.launch_filter`). The floor check is a direct symmetric counterpart: same `age_s` variable, same `_reject_decision()` helper signature, same `_ProvenanceGateResult` wrapper.

### Change 4: Distinct `NO_MATERIAL_LINEAGE` Branching in Unknown Lineage Helpers

- **Current:** `_unknown_lineage_allowed(reason_code)` checks: if `reason_code == UNKNOWN_REASON_PARTIAL_LINEAGE`, return `bool(self._quality.allow_unknown_partial_lineage)`; otherwise return `not bool(self._quality.block_unknown_unresolved)`. The "otherwise" branch handles both `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` and any other unknown reason (timeout, graph failure) with the same `block_unknown_unresolved` flag.
- **Required:** Update `_unknown_lineage_allowed()` to add a distinct branch: when `reason_code == UNKNOWN_REASON_NO_MATERIAL_LINEAGE`, return `not bool(self._quality.block_unknown_no_material_lineage)`. The `UNKNOWN_REASON_PARTIAL_LINEAGE` branch and the fallback branch (covering timeout/graph-failure via `block_unknown_unresolved`) remain unchanged. Update `_unknown_lineage_reject_reason()` to return `"no_material_lineage_blocked"` when `reason_code == UNKNOWN_REASON_NO_MATERIAL_LINEAGE`. Update `_unknown_lineage_block_flag()` to return `"no_material_lineage_block"` for that reason. Update `_unknown_lineage_allow_flag()` to return `"no_material_lineage_allow"` for that reason. `_classify_unknown_lineage_reason()` is unchanged — it already correctly assigns `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` when `lineage is not None` but has no ancestors.
- **Pattern reference:** The four helper methods `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, `_unknown_lineage_block_flag()`, and `_unknown_lineage_allow_flag()` in `PonsLaunchFilterEngine` (`degenscope_v2.pons.launch_filter`). Each follows a simple `if/elif/else` or `if/return` structure. The new branch is additive and follows the same return-type contract.

### Change 5: Direct-Funder Burst Check in `_reject_feeder_syndicate_if_needed()`

- **Current:** `_reject_feeder_syndicate_if_needed()` evaluates `provenance.inbound_transfer_count >= self._quality.max_deployer_inbound_transfers` and `provenance.distinct_funder_count >= self._quality.max_deployer_distinct_funders` on the creator's own `provenance`. The creator wallet of FROG (`0xaad00272`) received only 1 inbound transfer from its direct funder, so this check passed even though the direct funder `0x4048670b` was itself part of a rapid fan-out chain.
- **Required:** After the existing creator-level feeder check (and only when it does not trigger a rejection), extract the direct funder address from `provenance.funder`. When a direct funder address is present, call `_resolve_provenance(funder_address, deadline_monotonic=deadline_monotonic)` — the same deadline already in scope in `_apply_provenance_gates()` must be threaded through or the remaining timeout computed via `_remaining_timeout_s()`. If the resolved funder provenance has `inbound_transfer_count >= self._quality.max_deployer_inbound_transfers` or `distinct_funder_count >= self._quality.max_deployer_distinct_funders`, reject with `reason="feeder_syndicate_detected"`, `detail` including the funder address prefix and transfer counts, and invoke `_mark_blacklisted_addresses()` on the funder address and its `all_funders`. The creator is also included in the blacklist call per the existing pattern. If `_resolve_provenance()` returns `None` or times out, fail open for this check only — do not reject on missing funder provenance.
- **Pattern reference:** The existing creator-level feeder check block in `_reject_feeder_syndicate_if_needed()` (`degenscope_v2.pons.launch_filter`), and the `_resolve_provenance()` call pattern already used in `_apply_provenance_gates()`. The `_mark_blacklisted_addresses()` helper is already defined and used in the same class. The `_remaining_timeout_s()` helper from `degenscope_v2.pons.deployer_provenance` is already imported.

**Important constraint:** The `deadline_monotonic` value is currently only in scope in `_apply_provenance_gates()`. The direct-funder burst check is in `_reject_feeder_syndicate_if_needed()`, which is called from `_apply_provenance_gates()`. The `deadline_monotonic` must be passed to `_reject_feeder_syndicate_if_needed()` as an additional parameter, or the remaining timeout computed before the call. The preferred approach is to add `deadline_monotonic: float | None = None` to the signature of `_reject_feeder_syndicate_if_needed()` to match the existing `_resolve_provenance()` and `_resolve_lineage()` signature convention.

### Change 6: `config/pons/pons.yaml` Update

- **Current:** `config/pons/pons.yaml` `pons.launch_quality` section contains `deployer_min_age_reject_s: 604800` and `block_unknown_unresolved: false` but no `deployer_min_age_required_s` or `block_unknown_no_material_lineage` keys.
- **Required:** Add `deployer_min_age_required_s: 300` and `block_unknown_no_material_lineage: true` to `pons.launch_quality` in `config/pons/pons.yaml`, placed adjacent to their semantically related counterparts: `deployer_min_age_required_s` immediately before `deployer_min_age_reject_s`, and `block_unknown_no_material_lineage` immediately before `block_unknown_unresolved`. Add concise inline YAML comments explaining each value.
- **Pattern reference:** The existing `deployer_min_age_reject_s` and `block_unknown_unresolved` entries in `config/pons/pons.yaml` `pons.launch_quality` section.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Add `deployer_min_age_required_s` and `block_unknown_no_material_lineage` to `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`. Update `block_unknown_unresolved` description to clarify narrowed scope.
3. Update `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, `_unknown_lineage_block_flag()`, and `_unknown_lineage_allow_flag()` in `src/degenscope_v2/pons/launch_filter.py` to branch on `UNKNOWN_REASON_NO_MATERIAL_LINEAGE`.
4. Add the age floor check to `_apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py`.
5. Add the `deadline_monotonic` parameter to `_reject_feeder_syndicate_if_needed()` and implement the direct-funder burst check.
6. Update `config/pons/pons.yaml` with the two new fields.
7. Run mandatory source gates: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`.

**Ordering rationale:** Config changes first so all downstream code compiles without forward references. Helper method updates before the call sites that depend on them. `pons.yaml` last so the default values are verified against the implemented fields.

---

## 8) Structured Log Events Contract

Each new rejection path must emit a structured `structlog` event at the point of rejection, following the existing pattern in `_apply_provenance_gates()` and `_reject_feeder_syndicate_if_needed()`. The required events are:

| Rejection reason                            | Log level | Event name                          | Required fields                                                                                                                  |
| ------------------------------------------- | --------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `deployer_wallet_too_fresh`                 | `info`    | `pons_deployer_age_floor_rejected`  | `token` (first 10 chars), `creator` (first 10 chars), `age_s` (int), `min_age_required_s` (int)                                  |
| `no_material_lineage_blocked`               | `info`    | `pons_lineage_no_material_blocked`  | `token` (first 10 chars), `creator` (first 10 chars)                                                                             |
| `feeder_syndicate_detected` (direct funder) | `info`    | `pons_direct_funder_burst_rejected` | `token` (first 10 chars), `creator` (first 10 chars), `funder` (first 10 chars), `inbound_count` (int), `distinct_funders` (int) |

Do not log secret values, full addresses as high-cardinality metric labels, or raw transfer payloads.

---

## 9) Mandatory Claim Verification Gate (before any code)

Before writing a single line of production code, the coding agent **must**:

1. Open and read `src/degenscope_v2/core/config.py`. Locate `PonsLaunchQualityConfig`. Confirm the exact field names, types, and positions of `deployer_min_age_reject_s`, `block_unknown_unresolved`, `allow_unknown_partial_lineage`, `deployer_provenance_timeout_s`, `deployer_lineage_max_hops`, `max_deployer_inbound_transfers`, `max_deployer_distinct_funders`. Confirm no field named `deployer_min_age_required_s` or `block_unknown_no_material_lineage` already exists.
2. Open and read `src/degenscope_v2/pons/launch_filter.py`. Locate `_apply_provenance_gates()`. Confirm the existing age ceiling check: `if age_s >= float(self._quality.deployer_min_age_reject_s)`. Confirm the variable `age_s` is in scope at that point. Confirm `_unknown_lineage_allowed()`, `_unknown_lineage_reject_reason()`, `_unknown_lineage_block_flag()`, and `_unknown_lineage_allow_flag()` exist as methods with single `reason_code: str` parameter. Confirm `_reject_feeder_syndicate_if_needed()` signature and that `deadline_monotonic` is not currently a parameter.
3. Open and read `src/degenscope_v2/pons/creator_graph.py`. Confirm the exact string values of `UNKNOWN_REASON_NO_MATERIAL_LINEAGE` and `UNKNOWN_REASON_PARTIAL_LINEAGE` constants. Confirm `mark_blacklisted()` signature.
4. Open and read `src/degenscope_v2/pons/deployer_provenance.py`. Confirm `DeployerProvenance` dataclass fields: `first_seen_ts`, `funder`, `inbound_transfer_count`, `distinct_funder_count`, `all_funders`. Confirm `wallet_age_s()` function signature. Confirm `_remaining_timeout_s()` function signature and import context.
5. Open and read `config/pons/pons.yaml`. Confirm `deployer_min_age_reject_s: 604800` and `block_unknown_unresolved: false` are present under `pons.launch_quality`. Confirm neither `deployer_min_age_required_s` nor `block_unknown_no_material_lineage` exist yet.
6. Confirm that `_remaining_timeout_s` is imported into `launch_filter.py` from `degenscope_v2.pons.deployer_provenance` (it is used in `_resolve_provenance()` and `_resolve_lineage()`). If it is defined locally or not imported, record a discrepancy.
7. For every module path, class name, function signature, and constant value named in this prompt: if the live code does not match, **do not guess**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md` with the exact mismatch, and report before editing.

---

## 10) Acceptance Evidence Contract

Task completion chat must include:

1. **Verification outcome of Mandatory Claim Verification Gate** — list each item from §9 as confirmed or flagged, with the actual line numbers where each anchor was found.
2. **Requirement traceability table** — one row per Finding ID from §3 (`PONS-AGE-01` … `PONS-AGE-07`), mapping each to the implemented change, the file and function modified, and the verification method (mypy pass, log event name, or config value).
3. **Config field summary** — the exact `PonsLaunchQualityConfig` field definitions added, with their default values and descriptions as implemented.
4. **Behavior summary for each change** — a concise statement of what was changed and what the filter now does differently for the failing cases described in §2.
5. **Source gate outcomes** — output (pass/fail) of `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`. Every pre-existing failure must be identified as pre-existing with cause; no new failures are acceptable.
6. **Risks and follow-up items** — any open questions, deferred items, or conditions where the new gates may interact unexpectedly with other filter paths (e.g. interaction between age floor and `deployer_provenance_enabled = false`).
