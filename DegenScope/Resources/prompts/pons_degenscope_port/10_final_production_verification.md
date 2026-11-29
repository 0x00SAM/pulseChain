# Final Pons → DegenScope Port Production Verification and Series Closure

> **Series closure.** This is the last verifier for the Pons → DegenScope port. It closes the
> whole series (`01`–`08`) against **owner-locked, production-grade** reality: complete lane
> isolation, Telegram alerts always on, trading `dry_run` default true, deployed vault
> `PonsSniperVault`, V8 `l1_tick` fire path, and the FCFS vault pipeline ported from the spike
> oracle. Close against the **actual diff, live modules, live config, and spike JSON** — not chat
> summaries, and not the original plan text where the discrepancy log records a correction.

## 1) Task Metadata

- **Prompt id**: `pons_degenscope_port_10`
- **Task Type**: `verification`
- **Priority**: `P0`
- **Target Branch/Range**: completed series branch (prompts `01`–`08`)
- **Depends on**: prompt `08` completed **and** prompt `09` emitting `PASS` (or `CONDITIONAL_PASS`
  with owned residuals) for prompt `08`; prompts `11`–`13` completed with `09` PASS each
- **Finding coverage**: `PONS-C8E2-*`, `PONS-V8-01`, `PONS-V6-01`, `PONS-AST-01`, `PONS-FCFS-01`,
  `PONS-NONCE-01`, `PONS-RPC-01`, `PONS-ALERT-01..05`, `PONS-LEDGER-01..05`, `PONS-LAT-01`,
  `PONS-LOG-01`, `PONS-OP-01..05`
- **Owner Intent / Done-when**: live code, config, tests, and docs **independently** prove a
  **PRODUCTION-GRADE** Pons lane (**NOT** an MVP) with the full I1a–I3 **and I4 alert/ledger/
  operator** contract wired, or the verifier identifies explicit residual owners for anything not
  fully closed.
- **Allowed production change**: bounded fixes proven necessary by this closure. No redesign, no new
  feature, no re-opening of settled spike conclusions.

## 2) Objective and Business Context

Re-read the series overview (`00_series_overview.md`), the per-prompt Done-when contracts (`01`–`08`
**and `11`–`13`**), and the **2026-dated** corrections in `03_discrepancy_log.md`; then verify
scope against the actual diff. The Pons lane must stand on its own as a **complete, competitive**
sniping + alerting lane: isolated process, always-on Telegram, off-by-default trading, hot-path
fire pipeline matching spike oracle metrics, **plus** creator/first-buyer ledger, Telegram message
shapes with PnL exits and honest execution feedback, and cross-process operator sell/hold. Do not
close from prior chat summaries.

## 3) Executor weakness header

You are a **context-free executor**. Trust only the live diff, live modules, live config, spike JSON
under `External_Projects_to_Reference/Pump-Tires-Monitor/data/`, and command output. **Fail closed**:
any requirement that cannot be proven against live evidence is a residual owner or `FAIL`, never an
assumed `PASS`.

## 4) HARD RULE (include verbatim)

> Do **not** write ill-informed documentation or placeholder code that wrongly signals a **capability blocker** when the finding is only an **arbitrary measurement gap** (missing log fields, incomplete account census, thin live sample, absent raw payload dump, etc.). **Everything needed to build a production-grade Pons lane is already evidenced** in synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven spike semantics**; do not re-litigate spike conclusions.

Corollary: a measurement gap is a documented residual under `CONDITIONAL_PASS`. A **stub,
placeholder, or deferred core hot path is a `FAIL`** and can never close the series.

## 5) Codebase Anchors

- `Resources/prompts/pons_degenscope_port/00_series_overview.md` (locked decisions, invariants, env boundary, spike oracle index, discrepancy log template)
- `Resources/prompts/pons_degenscope_port/01_config_and_env.md` … `08_deploy_host_validation.md`
- `Resources/prompts/pons_degenscope_port/11_identity_schema_and_ledger.md` …
  `13_operator_overrides_and_webhook.md`
