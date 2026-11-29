# TASK TITLE: Pons Lane Lifecycle — Complete Isolated Process, Live Alerts, Trading Off by Default

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` — every spike fact you need is inlined below. **Fail
> closed:** if any Codebase Anchor, module name, or lifecycle seam does not match live code,
> stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language for the hot path — wire **complete** behavior.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_06`
- **Task Type:** `implementation` (proven spike semantics already exist; port them)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding behavior contract; inlined facts authoritative)
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (lifecycle/resource ownership, PersistenceStore authority,
    structured logging, task completion verification gate)
- **Depends on:** `pons_degenscope_port_05` (strategy resolver, dump-watch, exit engine,
  bundle profiler). This prompt **wires** all Pons components into a single, complete,
  **isolated** runtime process and its lifecycle; it does not re-implement listener/trader/
  strategy behavior.
- **Parallel track:** none that edits the Pons runtime entry, lifecycle registration, or the
  shared `web/main.py` / `cli/main.py` bot dispatch in the same files without coordination.
- **Finding coverage:** `PONS-LIFE-01` … `PONS-LIFE-07` (Investigation Findings Matrix).
- **Owner Intent / Done-when:** The Pons lane runs as a **complete, self-contained, isolated
  process** — its **own** CLI/bot entry (e.g.
  `poetry run degenscope --config config/config.yaml --bot bots/pons-sniper.yaml`), **not**
  the shared Bags/Solana API hot path. All Pons resources (listener, vault trader/strategy,
  dump-watch, alert worker, persistence store, one shared HTTP+WSS client) are constructed at
  the lifecycle boundary, registered for cleanup, and closed on shutdown. **Telegram /
  AlertWorker delivery is always active** for Pons discoveries and exits (no feature flag to
  disable it). **Telegram message shapes, keyboards, link preview policy, and operator
  `pons_sell`/`pons_hold` callbacks are owned by prompts `12`/`13` — this prompt wires the
  AlertWorker consumer but does not define formatter field contracts.** **On-chain buy/sell is
  `dry_run`-default-true (off)**; enabling live trading is an explicit operator action. **After
  Done-when, run `09_post_task_verification_general.md` before starting `11`.**
- **Allowed production change:**
  - `src/degenscope_v2/pons/runtime.py` (new — Pons process orchestration / lifecycle wiring)
  - `src/degenscope_v2/cli/main.py` (dispatch a `pons` bot profile to the Pons runtime)
  - `bots/pons-sniper.yaml` (bot overlay selecting the Pons lane; no secrets)
  - `src/degenscope_v2/core/config.py` + `config/pons/*.yaml` (runtime/lifecycle knobs,
    `dry_run` default, alert-always-on wiring)
  - Registration glue that reuses `core/lifecycle.py`, `alerting/worker.py`,
    `persistence/store.py` (no forked lifecycle manager)
  - `config/systemd/degenscope-pons.service` (new — isolated Pons runtime unit template;
    **installed/enabled by prompt `08`** via `deploy_production.sh`)
  - Focused tests under `tests/`; machine-readable fixtures under
    `playground/out/pons_lifecycle_spike/` only
  - Discrepancy log entry in `03_discrepancy_log.md`
- **Out of scope:** editing buy/fire/unlock (`04`) or strategy/exit logic (`05`); adding Pons
  to the shared Bags API process; adding a feature flag that disables Pons Telegram alerts;
  defaulting `dry_run` to false; redeploying the vault; **`scripts/deploy_production.sh`**
  install/restart wiring (**owned by prompt `08`**); Contabo soak validation (`08`).

## 2) Objective and Business Context

The Pons lane is latency-critical and must not compete for the event loop with the Bags/Solana
API hot path. The **locked owner decision** is **complete lane isolation**: a separate process
with its own entry, its own single HTTP+WSS client owner, and its own lifecycle-managed
resources. This prompt assembles the components built in `02`–`05` into that isolated runtime.

Two safety posture decisions are also locked and must be wired here:

- **Telegram alerts are live by default.** There is **no** feature flag to disable Pons
  Telegram/AlertWorker delivery. Every Pons discovery and every exit produces an alert.
  Message **shapes** use `PONS_*` trigger families (`12`) — not the Solana `TRADE_DECISION`
  formatter path unless explicitly bridged for a shared destination.
