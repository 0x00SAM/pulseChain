# TASK TITLE: Pons Address-Maturity Classification, Complete-Lineage Feeder Rejection & Dump-Watch Lineage Propagation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_29`
- **Task Type:** `implementation` (evidence-first)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md`
  - Prompts `22`, `24`, `25`, `27`, and `28` in `Resources/prompts/pons_degenscope_port/`
  - Live modules and configuration named in §4
  - Live SQLite database `data/degenscope.db`, especially
    `pons_creator_risk_snapshots`, `pons_creator_funding_edges`,
    `pons_creator_launches`, `pons_trade_outcomes`, and `pons_exit_tracking`
- **Depends on:** `pons_degenscope_port_22`, `pons_degenscope_port_24`,
  `pons_degenscope_port_25`, `pons_degenscope_port_27`, and
  `pons_degenscope_port_28`
- **Finding coverage:** `PONS-ADDR-01` … `PONS-ADDR-10`
- **Owner intent / done-when:**
  - Fresh high-fanout distributor wallets are not mistaken for CEX or bridge
    infrastructure merely because they have many funders.
  - Infrastructure termination requires complete provenance, an old first-seen
    timestamp, and a high sender nonce, together with the existing shared-activity
    pattern. No CEX, bridge, router, or exchange address list is added.
  - Feeder thresholds are evaluated over the complete resolved lineage, including
    ancestor outbound and burst activity.
  - The incident chain rejects on `0xc266d7…` before admission depends on any
    prior-Pons result for `0x57b0e0…`.
  - Resolved lineage is carried from launch admission to `FillResult` and then to
    `PonsDumpWatch.arm()`.
  - Dump-watch itself is proven to blacklist the creator and propagated lineage
    with `creator_dump_watch`; creator-exit backfill is not the only evidence.
  - Focused tests and the repository’s mandatory `mypy`, Black, Ruff, and diff
    checks pass, with all pre-existing failures explicitly recorded.

---

## 2) Objective and Context

This task closes three related production gaps found while investigating the rug
of token `0xecC406d00e1E9C032e93346BBE4523079d73FB9f`, deployed by
`0x9a08358e9fd2b44cae0036251ddd94bb983c8bf6` and funded through
`0xca790023ba9e723871f07031701166b6261bec5d`,
`0xc266d7b8f8c16eeeebe1bfa97231b44502969834`, and
`0x57b0e0ccb18187cbe07bf6d672ab864cc0146ce7`.

The current provenance implementation has two separate address-evaluation
boundaries. `resolve_lineage()` uses `_is_likely_cex_bridge()` to stop traversal,
while `PonsCreatorGraphStore.mark_blacklisted()` uses its own database fan-out
heuristic to protect addresses during blacklisting. These boundaries must use the
same maturity-based policy after this task.

The current launch filter already resolves bounded lineage and internally builds
`lineage_addresses`, but that context is discarded before the fill contract is
created. The current post-fill path therefore arms dump-watch without upstream
lineage context.

This task must preserve existing Pons lifecycle ownership, bounded Blockscout
concurrency, timeout behavior, SQLite authority, EIP-7702 rejection, age gates,
unknown-lineage semantics, and prior-Pons factory-call detection.

### Investigation Findings Matrix

| ID | Finding | Empirical evidence | Production implication |
| --- | --- | --- | --- |
| `PONS-ADDR-01` | The rug’s funding chain was `0x57b0… → 0xc266… → 0xca790… → 0x9a083… → PonsLaunchFactory`. | Robinhood Blockscout transaction history and the incident’s live SQLite lineage rows. | The admission decision must evaluate more than the root creator and direct funder. |
| `PONS-ADDR-02` | `0xc266…` received about 40 inbound transfers from 40 distinct funders and made about 50 outbound transfers within seconds. | `_scan_v2_history()` replay for `0xc266…`; inbound activity and outbound activity are both present in the same Blockscout history window. | The address is a fresh distributor pattern and should be rejected as a feeder ancestor, not treated as a CEX or bridge terminal. |
| `PONS-ADDR-03` | `0xc266…` had a low sender nonce and was only minutes old at the incident launch. | Blockscout transaction nonces and first-seen timestamps; the address’s activity used sender nonces `0–49` and its current nonce was `50`. | Fan-in or fan-out alone cannot terminate lineage. Maturity must be required. |
| `PONS-ADDR-04` | Stored high-fanout infrastructure candidates have substantially higher nonces, including values in the hundreds of thousands. | Read-only comparison of high-child-count addresses in `pons_creator_funding_edges` with Robinhood RPC nonce observations. | Sender nonce is a useful infrastructure-maturity discriminator and must be configurable. |
| `PONS-ADDR-05` | `_is_likely_cex_bridge()` currently treats `distinct_funder_count > 20` as sufficient CEX/bridge evidence. | Current `deployer_provenance.py` implementation. | The current terminal rule stops traversal at `0xc266…` before upstream addresses are evaluated. |
| `PONS-ADDR-06` | `_reject_feeder_syndicate_if_needed()` evaluates creator thresholds and only direct-funder inbound/distinct-funder thresholds. It does not evaluate resolved ancestors and does not apply the direct-funder outbound threshold. | Current `launch_filter.py` implementation. | The existing feeder policy did not evaluate `0xc266…`’s 50 outbound transfers. |
| `PONS-ADDR-07` | Existing counters are lifetime counters rather than explicit short-window burst metrics. | `_TransferTally` and `_scan_v2_history()` fields and counting flow. | Add a bounded configurable burst window while retaining lifetime totals for diagnostics and compatibility. |
| `PONS-ADDR-08` | The supplied linked launch was submitted by `0xF6ABF52E8441a9a2A037fbA0e5A6A08fbdA0EDCb`, not `0x57b0…`. `0x57b0…` approved the created token two seconds later, then bought and sold the same amount through SwapRouter02. | Launch transaction `0x9dcd240428ae19ea6e68f7640a5923aa24994ba71a38a11b07c3601b4545135c`; approval `0x6773abfe615b241aafebe1b2c1631bb4ec29cc827daeb0030ca34b6a5587876e`; buy `0xe2900bd42da5c1f26c235ad484ab7610504a97326cdc073aa2f147734cae0623`; sell `0xc9c79365d89c842c28eb93aee72b9adbe0269eca8c544febd3718479479d26a3`. | Approval, buy, and sell behavior is suspicious launch-adjacent activity but is not proof of prior Pons creation. |
| `PONS-ADDR-09` | The scanned history for `0x57b0…` contained no outbound call from that address to the Pons factory. | Complete Blockscout transaction history for `0x57b0…`; current factory-call detector remains false. | Prior-Pons detection must remain tied to an actual outbound Pons factory call and must not be broadened to token approval or trading activity. |
| `PONS-ADDR-10` | `lineage_addresses` exists in the filter’s internal provenance result but is lost before `FillResult`; `pons_post_fill.py` calls `arm(fill)` without it. Existing `0xca790…` and `0xc266…` lineage rows were attributed to `creator_exit_backfill`, not proven dump-watch propagation. | `_ProvenanceGateResult` in `launch_filter.py`, `FillResult` in `pons_vault_trader.py`, `pons_post_fill.py`, and current SQLite edge metadata. | Lineage must be a typed admission-to-fill contract, and tests must prove dump-watch-originated blacklisting. |

---

## 3) Codebase Anchors (verify before edit)

The coding agent must inspect the complete live implementations, not only the
current line numbers, before making changes:

- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, validators, and
  `load_config()`/deep-merge behavior.
- `config/pons/pons.yaml` — canonical Pons launch-quality defaults.
- `bots/pons-sniper.yaml` — production overlay and which launch-quality values it
  overrides or inherits.
- `config/config.yaml` and `config/pons/operator.yaml` — verify that neither is an
  address-evaluation policy source.
- `src/degenscope_v2/pons/deployer_provenance.py` — `DeployerProvenance`,
  `DeployerLineage`, `_TransferTally`, `_scan_v2_history()`,
  `_candidate_to_provenance()`, `_activity_only_provenance()`,
  `_is_likely_cex_bridge()`, and `resolve_lineage()`.
- `src/degenscope_v2/pons/creator_graph.py` — `PonsCreatorGraphStore`,
  `record_lineage()`, `mark_blacklisted()`, `_is_cex_or_bridge_node()`, metadata
  parsing, and snapshot refresh behavior.
- `src/degenscope_v2/pons/launch_filter.py` — `_ProvenanceGateResult`,
  `_apply_provenance_gates()`, `_reject_feeder_syndicate_if_needed()`,
  `_resolve_lineage()`, and every path constructing the final
  `LaunchFilterDecision`.
- `src/degenscope_v2/pons/models.py` — authoritative `LaunchFilterDecision`
  ownership and public field contract.
- `src/degenscope_v2/trading/pons_vault_trader.py` — `FillResult`, simulated/live
  fill construction, enrichment, and callback emission.
- `src/degenscope_v2/trading/pons_post_fill.py` — `on_fill()` and the current
  `PonsDumpWatch.arm()` call at the reported line 242.
- `src/degenscope_v2/trading/pons_dump_watch.py` — `_WatchState`, `arm()`, dump
  signal handling, zero-balance behavior, and `_fire_dump()` blacklist ordering.
- `src/degenscope_v2/trading/pons_creator_exit_watcher.py` — lineage backfill and
  creator-exit blacklisting, to distinguish it from dump-watch behavior.
- `src/degenscope_v2/pons/runtime.py` — construction and wiring of the provenance
  client, creator graph, launch filter, trader, and post-fill orchestrator.
- `src/degenscope_v2/persistence/schema.sql` — verify that existing
  `pons_creator_funding_edges.metadata_json` can carry the expanded evidence without
  a schema migration.
- Focused tests in `tests/test_pons_config.py`, `tests/test_pons_graph_config.py`,
  `tests/test_pons_deployer_provenance.py`, `tests/test_pons_launch_filter.py`,
  `tests/test_pons_lineage_hardening.py`, `tests/test_pons_vault_trader.py`, and
  relevant creator-graph and post-fill tests.

---

## 4) Scope Contract

### In Scope

1. Add configuration for infrastructure age, infrastructure nonce, shared
   infrastructure activity thresholds, and the bounded transfer burst window.
2. Capture sender nonce and burst metrics from the existing Blockscout v2 history
   pages without adding unbounded network calls.
3. Replace fan-in-only infrastructure termination with a shared maturity predicate
   used by both lineage resolution and graph blacklist protection.
4. Apply feeder thresholds to root and every resolved non-infrastructure ancestor.
5. Persist the evidence required for later graph decisions in existing
   `metadata_json`.
6. Carry lineage through launch decision, fill, post-fill, dump-watch, and graph
   blacklisting.
7. Add deterministic incident replay tests and update focused configuration,
   provenance, graph, launch-filter, trader, post-fill, and dump-watch tests.

### Out of Scope

- Adding CEX, bridge, router, exchange, or trusted-address lists.
- Treating `0x57b0…` approval, buy, or sell behavior as prior Pons creation.
- Changing the definition of prior Pons creation: it remains an outbound call by
  the scanned address to the verified Pons factory.
- Modifying Solana, ScopeDex, Telegram, alert-template, or unrelated trading
  strategy behavior.
- Introducing mempool surveillance, gas-priority logic, or pending-transaction
  assumptions on Robinhood Chain.
- Adding unbounded Blockscout/RPC requests, per-address ad hoc clients, or a new
  SQLite source of truth.
- Changing existing unknown-lineage fail-open/fail-closed semantics.
- Changing existing EIP-7702 rejection semantics.

---

## 5) Behavior Contract

### Change 1: Infrastructure maturity classification

Add these exact `PonsLaunchQualityConfig` fields with matching canonical YAML
values in `config/pons/pons.yaml` and matching production overlay values in
`bots/pons-sniper.yaml`:

- `deployer_cex_bridge_min_age_s`: `2592000` seconds (30 days);
- `deployer_cex_bridge_min_nonce`: `1000`;
- `deployer_cex_bridge_min_inbound_transfers`: `100`;
- `deployer_cex_bridge_min_distinct_funders`: `100`;
- `deployer_transfer_burst_window_s`: `300` seconds.

Do not add these values to `config/config.yaml`, `config/pons/operator.yaml`, or
secret environment configuration. Preserve the existing feeder limits of `5`,
`3`, and `5`.

Extend the provenance evidence model with sender nonce and burst metrics. During
the existing Blockscout v2 transaction scan, count the scanned address’s sender
nonce only from transactions whose `from` address is that address. Derive burst
metrics from the already-fetched timestamped inbound and outbound observations.
Retain lifetime totals for diagnostics and existing behavior.

Use one shared infrastructure predicate for lineage termination and graph
blacklisting. It must require complete, non-truncated provenance, a first-seen age
of at least 30 days, a sender nonce of at least 1000, and either 100 inbound
transfers or 100 distinct funders. A fresh high-fanout address such as `0xc266…`
must remain traversable.

Missing, truncated, malformed, or unresolved age/nonce evidence must not be
interpreted as infrastructure. Existing timeout, cache, semaphore, pagination,
and seven-second provenance budget behavior must remain bounded.

**Pattern reference:** Reuse `_scan_v2_history()` pagination and tallying,
existing DEX-router initiator tracing, `PonsLaunchQualityConfig` validation,
`load_config()` overlay precedence, and the repository’s existing structured
provenance logging style. The shared predicate must replace duplicated fan-out-only
decisions rather than introducing a second independent policy.

### Change 2: Complete-lineage feeder and burst checks

Pass the launch reference time into lineage resolution so first-seen age is evaluated
against the launch being admitted. Preserve existing bootstrap and creator-exit
callers by providing their observation time when no launch-admission reference is
available.

Evaluate the root and every resolved ancestor using lifetime and burst metrics for:

- inbound transfers;
- distinct funders;
- outbound transfers.

Use existing feeder thresholds for the rejection decision. The direct-funder
fallback remains only when a resolved lineage object is unavailable. Do not resolve
the same direct funder again when its provenance is already present in the lineage.

Skip only ancestors that satisfy the shared infrastructure maturity predicate.
Every other threshold-triggering node must produce `feeder_syndicate_detected`,
blacklist the creator and relevant upstream addresses through the existing graph
boundary, and include bounded structured detail identifying the offending node and
its measured totals/burst values.

For the incident replay, the root and direct funder may remain below thresholds,
but `0xc266…` must trigger rejection from its ancestor activity before the filter
depends on whether `0x57b0…` has a prior Pons factory call. Traversal must still
reach `0x57b0…` when `0xc266…` fails infrastructure maturity.

Prior-Pons detection must remain unchanged in meaning: only an outbound Pons factory
call from the scanned hop address sets `prior_pons_creator`. Approval, buying, and
selling a token launched by another address must not set that flag.

Expand `lineage_metadata()` and every lineage-writing caller so existing
`pons_creator_funding_edges.metadata_json` contains the evidence required by the
graph’s later infrastructure decision. Legacy metadata without maturity evidence
must not create a false infrastructure boundary.

**Pattern reference:** Reuse the existing direct-funder feeder check,
`DeployerLineage` traversal, `PonsCreatorGraphStore.record_lineage()`, graph
blacklist filtering, and the current prior-Pons factory-call detection path. Keep
the bounded per-lineage traversal and existing unknown-lineage classification.

### Change 3: Admission-to-dump-watch lineage propagation

Make resolved lineage a typed part of the existing admission-to-fill contract.
Propagate it through `LaunchFilterDecision`, all simulated/live/enriched
`FillResult` construction paths, `PonsVaultTrader` fill emission,
`PonsPostFillOrchestrator.on_fill()`, and `PonsDumpWatch.arm()` into
`_WatchState`.

The current defect is at `src/degenscope_v2/trading/pons_post_fill.py:242`, where
the live path calls `arm(fill)` without the lineage already discovered by the
filter. Correct the contract so post-fill does not refetch lineage or introduce
additional hot-path network work.

When a dump signal fires and the existing exit-lock contract permits blacklisting,
dump-watch must call graph blacklisting for the creator and propagated lineage
addresses. Preserve existing zero-balance and successful-trade dump behavior,
including the ordering that makes blacklist propagation unconditional for the dump
signal.

Acceptance must prove the graph call originated from dump-watch and used
`creator_dump_watch`, rather than relying only on `creator_exit_backfill`.

**Pattern reference:** Reuse `_WatchState.lineage_addresses`,
`PonsDumpWatch.arm()`, `PonsDumpWatch._fire_dump()`, and the existing post-fill
lifecycle callback. Preserve the existing fast path and resource ownership.

---

## 6) Configuration and Integration Contract

- `PonsLaunchQualityConfig` is the typed authority for the new policy.
- `config/pons/pons.yaml` is the canonical Pons YAML source.
- `bots/pons-sniper.yaml` must explicitly carry the production values so the
  effective bot configuration is auditable.
- `config/config.yaml` contains no Pons launch-quality policy and must not be
  expanded for this task.
- `config/pons/operator.yaml` contains operator command settings and must not be
  used for provenance policy.
- `runtime.py` must pass the new policy values into the provenance client and graph
  store through their existing lifecycle construction paths.
- No new secret or environment-variable contract is required.
- Existing Blockscout API, HTTP client ownership, concurrency limits, cache, retry,
  and timeout settings remain authoritative.
- Existing SQLite `metadata_json` remains the only durable provenance evidence
  extension; no new table, raw connection, or Redis authority is permitted.

---

## 7) Performance, Failure, and Logging Contract

- Do not add an HTTP request per ancestor beyond the existing bounded provenance
  resolution flow.
- Derive nonce and burst values from transaction pages already fetched by
  `_scan_v2_history()`.
- Preserve the configured provenance deadline, maximum pages, semaphore, connection
  limits, and cache behavior.
- Do not classify timeout, API failure, malformed metadata, truncated history, or
  missing age/nonce evidence as mature infrastructure.
- Preserve `block_unknown_no_material_lineage` and `block_unknown_unresolved`
  semantics exactly.
- Use existing structured event names where applicable, including
  `pons_lineage_classified`, `pons_direct_funder_burst_rejected`, and
  `pons_cex_blacklisting_skipped`. New fields must be bounded, low-cardinality, and
  must not log secrets, full provider payloads, or unbounded address collections.
- Log enough bounded evidence to distinguish a fresh distributor from a mature
  infrastructure boundary: maturity result, age status, nonce status, and the
  relevant transfer counters.

---

## 8) Implementation Order (binding)

1. Complete the Mandatory Claim Verification Gate in §9 before editing.
2. Add and validate the typed configuration and matching YAML values.
3. Extend provenance scanning with sender nonce and burst evidence.
4. Implement one shared maturity predicate and wire it into lineage termination and
   graph blacklist protection.
5. Apply feeder checks to every resolved non-infrastructure lineage node.
6. Expand lineage metadata persistence without changing the SQLite schema.
7. Propagate lineage from admission through fill and post-fill dump-watch.
8. Add deterministic incident replay and focused regression tests.
9. Run focused tests, then `poetry run mypy src/`,
   `poetry run black src/ --check`, `poetry run ruff check src/`, and
   `git diff --check`.

---

## 9) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent must:

1. Read the complete live implementations of every module in §3, not only the
   referenced line numbers.
2. Confirm the authoritative ownership and current signatures of
   `DeployerProvenance`, `DeployerLineage`, `_TransferTally`,
   `LaunchFilterDecision`, `FillResult`, `resolve_lineage()`,
   `_reject_feeder_syndicate_if_needed()`, `PonsDumpWatch.arm()`, and
   `PonsPostFillOrchestrator.on_fill()`.
3. Confirm the actual YAML merge order by inspecting `load_config()` and loading the
   effective `config/config.yaml` plus `bots/pons-sniper.yaml` configuration without
   printing secrets.
4. Verify the Pons factory address from the live database and Blockscout transaction
   data before relying on any address in the prompt.
5. Confirm the current shape of `pons_creator_funding_edges.metadata_json` and
   whether the expanded evidence can be added without schema or migration changes.
6. Confirm both dump-watch blacklist paths, including the zero-balance path, and
   distinguish them from creator-exit backfill.
7. Confirm current test locations and run the focused baseline tests before editing;
   record failures as pre-existing when applicable.
8. Compare current code against prompts `22`, `24`, `25`, `27`, and `28`. Prompt 28’s
   prior fan-in-only CEX boundary is superseded for this task by the verified
   age-plus-nonce evidence in this incident; live code remains authoritative.
9. If any claim, module name, signature, configuration relationship, or architectural
   assumption is inaccurate, stop that implementation slice, record the discrepancy
   in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and report it
   before editing.

---

## 10) Required Tests

Tests must be deterministic and must not depend on live Blockscout availability.

Required coverage:

- direct `PonsLaunchQualityConfig` defaults and effective YAML merge values;
- validation bounds for all new address-evaluation settings;
- sender nonce extraction only from transactions sent by the scanned address;
- lifetime and 300-second burst counts across pagination;
- mature high-nonce infrastructure classification;
- fresh high-fanout distributor classification as non-infrastructure;
- incomplete, truncated, malformed, and missing maturity evidence;
- complete-lineage evaluation where an ancestor, not the root or direct funder,
  triggers inbound/distinct/outbound/burst thresholds;
- incident replay rejection on `0xc266…`;
- traversal continuing to `0x57b0…` after `0xc266…` fails maturity;
- prior-Pons detection only for an outbound factory call by the scanned address;
- approval/buy/sell activity not setting prior-Pons state;
- graph blacklist protection for mature infrastructure using persisted metadata;
- fresh distributor blacklisting through the normal graph path;
- malformed or legacy metadata not creating a false CEX/bridge boundary;
- lineage propagation into every fill construction path and `_WatchState`;
- dump-watch graph calls containing creator and lineage addresses with
  `creator_dump_watch` reason;
- zero-balance dump handling proving blacklist propagation occurs before the early
  position-close return.

Run the focused Pons configuration, provenance, graph, launch-filter, trader,
post-fill, dump-watch, and incident-replay tests first. Then run the mandatory
repository source gates through Poetry and record every skipped or pre-existing
failure.

---

## 11) Acceptance Evidence Contract

The completion report must include:

1. Mandatory Claim Verification Gate results with actual current module paths,
   signatures, configuration values, and any discrepancies.
2. The verified Pons factory address and the evidence used to confirm it.
3. Effective merged YAML values for every new address-evaluation setting, with no
   secret values printed.
4. A findings-to-fix matrix mapping `PONS-ADDR-01` through `PONS-ADDR-10` to the
   implemented behavior and focused test.
5. Evidence that `0xc266…` is not classified as infrastructure and that the replay
   rejects it as a feeder ancestor.
6. Evidence that lineage traversal reaches `0x57b0…` and that approval/buy/sell
   activity does not produce `prior_pons_creator` without a factory call.
7. Evidence that nonce and burst values are derived within the existing bounded
   Blockscout scan and that no unbounded hot-path network calls were added.
8. Evidence that persisted metadata carries the maturity data required by graph
   blacklist protection and that legacy metadata is handled safely.
9. Evidence that `LaunchFilterDecision` lineage reaches `FillResult`,
   `PonsDumpWatch.arm()`, and `_WatchState`.
10. Evidence that dump-watch itself invoked graph blacklisting with
    `creator_dump_watch`, including the creator and propagated lineage addresses,
    independently of creator-exit backfill.
11. Focused pytest results and the outcomes of `mypy`, Black, Ruff, and
    `git diff --check`.

### Final verification caveat

Before writing a single line of code, double-check every claim and assumption in
this prompt against the current repository. Review the pertinent modules,
configuration files, tests, schemas, logs, and live database evidence. Confirm that
all referenced module names, function signatures, dataclass ownership, configuration
precedence, and architectural relationships are accurate. Flag every discrepancy or
uncertainty before proceeding with implementation. Live code and live configuration
override stale line numbers, prior prompt wording, and this prompt’s investigation
notes.
