# TASK TITLE: Pons Lineage Upstream Blacklisting, CEX Router Boundary Protection & Unconditional EIP-7702 Rejection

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
> upstream lineage blacklisting on creator dumps, CEX / Bridge deposit router boundary protection,
> CEX terminal node lineage completion, unconditional EIP-7702 proxy structure rejection, and
> concurrent multi-hop Blockscout provenance resolution.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** blacklist shared Centralized Exchange (CEX) or Bridge Deposit Routers (such as relayer `0xadA5bb90d0de0bD1b6F3938708F49295A8D1F7CB` with nonce > 500,000 or high transaction count) when propagating dump-watch blacklisting up a creator's lineage; upstream blacklisting MUST propagate to private funder EOAs but MUST stop at CEX/Bridge boundaries to prevent false-positive rejections for future legitimate CEX users.
> Do **not** treat a lineage as incomplete (`complete=False` / `partial_lineage_unresolved`) when funding terminates cleanly at a recognized CEX / Bridge deposit router; classify CEX/Bridge routers as valid Terminal Root Nodes and mark the lineage `complete=True`.
> Do **not** allow any launch utilizing an EIP-7702 proxy delegation structure (`proxy_type="eip7702"` or detected implementation contract) on a creator or funder node under any circumstance when `reject_eip7702_factory_syndicate=True`; reject the launch unconditionally with `reason="eip7702_proxy_detected"` and auto-blacklist the deployer, implementation, and funder ring in `PonsCreatorGraphStore`.
> Do **not** execute multi-hop lineage queries strictly serially when resolving deployer provenance; utilize configured Blockscout concurrency limits (`DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8`, `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16`) to execute multi-hop lineage resolution within the 7.0-second gate budget.

> **Safety class.** This task touches live capital and automated token buy/alert admission on Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_27`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `15`, `16`, `21`, `22`, `23`, `25` in `Resources/prompts/pons_degenscope_port/`
  - Knowledge Base: `docs/knowledge-base/14-pons-syndicate-forensics.md`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.creator_graph`, `degenscope_v2.trading.pons_dump_watch`, `degenscope_v2.pons.runtime`, `degenscope_v2.pons.repository`
