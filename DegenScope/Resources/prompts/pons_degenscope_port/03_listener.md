# TASK TITLE: Pons On-Chain Listener — WSS Race for TokenLaunched, Fast Reject, Persist, Emit for Strategy

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every topic0, threshold, and discovery semantic you
> need is inlined below. **Fail closed:** if `PersistenceStore`, the alert/event seam, the decode
> contract, or `BagsOnchainListener` differs from the inlined claim, stop that slice, append a
> dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the
> nearest proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language — wire the **complete** discovery pipeline. Follow
> `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy, absolute
> `degenscope_v2.*` imports, `structlog`, one lifecycle owner per WSS client, `PersistenceStore`
> as the SQLite boundary).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.



## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_03`
- **Task Type:** `implementation` (evidence-first; the discovery contract, reject threshold, and
endpoint-race semantics are proven by the Pons synthesis and spikes — port them)
- **Priority:** P0 (discovery lane; always-on alerts path)
- **Depends on:** `pons_degenscope_port_02` (protocol decode) and `pons_degenscope_port_09`
(post-task verification)
- **Parallel track:** runs in parallel with `04_vault_trader.md`; the listener discovers,
persists, and emits — it does **not** execute trades. Do not merge the two lifecycles or share a
single WSS connection between discovery and execution.
- **Finding coverage:** `PONS-AST-01`, `PONS-RPC-01`, `PONS-DEPTH-01`, `PONS-FCFS-01`
- **Owner Intent / Done-when:**
  - New `src/degenscope_v2/monitoring/pons_listener.py` with a `PonsListener` class that races
  multiple WSS endpoints for `TokenLaunched`, decodes fields, **hard-rejects** `initialBuyAmount < 0.05 ETH`, persists via `PersistenceStore`, and emits an event for the strategy/trader.
  - Endpoint rotation + reconnect backoff mirror `BagsOnchainListener`.
  - Discovery/alerts are **always on** (independent of `pons.trading.enabled` / `dry_run`).
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and
  the listener pytest all exit `0`.
- **Allowed production change:**
  - `src/degenscope_v2/monitoring/pons_listener.py` (new)
  - Minimal persistence-model / store additions **only if** an existing `PersistenceStore` method
  cannot represent a launched-token discovery row (verify first, log it)
  - Focused tests under `tests/`
  - Append an entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:** any trade encode/broadcast/fire (prompt `04`), config models (prompt `01`),
protocol math (prompt `02`), Telegram formatter internals (reuse the existing alert path).



## 2) Objective and Business Context

The listener is the **discovery front door** of the Pons lane. On Robinhood Chain (chain_id 4663),
the Pons factory emits `TokenLaunched` (topic0
`0xdb51ea9ad51ab453a65a4cb7e60c3cb378c9501bb002609f8f97778fb6c4235a`) when a token launches. To
win FCFS snipes, the trader needs the launch event with **minimal latency**, so the listener races
several WSS providers and forwards the **first** copy of each launch.

Two hard product rules:

1. **Fast reject:** if `initialBuyAmount < 0.05 ETH`, drop the launch immediately — do **not**
  await `getTransaction`, logo, or socials for it. This keeps the hot path clean and preserves the
   trader's fire window.
2. **Discovery is always on:** the listener persists and alerts regardless of trading enablement.
  It never executes trades; it emits events the trader (`04`) may act on when trading is enabled.

The endpoint set comes from prompt `01`'s `PonsRpcConfig.listener_wss_race_lanes(env_name)` —
see **§2.1** for the end-to-end flow. HTTP JSON-RPC (enrichment, receipts — not discovery
subscribe) uses `degenscope_v2.pons.rpc_client.PonsRpcClient`.

### 2.1) End-to-end discovery flow (locked)

**Config → lanes → listener → trader/alerts.** x5 WSS pools are for **quota rotation within a
lane**, not parallel fan-out across all accounts.