- **Live on-chain trading is off by default.** The vault buy/sell path is gated by a `dry_run`
  flag (or equivalent typed config), default **true (off)**. Flipping to live trading is an
  explicit operator action, never a prompt default.

These two are independent: alerts fire whether or not live trading is enabled. In `dry_run`
mode the lane still discovers, classifies, arms dump-watch, computes exits, and **alerts** —
it simply does not broadcast signed buy/sell transactions.

## 3) Investigation Findings Matrix

Treat as **hypotheses already evidenced**. Re-open cited live modules before coding.

| ID | Finding | Evidence (inlined) | Production implication |
| --- | --- | --- | --- |
| `PONS-LIFE-01` | Complete lane isolation is required | Synthesis §2: Pons is a separate process, not the shared Bags API hot path | Dedicated CLI/bot entry + runtime; not registered into the Bags API process |
| `PONS-LIFE-02` | DegenScope already has a bot-dispatch CLI | `cli/main.py` `--config` + `--bot bots/*.yaml`, `run(args)` | Add a `pons-sniper.yaml` profile routed to `pons/runtime.py` |
| `PONS-LIFE-03` | Lifecycle uses a `LifecycleManager` with `register_cleanup` | `core/lifecycle.py` `LifecycleManager.register_cleanup`, `create_task`, `shutdown` | Register every Pons resource for awaited cleanup |
| `PONS-LIFE-04` | One long-lived client owner per resource | `AGENTS.md` resource/session ownership | One shared `PonsRpcClient` (HTTP); listener owns ~3 lane WSS sockets (``03`` §2.1); no per-event HTTP clients |
| `PONS-LIFE-05` | Telegram alerts always on for Pons | Locked owner decision (meta-prompt) | No flag disables Pons Telegram; AlertWorker always registered; `PONS_*` triggers routed in `12` |
| `PONS-LIFE-06` | Live trading off by default | Locked owner decision | `pons.trading.dry_run`/`pons.trading.enabled` default off; enabling is operator action |
| `PONS-LIFE-07` | Partial-startup failures must clean up best-effort | `AGENTS.md` lifecycle rule | On startup failure, close already-created resources, log, then propagate |
| `PONS-LIFE-08` | Operator callbacks require shared SQLite with API process | Prompt `13` command bus; webhook in `web/main.py` | Pons runtime + `degenscope-api` use **same** `database_path` |
| `PONS-LIFE-09` | Ledger retention requires maintenance coordinator | `maintenance_coordinator.py` + `11` prune methods | Start `PersistenceMaintenanceCoordinator` in Pons runtime when enabled |
| `PONS-LIFE-10` | Telegram uses existing bot + destinations | `config/config.yaml` `telegram.destinations` | No separate Pons bot/token; AlertWorker routes `PONS_*` to same chats |
| `PONS-LIFE-11` | Prod needs a dedicated systemd unit for the isolated runtime | `degenscope-api.service` pattern | Add `config/systemd/degenscope-pons.service`; `08` installs it via deploy script |

## 4) Spike Reference Matrix

| Change area | Proven semantics to port (inlined) | What to reuse from live code |
| --- | --- | --- |
| Isolated process entry | Dedicated `--bot bots/pons-sniper.yaml` runtime, not the Bags API hot path | `cli/main.py` arg parse + `run()` dispatch |
| Listener loop lifecycle | RH WSS `TokenLaunched` subscribe/reconnect loop registered as a task | `monitoring/bags_onchain_listener.py` start/stop + `create_task` |
| Coordinator + dry_run | Durable execution gated by `dry_run`, default off | `trading/coordinator.py` `dry_run` gating |
| Lifecycle registration | `register_cleanup` + `create_task(run/start)` per resource; awaited close | `web/main.py` lifecycle registration + `core/lifecycle.py` |
| Alert worker always on | AlertWorker consuming Pons decision events, no disable flag | `alerting/worker.py`, `alerting/alert_router.py` |
| Persistence | One `PersistenceStore.start()`/`close()` owner for the process | `persistence/store.py` |
| Shared DB + operator bus | Same SQLite file as FastAPI webhook process | `config/config.yaml` `database_path`; `web/main.py` |
| Maintenance coordinator | Pons prune jobs registered at startup | `persistence/maintenance_coordinator.py` |
| Systemd unit template | `degenscope-pons.service` for isolated bot entry | `config/systemd/degenscope-api.service` |

