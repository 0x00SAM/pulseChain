# TASK TITLE: Pons Creator Exit Watcher Delayed Probing, 30-Min Recycled-Logo Auto-Blacklisting & Feeder Syndicate Hardening

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior empirical investigation
> of live DegenScope modules; you must still **re-verify** each claim before editing (see Mandatory
> Claim Verification Gate). **Fail closed:** if any Codebase Anchor, schema uniqueness rule,
> or filter contract does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language for in-scope behavior — wire **complete** production-ready
> creator exit watcher delayed probes, 30-minute recycled-logo auto-blacklisting, disabled social link gating,
> and zero-overhead feeder syndicate detection.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** clear the `PonsCreatorExitWatcher` pending dictionary (`self._pending.clear()`) on every loop iteration or execute single-shot log scans right at launch block 0; maintain active unbought launches in a queue until a configurable delay (default 180 seconds / 3 minutes) has elapsed, then execute a single targeted `eth_getLogs` RPC probe.
> Do **not** consume paid Alchemy or Chainstack RPC compute quotas for background 3-minute creator exit watcher log probes when PublicNode (`ROBINHOOD_PUBLICNODE_HTTP`) is available; route delayed watcher log probes through PublicNode RPC first before falling back to secondary providers.
> Do **not** introduce additional HTTP requests or external API calls during pre-trade launch quality evaluation; tally inbound transfer count (`inbound_transfer_count`) and distinct satellite funder count (`distinct_funder_count`) directly from the items in the single existing Blockscout transactions API response payload during deployer provenance resolution (< 4.0s budget).
> Do **not** gate or reject launches based on recycled social links under any circumstance (`reject_recycled_social_same_identity=False`); serial rug deployers copy official project Twitter/Telegram links for fake pre-launches, so social links MUST NOT gate or reject launches, ensuring DegenScope never misses the real official project launch when it arrives later. Rejections for `recycled_logo` (`auto_blacklist_recycled_logo=True`), however, represent high-confidence image asset reuse within the 30-minute (`fingerprint_ttl_s=1800`) window and MUST trigger immediate creator and lineage blacklisting in `PonsCreatorGraphStore`.

> **Safety class.** This task touches live capital and automated token buy/alert admission on Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_22`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `15`, `16`, `19`, `20`, `21` in `Resources/prompts/pons_degenscope_port/`
  - Knowledge Base: `docs/knowledge-base/14-pons-syndicate-forensics.md`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.creator_graph`, `degenscope_v2.trading.pons_creator_exit_watcher`, `degenscope_v2.pons.runtime`
- **Depends on:** `pons_degenscope_port_15`, `pons_degenscope_port_16`, `pons_degenscope_port_21`
- **Finding coverage:** `PONS-EXIT-01` … `PONS-EXIT-07` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsLaunchQualityConfig` in `degenscope_v2.core.config` contains `fingerprint_ttl_s: int = 1800` (30 minutes), `creator_exit_watcher_delay_s: float = 180.0`, `reject_recycled_social_same_identity: bool = False`, `auto_blacklist_recycled_logo: bool = True`, `max_deployer_inbound_transfers: int = 5`, and `max_deployer_distinct_funders: int = 3`.
  - `PonsCreatorExitWatcher` in `degenscope_v2.trading.pons_creator_exit_watcher` queues observed unbought launches and evaluates each launch once after `creator_exit_watcher_delay_s` (180s), executing 1 targeted `eth_getLogs` RPC scan routed primarily through PublicNode (`ROBINHOOD_PUBLICNODE_HTTP`).
  - `DeployerProvenance` in `degenscope_v2.pons.deployer_provenance` includes `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, and `all_funders: tuple[str, ...] = ()`, populated zero-overhead from the existing Blockscout transactions API response payload.
  - `PonsLaunchFilterEngine._apply_provenance_gates()` in `degenscope_v2.pons.launch_filter` rejects launches with `reason="feeder_syndicate_detected"` when `inbound_transfer_count >= 5` or `distinct_funder_count >= 3`, automatically invoking `mark_blacklisted()` on the creator and all identified funders.
  - `PonsLaunchFilterEngine` skips social link recency gating (`reject_recycled_social_same_identity=False`) so social link reuse does not gate or reject launches. When a launch is rejected for `recycled_logo` (`auto_blacklist_recycled_logo=True` within the 30-minute window), it immediately invokes `_graph.mark_blacklisted()`.
  - Unit tests in `tests/test_pons_creator_exit_watcher.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py` pass cleanly.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

