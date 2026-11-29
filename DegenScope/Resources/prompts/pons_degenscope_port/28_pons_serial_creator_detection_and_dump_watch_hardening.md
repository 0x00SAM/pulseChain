# TASK TITLE: Pons Serial Creator Detection via PonsLaunchFactory History & Dump Watch Blacklisting Hardening

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior empirical investigation
> of live DegenScope modules conducted on `2026-08-01`; you must still **re-verify** each claim
> before editing (see Mandatory Claim Verification Gate at §8). **Fail closed:** if any Codebase
> Anchor, schema uniqueness rule, or filter contract does not match live code, stop that slice,
> append a dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and
> choose the nearest proven seam instead of inventing one. No MVP, "placeholder until capable",
> "stub for future", or "defer to later prompt" language for in-scope behavior.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULES (verbatim, do not paraphrase).**
> Do **not** issue any additional Blockscout API HTTP requests, RPC calls, or database roundtrips
> during lineage resolution for `prior_pons_creator` detection. The check MUST be an in-memory
> inspection of the `items` array already fetched by `_scan_v2_history()` during standard inbound
> funding resolution within the existing 4.0–7.0 second gate budget.
> Do **not** block the hot-path evaluation thread with database graph writes or snapshot refreshes —
> background task wrapping (`track_background_task`) or non-blocking async execution MUST be used for
> persistence updates so sniping execution is never stalled by SQLite I/O.
> Do **not** reduce or bypass the configured Blockscout concurrency parameters (`DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8`,
> `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16`) or HTTP client connection pooling in `PonsDeployerProvenanceClient`.
> Do **not** detect `PonsLaunchFactory` calls by checking `pons_creator_launches` in SQLite
> during hot-path lineage resolution — the check must operate purely in-memory on the Blockscout
> transaction history already fetched by `_scan_v2_history()` for each hop address.
> Do **not** blacklist `PonsLaunchFactory` itself (`0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`)
> as a node — it is a shared factory contract used by all token creators. Only the EOA callers
> of that factory are candidates for flagging.
> Do **not** call `mark_blacklisted()` on the root creator's `PonsLaunchFactory` call (i.e.,
> the fact that the creator of the *current* token called PonsLaunchFactory is not a signal —
> every creator does this). The `prior_pons_creator` flag only applies to **ancestor hop
> addresses** (funders in the lineage), not to the root creator address being evaluated.
> Do **not** introduce a `prior_pons_creator` check on the `lineage.root` (the creator
> of the current token); only check ancestor hops.
> Do **not** call `mark_blacklisted()` with the unconditionally-rejected creator on every
> new launch event — blacklisting represents *observed malicious behavior*, not just
> being the creator of a new token. The blacklist write in `_fire_dump()` must be triggered
> by a dump signal, not by admission.
> Do **not** modify the CEX/Bridge boundary protection logic in `creator_graph.mark_blacklisted()`
> (`_is_cex_or_bridge_node()` at line 1146) or the `_is_likely_cex_bridge()` helper in
> `deployer_provenance.resolve_lineage()` (lines 669–711, 738–755) — these landed correctly
> from prompt 27 and must not be regressed.
> Do **not** modify `reject_eip7702_factory_syndicate` or `eip7702_proxy_detected` logic in
> `launch_filter.py` (lines 1350–1390) — this also landed from prompt 27.

> **Safety class.** This task touches live capital and automated token buy/alert admission on
> Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical.
> Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage
> patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_28`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `22`, `23`, `24`, `25`, `27` in `Resources/prompts/pons_degenscope_port/`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`,
    `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`,
    `degenscope_v2.pons.creator_graph`, `degenscope_v2.trading.pons_dump_watch`,
    `degenscope_v2.trading.pons_creator_exit_watcher`
  - Live config: `config/pons/pons.yaml`
  - Live database: `data/degenscope.db` (tables: `pons_creator_risk_snapshots`,
    `pons_creator_funding_edges`, `pons_creator_launches`, `pons_trade_outcomes`)