- `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md` (per-prompt verifier records)
- `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- `Resources/prompts/prompt_structure.md`, `AGENTS.md`, `CLAUDE.md`
- Live Pons lane (locked layout): `src/degenscope_v2/pons/` (protocol/constants/models/runtime/
  repository/operator_commands), `monitoring/pons_listener.py`, `trading/pons_vault_trader.py` +
  strategy/dump-watch/profiler, `alerting/pons_alert_models.py` (or equivalent)
- `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/pons/`, `bots/pons-sniper.yaml`, `.env`
- `src/degenscope_v2/persistence/store.py` (PersistenceStore boundary)
- `src/degenscope_v2/trading/coordinator.py`, `src/degenscope_v2/web/main.py` (lifecycle registration pattern)
- Spike oracle (port semantics only, never imported): `External_Projects_to_Reference/Pump-Tires-Monitor/spikes/spike_pons_tx_landing.py`, `.../contracts/PonsSniperVault.sol`, `.../Resources/robinhood_chain_constants.json`, `.../development.env`, `.../production.env`, `.../data/pons_*.json`

## 6) Scope Contract

**In:** full I1a–I3 **and I4 (alert/ledger/operator)** requirement traceability, code/config/doc/test
review, hot-path invariant re-proof, **PONS-LAT-01 non-blocking proof**, parity vs spike oracle
metric contracts, env-boundary review, dead-path / write-only producer scan, PersistenceStore
ownership + retention/pruning audit, component logging (`pons.log` + `errors.log`), `SecretStr`
audit, full Poetry gates + parity tests, discrepancy-log closure review, residual-owner
classification.

**Out:** new architecture, threshold re-tuning, unrelated cleanup, remote redeploy, vault
redeploy/verify, re-opening settled spike conclusions (C8E2, V6 mempool-lead retire, V8 l1_tick),
**Supabase wiring**, rewriting evidence.

**Non-Goals:** signing off from memory; treating a documentation-only pass as functional proof;
enabling live trading; presenting a quiet-window rank #1 as competitive success; or converting a
measurement gap into a claimed capability blocker.

### Upstream dependency (do not close early)

Before measuring the series, confirm prompt `09` accepted each of prompts `01`–`08` **and
`11`–`13`** (`PASS`, or `CONDITIONAL_PASS` with owned residuals that do not invalidate the hot
path). If prompt `09` never ran for some `N`, run it first — do **not** substitute this final
verifier for the per-prompt gate. Do not declare the series `PASS` until prompt `08` + prompt
`09`-for-`08` are both green **and** prompts `11`–`13` are green, and this closure passes.

## 7) Must prove (production-grade closure requirements)

1. **Full I1a–I3 requirement traceability** across prompts `01`–`08` (table in §12) — every step
   maps to a live module/config/test or an explicit owned residual.
2. **Isolated process lifecycle**: Telegram alerts **always on** for Pons discoveries + exits
   (routed via `PONS_*` to **existing** `telegram.destinations`); trading `dry_run` defaults
   **true**; **no Bags/Solana hot-path coupling**; **dual-process** deploy (`degenscope-api` +
   `pons-sniper`) with **matching** `database_path`.
3. **FCFS vault pipeline parity** vs the inlined spike oracle metric contracts (`fill_minus_gate_open_l2`,
   `gate_open_l2`, `unlock_ready_reason`, `rank`) — parity tests/replay match the fixture semantics.
   Parity means: the ported pipeline computes the same gate/fill/unlock-reason/rank values the spike
   oracle (`spike_pons_tx_landing.py` + `data/pons_tx_landing_spike.json`) produced for the same
   inputs, within the documented tolerance; a diverging metric contract is `FAIL`, not a rounding
   footnote.
4. **Env boundary**: laptop (development) vs Contabo (production) RPC split — WSS Chainstack (prod) /
   PublicNode (dev); HTTP Alchemy; `PONS_VAULT_UNLOCK_MODE=l1_tick` on production. Secrets live in
   `.env` / typed config, never in YAML.
5. **Contested success metric still present**: `fill_minus_gate_open_l2 ≤ 2` and `rank ≤ 2` are the
   competitive bar, wired and emitted. Quiet rank #1 is **not** accepted as success.
6. **No placeholders**, no deferred core path, no runtime import from `External_Projects_to_Reference/`.
7. **Dead-path / write-only producer scan**: every producer has a live consumer; **PersistenceStore**
   is the single SQLite owner; **`SecretStr`** wraps every key/credential in typed config.
8. **Full Poetry gates + parity tests + discrepancy-log closure review** all pass / are reconciled.
9. Final `PASS | CONDITIONAL_PASS | FAIL`. The **P2 creator-approve** path and **depth bands** are
   **backlog, NOT PASS blockers**, provided the V1 disabled contract is wired
   (`minPoolWeth = 0`, `max = uint256.max`).
10. **Contract constants match deployment**: vault address
    `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`; selectors snipe `0x2587596a`, dump `0x5d2d1e88`;
    `chain_id = 4663`.
11. **Alert/ledger/operator (I4):**
    - Chain identity `4663` registered; `pons_*` SQLite tables (incl. `pons_operator_holds`) +
      `PonsLedgerRepository` + prune (30/30/14d) wired; **no** `pumpfun/repository` for Pons history.
    - Telegram discovery/exit shapes include PnL on exits; **no pool address** in body.
    - GMGN RH URL `https://gmgn.ai/robinhood/token/{address}`; DexScreener RH
      `https://dexscreener.com/robinhood/{address}` in keyboards.
    - Alerts use **same** Telegram bot + `telegram.destinations` as rest of system.
    - All Pons sends use `disable_web_page_preview=True`.
    - Honest execution status on sells (confirmed **or** failure — never silent).
    - `pons_sell` / `pons_hold` cross-process command bus works; webhook on API process; hold
      durable in `pons_operator_holds`.
    - **`PONS-LAT-01`:** no formatter/Telegram/ledger join on fire/dump coroutine (proven by test/grep).
    - **`PONS-LOG-01`:** `pons` component log + aggregate `errors.log`.
    - **Creator summary pre-cache:** `get_pons_creator_summary` + Redis mirror (prompt `11`); tier
      reads off hot path only.
    - **No Supabase** in Pons ledger path.

