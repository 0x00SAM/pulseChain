# TASK TITLE: Pons Serial Rug Syndicate Graph Engine & Production Cloudflare WARP Egress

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
> serial rug syndicate graph tracking and environment-aware WARP proxy egress.
> Follow `AGENTS.md` / `CLAUDE.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** enable Cloudflare WARP proxy egress by default in local or residential environments; WARP proxy egress must be active **only** when configured for production datacenter deployments (`blockscout_use_warp=True` / non-null `blockscout_warp_url`).
> Do **not** perform hardcoded `symbol.upper()` string mutations on token symbols; preserve the configurable `ticker_require_uppercase_alpha` feature flag. When `ticker_require_uppercase_alpha` is False, enforce ASCII alphanumeric checks (`isascii()` and `isalnum()`) to reject emojis and non-standard symbols while permitting mixed-case alpha and digits.
> Do **not** introduce blocking synchronous HTTP calls or un-throttled parallel HTTP request floods to public REST endpoints on the trading hot-path; perform lineage graph checks against local SQLite cache in under 2 milliseconds.
> Do **not** alter Solana lane or ScopeDex gainer scoring pipelines; scope recency and lineage gating strictly to `PonsLaunchFilterEngine` quality checks and known-entity enrichment.

> **Safety class.** This task touches live capital and automated token buy/alert admission on Robinhood Chain (chain_id 4663). Treat every launch quality filter seam as trading-critical. Prefer reusing existing PONS launch quality, deployer provenance, and ScopeDex proxy egress patterns over creating new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_21`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md` / `CLAUDE.md`
  - Prompts `15`, `16`, `19`, `20` in `Resources/prompts/pons_degenscope_port/`
  - Knowledge Base: `docs/knowledge-base/14-pons-syndicate-forensics.md`
  - Live modules: `degenscope_v2.core.config`, `degenscope_v2.pons.models`, `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.deployer_provenance`, `degenscope_v2.pons.ticker_gate`, `degenscope_v2.pons.repository`
- **Depends on:** `pons_degenscope_port_15`, `pons_degenscope_port_16`, `pons_degenscope_port_19`
- **Finding coverage:** `PONS-SYNDICATE-01` … `PONS-SYNDICATE-06` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsLaunchQualityConfig` in `degenscope_v2.core.config` contains configurable WARP egress fields `blockscout_use_warp: bool` (default False) and `blockscout_warp_url: str | None` (defaulting to resolved `proxy_url` when enabled).
  - `PonsDeployerProvenanceClient` in `degenscope_v2.pons.deployer_provenance` supports WARP proxy egress via `httpx.AsyncClient` or `curl_cffi` session configuration when `use_warp=True`, and uses direct HTTP when `use_warp=False`.
  - `evaluate_ticker_gate()` in `degenscope_v2.pons.ticker_gate` respects `require_uppercase_alpha`. When `require_uppercase_alpha=False`, it validates that `symbol` is ASCII alphanumeric (`isascii()` and `isalnum()`), permitting mixed-case letters and numbers while rejecting emojis and special symbols.
  - A durable SQLite lineage store `PonsCreatorGraphStore` manages the `pons_creator_lineage` table, persisting deployer, direct funder, master hub, total launches, and dump counts, backed by an in-memory LRU cache for sub-2ms hot-path checks.
  - `PonsLaunchFilterEngine._evaluate_launch_impl()` rejects launches linked to known serial rug syndicate hubs (`reject_reason="serial_rug_syndicate_detected"`).
  - Exiting a position due to rapid creator sale or dump-watch automatically updates the lineage graph, blacklisting the associated 3-hop funding tree.
  - Focused unit tests in `tests/test_pons_creator_graph.py`, `tests/test_pons_deployer_provenance.py`, and `tests/test_pons_launch_filter.py` pass cleanly.
  - `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/` exit `0`.

---

## 2) Objective and Context