Spike rules: machine-readable JSON only under `playground/out/pons_lifecycle_spike/`; forensic
narrative in the completion chat; do not import from `External_Projects_to_Reference/` at runtime.

## 5) Codebase Anchors

Re-open before editing. Names are the anchors; line numbers go stale.

**Lifecycle / entry (reuse — do not fork)**

- `src/degenscope_v2/core/lifecycle.py` — `LifecycleManager`, `register_cleanup(callback)`,
  `create_task(...)`, `shutdown()`
- `src/degenscope_v2/web/main.py` — reference pattern for `LifecycleManager` registration +
  `create_task(run/start)` for long-lived workers (Bags API process — do **not** add Pons here)
- `src/degenscope_v2/cli/main.py` — `parse_args()` (`--config`, `--bot bots/*.yaml`),
  `run(args)` dispatch (add Pons routing here)

**Pons components (built by `02`–`05`, wired here)**

- `src/degenscope_v2/monitoring/pons_listener.py` — RH WSS `TokenLaunched` listener
- `src/degenscope_v2/trading/pons_vault_trader.py` — FCFS trader (`l1_tick`, presign, single-nonce)
- `src/degenscope_v2/trading/pons_strategy.py` / `trading/pons_dump_watch.py` / `trading/pons_bundle_profiler.py` / `trading/pons_post_fill.py` (`build_pons_post_fill_orchestrator`)
- `src/degenscope_v2/pons/runtime.py` — **new** orchestrator this prompt creates

**Alerting (reuse — always on for Pons)**

- `src/degenscope_v2/alerting/worker.py` — AlertWorker
- `src/degenscope_v2/alerting/alert_router.py` — add `PONS_ALERT_TRIGGERS` branch (prompt `12`)

**Persistence / config**

- `src/degenscope_v2/persistence/store.py` — `PersistenceStore.start()` / `close()`
- `src/degenscope_v2/persistence/maintenance_coordinator.py` — `PersistenceMaintenanceCoordinator`,
  register Pons prune families (after prompt `11`)
- `src/degenscope_v2/core/config.py` + `config/config.yaml` + `config/pons/*.yaml`
  — **`database_path` must match** the FastAPI `degenscope-api` process for cross-process operator
  commands and shared ledger rows
- `config/systemd/degenscope-api.service` — reference unit (API `--serve`; **do not** add Pons
  listener/trader here)
- `config/systemd/degenscope-pons.service` — **new** unit this prompt authors (isolated
  `--bot bots/pons-sniper.yaml`; no `--serve`)
- `bots/pons-sniper.yaml` — **new** bot overlay
- `config/config.yaml` — `telegram.destinations`, `telegram.allowed_users` (same bot for Pons alerts)
- `AGENTS.md` / `CLAUDE.md`

## 6) Scope Contract

### In scope

1. `pons/runtime.py` — a complete orchestrator that constructs, in a single isolated process:
   one shared `PonsRpcClient` (HTTP), `PersistenceStore`, the Pons listener (per-lane WSS),
   the vault
   trader/strategy, dump-watch, bundle profiler, and the AlertWorker; registers every one with
   `LifecycleManager.register_cleanup` and launches loops via `create_task`.
2. `cli/main.py` dispatch: `--bot bots/pons-sniper.yaml` routes to `pons/runtime.py` as an
   **isolated** process, not into the Bags API `web/main.py` process.
3. `bots/pons-sniper.yaml` overlay + typed config (`dry_run` default true; alert-always-on
   wiring; shared-client timeouts/limits).
4. Startup/shutdown correctness: partial-startup failures close already-created resources
   best-effort, log the cleanup result, then propagate; `asyncio.CancelledError` preserved.