## 8) Hot-path latency isolation (re-prove — finding PONS-LAT-01)

Read live hot-path modules fully. Prove **secondary work is enqueue-only**:

1. `pons_vault_trader.py` fire path does not import/call `format_pons_*` or `send_message*`.
2. `pons_dump_watch.py` dump path enqueues alerts **after** broadcast initiation — does not await
   Telegram delivery.
3. Exit evaluation may read **pre-cached** creator summary only — no unbounded SQLite join or
   first-buyer RPC on critical path.
4. Webhook `pons_sell` handler enqueues command only — no vault signing in webhook process.
5. AlertWorker backlog does not block trader event loop (dedicated task + bounded behavior).

Any violation = **`FAIL`**, not `CONDITIONAL_PASS`.

## 9) Investigation Findings Matrix (closure status required)

Every finding below must reach a closure status: `CLOSED` (proven in live code/config/test),
`OWNED-RESIDUAL` (measurement gap or backlog with named owner), or `OPEN` (`FAIL`).

| Finding id | Evidence / spike JSON | Production implication | Closure status |
| --- | --- | --- | --- |
| `PONS-C8E2-*` | `data/pons_unlock_fire_budget.json`, `data/pons_tx_landing_spike.json` | C8E2 = competitive benchmark; contested `fill_minus_gate_open_l2 ≤ 2` is the success bar, not quiet rank #1 | |
| `PONS-V8-01` | `data/pons_l1_tick_fire.json`, `data/pons_tx_landing_spike.json` | V8 `l1_tick` gate ≡ `eth_call` at gate; presign-before-unlock; 0 unsafe ticks | |
| `PONS-V6-01` | synthesis §15 (V6 retire) | Mempool-lead path retired (`PONS_VAULT_MEMPOOL_LEAD=0`); do not reintroduce | |
| `PONS-AST-01` | `data/pons_local_create2_full_spike.json` | CREATE2 address computed locally (~3ms); no gate on getTx/logo/socials | |
| `PONS-FCFS-01` | `data/pons_rare_bundle_casestudy.json`, `data/pons_dump_late_forensics.json` | FCFS vault pipeline + dump-watch (`Approval`+`Transfer` → `vault.dump`) ported faithfully | |
| `PONS-NONCE-01` | `spike_pons_tx_landing.py` hot path | Single nonce, fixed gas 350000, no parallel multi-nonce, tip=0 | |
| `PONS-RPC-01` | `data/pons_provider_latency_comparison.json` (+ SERVER mirror), `production.env` / `development.env` | Env-split RPC: WSS Chainstack (prod) / PublicNode (dev); HTTP Alchemy; `l1_tick` prod | |
| `PONS-LEDGER-01` | `contracts/identity.py` | Chain `4663` registered; EVM checksum validation | |
| `PONS-LEDGER-02..05` | prompts `11`, Pump/Bags patterns | `pons_*` tables, store APIs, prune 30/30/14d, no network in transactional | |
| `PONS-LAT-01` | `00` latency contract, AlertWorker pattern | Hot path enqueue-only; violation = FAIL | |
| `PONS-LOG-01` | `logging_config.py` | `pons.log` + `errors.log` fanout | |
| `PONS-ALERT-01..05` | prompts `12`, Bags/Pump formatters | PnL exits, GMGN RH, no previews, no pool in body | |
| `PONS-OP-01..05` | prompt `13`, callback_handlers | Cross-process sell/hold; thin webhook | |