An extensive empirical investigation across 68 recent Pons launches (including a 50 Winners vs. 50 Dumps dataset and deep 5v5 funding graph traversals on Robinhood Chain) uncovered an automated multi-wallet serial rug network:

1. **Master Syndicate Hubs**: EOAs such as `0x74f872f1e16556cde4143b85a0d223dacb460258` and `0xb97fc37ba806dc44cc5c3056c299cc933c64726c` operate automated launch rings. Serial rug deployers (e.g., `0xad40398...` for token `0x6f87a591...`, `0x985a991...` for `BearzVerse` `0x3375D9fe...`) sweep dump proceeds directly to a Master Hub, which re-funds fresh burner deployer wallets in the very next block (1 to 5 seconds apart).
2. **0% False Positive Rate on Winners vs 100% Detection on Dumps**:
   - **0 out of 5** top winning tokens (`INTERN`, `Fraudci`, `TAME`, `MarketCat`, `SOAK_WIN1`) linked back to prior dumped launch ancestors.
   - **6 out of 6** analyzed dumped tokens linked within 1 to 3 hops back to a Master Hub or EOA with prior dumped Pons deployments.
3. **Latency & WARP Infrastructure**:
   - Sequential 3-hop REST queries to public Blockscout API take ~1,120ms to 1,680ms (p95), which is too slow for the trading unlock window. Furthermore, public Blockscout enforces Cloudflare WAF and 403 blocks against datacenter IPs.
   - Using local SQLite graph caching reduces hot-path latency to **$< 2\text{ms}$**. For uncached background lookups on datacenter IPs, Cloudflare WARP proxy egress (`proxy_url` / `WARP_PROXY_URL`) provides unblocked access. In local/residential environments, WARP must be disabled (`use_warp=False`).

This task implements the complete, production-grade **Pons Serial Rug Syndicate Graph Engine & WARP Integration**.

---

## 3) Investigation Findings Matrix

