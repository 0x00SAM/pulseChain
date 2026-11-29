# TASK TITLE: Pons Cold-Start On-Chain Fallback Reorder, Metadata Reuse, and Listener Ping-Stability Remediation

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, test seam, and behavior claim below is claimed from a prior
> investigation of live DegenScope modules; you must still **re-verify** each claim before
> editing (see Mandatory Claim Verification Gate). **Fail closed:** if any Codebase Anchor,
> task-order assumption, or behavior contract below does not match live code, stop that slice,
> append a dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and
> choose the nearest proven seam instead of inventing one. No MVP, "placeholder until capable",
> "follow-up later", or "temporary workaround" language for in-scope behavior — wire the
> production fix completely.
> Follow `AGENTS.md` / `CLAUDE.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, Pydantic v2, repo-relative portable paths,
> `PersistenceStore` ownership, and focused test-first verification).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** delay the overall launch filter until after unlock. The intended hot-path behavior is
> that filtering begins immediately so the trader is ready to fire as soon as unlock completes.
> Do **not** spend cold-start on-chain fallback RPC budget before the launch has passed the
> cheaper decoded/local quality gates.
> Do **not** introduce blanket multi-provider parallel fanout for all cold-start fallback RPC
> calls if the same outcome can be achieved with existing metadata, bounded existence checks, and
> targeted provider-order reuse. Rate-limit amplification on the snipe path is forbidden.
> Do **not** keep the current "close the socket on the first missed pong" behavior when a proven
> live-code baseline already exists that preserves active sockets during temporary pong stalls.
> Do **not** invent a new listener heartbeat model when `PumpfunListener` already contains the
> working activity-grace pattern. Reuse the proven behavior unless live claim verification proves
> it cannot apply.

> **Safety class.** This task touches trading-critical launch admission and real-time discovery.
> Treat every launch-filter timing decision and every listener reconnect policy as latency and
> capital sensitive. Favor proven existing patterns over new abstractions.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_20`
- **Task Type:** `implementation` (evidence-first; no ritual spike)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md` / `CLAUDE.md`
  - Prompt `19` (`pons_degenscope_port_19_pons_prior_launch_recency_gate.md`) for the current recency contract
  - Live modules: `degenscope_v2.pons.launch_filter`, `degenscope_v2.pons.rpc_client`, `degenscope_v2.monitoring.pons_listener`, `degenscope_v2.trading.pons_vault_trader`, `degenscope_v2.pumpfun.listener`, `degenscope_v2.core.config`
  - Live tests: `tests/test_pons_launch_filter.py`, `tests/test_pons_listener.py`, `tests/test_pons_vault_trader.py`, `tests/test_pons_rpc_rotation.py`, `tests/test_pumpfun_ping_activity_grace.py`, `tests/test_pons_ledger_wiring.py`
- **Depends on:** `pons_degenscope_port_19`
- **Finding coverage:** `PONS-STAB-01` … `PONS-STAB-10` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - `PonsVaultTrader` still starts launch filtering eagerly before unlock wait so the snipe path remains overlapped rather than serialized.
  - `PonsLaunchFilterEngine` no longer spends the optional cold-start on-chain fallback budget before decoded/local quality gates have already passed.
  - The cold-start on-chain fallback is reduced from a full-count scan to a decisive existence check that exits as soon as one prior qualifying launch is found.
  - The fallback reuses launch metadata already available at the listener seam so it does not require an avoidable receipt round trip when the needed values can be threaded directly.
  - The fallback remains bounded and rate-budget aware; it does **not** add a new generic "race every provider" behavior for all RPC calls.
  - `PonsListener` no longer closes sockets on the first missed pong when recent message activity already proves the lane is alive; it reuses the existing `PumpfunListener` activity-grace pattern instead of inventing a new heartbeat policy.
  - Pons WSS discovery still races provider classes exactly as it does today; the fix improves lane stability without removing the existing multi-lane design.
  - Focused tests prove the new gate ordering, existence-check behavior, notification metadata threading, and ping-grace close policy.
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and targeted pytest suites exit `0`.

---

## 2) Objective and Business Context

This task fixes two production issues discovered after the prompt `19` recency work landed.

First, the cold-start on-chain recency fallback is currently positioned too early inside
`PonsLaunchFilterEngine._evaluate_launch_impl()`. It runs before decoded/local gates such as
ticker-shape and social-link requirements, which means the system burns HTTP RPC budget on
launches that would have been rejected later by cheaper logic. This is the wrong order for a
latency-sensitive and rate-limited path. The correct behavior is still to start filtering
immediately when a launch arrives, but to defer the **optional** cold-start fallback sub-step
until the launch has already passed the cheaper gates.

Second, `PonsListener` currently closes a socket after the first missed pong. Live logs showed
near-simultaneous `ping_timeout` and `ws_connection_closed` events across multiple Pons lanes.
The codebase already contains a working pattern for this class of problem: `PumpfunListener`
tracks recent message activity and ignores a missed pong if the lane is still receiving frames.
Pons should port that proven behavior instead of forcing reconnect churn that can create avoidable
coverage gaps around close/open/re-subscribe windows.

This prompt is therefore a bounded remediation of:

1. launch-filter hot-path ordering and fallback efficiency, and
2. WSS lane heartbeat stability.

It is **not** a redesign of the Pons runtime, a new provider architecture, or a license to add
parallel RPC fanout everywhere.

---

## 3) Investigation Findings Matrix

| ID | Finding | Evidence (claimed paths — verify) | Production implication |
| --- | --- | --- | --- |
| `PONS-STAB-01` | `PonsVaultTrader._handle_launch_after_admission()` starts `launch_filter.evaluate_launch(...)` as a task before presign/unlock wait | `src/degenscope_v2/trading/pons_vault_trader.py` lines 417–426; `tests/test_pons_vault_trader.py` `test_handle_launch_presign_before_filter_await` | Preserve eager overlap; do **not** serialize the entire filter behind unlock |
| `PONS-STAB-02` | `PonsLaunchFilterEngine._evaluate_launch_impl()` currently runs cold-start on-chain fallback before decode/ticker/twitter/provenance/fingerprint gates | `src/degenscope_v2/pons/launch_filter.py` lines 257–354 | Reorder fallback later so cheap/local rejections happen first |
| `PONS-STAB-03` | The cold-start helper `_count_onchain_recent_prior_launches()` fetches a receipt and then scans chunked logs across the whole lookback window, returning a count even though the caller only needs `> 0` | `src/degenscope_v2/pons/launch_filter.py` lines 626–685 | Replace count-all behavior with an early-exit existence probe |
| `PONS-STAB-04` | `PonsListener._handle_log()` already parses `tx_hash`, `log_index`, and `block_number`, but only threads `tx_hash` and `log_index` into `PonsLaunchNotification` | `src/degenscope_v2/monitoring/pons_listener.py` lines 621–694 | Reuse listener metadata in the filter path so avoidable receipt lookups can be removed |
| `PONS-STAB-05` | `PonsListener` discovery is already raced across provider classes via `listener_wss_race_lanes()` and parallel lane tasks | `src/degenscope_v2/core/config.py` lines 1443–1482; `src/degenscope_v2/monitoring/pons_listener.py` lines 309–322; `tests/test_pons_rpc_rotation.py` lines 124–176 | Do not rewrite discovery as single-provider or invent a new race model; stabilize the existing one |
| `PONS-STAB-06` | `PonsRpcClient` HTTP RPC calls use sequential provider rotation under `post_json_rpc()`; only ranged `get_logs()` has a dedicated provider order helper today | `src/degenscope_v2/pons/rpc_client.py` lines 396–445 and 880–959 | Keep cold-start fallback rate-budgeted; use targeted provider-order reuse instead of blanket HTTP parallelism |
| `PONS-STAB-07` | `PonsListener._ping_loop()` closes the socket immediately on the first missed pong | `src/degenscope_v2/monitoring/pons_listener.py` lines 478–506 | Port a proven activity-grace close policy into Pons |
| `PONS-STAB-08` | `PumpfunListener` already implements the desired heartbeat behavior: track `last_ws_message_at`, ignore missed pongs when recent traffic proves liveness, and own the ping policy with `ping_interval=None` | `src/degenscope_v2/pumpfun/listener.py` lines 96–110 and 487–525; `tests/test_pumpfun_ping_activity_grace.py` | Reuse this exact behavioral pattern for Pons rather than inventing a new listener heartbeat design |
| `PONS-STAB-09` | `PonsListener` currently parses `block_number` from subscription logs and persists it into `EventPayload.payload`, proving the listener seam already has richer launch metadata than the notification dataclass exposes | `src/degenscope_v2/monitoring/pons_listener.py` lines 652–683; `tests/test_pons_listener.py` event-persist assertions | Thread the same metadata through the notification contract and update dependent tests/helpers accordingly |
| `PONS-STAB-10` | Existing focused tests already cover prompt `19` recency behavior, WSS race-lane structure, and overlapped filter/presign ordering | `tests/test_pons_launch_filter.py`, `tests/test_pons_listener.py`, `tests/test_pons_vault_trader.py`, `tests/test_pons_rpc_rotation.py` | Extend the nearest existing suites; do not invent unrelated test files if current coverage seams already exist |

---

## 4) Codebase Anchors (verify before edit)

- `src/degenscope_v2/pons/launch_filter.py`
  - `PonsLaunchFilterEngine.evaluate_launch()`
  - `PonsLaunchFilterEngine._evaluate_launch_impl()`
  - current cold-start helper `_count_onchain_recent_prior_launches()`
- `src/degenscope_v2/pons/rpc_client.py`
  - `PonsRpcClient.get_transaction_receipt()`
  - `PonsRpcClient.get_logs()`
  - `PonsRpcClient.get_logs_chunked()`
  - `PonsRpcClient.post_json_rpc()`
  - `_logs_provider_order()`
- `src/degenscope_v2/monitoring/pons_listener.py`
  - `PonsLaunchNotification`
  - `_LaneRuntimeState`
  - `PonsListener.run()`
  - `PonsListener._lane_loop()`
  - `PonsListener._ping_loop()`
  - `PonsListener._recv_log_notification()`
  - `PonsListener._handle_log()`
- `src/degenscope_v2/pumpfun/listener.py`
  - `_last_ws_message_at`
  - `_ping_activity_grace_seconds`
  - `_ping_timeout_should_close()`
  - `_ping_loop()`
- `src/degenscope_v2/trading/pons_vault_trader.py`
  - `_handle_launch_after_admission()`
- `src/degenscope_v2/core/config.py`
  - `PonsRpcConfig.listener_wss_race_lanes()`
  - `PonsLaunchQualityConfig` current cold-start fallback fields
- Tests:
  - `tests/test_pons_launch_filter.py`
  - `tests/test_pons_listener.py`
  - `tests/test_pons_vault_trader.py`
  - `tests/test_pons_rpc_rotation.py`
  - `tests/test_pumpfun_ping_activity_grace.py`
  - `tests/test_pons_ledger_wiring.py`

---

## 5) Scope Contract

### In Scope

1. Reordering the optional cold-start on-chain fallback inside `PonsLaunchFilterEngine` so it only runs after the cheaper decoded/local quality gates have already passed.
2. Replacing the current full-count cold-start helper with a decisive existence probe that exits on the first qualifying prior launch.
3. Reusing listener-available launch metadata in the notification/filter path to remove avoidable receipt work from the fallback when the needed values are already available at ingest time.
4. Improving the Pons WSS ping policy by porting the proven `PumpfunListener` activity-grace behavior into `PonsListener`.
5. Updating focused tests and helper constructors impacted by notification contract changes or listener-heartbeat behavior changes.
6. Running targeted pytest plus `mypy`, `black --check`, and `ruff check`.

### Out of Scope

- Moving the entire launch filter behind unlock wait.
- Replacing WSS race lanes with a different discovery architecture.
- Adding new persistence tables, Redis keys, or ledger schemas.
- Turning every Pons HTTP RPC method into a multi-provider parallel race.
- Changing vault trading strategy, unlock timing math, or operator command semantics.
- Modifying non-Pons listeners except where `PumpfunListener` is read as a pattern reference.

### Non-Goals

- No new operator-facing config unless live claim verification shows an existing pattern requires it.
- No broad heartbeat framework abstraction spanning all listeners.
- No "best effort" fallback that masks an architectural discrepancy without documenting it.

---

## 6) Behavior Contract

### Change 1: Preserve eager filter overlap, but move the cold-start fallback later within the filter pipeline

- **Current:** `PonsVaultTrader._handle_launch_after_admission()` starts `evaluate_launch()` immediately and awaits the result only after unlock readiness. Inside `PonsLaunchFilterEngine._evaluate_launch_impl()`, the optional cold-start on-chain fallback runs before decode/ticker/twitter/provenance/fingerprint gates.
- **Required:**
  - Keep the eager task start in `PonsVaultTrader` intact.
  - Reorder the internals of `PonsLaunchFilterEngine._evaluate_launch_impl()` so the optional cold-start on-chain fallback executes only after:
    - storage-backed creator-summary checks have already passed,
    - launch params have been decoded,
    - tier/ticker/Twitter-required gates have already passed,
    - provenance and fingerprint gates have already passed, and
    - the launch is still otherwise buy-eligible.
  - Preserve the current fail-closed reject contract for any decisive gate that fires earlier.
- **Pattern reference:** Existing eager overlap in `PonsVaultTrader._handle_launch_after_admission()` and its regression test `test_handle_launch_presign_before_filter_await`; existing staged gate structure already present in `PonsLaunchFilterEngine`.
- **Integration:** This keeps the hot path overlapped with unlock while ensuring the optional cold-start fallback no longer consumes HTTP budget on launches that cheaper gates would reject.

### Change 2: Replace the count-all cold-start helper with a bounded existence probe

- **Current:** The cold-start helper fetches a receipt, scans chunked logs over the full lookback window, decodes all matching launch logs, and returns a count.
- **Required:**
  - Replace the current helper contract with a decisive existence-oriented contract that returns whether a qualifying prior launch exists, not how many exist.
  - Preserve all existing exclusion semantics:
    - exclude the current token,
    - exclude the current transaction itself,
    - exclude later transactions in the same block,
    - ignore malformed/unparseable logs.
  - Traverse the lookback window in a way that can stop as soon as one qualifying prior launch is found rather than decoding the entire window when not necessary.
  - Preserve the existing rejection surface in `_evaluate_launch_impl()` (`recent_prior_launch`, fail-closed on positive match, fail-open on timeout/failure).
- **Pattern reference:** Existing "return as soon as a decisive winner exists" behavior in Pons broadcast race paths (`broadcast_raw_parallel()` / `race_send_raw_sync()`), combined with the existing `_reject_decision()` boundary contract in `launch_filter.py`.
- **Integration:** This reduces both latency and rate-limit cost for the same product decision.

### Change 3: Reuse launch metadata already available at the listener seam

- **Current:** `PonsListener._handle_log()` already parses launch-log metadata including `block_number`, `tx_hash`, and `log_index`, but `PonsLaunchNotification` exposes only `tx_hash` and `log_index`. The filter fallback therefore needs an extra receipt read to recover block context.
- **Required:**
  - Extend the launch-notification contract so the filter path can receive the launch metadata it needs directly from the listener seam.
  - Reuse values already available in `_handle_log()` rather than re-deriving them later through avoidable HTTP calls.
  - If the raw subscription log payload provides additional ordering metadata needed by the cold-start helper, thread it through the same notification seam after verifying the live payload shape.
  - Update all affected helpers/tests that construct `PonsLaunchNotification` manually so the contract remains coherent everywhere it is used.
- **Pattern reference:** `PonsListener._handle_log()` already parses and persists `block_number` into `EventPayload.payload`; existing test helpers in `tests/test_pons_listener.py`, `tests/test_pons_ledger_wiring.py`, `tests/pons_parity_support.py`, and `tests/test_pons_vault_trader.py` already centralize notification construction.
- **Integration:** This removes an unnecessary RPC round trip from the fallback path and keeps the listener as the authoritative source of launch-ingest metadata.

### Change 4: Keep the cold-start HTTP fallback rate-budgeted; do not add blanket parallel fanout

- **Current:** Pons HTTP RPC uses sequential provider rotation under `post_json_rpc()`. Ranged logs already use a dedicated provider-order helper via `_logs_provider_order()`.
- **Required:**
  - Keep the cold-start fallback bounded under the existing timeout budget semantics.
  - Reuse or extend the existing "dedicated provider ordering for a specific RPC shape" pattern where it materially helps this fallback path.
  - Do **not** introduce a new generic "race all providers in parallel" behavior for every receipt or log call unless live claim verification proves there is no lower-cost fix and the prompt’s non-amplification rule can still be honored.
  - Prefer correctness and reduced call count over brute-force concurrency.
- **Pattern reference:** `_logs_provider_order()` in `PonsRpcClient` already separates ranged-log provider preference from the generic rotation path; WSS race-lane design in `PonsRpcConfig.listener_wss_race_lanes()` is a different seam and must not be copied blindly onto HTTP fallback calls.
- **Integration:** This keeps the fix aligned with current provider-selection patterns and avoids turning a latency remediation into a rate-limit regression.

### Change 5: Port the `PumpfunListener` activity-grace ping policy into `PonsListener`

- **Current:** `PonsListener._ping_loop()` closes the socket on the first missed pong. `PumpfunListener` instead tracks `last_ws_message_at`, applies `_ping_timeout_should_close()`, and ignores a missed pong when recent traffic proves the lane is still alive.
- **Required:**
  - Add the same liveness-tracking concept to Pons lanes:
    - record the time of the most recent successfully received message,
    - define an activity-grace window using the PumpfunListener pattern,
    - on missed pong, keep the socket open when recent traffic proves the lane is active,
    - only close when the lane is both missing pongs and idle beyond the grace window.
  - Align the Pons websocket connect call with the same "application owns ping policy" behavior used by PumpfunListener after verifying the live connect options.
  - Preserve existing lane coverage-window recording and reconnect/backoff behavior; the change is about avoiding unnecessary closes, not rewriting recovery ownership.
- **Pattern reference:** `PumpfunListener` fields `_last_ws_message_at` and `_ping_activity_grace_seconds`, plus `_ping_timeout_should_close()` and `_ping_loop()`; `tests/test_pumpfun_ping_activity_grace.py`.
- **Integration:** This reduces reconnect churn and protects launch coverage during temporary pong stalls while keeping the existing multi-lane Pons discovery architecture intact.

### Change 6: Focused regression tests and contract updates

- **Required:**
  - Extend `tests/test_pons_launch_filter.py` to prove:
    - the optional cold-start fallback is **not** invoked when earlier decoded/local gates already reject the launch,
    - the cold-start helper now behaves as a decisive existence probe rather than requiring a full-count scan,
    - fail-open timeout semantics remain intact,
    - any metadata-threading change is exercised through the filter path.
  - Extend `tests/test_pons_listener.py` to prove:
    - notification objects carry the required launch metadata after the contract update,
    - the Pons ping timeout decision follows the same active-vs-idle close semantics as Pumpfun.
  - Preserve and, if needed, minimally adjust trader overlap tests in `tests/test_pons_vault_trader.py` so the eager filter-start behavior remains locked.
  - Update any affected helper constructors in `tests/test_pons_ledger_wiring.py`, `tests/pons_parity_support.py`, and `tests/test_pons_vault_trader.py`.
  - Reuse the shape and intent of `tests/test_pumpfun_ping_activity_grace.py` rather than inventing a novel assertion style for the same behavior.
- **Pattern reference:** Existing prompt `19` cold-start tests in `tests/test_pons_launch_filter.py`; existing `PonsLaunchNotification` contract tests in `tests/test_pons_listener.py`; existing eager-overlap regression in `tests/test_pons_vault_trader.py`; existing ping-grace tests in `tests/test_pumpfun_ping_activity_grace.py`.
- **Integration:** Tests must prove both correctness and that the fix did not regress the intended hot-path overlap.

---

## 7) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§10).
2. Re-read prompt `19` and confirm the current recency contract before editing.
3. Update `PonsLaunchNotification` and listener metadata threading first so downstream call sites can compile against the final contract.
4. Port the PumpfunListener activity-grace heartbeat behavior into `PonsListener`.
5. Rework `PonsLaunchFilterEngine` gate ordering so the optional cold-start fallback runs only after cheaper gates pass.
6. Replace the current count-all cold-start helper with a decisive existence probe that reuses listener metadata where available.
7. Make any minimal `PonsRpcClient` provider-order adjustments required by the bounded fallback path; do not widen scope into generic RPC fanout redesign.
8. Update and run focused tests.
9. Run `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`.

---

## 8) Verification Plan

### Targeted pytest first

- `poetry run pytest tests/test_pons_launch_filter.py -q`
- `poetry run pytest tests/test_pons_listener.py -q`
- `poetry run pytest tests/test_pons_vault_trader.py -q`
- `poetry run pytest tests/test_pons_rpc_rotation.py -q`
- `poetry run pytest tests/test_pumpfun_ping_activity_grace.py -q`
- If notification-constructor changes require it, run the nearest affected helper/ledger tests as well.

### Static gates

- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`