## 10) 10 hot-path invariants (re-prove end to end)

Read the live hot-path module(s) fully and prove each holds (cite file:symbol):

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on the buy hot path — fixed gas `350000`.
3. Never parallel multi-nonce buys.
4. Never gate buy on logo / socials / `getTransaction` — hard reject only when pool WETH `< 0.05`.
5. Never tip-auction — `tip = 0`.
6. Never use the `SwapRouter` buy path when the vault is set.
7. Always dump-watch `Approval(any)` + `Transfer` → `vault.dump`.
8. Always presign before the unlock wait; fire on the `l1_tick` gate.
9. Always emit metrics `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`.
10. Competitive success = contested `fill_minus_gate_open_l2 ≤ 2` — **not** quiet rank #1.

## 11) Verification Plan

Run against the full series diff. Expect **exit 0** on every gate.

```bash
# Diff + whitespace sanity (never trust chat memory)
git status --short --untracked-files=all
git diff --stat
git diff --check

# Mandatory Python source gates
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/

# Full Pons lane + parity tests
poetry run pytest tests/ playground/tests/ -k 'pons' -q

# Contract constants must match deployment (vault addr, selectors, chain_id)
rg -n "0x738A0F600df4A767F9DC92e83EC1b13c409a3648|0x2587596a|0x5d2d1e88|4663" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py src/degenscope_v2/monitoring/pons_*.py config/pons config/config.yaml bots/pons-sniper.yaml

# Hot-path invariant guards (fixed gas, no estimate_gas, no SwapRouter-when-vault, tip=0, single nonce)
rg -n "350000|estimate_gas|SwapRouter|tip\s*=|nonce" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py

# Contested success metric emitted (not quiet rank #1)
rg -n "fill_minus_gate_open_l2|gate_open_l2|unlock_ready_reason|rank" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py

# Guard: NO runtime import from the reference project (must print nothing)
rg -n "External_Projects_to_Reference" src/degenscope_v2 || echo "OK: no runtime reference import"

# Guard: secrets are SecretStr in typed config, never plaintext in YAML
rg -n "SecretStr" src/degenscope_v2/core/config.py
rg -n "PRIVATE_KEY|ROBINHOOD_.*KEY|API_KEY" config/ && echo "REVIEW: key-like literal in config/ (must be \${ENV} interpolation only)" || echo "OK: no plaintext keys in config/"

# Guard: single PersistenceStore SQLite owner (no ad-hoc aiosqlite in the Pons lane)
rg -n "aiosqlite|sqlite3.connect" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py src/degenscope_v2/monitoring/pons_*.py && echo "REVIEW: ad-hoc SQLite in Pons lane" || echo "OK: PersistenceStore-owned"

# Isolated process + always-on Telegram + off-by-default trading
rg -n "dry_run|trading_enabled" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py config/config.yaml bots/pons-sniper.yaml

# I4 alert/ledger/operator guards
rg -n "pons_creator_launches|pons_trade_outcomes|pons_first_buyers|prune_pons" src/degenscope_v2/persistence
rg -n "gmgn.ai/robinhood/token" config/pons src/degenscope_v2/alerting src/degenscope_v2/scopedex
rg -n "disable_web_page_preview" src/degenscope_v2/alerting -g '*pons*'
rg -n "format_pons_|send_message" src/degenscope_v2/trading/pons_vault_trader.py src/degenscope_v2/trading/pons_dump_watch.py && echo "FAIL: PONS-LAT-01" || echo "OK: hot path clean"
rg -n "pons_sell:|pons_hold:" src/degenscope_v2/telegram src/degenscope_v2/pons
rg -n '"pons"' src/degenscope_v2/shared/logging_config.py
rg -n "supabase|Supabase" src/degenscope_v2/pons src/degenscope_v2/persistence && echo "FAIL: Supabase in Pons" || echo "OK: no Supabase"
poetry run pytest tests/ -k 'pons and (alert or ledger or operator or hot_path)' -q
```