- **Depends on:** `pons_degenscope_port_25`, `pons_degenscope_port_27`
- **Finding coverage:** `PONS-SERIAL-01` … `PONS-SERIAL-06` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `_scan_v2_history()` in `PonsDeployerProvenanceClient` detects calls to
    `PonsLaunchFactory` in the outbound transaction history of each hop address and surfaces
    a `prior_pons_creator: bool` flag on `_TransferTally` and thence on `DeployerProvenance`.
  - `DeployerProvenance` in `models.py` carries `prior_pons_creator: bool = False`.
  - `DeployerLineage` in `models.py` carries `prior_pons_creator_detected: bool = False`.
  - `resolve_lineage()` checks `ancestor.prior_pons_creator` for each hop and propagates
    `prior_pons_creator_detected = True` on the returned `DeployerLineage` when any ancestor
    is a prior Pons creator.
  - `_apply_provenance_gates()` in `PonsLaunchFilterEngine` rejects any launch where
    `lineage.prior_pons_creator_detected` is `True` with `reason="prior_pons_creator_detected"`,
    calls `mark_blacklisted()` (with CEX boundary protection) on the flagged ancestor address(es)
    and the current creator, and returns immediately.
  - `_fire_dump()` in `PonsDumpWatch` calls `mark_blacklisted()` on creator AND all
    `lineage_addresses` unconditionally when a dump signal fires and the exit lock is claimed,
    regardless of vault balance — the blacklisting now happens in a shared path that executes
    before the `balance <= 0` early return and before the trade-success exit.
  - `_record_creator_exit()` in `PonsCreatorExitWatcher` calls `mark_blacklisted()` on
    creator AND resolved lineage ancestor addresses (not only the creator as it currently does).
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`
    exit `0`.

---

## 2) Objective and Context

### What Landed from Prompt 27 (Do Not Regress)

The following changes were implemented by prompt 27 and are present in the current codebase.
Verify each before editing:

- **CEX/Bridge boundary protection in `mark_blacklisted()`**: `_is_cex_or_bridge_node()` at
  `creator_graph.py` line 1146 uses a DB fan-out heuristic (> 20 distinct child addresses in
  `pons_creator_funding_edges`) to identify shared infrastructure and skip blacklisting. Called
  from `mark_blacklisted()` lines 274–289. This is the authoritative CEX guard for blacklisting.
- **CEX terminal node classification in `resolve_lineage()`**: `_is_likely_cex_bridge()` at
  `deployer_provenance.py` lines 738–755 uses `inbound_transfer_count > 100` or
  `distinct_funder_count > 20` to identify terminal CEX/Bridge nodes and set `complete = True`
  on the returned `DeployerLineage`. Called from `resolve_lineage()` lines 669–711.
- **Unconditional EIP-7702 rejection**: `_reject_feeder_syndicate_if_needed()` in
  `launch_filter.py` lines 1350–1390 unconditionally rejects any launch with
  `provenance.proxy_type == "eip7702"` or an EIP-7702 implementation contract with
  `reason="eip7702_proxy_detected"`.
- **Upstream lineage blacklisting on dump (balance > 0 path)**: `_fire_dump()` in
  `pons_dump_watch.py` lines 416–431 calls `mark_blacklisted()` on `(fill.creator, *state.lineage_addresses)`.
  The `_WatchState` dataclass at line 50 carries `lineage_addresses: tuple[str, ...]` populated
  from `arm()` at line 96.

### The Incident: Token 0x91108fa3 Passed Admission Despite Prior Rug Funder

Forensic investigation of a live `0x91108fa3` (ZOOPAY) admission failure revealed the following
chain of events, all verified from Blockscout on-chain data:

1. `0x1fa0ee95` (nonce 0) called `launchToken` on `PonsLaunchFactory`, creating "Based Candle"
   (CANDLE) token `0xC3C60a48`. This was `0x1fa0ee95`'s first-ever on-chain action.
2. `0x1fa0ee95` (nonces 1–5) executed the dump sequence for CANDLE: `approve` on the
   PonsLauncherToken, then `multicall` on SwapRouter02, then `collectFees` — a complete
   creator dump within minutes of launch.
3. `0x1fa0ee95` (nonces 6–7) then sent ETH and WETH to `0x50ab1007`, funding a fresh deployer
   wallet.
4. `0x50ab1007` launched ZOOPAY `0x91108fa3`, which was admitted by the system.

There are **two independent detection paths** that should have caught this. Both failed:

**Path 1 (DB Blacklist — Silent Miss):** When CANDLE's dump was detected by `pons_dump_watch`,
`_fire_dump()` should have called `mark_blacklisted("0x1fa0ee95")`. The system was running at
the time (the deploy script wipes logs, not the DB). The likely failure mode is that when the
dump signal fired, `balance <= 0` because the buy of CANDLE never completed or the position was
already flat. In this case, `_fire_dump()` at lines 357–365 calls `close_position()` and returns
`True` WITHOUT ever reaching the `mark_blacklisted()` call at lines 416–431. As a result,
`0x1fa0ee95` was never written to `pons_creator_risk_snapshots` as `BLACKLISTED`. When ZOOPAY
was later evaluated, `get_risk("0x1fa0ee95")` returned `None` and the funder check at
`_reject_feeder_syndicate_if_needed()` lines 1437–1447 found no blacklist record.

**Path 2 (On-Chain Serial Creator Detection — Structural Gap):** When `_resolve_lineage()` was
called for `0x50ab1007`, `_scan_v2_history()` fetched all transactions for Hop 1 address
`0x1fa0ee95` from Blockscout. The very first transaction in that history (nonce 0) was a
`launchToken` call to `PonsLaunchFactory`. However, `_scan_v2_history()` only extracts inbound
funding sources, EIP-7702 proxy metadata, sweep masters, and DEX router initiators — it never
examines whether the `to` field of any outbound transaction equals `PonsLaunchFactory`. A grep
across all 880 lines of `deployer_provenance.py` confirms zero references to the
`PonsLaunchFactory` address or its method selector. This is a structural gap that allows serial
creators to evade detection when their prior dump was missed by `pons_dump_watch` for any reason.

### Why This Matters Beyond the Single Incident

The system fetches rich Blockscout transaction history for every hop address in the lineage.
This history contains the full `to` + `from` + `method_id` for each transaction. The DEX router
tracing (from prompt 24) and EIP-7702 proxy detection (from prompt 24) already exploit this rich
data to identify specific contract interactions. Adding PonsLaunchFactory detection follows
exactly the same established pattern and closes a critical gap where any address in the funding
lineage that has ever called PonsLaunchFactory is, by definition, a serial creator who has
previously deployed a Pons token — and must be treated as high risk unconditionally, regardless
of whether their prior dump was recorded in the DB.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| --- | --- | --- | --- |
| `PONS-SERIAL-01` | `0x1fa0ee95` called `PonsLaunchFactory.launchToken` at nonce 0 and dumped CANDLE within minutes, then funded `0x50ab1007` who launched ZOOPAY | Blockscout on-chain tx history for `0x1fa0ee95`; nonce 0 is `launchToken` on `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB` | Any hop address with a PonsLaunchFactory call in its history must trigger unconditional rejection |
| `PONS-SERIAL-02` | `_fire_dump()` in `pons_dump_watch.py` only calls `mark_blacklisted()` in the `balance > 0` trade-success path (lines 416–431); the `balance <= 0` early-exit path (lines 357–365) calls `close_position()` and returns without blacklisting | Code review: `pons_dump_watch.py` lines 344–480 | `mark_blacklisted()` on creator AND `state.lineage_addresses` must execute unconditionally when a dump signal fires and the exit lock is claimed, regardless of vault balance |
| `PONS-SERIAL-03` | `_scan_v2_history()` in `deployer_provenance.py` fetches full transaction history for each hop address but never inspects the `to` field for `PonsLaunchFactory` calls | Code review: `deployer_provenance.py` lines 420–573; zero references to `PonsLaunchFactory` address | Add outbound `to`-address detection for `PONS_LAUNCH_FACTORY_ADDRESS` in `_scan_v2_history()`, following the existing DEX router tracing pattern (lines 474–517) |
| `PONS-SERIAL-04` | `DeployerProvenance` in `deployer_provenance.py` has no `prior_pons_creator` field; `DeployerLineage` has no `prior_pons_creator_detected` field | Code review: `DeployerProvenance` dataclass lines 44–74, `DeployerLineage` dataclass lines 77–83 | Extend both dataclasses with boolean flags; `DeployerProvenance.prior_pons_creator` propagated from `_TransferTally`; `DeployerLineage.prior_pons_creator_detected` set in `resolve_lineage()` |
| `PONS-SERIAL-05` | `_record_creator_exit()` in `pons_creator_exit_watcher.py` calls `mark_blacklisted()` at line 336 with only `address=creator` — the lineage ancestor addresses resolved at lines 306–328 are written to the graph edges but are not passed to `mark_blacklisted()` | Code review: `pons_creator_exit_watcher.py` lines 283–342 | `mark_blacklisted()` must receive `addresses=(creator, *ancestor_addresses)` for the lineage resolved at lines 317–335, with CEX boundary protection applied via the existing `_is_cex_or_bridge_node()` guard in `mark_blacklisted()` |
| `PONS-SERIAL-06` | `_apply_provenance_gates()` in `launch_filter.py` checks `provenance.all_funders` against `get_risk()` (lines 1437–1447) but has no check for `lineage.prior_pons_creator_detected` after `record_lineage()` / `get_risk()` | Code review: `launch_filter.py` lines 957–1022 | After `record_lineage()` succeeds and before the `unknown_lineage_reason` block (line 1013), check `lineage.prior_pons_creator_detected`; if `True`, invoke `mark_blacklisted()` and reject |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `DeployerLineage`
  *(these types are also defined in `deployer_provenance.py` as frozen dataclasses — verify
  which file is authoritative and whether `models.py` re-exports or duplicates them)*
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`,
  `_scan_v2_history()` (lines 409–573), `_TransferTally` dataclass (lines 86–97),
  `_candidate_to_provenance()` (lines 344–383), `resolve_lineage()` (lines 646–720),
  `KNOWN_DEX_ROUTERS` constant (lines 36–41)
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`,
  `mark_blacklisted()` (lines 250–327), `_is_cex_or_bridge_node()` (lines 1146–1170)
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._apply_provenance_gates()`
  (lines 893–1089), `_reject_feeder_syndicate_if_needed()` (lines 1331–1580),
  `_mark_blacklisted_addresses()` (lines 1598–1620)