A thorough empirical forensic investigation across recent Robinhood Chain launches (including live incident tokens `0xe6c64Ce7`, `0x68d59607`, `0x27940f4d`, `0xe4ECff43`, `0x6D6cBF5c` and deployers `0xeb437d48`, `0xeFE075`, `0x3730189f`, `0x626bB3e8`) revealed key operational gaps in creator risk learning, launch quality gating, and social link protection:

1. **Watcher One-and-Done Design Flaw (`0x68d59607` Incident)**:
   - When token `0x27940f4d` launched at `20:44:05Z`, DegenScope skipped buying it (`reason=recent_prior_launch`). `PonsCreatorExitWatcher` observed the launch, queried `eth_getLogs` for block 0 (where creator `0x3730189f` had not transferred/approved tokens yet), and immediately executed `self._pending.clear()`.
   - Token `0x27940f4d` was dropped from memory and never polled again. When creator `0x3730189f` dumped on-chain minutes later, `PonsCreatorExitWatcher` was no longer tracking it.
   - Consequently, `0x3730189f` remained `UNKNOWN` in `pons_creator_risk_snapshots`. When tied launch `0x68d59607` occurred at `20:46:09Z`, it passed admission gates and was bought by DegenScope, resulting in an immediate creator dump loss at `20:46:28Z`.

2. **Complete Disabling of Social Link Rejection Gating & 30-Min Logo TTL**:
   - Serial rug deployers frequently identify upcoming, un-launched projects on social media and deploy a fake token using the official project's Twitter or Telegram link, hoping buyers will mistake it for the official release.
   - If DegenScope gates or rejects launches based on `recycled_social_link`, the actual official project deployment arriving minutes or hours later would be false-positive blocked!
   - Therefore, social link rejection gating must be completely disabled (`reject_recycled_social_same_identity=False`). Logo fingerprint recency window is set to **30 minutes (1800 seconds)** (`fingerprint_ttl_s=1800`). `recycled_logo` (identical image asset reuse within 30 minutes) represents automated scam deployment and triggers immediate blacklisting (`auto_blacklist_recycled_logo=True`).

3. **Feeder Syndicate Fan-In Pattern (`0xeb437d48` & `0xeFE075` Analysis)**:
   - Live Blockscout v2 API probing revealed that serial rug deployers (e.g. `0xeb437d48...` for `0xe4ECff43...` and `0xeFE075...` for `0x6D6cBF5c...`) receive simultaneous ETH transfers from 10+ satellite/feeder wallets to aggregate initial deployment capital right before launch.
   - Deployers `0xeB437D48...` and `0xeFE075...` linked directly back to **Syndicate Master Funder `0x9B783847D47a11c97a87B86C8064ef0936BB4A16`** (2.55 ETH).
   - Provenance RTT was measured at **308 ms – 312 ms** (well under the 4.0s budget), and tallying inbound transfers adds **0.0 ms** extra network delay because all transaction items are already returned in the single Blockscout HTTP call.

4. **PublicNode & SQLite Benchmark Results**:
   - PublicNode RPC `eth_getLogs` for a 3-minute L2 block window (~90 blocks) responded in **142.1 ms**, proving free PublicNode endpoints can handle delayed watcher probes without spending paid Alchemy/Chainstack quotas.
   - SQLite recursive descendant blacklisting in `PonsCreatorGraphStore` propagated across a 61-node graph (1 Master + 10 Intermediaries + 50 Deployers) in **0.82 ms** (well under the 5.0ms budget).

