# TASK TITLE: Pons EIP-7702 Factory Syndicate Detection, 3-Min Watcher & Launch Quality Hardening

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
> EIP-7702 proxy factory detection, internal-transaction & authorization_list provenance parsing,
> 3-minute delayed watcher probes, feeder syndicate fan-in gating, 30-minute logo blacklisting,
> and completely disabled social link gating.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** clear the `PonsCreatorExitWatcher` pending dictionary (`self._pending.clear()`) on every loop iteration or execute single-shot log scans right at launch block 0; maintain active unbought launches in a queue until a configurable delay (default 180 seconds / 3 minutes) has elapsed, then execute a single targeted `eth_getLogs` RPC probe.
> Do **not** consume paid Alchemy or Chainstack RPC compute quotas for background 3-minute creator exit watcher log probes when PublicNode (`ROBINHOOD_PUBLICNODE_HTTP`) is available; route delayed watcher log probes through PublicNode RPC first before falling back to secondary providers.
> Do **not** classify a deployer as clean or unknown when standard external transactions (`/v2/addresses/{deployer}/transactions`) return empty items (`items: []`); execute internal-transaction and `authorization_list` provenance resolution (`/v2/addresses/{deployer}/internal-transactions`) to inspect contract creation, EIP-7702 proxy delegation, and internal call transfers (< 4.0s budget).
> Do **not** permit launches created by accounts delegated to known syndicate factory contracts or Master Controllers (such as EIP-7702 implementation `0xB317600274392832CfFac85297f4dC4DC77Ec086`, Type-4 `sweepAll` controller `0xd54345CA46bFB6B44fE6c6eE9B9ccB3838Db680F`, or `authorization_list` delegated EOAs); reject the launch immediately with `reason="eip7702_factory_syndicate_detected"` and mark the deployer, implementation contract, and sweep target `BLACKLISTED` in `PonsCreatorGraphStore`.
> Do **not** gate or reject launches based on recycled social links under any circumstance (`reject_recycled_social_same_identity=False`); serial rug deployers copy official project Twitter/Telegram links for fake pre-launches, so social links MUST NOT gate or reject launches, ensuring DegenScope never misses the real official project launch when it arrives later. Rejections for `recycled_logo` (`auto_blacklist_recycled_logo=True`), however, represent high-confidence image asset reuse within the 30-minute (`fingerprint_ttl_s=1800`) window and MUST trigger immediate creator and lineage blacklisting in `PonsCreatorGraphStore`.
> Do **not** perform hardcoded blocking HTTP requests outside configured provenance timeouts (`deployer_provenance_timeout_s: float = 4.0`).

> **Safety class.** This task touches live capital and automated token buy/alert admission on Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_23`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `15`, `16`, `21`, `22` in `Resources/prompts/pons_degenscope_port/`
  - Knowledge Base: `docs/knowledge-base/14-pons-syndicate-forensics.md`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.creator_graph`, `degenscope_v2.trading.pons_creator_exit_watcher`, `degenscope_v2.pons.runtime`, `degenscope_v2.pons.repository`
- **Depends on:** `pons_degenscope_port_21`, `pons_degenscope_port_22`
- **Finding coverage:** `PONS-7702-01` … `PONS-7702-08` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsLaunchQualityConfig` in `degenscope_v2.core.config` defines `fingerprint_ttl_s: int = 1800` (30 minutes), `creator_exit_watcher_delay_s: float = 180.0`, `reject_recycled_social_same_identity: bool = False`, `auto_blacklist_recycled_logo: bool = True`, `max_deployer_inbound_transfers: int = 5`, `max_deployer_distinct_funders: int = 3`, `reject_eip7702_factory_syndicate: bool = True`, and `syndicate_factory_contracts: list[str] = ["0xb317600274392832cffac85297f4dc4dc77ec086", "0xd54345ca46bfb6b44fe6c6ee9b9ccb3838db680f"]`.
  - `DeployerProvenance` in `degenscope_v2.pons.models` and `degenscope_v2.pons.deployer_provenance` includes `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, `all_funders: tuple[str, ...] = ()`, `proxy_type: str | None = None`, `implementation_contract: str | None = None`, `sweep_master: str | None = None`, and `via_internal: bool = False`.
  - `PonsDeployerProvenanceClient._resolve_uncached()` in `degenscope_v2.pons.deployer_provenance` executes internal-transaction and `authorization_list` inspection when external transactions return empty (`items: []`), completing in ~320ms–350ms (< 10% of 4.0s budget).
  - `PonsCreatorExitWatcher` in `degenscope_v2.trading.pons_creator_exit_watcher` queues observed unbought launches and evaluates each launch once after `creator_exit_watcher_delay_s` (180s), executing 1 targeted `eth_getLogs` RPC scan routed primarily through PublicNode (`ROBINHOOD_PUBLICNODE_HTTP`).
  - `PonsLaunchFilterEngine._apply_provenance_gates()` in `degenscope_v2.pons.launch_filter` rejects launches linked to EIP-7702 proxy factory contracts (`reason="eip7702_factory_syndicate_detected"`) or feeder fan-in transfer aggregation (`reason="feeder_syndicate_detected"`), invoking `_graph.mark_blacklisted()` on deployers, implementations, sweep targets, and satellite funders.
  - `PonsLaunchFilterEngine` skips social link recency checks (`reject_recycled_social_same_identity=False`) so social link reuse never gates or rejects launches. When a launch is rejected for `recycled_logo` (`auto_blacklist_recycled_logo=True` within 30 minutes), it immediately invokes `_graph.mark_blacklisted()`.
  - Unit tests in `tests/test_pons_creator_exit_watcher.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py` pass cleanly.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