- `src/degenscope_v2/trading/pons_dump_watch.py` — `PonsDumpWatch._fire_dump()` (lines 344–480),
  `_WatchState` dataclass (lines 46–53), `arm()` (lines 93–138)
- `src/degenscope_v2/trading/pons_creator_exit_watcher.py` — `PonsCreatorExitWatcher._record_creator_exit()`
  (lines 283–342)
- `config/pons/pons.yaml` — Launch quality configuration overlay (verify `reject_eip7702_factory_syndicate` is present)

---

## 5) Scope Contract

### In Scope

1. **Adding `PONS_LAUNCH_FACTORY_ADDRESS` constant** in
   `src/degenscope_v2/pons/deployer_provenance.py`, alongside `KNOWN_DEX_ROUTERS`. The value
   is the lowercase checksum address of the Robinhood Chain PonsLaunchFactory contract
   (`0xa5aab3f0c6eeadf30ef1d3eb997108e976351feb`). The agent must **verify this address from
   the live DB** (`SELECT DISTINCT token_address FROM pons_creator_launches LIMIT 1` to find a
   known Pons token, then check its creation tx on Blockscout to confirm the factory address)
   before hardcoding it. If the address cannot be verified, record the gap in the discrepancy
   log and halt this slice.

2. **Extending `_TransferTally`** in `deployer_provenance.py` with a `prior_pons_creator: bool = False`
   field. Set this flag to `True` when any outbound transaction item in `_scan_v2_history()`
   has a `to` address equal to `PONS_LAUNCH_FACTORY_ADDRESS` and the `from` address equals
   the address being scanned (i.e., the hop address itself called the factory, not a third party).

