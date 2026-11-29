# TASK: Pons Live-Proven Provenance Throughput and Handle-Lifecycle Remediation

> **Executor weakness header — read first.** This is P0 trading-admission work. It is binding only after section 12 succeeds against the live checkout. Preserve fail-closed provenance and unlock-boundary admission. Do not replace a measured bottleneck with a guessed provider, timeout, policy, or concurrency change.

## 1) Task Metadata

- **Repository / prompt id:** DegenScope-V2-Production / `pons_degenscope_port_33`
- **Task type / priority:** evidence-first implementation / P0
- **Depends on:** prompts `20`, `30`, `31`, and `32`; landed behavior is a regression boundary, not permission to duplicate it.
- **Done when:** the two required Blockscout root scans and conditional on-chain recency probe have no avoidable serialization; every coalesced provenance consumer releases its handle; abandoned work stops after its last consumer leaves; admission safety is unchanged.

## 2) Objective and business context

Pons correctly fails closed at unlock when provenance is incomplete, but live evidence shows avoidable serial work and orphaned resolver work reduce the launches evaluated before unlock. Correct those measured throughput faults without allowing a buy or alert on partial, timeout, malformed, provider-error, truncated, or unresolved lineage. The `7.0s` provenance admission budget remains the hard safety boundary; the `1.5s` optional recency sub-budget does not make provenance optional. Improve scheduling and ownership rather than waiting longer.

## 3) Investigation Findings Matrix

Reconfirm every row before editing. Measurements describe observed provider behavior, not a promise that a future p90 is identical.

| ID | Verified live finding and evidence | Required production consequence |
| --- | --- | --- |
| `PONS-THR-01` | `_resolve_uncached_impl()` serializes v2 `transactions` and `internal-transactions`. `pons_current_cohort_provenance_semantic_live_three/summary.json` measured serial production parsing at 11.76s, 7.67s, and 10.31s. | Submit the two independent required root scans concurrently; keep serial traversal inside each endpoint. |
| `PONS-THR-02` | The same live production parser measured overlap at 6.98s, 4.97s, and 5.05s. Candidate, age/activity, nonce, six feeder metrics, route/contract flags, page/trace counts, truncation, and merged decision evidence matched exactly. | Use only this request-preserving overlap; await both before complete/safe classification. |
| `PONS-THR-03` | Raw concurrent walls were variable at 5.17s, 5.29s, and 2.38s; the unchanged resolver timed out on two addresses. Artifact: `pons_current_cohort_provenance_strategy_live_three/summary.json`. | Do not claim p90 below the 5.59s unlock-wait p50 without a post-change live sample; do not relax safety or inflate a budget to conceal a miss. |
| `PONS-THR-04` | The conditional recency fallback runs before provenance. First-hour logs had 31 fallback timeouts and 0.9–2.3s pre-provenance duration; effective timeout is 1.5s. | Start that existing conditional fallback and provenance together after cheap gates; require their established outcomes before allow. |
| `PONS-THR-05` | `resolve()` has address-keyed waiter accounting and last-waiter cancellation; `resolve_with_handle()` shares in-flight work but does not acquire/release that accounting. | Add explicit, idempotent handle-consumer release using the existing in-flight/waiter pattern, not another owner or map. |
| `PONS-THR-06` | A live log join found 26 admission timeouts later completing; 17 ran more than one further second; a 31-page resolver ran 150.5s, 143.5s after the filter deadline. | Timeout, cancellation, invalid outcome, and known-unsafe early return release their handle; cancel only after the final coalesced consumer leaves. |
| `PONS-THR-07` | The configured-endpoint handle probe remained pending after a 2.0s admission-style deadline until explicit probe cleanup. Artifact: `pons_handle_cancellation_live/summary.json`. | Verify cancellation propagation, pool release, and no interruption of another consumer. |
| `PONS-THR-08` | V2 accepts current `items_count=50`; 100 returned HTTP 422, and both endpoints had a next page for the long case. Artifact: `pons_blockscout_page_size/summary.json`. | Preserve page size 50, page cap, and serial per-endpoint pagination. |
| `PONS-THR-09` | HTTP/2 negotiated but one of three pairs was 6.00s. Artifact: `pons_current_cohort_provenance_http2_live/summary.json`. | Preserve current transport/client configuration; do not enable HTTP/2. |
| `PONS-THR-10` | First-hour resolver queue wait was zero; the shared client already owns cache, coalescing, request/resolution semaphores, concurrency 8, and connections 16. | Do not raise semaphores, connections, retries, or timeouts. Remove serial and abandoned work first. |

## 4) Spike Reference Matrix

All rows are live endpoint probes, never mock-transport evidence.