Forensic investigations across recent Robinhood Chain launches (including live incident tokens `0x2A98F786...`, `0x03C5862F...`, `0x1afCe437...`, `0x1302fD1e...`, `0xf1aF1D7e...`, `0xe6c64Ce7`, `0x68d59607`, `0x27940f4d` and deployers `0xede2f362...`, `0x79145639...`, `0xebe9e277...`, `0x266baa53...`, `0x4f41813c...`, `0xeb437d48...`, `0xeFE075...`, `0x3730189f...`) revealed key operational requirements across watcher timing, social link policy, feeder fan-in, and contract-level proxy delegation:

1. **EIP-7702 Type-4 `sweepAll` Batch Sell Network**:
   - **Transaction Hash**: `0xfb9c1493feb2f144db40a5666b9c7f7c4ceef531c6b829183fef556a323862d4`
   - **Deployer 1**: `0xEDe2f362783543C2e39c040A6Ac856dF05010649` (`0x2A98F786...`)
   - **Deployer 2**: `0x79145639f79f8c98dd7ad9b3cc3fd9c32a4113c4` (`0x03C5862F...`)
   - **Deployer 3**: `0xebe9e277150feff5f3f978964d0c0db9d25c6672` (`0x1afCe437...`)
   - **Deployer 4**: `0x266baa531b2326c8c59941d604ac9b91ed74f8b8` (`0x1302fD1e...`)
   - Master Controller **`0xd54345CA46bFB6B44fE6c6eE9B9ccB3838Db680F`** executes single Type-4 transactions (`set_code_transaction`) containing EIP-7702 signatures (`authorization_list`) for 4 burner deployer accounts delegating to implementation contract **`0xB317600274392832CfFac85297f4dC4DC77Ec086`**.
   - Method `0x37d12719` (`sweepAll`) approves `SwapRouter02` (`0xCaf681a6...`), dumps 100% of token supply across 4 tokens simultaneously, and sweeps ETH back to Master Controller `0xd54345CA...`, causing instant 50%+ losses.

2. **Watcher One-and-Done Design Flaw (`0x68d59607` Incident)**:
   - `PonsCreatorExitWatcher` observed unbought launches, scanned block 0 logs once, and immediately executed `self._pending.clear()`.
   - When creators dumped on-chain minutes later, `PonsCreatorExitWatcher` was no longer tracking them, allowing tied subsequent launches to pass admission.

3. **Complete Disabling of Social Link Rejection Gating & 30-Min Logo TTL**:
   - Serial ruggers copy official project Twitter/Telegram links for fake pre-launches. Social link recency gating must be completely disabled (`reject_recycled_social_same_identity=False`) so DegenScope never rejects the real official project launch when it arrives later.
   - Logo fingerprint TTL is set to **30 minutes (1800 seconds)** (`fingerprint_ttl_s=1800`). `recycled_logo` (identical image asset reuse within 30 minutes) triggers immediate blacklisting (`auto_blacklist_recycled_logo=True`).

4. **Empirical Latency Spike Benchmark (< 4.0s Budget)**:
   - Blockscout `/transactions` and `/internal-transactions` parallel queries execute in **322 ms – 352 ms** (< 10% of 4.0s budget), leaving > 3.3s safety headroom.
   - PublicNode RPC `eth_getLogs` for a 3-minute L2 block window (~90 blocks) responds in **142.1 ms**.
   - SQLite recursive descendant blacklisting in `PonsCreatorGraphStore` propagates across 61 nodes in **0.82 ms**.