3. **Extending `DeployerProvenance`** with `prior_pons_creator: bool = False`. Populate it
   from the `_TransferTally` via `_candidate_to_provenance()` and `_activity_only_provenance()`.

4. **Extending `DeployerLineage`** with `prior_pons_creator_detected: bool = False`. Set this
   to `True` in `resolve_lineage()` when any ancestor's `DeployerProvenance.prior_pons_creator`
   is `True`. The flag propagates immediately without requiring additional hops.

5. **Updating `resolve_lineage()`** to check `ancestor.prior_pons_creator` after appending each
   ancestor to the list. When `True`, set `prior_pons_creator_detected = True` on the lineage
   being built. Do **not** stop traversal early — continue resolving remaining hops so that all
   ancestor addresses are collected for blacklisting. The `prior_pons_creator_detected` flag
   is surfaced on the returned `DeployerLineage`.

6. **Updating `_apply_provenance_gates()`** in `launch_filter.py` to check
   `lineage.prior_pons_creator_detected` after the `record_lineage()` / `get_risk()` block
   (after line 978, before the `unknown_lineage_reason` dispatch at line 1013). When `True`:
   - Collect the ancestor addresses where `prior_pons_creator` is `True` from
     `lineage.ancestors`.
   - Call `_mark_blacklisted_addresses()` on those ancestor addresses plus `event.creator`,
     with `reason_code="prior_pons_creator_detected"`. The CEX boundary guard in
     `mark_blacklisted()` applies automatically.
   - Return `_reject_decision(reason="prior_pons_creator_detected", ...)` immediately.
   - Log a structured event `pons_prior_pons_creator_rejected` with `token`, `creator`,
     and the flagged ancestor addresses.