- **Depends on:** `pons_degenscope_port_23`, `pons_degenscope_port_25`
- **Finding coverage:** `PONS-LINEAGE-01` … `PONS-LINEAGE-11` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsDumpWatch` in `degenscope_v2.trading.pons_dump_watch` captures full lineage addresses from `PonsLaunchFilterEngine` / `PersistenceStore` and invokes `mark_blacklisted()` on the creator AND upstream private funder EOAs.
  - `PonsCreatorGraphStore` in `degenscope_v2.pons.creator_graph` filters blacklisting targets against a CEX / Bridge safety check (high nonce > 100, high transfer count > 20, or presence in `KNOWN_CEX_BRIDGES`), stopping upward propagation at CEX / Bridge boundaries.
  - `PonsDeployerProvenanceClient` in `degenscope_v2.pons.deployer_provenance` identifies CEX / Bridge router nodes as Terminal Root Nodes (`root_type: cex_bridge_terminal`), setting `complete: True` on the `DeployerLineage` when funding terminates at a CEX.
  - `PonsLaunchFilterEngine._apply_provenance_gates()` in `degenscope_v2.pons.launch_filter` unconditionally rejects any launch containing `proxy_type: "eip7702"` or an EIP-7702 implementation contract (`reason="eip7702_proxy_detected"`), invoking `_graph.mark_blacklisted()` on the ring.
  - `PonsDeployerProvenanceClient.resolve_lineage()` pre-fetches multi-hop lineage queries concurrently within the 7.0-second gate budget using `DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8` and `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16`.
  - Unit tests in `tests/test_pons_dump_watch.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py` pass cleanly.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

Forensic investigations across recent Robinhood Chain token alerts and dumps (including live tokens `0xbA10e95` TITMA, `0x4b6683a6`, `0x6a61c578` CLIPOKE, and `0x0b19e53d` FUN) revealed four critical architectural defects in the provenance and graph blacklisting engine:

1. **Defect 1: Upstream Funder Escape Vulnerability (`0x6a61c578` CLIPOKE Incident)**:
   - Creator `0x4d6035eb` launched `0x6a61c578` after receiving `0.9423 ETH` from rug funder `0xE37e2a0733ce73aB00EA02eD3eE7f27A2B4d1E8c`.
   - When `0xE37e2a07`'s prior token dumped, `pons_dump_watch` blacklisted ONLY the direct creator address of that prior token. It did NOT blacklist `0xE37e2a07` (the upstream funder).
   - When `0x4d6035eb` launched `0x6a61c578`, `creator_graph.get_risk("0xE37e2a07")` returned `blacklisted: false`, allowing the launch to pass filter gates.

2. **Defect 2: Danger of Naive Upstream Blacklisting (`0x0b19e53d` FUN Incident)**:
   - Creator `0x4eF7E4C8...` of dumped token `0x0b19e53d` received `0.06771 ETH` from `0xadA5bb90d0de0bD1b6F3938708F49295A8D1F7CB`.
   - `0xadA5bb90...` is a shared CEX / Bridge Deposit Router with a transaction nonce of **`557,782`** funding thousands of independent users across Robinhood Chain.
   - Naively blacklisting all upstream addresses would mark `0xadA5bb90...` as blacklisted, causing FALSE-POSITIVE REJECTIONS for every future legitimate CEX user. Upstream blacklisting MUST be guarded by CEX / Bridge boundary protection.

3. **Defect 3: CEX Terminal Nodes Misclassified as Incomplete Lineages**:
   - When a 2-hop lineage scan reaches a CEX router like `0xadA5bb90...`, there is no further upstream EOA funder.
   - The provenance engine currently treats `next_address = None` at a CEX as `complete: false` (`partial_lineage_unresolved`).
   - CEX deposit routers are legitimate terminal funding nodes; they must be classified as Terminal Root Nodes with `complete: true`.

4. **Defect 4: Conditional EIP-7702 Filter Gap**:
   - `reject_eip7702_factory_syndicate` currently checks if an EIP-7702 implementation address is *already* blacklisted in `PonsCreatorGraphStore`.
   - Fresh EIP-7702 proxy structures (`proxy_type: "eip7702"`) deployed by syndicates were not rejected unconditionally unless pre-seeded in config lists. EIP-7702 proxy delegation must trigger unconditional rejection when enabled.

This task implements the complete production-ready fixes for these four defects, plus two additional defects (Defects 5 and 6) discovered during forensic investigation of the `0x91108fa3` incident.

5. **Defect 5: `mark_blacklisted` skipped when dump fires on zero balance**:
   - `_fire_dump()` in `pons_dump_watch.py` (lines 357–365) checks `balance <= 0` and exits early via `close_position()` WITHOUT invoking `mark_blacklisted()`. If a position was never opened (buy failed, dry-run only, or position already flat), the creator is NEVER blacklisted even though dump signals were detected. This silently drops the blacklisting of `0x1fa0ee95` when CANDLE's dump was detected.

6. **Defect 6: `_scan_v2_history()` fetches rich tx data for hop addresses but never detects prior PonsLaunchFactory calls**:
   - `PonsDeployerProvenanceClient._scan_v2_history()` iterates every transaction for each hop address fetched from Blockscout. Each item contains `to` (the contract called), including calls to `PonsLaunchFactory` (`0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`, method `launchToken`). The scan currently uses this data only to extract inbound funders, DEX router initiators, EIP-7702 proxy type, and sweep masters. It **never checks whether the hop address itself has called PonsLaunchFactory** — i.e., is a prior serial Pons token creator. Serial creators who have launched and dumped prior tokens (but whose blacklisting was missed due to Defect 5 or a system restart) are therefore invisible to the lineage gate.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| --- | --- | --- | --- |
| `PONS-LINEAGE-01` | Dump watch blacklists only direct creator EOAs, leaving upstream funder EOAs clean in `PonsCreatorGraphStore` | Dump logs for `0x6a61c578` (funded by rugger `0xE37e2a07`) | `pons_dump_watch` must propagate blacklisting to creator AND upstream private funder EOAs |
| `PONS-LINEAGE-02` | CEX deposit router `0xadA5bb90...` has nonce > 500,000; naively blacklisting it would block all future CEX users | Blockscout API v2 payload for `0xadA5bb90...` on token `0x0b19e53d` | Upstream blacklisting must stop at CEX/Bridge boundaries (nonce > 100, transfer count > 20, or registry match) |
| `PONS-LINEAGE-03` | Lineages terminating at a CEX router are marked `complete: false`, triggering `partial_lineage_unresolved` | `logs/pons.log` line 7110 (`ancestors_count: 1`, `complete: false`) | Classify CEX deposit routers as Terminal Root Nodes and set `complete: true` in `DeployerLineage` |
| `PONS-LINEAGE-04` | EIP-7702 proxy structures (`proxy_type: "eip7702"`) pass admission if implementation contract is not yet blacklisted | `launch_filter.py` lines 1353–1409 | Unconditionally reject any launch with `proxy_type: "eip7702"` or implementation contract when `reject_eip7702_factory_syndicate=True` |
| `PONS-LINEAGE-05` | Serial multi-hop queries hit 7.0s timeout limit when Blockscout latency spikes | `logs/pons.log` line 2864 | Parallelize multi-hop queries in `resolve_lineage` using `DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8` |
| `PONS-LINEAGE-06` | Rank 1 buys executed by trader `0x2677a4` were confirmed as our own bot trading wallet executing automated dump watch exits | `logs/trading.log` line 476, DexScreener screenshot `0xbA10e95` | Verification proof: bot buy execution and rank 1 placement function correctly |
| `PONS-LINEAGE-07` | `PonsCreatorGraphStore.mark_blacklisted()` accepts optional address lists and updates local SQLite storage | `creator_graph.py` lines 238–281 | Pass lineage funder lists into `mark_blacklisted()` with CEX filter guards |
| `PONS-LINEAGE-08` | `KNOWN_CEX_BRIDGES` registry provides static fallback for common exchange and bridge relayer routers | Blockscout tags for Relay, Hop, Stargate, and major CEX deposit contracts | Maintain static `KNOWN_CEX_BRIDGES` set alongside dynamic nonce/transfer count heuristics |
| `PONS-LINEAGE-09` | Token `0x91108fa3` deployer `0x50ab1007` was funded by rugger `0x1fa0ee95`, passing admission under `partial_lineage_unresolved` | `logs/pons.log` lines 37–95 (00:07:46Z incident) | Confirms Defect 1 & 3: upstream funder `0x1fa0ee95` was not blacklisted on previous dump, allowing `0x91108fa3` to pass |
| `PONS-LINEAGE-10` | `_fire_dump()` skips `mark_blacklisted()` when `balance <= 0` (lines 357–365 of `pons_dump_watch.py`): the creator and lineage addresses are never written as BLACKLISTED when the position was flat at dump time | Code review: `pons_dump_watch.py` lines 356–365; confirmed path exits via `close_position()` without calling `_graph.mark_blacklisted()` | `mark_blacklisted()` must be called on creator AND lineage addresses unconditionally when a dump signal fires, regardless of vault balance |
| `PONS-LINEAGE-11` | `_scan_v2_history()` fetches every transaction for each hop address from Blockscout but never checks if any `to` field equals `PonsLaunchFactory` (`0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`); serial creators re-using the same funder wallet are invisible to the lineage gate when their prior blacklisting was missed | Code review: `deployer_provenance.py` lines 420–573; zero references to `PonsLaunchFactory` address or `launchToken` selector exist in the file | When any transaction in a hop address's history calls `PonsLaunchFactory.launchToken`, tag the hop as `prior_pons_creator: True`; in `_apply_provenance_gates()` or `_reject_feeder_syndicate_if_needed()`, treat any hop address flagged as `prior_pons_creator` as an unconditional rejection trigger (same as a BLACKLISTED ancestor) and immediately invoke `mark_blacklisted()` on that address and all its downstream descendants in the current lineage |


---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`
- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `DeployerLineage`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`, `resolve_lineage()`, `_scan_v2_history()`, `KNOWN_DEX_ROUTERS`
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`, `mark_blacklisted()`, `_compute_snapshot()`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._apply_provenance_gates()`, `_reject_feeder_syndicate_if_needed()`
- `src/degenscope_v2/trading/pons_dump_watch.py` — `PonsDumpWatch._fire_dump()`
- `src/degenscope_v2/pons/runtime.py` — Pons sniper lifecycle initialization and event wiring
- `config/pons/pons.yaml` — Launch quality configuration overlay

---

## 5) Scope Contract

### In Scope

1. Updating `PonsDumpWatch` in `src/degenscope_v2/trading/pons_dump_watch.py`:
   - Storing resolved `lineage_addresses` from launch filter outcome in position tracking state.
   - On dump execution (`_fire_dump()`), invoking `_graph.mark_blacklisted()` on the creator AND all recorded upstream private funder addresses.
2. Updating `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py`:
   - Adding CEX / Bridge boundary guard helper (`_is_cex_or_bridge_node()`) checking nonce threshold (> 100), transfer count threshold (> 20), and `KNOWN_CEX_BRIDGES` set.
   - Filtering address lists in `mark_blacklisted()` to omit CEX / Bridge router addresses from blacklisting.
3. Updating `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`:
   - Adding `KNOWN_CEX_BRIDGES` constant set containing known Robinhood Chain exchange deposit and bridge relayer routers.
   - Updating `resolve_lineage()`: when a hop funder matches `_is_cex_or_bridge_node()`, tag the node as a Terminal Root Node (`root_type: cex_bridge_terminal`) and return `complete: True` on `DeployerLineage`.
   - Parallelizing multi-hop lineage queries using `DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8` and `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16`.
4. Updating `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`:
   - In `_apply_provenance_gates()`: when `reject_eip7702_factory_syndicate` is True, unconditionally rejecting any launch where `provenance.proxy_type == "eip7702"` or an EIP-7702 implementation contract is detected (`reason="eip7702_proxy_detected"`).
   - Auto-blacklisting the creator, implementation contract, and funder ring in `PonsCreatorGraphStore` (with CEX boundary protection).
5. Updating configuration models in `src/degenscope_v2/core/config.py` and `config/pons/pons.yaml`.
6. Adding comprehensive unit tests in `tests/test_pons_dump_watch.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.