This task implements the complete, production-grade **Pons Creator Exit Watcher Delayed Probing, 30-Min Recycled-Logo Auto-Blacklisting & Feeder Syndicate Hardening**.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| --- | --- | --- | --- |
| `PONS-EXIT-01` | `PonsCreatorExitWatcher` cleared `self._pending` on every iteration, dropping unbought launches after a single block 0 check and missing subsequent creator dumps | `logs/pons-sniper.log` lines 388–466, `pons_creator_exit_watcher.py` lines 185–194 | Maintain unbought launches in a queue until `check_delay_s` (180s) elapses; perform 1 targeted check after delay |
| `PONS-EXIT-02` | Polling `eth_getLogs` continuously wastes RPC quotas; single-probe check after 3 minutes (180s) captures the creator exit window while conserving quota | `playground/out/pons_feeder_syndicate_spike/summary.json` | Add `creator_exit_watcher_delay_s: float = 180.0` to config and execute 1 probe after 180s |
| `PONS-EXIT-03` | PublicNode RPC (`ROBINHOOD_PUBLICNODE_HTTP`) handles 3-minute `eth_getLogs` probes in 142.1 ms (free tier) | `playground/out/pons_feeder_syndicate_spike/remaining_probes_summary.json` | Route delayed watcher log probes through PublicNode RPC first before falling back to secondary providers |
| `PONS-EXIT-04` | Rejection for `recycled_logo` represents high-confidence image asset reuse; creator & lineage should be blacklisted immediately | `launch_filter.py` lines 541–556 | Invoke `mark_blacklisted()` immediately on `recycled_logo` rejection when `auto_blacklist_recycled_logo=True` |
| `PONS-EXIT-05` | Serial ruggers copy official project socials for fake pre-launches; social link gating MUST be completely disabled to prevent false-positive blocks on official team launches | User domain guidance | Set `reject_recycled_social_same_identity=False`; social link reuse MUST NOT gate or reject launches |
| `PONS-EXIT-06` | Logo fingerprint TTL should be reduced to 30 minutes (1800 seconds) to bound logo asset reuse checking | User requirement | Set `fingerprint_ttl_s=1800` in `PonsLaunchQualityConfig` |
| `PONS-EXIT-07` | Serial rug deployers (`0xeb437d48...`) aggregate capital via 5+ inbound satellite feeder transfers; single Blockscout API payload already contains all inbound transfers | `playground/out/pons_feeder_syndicate_spike/funding_wallets_detail.json` | Tally `inbound_transfer_count` and `distinct_funder_count` in `DeployerProvenance` zero-overhead (< 4.0s budget) |
| `PONS-EXIT-08` | Deployers `0xeB437D48...` and `0xeFE075...` link to Master Funder `0x9B783847...`; SQLite recursive descendant blacklisting propagates across 61 nodes in 0.82 ms | `playground/out/pons_feeder_syndicate_spike/remaining_probes_summary.json` | Reject launches with `reason="feeder_syndicate_detected"` when `inbound_transfer_count >= 5` or `distinct_funder_count >= 3`, blacklisting creator & funders |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, `PonsRpcConfig`
- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `LaunchFilterDecision`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`, `_scan_v2_history()`, `_parse_v2_inbound_row()`
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`, `mark_blacklisted()`, `_compute_snapshot()`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._evaluate_launch_impl()`, `_apply_provenance_gates()`
- `src/degenscope_v2/trading/pons_creator_exit_watcher.py` — `PonsCreatorExitWatcher`, `_watch_loop()`, `_process_observed_launch()`
- `src/degenscope_v2/pons/runtime.py` — Pons sniper lifecycle initialization and event wiring
- `config/pons/pons.yaml` — Launch quality configuration overlay

---

## 5) Scope Contract

### In Scope

1. Updating `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`:
   - Setting `fingerprint_ttl_s: int = Field(default=1800, ge=60)` (30 minutes)
   - Adding `creator_exit_watcher_delay_s: float = Field(default=180.0, gt=0.0)`
   - Setting `reject_recycled_social_same_identity: bool = Field(default=False)` (disabling social link gating completely)
   - Adding `auto_blacklist_recycled_logo: bool = Field(default=True)`
   - Adding `max_deployer_inbound_transfers: int = Field(default=5, ge=1)`
   - Adding `max_deployer_distinct_funders: int = Field(default=3, ge=1)`
2. Updating `PonsCreatorExitWatcher` in `src/degenscope_v2/trading/pons_creator_exit_watcher.py`:
   - Modifying `_ObservedLaunch` data structure to track `check_at_monotonic: float`.
   - Updating `observe_launch()` to compute `check_at_monotonic = monotonic() + check_delay_s`.
   - Modifying `_watch_loop()` to retain launches in `self._pending` until `monotonic() >= item.check_at_monotonic`, executing 1 targeted `eth_getLogs` probe per launch after the delay and removing the item.
   - Configuring RPC provider selection to prioritize `ROBINHOOD_PUBLICNODE_HTTP` for watcher log probes.
3. Updating `DeployerProvenance` and `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`:
   - Adding `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, and `all_funders: tuple[str, ...] = ()` to `DeployerProvenance`.
   - Modifying `_scan_v2_history()` to parse all inbound transaction items from the existing Blockscout payload, counting total inbound transfers and unique normalized funder addresses.