7. **Fixing `_fire_dump()` in `pons_dump_watch.py`** to call `mark_blacklisted()` unconditionally
   when a dump signal fires and the exit lock is claimed. Currently, `mark_blacklisted()` is
   only called in the `balance > 0` trade path (lines 416–431). Restructure so that a single
   `mark_blacklisted()` call with `addresses=(fill.creator, *state.lineage_addresses)` and
   `reason_code="creator_dump_watch"` executes in a shared block that runs before both the
   `balance <= 0` early-return path and the trade-success path exit. Use `track_background_task()`
   consistent with how it is already used at lines 422–431 to avoid blocking `_fire_dump()`.

8. **Fixing `_record_creator_exit()` in `pons_creator_exit_watcher.py`** to pass ancestor
   addresses to `mark_blacklisted()`. After the lineage resolution block (lines 317–335),
   collect all ancestor addresses from `lineage.ancestors` (if `lineage is not None` and
   `lineage.ancestors` is non-empty). Call `mark_blacklisted()` with
   `addresses=(creator, *ancestor_addresses)` instead of the current `address=creator`
   (line 336–342). The existing CEX boundary protection in `mark_blacklisted()` applies
   automatically. When `lineage` is `None` or has no ancestors, the call signature falls back
   to the current `address=creator` behavior.

### Out of Scope

- Modifying `_is_cex_or_bridge_node()`, `_is_likely_cex_bridge()`, or any CEX/Bridge boundary
  logic — these landed correctly from prompt 27.
- Modifying `eip7702_proxy_detected` rejection logic — this landed correctly from prompt 27.
- Modifying Solana lane or ScopeDex gainer pipelines.
- Modifying Telegram alert templates or inline keyboard layouts.
- Any changes to `config/pons/pons.yaml` unless a new config field is required (none are
  expected for this prompt; verify before adding any).
### Performance & Concurrency Budget Contract (Hot-Path Latency Constraints)

To prevent sniping miss regressions or gate timeouts during the critical 4.0–7.0 second window following launch detection:

1. **Zero Additional Network RTTs**:
   - The `prior_pons_creator` check MUST be performed purely in-memory as an $O(1)$ string check (`to == PONS_LAUNCH_FACTORY_ADDRESS`) on transaction items retrieved during the existing `_scan_v2_history()` execution loop.
   - The check MUST NOT issue any new Blockscout REST API requests, RPC calls, or SQLite queries on the hot path.

2. **Strict Timeout & Deadline Enforcement**:
   - Provenance resolution and lineage building MUST strictly respect `deadline_monotonic` and `timeout_s` (governed by `self._quality.deployer_provenance_timeout_s`).
   - If `resolve_lineage()` reaches a deadline, it MUST exit gracefully returning `complete = False` and `error = "timeout"`, preventing latency spikes from blocking the outer sniper workflow.

3. **Non-Blocking Persistence Writes**:
   - `mark_blacklisted()` calls in `PonsDumpWatch._fire_dump()` MUST be wrapped in `track_background_task()` (or equivalent non-blocking fire-and-forget task) to prevent SQLite disk writes from delaying the exit trade or lock release.
   - Graph updates in `_apply_provenance_gates()` MUST NOT block the immediate return of `_ProvenanceGateResult`.

4. **Preserved HTTP Concurrency & Connection Pooling**:
   - Preserve `DEFAULT_BLOCKSCOUT_MAX_CONCURRENCY = 8` and `DEFAULT_BLOCKSCOUT_MAX_CONNECTIONS = 16` settings in `PonsDeployerProvenanceClient`.
   - Re-use the shared `httpx.AsyncClient` instance managed by `_ensure_client()`. Do NOT instantiate per-request HTTP clients.

---

## 6) Behavior Contract

### Change 1: `PONS_LAUNCH_FACTORY_ADDRESS` Detection in `_scan_v2_history()`

- **Current:** `_scan_v2_history()` (`deployer_provenance.py` lines 409–573) extracts inbound
  funding candidates, activity timestamps, EIP-7702 proxy metadata (from `from_obj.proxy_type`
  and `from_obj.implementations` fields), sweep masters (from `to_obj.hash`), and DEX router
  initiators. The `to` address of outbound transactions is examined only for sweep master
  extraction. No check exists for `PONS_LAUNCH_FACTORY_ADDRESS`.
- **Required:** Add detection of outbound calls to `PONS_LAUNCH_FACTORY_ADDRESS` by the
  address being scanned. For each transaction item where `from` address equals the address
  being scanned (`addr`) and `to` address (extracted via `_extract_v2_address(item.get("to"))`)
  equals `PONS_LAUNCH_FACTORY_ADDRESS`, set `prior_pons_creator = True` on the tally. This flag
  persists for the full scan regardless of how many pages are processed.