### Out of Scope

- Modifying Solana lane or ScopeDex gainer pipelines.
- Modifying Telegram alert message templates or inline keyboard layouts.
- Blacklisting shared CEX or Bridge routers.

---

## 6) Behavior Contract

### Change 1: Upstream Lineage Blacklisting on Dump Watch — Including Zero-Balance Path

- **Current:** `_fire_dump()` in `pons_dump_watch.py` calls `self._graph.mark_blacklisted()` on the creator AND lineage addresses (lines 416–431) — but ONLY when `balance > 0` and the dump trade succeeds. When `balance <= 0` (lines 357–365), the code calls `close_position()` and returns `True` WITHOUT calling `mark_blacklisted()`. The creator and all lineage funder addresses are therefore never written as BLACKLISTED in `pons_creator_risk_snapshots` when the position was already flat.
- **Required:**
  - Restructure `_fire_dump()` so that `mark_blacklisted(addresses=(fill.creator, *lineage_addresses), reason_code="creator_dump_watch")` is called unconditionally when a dump signal fires and the exit lock is claimed — regardless of whether `balance > 0` or `balance <= 0`. The blacklisting represents observed malicious intent (dump signal detected), not just a successful exit trade. Apply CEX boundary protection (Change 2) to the address list in both code paths.
  - Continue tracking `lineage_addresses: tuple[str, ...]` in `_WatchState` when a position is opened, populated from the `lineage_addresses` argument passed to `arm()`.