5. Wire the post-fill orchestration that `05` relies on: on fire/fill, **arm dump-watch in
   parallel** with fill confirmation, then schedule tier classification and bundle profiling
   off the hot path; enqueue `PONS_*` alerts (prompt `12` API) for discoveries and exits.
6. **Shared SQLite:** resolve `database_path` from merged config — **identical** to the running
   `degenscope-api` / `web/main.py` process so `pons_operator_commands` and ledger tables are
   visible to both processes.
7. **Maintenance coordinator:** when `persistence.maintenance.enabled`, construct and start
   `PersistenceMaintenanceCoordinator`, register Pons prune jobs from prompt `11`, and register
   cleanup on shutdown.
8. **`config/systemd/degenscope-pons.service`** — systemd unit template mirroring
   `degenscope-api.service` hardening (`User=degenscope`, `WorkingDirectory=/var/www/degenscope`,
   `EnvironmentFile`, `ReadWritePaths` for `logs/` + `data/`) but **`ExecStart` runs the isolated
   Pons bot** (no `--serve`).
9. Focused tests, discrepancy log, source gates.

### Out of scope / Non-goals

- Changing buy/fire/unlock (`04`) or strategy/exit math (`05`).
- Registering Pons into the shared Bags API process.
- Any flag that disables Pons Telegram/AlertWorker.
- Defaulting live trading on.
- Editing `scripts/deploy_production.sh` or the deploy manual (**prompt `08`**).

## 7) Behavior Contract

Every Change cites a **Pattern reference**. Implement exactly; do not widen scope.

### Change 1: Dedicated isolated Pons runtime (`pons/runtime.py`)

- **Current:** No Pons process orchestrator exists; components from `02`–`05` are unwired.
- **Required:** Create `PonsRuntime` (or `async def run_pons(...)`) that:
  1. loads config + `bots/pons-sniper.yaml` overlay;
  2. constructs **one** shared HTTP client (`PonsRpcClient`) for JSON-RPC reads/broadcast; the
     **listener** owns one WSS connection **per race lane** (~3 concurrent sockets — prompt
     ``03`` §2.1), not a single process-wide WSS client;
  3. starts `PersistenceStore` (single owner);
  4. constructs dump-watch / strategy / bundle profiler / AlertWorker first, then
     `PonsVaultTrader(config, store, rpc_client, on_fill=build_pons_post_fill_orchestrator(config, store, rpc_client, trader))`
     where the factory in `trading/pons_post_fill.py` arms dump-watch **first** on fill, then
     schedules tier classification + bundle profiling + exit monitor off the hot path (prompt ``05`` /
     Change 6); then
     `PonsListener(race_lanes=config.pons.rpc.listener_wss_race_lanes(config.pons.chain.env_name),
     store=store, config=config, on_launch=trader.handle_launch)` (prompt ``03`` §2.1 —
     **not** `listener_wss_endpoints()`; listener has **no** `rpc_client` — HTTP client is
     runtime-owned and injected into trader + dump-watch);
     runtime may wrap `on_launch` to also call `enqueue_pons_alert(..., alert_type="PONS_LAUNCH")`
     (prompt ``12``) without blocking the trader hot path;
  5. registers each with `LifecycleManager.register_cleanup` and launches loops with
     `create_task`;
  6. awaits shutdown and closes all resources.
  This runs as its **own** process — **not** inside `web/main.py`.
- **Pattern reference:** `web/main.py` `LifecycleManager` registration + `create_task(run/start)`
  (structure only); `core/lifecycle.py` `register_cleanup`; `persistence/store.py`
  `start()`/`close()`.

### Change 2: CLI/bot entry for the isolated lane

- **Current:** `cli/main.py` with `--serve` starts FastAPI; without `--serve` the main loop is
  currently a no-op wait — **not** sufficient for Pons.
- **Required:** Add routing so `poetry run degenscope --config config/config.yaml --bot
  bots/pons-sniper.yaml` (without `--serve`) invokes `pons/runtime.py` and runs until shutdown.
  The Pons profile must **not** boot the Bags API hot path and must **reject** `--serve` combined
  with the Pons bot overlay (fail closed with a clear error — one process, one role). Create
  `bots/pons-sniper.yaml` selecting the Pons lane (no secrets in YAML; secrets via `.env`/`${ENV_VAR}`).
