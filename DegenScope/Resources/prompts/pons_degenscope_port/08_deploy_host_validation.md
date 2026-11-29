# TASK TITLE: Pons Lane Deploy-Host Cutover Validation — Contabo production.env, RPC Primary Flip, l1_tick, Contested Soak

> **Executor weakness header.** You are a context-free executor with **zero** prior knowledge of the
> Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` — every deploy fact, env key, RPC role, and latency figure is
> inlined below. **Fail closed:** if any config key, RPC role, unlock mode, vault address, or metric
> contract does not match live code/config, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven seam.
> No MVP, "placeholder until capable", "stub for future", or "defer to a later prompt" language.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_08`
- **Task Type:** `verification` / `implementation` hybrid — **deploy-host cutover validation**
  (config/env/ops). It proves the ported lane runs correctly on the **Contabo production host** with
  the production RPC split and `l1_tick` unlock, and collects the **contested soak** validation. It
  **does NOT** greenlight half-wired earlier prompts, add trading behavior, or close the series.
- **Priority:** P0 (final validation before series closure)
- **Authoritative inputs:** this prompt (binding; inlined deploy facts + RPC roles are
  authoritative); live modules/config in Codebase Anchors; `AGENTS.md` / `CLAUDE.md` (typing,
  `SecretStr`, structured logging, PersistenceStore authority, portable repo-relative paths).
- **Depends on:** `pons_degenscope_port_07` completed **and** `pons_degenscope_port_09` emitting
  `PASS` (or `CONDITIONAL_PASS` with owned residuals not invalidating the hot path) **for prompt
  `07`**. Do not begin `08` until `07` + `09`-for-`07` are both green.
- **Parallel track:** none may edit `bots/pons-sniper.yaml`, the production env-key contract, or the
  soak/metric collection seam in the same slice without coordination.
- **Finding coverage:** `PONS-RPC-01`, `PONS-DEPLOY-01`, `PONS-ENV-01`, `PONS-VAULT-01`,
  `PONS-BROADCAST-01`, `PONS-SOAK-01`, `PONS-COLOC-01`, `PONS-C8E2-*`.