- **Pattern reference:** `PonsDumpWatch._fire_dump()` lines 344–480 and `PonsCreatorGraphStore.mark_blacklisted()` (`degenscope_v2.trading.pons_dump_watch` & `degenscope_v2.pons.creator_graph`).
- **Integration:** Ensures upstream funder EOAs are BLACKLISTED even when the buy never completed or position was flat, closing the silent-miss path that left `0x1fa0ee95` unblacklisted after CANDLE dumped.

### Change 2: CEX / Bridge Boundary Protection in `PonsCreatorGraphStore`

- **Current:** `mark_blacklisted()` in `creator_graph.py` blacklists any address passed in `addresses` without checking if the target is a shared exchange or bridge relayer.
- **Required:**
  - Define `KNOWN_CEX_BRIDGES` set containing known bridge depositories (e.g. `0x4cD00E387622C35bDDB9b4c962C136462338BC31`, `0xadA5bb90d0de0bD1b6F3938708F49295A8D1F7CB`).
  - Implement `_is_cex_or_bridge_node(address)` checking:
    1. Address presence in `KNOWN_CEX_BRIDGES`.
    2. Wallet nonce > 100 or total transfer count > 20.
  - In `mark_blacklisted()`: filter `addresses` through `_is_cex_or_bridge_node()`, skipping any address identified as a CEX or Bridge router. Log an informational event (`pons_cex_blacklisting_skipped`) when a CEX router is omitted.