4. Updating `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`:
   - In `_evaluate_launch_impl()`: skipping social link recency checks when `reject_recycled_social_same_identity=False` so social link reuse never gates or rejects launches.
   - When a launch is rejected for `recycled_logo` (`auto_blacklist_recycled_logo=True` within the 30-minute window), invoking `_resolve_lineage()` and `_graph.mark_blacklisted()`.
   - In `_apply_provenance_gates()`: checking `provenance.inbound_transfer_count >= max_deployer_inbound_transfers` or `provenance.distinct_funder_count >= max_deployer_distinct_funders`.
   - Returning `_reject_decision(buy_allowed=False, alert_allowed=False, reason="feeder_syndicate_detected")` and invoking `_graph.mark_blacklisted()` on the creator and all identified funders.
5. Wiring configuration in `src/degenscope_v2/pons/runtime.py` and `config/pons/pons.yaml`.
6. Adding unit tests in `tests/test_pons_creator_exit_watcher.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.

### Out of Scope

- Modifying Solana lane or ScopeDex gainer pipelines.
- Modifying Telegram alert message templates or inline keyboard layouts.
- Performing hardcoded blocking HTTP requests outside configured provenance and watcher timeouts.

---

## 6) Behavior Contract

### Change 1: Launch Quality Config Extensions in `PonsLaunchQualityConfig`

- **Current:** `PonsLaunchQualityConfig` (`core/config.py` lines 1577–1686) defines recency and provenance settings, with `fingerprint_ttl_s` defaulted to `3600` (60 minutes).
- **Required:**
  - Set `fingerprint_ttl_s: int = Field(default=1800, ge=60)` (30 minutes).
  - Set `reject_recycled_social_same_identity: bool = Field(default=False)` (disabling social link gating completely).
  - Add `creator_exit_watcher_delay_s: float = Field(default=180.0, gt=0.0)` to `PonsLaunchQualityConfig`.
  - Add `auto_blacklist_recycled_logo: bool = Field(default=True)` to `PonsLaunchQualityConfig`.
  - Add `max_deployer_inbound_transfers: int = Field(default=5, ge=1)` to `PonsLaunchQualityConfig`.
  - Add `max_deployer_distinct_funders: int = Field(default=3, ge=1)` to `PonsLaunchQualityConfig`.
  - Update `config/pons/pons.yaml` with matching defaults.
- **Pattern reference:** `PonsLaunchQualityConfig` field definitions and Pydantic v2 validators (`degenscope_v2.core.config` lines 1577–1686).
- **Integration:** Exposes configuration knobs to `PonsCreatorExitWatcher`, `PonsDeployerProvenanceClient`, and `PonsLaunchFilterEngine`.

### Change 2: Delayed Single-Probe Queue in `PonsCreatorExitWatcher`

- **Current:** In `_watch_loop()` (`pons_creator_exit_watcher.py` lines 185–194), `_drain_pending()` extracts all items from `self._pending` and calls `self._pending.clear()` on every loop iteration, executing a single instant log check at launch time and permanently discarding unbought tokens.
- **Required:**
  - Update `_ObservedLaunch` dataclass to include `check_at_monotonic: float`.
  - In `observe_launch()`, accept `check_delay_s: float = 180.0` and set `check_at_monotonic = time.monotonic() + check_delay_s`.
  - Update `_watch_loop()` so it does **not** clear `self._pending`. Instead, inspect `self._pending` values and select items where `time.monotonic() >= item.check_at_monotonic`.
  - For each ready item: execute `_process_observed_launch(item)` once, then remove `item.token` from `self._pending`.
  - Prune any stale items exceeding max TTL (e.g. 600s).
  - Configure log provider selection to query `ROBINHOOD_PUBLICNODE_HTTP` first for `eth_getLogs` probes.
- **Pattern reference:** Timer and cooldown queue management in `PonsDumpWatch` (`degenscope_v2.trading.pons_dump_watch`) and `PonsManualTradingEngine` (`degenscope_v2.trading.pons_manual_trading`).
- **Integration:** Ensures unbought launches are evaluated for creator exits 3 minutes after launch (capturing actual dump timing) while conserving RPC compute quotas.

### Change 3: Zero-Overhead Feeder Transfer Tallying in `PonsDeployerProvenanceClient`

- **Current:** `DeployerProvenance` (`pons/models.py` & `pons/deployer_provenance.py`) tracks `first_seen_ts`, `funder`, `fund_value_wei`, `fund_via`, and `tx_hash`. `_scan_v2_history()` iterates Blockscout `items` to find the oldest activity and candidate funding tx, but does not count total inbound transfers or collect all unique funder addresses.
- **Required:**
  - Extend `DeployerProvenance` data model with `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, and `all_funders: tuple[str, ...] = ()`.
  - In `_scan_v2_history()` (`pons/deployer_provenance.py` lines 318–365):
    - Iterate over `items` in the returned JSON payload.
    - For every item where `to` matches `addr` and `value > 0`: extract `from` address, normalize via `normalize_funder_address()`, and accumulate into a `distinct_funders` set and `inbound_count` counter.
    - Populate `inbound_transfer_count`, `distinct_funder_count`, and `all_funders` on the returned `DeployerProvenance`.
  - Maintain the existing `< 4.0s` timeout budget and single HTTP GET request structure.