- **Pattern reference:** `cli/main.py` `parse_args()` / `run(args)` bot dispatch.

### Change 3: Shared HTTP client + listener-owned lane WSS

- **Current:** N/A (new process).
- **Required:** Construct exactly one HTTP client (`PonsRpcClient`) at the runtime boundary and
  inject it into trader, dump-watch, and any **non-listener** enrichment paths. The **listener**
  constructs and closes one WSS connection per `PonsWssRaceLane` inside `PonsListener` (prompt
  ``03`` §2.1) — not a single process-wide WSS client; **do not** pass `PonsRpcClient` into
  `PonsListener` (discovery hot path never awaits HTTP enrichment). Pair every long-lived resource
  with an awaited close. Configure transport timeouts and connection limits from Pons config. No
  per-event/per-poll HTTP client creation.
- **Pattern reference:** `AGENTS.md` resource/session ownership; per-lane WSS lifecycle in
  `monitoring/bags_onchain_listener.py` (adapted for parallel race lanes).

### Change 4: Alerts always active (no disable flag)

- **Current:** AlertWorker + routing exist for other lanes.
- **Required:** Register the AlertWorker for the Pons process and wire Pons discovery/exit
  enqueue events to Telegram via **`PONS_*` trigger families** (prompt `12` — add
  `PONS_ALERT_TRIGGERS` branch in `alert_router.py`; **do not** overload `TRADE_DECISION`).
  Route to **existing** `telegram.destinations` from `config/config.yaml` (same bot token and
  chat IDs as Bags/Pump/ScopeDex — no separate Pons Telegram config). There must be **no** config
  flag that disables Pons Telegram delivery. Alerts fire in both `dry_run` and live modes.
- **Pattern reference:** `alerting/worker.py` + `alerting/alert_router.py` `PUMP_ALERT_TRIGGERS`
  branch pattern; `core/config.py` `TelegramConfig.destinations`.

### Change 5: Live trading off by default (`dry_run` gate)

- **Current:** `trading/coordinator.py` already models `dry_run` gating for durable execution.
- **Required:** The vault buy/sell broadcast path is gated by a `pons.trading.dry_run`/`pons.trading.enabled`
  typed config, default **dry_run true (live trading off)**. In `dry_run` the lane performs
  full discovery/classification/dump-watch/exit computation and alerts, but does **not**
  broadcast signed transactions. Enabling live trading is an operator action (config change),
  documented as the only path to live buys/sells. Alerts are independent of this flag.
- **Pattern reference:** `trading/coordinator.py` `dry_run` gating.

### Change 6: Post-fill orchestration (parallel dump-watch, off-path analytics)

- **Current:** `05` defines the resolver/dump-watch/profiler but relies on `06` to schedule
  them relative to the fill event.
- **Required:** On fire/fill from the trader, **arm dump-watch in parallel with fill
  confirmation** (do not await tier classification first — invariant 7), then schedule tier
  classification (`05` resolver) and bundle profiling as off-hot-path tasks. Emit the discovery
  and exit alerts. Carry the trader's hot-path metrics (`gate_open_l2`,
  `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`) through to persisted rows and alert
  context (invariant 9).
- **Pattern reference:** `on_fill(FillResult)` seam from `trading/pons_vault_trader.py` (`04`);
  `build_pons_post_fill_orchestrator(...)` from `trading/pons_post_fill.py` (`05`); dump-watch
  arm API from `trading/pons_dump_watch.py` (`05`); `create_task` scheduling in
  `core/lifecycle.py`. Runtime owns `PonsRpcClient.close()` — trader ``04`` may call
  `rpc.start()` but does **not** close the shared client on `stop()`. **Shutdown hygiene
  (post–CodeRabbit remediation):** the orchestrator exposes a shared
  `background_tasks: set[asyncio.Task]` populated via `pons/tasks.py`
  `track_background_task(...)` for post-fill profiler/ledger/alert upserts — runtime
  `register_cleanup` must **await pending tasks** (bounded timeout) before `PersistenceStore.close()`
  so fire-and-forget ledger/alert work is not dropped on fast shutdown.