```mermaid
flowchart TB
  subgraph config ["PonsRpcConfig (prompt 01)"]
    CS["chainstack_wss_endpoints x5"]
    AL["alchemy_wss_endpoints x5"]
    PN["publicnode_wss (single)"]
    LANES["listener_wss_race_lanes(env)"]
    CS --> LANES
    AL --> LANES
    PN --> LANES
  end

  subgraph listener ["PonsListener.run() — typically 3 parallel tasks"]
    L1["publicnode lane<br/>1 socket → pool[0]"]
    L2["chainstack lane<br/>1 socket → pool[idx]"]
    L3["alchemy lane<br/>1 socket → pool[idx]"]
  end

  subgraph shared ["Shared handler (asyncio-safe)"]
    Q["log notification queue"]
    DED["dedupe seen + deque maxlen=1000"]
    REJ["reject if initial_buy under 0.05 ETH"]
    PERS["PersistenceStore upsert/append"]
    EMIT["emit LaunchedTokenEvent + lane_id + source_received_at"]
  end

  LANES --> L1
  LANES --> L2
  LANES --> L3
  L1 --> Q
  L2 --> Q
  L3 --> Q
  Q --> DED --> REJ --> PERS --> EMIT

  subgraph downstream ["Downstream (always on vs trading-gated)"]
    ALERT["Alert lane / Telegram queue"]
    TRADER["PonsVaultTrader (04) when trading enabled"]
  end

  EMIT --> ALERT
  EMIT --> TRADER

  L2 -.->|"disconnect / WSS error"| ROT2["idx = (idx+1) % len(chainstack pool)<br/>reconnect with backoff"]
  L3 -.->|"disconnect / WSS error"| ROT3["idx = (idx+1) % len(alchemy pool)<br/>reconnect with backoff"]
```

| Step | Owner | Contract |
| --- | --- | --- |
| 1 | `PonsRpcConfig.listener_wss_race_lanes()` | Returns `list[PonsWssRaceLane]` — one entry per provider **class**, each with `pool_urls` tuple (x5 or single PublicNode) |
| 2 | `PonsListener.__init__` | Accept `race_lanes: list[PonsWssRaceLane]` + per-lane `pool_index: int = 0` (not a flat `wss_endpoints` list) |
| 3 | `PonsListener.run()` | `asyncio.create_task(_lane_loop(lane))` per lane; **3 concurrent sockets** typical, not 11 |
| 4 | `_lane_loop` | Connect `lane.pool_urls[idx % len]`; subscribe `eth_subscribe` logs on Pons factory + topic0; on disconnect increment **that lane's** idx only |
| 5 | `_handle_log` | Decode → dedupe → reject → persist → emit (same for all lanes) |
| 6 | `04` / alerts | Consume emitted event; apply `unlock_offset` only in trader; never block listener on getTx/logo |

**Production lane order:** chainstack → alchemy → publicnode (fallback). **Development:**
publicnode → chainstack → alchemy (matches `pons_provider_latency_comparison.json` soak).

**Not used for simultaneous subscribe:** `listener_wss_endpoints()` — deduped union for startup
probes and docs only.

**Contrast with HTTP:** `PonsRpcClient` rotates **per JSON-RPC request** on 429; WSS rotates
**per lane reconnect** on disconnect. Trader broadcast (prompt `04`) uses parallel provider
**race** for signed txs — separate from listener lanes.

## 3) Investigation Findings Matrix

Treat as **already evidenced**. Re-open cited modules before coding. If live code disagrees, stop,
record a discrepancy, and replan.