- **Pattern reference:** DEX router detection at `_scan_v2_history()` lines 474–517 is the
  exact established pattern — inspect the `from` field of each item to identify the sender,
  inspect the `to` field to identify the target contract, set a boolean flag on `_TransferTally`.
  The `prior_pons_creator` detection follows the same structure for the outbound direction.
- **Integration:** `_TransferTally.prior_pons_creator` flows through `_candidate_to_provenance()`
  and `_activity_only_provenance()` into `DeployerProvenance.prior_pons_creator`, then into
  the `resolve_lineage()` loop and `DeployerLineage.prior_pons_creator_detected`.

### Change 2: `DeployerProvenance` and `DeployerLineage` Flag Propagation

- **Current:** `DeployerProvenance` (frozen dataclass, lines 44–74) has no `prior_pons_creator`
  field. `DeployerLineage` (frozen dataclass, lines 77–83) has no `prior_pons_creator_detected`
  field.
- **Required:** Add `prior_pons_creator: bool = False` as a field on `DeployerProvenance`.
  Add `prior_pons_creator_detected: bool = False` as a field on `DeployerLineage`. Both are
  `False` by default and are set only when detection fires. Verify whether these dataclasses
  are defined in `deployer_provenance.py` or `models.py` (or both) before editing.
- **Pattern reference:** `via_dex_router: bool = False` at `DeployerProvenance` line 66 is the
  exact existing pattern for a boolean flag on the provenance dataclass. Follow the same field
  declaration and population pattern.
- **Integration:** `prior_pons_creator` on `DeployerProvenance` is set from `_TransferTally`
  in `_candidate_to_provenance()` and `_activity_only_provenance()`. `prior_pons_creator_detected`
  on `DeployerLineage` is set in `resolve_lineage()` when any ancestor's `prior_pons_creator`
  is `True`. The `lineage_metadata()` function serializes `DeployerLineage` into SQLite evidence
  — verify that adding the new field does not break the existing serialization contract.

### Change 3: `resolve_lineage()` Propagation of `prior_pons_creator_detected`

- **Current:** `resolve_lineage()` (lines 646–720) builds a list of ancestor hops. It checks
  `_is_likely_cex_bridge(ancestor)` after appending each ancestor (lines 706–711) but does
  not check `ancestor.prior_pons_creator`.
- **Required:** After `ancestors.append(ancestor)` (line 700), check `ancestor.prior_pons_creator`.
  If `True`, set a local `prior_pons_creator_detected = True` boolean. Continue the traversal
  loop normally — do not short-circuit hop resolution because all ancestor addresses are needed
  for blacklisting. Pass `prior_pons_creator_detected=prior_pons_creator_detected` when
  constructing the returned `DeployerLineage`.
- **Pattern reference:** The `stopped_early` flag pattern at lines 667–673 and 707–711 shows
  the established approach for accumulating a local boolean and threading it into the returned
  `DeployerLineage`. Follow the same local-flag accumulation pattern.
- **Integration:** `PonsLaunchFilterEngine._apply_provenance_gates()` reads
  `lineage.prior_pons_creator_detected` after `record_lineage()` to gate admission.

### Change 4: `_apply_provenance_gates()` Rejection on `prior_pons_creator_detected`

- **Current:** After `record_lineage()` / `get_risk()` (lines 957–1022), the gate checks whether
  `refreshed.status is BLACKLISTED` (via `_blacklist_reject_from_snapshot()`) and whether
  the resulting snapshot is `UNKNOWN`. There is no check for `lineage.prior_pons_creator_detected`.
- **Required:** Immediately after the `_blacklist_reject_from_snapshot()` check on `refreshed`
  succeeds without rejection (i.e., the creator is not directly blacklisted), and before the
  `unknown_lineage_reason` block at line 1013, add a check: if `lineage.prior_pons_creator_detected`
  is `True`, collect the ancestor addresses where `prior_pons_creator` is `True`, call
  `_mark_blacklisted_addresses()` on those addresses plus `event.creator` with
  `reason_code="prior_pons_creator_detected"` and `observed_at=launch_reference_at`, then return
  a `_ProvenanceGateResult(decision=_reject_decision(reason="prior_pons_creator_detected", ...))`
  immediately. Include a structured log event `pons_prior_pons_creator_rejected` with the
  `token`, `creator`, and the list of flagged ancestor addresses (truncated to 10 chars each
  for log safety).
- **Pattern reference:** The `eip7702_proxy_detected` block at `_reject_feeder_syndicate_if_needed()`
  lines 1353–1390 is the exact established pattern — detect a condition, call
  `_mark_blacklisted_addresses()`, return a `_reject_decision()` with structured detail.
  The `prior_pons_creator_detected` block in `_apply_provenance_gates()` follows the same
  pattern in the lineage gate context.