### Change 7: Startup/shutdown correctness

- **Current:** N/A (new).
- **Required:** On partial startup failure, close already-created resources best-effort, log the
  cleanup result with a stable event name, then propagate the startup failure (do not swallow).
  Preserve `asyncio.CancelledError` on shutdown rather than converting cancellation into a
  degraded success. All registered cleanups run on `shutdown()`.
- **Pattern reference:** `AGENTS.md` "register started clients/workers; on partial startup
  failure close best-effort, log, propagate"; `core/lifecycle.py` `shutdown()`.

### Change 8: Structured metrics, config, tests, discrepancy log

- **Required:** Emit `pons_runtime_started`, `pons_runtime_shutdown`,
  `pons_resource_cleanup`, `pons_trading_mode` (dry_run/live) with low-cardinality fields. Add
  typed config with rollback flags. Add focused tests. Update `03_discrepancy_log.md`. Run gates.
- **Pattern reference:** startup dry-run logging in `web/main.py` (`coordinator_dry_run=…`);
  AGENTS.md structlog + Task completion verification gate; series `03_discrepancy_log.md`
  append template.

### Change 9: Dual-process deploy contract (Pons runtime + API webhook)

- **Required:** Document and test the **two-process** production topology:
  1. **`degenscope-api`** (FastAPI / `web/main.py`) — owns `POST /webhook/telegram`, operator
     callback ACL, `pons_operator_commands` inserts (prompt `13`); **does not** run Pons listener/trader.
  2. **`pons-sniper`** (`cli/main.py --bot bots/pons-sniper.yaml`) — owns listener, trader,
     dump-watch, AlertWorker consumer for `PONS_*`, command consumer for operator sells/holds.
- Both processes share **`database_path`** and `.env` Telegram bot token; only the API process
  receives inbound Telegram webhooks.
- **Pattern reference:** existing `config/systemd/degenscope-api.service`; Bags API vs worker
  split — Pons trading is isolated, callbacks stay on API.

### Change 10: Shared SQLite + maintenance coordinator

- **Required:**
  - Resolve `database_path` from config — must be the **same file** the API process uses
    (default repo-relative path under checkout root).
  - When `persistence.maintenance.enabled`, start `PersistenceMaintenanceCoordinator` in the
    Pons runtime; register `prune_pons_*` jobs from prompt `11`; single coordinator owner per
    process (Pons runtime owns its instance; API may have its own — prune idempotent).
- **Pattern reference:** `persistence/maintenance_coordinator.py`; `web/main.py` maintenance startup.

### Change 11: Systemd unit template (`degenscope-pons.service`)

- **Current:** Only `degenscope-api.service` exists; no tracked unit for the isolated Pons bot.
- **Required:** Add `config/systemd/degenscope-pons.service` with:
  - `[Unit]` — `After=network-online.target redis-server.service`; `Wants=redis-server.service`
    (no WARP dependency — Pons uses RH RPC from `.env`, not ScopeDex browser transport).
  - `[Service]` — same `User`/`Group`/`WorkingDirectory`/`EnvironmentFile`/`Restart`/`UMask`/
    `ReadWritePaths` pattern as `degenscope-api.service`.
  - **`ExecStart`** (locked shape):

    ```ini
    ExecStart=/var/www/degenscope/.venv/bin/python -m degenscope_v2.cli.main \
      --config config/config.yaml \
      --bot bots/pons-sniper.yaml \
      --log-level INFO
    ```

  - **Must not** pass `--serve`, `--host`, or `--port` — webhook ingress stays on `degenscope-api`.
  - Component logging: Pons runtime must call `setup_logging` with `component_log_dir` so
    `logs/pons.log` and aggregate `errors.log` are written (prompt `11` / `PONS-LOG-01`).
- **Install/enable:** prompt **`08`** copies this file to `/etc/systemd/system/`, runs
  `systemctl enable degenscope-pons`, and restarts it from `deploy_production.sh` — this prompt
  **authors the unit only**.
- **Pattern reference:** `config/systemd/degenscope-api.service`; deploy manual § Introduction.

## 8) Input / Output Contracts