Record exact exit codes and pass/fail counts. Confirm every parity JSON verdict parses and
references the current spike-fixture semantics. Separate any pre-existing failure from a
newly-introduced one and name the cause of each.

## 12) Dead-path, ownership, and secret scan

- **Write-only producers**: every metric/event/persistence write produced by the Pons lane must
  have a live consumer (metric surfaced, alert enqueued, or exit/dump-watch reader). Flag any
  producer with no reader as `OWNED-RESIDUAL` or `FAIL`.
- **PersistenceStore ownership**: the Pons lane must use the single long-lived `PersistenceStore`
  connection and `transactional()` for multi-statement writes; no per-operation SQLite sessions.
- **SecretStr**: `ROBINHOOD_*` keys, the vault operator key, and RPC credentials must be `SecretStr`
  in typed config, read via `get_secret_value()` only at the narrow call site; never logged; never
  hard-coded; YAML uses `${ENV_VAR}` interpolation only.
- **Lifecycle isolation**: the Pons process registers/stops its own listener, vault trader, and
  workers with the lifecycle manager and shares no started client/session with the Bags/Solana lanes.

- **Retention/pruning**: `prune_pons_*` (or equivalent) runs on **`degenscope-api`**
  `PersistenceMaintenanceCoordinator` cadence (Pons overlay maintenance disabled until cross-process
  lease — see `03_discrepancy_log.md` 2026-07-23); creators 30d, outcomes 30d, first buyers 14d —
  verify config matches prompt `11`.
- **Component logging**: `pons` operational fanout writes component file + ERROR/CRITICAL to
  `errors.log`.

## 13) Requirement Traceability (I1a–I4, fill completely)

Map every synthesis step to live evidence or an owned residual. No "verified manually" without a
path/command.

