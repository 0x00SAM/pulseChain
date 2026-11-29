# TASK TITLE: Pons DEX Router Funder Tracing, EIP-7702 Spender Approval Inspection & Dynamic SQLite Graph Hardening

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
> DEX router transaction initiator (`tx.from`) origin tracing, EIP-7702 spender approval inspection,
> and dynamic persistent SQLite creator graph blacklisting in `PonsCreatorGraphStore`.
> Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** rely on hardcoded static string arrays in Python code or configuration files (`config.yaml`) for syndicate contract blacklisting; query `PonsCreatorGraphStore` and SQLite persistent storage (`pons_creator_risk_snapshots` / `pons_creator_funding_edges`) as the single source of truth for blacklisted implementations, sweep targets, transaction initiators, and lineage nodes.
> Do **not** stop provenance resolution at DEX router contract addresses (such as `SwapRouter` `0x5b8D85Ebabf17cF6b67BFa2FE6795623951cD70E` or `UniversalRouter` `0x8876789976decbfcbbbe364623c63652db8c0904`) when internal transfers fund a deployer; extract the transaction initiator (`tx.from`) from the parent transaction hash (e.g. `0xd1e4fbbc...`) to identify the true upstream funding EOA (`0xf6bF0872efd90dbc8c75fe642d688546A5E7652c`) (< 4.0s budget).
> Do **not** permit launches where holder wallets or deployers execute `approve()` with spender matching known blacklisted contracts in `PonsCreatorGraphStore`; reject the launch immediately with `reason="eip7702_approval_syndicate_detected"` and automatically invoke `mark_blacklisted()` on the deployer, holder wallets, and implementation contract in `PonsCreatorGraphStore` so SQLite is updated automatically.
> Do **not** perform hardcoded blocking HTTP requests outside configured provenance timeouts (`deployer_provenance_timeout_s: float = 4.0`).

> **Safety class.** This task touches live capital and automated token buy/alert admission on Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality, deployer provenance, and creator graph storage patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_24`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `15`, `16`, `21`, `22`, `23` in `Resources/prompts/pons_degenscope_port/`
  - Knowledge Base: `docs/knowledge-base/14-pons-syndicate-forensics.md`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.creator_graph`, `degenscope_v2.pons.repository`
