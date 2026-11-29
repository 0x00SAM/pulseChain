# CALLGRAPH On-Chain Market Correlation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Project authoritative Pump chain observations, correlate verified application trade observations, and persist bounded market/lifecycle snapshots with explicit latency and coverage state.

**Architecture:** `PumpfunListener` remains the sole Pump program-log owner and emits already-parsed observations through an injected callback after its existing durable write. `CallGraphRuntime` injects that callback into a new `OnchainCorrelator` and owns the new bounded market worker; both persist through `CallGraphRepository`/`PersistenceStore`. The existing shared `SolanaRPCClient` and `MarketcapService` are injected and never constructed by CALLGRAPH.

**Tech Stack:** Python 3.12, Pydantic v2, asyncio bounded queues, SQLite migrations, `structlog`, Poetry, pytest, mypy, Black, Ruff.

**Spec:** `call_graph/prompts/callgraph_prompt_pack/07_onchain_market_correlation.md`

## Global Constraints

- Existing Pump listener and RPC client are authoritative; no second WSS listener, RPC client, or external aggregator authority.
- SQLite through the lifecycle-owned `PersistenceStore` is durable authority; Redis is optional acceleration only.
- Processed and confirmed are observation stages of one semantic trade, not duplicate economic trades.
- Slot/transaction/instruction ordering wins over local receipt order.
- Unmatched application realtime observations remain comparison evidence and never create or overwrite an on-chain trade.
- Missing, stale, partial, unavailable, malformed, ambiguous, and unknown values remain explicit and never become zero/false/eligible.
- CALLGRAPH cannot sign, construct dispatch transactions, broadcast, or enable `capital_execution`.
- Correlation and market queues are bounded at configured defaults of 1000; derived work coalesces by idempotency key.
- Market snapshots use event-centered cadence plus configured 30-second active cadence with explicit stop/stale reasons.

---

### Task 1: Add the listener observation seam and typed correlation models

**Files:**
- Create: `src/degenscope_v2/call_graph/correlation.py`
- Modify: `src/degenscope_v2/pumpfun/listener.py`
- Modify: `src/degenscope_v2/call_graph/__init__.py`
- Test: `tests/test_callgraph_correlation.py`

**Interfaces:**
- `PumpfunListener` accepts an optional async parsed-event sink and invokes it only after the existing Pump persistence boundary.
- `OnchainTradeRecord`, `ApplicationTradeObservation`, `MarketSnapshot`, `CorrelationResult`, `LatencyChain`, and `CoverageState` are immutable typed models.
- `OnchainCorrelator.ingest_trade(parsed_event, received_at, source_event_id=None)` returns an `OnchainTradeRecord` or explicit unavailable result.
- `OnchainCorrelator.ingest_application_trade(envelope)` retains a verified realtime observation without creating chain truth.
- `OnchainCorrelator.correlate_call(call_id, mint, call_occurred_at, call_received_at)` returns `CorrelationResult` with ordered trade IDs, evidence IDs, latency, and coverage.

- [ ] Write failing parser-to-trade, stage-reconciliation, slot-ordering, NATS mismatch, and unavailable-state tests.
- [ ] Run `poetry run pytest tests/test_callgraph_correlation.py -q` and confirm the new imports/contracts fail.
- [ ] Implement typed normalization, stable identities, explicit unknown state, and the injected listener callback.
- [ ] Run the focused correlation tests and verify processed/confirmed idempotency and no-broadcast imports.

### Task 2: Extend CALLGRAPH persistence for correlation, latency, and cadence

**Files:**
- Create: `src/degenscope_v2/persistence/migrations/007_callgraph_correlation.sql`
- Modify: `src/degenscope_v2/call_graph/repository.py`
- Modify: `src/degenscope_v2/persistence/sqlite.py`
- Test: `tests/test_callgraph_correlation.py`
- Test: `tests/test_callgraph_persistence.py`

**Interfaces:**
- Repository methods persist and read `OnchainTradeRecord`, `MarketSnapshot`, `CorrelationResult`, and retention watermarks through allowlisted projection tables.
- Stable source identities include chain/signature/instruction/stage for trade observations and token/source/cadence/observed/sequence/hash for snapshots.
- Correlation rows retain nullable parent/link IDs plus reason and coverage; latency rows retain each stage independently.

- [ ] Add migration assertions for trade correction metadata, market cadence/stop fields, correlation evidence, and retention watermark state.
- [ ] Run migration/schema tests and verify the current migration checksum/integrity behavior.
- [ ] Add bounded repository writes with `INSERT OR IGNORE`/append-only corrections and explicit availability/provenance fields.
- [ ] Test restart replay, duplicate writes, stage correction, missing source, and prune-block behavior.

### Task 3: Implement bounded market/lifecycle worker

**Files:**
- Modify: `src/degenscope_v2/call_graph/correlation.py`
- Modify: `src/degenscope_v2/call_graph/runtime.py`
- Modify: `src/degenscope_v2/core/config.py`
- Modify: `config/config.yaml`
- Test: `tests/test_callgraph_correlation.py`

**Interfaces:**
- `MarketLifecycleWorker.enqueue(token_identity, reason, observed_at)` coalesces duplicate derived work.
- `MarketLifecycleWorker.start()` and `stop()` own only its bounded task/queue; it accepts injected market fetch and repository dependencies.
- Event-centered snapshots are high cadence; active-token polling follows the configured 30-second interval and progressive decay; terminal/stale states carry reason codes.

- [ ] Test event-centered snapshots, 30-second cadence, duplicate coalescing, progressive decay, lifecycle transition, provider failure, and stale state.
- [ ] Implement the worker using the existing `MarketcapService` result as provider convenience data and injected on-chain/pump curve facts as separate provenance.
- [ ] Run focused worker tests and verify network calls never occur inside SQLite transactions.

### Task 4: Wire runtime ownership and application realtime correlation

**Files:**
- Modify: `src/degenscope_v2/call_graph/runtime.py`
- Modify: `src/degenscope_v2/web/main.py`
- Modify: `src/degenscope_v2/call_graph/realtime.py`
- Test: `tests/test_callgraph_correlation.py`
- Test: `tests/test_callgraph_realtime.py`

**Interfaces:**
- Runtime receives the already-created listener, RPC, market service, and lifecycle dependencies.
- Verified `RealtimeEnvelope` observations flow into the correlator; disabled `onchain_correlation` starts no CALLGRAPH correlation/market workers while the shared Pump listener remains active.
- Runtime health exposes bounded queue depth/age, coverage, last success/error, retry, and kill-switch state.

- [ ] Add lifecycle/disablement/ownership tests, including assertions that no second listener/RPC client is constructed.
- [ ] Wire the callback and workers at the existing FastAPI lifecycle boundary with cleanup registration before scheduling.
- [ ] Run focused runtime tests and verify `capital_execution` remains false and no signer/broadcaster is reachable.

### Task 5: Verification and post-task review

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/discrepancy_log.md`
- Modify: `call_graph/prompts/callgraph_prompt_pack/requirement_crosswalk.md`
- Test: focused CALLGRAPH selectors plus repository-required gates

- [ ] Record the prompt/runtime ownership mapping discrepancy and any adjacent ownership transfer with evidence, rollback, and residual owner.
- [ ] Run focused tests, then `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`.
- [ ] Run `call_graph/prompts/post_task_review_and_verification.md` against the actual diff.
- [ ] Report exact paths, results, artifacts, stable telemetry, disable state, skipped/pre-existing failures, and residual external state.