| ID              | Finding                                                                                                                      | Evidence (inlined spike fact) | Production implication                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------- |
| `PONS-AST-01`   | `TokenLaunched` topic0 = `0xdb...235a`; decode yields `token`, `creator`, `pool`, `initialBuyAmount`, `restrictionsEndBlock` | ABI/selector spike            | Subscribe by topic0; decode via prompt `02` `decode_token_launched_log`            |
| `PONS-RPC-01`   | Multiple WSS provider **classes** raced in parallel; first-to-deliver wins; x5 pools rotate **within** lane on reconnect only | env matrix + latency soak (3 hosts) | Use `listener_wss_race_lanes()` — not all x5 URLs at once |
| `PONS-DEPTH-01` | Non-viable launches below `0.05 ETH` initial buy must never reach the trader                                                 | synthesis reject rule         | Hard reject `initialBuyAmount < 0.05 ETH` before any enrichment                    |
| `PONS-FCFS-01`  | Discovery latency directly affects fill rank; enrichment must be parallel, never blocking                                    | FCFS synthesis                | Emit the launch event before/while enriching; do not block on `getTx`/logo/socials |


Thin live sample is a measurement gap, not a capability blocker — the HARD RULE applies.

## 4) Spike Reference Matrix (inlined facts — do not treat as path-only)


| Area             | Proven fact                                                                                                           | Consumer / check                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Subscription     | topic0 `0xdb...235a` on the Pons factory `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`                                 | WSS `logs`/`eth_subscribe` filter                  |
| Endpoints        | dev: PublicNode + Chainstack + Alchemy **lanes** (one URL per class); prod: Chainstack + Alchemy (+ PublicNode fallback); x5 pools rotate **within** a lane on reconnect only | race lanes + per-lane pool index |
| Reject threshold | `initialBuyAmount < 0.05 ETH` → drop immediately                                                                      | `pons.alerts.min_initial_buy_eth` gate             |
| Decoded fields   | `token`, `creator`, `pool`, `initialBuyAmount` (wei), `restrictionsEndBlock` (L1 scale ~25.5M)                        | persist + emit                                     |
| Unlock domain    | `restrictionsEndBlock` is L1 scale; the trader computes `unlock_arg = restrictionsEndBlock - VAULT_UNLOCK_OFFSET(=2)` | pass `restrictionsEndBlock` verbatim to the trader |
| Enrichment       | `getTx` → CREATE2 verify + logo/socials tier runs **in parallel**, never blocking emit/fire                           | prompt `04` parallel task                          |


Settled facts; do not re-spike to re-confirm the reject threshold or topic0.

## 4.5) Discovery sequence — INLINE these semantics completely (port, do not re-derive)

```
run():
  race_lanes = config.pons.rpc.listener_wss_race_lanes(config.pons.chain.env_name)
  for lane in race_lanes:
    asyncio.create_task(_lane_loop(lane))   # one task per provider class

  _lane_loop(lane: PonsWssRaceLane):
    lane_idx = 0
    while _running:
      url = lane.pool_urls[lane_idx % len(lane.pool_urls)]
      try:
        connect(url); subscribe logs{ PONS_FACTORY, TOKEN_LAUNCHED_TOPIC0 }
        ping loop; recv loop → await _handle_log(raw, lane.provider_class)
        lane_idx unchanged on clean reconnect after transient error (optional: reset idx on success)
      except ConnectionClosed / WSS error:
        lane_idx = (lane_idx + 1) % len(lane.pool_urls)
        jittered backoff; continue

  _handle_log(raw, lane_id):   # shared; asyncio.Lock if mutating seen/persist
    ev = decode_token_launched_log(...)          # prompt 02
    key = ev.token
    if key in seen: return                       # slower lane duplicate
    seen.add(key); signature_queue.append(key)
    if ev.initial_buy_amount < min_initial_buy_eth:
        log pons_launch_rejected_below_min_buy; return
    persist(ev); emit(ev, lane_id, source_received_at)

stop(): _running=False; cancel lane tasks; close ws; final coverage window
```