- **Owner Intent / Done-when:** the lane runs on Contabo with the **canonical production RPC split**
  (WSS Chainstack primary, HTTP Alchemy primary), `l1_tick` forced on prod, broadcast allowlist
  `alchemy,chainstack`, the deployed vault preflighted read-only, Telegram alerts live via **the
  same bot and `telegram.destinations` as the rest of DegenScope**, operator webhook active on
  **`degenscope-api`**, isolated **`pons-sniper`** process running with **matching
  `database_path`**, and trading `dry_run` still defaulting true. A **contested** soak collects
  `fill_minus_gate_open_l2` and `our_rank_1based`; success is `fill_minus_gate_open_l2 ≤ 2`
  **AND** `our_rank_1based ≤ 2` on a contested launch (quiet rank #1 is **not** acceptance).
  **After Done-when, run `09_post_task_verification_general.md` for prompt `08`, then
  `10_final_production_verification.md`.**
- **Allowed production change:**
  - `bots/pons-sniper.yaml` — production overlay deltas only (WSS Chainstack primary, `l1_tick`,
    broadcast allowlist); `config/pons/pons.yaml` — non-secret prod defaults/comments if missing.
    No literal secrets; production env-key **contract documentation** only (comments + discrepancy
    log), **never** commit `.env` secret values
  - **`scripts/deploy_production.sh`** — install/enable/restart `degenscope-pons`; post-deploy
    health checks for **both** API and Pons units; fail deploy if Pons unit inactive when enabled
  - **`Resources-tracked/deploy/Degenscope_Deploy_Manual.md`** — dual-process topology (replace
    “monolithic process” claim); systemd unit table; `PONS_*` / `ROBINHOOD_*` env checklist (key
    names only — values in `.env`)
  - **`scripts/deploy_development.sh`** — document two-terminal local dev (API + Pons bot); optional
    echo/instructions block only (do **not** auto-fork a second process from the dev script unless
    an env flag `DEGENSCOPE_DEV_PONS=1` is explicitly added and tested)
  - `playground/tests/pons_deploy_soak.py` → `playground/out/pons_deploy_soak/` (contested soak
    metric collection + verdict; machine-readable JSON only);
    `tests/test_pons_deploy_cutover.py` (RPC roles, `l1_tick`, broadcast allowlist, `dry_run` true,
    dual-process + shared DB assertions, **deploy script references `degenscope-pons`**)
  - Discrepancy log entry in `03_discrepancy_log.md`
- **Out of scope / Non-goals:** redeploying/re-verifying the vault (already deployed
  `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`; Blockscout verify intentionally skipped); changing
  fire/unlock (`04`), strategy/exits (`05`), lifecycle (`06`), or parity harness (`07`); enabling
  live trading; inventing colocation placeholder code (`PONS-COLOC-01`); keeping laptop WSS=PublicNode
  on Contabo.

## 2) Objective and Business Context

Prompts `01`–`07` port and parity-check the Pons lane on a developer laptop. This prompt validates
the **deploy host** (Contabo `production.env`) cutover: the same code, pointed at production
providers, with `l1_tick` unlock forced, must land competitively on a **contested** launch. The
laptop and the deploy host measured **different** WSS winners (§4.2); shipping the laptop's WSS
choice to Contabo would regress the fire path. The most important validation statement is the
**contested success contract**: `fill_minus_gate_open_l2 ≤ 2` **AND** `our_rank_1based ≤ 2` on a
contested launch — a quiet-window rank #1 proves nothing. This is a **cutover + final validation**
prompt, not a release gate that permits shipping an incomplete I1a–I2: any half-wired earlier prompt
is a `FAIL` owned by that prompt and re-proven by `09` / `10`, not something `08` waves through.

## 3) Investigation Findings Matrix

Treat as **hypotheses already evidenced**. Re-open cited modules/config before validating.

| ID | Finding | Evidence (inlined) | Production implication |
| --- | --- | --- | --- |
| `PONS-DEPLOY-01` | Prod checkout root `/var/www/degenscope` (systemd `WorkingDirectory`); config/data paths repo-relative | deploy manual / unit | Cutover uses repo-relative paths; secrets in `.env`, never YAML |
| `PONS-DEPLOY-02` | Production runs **two processes**: API webhook + isolated Pons runtime | Prompt `06` Change 9/11; `degenscope-api.service` + `degenscope-pons.service` | Contabo must run **both** units; shared `database_path` |
| `PONS-DEPLOY-03` | Deploy automation must install/restart Pons unit | `scripts/deploy_production.sh` today only restarts API+WARP | Extend deploy script + manual; fail closed if Pons unit missing |
| `PONS-ENV-01` | `production.env` sets `PONS_ENV_NAME=production` + full `PONS_VAULT_*` / `ROBINHOOD_*` prod envelope (§4.1) | Contabo `production.env` | Prod overlay expresses exact keys/values in §4.1 |
| `PONS-RPC-01` | Dev and prod pick **different** WSS winners; prod WSS primary = Chainstack, HTTP = Alchemy | laptop vs Contabo soak (§4.2) | Flip WSS primary to Chainstack on Contabo |
| `PONS-VAULT-01` | Vault `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` deployed; chain_id 4663; Blockscout verify skipped | deployed vault | Preflight read-only; **do not redeploy** |
| `PONS-BROADCAST-01` | Broadcast allowlist `alchemy,chainstack` — no PublicNode-signed txs | `ROBINHOOD_BROADCAST_PROVIDERS` | Restrict broadcast; PublicNode is WSS-fallback/listen only |
| `PONS-SOAK-01` | Contested soak is the **final** validation: `fill_minus_gate_open_l2 ≤ 2` AND `rank ≤ 2` | synthesis §16 inv. 10; C8E2 | Collect both on a contested launch; quiet rank #1 rejected |
| `PONS-COLOC-01` | Contabo **necessary not sufficient** — winner still `+2` after theoretical gate | Contabo soak §8.2 residual | `unknown-needs-spike` colocation; **not** a capability blocker; no placeholder code |
| `PONS-C8E2-*` | C8E2 benchmark: winner `+5` L2 (block `16866620`); theoretical gate `16866618`; software ceiling `0–2` | C8E2 forensics | Oracle bar for the soak verdict |

## 4) Spike Reference Matrix (inlined deploy facts — do not treat as path-only)

### 4.1 Contabo `production.env` envelope (authoritative)

| Key | Production value |
| --- | --- |
| `PONS_ENV_NAME` | `production` |
| `ROBINHOOD_WSS_URL` (primary) | Chainstack |
| `ROBINHOOD_WSS_URL2` | PublicNode |
| `ROBINHOOD_WSS_URL3` | Alchemy |
| `ROBINHOOD_HTTP_URL` (primary) | Alchemy |
| `ROBINHOOD_HTTP_URL2` | Chainstack |
| `PONS_VAULT_UNLOCK_MODE` | `l1_tick` (**REQUIRED** on prod) |
| `PONS_VAULT_MEMPOOL_LEAD` | `0` |
| `PONS_VAULT_UNLOCK_ARMED_POLL_S` | `0.005` |
| `PONS_VAULT_EDGE_MAX_ATTEMPTS` | `2` |
| `PONS_LANDING_BUY_EDGE_ASYNC` | `1` |
| `PONS_LANDING_BUY_SYNC_ONLY` | `0` |
| `ROBINHOOD_BROADCAST_PROVIDERS` | `alchemy,chainstack` |
| Vault | `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` (deployed; **do NOT redeploy**) |
| Blockscout verify | intentionally **skipped** |
| `chain_id` | `4663` |

### 4.2 Dev vs Contabo latency (why the WSS primary flips)

**Laptop soak** (`pons_provider_latency_comparison.json`): WSS race PublicNode 16 / Chainstack 9 /
Alchemy 5; HTTP RTT p50 Alchemy ~155 ms, Chainstack ~189 ms, PublicNode ~232 ms; laptop recommend
**WSS=PublicNode**, HTTP=Alchemy. **Contabo soak §8.2:** WSS race Chainstack 15 / PublicNode 9 /
Alchemy 0; lag vs winner p50 Chainstack 0, PublicNode ~7 ms, Alchemy ~64 ms; HTTP p50 PublicNode
~22 ms, Alchemy ~24 ms, Chainstack ~57 ms; getTx p50 Alchemy ~23 ms; deploy HTTP ~6–10× lower than
laptop.

**Canonical production (§8.3) — the roles to assert on Contabo:**

| Role | Provider |
| --- | --- |
| WSS primary | Chainstack |
| WSS fallback 1 | PublicNode |
| WSS fallback 2 | Alchemy (+ `alchemy_minedTransactions`) |
| HTTP primary | Alchemy |
| HTTP fallbacks | PublicNode → Chainstack |

**Do NOT keep laptop WSS=PublicNode on Contabo.** The laptop recommendation is dev-only; the deploy
host reverses the WSS winner — a real behavioral flip, not a rounding footnote.

### 4.3 Contested soak as validation

- Measure `fill_minus_gate_open_l2` and `our_rank_1based` on **contested** launches (multiple snipers
  racing the same unlock).
- **Success:** `fill_minus_gate_open_l2 ≤ 2` **AND** `our_rank_1based ≤ 2`. A **quiet rank #1**
  (uncontested window) is **NOT** competitive proof.
- The Contabo soak is **FINAL VERIFICATION** — not a release blocker that allows shipping incomplete
  I1a–I2. Incomplete earlier prompts are `FAIL`, owned by that prompt.
- `PONS-COLOC-01`: Contabo is **necessary not sufficient** — the winner was still `+2` after the
  theoretical gate, an `unknown-needs-spike` **colocation** gap. This is **NOT** a capability blocker
  and **must NOT** produce placeholder colocation code — record it as an owned residual. Machine-readable
  JSON only under `playground/out/pons_deploy_soak/`; no runtime import from `External_Projects_to_Reference/`.

## 5) Codebase Anchors

Re-open before validating. Names are the anchors; line numbers drift.

- `src/degenscope_v2/core/config.py` — `PonsConfig` tree, `load_config`,
  `_resolve_env_vars_recursive`, `redact_secrets` / `SECRET_KEYS`
- `config/pons/pons.yaml` — non-secret defaults + env-key comment table (from `01`);
  `bots/pons-sniper.yaml` — bot overlay (add prod WSS=Chainstack, `l1_tick`, broadcast allowlist);
  `.env` (Contabo `production.env`) — secret values only, **never** committed
- `src/degenscope_v2/trading/pons_vault_trader.py` — fire/unlock/presign; broadcast selection; emits
  `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `our_rank_1based`/`rank`
- `src/degenscope_v2/monitoring/pons_listener.py` — WSS provider primary/fallback ordering
- `src/degenscope_v2/pons/runtime.py` — isolated runtime (soak entry; AlertWorker; command consumer)
- `src/degenscope_v2/web/main.py` + `web/routes/telegram.py` — `POST /webhook/telegram` (API process)
- `config/config.yaml` — `database_path`, `telegram.destinations` (shared with Pons alerts)
- `config/systemd/degenscope-api.service` — API unit (reference)
- `config/systemd/degenscope-pons.service` — Pons unit (**authored in prompt `06`**)
- `scripts/deploy_production.sh` — prod install/restart seam (**this prompt extends**)
- `scripts/deploy_development.sh` — local dev entry (document dual-process)
- `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` — operator runbook (**this prompt updates**)
- `src/degenscope_v2/trading/pons_metrics.py` or metric emit seam in `trading/pons_vault_trader.py` —
  typed metric contract (finalized in `07`)
- `src/degenscope_v2/persistence/store.py` — durable soak metric rows (PersistenceStore owner);
  `config/systemd/degenscope-api.service` + deploy manual (OS paths in runbooks/units); `AGENTS.md`

## 6) Scope Contract

### In scope (each expanded in §7)

1. Production env / bot-overlay **cutover checklist**, key-by-key, against §4.1.
2. **RPC primary flip**: WSS primary Chainstack, HTTP primary Alchemy; fallbacks §8.3.
3. **Unlock mode `l1_tick` forced on prod**; **broadcast allowlist** `alchemy,chainstack`.
4. **Vault preflight** (address, chain_id, WETH balance, operator ACL) — **read-only**.
5. **Contested soak** metric collection + acceptance thresholds; quiet rank #1 rejected.
6. **Telegram alerts live** via same bot/destinations; **operator webhook** on API process;
   **`degenscope-pons` systemd** + **`deploy_production.sh`** automation; shared SQLite;
   **trading `dry_run` still defaults true**; discrepancy log + `10` handoff.
7. **`scripts/deploy_production.sh`** + **`Degenscope_Deploy_Manual.md`** dual-process cutover.
8. **`scripts/deploy_development.sh`** two-terminal local dev documentation.

### Out of scope / Non-goals

Vault redeploy / Blockscout verify (skipped by design); changing `04`–`07` behavior; live trade
enablement; colocation placeholder code (`PONS-COLOC-01` is an owned residual); laptop WSS on Contabo.

## 7) Behavior Contract

Every Change cites a **Pattern reference**. Validate/implement exactly.

### Change 1: Production env / bot-overlay cutover checklist (key-by-key)

- **Required:** produce a key-by-key checklist mapping every §4.1 key to where it is set
  (`production.env` / overlay / `config/pons/pons.yaml`) and its resolved value after `load_config`
  interpolation; assert the resolved prod `PonsConfig` matches §4.1 exactly (secrets via `${ENV_VAR}`).
- **Pattern reference:** `bots/pons-sniper.yaml` + `_resolve_env_vars_recursive`; AGENTS.md secrets.

### Change 2: RPC primary flip verification (WSS Chainstack, HTTP Alchemy)

- **Required:** on the prod overlay, WSS primary = **Chainstack**, fallbacks PublicNode → Alchemy
  (Alchemy adds `alchemy_minedTransactions`); HTTP primary = **Alchemy**, fallbacks PublicNode →
  Chainstack (§4.2 §8.3). Assert the listener/trader provider ordering equals this table, and that
  prod WSS primary does **not** resolve to PublicNode. Assert **multi-account rotation pools**
  (`alchemy_http_endpoints` / `alchemy_wss_endpoints` x5, parallel `chainstack_*` x5 from prompt
  `01`) resolve from prod `.env` and that signed-tx broadcast uses `PonsRpcClient` round-robin
  across allowlisted providers only.
- **Pattern reference:** `monitoring/pons_listener.py` provider ordering via
  `PonsRpcConfig.all_wss_endpoints()`; `pons/rpc_client.py` `PonsRpcClient`; `PONS-RPC-01`.

### Change 3: Unlock mode `l1_tick` forced on prod

- **Required:** assert `PONS_VAULT_UNLOCK_MODE=l1_tick` resolves on prod and `unlock_ready_reason ==
  "l1_tick_gate"`; `PONS_VAULT_MEMPOOL_LEAD=0` (V6 retired), `PONS_VAULT_UNLOCK_ARMED_POLL_S=0.005`.
  Never compare `unlock_arg` (L1) to `eth_blockNumber` (L2) — invariant 1.
- **Pattern reference:** `trading/pons_vault_trader.py` unlock/fire seam; `07` parity; `PONS-C8E2-*`.

### Change 4: Broadcast provider allowlist (no PublicNode signed txs)

- **Required:** assert `ROBINHOOD_BROADCAST_PROVIDERS=alchemy,chainstack` resolves on prod and the
  trader broadcasts **only** to those providers. PublicNode is WSS-fallback/listen only and must
  never receive a signed tx. Fail closed if a signed-tx broadcast targets a provider outside the
  allowlist.
- **Pattern reference:** `trading/pons_vault_trader.py` broadcast seam; `PONS-BROADCAST-01`.

### Change 5: Vault address + inventory preflight (read-only)

- **Required:** a **read-only** preflight confirming resolved `sniper_vault_address` ==
  `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`, `chain_id == 4663`, readable vault WETH balance
  (surface it, no threshold), and expected operator ACL/owner. No mutation/redeploy/verify; failures block the soak.
- **Pattern reference:** read-only `eth_call` seam in `trading/pons_vault_trader.py`; `PONS-VAULT-01`;
  `SecretStr` operator key via `get_secret_value()` at the narrow call site only.

### Change 6: Contested soak metric collection + acceptance thresholds

- **Required:** `playground/tests/pons_deploy_soak.py` collects `fill_minus_gate_open_l2` and
  `our_rank_1based` per launch, tags each `contested`/`quiet`, and writes
  `playground/out/pons_deploy_soak/{soak_results,verdict}.json`. Verdict `proceed` **only** when a
  **contested** launch satisfies `fill_minus_gate_open_l2 ≤ 2` **AND** `our_rank_1based ≤ 2`; a quiet
  rank #1 sets `contested_proof=false` and cannot yield `proceed`. Record `PONS-COLOC-01` residual.
- **Pattern reference:** `07` parity harness/JSON convention; AGENTS.md spikes-first; `PONS-SOAK-01`.

### Change 7: Telegram alerts live + trading dry_run default true

- **Required:** assert on prod that Telegram discovery/exit alerts are live (not behind a disable
  flag), alerts route via **`PONS_*`** to **existing** `telegram.destinations` (same bot token as
  Bags/Pump — no separate Pons bot config), `pons.trading.dry_run` still defaults **true**, and
  `pons.trading.enabled` defaults **false**.
- **Pattern reference:** `pons/runtime.py` AlertWorker registration; `alert_router.py`
  `PONS_ALERT_TRIGGERS`; `TelegramConfig.destinations`.

### Change 7b: Dual-process Contabo topology (API webhook + Pons runtime)

- **Required:** validate on Contabo that **both** processes are running and healthy:
  1. **`degenscope-api`** — FastAPI serves `POST /webhook/telegram`; operator `pons_sell` /
     `pons_hold` callbacks insert into `pons_operator_commands` (prompt `13`).
  2. **`degenscope-pons`** — systemd unit from prompt `06` runs
     `degenscope --config config/config.yaml --bot bots/pons-sniper.yaml` (listener/trader/
     dump-watch/AlertWorker/command consumer).
- **Shared SQLite:** both processes resolve the **same** durable path via
  `degenscope_v2.persistence.paths.resolve_degenscope_sqlite_path(base_dir)` →
  `{checkout_root}/data/degenscope.db` (repo-relative under `/var/www/degenscope`). Cross-process
  operator sell must be observable: callback on API → pending command row → consumed by Pons
  runtime within bounded poll interval.
- **Maintenance sole-owner:** `bots/pons-sniper.yaml` disables `persistence.maintenance` in the
  Pons overlay; **`degenscope-api`** runs `PersistenceMaintenanceCoordinator` until cross-process
  SQLite lease lands (prompt `11` + discrepancy log 2026-07-23).
- **Systemd resource caps:** `degenscope-api.service` and `degenscope-pons.service` already ship
  `StartLimitBurst=5`, `StartLimitInterval=120s`, `MemoryMax` (3G / 1G), and `LimitNPROC=65535`
  from prompt `06` CodeRabbit triage — this prompt validates/installs units, not re-authors caps.
- **Pattern reference:** prompt `06` Change 9/11; `config/systemd/degenscope-api.service`.

### Change 7c: Production deploy script + manual (`deploy_production.sh`)

- **Current:** `scripts/deploy_production.sh` copies/enables/restarts only `degenscope-warp` and
  `degenscope-api`. `Degenscope_Deploy_Manual.md` already documents dual-process topology and
  shared-server `MemoryMax` budget (updated during prompt `06` triage).
- **Required:** Extend **`scripts/deploy_production.sh`** (Step 6 systemd install + Step 8 restart):
  1. **Install unit:** `cp config/systemd/degenscope-pons.service /etc/systemd/system/`
  2. **`systemctl daemon-reload`**
  3. **`systemctl enable degenscope-pons`**
  4. **Restart order** after SQLite migrations: `degenscope-warp` → `degenscope-api` →
     `degenscope-pons` (API webhook before Pons command consumer is acceptable; both must be up
     before declaring success)
  5. **Post-deploy checks** (fail deploy if any fail when Pons lane is enabled — default **enabled**
     once this prompt lands):
     - `systemctl is-active degenscope-api` and `systemctl is-active degenscope-pons` both `active`
     - `journalctl -u degenscope-pons -n 50 --no-pager` contains `pons_runtime_started` (or
       equivalent stable event from `06`) within bounded wait (e.g. 30s)
     - Optional smoke: `sqlite3 data/degenscope.db "SELECT name FROM sqlite_master WHERE name LIKE 'pons_%' LIMIT 1;"` after migrations from `11` (schema present when ledger prompt merged)
  6. **Success banner** mentions both units (not API-only).
- **Deploy manual updates** (`Resources-tracked/deploy/Degenscope_Deploy_Manual.md`):
  - Replace “one monolithic process” with **two systemd units**: `degenscope-api` + `degenscope-pons`
  - Add **§ Pons lane (Robinhood 4663)** with: unit names, shared `.env` / `database_path`, no
    second Telegram bot, `dry_run` default true, operator callbacks on API only
  - Add **§ Local development (dual process)**: Terminal 1 `./scripts/deploy_development.sh`
    (API); Terminal 2 `poetry run degenscope --config config/config.yaml --bot bots/pons-sniper.yaml`
  - Document **`PONS_*` / `ROBINHOOD_*` env keys** as a checklist table (key names + prod role —
    values live in `.env` only; cross-ref prompt `01` env table)
- **Pattern reference:** existing WARP + API install blocks in `deploy_production.sh`; prompt `06`
  Change 11 unit file.

### Change 7d: Development deploy script documentation

- **Required:** Update **`scripts/deploy_development.sh`** header/comments and final echo block to
  state explicitly:
  - This script starts **API only** (`degenscope --serve`) — sufficient for webhook ingress and
    Bags/ScopeDex lanes.
  - **Pons lane** requires a **second terminal**:
    `poetry run degenscope --config config/config.yaml --bot bots/pons-sniper.yaml`
  - Both processes must share the same checkout root and `.env` (same `data/degenscope.db`).
- **Optional (only if trivial):** if `DEGENSCOPE_DEV_PONS=1`, print a reminder or spawn instructions
  — do **not** silently background Pons without documented lifecycle (prefer two-terminal clarity).
- **Pattern reference:** existing `DEGENSCOPE_DEV_BOT_CONFIG` opt-in comment in dev script.

### Change 8: Discrepancy log + handoff to prompt `10`

- **Required:** append a `08` entry recording any prod-vs-inlined mismatch (RPC role, unlock mode,
  broadcast allowlist, vault preflight), the resolved cutover values, the soak verdict, the
  `PONS-COLOC-01` residual owner, and a rollback path (revert prod overlay deltas → dev defaults).
  Confirm the handoff to `10` is clean (no mixed uncommitted edits in files `10` will read).
- **Pattern reference:** series discrepancy-log format across `Resources/prompts/*/03_discrepancy_log.md`.

## 8) Input / Output Contracts

- **Inputs:** Contabo `production.env` (§4.1) + `bots/pons-sniper.yaml` prod overlay +
  `config/pons/pons.yaml`, merged by `load_config`; deploy-host WSS/HTTP providers; deployed vault.
- **Outputs:** resolved prod `PonsConfig` matching §4.1; `playground/out/pons_deploy_soak/
  {soak_results,verdict}.json`; passing cutover-config suite; structured logs with low-cardinality
  provider/role dimensions (no per-launch address labels as metric dimensions).
- **Failure modes (fail closed):** WSS primary resolving to PublicNode on prod → FAIL; `unlock_mode
  != l1_tick` → FAIL; signed-tx broadcast outside `alchemy,chainstack` → FAIL; vault preflight
  mismatch → FAIL (block soak); `dry_run` not default true → FAIL; quiet rank #1 as contested proof →
  FAIL (no `proceed`); colocation gap → owned residual, never placeholder code.
- **External deps:** live deploy-host RPC providers during the soak only; no runtime import from
  `External_Projects_to_Reference/`; secrets via `${ENV_VAR}`, `get_secret_value()` at the narrow site.

## 9) Integration and Configuration Considerations

- Config/data paths are **repo-relative** and resolve against the systemd `WorkingDirectory`
  (`/var/www/degenscope`) — never a laptop absolute path; OS deploy paths stay in runbooks/unit files.
- **Two processes, one SQLite file:** `degenscope-api` and `degenscope-pons` must share
  `database_path` or operator commands and ledger rows will not cross process boundaries.
- **`deploy_production.sh` is the canonical prod cutover path** — manual `systemctl start` is for
  debugging only; the script must install/enable/restart `degenscope-pons` alongside the API.
  `PersistenceStore` is the single SQLite owner for soak metric rows (use `transactional()` for
  multi-statement writes; do not await network work while the write lock is held).
- The prod overlay overrides only env-specific deltas (WSS primary, `unlock_mode`, broadcast
  allowlist); it must not fork the depth/gas envelope from `01`. Reconcile any live field-name drift
  (e.g. `rank` vs `our_rank_1based`) with `07`; alias consistently and record it. The contested
  metric is computed from L2 anchors only.

## 10) Implementation Rules

1. Cutover validation is **machine-checkable**: assertions over the resolved `PonsConfig` and the
   soak JSON, not log eyeballing.
2. Never keep the laptop WSS primary (PublicNode) on Contabo — prod WSS primary is Chainstack.
3. Never broadcast a signed tx to a provider outside `alchemy,chainstack`.
4. Never compare an L1 value (`unlock_arg`) to an L2 block — the edge is L2 anchored.
5. Quiet rank #1 is never contested-success; both `fill_minus_gate_open_l2 ≤ 2` and
   `our_rank_1based ≤ 2` are required on a contested launch.
6. Vault preflight is **read-only**; no redeploy, no Blockscout verify, no state mutation.
7. Secrets are `SecretStr` / `${ENV_VAR}`; never committed, never logged.
8. `PONS-COLOC-01` is an owned residual — do **not** author placeholder colocation code.
9. Absolute `degenscope_v2.*` imports; strict typing; `structlog` stable event names; reuse existing
   test/spike patterns.
10. Follow the AGENTS.md task completion verification gate; forensic narrative in the completion chat;
    machine-readable JSON only under `playground/out/pons_deploy_soak/`.

### Ten hot-path invariants (verbatim — re-assert each on the deploy host)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on the buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when the vault env is set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump`.
8. Always presign buy before the unlock wait; fire immediately on `l1_tick_gate`.
9. Always emit structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` AND `rank ≤ 2` — not
    quiet rank #1.

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. Resolved prod `PonsConfig` matches §4.1 key-by-key (WSS Chainstack primary, HTTP Alchemy primary,
   `l1_tick`, `mempool_lead=0`, `armed_poll_s=0.005`, `edge_max_attempts=2`, `landing_buy_edge_async=1`,
   `landing_buy_sync_only=0`, broadcast `alchemy,chainstack`, chain_id 4663); WSS primary resolves to
   **Chainstack** (not PublicNode); HTTP primary Alchemy; fallbacks §8.3.
2. `unlock_mode == l1_tick` and `unlock_ready_reason == "l1_tick_gate"` on prod.
3. Signed-tx broadcast restricted to `alchemy,chainstack`; PublicNode never receives a signed tx.
4. Read-only vault preflight passes (address, chain_id 4663, WETH balance readable, operator ACL).
5. Contested soak writes `verdict.json` with `proceed` only on a contested pass; quiet rank #1 →
   `contested_proof=false`.
6. Telegram alerts live to shared destinations; `pons.trading.dry_run` defaults true,
   `pons.trading.enabled` defaults false.
7. **Dual-process:** `degenscope-api` webhook reachable; **`degenscope-pons` unit** active;
   `deploy_production.sh` installs/enables/restarts both; identical `database_path`; operator
   callback smoke produces consumed command row (or documented manual smoke on Contabo).
8. **`test_pons_deploy_cutover.py`** asserts deploy script references `degenscope-pons.service`.
9. Deploy manual updated — no “single monolithic process” claim for Pons-era deploy.
10. `PONS-COLOC-01` recorded as an owned residual (no placeholder code); discrepancy log + `10`
    handoff clean.

### Verification plan (poetry gates + deploy checklist; paste output in completion chat)

```bash
# Mandatory Python source gates
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/

# Cutover-config assertions (RPC roles, l1_tick, broadcast allowlist, dry_run default, deploy script)
poetry run pytest tests/test_pons_deploy_cutover.py -q

# Static: deploy script installs Pons systemd unit
rg -n "degenscope-pons" scripts/deploy_production.sh config/systemd/degenscope-pons.service

# Contested soak collection + acceptance verdict (deploy host)
poetry run python playground/tests/pons_deploy_soak.py

# Prod roles + l1_tick + broadcast allowlist + vault/chain_id present in tracked config
rg -n "chainstack|publicnode|alchemy|l1_tick|unlock_mode|mempool_lead|broadcast_providers|0x738A0F600df4A767F9DC92e83EC1b13c409a3648|4663" bots/pons-sniper.yaml config/pons
# Guard: no plaintext secrets in YAML; no runtime reference import
rg -n "PRIVATE_KEY|CHAINSTACK_PASSWORD|API_KEY" bots/pons-sniper.yaml config/pons && echo "REVIEW: plaintext" || echo "OK: no plaintext secrets"
rg -n "External_Projects_to_Reference" src/degenscope_v2/pons || echo "OK: no runtime reference import"
```

- **Expected:** `mypy` — `Success: no issues found`; `black --check` — no reformat; `ruff check` —
  `All checks passed!`; `pytest` — cutover tests pass, exit `0`; the soak writes a `proceed` verdict
  **only** on a contested pass; grep guards print the expected prod roles and no plaintext secrets.
  Record every skipped / pre-existing failure with cause; separate pre-existing from newly-introduced.

### Deploy checklist (operator-facing, key-by-key)

1. `PONS_ENV_NAME=production`; `ROBINHOOD_WSS_URL`=Chainstack, `WSS_URL2`=PublicNode, `WSS_URL3`=Alchemy;
   `ROBINHOOD_HTTP_URL`=Alchemy, `HTTP_URL2`=Chainstack; `ROBINHOOD_BROADCAST_PROVIDERS=alchemy,chainstack`.
2. `PONS_VAULT_UNLOCK_MODE=l1_tick`; `MEMPOOL_LEAD=0`; `UNLOCK_ARMED_POLL_S=0.005`; `EDGE_MAX_ATTEMPTS=2`;
   `LANDING_BUY_EDGE_ASYNC=1`; `LANDING_BUY_SYNC_ONLY=0`.
3. Vault `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`; chain_id 4663; **do not redeploy**; verify skipped.
4. Read-only vault preflight green; Telegram live; `dry_run` default true; contested soak `proceed`
   captured; `PONS-COLOC-01` residual logged.

## 12) Deliverables & Requirement Traceability

Deliverables: `bots/pons-sniper.yaml` prod overlay deltas (+ `config/pons/pons.yaml` comments if
needed); **`scripts/deploy_production.sh`** Pons unit install/restart/checks;
**`Resources-tracked/deploy/Degenscope_Deploy_Manual.md`** dual-process + env checklist;
**`scripts/deploy_development.sh`** two-terminal dev notes; `tests/test_pons_deploy_cutover.py`;
`playground/tests/pons_deploy_soak.py` +
`playground/out/pons_deploy_soak/{soak_results,verdict}.json`; `03_discrepancy_log.md` entry for `08`
(rollback + `PONS-COLOC-01` residual owner); completion chat with cutover checklist, traceability
table, verification summary, and residual risks.

| Requirement | Implemented (file/overlay) | Verified (test / command / soak JSON) | Gaps / follow-up |
| --- | --- | --- | --- |
| Prod env cutover checklist | `bots/pons-sniper.yaml` / `config/pons` | `test_pons_deploy_cutover` | — |
| RPC primary flip (WSS Chainstack / HTTP Alchemy) | overlay + `monitoring/pons_listener.py` | cutover test + rg | `PONS-RPC-01` |
| `l1_tick` forced on prod | overlay + `trading/pons_vault_trader.py` | cutover test | — |
| Broadcast allowlist | overlay + `trading/pons_vault_trader.py` | cutover test + rg | `PONS-BROADCAST-01` |
| Vault preflight (read-only) | preflight seam | soak preflight step | `PONS-VAULT-01` |
| Contested soak thresholds | `pons_deploy_soak.py` | `verdict.json` | `PONS-SOAK-01` |
| Telegram live + dry_run true | `pons/runtime.py` / config | cutover test | — |
| Dual-process deploy automation | `deploy_production.sh` + `degenscope-pons.service` | cutover test + `rg` + Contabo `systemctl` | `PONS-DEPLOY-02`, `PONS-DEPLOY-03` |
| Dev two-terminal runbook | `deploy_development.sh` + deploy manual | manual review | — |
| Colocation residual | discrepancy log | owned residual | `PONS-COLOC-01` (unknown-needs-spike) |

**After Done-when, run `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
for prompt `08`, then `Resources/prompts/pons_degenscope_port/10_final_production_verification.md`.**

## 13) Mandatory Claim Verification Gate

Before writing any production config/code or running the soak, confirm against live code/config:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix (§3, §4); confirm `07` +
   `09`-for-`07` are green (do not begin `08` otherwise).
2. Open `bots/pons-sniper.yaml`, `config/pons/pons.yaml`, `core/config.py`; confirm the prod overlay
   expresses WSS primary, `unlock_mode`, broadcast providers, and that `load_config` interpolation
   resolves the §4.1 keys to the exact values.
3. Open `monitoring/pons_listener.py` and `trading/pons_vault_trader.py`; confirm provider ordering (WSS primary) and the
   broadcast-provider selection seam honor the resolved config on prod.
4. Confirm the vault preflight path is **read-only** and matches the deployed address / chain_id /
   operator ACL; confirm no code redeploys the vault or triggers Blockscout verify.
5. Open `scripts/deploy_production.sh` and `config/systemd/degenscope-pons.service`; confirm the
   script copies/enables/restarts `degenscope-pons` and that the unit `ExecStart` matches prompt
   `06` Change 11 (no `--serve`).
6. Confirm the metric fields (`fill_minus_gate_open_l2`, `our_rank_1based`/`rank`, `gate_open_l2`,
   `unlock_ready_reason`) exist per `07` (reconcile name drift); `PersistenceStore` owns the soak
   metric rows (no ad-hoc SQLite); secrets are `SecretStr` / `${ENV_VAR}` (never plaintext in YAML).
7. Flag any discrepancy, stale claim, or missing field in `03_discrepancy_log.md` **before**
   validating. Do not invent RPC roles, unlock semantics, broadcast providers, or soak thresholds
   beyond those inlined. If a Pattern reference target does not exist or differs, stop that slice,
   record it, and choose the nearest proven seam. `PONS-COLOC-01` is an owned residual — never a
   placeholder code path.

Every statement here is verifiable against the current repository, the inlined Contabo
`production.env` envelope, and the deploy-host latency figures. Treat unverified assumptions as
blockers, not implementation licenses.
