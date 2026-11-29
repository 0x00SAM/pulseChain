# TASK TITLE: Pons Lane Config & Environment (Robinhood Chain 4663) — Typed Settings, Bot Overlay, Secrets

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every env key, address, threshold, and default you
> need is inlined below. **Fail closed:** if any Codebase Anchor, loader behavior, or config
> shape does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language — wire the **complete** typed config surface. Follow
> `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy, absolute
> `degenscope_v2.*` imports, `structlog`, `SecretStr` secrets, Pydantic v2 config validation,
> repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_01`
- **Task Type:** `implementation` (evidence-first; every value below is settled by the Pons
  synthesis, spike JSON, and the deployed vault — port them, do not re-derive)
- **Priority:** P0 (foundation for prompts `02`, `03`, `04`, `05`, `06`; none can begin until
  `PonsConfig` and the env plumbing exist)
- **Depends on:** `pons_degenscope_port_00` (series overview / discrepancy-log bootstrap)
- **Blocks:** `02_protocol_module.md`, `03_listener.md`, `04_vault_trader.md` (all consume
  `EffectiveConfig.pons`)
- **Parallel track:** none may edit `src/degenscope_v2/core/config.py` `EffectiveConfig` in the
  same slice without coordination
- **Finding coverage:** `PONS-RPC-01`, `PONS-DEPTH-01`, `PONS-UNLOCK-01`, `PONS-SAFETY-01`
- **Owner Intent / Done-when:**
  - `config/pons/pons.yaml` non-secret skeleton + `bots/pons-sniper.yaml` overlay load through
    the existing `load_config()` merge/interpolation path.
  - New Pydantic v2 models (`PonsConfig` + nested submodels) wired into `EffectiveConfig`.
  - A complete env-key table documents every `ROBINHOOD_*` and `PONS_*` key with dev-vs-prod
    defaults.
  - Secrets (`TRADING_PRIVATE_KEY`, Chainstack basic-auth) typed as `SecretStr`; never in
    tracked YAML.
  - `pons.trading.dry_run` defaults **true**; `pons.trading.enabled` defaults **false**; the
    discovery/alerts lane (`pons.alerts.enabled`) defaults **true**.
  - `chain_id` validation rejects any value other than `4663`.
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` all
    exit `0`.
- **Allowed production change:**
  - `src/degenscope_v2/core/config.py` (new `PonsConfig` models + `EffectiveConfig.pons` field
    + validators; extend `SECRET_KEYS` if the redaction suffix rule misses a new secret name)
  - `config/pons/pons.yaml` (new non-secret skeleton with env interpolation + env-key comments)
  - `bots/pons-sniper.yaml` (new bot overlay; references `${...}` env, no literal secrets)
  - `config/config.yaml` (add a safe non-secret `pons:` block only if that is the canonical
    merge base — verify which base `load_config` uses first)
  - Focused tests under `tests/`
  - Append an entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:** protocol math (`02`), listener wiring (`03`), vault trader / FCFS (`04`),
  strategy/exits (`05`), any live trade enablement, any `.env` secret value committed to git.

## 2) Objective and Business Context

The Pons lane is a new on-chain discovery + FCFS sniper surface on **Robinhood Chain
(chain_id 4663)**, an L2 whose EVM `block.number` semantics differ from `eth_blockNumber`. This
prompt establishes the **configuration and environment foundation** so downstream prompts
implement the protocol module, listener, and vault trader against typed, validated settings with
no hardcoded addresses or secrets.

The deployed system is fixed and known (these are **configuration values**, not code constants —
the Python protocol constants live in prompt `02`'s constants module):

- **Pons factory:** `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`
- **WETH:** `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73`
- **Uniswap V3 factory:** `0x1f7d7550B1b028f7571E69A784071F0205FD2EfA`
- **SwapRouter:** `0xCaf681a66D020601342297493863E78C959E5cb2`
- **Position manager:** `0x73991a25C818Bf1f1128dEAaB1492D45638DE0D3`
- **Pool fee:** `10000`
- **Sniper vault:** `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`

Operators must point dev vs prod at different providers without a code change: dev primary WSS is
PublicNode, prod primary WSS is Chainstack; `unlock_mode` is unset in dev and `l1_tick` in prod;
`PONS_ENV_NAME` is `development` or `production`. The business goal is a config surface that
(a) keeps trading disabled by default, (b) keeps discovery/Telegram alerts always on, (c)
validates chain id and the depth/gas envelope, and (d) never leaks a private key or provider
password into a tracked file.

## 3) Investigation Findings Matrix

Treat as **already evidenced**. Re-open the cited live modules before coding. If live code
disagrees, stop, record a discrepancy, and replan.

| ID | Finding | Evidence (inlined spike fact) | Production implication |
| --- | --- | --- | --- |
| `PONS-RPC-01` | Dev and prod use different primary WSS providers; prod prefers Chainstack, dev PublicNode; broadcast providers `alchemy,chainstack` never PublicNode | env matrix; broadcast synthesis | Config expresses provider lists + per-env primary selection, not a single hardcoded URL |
| `PONS-DEPTH-01` | V1 depth is open (`min_pool_weth=0`, `max_pool_weth=2**256-1`); per-snipe/per-block cap `180000000000000` wei (0.00018 ETH); `buy_gas=350000`, `tip=0` | deployed vault; spike depth block | Expose as typed knobs with these exact defaults |
| `PONS-UNLOCK-01` | Winning contested launch (C8E2) fired with `unlock_arg = restrictionsEndBlock - 2`; prod `unlock_mode=l1_tick`, dev unset; `mempool_lead=0` (V6 retired) | C8E2 forensics; synthesis unlock | `unlock_offset` default `2`; `unlock_mode` env-selected; `mempool_lead` default `0` |
| `PONS-SAFETY-01` | Trading must default off; discovery/alerts default on; live buy requires explicit enable | AGENTS.md safety posture; synthesis | `dry_run=true`, `enabled=false`, `alerts.enabled=true` as validated defaults |

Measurement gaps (thin live sample, missing raw dumps) do **not** downgrade any value above to
`unknown` — the HARD RULE applies.

## 4) Spike Reference Matrix (inlined facts — do not treat as path-only)

| Config area | Proven value(s) to encode | Config key |
| --- | --- | --- |
| Chain identity | `chain_id = 4663` (reject anything else) | `pons.chain.chain_id` |
| Env identity | `development` (dev) / `production` (prod) | `pons.chain.env_name` |
| Vault address | `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` | `pons.vault.sniper_vault_address` |
| Unlock offset | `2` | `pons.vault.unlock_offset` |
| Unlock mode | unset (dev) / `l1_tick` (prod) | `pons.vault.unlock_mode` |
| Unlock comp | (as deployed) | `pons.vault.unlock_comp` |
| Mempool lead | `0` (V6 retired) | `pons.vault.mempool_lead` |
| Unlock poll / armed poll | `0.02` / `0.005` | `pons.vault.unlock_poll_s` / `pons.vault.unlock_armed_poll_s` |
| Edge single-shot / max attempts | `1` / `2` | `pons.vault.edge_single_shot` / `pons.vault.edge_max_attempts` |
| Fire lead ms | `-1` | `pons.vault.fire_lead_ms` |
| RTT calibrate / samples | `1` / `5` | `pons.vault.rtt_calibrate` / `pons.vault.rtt_calibrate_samples` |
| Landing edge async / sync-only | `1` / `0` | `pons.vault.landing_buy_edge_async` / `pons.vault.landing_buy_sync_only` |
| Depth band | `min_pool_weth=0`, `max_pool_weth=2**256-1` | `pons.depth.min_pool_weth` / `pons.depth.max_pool_weth` |
| WETH caps | `max_weth_per_snipe=max_weth_per_block=180000000000000` | `pons.depth.max_weth_per_snipe` / `pons.depth.max_weth_per_block` |
| Gas / tip | `buy_gas=350000`, `tip=0` | `pons.depth.buy_gas` / `pons.depth.tip` |
| Broadcast providers | `alchemy,chainstack` | `pons.rpc.broadcast_providers` |
| Reject threshold | `0.05` ETH | `pons.alerts.min_initial_buy_eth` |
| Safety defaults | `dry_run=true`, `enabled=false`, `alerts.enabled=true` | `pons.trading.*` / `pons.alerts.enabled` |

These are settled; do not re-run a spike to "re-confirm" them. A new spike is only warranted if a
live loader behavior contradicts the merge/interpolation claims in Change 5 — then stop and log.

## 5) Codebase Anchors

Re-open before editing. Function/model names are the anchors; line numbers drift.

- `src/degenscope_v2/core/config.py`
  - `load_config(global_config_path, bot_config_path=None, env_file=None) -> EffectiveConfig` —
    the single merge/interpolation entry point (`_load_env`, `_load_yaml_file`,
    `_resolve_env_vars_recursive`, `_deep_merge`, `EffectiveConfig.model_validate`).
  - `_resolve_env_value` / `_ENV_PATTERN` — `${VAR}` and `${VAR:default}` interpolation.
  - `_deep_merge(base, overlay)` — bot overlay merges on top of global; bot `name`/`enabled`
    popped into `bot_name`/`bot_enabled`.
  - `EffectiveConfig(BaseModel)` — the merged root; add a `pons: PonsConfig` field here.
  - `redact_secrets()` / `SECRET_KEYS` / `_should_redact` — secret redaction (exact key match,
    `_<secret>` suffix, or env-resolved path). Confirm new secret fields are covered.
  - Nested-model exemplars: `CoordinatorConfig(BaseModel)`, `TradingConfig`, `TelegramConfig`,
    `SolanaConfig`, `BagsConfig` — copy their `Field(...)` + `field_validator` +
    `model_validator(mode="after")` style; `SecretStr` via
    `Field(default_factory=lambda: SecretStr(""))` (see `GeyserConfig.api_token`,
    `TelegramConfig.bot_token`, `ManualTradingConfig.private_key`).
- `bots/scalping.yaml` — the canonical overlay shape: `name`, `enabled`,
  `private_key: "${SCALPING_PRIVATE_KEY}"`, nested sections. Mirror for `bots/pons-sniper.yaml`.
- `config/config.yaml` — canonical global non-secret config; confirm whether Pons defaults belong
  here or in `config/pons/` before adding.
- `AGENTS.md` / `CLAUDE.md` — Python style, secrets, config validation, repo-relative paths.

## 6) Scope Contract

### In scope

1. New Pydantic v2 models: `PonsConfig` (root) with nested `PonsChainConfig`, `PonsRpcConfig`,
   `PonsVaultConfig`, `PonsDepthConfig`, `PonsTradingConfig`, `PonsAlertsConfig`.
2. Wire `PonsConfig` into `EffectiveConfig` as a defaulted field so existing configs still
   validate.
3. `config/pons/pons.yaml` non-secret skeleton with the exact §4 defaults + env-key comment
   table.
4. `bots/pons-sniper.yaml` overlay referencing `${ROBINHOOD_*}` / `${PONS_*}` /
   `${TRADING_PRIVATE_KEY}` via interpolation; dev/prod deltas documented.
5. Validators: `chain_id == 4663`; positive gas; depth bounds sane; safety defaults; enable
   requires a non-empty key.
6. Focused tests proving load/merge/interpolation/validation and the safety defaults.

### Out of scope / non-goals

- Any protocol math, selectors, CREATE2 (prompt `02`); listener/trader runtime (`03`/`04`).
- Committing real secret values; reading a private key at load beyond `SecretStr` capture.
- A second config loader or a Redis-authoritative config source.

## 7) Behavior Contract

Every Change cites a **Pattern reference** and inlines the **spike facts** it depends on.

### Change 1: `PonsConfig` Pydantic v2 model tree

- **Current:** `EffectiveConfig` has no Pons awareness.
- **Required:** add `PonsConfig(BaseModel)` with nested submodels:
  - `PonsChainConfig`: `chain_id: int` (validated `== 4663`), `env_name: str`.
  - `PonsRpcConfig`: primary/secondary HTTP + WSS URL fields (default `""`, env-interpolated),
    **multi-account rotation pools** mirroring Solana Helius (`alchemy_http_endpoints` /
    `alchemy_wss_endpoints` x5, parallel `chainstack_*` lists with basic-auth credentials),
    `publicnode_http`/`publicnode_wss`, `broadcast_providers: list[str]` (default
    `["alchemy", "chainstack"]`), legacy single `chainstack_username`/`chainstack_password`,
    `rotation_max_retries_per_account` (default `2`), helpers `listener_wss_race_lanes(env_name)`
    → `list[PonsWssRaceLane]` (prompt ``03`` parallel discovery lanes), `listener_wss_endpoints()`
    (probe/docs union only), `all_wss_endpoints()`, and `materialize_chainstack_accounts()`.
  - `PonsVaultConfig`: `sniper_vault_address`, `unlock_offset=2`, `unlock_mode: str | None = None`,
    `unlock_comp`, `mempool_lead=0`, `unlock_poll_s=0.02`, `unlock_armed_poll_s=0.005`,
    `edge_single_shot=True`, `edge_max_attempts=2`, `fire_lead_ms=-1`, `rtt_calibrate=True`,
    `rtt_calibrate_samples=5`, `landing_buy_edge_async=True`, `landing_buy_sync_only=False`.
  - `PonsDepthConfig`: `min_pool_weth=0`, `max_pool_weth=2**256-1`,
    `max_weth_per_snipe=180000000000000`, `max_weth_per_block=180000000000000`, `buy_gas=350000`,
    `tip=0`.
  - `PonsTradingConfig`: `enabled=False`, `dry_run=True`,
    `trading_private_key: SecretStr = SecretStr("")`.
  - `PonsAlertsConfig`: `enabled=True`, `min_initial_buy_eth=0.05`.
- **Spike facts inlined:** every default equals its §4 value.
- **Pattern reference:** `CoordinatorConfig(BaseModel)` / `TradingConfig` field-with-docstring
  style; `SecretStr` idiom from `GeyserConfig.api_token`.

### Change 2: Wire `PonsConfig` into `EffectiveConfig`

- **Current:** `EffectiveConfig.model_validate(merged_config)` builds the root with no Pons field.
- **Required:** add `pons: PonsConfig = Field(default_factory=PonsConfig)` so configs without a
  `pons:` block still validate. Confirm `redact_secrets` recurses the subtree and that
  `SECRET_KEYS` (or the `_password` / `_private_key` suffix rule) masks the new secrets; extend
  `SECRET_KEYS` only if a name is missed.
- **Spike facts inlined:** secrets = `trading_private_key`, `chainstack_password`,
  `chainstack_username`.
- **Pattern reference:** existing top-level nested fields (`trading`, `bags`, `telegram`) +
  `redact_secrets._should_redact` suffix logic.

### Change 3: Safety-default invariants (validators)

- **Current:** no Pons safety defaults exist.
- **Required:** `model_validator(mode="after")` on `PonsConfig`: if `trading.enabled` is true,
  `trading.trading_private_key.get_secret_value()` must be non-empty (else raise); keep
  `dry_run` default true and `alerts.enabled` default true; enforce
  `depth.min_pool_weth <= depth.max_pool_weth`, `depth.buy_gas > 0`,
  `depth.max_weth_per_snipe > 0`. Do **not** silently coerce a misconfigured enable into a safe
  disabled state — raise so misconfiguration fails closed and loud.
- **Spike facts inlined:** `PONS-SAFETY-01` (`dry_run=true`, `enabled=false`, `alerts=on`).
- **Pattern reference:** `model_validator(mode="after")` cross-field checks in `core/config.py`;
  AGENTS.md "configuration defaults keep trading disabled unless explicitly enabled".

### Change 4: `chain_id` and unlock-domain guardrails

- **Current:** no chain guard.
- **Required:** `field_validator("chain_id")` rejecting anything `!= 4663`. Add a docstring on
  `PonsVaultConfig.unlock_mode` recording the unlock-domain facts so downstream implementers do
  not confuse scales: vault `block.number` is **L1 scale** (~25.5M, same as `restrictionsEndBlock`);
  `eth_blockNumber` is **L2** (~16.8M); JSON-RPC `l1BlockNumber` is **L1** and is the offchain
  unlock poll value; never compare `unlock_arg` to `eth_blockNumber` alone; with `unlock_offset=2`
  the effective `unlock_arg = restrictionsEndBlock - 2` and the trader fires when
  `l1BlockNumber > unlock_arg` (C8E2 winner `unlock=25591932`, U−2). Documentation-in-config only;
  fire logic is prompt `04`.
- **Spike facts inlined:** `PONS-UNLOCK-01`.
- **Pattern reference:** `field_validator` numeric guards in `core/config.py`.

### Change 5: `config/pons/pons.yaml` skeleton + `bots/pons-sniper.yaml` overlay + env interpolation

- **Current:** neither file exists.
- **Required:**
  - `config/pons/pons.yaml`: a non-secret block mirroring the `PonsConfig` tree with §4 defaults,
    URLs written as `${ROBINHOOD_PUBLICNODE_WSS}` etc. (resolved by
    `_resolve_env_vars_recursive`). Include the full env-key table as YAML comments.
  - `bots/pons-sniper.yaml`: `name: "pons-sniper"`, `enabled: false`, a `pons:` section
    overriding env-specific fields (primary WSS = PublicNode for dev / Chainstack for prod;
    `unlock_mode: "l1_tick"` for prod only), and `trading_private_key: "${TRADING_PRIVATE_KEY}"`.
    No literal secret values.
  - Document dev-vs-prod deltas: `WSS_URL` primary PublicNode (dev) vs Chainstack (prod);
    `unlock_mode` unset (dev) vs `l1_tick` (prod); `PONS_ENV_NAME` `development|production`.
- **Spike facts inlined:** dev/prod provider + unlock-mode split from `PONS-RPC-01` /
  `PONS-UNLOCK-01`.
- **Pattern reference:** `bots/scalping.yaml` overlay shape; `load_config`/`_deep_merge` merge;
  `_resolve_env_value` `${VAR}` / `${VAR:default}` interpolation.

### Change 6: Env-key contract (names only; values live in `.env`, never git)

- **Current:** no documented env contract for Pons.
- **Required:** document every key. `ROBINHOOD_*`: `PUBLICNODE_HTTP`, `PUBLICNODE_WSS`,
  **Alchemy rotation** `ALCHEMY_HTTP_1..5`, `ALCHEMY_WSS_1..5` (full URLs; legacy
  `ALCHEMY_HTTP`/`ALCHEMY_WSS` alias account 1), **Chainstack rotation**
  `CHAINSTACK_HTTP_1..5`, `CHAINSTACK_WSS_1..5`, `CHAINSTACK_USERNAME_1..5`,
  `CHAINSTACK_PASSWORD_1..5` (legacy single-account keys alias `_1`), `DOCS_HTTP`, `CHAIN_ID`,
  `TRADING_PRIVATE_KEY`, operator overrides `HTTP_URL`, `HTTP_URL2`, `WSS_URL`, `WSS_URL2`,
  `WSS_URL3`, `BROADCAST_PROVIDERS`. `PONS_*`: `ENV_NAME`,
  `SNIPER_VAULT_ADDRESS`, `VAULT_UNLOCK_OFFSET`, `VAULT_UNLOCK_MODE` (prod only `l1_tick`),
  `VAULT_UNLOCK_COMP`, `VAULT_MEMPOOL_LEAD` (`0`), `VAULT_UNLOCK_ARMED_POLL_S` (`0.005`),
  `VAULT_EDGE_SINGLE_SHOT` (`1`), `VAULT_EDGE_MAX_ATTEMPTS` (`2`), `VAULT_FIRE_LEAD_MS` (`-1`),
  `VAULT_RTT_CALIBRATE` (`1`), `VAULT_RTT_CALIBRATE_SAMPLES` (`5`), `LANDING_BUY_EDGE_ASYNC`
  (`1`), `LANDING_BUY_SYNC_ONLY` (`0`).
- **Spike facts inlined:** the env matrix above.
- **Pattern reference:** `.env` + `${ENV_VAR}` interpolation in AGENTS.md "Configuration,
  secrets, and validation".

### Change 7: Discrepancy log wiring + rollback

- **Current:** the series discrepancy log may lack a Pons config entry.
- **Required:** append an entry recording any loader behavior differing from the inlined claims
  (e.g. whether the merge base is `config/config.yaml` or `config/pons/pons.yaml`), the chosen
  `pons:` default strategy, and the rollback path (revert `EffectiveConfig.pons` + delete
  `config/pons/pons.yaml` + `bots/pons-sniper.yaml`).
- **Spike facts inlined:** n/a (process step).
- **Pattern reference:** series discrepancy-log format used across
  `Resources/prompts/*/03_discrepancy_log.md`.

## 8) Input / Output Contracts

- **Input:** global config path + optional `bots/pons-sniper.yaml` overlay + `.env`. All
  secret/URL values arrive via `${...}` interpolation.
- **Output:** a validated `EffectiveConfig` whose `.pons` subtree exposes typed, redaction-safe
  settings for prompts `02`/`03`/`04`.
- **Failure modes (fail closed):** missing env file referenced by the overlay → `FileNotFoundError`
  (existing loader behavior); `chain_id != 4663` → validation error; `trading.enabled` true with
  empty key → validation error. Never emit a config reporting trading-enabled with an absent key.
- **Secret handling:** `trading_private_key`, `chainstack_password`, `chainstack_username` are
  `SecretStr`; `get_secret_value()` is called only at the narrow runtime consumer (prompt `04`),
  never at load or in logs.

## 9) Implementation Rules

1. Absolute `degenscope_v2.*` imports; Python 3.12 built-in generics and `X | Y`; double quotes;
   Black 88.
2. Pydantic v2 only: `Field` for ranges/defaults, `field_validator` for field-local checks,
   `model_validator(mode="after")` for cross-field invariants.
3. Secrets as `SecretStr`; never log secrets; ensure `redact_secrets` covers new fields.
4. No hardcoded secrets in `config/pons/` or `bots/pons-sniper.yaml`; use `${...}` interpolation.
5. Keep the §4 values as the single default source; do not scatter magic numbers into `03`/`04`.
6. `structlog.get_logger(__name__)` if any load-time logging is added; stable event names; no
   secret context.
7. Follow the AGENTS.md task-completion verification gate.
8. **`PonsRpcClient` JSON-RPC semantics** must mirror spike `_rpc()` in
   `spike_pons_tx_landing.py`: `"error" in body` → retry/rotate; `"result" in body` → return
   `data["result"]` even when `null`; safe logging for non-dict error payloads. Automated review
   agents (CodeRabbit) may propose generic EVM fixes — **spike JSON + synthesis take precedence**
   (see `09_post_task_verification_general.md`).

## 10) Verification Plan

Run from repo root through Poetry. Expected exit code `0`:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_config.py tests/test_pons_rpc_rotation.py -q
```

Use the explicit test paths above when `pytest tests/ -k pons_config` hits unrelated collection
errors in the broader suite.

Focused tests (under `tests/`) must assert:

1. `load_config(config/config.yaml, bots/pons-sniper.yaml)` returns an `EffectiveConfig` with a
   populated `.pons` subtree.
2. `${VAR}` interpolation resolves Pons URL/secret fields from a controlled env fixture.
3. `chain_id != 4663` raises a validation error.
4. Defaults: `pons.trading.dry_run is True`, `pons.trading.enabled is False`,
   `pons.alerts.enabled is True`.
5. `trading.enabled=True` with empty `trading_private_key` raises a validation error.
6. `depth` defaults equal §4 (`max_pool_weth == 2**256 - 1`,
   `max_weth_per_snipe == 180000000000000`, `buy_gas == 350000`, `tip == 0`).
7. `pons.vault` defaults: `unlock_offset == 2`, `mempool_lead == 0`,
   `landing_buy_sync_only is False`, `edge_max_attempts == 2`.
8. `redact_secrets()` masks `trading_private_key` / `chainstack_password`.
9. `PonsRpcClient` accepts JSON `"result": null` without provider rotation; non-dict JSON-RPC
   `error` payloads log safely and rotate (see `tests/test_pons_rpc_rotation.py`).
10. `listener_wss_race_lanes(env)` returns one lane per provider class with x5 `pool_urls`;
    `listener_wss_endpoints()` is not the simultaneous subscribe list (prompt ``03`` §2.1).

Record every skipped or pre-existing failure with its cause; do not call the change clean by
omitting a gate.

## 11) Acceptance Evidence

- Gate command outputs (mypy/black/ruff/pytest) with exit codes.
- A redacted `redact_secrets(config)` snippet showing Pons secrets masked.
- Confirmation that `bots/pons-sniper.yaml` and `config/pons/pons.yaml` contain **no literal
  secrets** (grep for key material returns nothing).
- Requirement traceability table (§12) + discrepancy-log entry link.

## 12) Deliverables & Requirement Traceability

Deliverables:

1. `PonsConfig` model tree + `EffectiveConfig.pons` wiring in `core/config.py`.
2. `config/pons/pons.yaml` skeleton with env-key comment table.
3. `bots/pons-sniper.yaml` overlay (dev/prod deltas documented).
4. Focused tests under `tests/`.
5. `03_discrepancy_log.md` entry with rollback.
6. Completion chat: traceability table + final verification summary.

Requirement traceability (fill in during implementation):

| Requirement | Implemented (file/model) | Verified (test/gate) | Gaps / follow-up |
| --- | --- | --- | --- |
| `PonsConfig` model tree | `core/config.py` | `pytest -k pons_config` | — |
| `EffectiveConfig` wiring | `core/config.py` | load test | — |
| `chain_id == 4663` | `field_validator` | validation test | — |
| dry_run=true / enabled=false | `PonsTradingConfig` | defaults test | — |
| alerts always on | `PonsAlertsConfig.enabled=True` | defaults test | consumed by `03` |
| Depth/gas envelope | `PonsDepthConfig` | defaults test | consumed by `04` |
| Vault/unlock knobs | `PonsVaultConfig` | defaults test | consumed by `04` |
| Secrets as `SecretStr` | model fields | redaction test | — |
| Env-key contract | `config/pons/pons.yaml` comments | manual grep | — |

**After Done-when, run `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
before starting the next prompt.**

## 13) Mandatory Claim Verification Gate

Before writing any production code, the coding agent must:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Open `core/config.py` and confirm: `load_config` signature, `_resolve_env_value`
   interpolation syntax (`${VAR}` and `${VAR:default}`), `_deep_merge` overlay semantics,
   `EffectiveConfig` field pattern, `redact_secrets` / `SECRET_KEYS` behavior, and the `SecretStr`
   field idioms.
3. Open `bots/scalping.yaml` and confirm the overlay shape (`name`, `enabled`, `${ENV}`
   interpolation) before authoring `bots/pons-sniper.yaml`.
4. Confirm whether the canonical merge base is `config/config.yaml` (global) or a `config/pons/`
   file, and where the `pons:` block must live for `load_config` to pick it up. If ambiguous,
   record it in the discrepancy log and choose the base matching existing bot-overlay usage.
5. Verify that adding an optional `pons` field to `EffectiveConfig` does not break existing config
   validation (defaulted via `default_factory`).
6. If any Pattern reference target does not exist or behaves differently than described, stop that
   slice, record it in `03_discrepancy_log.md`, and choose the nearest proven seam.

Every statement here is intended to be verifiable against the current repository. Treat unverified
assumptions as blockers, not implementation licenses.