| Step | Prompt | Requirement (summary) | Implementation (file:symbol) | Proof (test / command / spike JSON) | Closure |
| --- | --- | --- | --- | --- | --- |
| I1a | `01` | `config/pons/` + bot overlay + Pydantic models; env key table dev vs prod | | | |
| I1b | `02` | `degenscope_v2/pons/` CREATE2 + snipe/dump encode; selectors + chain_id | | | |
| I1c | `03` | RH WSS `TokenLaunched` race; dev `≥ 0.05` gate; persistence/events | | | |
| I1d | `04` | FCFS pipeline, `l1_tick`, edge_async, single nonce — full spike port | | | |
| I1e | `05` | Tiers, dump-watch, bundle profiler (soft), exit policy §4 | | | |
| I1f | `06` | Isolated process; Telegram live; trading flag off by default | | | |
| I2 | `07` | Machine parity vs spike fixture / replay metrics | | | |
| I3 | `08` | Contabo `production.env`, RPC table §8.3, contested metric as validation | | | |
| I4a | `11` | Chain identity 4663; SQLite ledger; Redis mirror fail-open; prune; logging | | | |
| I4b | `12` | Telegram shapes; PnL exits; GMGN; no previews; honest execution status | | | |
| I4c | `13` | Operator sell/hold command bus; ACL; idempotency; thin webhook | | | |

## 14) Explicit residual owners (classify PASS vs CONDITIONAL_PASS)

| Residual | Closure action |
| --- | --- |
| P2 creator-approve gate not implemented | Backlog — **not** a PASS blocker if V1 disabled contract is wired (`minPoolWeth = 0`, `max = uint256.max`); confirm wiring, record backlog owner |
| Pool depth bands disabled (V1) | Backlog per `data/pons_pool_depth_at_unlock_spike.json`; confirm disabled-contract wiring, not a blocker |
| Contested live soak on Contabo thin/absent | `CONDITIONAL_PASS` measurement gap owned by prompt `08`/I3; never grounds to accept a stub |
| Metric columns not yet populated by a live run | `CONDITIONAL_PASS` measurement gap; metric emission code must still be proven present |
| First-buyer census thin on live sample | `CONDITIONAL_PASS`; soft path must exist off hot path |
| Manual ETH buy keyboard presets | Backlog — V1 is sell/hold only per prompt `13` |

## 15) Mandatory Claim Verification Gate

Re-open `00_series_overview.md`, every prompt `01`–`08` **and `11`–`13`**, the prompt `09` verifier
records, the live implementation/config/schema, the spike JSON, and `03_discrepancy_log.md` before
verification.
Confirm module names, config keys, selectors, the vault address, `chain_id`, and artifact paths
align with live code. Treat all prior reports as **hypotheses**; stale or missing proof is a blocker,
not PASS evidence.

## 16) Acceptance Evidence Contract

Completion chat (per `AGENTS.md`) must include:

1. The filled §13 I1a–I4 traceability table.
2. The filled §9 Investigation Findings Matrix with closure status per finding id.
3. Exact commands and their exit codes / pass-fail counts (§11).
4. The §10 hot-path invariant re-proof (file:symbol per invariant).
5. The §8 `PONS-LAT-01` latency isolation re-proof.
6. Fixes made during closure (bounded, proven necessary).
7. Discrepancy-log closure review: which `03_discrepancy_log.md` entries are resolved vs still open
   with owners.
8. Residual risks with owner + stop condition (§14).
9. Final `PASS | CONDITIONAL_PASS | FAIL`.

Forensic narrative stays in chat, not as new `.md` under `playground/out/`.

## 17) Blocking Conditions (FAIL)

Any of the following blocks series closure: a stubbed/placeholder/deferred **core** hot path; a
broken hot-path invariant; **`PONS-LAT-01` violation** (formatter/Telegram/ledger join on fire/dump);
exit alert without PnL when outcome data exists; sell confirmation without honest execution status;
missing GMGN RH link when prompt `12` shipped; link previews enabled on Pons sends; Supabase added
to Pons ledger path; a runtime import from `External_Projects_to_Reference/`; wrong vault
address / selectors / `chain_id`; trading `dry_run` not defaulting true; Telegram alerts gated behind
a disable flag; Bags/Solana process coupling; dead operator buttons (no command bus); a write-only
producer with no consumer; a key not wrapped in `SecretStr` or a plaintext key in YAML; an ad-hoc
SQLite connection bypassing `PersistenceStore`; quiet rank #1 presented as competitive proof; or a
skipped mandatory source gate without a recorded cause.