- **Depends on:** `pons_degenscope_port_22`, `pons_degenscope_port_23`
- **Finding coverage:** `PONS-DEX-01` … `PONS-DEX-07` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsCreatorGraphStore` in `degenscope_v2.pons.creator_graph` serves as the durable, persistent authority for blacklisted addresses (querying `pons_creator_risk_snapshots` and `pons_creator_funding_edges`), eliminating static hardcoded string lists. Initial seed contracts (`0xb317600274392832cffac85297f4dc4dc77ec086`, `0xd54345ca46bfb6b44fe6c6ee9b9ccb3838db680f`) are bootstrapped into SQLite storage.
  - `DeployerProvenance` in `degenscope_v2.pons.models` and `degenscope_v2.pons.deployer_provenance` includes `tx_initiator: str | None = None` and `via_dex_router: bool = False`.
  - `PonsDeployerProvenanceClient._resolve_uncached()` in `degenscope_v2.pons.deployer_provenance` detects internal transfers originating from DEX router contracts (`0x5b8D85E...`, `0x88767899...`) and resolves the true transaction initiator (`tx.from`) from the parent transaction hash.
  - `PonsLaunchFilterEngine._apply_provenance_gates()` in `degenscope_v2.pons.launch_filter` queries `PonsCreatorGraphStore` for `provenance.implementation_contract`, `provenance.sweep_master`, `provenance.tx_initiator`, and `provenance.all_funders`. If any match `BLACKLISTED` status in SQLite, it rejects with `reason="router_masked_syndicate_detected"` or `reason="eip7702_factory_syndicate_detected"`.
  - When a syndicate launch is rejected, `PonsLaunchFilterEngine` calls `_graph.mark_blacklisted()` on all involved addresses, automatically writing them to SQLite for future evaluation.
  - Unit tests in `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py` pass cleanly.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

Forensic investigation of recent live trade deployments (tokens `0x6eBd2ab7` and `0x41c1401E`, deployers `0xE85B4F56...` and `0x79c063e4...`) and code review of prompt 23 implementation revealed two key structural gaps:

1. **DEX Router Inbound Funding Masking (`0xd1e4fbbc...` Analysis)**:
   - Rather than sending direct EOA-to-EOA ETH transfers (which were caught by Prompt 22 feeder fan-in rules), the syndicate sends ETH to a DEX router (`SwapRouter` `0x5b8D85Ebabf17cF6b67BFa2FE6795623951cD70E`) specifying `recipient = deployer`.
   - Blockscout `/internal-transactions` returns `from: "0x5b8D85E..."` (SwapRouter).
   - If provenance resolution stops at the router contract address, the true upstream transaction initiator EOA **`0xf6bF0872efd90dbc8c75fe642d688546A5E7652c`** is hidden, allowing the deployer to appear "clean".

2. **Side-Car Holder Pre-Approvals & Static Hardcoding vs Dynamic SQLite Persistence**:
   - The deployer account itself does not set `proxy_type: eip7702` at launch time. Instead, 10+ side-car holder wallets (`0xC097A3aE...`, `0x7D308485...`, `0x1fC5f8B5...`) execute `approve(spender=0xB317600274392832CfFac85297f4dC4DC77Ec086)` in the exact same block (e.g. block 24124229).
   - The previous implementation placed static string lists in `config.py` (`syndicate_factory_contracts`) rather than utilizing `PonsCreatorGraphStore`'s SQLite database (`pons_creator_risk_snapshots`).
   - All blacklisting MUST be stored in and queried from `PonsCreatorGraphStore` (SQLite), so the system automatically writes new blacklisted creators, implementations, initiators, and satellite wallets into persistent storage without requiring manual config or code edits.

This task implements the complete, production-grade **Pons DEX Router Funder Tracing, EIP-7702 Spender Approval Inspection & Dynamic SQLite Graph Hardening**.

---

## 3) Investigation Findings Matrix

| ID | Finding | Empirical Evidence | Production Implication |
| --- | --- | --- | --- |
| `PONS-DEX-01` | Deployer `0xE85B4F56...` received 0.016 ETH funding via internal transfer from `SwapRouter` `0x5b8D85E...` in tx `0xd1e4fbbc...` | Blockscout `/internal-transactions` for `0xE85B4F56...` | Extract `tx.from` (`0xf6bF0872...`) from parent tx `0xd1e4fbbc...` when `from` is a DEX router |
| `PONS-DEX-02` | Parent transaction `0xd1e4fbbc...` was initiated by Syndicate Funder `0xf6bF0872efd90dbc8c75fe642d688546A5E7652c` | Blockscout tx payload `0xd1e4fbbc...` | Store `tx_initiator` in `DeployerProvenance` and evaluate against `PonsCreatorGraphStore` |
| `PONS-DEX-03` | 10+ side-car holder wallets (`0xC097A3aE...`, `0x7D308485...`) executed `approve(spender=0xB317600274392832CfFac85297f4dC4DC77Ec086)` for token `0x41c1401E...` | Blockscout token tx log block 24124229 | Inspect token transaction logs for `approve()` calls targeting blacklisted addresses in `PonsCreatorGraphStore` |
| `PONS-DEX-04` | Deployer accounts mask EIP-7702 delegation at launch time, relying on side-car approvals to execute batch dumps later | Blockscout token tx log block 24128491 | Reject launches where holder approvals target blacklisted contracts with `reason="eip7702_approval_syndicate_detected"` |
| `PONS-DEX-05` | Previous implementation used static hardcoded string arrays in `config.py` instead of SQLite persistent storage | `config.py` line 1660 | Query `PonsCreatorGraphStore` (SQLite `pons_creator_risk_snapshots`) as the single source of truth for blacklisting |
| `PONS-DEX-06` | Initial seed contracts (`0xb3176002...`, `0xd54345ca...`) can be bootstrapped into SQLite at startup | `creator_graph.py` `bootstrap_from_ledger()` | Bootstrap initial seed contracts into `PonsCreatorGraphStore` so SQLite automatically tracks them |
| `PONS-DEX-07` | Tracing transaction initiator (`tx.from`) from parent tx hash adds < 150ms HTTP latency, staying within 4.0s budget | Blockscout API v2 `/transactions/{hash}` (~140ms RTT) | Execute parent tx lookup in `PonsDeployerProvenanceClient` inside 4.0s budget |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`
- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `LaunchFilterDecision`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`, `_resolve_uncached()`, `_scan_v2_history()`
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`, `mark_blacklisted()`, `_load_snapshot()`, `bootstrap_from_ledger()`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._evaluate_launch_impl()`, `_apply_provenance_gates()`
- `config/pons/pons.yaml` — Launch quality configuration overlay

---

## 5) Scope Contract

### In Scope

1. Updating `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py`:
   - Ensuring `PonsCreatorGraphStore` is the exclusive persistent authority for blacklisting queries (`pons_creator_risk_snapshots`).
   - Seeding initial known syndicate contracts (`0xb317600274392832cffac85297f4dc4dc77ec086`, `0xd54345ca46bfb6b44fe6c6ee9b9ccb3838db680f`) during database bootstrap.
   - Ensuring `mark_blacklisted()` automatically writes blacklisted creators, implementations, sweep masters, initiators, and satellite wallets to SQLite.
2. Extending `DeployerProvenance` in `src/degenscope_v2/pons/models.py` & `src/degenscope_v2/pons/deployer_provenance.py`:
   - Adding `tx_initiator: str | None = None`
   - Adding `via_dex_router: bool = False`
3. Updating `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`:
   - Detecting internal transfers from DEX router contracts (`0x5b8D85E...`, `0x88767899...`).
   - Querying parent transaction `/v2/transactions/{tx_hash}` to extract `tx.from` as `tx_initiator`.
   - Setting `via_dex_router = True` and recording `tx_initiator` on `DeployerProvenance`.
4. Updating `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`:
   - Replacing hardcoded static list comparisons with calls to `self._graph._load_snapshot()` or `is_blacklisted()` in `PonsCreatorGraphStore`.
   - Evaluating `provenance.implementation_contract`, `provenance.sweep_master`, `provenance.tx_initiator`, and `provenance.all_funders` against `PonsCreatorGraphStore`.
   - If any address is blacklisted in SQLite, returning `_reject_decision(buy_allowed=False, alert_allowed=False, reason="router_masked_syndicate_detected")` or `reason="eip7702_factory_syndicate_detected"`.
   - Inspecting token `approve()` transaction logs. If spender is blacklisted in `PonsCreatorGraphStore`, returning `_reject_decision(buy_allowed=False, alert_allowed=False, reason="eip7702_approval_syndicate_detected")`.
   - Invoking `_graph.mark_blacklisted()` on all involved addresses so SQLite stores them automatically for future launches.
5. Updating `config/pons/pons.yaml`.
6. Adding unit tests in `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.

