# Reactivate Robinhood Uniswap Full-Stack Wiring and Production Hardening

## 1. Task Metadata

- **Repository:** `DegenScope-V2-Production`
- **Prompt type:** Implementation
- **Priority:** High
- **Starting point:** The current branch contains the Robinhood Uniswap discovery/client/executor/persistence slice, but it is not an end-to-end runtime integration.
- **Primary outcome:** Make Robinhood Chain `4663` Uniswap discovery, alerting, manual trading, and configuration-gated automatic trading complete and observable without coupling it to Pons or the Solana trading coordinator.
- **Required references:** `AGENTS.md`, `pyproject.toml`, `.cursor/rules/project-rules-and-memories.md`, and `Resources-tracked/prompts/prompt_structure.md`.

## 2. Objective and Business Context

The repository already discovers Robinhood/Uniswap candidates and has a Trading API client, an execution route, typed V2/V3/V4 protocol metadata, and EVM persistence tables. The previous implementation was incorrectly treated as production-ready even though the application lifecycle never constructed or registered the Uniswap client, EVM adapter, executor, manual callback route, or automatic event consumer. The configured Robinhood Uniswap private-key variable exists in `.env`, but configuration presence alone does not make the wallet usable.

Complete the producer-to-consumer path from ScopeDex discovery through enriched alert delivery and route-specific manual/automatic execution. Keep automatic trading disabled and dry-run by default. Keep Pons isolated on its existing handlers, signer, vault, RPC configuration, callbacks, and ledger. Do not reuse the Solana `amount_sol` model for EVM execution.

## 3. Investigation Findings Matrix

| ID | Verified finding | Required correction | Pattern reference |
|---|---|---|---|
| U-01 | `RobinhoodUniswapConfig` reads the Robinhood Uniswap API/private-key settings, but `web/main.py` does not construct or register the Uniswap client, executor, or adapter. | Add lifecycle-owned construction, startup, cleanup, and failure handling for the complete Uniswap runtime. | **Pattern reference:** `src/degenscope_v2/web/main.py` resource registration and cleanup for `ScopeDexWorker`, `DexScreenerListener`, and other long-lived services. |
| U-02 | `RobinhoodUniswapExecutionRoute` requires an `EvmExecutionAdapter`, but no production adapter is implemented or configured. | Implement and inject a dedicated EVM adapter that signs, submits, polls, and confirms Robinhood transactions for the Uniswap route. | **Pattern reference:** `src/degenscope_v2/pons/rpc_client.py` transport, nonce, raw broadcast, and receipt behavior; adapt transport only without importing Pons business ownership. |
| U-03 | `.env` contains `ROBINHOOD_UNISWAP_PRIVATE_KEY`; the effective config has Uniswap enabled and the private key configured, while execution remains disabled and dry-run. | Resolve this key only through `SecretStr`, derive the public signer for readiness checks, validate chain `4663`, and never use `TRADING_PRIVATE_KEY` for this route. | **Pattern reference:** `core/config.py` secret handling and the separate Pons V2 signer/configuration boundaries. |
| U-04 | ScopeDex resolves route metadata, but alert construction and rendering do not consistently propagate the resolved Uniswap route; `uniswap_route_context` hardcodes execution as disabled. | Make route platform/family, protocol version, and execution capability explicit in light/heavy alert payloads, traces, keyboards, and status without weakening the default-off policy. | **Pattern reference:** `scopedex/worker.py` route resolution and source-decision tracing; `social/argus_ravn_response.py` light/heavy response contracts. |
| U-05 | `message_formatter.py` treats non-Solana trade actions as external, and venue-link resolution maps Robinhood to Pons. | Add a dedicated Robinhood Uniswap action surface and links while preserving the existing Pons surface for Pons events and the existing Solana callbacks for Solana events. | **Pattern reference:** `alerting/message_formatter.py`, `alerting/venue_links.py`, and `telegram/callback_handlers.py` ACL, callback, idempotency, and dry-run behavior. |
| U-06 | No runtime consumer converts eligible `alert_queued` Robinhood Uniswap events into automatic execution attempts. | Add a durable, idempotent, route-specific automatic consumer with separate configuration gates; execution failures must not suppress discovery or Telegram delivery. | **Pattern reference:** existing alert/event workers and `trading/pons_v2_manual.py`/Pons V2 automated gate conventions. |
| U-07 | EVM trade and position persistence exists, but the executor is the only trade writer and the position writer has no live caller or confirmed buy/sell lifecycle. | Persist approval/swap attempts, hashes, receipts, statuses, and additive EVM positions through `PersistenceStore`, including replay-safe transitions and closure/update behavior. | **Pattern reference:** `persistence/store.py` guarded EVM trade transitions, `transactional()`, and the existing Pons durable ledger patterns. |
| U-08 | Observability exposes Solana-oriented readiness and system status but no Uniswap API, signer, RPC, adapter, manual gate, or automatic gate state. | Add sanitized Uniswap readiness/status fields and authenticated status evidence that distinguish discovery, manual execution, and automatic execution. | **Pattern reference:** `web/routes/observability.py` readiness/status response contracts and existing structured logging. |
| U-09 | `scripts/deploy_development.sh` starts ngrok, registers webhooks, runs migrations, starts Pons/API, and performs health checks, but it does not validate Uniswap readiness or prove no-broadcast local acceptance. | Extend the existing launcher and checks without replacing webhook scripts, removing Pons isolation, or adding vault-funding broadcasts. | **Pattern reference:** `scripts/deploy_development.sh`, `scripts/setup_telegram_webhook.py`, and `scripts/setup_twitterfetcher_webhook.py`. |
| U-10 | Focused tests cover discovery/config/API shapes, but prior sign-off did not prove lifecycle reachability or producer-to-consumer execution. | Add focused regression coverage and require runtime call-graph, startup-log, status, and no-broadcast evidence before claiming completion. | **Pattern reference:** repository verification gates in `AGENTS.md` and existing local `tests/` contracts. |