- **Pattern reference:** `_parse_v2_inbound_row` and `_scan_v2_history` in `PonsDeployerProvenanceClient` (`degenscope_v2.pons.deployer_provenance` lines 318–365).
- **Integration:** Provides feeder syndicate transfer metrics to `PonsLaunchFilterEngine` with zero additional network requests.

### Change 4: Feeder Syndicate Filter & 30-Min Recycled-Logo Auto-Blacklisting (Social Link Gating Disabled)

- **Current:** In `PonsLaunchFilterEngine._evaluate_launch_impl()` and `_apply_provenance_gates()` (`pons/launch_filter.py` lines 502–597 & 741–938), launches are checked for recycled fingerprints and provenance age, but feeder fan-in thresholds are not checked, and recycled logo rejections do not trigger graph blacklisting.
- **Required:**
  - In `_evaluate_launch_impl()`:
    - Skip social link recency checks when `reject_recycled_social_same_identity` is False, allowing launches with recycled social links to pass through. Social link reuse MUST NOT reject or gate launches under any circumstance.
    - When `logo_check.recycled` occurs within the 30-minute window (`fingerprint_ttl_s=1800`) and `self._quality.auto_blacklist_recycled_logo` is True:
      - Invoke `_resolve_lineage()` and call `self._graph.mark_blacklisted(chain_id=chain_id, address=event.creator, observed_at=..., reason_code=decision.reject_reason)`.
  - In `_apply_provenance_gates()`:
    - Check `if provenance.inbound_transfer_count >= self._quality.max_deployer_inbound_transfers or provenance.distinct_funder_count >= self._quality.max_deployer_distinct_funders:`.
    - If triggered: return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="feeder_syndicate_detected", detail=f"inbound_txs={provenance.inbound_transfer_count},funders={provenance.distinct_funder_count}")`.
    - Invoke `self._graph.mark_blacklisted()` on `event.creator` and all addresses in `provenance.all_funders`.
- **Pattern reference:** `_apply_provenance_gates()` reject decision dispatch and `PonsCreatorGraphStore.mark_blacklisted()` in `degenscope_v2.pons.launch_filter` and `degenscope_v2.pons.creator_graph`.
- **Integration:** Blocks feeder syndicate deployments during admission, autonomously blacklists logo spam creators within 30 minutes, and ensures social links NEVER gate or block launches.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Update `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` and `config/pons/pons.yaml` (`fingerprint_ttl_s=1800`, `reject_recycled_social_same_identity=False`).
3. Update `DeployerProvenance` data model in `src/degenscope_v2/pons/models.py` and `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`.
4. Update `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py` for feeder syndicate gating, 30-minute logo auto-blacklisting, and completely disabled social link gating.
5. Update `PonsCreatorExitWatcher` in `src/degenscope_v2/trading/pons_creator_exit_watcher.py` for 3-minute delayed queueing and PublicNode RPC selection.
6. Wire configuration parameters in `src/degenscope_v2/pons/runtime.py`.
7. Add unit tests in `tests/test_pons_creator_exit_watcher.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.
8. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` lines 1577–1686.
3. Confirm `PonsCreatorExitWatcher._watch_loop()` and `_drain_pending()` in `src/degenscope_v2/trading/pons_creator_exit_watcher.py` lines 168–210.
4. Confirm `DeployerProvenance` and `_scan_v2_history()` in `src/degenscope_v2/pons/deployer_provenance.py` lines 220–365.
5. Confirm `PonsLaunchFilterEngine._evaluate_launch_impl()` and `_apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py` lines 502–600 & 741–938.
6. Confirm `PonsCreatorGraphStore.mark_blacklisted()` in `src/degenscope_v2/pons/creator_graph.py` lines 238–281.
7. Confirm `run_pons_runtime()` wiring in `src/degenscope_v2/pons/runtime.py` lines 421–430 & 511–522.
8. Verify that no claimed module path, class name, or function signature has changed.
9. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report the discrepancy before editing.

---

## 10) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsLaunchQualityConfig` configuration extensions (`fingerprint_ttl_s=1800`, `reject_recycled_social_same_identity=False`, `auto_blacklist_recycled_logo=True`).
3. Summary of `DeployerProvenance` and `PonsDeployerProvenanceClient` zero-overhead transfer tallying.
4. Summary of `PonsLaunchFilterEngine` feeder syndicate gate and 30-minute recycled-logo auto-blacklisting (with social link gating completely disabled).
5. Summary of `PonsCreatorExitWatcher` 3-minute delayed queueing and PublicNode RPC provider routing.
6. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