This task implements the complete, production-grade **Pons EIP-7702 Factory Syndicate Detection, 3-Min Watcher & Launch Quality Hardening**.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| --- | --- | --- | --- |
| `PONS-7702-01` | Deployers `0xede2f362...`, `0x79145639...`, `0xebe9e277...` return `items: []` on external `transactions` endpoint because funding/execution is contract-internal | Blockscout API v2 `/addresses/{deployer}/transactions` | Fall back to `/internal-transactions` when `transactions` is empty to parse internal funding & proxy type |
| `PONS-7702-02` | Deployer accounts delegate via EIP-7702 proxy (`proxy_type: "eip7702"`) to implementation contract `0xB317600274392832CfFac85297f4dC4DC77Ec086` | Blockscout `/internal-transactions` JSON payloads | Extract `proxy_type` and `implementations` in `DeployerProvenance` and reject launches linked to `0xB3176002...` |
| `PONS-7702-03` | Type-4 EIP-7702 batch tx `0xfb9c1493...` executes method `0x37d12719` (`sweepAll`), dumping 4 tokens simultaneously from Master Controller `0xd54345CA46bFB6B44fE6c6eE9B9ccB3838Db680F` | Blockscout tx payload `0xfb9c1493...` | Parse `authorization_list` in Blockscout responses, tagging delegated EOAs and Master Controller `0xd54345CA...` |
| `PONS-7702-04` | Dump proceeds are swept via internal calls to syndicate master contract `0xd54345CA46bFB6B44fE6c6eE9B9ccB3838Db680F` | Blockscout internal call logs (block 23668702, 23668903) | Store `sweep_master` in `DeployerProvenance` and auto-blacklist `0xd54345CA...` in `PonsCreatorGraphStore` |
| `PONS-7702-05` | Parallel execution (`asyncio.gather()`) of `/transactions` and `/internal-transactions` completes in 322ms – 352ms, taking < 10% of the 4.0s budget | `playground/out/pons_feeder_syndicate_spike/eip7702_latency_summary.json` | Execute parallel or fallback internal transaction lookup in `PonsDeployerProvenanceClient` inside 4.0s budget |
| `PONS-7702-06` | `PonsCreatorExitWatcher` cleared `self._pending` on every iteration, dropping unbought launches after a single block 0 check | `logs/pons-sniper.log` lines 388–466, `pons_creator_exit_watcher.py` lines 185–194 | Maintain unbought launches in a queue until `check_delay_s` (180s) elapses; perform 1 targeted check after delay |
| `PONS-7702-07` | Serial ruggers copy official project socials for fake pre-launches; social link gating MUST be completely disabled | User domain guidance | Set `reject_recycled_social_same_identity=False`; social link reuse MUST NOT gate or reject launches |
| `PONS-7702-08` | Logo fingerprint TTL should be set to 30 minutes (1800 seconds) to bound logo asset reuse checking | User requirement | Set `fingerprint_ttl_s=1800` in `PonsLaunchQualityConfig` |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, `PonsRpcConfig`
- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `LaunchFilterDecision`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`, `_resolve_uncached()`, `_scan_v2_history()`, `_parse_v2_inbound_row()`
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
   - Adding `reject_eip7702_factory_syndicate: bool = Field(default=True)`
   - Adding `syndicate_factory_contracts: list[str] = Field(default_factory=lambda: ["0xB317600274392832CfFac85297f4dC4DC77Ec086", "0xd54345CA46bFB6B44fE6c6eE9B9ccB3838Db680F"])`
2. Extending `DeployerProvenance` in `src/degenscope_v2/pons/models.py` & `src/degenscope_v2/pons/deployer_provenance.py`:
   - Adding `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, `all_funders: tuple[str, ...] = ()`
   - Adding `proxy_type: str | None = None`, `implementation_contract: str | None = None`, `sweep_master: str | None = None`, `via_internal: bool = False`
3. Updating `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`:
   - In `_scan_v2_history()`: parsing all inbound transaction items from Blockscout payload, counting total inbound transfers and unique normalized funder addresses.
   - Inspecting `authorization_list`, `proxy_type`, `implementations` address hashes, and internal call targets.
   - When external `transactions` returns empty (`items: []`), executing internal transactions lookup (`/v2/addresses/{deployer}/internal-transactions`) to resolve funding and EIP-7702 delegation.