### Out of Scope

- Modifying Solana lane or ScopeDex gainer pipelines.
- Modifying Telegram alert message templates or inline keyboard layouts.
- Performing hardcoded blocking HTTP requests outside configured provenance timeouts.

---

## 6) Behavior Contract

### Change 1: Dynamic Persistent SQLite Blacklisting in `PonsCreatorGraphStore`

- **Current:** `PonsLaunchFilterEngine` checked `self._quality.syndicate_factory_contracts` (a static Python list in `config.py`). `PonsCreatorGraphStore` persisted risk snapshots in SQLite, but was not queried dynamically as the single source of truth for contract blacklisting.
- **Required:**
  - `PonsCreatorGraphStore` in `pons/creator_graph.py` owns durable blacklisting in `pons_creator_risk_snapshots`.
  - In `bootstrap_from_ledger()`, seed initial known syndicate contracts (`0xb3176002...`, `0xd54345ca...`) into `pons_creator_risk_snapshots` with `status = BLACKLISTED`.
  - When `mark_blacklisted()` is called, immediately persist the snapshot and propagate to descendants in SQLite.
- **Pattern reference:** `PonsCreatorGraphStore._write_snapshot()`, `mark_blacklisted()`, and `bootstrap_from_ledger()` in `degenscope_v2.pons.creator_graph`.
- **Integration:** Provides dynamic persistent SQLite risk lookups for `PonsLaunchFilterEngine`, eliminating reliance on hardcoded static lists.

### Change 2: Parent Transaction Initiator (`tx.from`) Tracing in `PonsDeployerProvenanceClient`