The earlier peer-review audit also established the following hardening contracts. Re-verify each against the current checkout, then implement any missing or incomplete portion:

| ID | Verified hardening contract | Required correction | Pattern reference |
|---|---|---|---|
| R-01 | Destination normalization must preserve trimming, lowercasing, empty-list rejection, and deduplication while validating every entry as a 20-byte, `0x`-prefixed hexadecimal EVM address. | Reject malformed allowlist entries before they can reach execution or persistence. | **Pattern reference:** existing Pydantic configuration validators and the current destination normalization path in `core/config.py`. |
| R-02 | EVM trade raw-amount validation must apply the shared amount regex to both input and optional output raw amounts. | Reject malformed `amount_out_raw` values without weakening existing input validation. | **Pattern reference:** shared EVM trade amount and chain validation symbols in `persistence/models.py`. |
| R-03 | EVM positions are Robinhood-chain positions and raw amounts cannot be negative. | Enforce chain `4663` and non-negative raw amounts in the model, schema-facing validation, and `PersistenceStore` before acceptance. | **Pattern reference:** the existing EVM trade chain/raw-amount validators and SQLite checks. |
| R-04 | Idempotent trade writes must not let a stale duplicate hide a later approval, swap, receipt, status, or transaction hash. | Preserve valid state transitions for an existing idempotency key, retain the later terminal data, and leave the row unchanged for stale or invalid transitions. | **Pattern reference:** the existing guarded transition logic around `evm_uniswap_trades` and durable Pons state transitions. |
| R-05 | Resolved route platform must be used consistently by alert identity, latency samples, and source-decision traces. | Remove hardcoded `scopedex` persistence values where a resolved platform exists, while retaining the unresolved-route fallback. | **Pattern reference:** `scopedex/worker.py` route-resolution result and existing latency/identity trace producers. |
| R-06 | Generic non-empty transaction hex and non-null value checks are insufficient for a swap. | Validate chain ID and decode the supported router call against expected token addresses, input amount, minimum output, recipient, and native-value limit before returning a transaction. | **Pattern reference:** the existing typed Trading API response validation and allowlisted destination/router checks in `uniswap/client.py`. |
| R-07 | Nonce read, optional approval, receipt wait, and swap submission can race for one signer. | Serialize those operations per signer or add an equivalent atomic nonce reservation in the EVM adapter, preserving approval nonce progression and expected-nonce checks. | **Pattern reference:** existing `transaction_count` and send/receipt behavior in `pons/rpc_client.py`, isolated behind the Uniswap adapter. |
| R-08 | A pending trade must exist before the first broadcast, and retries must know which approval/swap hashes were already submitted. | Claim durable pending state before sending, persist every hash immediately, resume receipt processing from stored state, and finalize only after confirmation. | **Pattern reference:** `PersistenceStore` idempotency/claim patterns and Pons durable execution recovery. |
| R-09 | The audit rejected adding a transaction wrapper around a single position `INSERT OR IGNORE` solely because it looks inconsistent; the current store connection is autocommit for that operation. | Do not add cosmetic transaction churn. Use `transactional()` only for an actual multi-statement position/trade lifecycle that requires atomicity, and prove that ownership from the live store contract. | **Pattern reference:** `PersistenceStore` autocommit behavior and its existing short `transactional()` mutations. |