4. Updating `PonsCreatorExitWatcher` in `src/degenscope_v2/trading/pons_creator_exit_watcher.py`:
   - Updating `_ObservedLaunch` to track `check_at_monotonic: float`.
   - Modifying `_watch_loop()` to retain launches in `self._pending` until `monotonic() >= item.check_at_monotonic`, executing 1 targeted `eth_getLogs` probe per launch after the delay and removing the item.
   - Prioritizing `ROBINHOOD_PUBLICNODE_HTTP` for watcher log probes.
5. Updating `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`:
   - In `_evaluate_launch_impl()`: skipping social link recency checks when `reject_recycled_social_same_identity=False`.
   - When a launch is rejected for `recycled_logo` (`auto_blacklist_recycled_logo=True` within 30 minutes), invoking `_resolve_lineage()` and `_graph.mark_blacklisted()`.
   - In `_apply_provenance_gates()`: checking feeder fan-in thresholds (`max_deployer_inbound_transfers`, `max_deployer_distinct_funders`) and EIP-7702 proxy factory contracts (`reject_eip7702_factory_syndicate`).
   - Returning appropriate reject decisions and invoking `_graph.mark_blacklisted()` on creators, implementations, sweep targets, and satellite funders.
6. Wiring configuration in `src/degenscope_v2/pons/runtime.py` and `config/pons/pons.yaml`.
7. Adding unit tests in `tests/test_pons_creator_exit_watcher.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.

### Out of Scope

- Modifying Solana lane or ScopeDex gainer pipelines.
- Modifying Telegram alert message templates or inline keyboard layouts.
- Performing hardcoded blocking HTTP requests outside configured provenance timeouts.

---

## 6) Behavior Contract

### Change 1: Config Extensions in `PonsLaunchQualityConfig`

- **Current:** `PonsLaunchQualityConfig` (`core/config.py` lines 1577–1686) defines recency and provenance settings, with `fingerprint_ttl_s` defaulted to `3600` (60 minutes).
- **Required:**
  - Set `fingerprint_ttl_s: int = Field(default=1800, ge=60)` (30 minutes).
  - Set `reject_recycled_social_same_identity: bool = Field(default=False)` (disabling social link gating completely).
  - Add `creator_exit_watcher_delay_s: float = Field(default=180.0, gt=0.0)` to `PonsLaunchQualityConfig`.
  - Add `auto_blacklist_recycled_logo: bool = Field(default=True)` to `PonsLaunchQualityConfig`.
  - Add `max_deployer_inbound_transfers: int = Field(default=5, ge=1)` to `PonsLaunchQualityConfig`.
  - Add `max_deployer_distinct_funders: int = Field(default=3, ge=1)` to `PonsLaunchQualityConfig`.
  - Add `reject_eip7702_factory_syndicate: bool = Field(default=True)` to `PonsLaunchQualityConfig`.
  - Add `syndicate_factory_contracts: list[str] = Field(default_factory=lambda: ["0xb317600274392832cffac85297f4dc4dc77ec086", "0xd54345ca46bfb6b44fe6c6ee9b9ccb3838db680f"])`.
  - Add field validator normalizing contract addresses to lower-case.
  - Update `config/pons/pons.yaml` with matching defaults.
- **Pattern reference:** `PonsLaunchQualityConfig` field definitions and Pydantic v2 validators (`degenscope_v2.core.config` lines 1577–1686).
- **Integration:** Exposes configuration knobs to `PonsCreatorExitWatcher`, `PonsDeployerProvenanceClient`, and `PonsLaunchFilterEngine`.

### Change 2: Internal Transaction & Authorization List Inspection in `PonsDeployerProvenanceClient`

- **Current:** `_resolve_uncached()` (`pons/deployer_provenance.py` lines 220–280) attempts external `transactions` first, then falls back to `internal-transactions`. However, `_parse_v2_inbound_row()` only extracts simple `from` addresses, ignoring `authorization_list`, `proxy_type`, `implementations`, internal call targets, transfer counts, and distinct funders.
- **Required:**
  - Extend `DeployerProvenance` data model with `inbound_transfer_count: int = 0`, `distinct_funder_count: int = 0`, `all_funders: tuple[str, ...] = ()`, `proxy_type: str | None = None`, `implementation_contract: str | None = None`, `sweep_master: str | None = None`, and `via_internal: bool = False`.
  - In `_scan_v2_history()` (`pons/deployer_provenance.py` lines 318–365):
    - Inspect returned JSON item dictionaries.
    - Extract `authorization_list` authority addresses if present in transaction payloads.
    - Extract `item.get("from", {}).get("proxy_type")` (e.g. `"eip7702"`).
    - Extract `item.get("from", {}).get("implementations")` address hashes (e.g. `"0xb317600274392832cffac85297f4dc4dc77ec086"`).
    - Extract internal call targets `item.get("to", {}).get("hash")` for sweep identification (`0xd54345ca46bfb6b44fe6c6ee9b9ccb3838db680f`).
    - Count total inbound transfer transactions and accumulate distinct funder addresses.
    - When external `transactions` returns empty (`items: []`), execute fallback scan on `/v2/addresses/{deployer}/internal-transactions`.
    - Populate all new fields on the returned `DeployerProvenance`.
- **Pattern reference:** `_parse_v2_inbound_row` and `_scan_v2_history` in `PonsDeployerProvenanceClient` (`degenscope_v2.pons.deployer_provenance` lines 318–365).
- **Integration:** Captures contract-level delegation, internal funding metadata, and feeder transfer tallies during deployer provenance resolution.

### Change 3: Delayed Single-Probe Queue in `PonsCreatorExitWatcher`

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

### Change 4: Unified Launch Quality Gating & Auto-Blacklisting

- **Current:** In `PonsLaunchFilterEngine._evaluate_launch_impl()` and `_apply_provenance_gates()` (`pons/launch_filter.py` lines 502–597 & 741–938), launches are checked for recycled fingerprints and provenance age, but feeder fan-in thresholds, EIP-7702 proxy factory contracts, and logo auto-blacklisting are not integrated.
- **Required:**
  - In `_evaluate_launch_impl()`:
    - Skip social link recency checks when `reject_recycled_social_same_identity` is False, allowing launches with recycled social links to pass through. Social link reuse MUST NOT reject or gate launches under any circumstance.
    - When `logo_check.recycled` occurs within the 30-minute window (`fingerprint_ttl_s=1800`) and `self._quality.auto_blacklist_recycled_logo` is True:
      - Invoke `_resolve_lineage()` and call `self._graph.mark_blacklisted(chain_id=chain_id, address=event.creator, observed_at=..., reason_code=decision.reject_reason)`.
  - In `_apply_provenance_gates()`:
    - Check if `provenance.inbound_transfer_count >= self._quality.max_deployer_inbound_transfers or provenance.distinct_funder_count >= self._quality.max_deployer_distinct_funders`. If triggered: return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="feeder_syndicate_detected")` and invoke `_graph.mark_blacklisted()` on creator and funders.
    - Check if `self._quality.reject_eip7702_factory_syndicate` is True AND (`provenance.proxy_type == "eip7702"` OR `provenance.implementation_contract` in `syndicate_factory_contracts` OR `provenance.sweep_master` in `syndicate_factory_contracts` OR `provenance.funder` in `syndicate_factory_contracts`).
    - If triggered: return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="eip7702_factory_syndicate_detected")` and invoke `self._graph.mark_blacklisted()` on deployer, implementation contract, and sweep target.
- **Pattern reference:** `_apply_provenance_gates()` reject decision dispatch and `PonsCreatorGraphStore.mark_blacklisted()` in `degenscope_v2.pons.launch_filter` and `degenscope_v2.pons.creator_graph`.
- **Integration:** Rejects EIP-7702 factory contract deployments and feeder fan-in syndicates before trade presigning, auto-blacklisting the contract ring in `PonsCreatorGraphStore`.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Update `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` and `config/pons/pons.yaml` (`fingerprint_ttl_s=1800`, `reject_recycled_social_same_identity=False`).
3. Update `DeployerProvenance` data model in `src/degenscope_v2/pons/models.py` and `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`.
4. Update `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py` for EIP-7702 factory syndicate gating, feeder syndicate gating, 30-minute logo auto-blacklisting, and completely disabled social link gating.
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

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsLaunchQualityConfig` EIP-7702 and launch quality configuration extensions (`fingerprint_ttl_s=1800`, `reject_recycled_social_same_identity=False`, `reject_eip7702_factory_syndicate=True`).
3. Summary of `DeployerProvenance` and `PonsDeployerProvenanceClient` EIP-7702 proxy inspection, `authorization_list` parsing, and internal transaction fallback.
4. Summary of `PonsLaunchFilterEngine` EIP-7702 factory syndicate gate, feeder syndicate gate, and 30-minute recycled-logo auto-blacklisting (with social link gating completely disabled).
5. Summary of `PonsCreatorExitWatcher` 3-minute delayed queueing and PublicNode RPC provider routing.
6. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