- First WSS copy wins; duplicates from slower providers are dropped by the bounded `seen` set.
- `restrictionsEndBlock` is emitted **verbatim** (L1 scale); the offset is applied only by `04`.
- `unknown`/malformed decode is a distinct state: log and skip; never coerce to a zero
`initialBuyAmount` that passes the gate.



## 5) Codebase Anchors

Re-open before editing; names are the anchors.

- `src/degenscope_v2/monitoring/bags_onchain_listener.py` — reconnect/backoff/dedupe/persist
  reference. **Adapt for Pons:** one flat `wss_endpoints` list + single connect loop becomes
  `race_lanes: list[PonsWssRaceLane]` with one `_lane_loop` task per lane (§2.1). Mirror:
  - `async def run(self)` — per-lane connect (`websockets.connect(..., open_timeout=10, close_timeout=10)`), subscribe, ping loop, recv → shared handler, reconnect.
  - `async def stop(self)` — graceful close + coverage window.
  - Backoff/jitter from `_rotate_endpoint_after_disconnect` — apply **inside each `_lane_loop`**
    when advancing that lane's `pool_index`.
  - Bounded dedupe: `seen_signatures: set[str]` + `signature_queue: deque(maxlen=1000)`.
  - `async def _persist_launch(self, launch_result)` → `store.upsert_token_discovered(...)`,
  `update_token_metadata(...)`, `upsert_token_recipients(...)`, `append_event(EventPayload(...))`.
  - Coverage-window bookkeeping (`_record_coverage_window`, `_coverage_state`).
- `src/degenscope_v2/pons/protocol.py` (prompt `02`) — `decode_token_launched_log`,
`LaunchedTokenEvent`, `TOKEN_LAUNCHED_TOPIC0`, `PONS_FACTORY`.
- `src/degenscope_v2/core/config.py` — `PonsRpcConfig.listener_wss_race_lanes(env_name)` returns
  `list[PonsWssRaceLane]` (`provider_class`, `pool_urls`); `listener_wss_endpoints()` is probe/docs
  union only. `pons.alerts.min_initial_buy_eth` (0.05).
- `src/degenscope_v2/persistence/store.py` + `persistence/models.py` — `PersistenceStore`,
`EventPayload`, `TokenDiscovered`, `TokenRecipient`. Reuse existing methods; add new only if a
launched-token row cannot be represented.
- The existing listener→alert-queue producer seam used to reach Telegram (confirm the exact
contract before wiring; do not add a write-only producer with no consumer).
- `AGENTS.md` / `CLAUDE.md` — resource-session ownership, SQLite boundary, structured logging.



## 6) Scope Contract



### In scope

1. `PonsListener` with `run()` / `stop()`, **parallel WSS race lanes** from
  `listener_wss_race_lanes()`, per-lane pool rotation + reconnect backoff (§2.1).
2. Subscribe to `TokenLaunched` (topic0 `0xdb...235a`) on the Pons factory; decode via prompt `02`.
3. Bounded dedupe so the first WSS copy of a launch wins and slower-provider duplicates are
  dropped.
4. Hard reject `initialBuyAmount < pons.alerts.min_initial_buy_eth` (0.05 ETH) before any
  enrichment.
5. Persist launches via `PersistenceStore` (reuse existing upsert/append seams).
6. Emit a strategy/trader event carrying `token`, `creator`, `pool`, `initial_buy_amount`,
  `restrictions_end_block` (verbatim, L1 scale), delivering WSS endpoint id, and
   `source_received_at`.
7. Always-on discovery/alerts independent of trading flags.
8. Focused tests + discrepancy log.



### Out of scope / non-goals

- Any trade encoding, presign, broadcast, or fire (prompt `04`).
- Blocking on `getTransaction`, logo, or socials in the hot path.
- A second SQLite connection or ad-hoc `aiosqlite` outside `PersistenceStore`.
- Rebuilding Telegram formatting; reuse the existing alert lane.



## 7) Behavior Contract

Every Change cites a **Pattern reference** and inlines the **spike facts** it depends on.