- **Pattern reference:** Address normalization and risk snapshot calculation in `PonsCreatorGraphStore` (`degenscope_v2.pons.creator_graph`).
- **Integration:** Prevents shared CEX deposit routers from being blacklisted, preserving clean admission for future legitimate CEX users.

### Change 3: CEX Terminal Root Node Classification in `DeployerProvenance`

- **Current:** In `resolve_lineage()` (`pons/deployer_provenance.py`), when a hop funder has no further upstream EOA funder (`next_address is None`), the lineage is returned with `complete = False` (`partial_lineage_unresolved`).
- **Required:**
  - When a hop funder address matches `_is_cex_or_bridge_node(funder)` or has a clean terminal CEX receipt, classify the node as a Terminal Root Node (`root_type: "cex_bridge_terminal"`).
  - When a lineage terminates at a CEX Terminal Root Node, set `complete = True` on `DeployerLineage`.
- **Pattern reference:** `DeployerLineage` construction and `_scan_v2_history()` in `PonsDeployerProvenanceClient` (`degenscope_v2.pons.deployer_provenance`).
- **Integration:** Resolves valid 2-hop CEX-funded lineages as complete, eliminating false `partial_lineage_unresolved` classifications.

### Change 4: Unconditional EIP-7702 Proxy Structure Rejection