- **Integration:** `_mark_blacklisted_addresses()` at lines 1598–1620 delegates to
  `self._graph.mark_blacklisted()` which already applies `_is_cex_or_bridge_node()` — no
  additional CEX guard is needed here.

### Change 5: `_fire_dump()` Zero-Balance Blacklisting Fix

- **Current:** `_fire_dump()` in `pons_dump_watch.py` (lines 344–480) calls `mark_blacklisted()`
  on `(fill.creator, *state.lineage_addresses)` only in the `balance > 0` trade-success path
  at lines 416–431, wrapped in `track_background_task()`. When `balance <= 0` (lines 357–365),
  the code calls `close_position()` and returns `True` without ever calling `mark_blacklisted()`.
- **Required:** Move the `mark_blacklisted()` invocation (wrapped in `track_background_task()`)
  to a shared block that executes immediately after `self._exit_lock.try_claim(token)` succeeds
  (line 347) and before the `balance <= 0` branch check (line 357). This ensures that every
  confirmed dump signal — whether or not we held a position — writes the creator and lineage
  addresses as BLACKLISTED. The `graph_store is not None` guard must still apply. All other
  logic (`close_position()`, trade execution, exit recording, alert enqueueing, `on_dumped`
  callback) remains in its current position. The trade-success path at lines 416–431 must have
  the duplicate `mark_blacklisted()` call removed to avoid double-invocation.
- **Pattern reference:** `track_background_task()` at lines 392–431 is the established pattern
  for fire-and-forget async calls in `_fire_dump()`. Use the same wrapper for the moved
  `mark_blacklisted()` call.
- **Integration:** `_WatchState.lineage_addresses` is populated via `arm()` at line 96–106 with
  the `lineage_addresses` tuple from `PonsLaunchFilterEngine`. No changes to `arm()` or
  `_WatchState` are needed.

### Change 6: `_record_creator_exit()` Upstream Lineage Blacklisting Fix

- **Current:** `_record_creator_exit()` in `pons_creator_exit_watcher.py` (lines 283–342)
  resolves lineage for the creator at lines 306–310, writes lineage edges to the graph at
  lines 317–328, but calls `mark_blacklisted()` at lines 336–342 with only `address=creator`.
  The ancestor addresses in `lineage.ancestors` are recorded as edges but not blacklisted.
- **Required:** After the lineage edge recording block (lines 317–335), collect ancestor
  addresses from `lineage.ancestors` when `lineage is not None` and `lineage.ancestors` is
  non-empty. Call `mark_blacklisted()` with `addresses=(creator, *ancestor_addresses)` and
  `reason_code="creator_dump_watch"`. When `lineage` is `None` or `lineage.ancestors` is empty,
  call `mark_blacklisted()` with `address=creator` as before. The CEX boundary protection in
  `mark_blacklisted()` applies automatically via `_is_cex_or_bridge_node()`.
- **Pattern reference:** `_fire_dump()` lines 416–431 in `pons_dump_watch.py` is the identical
  established pattern — collect `(fill.creator, *state.lineage_addresses)` and pass the full
  tuple to `mark_blacklisted(addresses=...)`. Follow the same tuple construction approach.
- **Integration:** `mark_blacklisted()` signature in `creator_graph.py` lines 250–259 accepts
  `addresses: tuple[str, ...] | None` as an alternative to `address: str | None`. Use the
  `addresses` parameter for the multi-address case.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8) — read all codebase anchors before writing code.
2. Verify `PONS_LAUNCH_FACTORY_ADDRESS` via DB + Blockscout before hardcoding it.
3. Extend `_TransferTally` with `prior_pons_creator: bool = False` in `deployer_provenance.py`.
4. Extend `DeployerProvenance` with `prior_pons_creator: bool = False` in the appropriate
   file (verify: `deployer_provenance.py` or `models.py`).
5. Extend `DeployerLineage` with `prior_pons_creator_detected: bool = False` in the
   appropriate file.
6. Update `_scan_v2_history()` to detect `PONS_LAUNCH_FACTORY_ADDRESS` in outbound transactions.
7. Update `_candidate_to_provenance()` and `_activity_only_provenance()` to propagate
   `prior_pons_creator` from `_TransferTally`.
8. Update `resolve_lineage()` to propagate `prior_pons_creator_detected` on returned
   `DeployerLineage`.
9. Update `_apply_provenance_gates()` in `launch_filter.py` to gate and reject on
   `lineage.prior_pons_creator_detected`.