### Change 1: `PonsListener` lifecycle + lane tasks

- **Current:** none.
- **Required:** `__init__(self, race_lanes: list[PonsWssRaceLane], store:
  PersistenceStore, config: EffectiveConfig, *, on_launch: Callable[[PonsLaunchNotification], Awaitable[None]])` — build `race_lanes` from
  `config.pons.rpc.listener_wss_race_lanes(config.pons.chain.env_name)` at lifecycle wiring
  (prompt `06`). Reject duplicate `provider_class` values across lanes. Track per-lane
  `pool_index`, shared dedupe structures, and module-level reconnect/ping timeouts (see
  discrepancy log — no `PonsMonitoringConfig` yet). **No `rpc_client`** on the listener; HTTP
  JSON-RPC is trader-only (`04` / `06`). `run()` starts one `_lane_loop` task per lane
  (`asyncio.create_task`), each connecting with `open_timeout=10`/`close_timeout=10`, subscribe,
  ping loop, recv until `stop()`. `stop()` sets `_running=False`, cancels lane tasks, awaits
  cleanup, records coverage window; preserve `asyncio.CancelledError`.
- **Spike facts inlined:** spike `wait_token_launched_race` — parallel tasks per provider class.
- **Pattern reference:** lane task model from spike; backoff/jitter from
  `BagsOnchainListener._rotate_endpoint_after_disconnect` applied **inside each lane loop**.



### Change 2: WSS race lanes + first-wins dedupe

- **Current:** none.
- **Required:** run **one concurrent WSS connection per provider class lane** (typically three:
  `publicnode`, `chainstack`, `alchemy`) — spike `wait_token_launched_race` semantics. Each lane
  holds its own index into that class’s URL pool (`chainstack_wss_endpoints` / `alchemy_wss_endpoints`
  x5); on lane disconnect, advance `(idx + 1) % len(pool)` and reconnect — **do not** open all
  five Alchemy and all five Chainstack sockets at once. Feed decoded logs into a shared handler
  with bounded dedupe by stable launch identity (`token` address): `seen` set +
  `deque(maxlen=1000)`. Hold `asyncio.Lock` **only** for duplicate check + claim/evict — release
  before min-buy reject, `append_event`, and `on_launch` so unrelated tokens on parallel lanes are
  not serialized (`PONS-FCFS-01`). Roll back the dedupe claim when `append_event` fails (no durable
  row); keep the claim after min-buy reject or after successful persist (even if `on_launch`
  fails). Only the **first** arriving copy is persisted/emitted; record `provider_class` + lane
  URL host for latency metrics. `listener_wss_endpoints()` is the ordered union for
  validation/docs — **not** the simultaneous-connect list.
- **Spike facts inlined:** `PONS-RPC-01` first-to-deliver-wins; soak used three provider hosts.
- **Pattern reference:** spike `_wss_race_targets` + `wait_token_launched_race`; dedupe idiom from
  `BagsOnchainListener` `seen_signatures`/`signature_queue`.



### Change 3: Decode + hard reject `< 0.05 ETH`

- **Current:** none.
- **Required:** decode via `decode_token_launched_log` (prompt `02`) into `LaunchedTokenEvent`. If
`initial_buy_amount < pons.alerts.min_initial_buy_eth` (0.05 ETH, converted to wei), drop
immediately with a stable log event (`pons_launch_rejected_below_min_buy`) and a low-cardinality
reason field — do **not** await `getTx`/logo/socials for it. Malformed decode is a distinct
state: log and skip, never coerce to a passing value.
- **Spike facts inlined:** `PONS-DEPTH-01` reject rule.
- **Pattern reference:** AGENTS.md "unknown, stale... are distinct states; never silently coerce".



### Change 4: Persist via PersistenceStore