| Artifact | Verdict and permitted use |
| --- | --- |
| `playground/out/pons_current_cohort_provenance_semantic_live_three/summary.json` | **Proceed:** concurrent root requests preserve complete parsed/merged evidence. |
| `playground/out/pons_current_cohort_provenance_strategy_live_three/summary.json` | **Proceed:** overlap removes serial wall time; provider latency remains variable. |
| `playground/out/pons_handle_cancellation_live/summary.json` | **Proceed:** un-released handles leave live work pending after deadline. |
| `playground/out/pons_blockscout_page_size/summary.json` | **No-go:** page-size tuning is not available. |
| `playground/out/pons_current_cohort_provenance_http2_live/summary.json` | **No-go:** transport change lacks reliable tail benefit. |

## 5) Codebase Anchors

- `AGENTS.md`, `pyproject.toml`, `.cursor/rules/project-rules-and-memories.md`, prompts `20`, `30`, `31`, `32`, and `03_discrepancy_log.md`.
- `src/degenscope_v2/pons/deployer_provenance.py` — `ProvenanceResolutionHandle`, `resolve()`, `resolve_with_handle()`, `_resolve_uncached()`, `_resolve_uncached_impl()`, `_scan_v2_history()`, `_get_v2_address_endpoint()`, `close()`, cache/coalescing maps, and resolution metrics.
- `src/degenscope_v2/pons/launch_filter.py` — `_evaluate_launch_impl()`, conditional fallback, named-task gathering, `_resolve_provenance()`, `_resolve_lineage()`, and fail-closed decision paths.
- `src/degenscope_v2/trading/pons_vault_trader.py` — eager filter task, presign/unlock order, and every filter cancellation/invalid-result path; `src/degenscope_v2/pons/runtime.py` for lifecycle ownership.
- `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, `PonsLaunchQualityConfig`, and the actual loader for effective provenance/fallback/unknown-lineage/retry/connection values.
- Existing focused Pons provenance, launch-filter, vault-trader, and config tests.

## 6) Scope Contract

**In scope:** request-preserving root overlap; joined recency/provenance start after cheap gates; coalesced-handle release and last-consumer cancellation; low-cardinality timing/cancellation evidence; focused tests, configuration-merge verification, and post-change live probes.

**Out of scope:** a provider, route detector, chain list, adapter, scheduler, schema, Redis key, ad hoc HTTP/SQLite owner; HTTP/2, page-size, retry, request timeout, seven-second deadline, semaphore, or connection tuning; parallel ancestor hops, speculative requests, router/feeder/maturity/cross-chain policy changes; any buy or alert on an incomplete filter.

## 7) Behavior Contract

### Change 1: Overlap required root endpoint scans

Within `_resolve_uncached_impl()`, submit exactly the existing external `transactions` scan and internal `internal-transactions` scan together through the shared client/request semaphore. Await both before forming a complete or safe result. Each scan retains page order/cap, parameters, retries, parser, parent-trace behavior, and cancellation propagation. Preserve existing result algebra for success, provider error, malformed response, timeout, empty result, and truncation. Complete safe/no-material/maturity still requires both complete endpoint signals; an existing hot unsafe result remains unsafe; cancellation is re-raised rather than converted to success.

**Pattern reference:** `_scan_v2_history()` for serial pagination/parser; `_merge_transfer_tallies()` for complete evidence; `_resolve_uncached()` for shared semaphores/cache/metrics/cancellation; existing `asyncio.gather()` use in `_evaluate_launch_impl()`.

### Change 2: Overlap conditional cold recency with provenance

Keep the current condition and cheap-gate placement of the on-chain recency fallback. Once it applies, start it and provenance in the same admission phase rather than awaiting fallback first. Consume both before an allow: positive recency retains its rejection; its existing timeout/failure meaning remains, but cannot override provenance failure into allow. Provenance exception, invalid task result, timeout, partial lineage, and denial retain their current fail-closed path. Await or cancel every started task on every early return and outer cancellation. Do not move the fallback earlier, fan out providers, or change its 1.5-second value.

**Pattern reference:** current conditional fallback and named-task gather in `_evaluate_launch_impl()`; eager filter and unlock-boundary cancellation ordering in `PonsVaultTrader`.

### Change 3: Make coalesced handles lifecycle-safe

Obtaining a non-cached `ProvenanceResolutionHandle` must acquire a tracked consumer of the address-keyed shared resolution; releasing it must be explicit and idempotent. Reuse `resolve()` waiter decrement, shielding, in-flight cleanup, and last-waiter cancellation. Every handle consumer releases in a finally-equivalent path after full success, hot unsafe, timeout, exception, invalid outcome, caller cancellation, or filter/trader cancellation. A release cannot interrupt another handle or `resolve()` consumer. Completed/final-release cleanup removes in-flight and hot-future bookkeeping consistently; cached/invalid-address handles are safe no-op releases. Preserve `CancelledError`, lifecycle-owned close, and do not expose raw task cancellation to callers.

**Pattern reference:** `PonsDeployerProvenanceClient.resolve()` consumer lifecycle and `close()` cleanup; current `ProvenanceResolutionHandle` hot/full awaitables.

### Change 4: Keep the hierarchy calibrated and measurable

Keep 7.0s as the admission deadline, the fallback sub-budget, and current retry count. Add/preserve structured low-cardinality evidence for root overlap wall time, endpoint status, fallback/provenance overlap, admission-deadline outcome, handle release cause, and final-consumer cancellation. Do not log payloads, secrets, or raw addresses as metric labels. Distinguish admission-blocking work from work cancelled after losing every consumer; neither is authorization to extend the deadline.

**Pattern reference:** current Pons `structlog` stage events, resolver metrics, vault unlock-boundary events, and provenance-client lifecycle.

## 8) Implementation Rules

1. Preserve shared client/cache/semaphores/coalescing keys, first-page parsing, parent tracing, graph metadata, and serial per-lineage traversal.
2. Change direct Pydantic defaults and both Pons YAML layers only if a verified configuration contract changes; no such timeout/concurrency change is authorized here.
3. Deterministic tests prove source contracts after code; live probes alone prove Blockscout/provider latency and semantics. Do not present mocks as provider proof.
4. Do not restart the application without separate authority or claim runtime improvement before a bounded post-change live probe finishes.

## 9) Verification Plan

Run focused tests first for: concurrent root start plus serial endpoint pagination and exact merged evidence; every existing endpoint error/truncation/cancellation case; concurrent recency/provenance after cheap gates including positive recency, fallback timeout/failure, invalid result, provenance exception, and early-return cleanup; two handle consumers plus mixed `resolve()`/handle consumers, one-consumer timeout/cancellation, remaining-consumer completion, and final-consumer cleanup; vault pending/invalid/denied filter behavior that cancels, releases presign, suppresses alert, and never broadcasts post-unlock.

After tests, run a bounded sanitized live probe against configured Blockscout v2 using actual unresolved-cohort addresses and the production parser. It compares serial-equivalent evidence to implemented overlap and records endpoint status, page/trace count, request count, cache/coalescing state, wall time, and cleanup outcome. Report p50/p90 only with sample size and cohort/window. If p90 remains above the 5.59-second target, preserve fail-closed policy, record the shortfall, and mark further provider intervention `unknown-needs-spike`.

Run Poetry focused pytest, `mypy src/`, Black check, Ruff check, and `git diff --check`; separate pre-existing/skipped failures.

## 10) Acceptance Evidence Contract

- Live comparison preserves every complete root evidence field; overlap does not fabricate completeness.
- Fallback and provenance overlap, while allow still waits for both established outcomes.
- Final-consumer release stops resolver work; another coalesced consumer continues.
- No unresolved filter state buys or alerts at unlock; no unapproved config/provider/page/HTTP2/schema/traversal diff.
- Completion includes effective config, test outputs, live artifact, timing sample, discrepancy entries, and the traceability matrix below.

## 11) Requirement Traceability and Deliverables

Deliver source/focused-test changes only for sections 7–9, a sanitized post-change artifact under `playground/out/`, and this matrix in completion chat:

| Requirement | Findings | Evidence |
| --- | --- | --- |
| Concurrent root scans | `PONS-THR-01`–`03` | files, tests, live semantic comparison |
| Fallback/provenance overlap | `PONS-THR-04` | files, tests, effective config |
| Handle release/coalescing safety | `PONS-THR-05`–`07` | files, lifecycle tests, live cleanup probe |
| Rejected alternatives remain rejected | `PONS-THR-08`–`10` | diff/config review and artifacts |

## 12) Mandatory Claim Verification Gate — before any code

Before writing a single line, re-read the pertinent source, tests, configuration, logs, database/session owners, live artifacts, prior Pons prompts, and relevant git history. Confirm every module name, signature, dataclass field, configuration key, gate order, provider endpoint, timeout, semaphore, cache/coalescing relationship, lifecycle owner, handle call site, and cancellation path named here. In particular, verify whether `resolve_with_handle()` shares waiter accounting with `resolve()` before designing release semantics.

Flag any discrepancy, stale finding, changed provider behavior, uncertain ownership, or unverified assumption before the affected slice. Live code and effective configuration override this prompt. Do not silently invent an architecture, criterion, latency target, provider contract, or fallback behavior to fill a gap.