- **Current:** `_apply_provenance_gates()` in `launch_filter.py` checks EIP-7702 implementation contracts against existing blacklists in `PonsCreatorGraphStore`. Fresh un-blacklisted EIP-7702 proxy contracts are not rejected unconditionally.
- **Required:**
  - When `reject_eip7702_factory_syndicate` is True:
    - Inspect `provenance.proxy_type` and `provenance.implementation_contract`.
    - If `proxy_type == "eip7702"` OR `implementation_contract` is present, immediately return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="eip7702_proxy_detected")`.
    - Invoke `_graph.mark_blacklisted()` on the deployer, implementation contract, and funder (with CEX boundary protection).
- **Pattern reference:** `_apply_provenance_gates()` reject decision dispatch in `PonsLaunchFilterEngine` (`degenscope_v2.pons.launch_filter`).
- **Integration:** Blocks all EIP-7702 proxy delegation structures unconditionally, stopping syndicate obfuscation at the gate.

### Change 5: Concurrent Multi-Hop Lineage Resolution

- **Current:** `resolve_lineage()` iterates through hops serially, executing network requests one by one.
- **Required:**
  - Pre-fetch candidate funder histories concurrently using `asyncio.gather()` up to `DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8` and `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16`.
  - Ensure all multi-hop resolution completes strictly within `deployer_provenance_timeout_s: float = 7.0`.
- **Pattern reference:** `_ensure_client()` semaphore control in `PonsDeployerProvenanceClient` (`degenscope_v2.pons.deployer_provenance`).
- **Integration:** Prevents network latency spikes from causing gate timeouts.

### Change 6: Prior PonsLaunchFactory Call Detection in Hop Address History

- **Current:** `_scan_v2_history()` (`deployer_provenance.py` lines 420–573) processes every transaction in a hop address's Blockscout history. The `to` field of each transaction (the contract called) is present in every item but is never examined for `PonsLaunchFactory` calls. A serial creator who funded a new wallet from a prior deployer wallet passes the lineage scan invisibly.
- **Required:**
  - Define `PONS_LAUNCH_FACTORY_ADDRESS = "0xa5aab3f0c6eeadf30ef1d3eb997108e976351feb"` (checksum-lowercased) as a constant in `deployer_provenance.py` alongside `KNOWN_DEX_ROUTERS`.
  - In `_scan_v2_history()`: for each transaction item, extract the `to` address. If `to == PONS_LAUNCH_FACTORY_ADDRESS`, set a `prior_pons_creator: bool = True` flag on the `_TransferTally` (or equivalent return structure).
  - Extend `DeployerProvenance` in `models.py` with a `prior_pons_creator: bool = False` field. Populate it from `_scan_v2_history()` via `resolve()` → `_resolve_uncached()` for each hop.
  - In `resolve_lineage()`: after resolving each ancestor hop, check `ancestor.prior_pons_creator`. If `True`, treat the ancestor as an unconditional rejection trigger — equivalent in severity to finding a BLACKLISTED ancestor in the graph. Return the lineage with a `prior_pons_creator_detected: bool = True` flag on `DeployerLineage`.
  - In `PonsLaunchFilterEngine._apply_provenance_gates()` (`launch_filter.py`): after `record_lineage()` / `get_risk()`, check `lineage.prior_pons_creator_detected`. If `True`, invoke `mark_blacklisted()` on the flagged hop address AND the creator, then return a rejection with `reason="prior_pons_creator_detected"`.
  - The same check must apply when resolving the root (`lineage.root.prior_pons_creator`) — i.e., the creator itself called PonsLaunchFactory before.
- **CEX boundary:** apply the same CEX/Bridge boundary guard from Change 2 when calling `mark_blacklisted()` on prior-creator hop addresses.
- **Pattern reference:** `_scan_v2_history()` DEX router detection pattern (lines 474–517) is the exact established pattern to follow — check the `to` field of outbound transactions for a specific contract address, set a flag on the tally, and surface it on `DeployerProvenance`. `DeployerProvenance.prior_pons_creator` follows the same model as `via_dex_router` and `proxy_type`.
- **Integration:** Closes the serial-creator detection gap: any address in the funding lineage that has previously called `PonsLaunchFactory.launchToken` is treated as a prior rug creator and unconditionally rejected, regardless of whether their prior token's dump was ever processed by `pons_dump_watch`.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Update `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py` to add CEX/Bridge boundary protection (`_is_cex_or_bridge_node()`).
3. Update `PonsDumpWatch` in `src/degenscope_v2/trading/pons_dump_watch.py` to propagate `mark_blacklisted()` unconditionally on any dump signal (including zero-balance path).
4. Update `DeployerProvenance` in `src/degenscope_v2/pons/models.py` to add `prior_pons_creator: bool = False` and `DeployerLineage` to add `prior_pons_creator_detected: bool = False`.
5. Update `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`: add `PONS_LAUNCH_FACTORY_ADDRESS` constant; detect `to == PONS_LAUNCH_FACTORY_ADDRESS` in `_scan_v2_history()`; propagate `prior_pons_creator` via `DeployerProvenance`; surface it in `resolve_lineage()` as `DeployerLineage.prior_pons_creator_detected`; add CEX Terminal Root Node classification; add concurrent multi-hop pre-fetching.
6. Update `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`: unconditional EIP-7702 proxy rejection; check `lineage.prior_pons_creator_detected` and `lineage.root.prior_pons_creator` for immediate rejection with `reason="prior_pons_creator_detected"` and `mark_blacklisted()` on the flagged address and creator.
7. Update configuration models in `src/degenscope_v2/core/config.py` and `config/pons/pons.yaml`.
8. Add unit tests in `tests/test_pons_dump_watch.py`, `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.
9. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm `PonsDumpWatch._fire_dump()` in `src/degenscope_v2/trading/pons_dump_watch.py` lines 370–395.
3. Confirm `PonsCreatorGraphStore.mark_blacklisted()` in `src/degenscope_v2/pons/creator_graph.py` lines 238–281.
4. Confirm `DeployerLineage` and `resolve_lineage()` in `src/degenscope_v2/pons/deployer_provenance.py` lines 646–699.
5. Confirm `PonsLaunchFilterEngine._apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py` lines 1353–1409.
6. Verify that no claimed module path, class name, or function signature has changed.
7. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report the discrepancy before editing.

---

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsDumpWatch` zero-balance path fix: `mark_blacklisted()` now called unconditionally on dump signal regardless of vault balance.
3. Summary of `PonsCreatorGraphStore` CEX/Bridge boundary protection in `mark_blacklisted()`.
4. Summary of `PonsDeployerProvenanceClient`: `PONS_LAUNCH_FACTORY_ADDRESS` detection in `_scan_v2_history()`; `DeployerProvenance.prior_pons_creator` flag; `DeployerLineage.prior_pons_creator_detected` propagation; CEX Terminal Root Node classification; concurrent multi-hop pre-fetching.
5. Summary of `PonsLaunchFilterEngine`: `prior_pons_creator_detected` rejection path (`reason="prior_pons_creator_detected"`); unconditional EIP-7702 proxy structure rejection (`reason="eip7702_proxy_detected"`).
6. DB verification query results confirming whether `0x1fa0ee95` appears in `pons_creator_launches` and `pons_creator_risk_snapshots`, to identify whether Defect 5 (zero-balance missed blacklisting) was the specific path that failed for the `0x91108fa3` incident.
7. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
