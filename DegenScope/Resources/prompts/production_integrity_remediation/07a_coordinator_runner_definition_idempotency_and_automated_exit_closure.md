# Coordinator Runner Definition Idempotency and Automated Exit Closure

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_07a`
- **Priority:** P0
- **Finding coverage:** SOAK-F01, SOAK-F02, SOAK-F16
- **Depends on:** `07_local_soak_remediation_overview.md`
- **Primary output:** coordinator buy/sell paths resilient to `idx_runner_definitions_semantic_uq` duplicates; insider-dump panic sell can reach sell submission and lifecycle closure
- **Allowed production change:** bounded changes to `src/degenscope_v2/trading/coordinator.py`, persistence runner-definition seam, focused tests, sanitized soak replay artifacts

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Panic sell triggered but position stayed open | `coordinator_panic_sell_triggered` for `BbqcCTGs636JroA92xMdFJuWrGat4DWv5NuccmKcBAGS` at `2026-07-02T15:19:34Z` onward; `coordinator_exit_signal` with `action=panic_sell` repeated 1,000+ times | repo-verified |
| Sell never submitted | 0 sell rows in `trades_taken` for mint; 1 confirmed buy via Jupiter (`PcWwyfgH…`) | repo-verified |
| Runner semantic uniqueness failure | 1,048 log lines matching `semantic_uq` in `logs/components/trading.log`; `coordinator_loop_error` and `safety_poll_event_failed` with `UNIQUE constraint failed: index 'idx_runner_definitions_semantic_uq'` | repo-verified |
| Position lifecycle stuck | `positions` row: `status=open`, `lifecycle_status=open_active`, `lifecycle_reason=insider_dump_detected: cabal exit detected`, `insider_dump_detected=1`, last update `2026-07-02T15:59:22Z` | repo-verified |
| Manual path already idempotent | `telegram/trade_executor.py` defines `_record_runner_definition_idempotent` catching `idx_runner_definitions_semantic_uq` and reusing `definition_id` | repo-verified |
| Coordinator path not idempotent | `coordinator.py` calls `store.record_runner_definition` directly on buy and sell execution paths | repo-verified |
| Buy succeeded before exit failure | Bags primary 401 → Jupiter fallback; separate owner `07b` for bearer restoration | repo-verified |

## Objective and Business Context

During local soak, Scalping correctly detected insider dumps immediately after entry and chose panic sell. The position remained open not because strategy logic chose to hold through drawdown, but because sell execution failed before trade submission on runner-definition persistence. This is a production safety defect: the system can enter live positions but cannot reliably exit under the highest-priority risk signal.

The proposed fix direction is to align coordinator automated execution with the manual trade runner-definition contract already present in the codebase. This must be investigated and implemented as an architectural parity fix, not a one-off exception handler for a single mint.

## Codebase Anchors

- `src/degenscope_v2/trading/coordinator.py` — `_handle_insider_dump_detected`, `_handle_position_refresh`, `_execute_sell`, `_execute_buy`, `record_runner_definition` call sites
- `src/degenscope_v2/telegram/trade_executor.py` — `_record_runner_definition_idempotent`
- `src/degenscope_v2/persistence/store.py` — `record_runner_definition`, `_store_runner_definition`
- `src/degenscope_v2/persistence/migrations/005_bags_runner_truth_ledger.sql` — `idx_runner_definitions_semantic_uq`
- `src/degenscope_v2/trading/strategies/scalping.py` — panic sell priority on insider dump
- `logs/components/trading.log`, `data/degenscope.db` — soak evidence for replay validation

## Scope Contract

### In Scope

- Investigate and close semantic runner-definition duplicate handling on coordinator automated buy and sell paths
- Ensure insider-dump panic sell can progress through runner recording to sell route evaluation and trade persistence
- Add focused regression coverage for duplicate semantic runner on sell retry
- Save sanitized replay or test evidence under `playground/out/coordinator_runner_idempotency_exit/`

### Out of Scope

- Changing Scalping insider-dump detection thresholds
- Bags bearer token restoration (`07b`)
- Telegram alert delivery (`07c`, `07d`)
- Manual trade policy or capital reserve changes
- Remote production deploy

### Non-Goals

- Do not disable `idx_runner_definitions_semantic_uq` or weaken runner truth ledger
- Do not swallow sell failures without structured logging and lifecycle state
- Do not assume manual and coordinator runner definitions are identical without reading `_runner_definition_for_strategy`

## Behavior Contract

1. **Coordinator runner-definition semantic idempotency**
   **Current Behavior:** Coordinator buy and sell execution paths call `PersistenceStore.record_runner_definition` directly; duplicate semantic inserts raise `idx_runner_definitions_semantic_uq` and abort the coordinator loop before sell submission.
   **Required Behavior:** Investigate whether coordinator paths should reuse the same idempotent contract as manual trades: persist runner definition, and on semantic duplicate reuse the deterministic `definition_id` without aborting execution.
   **Input/Output Contract:** Input is a `RunnerDefinition` built for a strategy/mint/route context; output is a stable `runner_definition_id` usable by opportunity and trade persistence regardless of prior insert.
   **Integration points:** `_execute_buy`, `_execute_sell`, `_ensure_bags_opportunity_observation`, `_record_bags_opportunity_decision`, runner outcome ledger writes.
   **Pattern reference:** `src/degenscope_v2/telegram/trade_executor.py` (`_record_runner_definition_idempotent`), `src/degenscope_v2/persistence/store.py` (`record_runner_definition`), migration `005_bags_runner_truth_ledger.sql`.

2. **Insider-dump panic sell must reach sell attempt**
   **Current Behavior:** `_handle_insider_dump_detected` logs `coordinator_panic_sell_triggered` and calls `_execute_sell` with `close_account=True`, but soak shows repeated triggers without `trades_taken` sell rows when semantic uniqueness fails upstream.
   **Required Behavior:** After fix, insider dump on an open Scalping position must produce a durable sell attempt record (success, fail-closed, or explicit degraded outcome) and must not leave the coordinator loop in a tight error/retry storm without operator-visible reason.
   **Input/Output Contract:** Input is `insider_dump_detected` event with position context; output is sell trade row or documented execution failure with reason codes preserved in opportunity/runner ledger.
   **Integration points:** `_handle_insider_dump_detected`, strategy `should_exit`, trading router sell path, position lifecycle updates.
   **Pattern reference:** `coordinator.py` insider dump handler and `coordinator_exit_signal` logging on position refresh; Scalping panic-sell priority documented in strategy module.

3. **Lifecycle truth under failed exit**
   **Current Behavior:** Position remains `open_active` with `last_decision_action=panic_sell` while sell path errors repeat.
   **Required Behavior:** Investigate whether lifecycle fields should distinguish “wants panic sell” vs “exit executed” vs “exit blocked by infrastructure error” so operators and downstream alerts (`09b`) have an accurate state.
   **Input/Output Contract:** Input is position refresh and decision events; output is lifecycle status/reason that matches durable trade truth.
   **Integration points:** `positions` table lifecycle columns, coordinator position refresh handlers, persistence store position updates.
   **Pattern reference:** Bags durable position lifecycle patterns in prompt-pack `10a` and existing `positions.lifecycle_status` usage in coordinator.

4. **Error isolation on coordinator hot loop**
   **Current Behavior:** `coordinator_loop_error` with `exc_info` aborts processing; `safety_poll_event_failed` repeats the same semantic error on replay.
   **Required Behavior:** Semantic duplicate on runner definition must be classified as recoverable/idempotent, not as a fatal coordinator loop error.
   **Input/Output Contract:** Input is persistence exception; output is structured log with recoverable vs fatal classification and continued processing where safe.
   **Integration points:** `_run_loop`, `_safety_poll_loop`, `PersistenceStore.transactional`.
   **Pattern reference:** `sqlite_concurrency_retry` structured logging conventions in `AGENTS.md`; trading log `exc_info` usage on genuine failures.

## Acceptance Criteria

- Focused tests demonstrate coordinator sell after semantic runner duplicate does not raise unhandled `idx_runner_definitions_semantic_uq`
- Regression covers insider dump → sell attempt → position closure or explicit fail-closed outcome
- Soak replay or synthetic fixture shows no repeating `coordinator_loop_error` for semantic duplicate on the same mint/strategy
- Bags baseline buy path still records runner definitions correctly on first insert
- `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` recorded

## Verification Plan

Run focused tests first, then mandatory source gates from `AGENTS.md`:

- poetry run pytest with selectors covering coordinator sell, runner definition, insider dump, and scalping exit
- poetry run mypy src/
- poetry run black src/ --check
- poetry run ruff check src/
- ripgrep for `record_runner_definition` call sites in coordinator vs trade_executor

Save sanitized artifacts:

- playground/out/coordinator_runner_idempotency_exit/findings_consumption.md
- playground/out/coordinator_runner_idempotency_exit/semantic_duplicate_regression.md
- playground/out/coordinator_runner_idempotency_exit/insider_dump_exit_proof.md
- playground/out/coordinator_runner_idempotency_exit/redaction_check.md

## Deliverables

- Coordinator runner-definition idempotency parity with manual trade path (or documented alternative with equivalent contract)
- Focused tests and sanitized artifacts
- Sibling scan: `coordinator.py`, `trade_executor.py`, `store.py`, scalping strategy, trading router sell path, runner migration
- Completion summary with SOAK-F01/F02 closure status

## Blocking Conditions

- Semantic uniqueness index would be removed or bypassed instead of handled idempotently
- Fix would alter accepted Bags manual trade runner behavior regressively
- Live proof required but trading credentials or wallet access missing — record credential type/location without secret values
- Quality gates cannot run because local Poetry environment is broken

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F01 | No unhandled `semantic_uq` on coordinator buy/sell hot path |
| SOAK-F02 | Open position with panic-sell intent either exits or records explicit blocked-exit reason with sell attempt evidence |
| SOAK-F16 | Reference mint scenario reproducible in test or sanitized replay without infinite error loop |

## Mandatory Claim Verification Gate

Before writing any code, re-read `coordinator.py` at the current `record_runner_definition` call sites, confirm `_record_runner_definition_idempotent` still exists and matches the semantic constraint name in migration `005`, and verify `_handle_insider_dump_detected` still calls `_execute_sell` as described. Inspect live `positions` and `trades_taken` schema for lifecycle columns used in this prompt. If line numbers, function names, or the duplicate-handling contract differ from this prompt, update the implementation plan in evidence and flag the discrepancy before proceeding. Do not implement based on soak claims alone without this live-code confirmation.