### Inputs (logical)

- CLI args (`--config`, `--bot bots/pons-sniper.yaml`); merged config + Pons overlay.
- `.env` secrets via `${ENV_VAR}` (RPC endpoints, operator key handling per `01`).
- Component constructors from `02`–`05`.

### Outputs (logical)

- A running isolated Pons process with all resources lifecycle-registered.
- Telegram alerts for discoveries and exits (always on).
- Signed buy/sell broadcasts only when `dry_run` is false (operator-enabled).
- Structured lifecycle logs; persisted decision/exit rows.

### External dependencies

- Deployed `PonsSniperVault`; RH WSS/HTTP endpoints (owned by the shared clients here).
- Telegram (via existing AlertWorker). No runtime import from `External_Projects_to_Reference/`.

## 9) Integration and Configuration Considerations

- The Pons process is **fully isolated** from the Bags/Solana API **hot path** — do not register
  Pons listener/trader loops into `web/main.py`. The API process still runs for Telegram webhook
  ingress and shared SQLite operator commands (`13`).
- **`database_path` must match** between `degenscope-api` and `pons-sniper` — operator callbacks
  and ledger rows are invisible across processes if paths diverge.
- `PersistenceStore` is the single durable authority per process connection; Redis (if used) is
  optional acceleration.
- Do not await network work inside `PersistenceStore.transactional()`.
- Secrets never in `bots/pons-sniper.yaml` or `config/pons/*.yaml`; only in `.env` / env
  interpolation. Operator private key handled per `01` (SecretStr; consumed only at the narrow
  signing call site).
- Pons is Robinhood-Chain only (chain id `4663`); do not leak Pons config into Bags/Solana lanes.
- Telegram-always-on and trading-off-by-default are independent and both must hold.
- Pons alerts use **the same** `telegram.bot_token` and `telegram.destinations` as the rest of
  DegenScope — do not introduce a second bot or chat list for the Pons lane.
- **Local dev:** run **two terminals** — (1) `./scripts/deploy_development.sh` or
  `degenscope --serve` for API/webhook; (2) `poetry run degenscope --config config/config.yaml
  --bot bots/pons-sniper.yaml` for the isolated Pons runtime. Dev deploy script wiring is
  documented in prompt `08`; optional wrapper script is not required.

## 10) Implementation Rules

1. Complete lane isolation: dedicated process/entry; never registered into the Bags API process.
2. One owner per long-lived resource (HTTP client, WSS client, `PersistenceStore`, workers);
   construct at the lifecycle boundary; pair with awaited cleanup; register with
   `LifecycleManager`.