## 4. Codebase Anchors and Architectural Boundaries

Inspect the live definitions before editing. The primary anchors are `core/config.py`, `web/main.py`, `uniswap/client.py`, `uniswap/executor.py`, `uniswap/routing.py`, `scopedex/worker.py`, `scopedex/protocol.py`, `alerting/alert_router.py`, `alerting/message_formatter.py`, `alerting/venue_links.py`, `telegram/callback_handlers.py`, `persistence/schema.sql`, `persistence/store.py`, `web/routes/observability.py`, and `scripts/deploy_development.sh`.

Use `config/scopedex/presets.yaml` and `config/scopedex/chain_profiles.yaml` as the discovery source of truth. Preserve both Robinhood Uniswap presets, pair enrichment, `dexId=uniswap`, V2/V3/V4 protocol support, and the existing 42-byte pair-address and 66-byte V4 pool-ID provider-key handling. Do not add a Robinhood launchpad entry or move Pons into the ScopeDex Uniswap lane.

Use the existing Pons V2 configuration, manual trading, lifecycle, RPC, and durable-event patterns as behavioral references only. Pons remains the owner of its launchpad/execution route and `TRADING_PRIVATE_KEY`; Uniswap owns its route, signer, callbacks, adapter, and EVM trade state. Do not modify the Solana `TradingCoordinator` to handle EVM amounts.

## 5. Scope Contract

Implement all of the following:

- Separate Uniswap discovery, manual execution, and automatic execution configuration gates. Automatic execution must remain disabled and dry-run by default; manual execution must also require its explicit gate and honor its dry-run setting.
- Lifecycle registration for the Uniswap API client, EVM adapter, route, any automatic consumer, and cleanup paths, including partial-startup cleanup and cancellation propagation.
- A Robinhood EVM adapter owned by the Uniswap integration. It must use the configured Uniswap signer and chain, validate transaction origin/destination/value/calldata, allocate nonces safely per signer, submit approval and swap transactions, wait for receipts, and make retries idempotent.
- The reviewed configuration/model/persistence hardening: strict EVM destination validation, shared raw-amount validation for trade input/output, Robinhood-chain/non-negative position validation, guarded idempotent trade transitions, resolved-platform propagation, trade-specific calldata validation, per-signer nonce serialization, and durable pending/hash recovery before broadcasts.
- Route-aware alert propagation and rendering for `route_platform=uniswap` and a dedicated Robinhood Uniswap route family. Preserve protocol label/version metadata, original DexScreener label, provider key, DexScreener context, and Blockscout context in alert payloads, snapshots, evidence, Telegram rendering, and trade context.
- Dedicated Telegram/manual buy and sell handling for Robinhood Uniswap using EVM raw amounts and persisted positions. Reuse existing authorization, callback idempotency, cooldown, sizing, confirmation, error, and dry-run patterns; do not route through Solana callbacks or Pons handlers.
- A durable automatic consumer for every eligible Robinhood Uniswap alert class that has the Uniswap route, valid token identity/context, and actionable policy. It must claim work once, persist an idempotency key before broadcast, resume persisted approval/swap state, and suppress only execution when quotes/API/RPC/approval/receipt checks fail. It must never consume Pons events.
- Complete EVM trade and position lifecycle persistence, including approval and swap hashes, quote/request identifiers, protocol route, chain ID, raw amounts, signer/recipient context as permitted by existing privacy rules, receipt status, and terminal failure/confirmation states.
- Authenticated readiness/status reporting and structured logs that expose only sanitized configuration state, public signer identity where allowed, route/gate state, worker lifecycle, API/RPC readiness, and last failure category. Never log private keys, API keys, authorization headers, or raw secret-bearing payloads.
- Deployment-script validation and bounded local acceptance for ngrok ownership/reuse, webhook registration, migrations, Pons isolation, Uniswap readiness, health, authenticated system status, worker startup, and absence of transaction broadcasts.

Do not perform remote deployment, commit, publication, vault funding, or transaction broadcast. Do not weaken safety gates to make a readiness check pass. Do not add DexScreener reverse engineering: the existing live probes and fixtures already establish Robinhood/Uniswap discovery, pair enrichment, holder/volume enrichment, and V2/V3/V4 labels.

Do not implement R-09 as a mechanical single-statement transaction wrapper. If the completed position lifecycle contains multiple dependent writes, make that lifecycle atomic with the store’s existing transaction boundary and add a rollback test; otherwise retain the existing single-write ownership.

## 6. Behavior and Interface Contract

### Configuration and signer

Preserve the existing `UNISWAP_API` and `ROBINHOOD_UNISWAP_PRIVATE_KEY` environment-variable contracts. Add or align automatic/manual gate and sizing fields with the established Pons V2 naming and validation patterns, retaining compatibility with existing global Uniswap execution fields unless the live configuration audit proves a safe migration. The effective signer must be derived from the Robinhood Uniswap key and validated against chain `4663`; the Pons signer must remain unreachable from this route.

Manual sizing and sell behavior must follow the closest battle-tested EVM/Pons V2 configuration contract, including valid native-token purchase amounts, sell percentages, cooldowns, gas reserve, and user authorization. Automatic sizing must be independently configurable and off by default.

### Discovery, alerts, and routing

Every accepted Robinhood Uniswap alert must carry a stable route platform/family, chain ID, DEX, protocol version, original provider label, and source context through light and heavy analyzer paths. Unknown or conflicting route metadata must fail closed for execution while retaining eligible discovery/alert behavior where the existing alert contract permits it. Pons events must resolve only to Pons handlers, links, callbacks, and execution policy.

### Trading API and EVM execution

Use the existing Uniswap Trading API client and its `2.1.1` Universal Router configuration for V2/V3/V4. Preserve typed handling for the supported response shapes. Before any send, enforce chain, signer, quote freshness, approval, recipient, router/reactor allowlist, calldata, native value, nonce ownership, and idempotency checks. A quote/API/RPC failure must produce a distinct execution outcome and must not delete or invalidate the source alert.

### Durable execution

Create or claim the pending trade record before the first broadcast. Persist every approval and swap hash immediately after submission, then resume from stored state on retry. Serialize nonce acquisition and submission per signer or use an equivalent atomic reservation mechanism. Finalize the trade and position only after receipt-confirmed state; stale or invalid updates must not overwrite later terminal state.