- **Current:** `_scan_v2_history()` (`pons/deployer_provenance.py` lines 318–365) inspects internal transaction `from` addresses. When `from` is a DEX router contract (e.g. `SwapRouter` `0x5b8D85E...`), it treats the router as the funder and does not fetch the parent transaction initiator.
- **Required:**
  - Extend `DeployerProvenance` data model with `tx_initiator: str | None = None` and `via_dex_router: bool = False`.
  - In `_scan_v2_history()` (`pons/deployer_provenance.py` lines 318–365):
    - When `from` matches `known_dex_routers`: set `via_dex_router = True`.
    - Fetch `/v2/transactions/{tx_hash}` for the parent transaction and extract `from_hash = item.get("from", {}).get("hash")`.
    - Set `tx_initiator = normalize_funder_address(from_hash)`.
    - Include `tx_initiator` in `all_funders` tuple.
- **Pattern reference:** `_parse_v2_inbound_row` and `_scan_v2_history` in `PonsDeployerProvenanceClient` (`degenscope_v2.pons.deployer_provenance` lines 318–365).
- **Integration:** Unmasks the true upstream transaction initiator EOA when funding is routed through DEX router contracts.

### Change 3: Spender Approval Inspection & Router-Masked Syndicate Gating

- **Current:** `PonsLaunchFilterEngine._apply_provenance_gates()` (`pons/launch_filter.py` lines 741–938) checks deployer age and lineage, but does not query `PonsCreatorGraphStore` for implementation/initiator blacklisting or inspect token spender approvals.
- **Required:**
  - In `_apply_provenance_gates()`:
    - Query `PonsCreatorGraphStore` for `provenance.implementation_contract`, `provenance.sweep_master`, `provenance.tx_initiator`, and `provenance.all_funders`.
    - If any address returns `status == BLACKLISTED` from SQLite:
      - Return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="router_masked_syndicate_detected" if provenance.via_dex_router else "eip7702_factory_syndicate_detected")`.
      - Invoke `_graph.mark_blacklisted()` on the deployer, implementation, and transaction initiator to update SQLite.
  - In `_evaluate_launch_impl()`:
    - Inspect token transaction logs for `approve()` calls.
    - Query `PonsCreatorGraphStore` for the `spender` address. If `spender` is `BLACKLISTED` in SQLite:
      - Return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="eip7702_approval_syndicate_detected")`.
      - Invoke `_graph.mark_blacklisted()` on the deployer and approving holder wallets.
- **Pattern reference:** `_apply_provenance_gates()` reject decision dispatch and `PonsCreatorGraphStore.mark_blacklisted()` in `degenscope_v2.pons.launch_filter` and `degenscope_v2.pons.creator_graph`.
- **Integration:** Rejects router-masked funding syndicates and pre-approval holder networks during admission, auto-writing the entire ring into SQLite.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Update `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py` to seed initial contracts into SQLite and provide dynamic risk lookups.
3. Update `DeployerProvenance` data model in `src/degenscope_v2/pons/models.py` and `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py` for parent tx initiator (`tx.from`) tracing.
4. Update `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py` to replace static list comparisons with dynamic `PonsCreatorGraphStore` SQLite queries and spender approval inspection.
5. Update `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` and `config/pons/pons.yaml`.
6. Add unit tests in `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`, and `tests/test_pons_creator_graph.py`.
7. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm `PonsCreatorGraphStore` methods `_load_snapshot()`, `_write_snapshot()`, and `bootstrap_from_ledger()` in `src/degenscope_v2/pons/creator_graph.py` lines 230–430.
3. Confirm `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` lines 1577–1686.
4. Confirm `DeployerProvenance` and `_scan_v2_history()` in `src/degenscope_v2/pons/deployer_provenance.py` lines 220–365.
5. Confirm `PonsLaunchFilterEngine._evaluate_launch_impl()` and `_apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py` lines 741–1085.
6. Verify that no claimed module path, class name, or function signature has changed.
7. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report the discrepancy before editing.

---

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsCreatorGraphStore` SQLite seeding and dynamic persistent risk query implementation (eliminating static hardcoded lists).
3. Summary of `DeployerProvenance` and `PonsDeployerProvenanceClient` parent transaction initiator (`tx.from`) tracing.
4. Summary of `PonsLaunchFilterEngine` dynamic SQLite graph queries and spender approval inspection (`eip7702_approval_syndicate_detected`).
5. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