10. Fix `_fire_dump()` in `pons_dump_watch.py` to call `mark_blacklisted()` unconditionally.
11. Fix `_record_creator_exit()` in `pons_creator_exit_watcher.py` to pass ancestor addresses
    to `mark_blacklisted()`.
12. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`,
    `poetry run ruff check src/`).
13. Add focused unit tests in `tests/test_pons_deployer_provenance.py` (prior_pons_creator
    detection), `tests/test_pons_dump_watch.py` (zero-balance blacklisting path),
    `tests/test_pons_creator_exit_watcher.py` (ancestor blacklisting), and
    `tests/test_pons_launch_filter.py` (prior_pons_creator_detected rejection).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing a single line of production code, the coding agent **must**:

1. Open and read every Codebase Anchor listed in §4 at the line ranges stated. Confirm that:
   - `DeployerProvenance` is a frozen dataclass in `deployer_provenance.py` lines 44–74 with
     fields `proxy_type`, `implementation_contract`, `via_dex_router`, `tx_initiator`.
   - `DeployerLineage` is a frozen dataclass in `deployer_provenance.py` lines 77–83 with
     fields `root`, `ancestors`, `complete` — and nothing more (no existing `prior_pons_creator_detected`).
   - `_TransferTally` is a frozen dataclass in `deployer_provenance.py` lines 86–97 with
     field `via_dex_router: bool = False` and no existing `prior_pons_creator` field.
   - `_scan_v2_history()` iterates transaction items via the `items = payload.get("items")` loop
     and sets `via_dex_router = True` when `funder in KNOWN_DEX_ROUTERS`.
   - `_fire_dump()` in `pons_dump_watch.py` calls `mark_blacklisted()` at lines 416–431 only
     inside the `if result.success:` block (or verify the actual conditional structure), and
     the `balance <= 0` path at lines 357–365 exits via `close_position()` before reaching it.
   - `mark_blacklisted()` in `creator_graph.py` lines 250–289 already calls
     `_is_cex_or_bridge_node()` and filters the address list — confirm no additional CEX guard
     is needed in `_apply_provenance_gates()` or `_record_creator_exit()`.
   - `_record_creator_exit()` in `pons_creator_exit_watcher.py` calls `mark_blacklisted()` at
     line 336 with `address=creator` only — confirm no ancestor addresses are currently passed.
   - `_apply_provenance_gates()` line range around 1013 does not already have a
     `prior_pons_creator_detected` check.
2. Verify `PONS_LAUNCH_FACTORY_ADDRESS` by querying `pons_creator_launches` in the live DB for
   a known recent token and confirming the factory address from Blockscout tx data. Record the
   confirmed address in the task completion chat before proceeding.
3. Confirm that `DeployerProvenance` and `DeployerLineage` are **not** also defined in
   `models.py` (or confirm which file is authoritative if both exist). Edit only the
   authoritative file.
4. Confirm `lineage_metadata()` function in `deployer_provenance.py` lines 100–120 — verify
   whether adding `prior_pons_creator_detected` to `DeployerLineage` requires updating this
   function's serialization output.
5. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice,
   record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and
   report the discrepancy before editing.

---

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate — confirmed `PONS_LAUNCH_FACTORY_ADDRESS`, all dataclass structures, and `_fire_dump()` conditional structure.
2. DB query output confirming whether `0x1fa0ee95` appears in `pons_creator_launches` (did CANDLE land?) and in `pons_creator_risk_snapshots` (was it blacklisted?), to definitively identify whether Defect `PONS-SERIAL-02` (zero-balance miss) was the specific failure path for the `0x91108fa3` incident.
3. Summary of `_scan_v2_history()` change: what field was added to `_TransferTally`, how `PONS_LAUNCH_FACTORY_ADDRESS` is detected, and confirmation that only outbound calls by the hop address itself (not third-party calls through the address) are flagged.
4. Summary of `DeployerProvenance` and `DeployerLineage` field additions and how they are threaded through `_candidate_to_provenance()`, `_activity_only_provenance()`, and `resolve_lineage()`.
5. Summary of `_apply_provenance_gates()` change: where in the function the check was inserted, what addresses are passed to `_mark_blacklisted_addresses()`, and the exact `reason` string used.
6. Summary of `_fire_dump()` restructuring: confirmation that `mark_blacklisted()` now executes in the zero-balance path, and that the duplicate call in the trade-success path was removed.
7. Summary of `_record_creator_exit()` fix: confirmation that ancestor addresses from `lineage.ancestors` are now included in `mark_blacklisted()`.
8. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