### Manual and automatic consumers

Manual callbacks must be route-specific, ACL-protected, idempotent, dry-run aware, and backed by the EVM position/trade records. Automatic execution must consume only actionable `route_platform=uniswap` events, use the same executor and persistence path, and remain independently disabled by default. Alert enqueue/delivery must continue when execution is disabled, dry-run, unavailable, or rejected.

All reviewed validators and execution guards are part of the public behavior contract: malformed destinations, raw amounts, chain IDs, negative position amounts, wrong signer/recipient/router, unsupported calldata, stale quotes, invalid native value, nonce conflicts, and unknown route transitions must fail closed with a typed or classified failure and must not create a false successful trade or position.

## 7. Spike Contract

Do not create a new DexScreener probe or duplicate existing API-shape work. Existing fixtures and focused tests cover the provider-key shapes, protocol labels, and Trading API response families. If inspection of the existing Robinhood RPC transport and fixtures leaves transaction serialization, fee fields, or receipt semantics genuinely unresolved, stop before production edits and run one bounded local spike under `playground/tests/`, writing only sanitized machine-readable evidence under `playground/out/`. Otherwise proceed from the verified repository patterns and document why no spike was needed.

## 8. Implementation and Verification Rules

Follow `AGENTS.md`: use Poetry, strict typing, package-root imports, `SecretStr`, structured logging, repo-relative configuration paths, and `PersistenceStore` as the SQLite authority. Use `PersistenceStore.transactional()` for multi-statement durable mutations and do not open ad hoc database connections. Keep network I/O outside database write locks. Preserve cancellation and partial-startup cleanup semantics.

Add focused local-only tests for configuration census, signer isolation, lifecycle registration, route propagation, V2/V3/V4 alert rendering, manual callback authorization/idempotency, automatic claim/replay, adapter validation, nonce concurrency, approval/swap receipt recovery, persistence transitions, Pons isolation, deployment-script syntax/safety, and no-broadcast startup. Tests under `tests/` are local verification artifacts under the repository policy; do not treat their ignored status as proof of tracked production coverage.

Run the focused tests first, then `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, `bash -n scripts/deploy_development.sh`, and relevant static safety assertions. Re-run the full test command if practical and report unrelated collection or pre-existing failures separately. Before any local start, inspect existing processes and ports. After all code gates pass, use the existing launcher to verify ngrok/webhooks, `/health`, authenticated `/system/status`, ScopeDex and Uniswap worker-start logs, Pons isolation, no BAGS bearer validation, and zero transaction broadcasts during the acceptance soak.

## 9. Acceptance Evidence and Deliverables

Deliver the implementation, focused regression tests, configuration/schema updates if required, deployment-script checks, and current documentation that no longer claims module presence equals runtime readiness. Provide a concise requirement-traceability report mapping U-01 through U-10 to changed symbols and tests.

The completion report must include a producer-to-consumer map, effective non-secret gate/signer-readiness state, sanitized startup/status/log evidence, persistence replay evidence, Pons-isolation evidence, no-broadcast evidence, all verification commands and results, and explicit residuals. Do not call the integration production-ready when only unit tests or static module inspection pass.

## 10. Mandatory Claim Verification Gate

Before writing a single line of code, re-open the pertinent files and confirm every claim in this prompt against the current checkout. Verify that each module name, function signature, configuration key, schema column, lifecycle owner, caller/callee relationship, and pattern reference still exists and has the described behavior. Inspect the current git status and relevant history, verify the environment-variable names with redacted output only, and trace the complete ScopeDex-to-alert-to-manual/automatic-consumer path. If any claim is stale, any symbol is absent, or any architectural relationship is different, stop and report the discrepancy and uncertainty before implementation; do not silently substitute an invented design.