| ID | Finding | Evidence (claimed paths — verify) | Production implication |
| --- | --- | --- | --- |
| `PONS-SYNDICATE-01` | Serial rug deployers sweep dump proceeds back to Master Hub EOAs (`0x74f872f...`, `0xb97fc37...`) which fund fresh burner deployers in the next block | `docs/knowledge-base/14-pons-syndicate-forensics.md`, `playground/out/pons_winner_analysis_30july/5v5_provenance_audit.json` | Build `pons_creator_lineage` SQLite table and 3-hop lineage graph gate in `launch_filter.py` |
| `PONS-SYNDICATE-02` | Funding lead time (< 90s) is uncorrelated with token success; skin-in-the-game dev buy ($\ge 0.50$ ETH T1, $\ge 0.10$ ETH T2) and creator lineage are the true discriminators | `playground/out/pons_winner_analysis_30july/50_tokens_roi_analysis.json` | Maintain T1/T2 dev buy floors; do NOT add minimum funding lead time filters |
| `PONS-SYNDICATE-03` | Hardcoded `symbol.upper()` string mutation is sloppy; disabling `ticker_require_uppercase_alpha` must allow mixed-case ASCII while strictly rejecting non-ASCII emojis | `pons/ticker_gate.py` lines 44–51 | Update `evaluate_ticker_gate()`: when uppercase flag is False, validate `isascii()` and `isalnum()` |
| `PONS-SYNDICATE-04` | Datacenter IPs encounter Cloudflare 403 blocks on Blockscout REST API without WARP proxy egress; local/residential environments fail if WARP is forced | `pons/deployer_provenance.py` lines 20–21 & 148–150, `core/config.py` lines 3090–3107 | Add environment-aware `blockscout_use_warp` config: enabled in production datacenter, disabled in local |
| `PONS-SYNDICATE-05` | Hot-path sequential HTTP graph lookups (~1.12s–1.68s) risk missing buy unlock windows; local SQLite LRU cache completes in < 2ms | `playground/out/pons_winner_analysis_30july/50v50_provenance_latency_benchmark.json` | Implement in-memory LRU cache over SQLite `pons_creator_lineage` table for sub-2ms admission checks |
| `PONS-SYNDICATE-06` | Post-dump position exits must automatically update the lineage graph, blacklisting the associated 3-hop funding tree | `pons/launch_filter.py`, `pons/repository.py` | Wire auto-blacklisting callback on dump-watch / creator dump position exit events |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, `ScopeDexConfig` (proxy URL normalization patterns)
- `src/degenscope_v2/pons/models.py` — `DeployerProvenance`, `CreatorSummary`, `LaunchFilterDecision` dataclasses
- `src/degenscope_v2/pons/ticker_gate.py` — `evaluate_ticker_gate()`, `TickerGateDecision`
- `src/degenscope_v2/pons/deployer_provenance.py` — `PonsDeployerProvenanceClient`, `load_funder_denylist()`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine._evaluate_launch_impl()`, `_apply_provenance_gates()`
- `src/degenscope_v2/pons/repository.py` — `PonsLedgerRepository` SQLite schema and table creation
- `config/pons/pons.yaml` & `bots/pons-sniper.yaml` — Bot overlays and launch quality defaults
- `config/pons/funder_denylist.json` — Operator-curated funder denylist JSON

---

## 5) Scope Contract

### In Scope

1. Updating `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py`:
   - Adding `blockscout_use_warp: bool = Field(default=False)`
   - Adding `blockscout_warp_url: str | None = Field(default=None)`
   - Normalizing `blockscout_warp_url` to inherit from `proxy_url` when `blockscout_use_warp=True` and explicit URL is omitted.
2. Updating `evaluate_ticker_gate()` in `src/degenscope_v2/pons/ticker_gate.py`:
   - When `require_uppercase_alpha=True`: Enforce `text.isascii() and text.isalpha() and text.isupper()`.
   - When `require_uppercase_alpha=False`: Enforce `text.isascii() and text.isalnum()`, permitting mixed-case ASCII letters and digits while rejecting emojis, spaces, and non-alphanumeric special characters.
3. Updating `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py`:
   - Accepting `proxy_url: str | None` and `use_warp: bool` parameters.
   - Configuring proxy egress (`httpx.AsyncClient(proxy=...)` or `curl_cffi.AsyncSession(proxy=..., impersonate="chrome120")`) when `use_warp=True`.
   - Using standard un-proxied HTTP client when `use_warp=False` (local environment).
4. Creating `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py`:
   - Managing SQLite table `pons_creator_lineage` (`deployer`, `funder`, `master_hub`, `total_launches`, `total_dumps`, `status`).
   - Providing sub-2ms in-memory LRU cache lookups for hot-path launch filter checks.
   - Providing `mark_syndicate_dump(deployer)` method to update lineage status on dump exits.
5. Integrating Lineage Graph Gate in `PonsLaunchFilterEngine._evaluate_launch_impl()` (`src/degenscope_v2/pons/launch_filter.py`):
   - Checking deployer, funder, and master hub against `pons_creator_lineage` and `funder_denylist.json`.
   - Rejecting launches linked to prior dumps with `buy_allowed=False`, `alert_allowed=False`, `reject_reason="serial_rug_syndicate_detected"`.
6. Adding unit tests in `tests/test_pons_creator_graph.py`, `tests/test_pons_deployer_provenance.py`, and `tests/test_pons_ticker_gate.py`.

### Out of Scope

- Modifying Telegram alert formatting or keyboard layouts.
- Altering Solana lane, ScopeDex gainers, or Bags scanners.
- Hardcoding WARP proxy settings for local/residential developer environments.

---

## 6) Behavior Contract

### Change 1: Configurable WARP Egress in `PonsLaunchQualityConfig`

- **Current:** `PonsLaunchQualityConfig` defines `deployer_provenance_enabled` and `blockscout_api_url`, but lacks WARP proxy configuration fields.
- **Required:**
  - Add `blockscout_use_warp: bool = Field(default=False)` to `PonsLaunchQualityConfig`.
  - Add `blockscout_warp_url: str | None = Field(default=None)`.
  - Add validator or property resolving `blockscout_warp_url` to inherit from `proxy_url` when `blockscout_use_warp=True` and `blockscout_warp_url` is None.
- **Pattern reference:** `proxy_url`, `prefetch_proxy_url`, and `resolved_prefetch_proxy_url` in `ScopeDexConfig` (`degenscope_v2.core.config` lines 3087–3107 & 3246–3256).
- **Integration:** Exposes environment-aware WARP proxy configuration to `PonsDeployerProvenanceClient`.

### Change 2: ASCII Alphanumeric Ticker Gate Refinement

- **Current:** In `evaluate_ticker_gate()` (`pons/ticker_gate.py` lines 44–51), when `require_uppercase_alpha=True`, the gate requires `text.isascii() and text.isalpha() and text.isupper()`. When `require_uppercase_alpha=False`, it returns `allowed=True` without validating ASCII or character set, allowing emojis (`鸭YA`) or special characters to pass.
- **Required:**
  - When `require_uppercase_alpha=False`:
    - Check `if not text.isascii() or not text.isalnum():`.
    - Return `TickerGateDecision(allowed=False, reason="ticker_shape_rejected", detail="not_ascii_alphanumeric")`.
  - This permits valid mixed-case tickers (`Fraudci`, `daHood`, `Odin`, `500k`) while rejecting emojis and special symbols.
- **Pattern reference:** Ticker shape validation in `evaluate_ticker_gate()` (`pons/ticker_gate.py`).
- **Integration:** Guarantees clean ASCII alphanumeric symbol filtering regardless of uppercase toggle state.

### Change 3: WARP Proxy Transport in `PonsDeployerProvenanceClient`

- **Current:** `PonsDeployerProvenanceClient` (`pons/deployer_provenance.py` lines 133–144) creates `httpx.AsyncClient` with custom User-Agent, but has no proxy parameter.
- **Required:**
  - Update `PonsDeployerProvenanceClient.__init__` to accept `proxy_url: str | None = None` and `use_warp: bool = False`.
  - In `_ensure_client()`:
    - If `use_warp=True` and `proxy_url` is provided, configure `httpx.AsyncClient` with `proxy=proxy_url` (or `curl_cffi.AsyncSession` with `impersonate="chrome120"`).
    - If `use_warp=False` or `proxy_url` is None (local environment), construct standard direct `httpx.AsyncClient`.
- **Pattern reference:** `DexScreenerPrefetchClient` and `DexScreenerIoClient` proxy client creation (`degenscope_v2.scopedex.dexscreener_prefetch`).
- **Integration:** Bypasses Cloudflare 403 blocks on production datacenter IPs while operating un-proxied in local development.

### Change 4: Durable Creator Lineage Store (`PonsCreatorGraphStore`)

- **Current:** Creator summary tracking in `PonsLedgerRepository` records total prior launches for a single deployer EOA, but does not track parent funding relationships or multi-hop syndicate hubs.
- **Required:**
  - Create `src/degenscope_v2/pons/creator_graph.py` defining `PonsCreatorGraphStore`.
  - Maintain SQLite table `pons_creator_lineage`:
    - Columns: `deployer TEXT PRIMARY KEY, funder TEXT, master_hub TEXT, total_launches INTEGER, total_dumps INTEGER, status TEXT, updated_at TIMESTAMP`.
  - Implement fast-path in-memory LRU cache (`_cache: dict[str, bool]`) for sub-2ms status lookups.
  - Implement `is_blacklisted_syndicate(address: str) -> bool`:
    - Returns True if `address` (or its funder/master_hub) has `total_dumps >= 1` or `status == "blacklisted"`.
  - Implement `mark_syndicate_dump(deployer: str)`:
    - Updates status for `deployer`, `funder`, and `master_hub` to `"blacklisted"`, invalidating in-memory cache entries.
- **Pattern reference:** `PonsLedgerRepository` table management in `degenscope_v2.pons.repository` and `PersistenceStore` transactionality (`degenscope_v2.persistence.store`).
- **Integration:** Provides durable cross-process lineage tracking and sub-2ms hot-path admission checks.

### Change 5: Lineage Graph Gate in `PonsLaunchFilterEngine`

- **Current:** `PonsLaunchFilterEngine._evaluate_launch_impl()` (`pons/launch_filter.py`) evaluates prior launch count and deployer age, but does not check 3-hop funder lineage against a graph store.
- **Required:**
  - Inject `PonsCreatorGraphStore` into `PonsLaunchFilterEngine`.
  - In `_evaluate_launch_impl()` and `_apply_provenance_gates()`:
    - Check if `event.deployer`, `provenance.funder`, or resolved `master_hub` returns True from `is_blacklisted_syndicate()` or matches `funder_denylist.json`.
    - If matched: Return `_reject_decision(buy_allowed=False, alert_allowed=False, reason="serial_rug_syndicate_detected", detail=f"blacklisted_ancestor={matched_addr}")`.
- **Pattern reference:** `_apply_provenance_gates()` in `PonsLaunchFilterEngine` (`pons/launch_filter.py` lines 569–589).
- **Integration:** Rejects serial rug syndicate launches before trade presigning or Telegram alert dispatch.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§8).
2. Update `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` with WARP fields.
3. Update `evaluate_ticker_gate()` in `src/degenscope_v2/pons/ticker_gate.py` with ASCII alphanumeric checks.
4. Update `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py` for WARP proxy egress.
5. Create `PonsCreatorGraphStore` in `src/degenscope_v2/pons/creator_graph.py`.
6. Integrate lineage graph checks into `PonsLaunchFilterEngine` in `src/degenscope_v2/pons/launch_filter.py`.
7. Add unit tests in `tests/test_pons_creator_graph.py`, `tests/test_pons_deployer_provenance.py`, and `tests/test_pons_ticker_gate.py`.
8. Run mandatory source gates (`poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`).

---

## 8) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm `PonsLaunchQualityConfig` in `src/degenscope_v2/core/config.py` lines 1577–1630.
3. Confirm `evaluate_ticker_gate()` in `src/degenscope_v2/pons/ticker_gate.py` lines 17–51.
4. Confirm `PonsDeployerProvenanceClient` in `src/degenscope_v2/pons/deployer_provenance.py` lines 101–270.
5. Confirm `PonsLaunchFilterEngine._evaluate_launch_impl()` and `_apply_provenance_gates()` in `src/degenscope_v2/pons/launch_filter.py`.
6. Confirm `PonsLedgerRepository` table creation and `PersistenceStore` transactionality patterns in `src/degenscope_v2/pons/repository.py` and `src/degenscope_v2/persistence/store.py`.
7. Verify that no claimed module path, class name, or function signature has changed.
8. If any claim in this prompt is wrong or out of date, **live code wins**. Stop that slice, record a dated entry in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report the discrepancy before editing.

---

## 9) Acceptance Evidence Contract

Task completion chat must include:

1. Verification outcome of Mandatory Claim Verification Gate.
2. Summary of `PonsLaunchQualityConfig`, `evaluate_ticker_gate`, and `PonsDeployerProvenanceClient` WARP changes.
3. Summary of `PonsCreatorGraphStore` implementation and `pons_creator_lineage` table creation.
4. Summary of `PonsLaunchFilterEngine` serial rug gate integration.
5. Outcomes of `mypy`, `black`, `ruff`, and `pytest` runs.