- **Current:** none.
- **Required:** persist the accepted launch through existing `PersistenceStore` seams
(`upsert_token_discovered`, `update_token_metadata`, `upsert_token_recipients`, `append_event`).
Do not open a new SQLite connection. If the launched-token shape cannot be represented by
existing models, add the minimal model/method and record it in the discrepancy log — do not fork
persistence ownership.
- **Spike facts inlined:** decoded field set for the row.
- **Pattern reference:** `BagsOnchainListener._persist_launch`; AGENTS.md "one `PersistenceStore`
owner".



### Change 5: Emit event for strategy/trader (always on)

- **Current:** none.
- **Required:** after persist, emit an event onto the existing strategy/alert seam carrying
`token`, `creator`, `pool`, `initial_buy_amount`, `restrictions_end_block` (verbatim, L1 scale —
the trader applies `VAULT_UNLOCK_OFFSET`), delivering WSS endpoint id, and `source_received_at`.
Discovery/alerts fire regardless of `pons.trading.enabled` / `dry_run`. The emitted event must
have a **live consumer** (the trader in `04` and/or the alert lane) — do not add a write-only
producer.
- **Spike facts inlined:** `restrictionsEndBlock` verbatim; always-on discovery.
- **Pattern reference:** existing listener→alert-queue producer contract; AGENTS.md "auxiliary
evidence... are not operator alerts until an explicit consumer wires them".



### Change 6: Per-lane rotation, backoff, coverage windows

- **Current:** none.
- **Required:** each `_lane_loop` owns its `pool_index`; on disconnect increment
  `(pool_index + 1) % len(lane.pool_urls)` before reconnect — **do not** advance other lanes'
  indices. Apply jittered exponential backoff capped at `reconnect_max_backoff` (mirror Bags).
  Coverage-window bookkeeping per lane or aggregate for observability. Preserve
  `asyncio.CancelledError` on shutdown.
- **Spike facts inlined:** within-class x5 rotation on reconnect only.
- **Pattern reference:** Bags backoff constants; spike per-lane reconnect.



### Change 7: Metrics + discrepancy log

- **Current:** none.
- **Required:** structured metrics for `launch_received` (endpoint id + receive latency),
`launch_rejected_below_min_buy`, `launch_persisted`, `launch_emitted`, and `wss_reconnect`. Use
low-cardinality reason/status fields; do not use token address as an aggregate metric dimension.
Append a discrepancy-log entry noting the persistence/alert seams reused and any model additions.
- **Spike facts inlined:** metric field names.
- **Pattern reference:** structlog stable event names in `BagsOnchainListener`; AGENTS.md
logging/metrics discipline.



## 8) Input / Output Contracts

- **Inputs:** `config.pons.rpc.listener_wss_race_lanes(...)`, `pons.alerts.min_initial_buy_eth`,
  `PersistenceStore`, optional `PonsRpcClient` for non-subscribe reads, Pons factory address.
- **Outputs:** persisted discovery rows + emitted strategy/alert events with the Change 5 field
set.
- **Failure modes (fail closed):** WSS disconnect → rotate + reconnect (never terminal without
shutdown); malformed log → skip with a stable reason; handler persist/emit failures → log +
coverage degrade inside `_recv_log_notification` without tearing down the WSS socket; persistence
contention → rely on `PersistenceStore` centralized retry, then propagate/log — do not report a
write as successful when it failed.
- **Latency instrumentation:** carry `source_received_at` so downstream can measure
discovery→delivery separately from enqueue→Telegram (AGENTS.md latency discipline).



## 9) Implementation Rules

1. Absolute `degenscope_v2.*` imports; Python 3.12 typing; double quotes; Black 88.
2. One WSS client lifecycle owner per connection; awaited close on `stop()`; preserve
  `CancelledError`.
3. `PersistenceStore` is the only SQLite boundary; no ad-hoc connections.
4. Hot path must never `await` enrichment (`getTx`/logo/socials) before emit; enrichment is the
  trader's parallel task in `04`.