3. Telegram/AlertWorker/**`PONS_*`** always active for Pons; no disable flag.
4. Live trading gated by `pons.trading.dry_run`/`pons.trading.enabled`, default off; enabling is operator action.
5. Absolute package imports; strict typing; `structlog` event names; Pydantic v2 config; reuse
   existing lifecycle/alerting/persistence patterns (no forks).
6. Follow the `AGENTS.md` task completion verification gate; forensic narrative in the
   completion chat; machine-readable JSON only under `playground/out/pons_lifecycle_spike/`.

### Ten hot-path invariants (verbatim — never violate)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when vault env set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump`.
8. Always presign buy before unlock wait; fire immediately on `l1_tick_gate`.
9. Always structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` — not quiet
    rank #1.

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. `poetry run degenscope --config config/config.yaml --bot bots/pons-sniper.yaml` starts a
   **separate isolated** Pons process (not the Bags API process), constructs all resources, and
   registers each with `LifecycleManager` for awaited cleanup.
2. Exactly one HTTP client and one WSS client own the process's connections; no per-event client
   creation (proven by a test / inspection).
3. AlertWorker + **`PONS_*`** routing is registered and has **no** disable flag; alerts fire in
   both `dry_run` and live modes via existing `telegram.destinations`. (Full message shape
   ownership: prompts `12`/`13`.)
4. `pons.trading.dry_run`/`pons.trading.enabled` defaults to **off**; in `dry_run` no signed buy/sell broadcasts
   occur but discovery/exit alerts still fire.
5. Dump-watch is armed in parallel with fill confirmation; tier classification and bundle
   profiling run off the hot path.
6. Partial-startup failure closes created resources best-effort, logs, and propagates;
   `CancelledError` preserved on shutdown.
7. Structured lifecycle metrics present; discrepancy log updated with rollback flags.
8. `config/systemd/degenscope-pons.service` exists; `ExecStart` matches Change 11 (no `--serve`);
   unit is valid (`systemd-analyze verify` or documented manual check).
9. `--bot bots/pons-sniper.yaml` with `--serve` fails closed (single-role processes).

### Verification plan (run and paste output in completion chat)

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_runtime.py tests/test_pons_lifecycle.py tests/test_pons_cli_dispatch.py -q
systemd-analyze verify config/systemd/degenscope-pons.service 2>/dev/null || echo "REVIEW: verify on deploy host"
```

- **Expected:** `mypy` — `Success: no issues found`; `black --check` — no reformat; `ruff
  check` — `All checks passed!`; `pytest` — listed tests pass, exit `0`.
- Record every skipped/pre-existing failure with cause.

## 12) Rollback and Deliverables

### Rollback

- Live trading rollback is the default posture: set `dry_run=true` (already default) to stop
  signed broadcasts while keeping alerts.
- The Pons process is independently stoppable (its own entry) without touching the Bags API
  process — the operational rollback for the whole lane is "do not launch the Pons bot".
- Note: there is **no** rollback flag that disables Pons Telegram alerts (by design).

### Deliverables

1. `pons/runtime.py`, `cli/main.py` dispatch, `bots/pons-sniper.yaml`, typed config,
   `config/systemd/degenscope-pons.service`.
2. Focused tests covering every acceptance criterion.
3. `03_discrepancy_log.md` entry for prompt `06`.
4. Completion chat: investigation confirmation, `AGENTS.md` requirement-traceability table,
   verification summary (commands + results), residual risks. Then proceed to
   `09_post_task_verification_general.md` before `11`.

**Downstream handoff (`11`–`13`):** Register `pons` in logging component fanout (`setup_logging`
with `component_log_dir` + `error_log_file`). Ledger repo and Telegram formatters are wired in
`11`/`12`; operator callback command bus in `13`. AlertWorker must run as a dedicated asyncio
task whose backlog does not stall the trader event loop.

## 13) Mandatory Claim Verification Gate

Before writing a single line of production code, confirm against live code:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Open `core/lifecycle.py` and confirm `LifecycleManager`, `register_cleanup(callback)`,
   `create_task(...)`, and `shutdown()` signatures.
3. Open `cli/main.py` and confirm `parse_args()` (`--config`, `--bot`) and the `run(args)`
   dispatch seam where a Pons profile can be routed.
4. Confirm `web/main.py` uses `LifecycleManager` registration + `create_task(run/start)` as the
   structural pattern (do not add Pons into that process).
5. Confirm `alerting/worker.py` + `alerting/alert_router.py` expose AlertWorker routing — add
   `PONS_ALERT_TRIGGERS` branch per prompt `12` (do **not** overload `TRADE_DECISION`).
6. Open `config/systemd/degenscope-api.service` and plan `degenscope-pons.service` parity
   (WorkingDirectory, EnvironmentFile, ReadWritePaths, **different ExecStart**).
7. Confirm `trading/coordinator.py` `dry_run` gating semantics and `persistence/store.py`
   `start()`/`close()` ownership.
8. Confirm the Pons components (`monitoring/pons_listener.py`, `trading/pons_vault_trader.py`,
   `trading/pons_strategy.py`, `trading/pons_dump_watch.py`, `trading/pons_bundle_profiler.py`)
   expose constructors + start/stop and the fill-confirmation / dump-watch-arm seams this prompt
   wires.
9. Flag any discrepancy, stale claim, or missing seam in `03_discrepancy_log.md` **before**
   implementing. Do not invent lifecycle helpers, bot-dispatch keys, or alert families not
   justified by live code. If a Pattern reference target does not exist or differs, stop that
   slice, record it, and choose the nearest proven seam.

Every statement here is verifiable against the current repository. Treat unverified assumptions
as blockers, not implementation licenses.