### Acceptance evidence required in completion chat

1. Mandatory Claim Verification Gate outcome.
2. Exact summary of how the cold-start fallback ordering changed.
3. Exact summary of how the fallback helper contract changed.
4. Exact summary of which launch metadata fields were threaded through the notification seam.
5. Exact summary of the Pons listener heartbeat changes and the Pumpfun baseline used.
6. Targeted test outcomes.
7. Static gate outcomes.
8. Any discrepancy-log entry created during implementation.

---

## 9) Evidence-First Notes

- No new spike is required **before** implementation if the live code still matches the findings above. The proven baseline for the ping fix already exists in `PumpfunListener`, and the cold-start fallback issue is visible directly in live Pons modules and tests.
- A new spike is allowed only if Mandatory Claim Verification uncovers a material uncertainty that cannot be resolved through live code, existing tests, or current log evidence.
- If a new spike becomes necessary, keep it bounded to the unresolved seam and record only machine-readable artifacts under `playground/out/`; narrative remains in completion chat.

---

## 10) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-open the live modules named in Codebase Anchors.
2. Confirm that `PonsVaultTrader._handle_launch_after_admission()` still creates the launch-filter task before presign/unlock wait.
3. Confirm that `PonsLaunchFilterEngine._evaluate_launch_impl()` still runs the optional cold-start fallback before decode/local gates in the current branch.
4. Confirm that the cold-start helper still performs receipt lookup plus chunked ranged-log scanning and returns a count-like outcome rather than a decisive existence outcome.
5. Confirm that `PonsListener._handle_log()` still parses richer metadata than `PonsLaunchNotification` exposes.
6. Confirm that `PonsListener._ping_loop()` still closes on first missed pong.
7. Confirm that `PumpfunListener` still contains `_last_ws_message_at`, `_ping_activity_grace_seconds`, `_ping_timeout_should_close()`, and the "ignore active missed pong" behavior.
8. Confirm the exact current set of tests/helpers that construct `PonsLaunchNotification`.
9. Confirm that no newer prompt in `Resources/prompts/pons_degenscope_port/` has already superseded this slice.
10. If any module name, function signature, dataclass field set, or architectural relationship described in this prompt is inaccurate, stop that slice, report the discrepancy, and record it in `03_discrepancy_log.md` before proceeding.

---

## 11) Final Caveat — Claim Verification Before Any Edit

Before writing a single line of code, double-check every claim and assumption in this prompt
against the live codebase. Review the pertinent modules, confirm that the module names, function
signatures, dataclass fields, and architectural relationships referenced here are still accurate,
and flag any discrepancy or uncertainty immediately. Live code wins over this prompt. If any
instruction here is misaligned with the current branch, document that mismatch before
implementation instead of forcing the code to fit an outdated description.