5. Reuse `decode_token_launched_log` and constants from prompt `02`; do not re-decode ad hoc.
6. Discovery/alerts always on; never gate discovery on trading flags.
7. `structlog.get_logger(__name__)`; stable event names; no secrets/high-cardinality labels.
8. Follow the AGENTS.md task-completion verification gate.



## 10) Verification Plan

Run from repo root; expected exit code `0`:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/ -k pons_listener
```

Focused tests must assert:

1. A fixture `TokenLaunched` log (topic0 `0xdb...235a`) decodes and persists via a stub
  `PersistenceStore`.
2. `initialBuyAmount < 0.05 ETH` is dropped with the reject reason and **no** enrichment/`getTx`
  call occurs.
3. Two providers delivering the same launch → only one persist + one emit (dedupe).
4. `restrictionsEndBlock` is emitted verbatim (no offset applied at the listener).
5. Lane disconnect advances **that lane's** `pool_index` only (not all pools).
6. Discovery/emit happen with `pons.trading.enabled=False` (always-on).
7. `listener_wss_race_lanes(production)` returns chainstack + alchemy lanes with x5 `pool_urls`;
   dev returns publicnode single-URL lane first.



## 11) Acceptance Evidence

- Gate outputs with exit codes.
- Test output for the reject-without-enrichment and dedupe cases.
- Confirmation the emitted event has a live consumer (trader/alert lane) — cite the seam.
- Requirement traceability table (§12) + discrepancy-log link.



## 12) Deliverables & Requirement Traceability

Deliverables:

1. `src/degenscope_v2/monitoring/pons_listener.py`.
2. Minimal persistence additions only if required (documented).
3. Focused tests under `tests/`.
4. `03_discrepancy_log.md` entry.
5. Completion chat: traceability table + verification summary.

Requirement traceability:


| Requirement          | Implemented (fn)         | Verified (test)    | Gaps / follow-up |
| -------------------- | ------------------------ | ------------------ | ---------------- |
| WSS race lanes       | `listener_wss_race_lanes` + `_lane_loop` | lane + dedupe tests | —                |
| Dedupe first-wins    | bounded set/deque        | dedupe test        | —                |
| Decode TokenLaunched | via prompt `02`          | decode test        | —                |
| Reject `<0.05 ETH`   | reject gate              | no-enrichment test | —                |
| Persist              | `PersistenceStore` seams | persist test       | —                |
| Emit for trader      | strategy/alert seam      | consumer cite      | consumed by `04` |
| Always-on discovery  | ignores trading flags    | flag test          | —                |


**After Done-when, run** `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
**before starting the next prompt.**

## 13) Mandatory Claim Verification Gate

Before writing production code, the coding agent must:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Open `monitoring/bags_onchain_listener.py` and confirm the `run`/`stop`/
  `_rotate_endpoint_after_disconnect`/`_persist_launch` signatures and the bounded dedupe idiom
   before mirroring them.
3. Open `persistence/store.py` + `persistence/models.py` and confirm which existing methods
  represent a launched-token discovery; only add a model/method if none fit, and log it.
4. Confirm the exact strategy/alert emit seam a listener uses to reach the trader and Telegram;
  ensure your emitted event has a live consumer.
5. Confirm `PonsRpcConfig.listener_wss_race_lanes(env_name)` and `PonsWssRaceLane` exist (prompt
  `01`); confirm `decode_token_launched_log` (prompt `02`) is available. Do **not** wire
  `listener_wss_endpoints()` as the subscribe list.
6. Confirm `restrictionsEndBlock` is L1 scale and must be emitted verbatim (offset applied only by
  the trader in `04`).
7. If any Pattern reference behaves differently than described, stop that slice, record it in
  `03_discrepancy_log.md`, and choose the nearest proven seam.

Every statement here is verifiable against the current repository. Treat unverified assumptions as
blockers, not implementation licenses.