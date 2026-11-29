# TASK TITLE: StalkFun / Pump / TokenAudit / CALLGRAPH End-to-End Runtime Reliability Remediation

## 1) Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Prompt id:** `stalkfun_pump_callgraph_tokenaudit_e2e_runtime_reliability`
- **Task Type:** `implementation` / cross-cutting production runtime remediation
- **Priority:** P0/P1
- **Target branch:** `main`
- **Authoring standard:** `Resources-tracked/prompts/prompt_structure.md`
- **Current source baseline verified while authoring:** `main` at `e2e4e6bdd6ed8f3d568c20142d4387b36f48f87a`
- **Primary product authority:** `Resources-tracked/STALKFUN_QUANTIFIED_TECHNICAL_DESIGN.md`
- **Prior StalkFun implementation authority:** `Resources-tracked/prompts/stalkfun_quantified_coderabbit_runtime_closure_implementation.md`
- **TokenAudit architecture authority:** `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_RUNTIME_CLOSURE_REMEDIATION_TASK.md` and the current production implementation named below
- **CALLGRAPH architecture authority:** current `call_graph/` design/remediation artifacts and the current production implementation named below
- **Investigation basis:** the completed 2026-09-08 review of the owner-provided `degenscope.log`, the owner-provided `pump.fun_8sep.har`, the preceding Codex diagnostic transcript, and current `main`. The findings matrix in this prompt is the accepted implementation premise; do not repeat the forensic investigation unless current source directly contradicts a binding claim.
- **Done-when:** a real tracked-wallet Pump BUY can traverse the existing production path from durable source observation through verified Pump parsing, StalkFun pre-arm, critical canonical CALLGRAPH callout, policy-required TokenAudit evidence, StalkFun decision, durable operator alert, and shared Telegram delivery without silent event loss, background-backlog starvation, false readiness, credential leakage, or unrelated CALLGRAPH research work suppressing the live path; all existing fail-closed capital and evidence gates remain intact.
- **Capital boundary:** this task does not authorize any weakening of `NO_TRADE_PREARM_MISSING`, wallet binding, private-RPC requirements, fresh-blockhash requirements, exact strategy eligibility, execution claims/recovery, exit supervision, or any other StalkFun capital safeguard. It does not authorize fabricated alerts or fabricated source evidence.
- **Operator boundary:** preserve the already-established separation between capital/trade readiness and Telegram/operator-surface readiness. Do not make AlertWorker availability a new capital prerequisite merely to obtain a green operational status. Instead expose the two states truthfully and prove the alert path independently.
- **Allowed production change:** the existing owning modules under `src/degenscope_v2/pumpfun/`, `src/degenscope_v2/scopedex/token_audit_coordinator.py`, `src/degenscope_v2/atlas/`, `src/degenscope_v2/gmgn/` only where typed provider-state integration requires it, `src/degenscope_v2/call_graph/relationships.py`, `pipeline.py`, `repository.py`, `runtime_operations.py`, and narrowly related CALLGRAPH runtime/capability code, `src/degenscope_v2/stalkfun/`, `src/degenscope_v2/monitoring/rpc_client.py`, `src/degenscope_v2/web/routes/observability.py` and lifecycle wiring only where required, `src/degenscope_v2/core/config.py` and tracked YAML for typed non-secret configuration, `src/degenscope_v2/persistence/store.py` plus the next-free additive migration only if durable Pump admission requires new SQLite state, and focused tests in their existing owning test areas.
- **Explicitly resolved before this prompt:** the obsolete Groq model configuration observed in the supplied runtime log was corrected on current `main` by `e2e4e6bdd6ed8f3d568c20142d4387b36f48f87a`. Preserve the corrected configuration; do not reopen that stale incident as implementation work.

---

## 2) Objective and Business Context

StalkFun is presently capable of being instantiated and running while its intended end-to-end functionality is unavailable. The production symptom that triggered the investigation was the absence of fresh StalkFun Telegram alerts. The completed investigation established that this is not primarily a Telegram transport failure. The upstream live path is being prevented from producing a valid StalkFun episode at multiple independent boundaries.

The dominant source defect is in Pump BUY/SELL transaction interpretation. The supplied runtime log contained 15,215 Pump parse-failure observations, including 4,897 `buy_identity_or_positive_delta_unverified` and 9,203 `sell_identity_or_positive_delta_unverified` outcomes, while Pump program and tracked-wallet subscriptions were successfully acknowledged. Current `main` confirms two independent parser defects that explain this behavior: expected-participant validation is tied to a structured transaction representation even though the same parser supports base64 transaction decoding, and `token_decimals` is computed but omitted from the returned flow facts even though downstream BUY/SELL validation requires it.

The investigation also found a durability defect in the Pump listener. The reader admits notifications into bounded in-process queues with non-blocking insertion; a full queue increments a drop metric and marks coverage degraded/gapped, but the rejected signature has not first been placed under durable ownership. For a tracked-wallet strategy, that means queue pressure can permanently erase the very event that should create a StalkFun pre-arm. Existing retained-mint cursor/catch-up behavior already demonstrates the correct restart/replay philosophy and must be extended rather than bypassed.

Beyond Pump ingestion, live TokenAudit capacity is coupled to historical durable backlog, CALLGRAPH relationship work shares capacity with outcomes, CALLGRAPH relationship projection performs per-pair database queries, projection conflicts are occurring at scale, and StalkFun treats aggregate CALLGRAPH/TokenAudit health as if it were equivalent to the specific live capabilities required for a new episode. These are separate defects; fixing the parser alone is necessary but insufficient.

This task therefore owns the complete runtime reliability slice. The goal is not to turn every global subsystem green. The goal is to make the live StalkFun producer-to-consumer path correct, durable, bounded, observable and independently ready while preserving truthful degradation for historical/research work. Global backlog must remain visible; it must simply stop vetoing unrelated fresh work when the exact live dependencies retain bounded capacity and required evidence.

The findings below are settled implementation premises. Re-open the named source only to confirm that current `main` still matches them. Do not spend the task reproducing counts from the old log, recapturing the Pump.fun website, or rediscovering architectural facts that remain unchanged in current source.

---

## 3) Investigation Findings Matrix — Closed Implementation Premises

| ID | Severity | Accepted finding | Current-source anchor / external evidence | Required implementation consequence |
| --- | --- | --- | --- | --- |
| `SF-E2E-01` | P0 | Pump BUY/SELL expected-participant validation is representation-dependent. `_extract_account_keys()` can decode base64 transactions, but `_flow_facts_from_rpc()` separately searches structured `transaction.message.accountKeys` and returns empty facts when `expected_participant` is not found there. | `src/degenscope_v2/pumpfun/parser.py` — `_extract_account_keys`, `_flow_facts_from_rpc`; supplied log identity-failure counts | Normalize transaction/account identity once and use the normalized account set for participant validation. |
| `SF-E2E-02` | P0 | `_flow_facts_from_rpc()` computes `token_decimals` and uses it in `flow_complete`, but does not return `token_decimals`; BUY/SELL acceptance later requires that field. | `src/degenscope_v2/pumpfun/parser.py` — `_flow_facts_from_rpc`, `parse_pumpfun_observation` | Return a complete flow-fact contract and make accepted BUY/SELL validation internally consistent. |
| `SF-E2E-03` | P0 | Pump notification admission is lossy under queue pressure: bounded priority/normal queues use non-blocking insertion and a full queue marks coverage but drops the notification before durable ownership. | `src/degenscope_v2/pumpfun/listener.py` — notification queue construction/admission; `pumpfun_notification_queue_dropped` | Persist recoverable notification identity before lossy acceleration; add restart/replay recovery for critical gaps. |
| `SF-E2E-04` | P0 security | Pump health serialization exposes `_current_endpoint_uri` directly even though the listener already has `_sanitize_endpoint_uri()` and other paths use it. | `src/degenscope_v2/pumpfun/listener.py` — `snapshot_health`, `_sanitize_endpoint_uri` | Sanitize every operator/status serialization of provider endpoints and audit adjacent output paths for the same leak. |
| `SF-E2E-05` | P1 | The shared Pump API client applies one Bearer header to every route whenever a token is configured. The captured current Pump.fun browser successfully called `/following-positions/alerts` without Authorization, while the supplied runtime logged 401 for that route and `/callout/leaderboard`; current client also has typed `callout_top` and other route-specific reads. | `src/degenscope_v2/pumpfun/api_client.py` — `PumpApiClient.__init__`, `start`, `_get`, `following_position_alerts`, `callout_leaderboard`, `callout_top`; supplied HAR/log | Make authentication route-scoped, preserve one client/lifecycle owner, and classify route capability failures without retry storms or semantic route substitution. |
| `SF-E2E-06` | P1 | `/in-memory-coin/{mint}` is a real current Pump indexer surface, but individual mints can return 404. Treating every 404 as generic provider failure obscures subject absence versus route absence. | `pump.fun_8sep.har`; `src/degenscope_v2/pumpfun/api_client.py`; `src/degenscope_v2/call_graph/acquisition.py` — `_failure_state` | Preserve route capability while representing per-subject not-found separately from route unsupported/unavailable. |
| `SF-E2E-07` | P0/P1 | TokenAudit has one shared acquisition semaphore and global backlog saturation state. Supplied runtime contained 533 `token_audit_episode_backpressure` observations; historical obligations can consume all configured acquisition capacity. | `src/degenscope_v2/scopedex/token_audit_coordinator.py` — constructor, `schedule_for_episode`, acquisition path, `status_async` | Add bounded priority-aware capacity with a guaranteed fresh-episode floor while preserving the total provider concurrency ceiling and durable catch-up progress. |
| `SF-E2E-08` | P1 | StalkFun consumes TokenAudit aggregate backpressure state and marks the dependency not ready when the global state is `saturated`, regardless of whether a protected live slot could exist. | `src/degenscope_v2/stalkfun/coordinator.py` — `_refresh_dependency_readiness`; TokenAudit `status_async` | Expose and consume live-episode capacity separately from global backlog health. |
| `SF-E2E-09` | P1 | Atlas already implements Retry-After parsing, route cooldown, Redis-shared cooldown and adaptive throttling. Runtime degradation included both 429 and 422, and GMGN REST+WSS unavailability. The missing behavior is not generic 429 backoff. | `src/degenscope_v2/atlas/client.py` — `_retry_after_seconds`, `_cooldown_route`, `_cache_invalid_response`, `_throttle`; TokenAudit provider fallback | Preserve existing backoff and improve typed permanent/conditional provider failure handling and live-versus-optional evidence scheduling. |
| `SF-E2E-10` | P1 | CALLGRAPH caller-relationship projection is bounded to `MAX_FUNDING_EDGES = 250`, but performs a database query inside the caller-pair loop. The previous 1,225-query estimate is not the current implementation contract; the real defect is N+1 SQL under a 250-edge cap. | `src/degenscope_v2/call_graph/relationships.py` — `MAX_FUNDING_EDGES`, caller pair projection | Replace per-pair reads with a bounded bulk snapshot/read and in-memory derivation while preserving cutoff/evidence semantics. |
| `SF-E2E-11` | P1 | CALLGRAPH durable stage workers group `outcomes` and `relationships` into the same projection consumer lane and allocate shared projection accelerators. | `src/degenscope_v2/call_graph/pipeline.py` — `DurableStageCoordinator.start` | Isolate outcome and relationship capacity so research graph backlog cannot starve outcome/live-call work. |
| `SF-E2E-12` | P1 | The supplied runtime contained 3,756 `callgraph_persistence_conflict` warnings. Current repository code uses `INSERT OR IGNORE`, reloads the row and flags divergent non-ephemeral fields under the same primary key. | `src/degenscope_v2/call_graph/repository.py` — `_append_projection_in_transaction` | Repair the identity/revision/update semantics at conflict-producing projection sources; do not suppress global conflict detection. |
| `SF-E2E-13` | P1 | StalkFun CALLGRAPH readiness is derived from aggregate CALLGRAPH health being exactly `healthy`, so unrelated degraded research/background lanes can veto a fresh critical callout path. | `src/degenscope_v2/stalkfun/coordinator.py` — `_refresh_dependency_readiness`; `src/degenscope_v2/call_graph/runtime_operations.py` — `snapshot_health` | Add a typed StalkFun-specific CALLGRAPH live capability/readiness projection and consume it instead of aggregate status. |
| `SF-E2E-14` | P1 | StalkFun already separates operator-surface readiness from capital prerequisites; AlertWorker readiness is tracked and exposed but is intentionally not in `_entry_prerequisites_ready()`. | `src/degenscope_v2/stalkfun/coordinator.py` — `_entry_prerequisites_ready`, `snapshot_status`; prior StalkFun runtime-closure prompt | Preserve this separation. Add truthful end-to-end operational readiness without re-coupling Telegram to capital eligibility. |
| `SF-E2E-15` | P2 | `validate_wss_endpoints()` marks an endpoint unhealthy when its bounded startup probe fails, while the supplied runtime later showed Pump connecting and receiving required subscription ACKs. | `src/degenscope_v2/monitoring/rpc_client.py` — `validate_wss_endpoints`; `src/degenscope_v2/pumpfun/listener.py` subscription/readiness behavior | Align startup WSS capability reporting with per-endpoint connect/RPC/subscription outcomes and fallback-set semantics; keep redaction. |
| `SF-E2E-16` | P1 | Telegram transport was alive in the supplied log: AlertWorker started and ordinary Telegram sends succeeded. No valid StalkFun arm/decision reached delivery. | shared alert stack plus StalkFun coordinator; supplied log | Do not build a second Telegram worker/client. Use the existing shared delivery path and prove it in final end-to-end acceptance. |
| `SF-E2E-17` | residual coverage | The HAR proves current Pump.fun uses the Pump AMM program `pAMMBay...` for some activity, but the supplied HAR contains no verified PumpSwap BUY/SELL transaction layout and current direct parser is centered on `6EF8...`. | supplied HAR; `src/degenscope_v2/pumpfun/parser.py` | Do not invent a PumpSwap trade parser in this task. Preserve unsupported/unknown behavior fail-closed and record the residual coverage gap unless an already-existing authoritative repo artifact proves the exact trade contract during mandatory claim verification. |
| `SF-E2E-18` | resolved | The supplied runtime showed obsolete Groq model failures, but current `main` already changed the relevant model configuration. | commit `e2e4e6bdd6ed8f3d568c20142d4387b36f48f87a` | No implementation work; preserve the current fix and do not spend this task re-diagnosing it. |

### 3.1 Interpretation rules for the findings matrix

- `SF-E2E-01` through `SF-E2E-16` are implementation obligations unless the mandatory claim-verification gate proves the relevant behavior has already been fixed on a newer `main`.
- `SF-E2E-17` is a deliberate fail-closed residual, not permission to guess protocol structure from program presence.
- `SF-E2E-18` is excluded work because current source already resolves it.
- Runtime counts are historical evidence of severity and reachability. The coding agent does not need to reproduce those exact counts before implementing a repo-confirmed defect.
- A changed count, empty old backlog, or temporarily green `/health` does not invalidate a current-source correctness defect.

---

## 4) Codebase Anchors — Required First Pass

Open these exact paths and symbols before editing. Follow their actual producer/consumer chain where the task crosses a boundary, but do not broaden into a repo-wide rediscovery exercise unless a named seam has materially drifted.

### Repository policy and prior contracts

- `AGENTS.md` — production closure, Poetry verification, persistence ownership, discrepancy handling.
- `pyproject.toml` — current static/test tool configuration.
- `.cursor/rules/project-rules-and-memories.md` — local execution conventions where present.
- `Resources-tracked/prompts/prompt_structure.md` — this task’s authoring/evidence contract.
- `Resources-tracked/STALKFUN_QUANTIFIED_TECHNICAL_DESIGN.md` — StalkFun product/runtime authority.
- `Resources-tracked/prompts/stalkfun_quantified_coderabbit_runtime_closure_implementation.md` — preserve already-closed StalkFun readiness, recovery, wallet, exit, retained-feed and operator/capital boundaries.
- `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_RUNTIME_CLOSURE_REMEDIATION_TASK.md` — TokenAudit ownership and persistence context.

### Pump direct-chain ingestion

- `src/degenscope_v2/pumpfun/parser.py` — `_extract_account_keys`, `_flow_facts_from_rpc`, `_transaction_succeeded`, `_invoked_program`, `_build_parse_failure`, `parse_pumpfun_observation`, `PUMPFUN_PARSER_VERSION`.
- `src/degenscope_v2/pumpfun/models.py` — `PumpfunParsedEvent`, `PumpfunParseFailure`, `PumpfunListenerHealth`.
- `src/degenscope_v2/pumpfun/listener.py` — `_QueuedPumpNotification`, `_PumpSignatureState`, queue admission, notification worker path, retained-mint catch-up/recovery, feed-cursor updates, `snapshot_health`, `_sanitize_endpoint_uri`, subscription ACK/readiness behavior.
- `src/degenscope_v2/pumpfun/flow.py` — accepted flow evidence projection.
- `src/degenscope_v2/pumpfun/lifecycle.py` — existing durable Pump lifecycle/evidence integration.
- `src/degenscope_v2/monitoring/rpc_client.py` — `SolanaRPCClient`, `get_signatures_for_address`, `validate_wss_endpoints`, `redact_url`.

### Pump first-party API / CALLGRAPH acquisition

- `src/degenscope_v2/pumpfun/api_client.py` — `PumpApiClient`, `PumpApiRouteError`, `PumpRequestMode`, `start`, `_get`, `_post`, `following_position_alerts`, `callout_leaderboard`, `callout_top`, in-memory-coin methods.
- `src/degenscope_v2/call_graph/acquisition.py` — `_failure_state`, `_failure_coverage`, `AcquisitionEnvelope` construction, route/capability observation and Pump API normalization.
- `src/degenscope_v2/call_graph/capabilities.py` — existing CALLGRAPH capability registry and state ownership; extend/reuse rather than creating a second Pump route registry.

### TokenAudit / providers

- `src/degenscope_v2/scopedex/token_audit_coordinator.py` — constructor, `_acquisition_semaphore`, `schedule_for_episode`, `acquire_for_episode`, acquisition internals, durable obligation drain/claim/process paths, `status`, `status_async`.
- `src/degenscope_v2/persistence/token_audit_repository.py` — durable obligation identity, claim, retry and terminal semantics.
- `src/degenscope_v2/atlas/client.py` — `AtlasApiRouteError`, `_retry_after_seconds`, `_cooldown_route`, `_cache_invalid_response`, `_throttle`, core holder/link routes.
- `src/degenscope_v2/gmgn/client.py` and `websocket.py` — existing REST/WSS fallback and typed route failure behavior.
- `src/degenscope_v2/contracts/holder_graph.py` — `ProviderCatchupObligation`, TokenAudit evidence/state contracts.

### CALLGRAPH throughput, persistence and operations

- `src/degenscope_v2/call_graph/relationships.py` — `MAX_FUNDING_EDGES`, caller relationship projection, wallet/trade relationship bulk-read patterns, cutoff-safe persistence.
- `src/degenscope_v2/call_graph/pipeline.py` — `DurableStageCoordinator`, `StageEvent`, `publish`, `start`, claim/retry/recovery behavior, lane allocation.
- `src/degenscope_v2/call_graph/repository.py` — `_append_projection_in_transaction`, `_PRIMARY_KEYS`, `_EPHEMERAL_TIMESTAMP_COLUMNS`, current call/comment revision behavior, projection write result.
- `src/degenscope_v2/call_graph/runtime_operations.py` — `CallGraphLaneHealth`, `CallGraphHealth`, `capabilities`, `snapshot_health`, storage-pressure semantics.
- `src/degenscope_v2/call_graph/runtime.py` — critical callout enqueue/ingestion and the live consumer wiring StalkFun actually depends on.
- `src/degenscope_v2/call_graph/outcomes.py` — live outcome ownership used by StalkFun and the stage consumer that must remain isolated from relationship backlog.

### StalkFun and operator delivery

- `src/degenscope_v2/stalkfun/coordinator.py` — `CriticalCalloutPort`, `TokenAuditPort`, `TradeWatchPort`, `AlertWorkerPort`, `_refresh_dependency_readiness`, `_listener_acknowledged`, `_entry_prerequisites_ready`, Pump-event/pre-arm path, canonical callout path, decision path, `snapshot_status`.
- `src/degenscope_v2/stalkfun/models.py` — runtime/readiness status contract.
- `src/degenscope_v2/stalkfun/repository.py` — durable pre-arm/arm/decision/execution state.
- `src/degenscope_v2/alerting/worker.py`, `alert_router.py`, `telegram_client.py` — existing shared network delivery owner; regression reference, not a new subsystem target by default.
- `src/degenscope_v2/web/routes/observability.py` — system/trading readiness projection and the current readiness refresh added on latest `main`.
- `src/degenscope_v2/web/main.py` — lifecycle construction/binding only if new durable workers/capabilities require startup/shutdown integration.

### Persistence and configuration

- `src/degenscope_v2/persistence/store.py` — single SQLite authority, `transactional()`, retry helpers, StalkFun feed-cursor methods.
- `src/degenscope_v2/persistence/sqlite.py` — ordered migration/schema verification ownership.
- `src/degenscope_v2/persistence/migrations/` — determine the next free additive migration number at implementation time if new durable Pump work state is required.
- `src/degenscope_v2/core/config.py` and `config/config.yaml` — existing Pump, TokenAudit/provider, CALLGRAPH and StalkFun typed non-secret configuration ownership.
- `src/degenscope_v2/shared/runtime_metrics.py` — low-cardinality metric ownership.

---

## 5) Scope Contract

### 5.1 In scope

- Repair the proven Pump bonding-curve BUY/SELL normalization and participant/flow-fact contract used by the tracked-wallet StalkFun source.
- Make critical Pump notification admission durable/recoverable and reconcile coverage gaps before declaring the source healthy.
- Remove provider credential material from Pump health/operator surfaces.
- Correct Pump first-party route authentication/capability behavior for the currently used CALLGRAPH/TokenAudit reads without creating a second HTTP client or inventing replacement route semantics.
- Reserve bounded live TokenAudit capacity for fresh StalkFun episodes while preserving durable historical catch-up.
- Preserve Atlas 429 behavior and make permanent/conditional provider failures and live-required evidence handling explicit.
- Remove CALLGRAPH relationship N+1 reads and isolate relationship projection from outcomes/live critical work.
- Repair projection identity/revision semantics for the actual conflict-producing projections while preserving conflict detection as a safety signal.
- Replace StalkFun dependence on aggregate TokenAudit/CALLGRAPH health with exact live-capability readiness while preserving truthful global health.
- Align WSS startup capability reporting with actual endpoint/fallback semantics and existing listener ACK readiness.
- Add focused tests, pressure/restart/replay verification and end-to-end acceptance evidence after runtime closure.

### 5.2 Out of scope / non-goals

- Do not lower StalkFun tier/evidence thresholds or reinterpret unknown evidence as eligible.
- Do not fabricate a Pump event, CALLGRAPH callout, TokenAudit result, StalkFun arm/decision or Telegram delivery merely to exercise the UI.
- Do not discard, truncate, falsely complete or silently delete provider catch-up obligations to make TokenAudit look healthy.
- Do not disable relationship research or CALLGRAPH backlog reporting to make aggregate health green.
- Do not create a second Telegram Bot/client/worker/limiter/destination registry.
- Do not re-couple Telegram/AlertWorker availability to capital readiness; preserve the prior StalkFun operator-versus-capital readiness decision.
- Do not globally suppress `callgraph_persistence_conflict`; fix the conflicting producer semantics.
- Do not replace the authoritative direct-chain StalkFun source with Pump.fun frontend trade APIs. Current frontend trade/callout surfaces may be used for capability/enrichment or verification only where the existing architecture already owns them.
- Do not implement PumpSwap BUY/SELL parsing from the `pAMMBay...` program identifier alone. No decision-complete PumpSwap trade layout was established by the supplied HAR.
- Do not revisit the already-fixed Groq model incident unless current source has regressed.
- Do not perform broad opportunistic refactors unrelated to this producer-to-consumer path.

### 5.3 Required safety states

For every changed boundary, preserve distinct `healthy/ready`, `degraded/pressured`, `gap/unavailable`, `unsupported`, `unauthorized`, `rate_limited`, `malformed`, `retrying`, and terminal states where the owning type already supports them. Unknown must remain unknown. A connected socket is not proof of complete coverage; a running worker is not proof of live admission capacity; a globally degraded research lane is not proof that a fresh critical lane is unavailable.

---

## 6) Behavior and Interface Contract

The repaired production path remains the existing architectural sequence: Pump source observation and transaction hydration produce a verified direct-flow event; StalkFun creates a durable pre-arm and requests the existing critical CALLGRAPH callout lane; CALLGRAPH persists the canonical callout; TokenAudit acquires the exact evidence required by StalkFun policy; StalkFun persists its arm/decision; operator delivery uses the existing shared alert stack; execution remains governed by all existing capital gates.

The implementation must not introduce an alternate source of truth at any step. SQLite remains authoritative for durable work/evidence/state; Redis remains an accelerator/shared coordination surface where already used; process-local queues remain bounded accelerators rather than the only copy of critical work.

Inputs and outputs at the repaired boundaries must satisfy these contracts:

- **Pump transaction input:** either currently supported structured or base64 Solana transaction material plus metadata/logs/signature/slot. Both encodings must normalize to equivalent account/participant/flow semantics when they represent the same transaction.
- **Pump accepted trade output:** existing `PumpfunParsedEvent` fields plus internally consistent token amount/decimals/direction/participant/mint/SOL amount and provenance required by current models/evidence. No accepted BUY/SELL may depend on a guessed participant or guessed decimal count.
- **Critical notification durability:** a tracked-wallet/retained critical signature must have a durable recoverable identity before bounded process-local scheduling can lose it. Duplicate program+wallet observations must converge on the existing signature identity rather than double-process.
- **Coverage output:** source health must distinguish socket/subscription liveness from completeness/recovery. A recorded gap remains a gap until the missing cursor/signature interval is reconciled or explicitly terminally unrecoverable.
- **Pump API input/output:** one lifecycle-owned client continues to enforce existing throttling/retry. Authentication is selected by the verified route contract, not globally inherited by all calls. Route-level unsupported/unauthorized and subject-level absence remain distinct.
- **TokenAudit scheduling:** all acquisitions remain under one total concurrency/provider budget. A bounded fresh-episode reserve is protected from historical work; unused capacity is borrowable without permitting aggregate concurrency to exceed the configured ceiling.
- **CALLGRAPH projection:** relationship computations remain cutoff-safe and evidence-qualified; performance changes may alter query shape and worker allocation, not relationship meaning.
- **StalkFun readiness:** capital readiness continues to mean that every capital prerequisite is safe; operator readiness continues to mean that operator delivery is available; end-to-end operational readiness reflects both plus live source/callout/audit capability without collapsing them into one opaque global boolean.

---

## 7) Required Changes and Pattern References

### Change 1 — Normalize Pump transaction identity once across supported RPC encodings

- **Current seam:** `pumpfun/parser.py::_extract_account_keys()` understands both structured and base64 transaction account keys, while `_flow_facts_from_rpc()` re-derives participant identity only from a structured message when `expected_participant` is supplied.
- **Required delta:** establish one normalized transaction/account view inside the existing Pump parser boundary and make participant-index resolution, signer fallback, balance indexing and account membership consume that single view. A base64 transaction that contains the expected tracked wallet must not fail merely because `transaction.message.accountKeys` is absent as a dictionary.
- **Input contract:** preserve the existing `tx_result`, logs, source signature/slot and optional expected participant inputs accepted by `parse_pumpfun_observation()`.
- **Output contract:** preserve existing public parsed-event/failure models; normalized account keys and participant index must be deterministic for the same transaction regardless of supported RPC encoding.
- **Failure/safety:** if transaction decoding fails, account identity is contradictory, address-table resolution is insufficient for a required participant, or the expected wallet cannot be positively evidenced, remain a typed parse failure. Do not fall back to “first account means participant” when an explicit expected participant was requested.
- **Integration:** the listener and CALLGRAPH/StalkFun sinks must not need encoding-specific branches after this fix.
- **Verification:** use sanitized real transaction fixtures representing both supported encodings and prove identical participant/mint/direction facts; include an expected-wallet negative fixture.
- **Rollback:** reverting this seam restores the old fail-closed parser; no alternate permissive parser may remain active.
- **Pattern reference:** `src/degenscope_v2/call_graph/acquisition.py` — provider payload normalization into typed records before downstream interpretation; adapt the normalize-once principle without importing CALLGRAPH models into Pump.

### Change 2 — Close the Pump direct-flow fact contract, including token decimals

- **Current seam:** `_flow_facts_from_rpc()` computes `token_decimals` but omits it from its returned mapping, while BUY/SELL acceptance later explicitly requires it.
- **Required delta:** make the flow-fact producer return every field its own completeness/acceptance checks consume. Ensure raw token quantity, decimals, UI quantity, direction, participant, mint, SOL amount, event time and provenance remain mutually consistent.
- **Behavior:** a valid positive BUY delta or negative SELL delta with one evidenced participant mint and one evidenced decimal value must be eligible for the existing strict flow-completeness checks; contradictory/multiple unsupported mint/decimal states remain fail-closed.
- **Failure/safety:** do not weaken transaction-success checks, Pump program invocation checks, positive-delta direction checks, signature checks or expected-participant checks merely because current production has many failures.
- **Versioning:** if this changes the semantic parser contract, update the existing parser/schema version through the repository’s current versioning convention and keep old fixtures explicit.
- **Verification:** prove previously rejected valid BUY and SELL fixtures now parse; prove failed transaction, wrong participant, zero/opposite delta, missing decimals and unsupported layout still fail with precise reasons.
- **Pattern reference:** `src/degenscope_v2/pumpfun/models.py` — `PumpfunParsedEvent` / `PumpfunParseFailure` typed success-versus-failure boundary and `src/degenscope_v2/pumpfun/parser.py::_build_parse_failure` reason-coded fail-closed behavior.

### Change 3 — Make Pump parse failures diagnostically precise without increasing cardinality

- **Current seam:** thousands of distinct production failures collapsed into `buy_identity_or_positive_delta_unverified` / `sell_identity_or_positive_delta_unverified`, making participant-encoding defects indistinguishable from true balance-evidence failures.
- **Required delta:** preserve the existing typed `PumpfunParseFailure` surface but classify the internally distinguishable failure boundary that actually failed: transaction decode/account normalization, expected participant absent, mint ambiguity, token delta direction/size, decimals unavailable, SOL delta unavailable, transaction time unavailable, program not invoked or transaction failed.
- **Observability:** metrics/log labels must remain bounded categories, never signature, wallet, mint or endpoint credentials.
- **Persistence:** keep every existing parse-failure evidence path that is already durable; do not turn richer reasons into a reason to discard failures.
- **Verification:** every new/changed failure category must be reachable by a focused fixture and valid flows must not be counted as parser errors.
- **Pattern reference:** `src/degenscope_v2/call_graph/evidence_contract.py` — explicit freshness/reconstruction reason coding and `src/degenscope_v2/call_graph/acquisition.py::_failure_state` typed failure classification.

### Change 4 — Put critical Pump notifications under durable ownership before bounded queue scheduling

- **Current seam:** `PumpfunListener` owns bounded priority/normal `asyncio.Queue`s and records a coverage gap when `put_nowait()` fails, but the rejected notification has not first been durably admitted.
- **Required delta:** introduce the minimum additive durable work state required to recover critical tracked-wallet and retained-watch notifications by signature/provenance. The process-local priority/normal queues remain accelerators; they are no longer the only copy of critical work.
- **Persistence authority:** use `PersistenceStore` and the repository’s ordered migration system. If a new table is required, use the next free additive migration discovered at implementation time; do not embed schema creation in the listener.
- **Identity/idempotency:** the durable key must converge duplicate program and wallet observations of the same transaction in the same way `_PumpSignatureState` currently converges them. A wallet-upgrade observation must enrich the same signature work rather than create a second trade.
- **Lifecycle:** recover pending/expired work on listener/runtime startup and leave accepted work in a durable terminal/retry state on cancellation. Shutdown must not require draining an unbounded process-local queue.
- **Boundedness:** durable retention, claim batch size, retry attempts/backoff and in-process queue capacity must be bounded through existing config/persistence conventions.
- **Failure/safety:** inability to persist a critical notification is a source-readiness failure. Do not mark the StalkFun source ready while critical admission itself is unavailable.
- **Pattern reference:** `src/degenscope_v2/call_graph/pipeline.py::DurableStageCoordinator.publish` and its durable claim/lease/restart model; adapt the durability pattern within Pump ownership rather than reusing CALLGRAPH tables. Also inherit `src/degenscope_v2/persistence/store.py::transactional()` for multi-statement authority.

### Change 5 — Extend existing Pump cursor/catch-up logic to repair tracked-wallet gaps

- **Current seam:** retained-mint watches already persist StalkFun feed cursors and use `SolanaRPCClient.get_signatures_for_address()` to catch up across a cursor after reconnect/retention changes.
- **Required delta:** use the same cursor/signature recovery semantics for the tracked-wallet critical source whenever queue rejection, reconnect, timeout, process restart or another explicit coverage event can have created an observation gap.
- **Coverage semantics:** socket connection and subscription ACK prove liveness only. A gap becomes healthy only after recovery reaches the prior durable cursor/boundary or reaches a typed terminal outcome that remains visible as unavailable/gap.
- **Replay:** recovered signatures must enter the same normalized parser/persistence/StalkFun sink path as live signatures and must retain reconstruction/provenance semantics so historical replay cannot masquerade as a fresh live event.
- **Idempotency:** already completed signatures must not produce a second pre-arm or duplicate CALLGRAPH sink event.
- **Limits:** preserve existing catch-up page/concurrency configuration and extend it only through the same typed owner when the tracked-wallet lane requires a separate bound.
- **Pattern reference:** `src/degenscope_v2/pumpfun/listener.py` retained-watch catch-up path using `get_stalkfun_feed_cursor`, `upsert_stalkfun_feed_cursor` and `SolanaRPCClient.get_signatures_for_address()`.

### Change 6 — Remove provider credentials from Pump health/status serialization

- **Current seam:** `PumpfunListener.snapshot_health()` returns `_current_endpoint_uri` directly while `_sanitize_endpoint_uri()` already exists and is used by coverage-window/logging paths.
- **Required delta:** all Pump listener health/operator/status output must expose only sanitized endpoint identity. Audit direct callers/serializers of listener health and adjacent WSS health output for the same raw-URI leak.
- **Security behavior:** do not copy a credential into a remediation report, test snapshot, log, metric, exception or fixture. Tests must use synthetic endpoint secrets and assert absence of query/path credential material in serialized health.
- **Operational follow-up:** report that the provider credential should be rotated by the operator after the redaction fix if the prior raw health payload crossed a trust boundary; the coding agent must not print the credential while documenting this.
- **Pattern reference:** `src/degenscope_v2/pumpfun/listener.py::_sanitize_endpoint_uri` and `src/degenscope_v2/monitoring/rpc_client.py::redact_url` — reuse existing redaction behavior instead of adding a third sanitizer.

### Change 7 — Make Pump first-party API authentication route-scoped and capability-aware

- **Current seam:** `PumpApiClient.start()` globally attaches Bearer authentication whenever `api_token` is configured, so every public, optional-auth and authenticated route receives the same header.
- **Required delta:** retain one lifecycle-owned `httpx.AsyncClient`, one throttle and the existing retry policy, but choose authentication at the request/route contract rather than globally. The captured `/following-positions/alerts` request succeeded without Authorization and must not be broken by a stale global Bearer token.
- **Route behavior:** do not assume `/callout/leaderboard`, `/home-feed/new`, `/callout/top/{id}` or another endpoint are semantic substitutes. Existing typed acquisition methods keep their product meaning. If a route is unauthorized/unsupported, update its capability state and let the existing fallback/critical acquisition policy decide what can proceed.
- **Failure classification:** distinguish route unauthorized, route unsupported, rate-limited/transient unavailable, malformed response and per-subject not-found. A 404 on an otherwise verified `/in-memory-coin/{mint}` surface must not mark the whole host dead.
- **Retry:** deterministic 401/403/404 contract failures must not enter generic retry storms. Existing 429/5xx retry ownership remains authoritative.
- **Configuration:** keep secret material in the existing `api_token` owner. Do not create per-route tokens or duplicate clients unless current source already defines such a contract.
- **Observability:** route capability state is bounded by route key and failure class; never metric-label raw URL, token, mint or response body.
- **Pattern reference:** `src/degenscope_v2/pumpfun/api_client.py::PumpRequestMode` plus `src/degenscope_v2/call_graph/acquisition.py::_failure_state` and the existing CALLGRAPH `CapabilityRegistry` route-state model.

### Change 8 — Reserve live TokenAudit capacity without exceeding the existing total provider budget

- **Current seam:** `TokenAuditCoordinator` uses one acquisition semaphore and episode/historical work can collectively reserve all configured slots.
- **Required delta:** implement one bounded priority-aware scheduler/capacity owner around the existing acquisition path. It must protect a configurable/typed minimum capacity for fresh StalkFun episode acquisition while allowing live work to borrow otherwise-idle catch-up capacity and allowing catch-up to use all non-reserved/idle capacity when live demand is absent.
- **Hard invariant:** the sum of live and catch-up acquisitions may never exceed the existing total `max_concurrent_acquisitions` ceiling or the provider budgets beneath it.
- **Fairness:** historical obligations remain durable and must make progress when live demand subsides; a constant stream of optional catch-up may not consume the live floor; a short burst of live work may not permanently starve durable obligations.
- **Priority identity:** use the existing episode/source-lane inputs already passed through `schedule_for_episode` / `acquire_for_episode`; do not infer priority from mint format or alert name text.
- **Cancellation/restart:** scheduler state may be process-local only where durable obligation state remains authoritative; claimed obligations must retain current lease/retry recovery semantics.
- **Configuration:** place any new reserve/fairness setting beside the existing TokenAudit acquisition-capacity owner in typed non-secret config; validate reserve strictly below/equal to total capacity and preserve safe defaults.
- **Pattern reference:** `src/degenscope_v2/scopedex/token_audit_coordinator.py` existing `_acquisition_semaphore`, `_schedule_lock`, episode scheduling and durable obligation drain; preserve the single coordinator owner. For isolated work-lane allocation, follow `src/degenscope_v2/call_graph/pipeline.py::DurableStageCoordinator.start` rather than creating independent uncoordinated semaphores.

### Change 9 — Expose TokenAudit live-episode readiness separately from aggregate backlog health

- **Current seam:** `status_async()` computes global saturation from pending/claimed durable obligations and active acquisitions; StalkFun uses that aggregate state directly.
- **Required delta:** retain the current global backlog/backpressure status unchanged in meaning, and add a typed live-episode capacity/readiness view derived from scheduler capacity, worker lifecycle and required provider availability. Also expose historical/catch-up pressure separately where the existing status shape permits.
- **Consumer contract:** StalkFun may consume the live-episode readiness field/capability; system observability continues to display global saturation truthfully.
- **Failure behavior:** a down coordinator/worker, no available live reserve, or required provider unavailability is not ready. A large historical backlog by itself is not sufficient to mark the fresh lane unavailable when protected capacity and required providers remain usable.
- **Pattern reference:** `src/degenscope_v2/call_graph/runtime_operations.py::CallGraphLaneHealth` / `snapshot_health` — separate lane-level truth from aggregate runtime status; adapt the same operator-health principle to TokenAudit.

### Change 10 — Preserve existing Atlas 429 controls and make non-retryable/provider-contract failure handling explicit

- **Current seam:** Atlas already parses `Retry-After`, applies local and Redis-shared route cooldowns, adaptive spacing and sliding-window budgets; 422 responses are separately cached as invalid for a bounded interval.
- **Required delta:** do not replace this with another retry layer. Ensure TokenAudit interprets Atlas/GMGN typed failures according to their semantics, especially 422/non-retryable request or subject conditions versus 429/5xx/transient provider availability.
- **Evidence scope:** synchronous StalkFun acquisition should wait only for evidence that the current StalkFun policy actually requires. Optional Atlas expansion, longitudinal catch-up and research enrichment remain durable asynchronous obligations and must not consume the protected live floor unless they are required by the exact policy being evaluated.
- **Unknown behavior:** if required evidence remains unavailable after its bounded provider path, preserve policy unknown/fail-closed behavior. Do not substitute an empty holder graph or zero metrics and call the audit complete.
- **Diagnostics:** persist/emit only bounded request-contract metadata already safe in the architecture, such as route key, provider, failure class, adapter/schema version and whether historical cutoff was requested. Do not persist provider bodies or credentials merely to debug 422.
- **Pattern reference:** `src/degenscope_v2/atlas/client.py::_cooldown_route`, `_cache_invalid_response`, `_throttle` and `src/degenscope_v2/scopedex/token_audit_coordinator.py::_fetch_gmgn_bundle` fallback semantics.

### Change 11 — Remove CALLGRAPH relationship N+1 SQL while preserving exact relationship semantics

- **Current seam:** caller relationship projection obtains caller IDs/calls and then performs another `callgraph_calls` query inside each caller pair, bounded by `MAX_FUNDING_EDGES = 250`.
- **Required delta:** fetch the complete bounded cutoff-safe call overlap data needed for one projection in one or a small fixed number of database reads, index/group it in memory and derive pair overlap from that immutable snapshot.
- **Correctness:** preserve current caller pair ordering, evidence IDs, coverage/unknown semantics, relationship type, cutoff, window and maximum-edge behavior. The optimization must not turn missing evidence into independence or silently expand the evidence horizon.
- **Database:** inspect `EXPLAIN QUERY PLAN` against the actual final query and current indexes before adding an index. Add only an evidence-backed additive index required by the verified query plan.
- **Performance evidence:** compare database query count/latency for representative small and near-cap mints; the success criterion is elimination of per-pair DB round trips, not an arbitrary microbenchmark number.
- **Pattern reference:** `src/degenscope_v2/call_graph/relationships.py` wallet/trade projection paths that bulk-read bounded rows and perform combinations in memory; inherit their cutoff/boundedness behavior.

### Change 12 — Isolate CALLGRAPH outcomes from relationship projection backlog

- **Current seam:** `DurableStageCoordinator.start()` combines `outcomes` and `relationships` into one `projection_consumers` lane and allocates shared projection accelerators.
- **Required delta:** allocate independent consumer lanes/capacity for outcomes and relationships using the existing one `DurableStageCoordinator`. Preserve every durable stage event/work claim; change worker assignment, not event authority.
- **Live priority:** outcomes/fresh critical call progression must remain serviceable during a deliberately saturated relationship backlog. Relationship work remains durable and continues to make bounded progress.
- **Lifecycle:** preserve one coordinator start/stop/cancellation owner, lease recovery, retry/dead-letter and queue-capacity accounting.
- **Observability:** lane health must expose separate queue depth/oldest age/success/error for the two consumers through existing health facilities where available.
- **Pattern reference:** `src/degenscope_v2/call_graph/pipeline.py::DurableStageCoordinator.start` already isolates `features`, `signals`, `alerts`, downstream consumers and AI lanes; extend that lane-allocation pattern to `outcomes` versus `relationships`.

### Change 13 — Repair CALLGRAPH projection conflict semantics at the producing projections

- **Current seam:** `_append_projection_in_transaction()` intentionally detects a divergent payload under the same projection primary key. Production logged thousands of these conflicts; suppressing the warning would hide real identity/revision ambiguity.
- **Required delta:** identify the actual high-conflict projection tables from existing metrics/log fixtures/current store data and classify each affected producer as one of: immutable revision/event projection, mutable/latest-state projection, or exact idempotent duplicate. Fix that producer’s primary/revision/update semantics accordingly.
- **Immutable rule:** distinct semantic revisions may not reuse an immutable primary key. Their identity must include the existing revision/materiality/cutoff source required by that projection’s contract.
- **Latest-state rule:** a projection intended to represent current state must use the repository’s explicit monotonic revision/cutoff-aware update pattern rather than relying on `INSERT OR IGNORE` divergence.
- **Duplicate rule:** an exact replay is a cheap idempotent duplicate and must not become a conflict.
- **Safety:** keep `_append_projection_in_transaction()` conflict detection as the fallback guard. Do not globally add fields to `_EPHEMERAL_TIMESTAMP_COLUMNS` merely to reduce warning volume unless the field is provably non-semantic by the owning projection contract.
- **Verification:** focused tests must cover replay duplicate, legitimate revision/update and illegitimate divergent collision for each changed producer; a representative replay/soak must show the repaired sources no longer generate the prior conflict class.
- **Pattern reference:** `src/degenscope_v2/call_graph/repository.py::_append_projection_in_transaction` existing CALLS/COMMENTS revision assignment and projection conflict guard; use existing revision-aware repository conventions rather than ad hoc replacement SQL.

### Change 14 — Add a StalkFun-specific CALLGRAPH live readiness capability

- **Current seam:** `StalkFunCoordinator._refresh_dependency_readiness()` treats CALLGRAPH aggregate `health.status == "healthy"` plus schema readiness as the dependency gate.
- **Required delta:** expose a typed CALLGRAPH readiness/capability specifically for the StalkFun critical path. It must reflect the exact dependencies StalkFun consumes: schema/persistence availability, critical callout ingestion capability, critical/live queue availability/freshness, canonical callout persistence progress and any required live acquisition capability.
- **Non-dependencies:** historical relationship/research backlog, optional AI research or another unrelated lane may degrade global CALLGRAPH health without automatically making the StalkFun critical path unavailable.
- **Fail-closed conditions:** critical callout worker absent/stopped, schema unavailable, critical queue at a hard rejection state, current route capability unable to acquire canonical callouts, or unresolved critical persistence failures must make this capability not ready.
- **Operator truth:** aggregate `CallGraphHealth.status` remains unchanged in meaning and may remain degraded while the StalkFun-specific capability is ready.
- **Pattern reference:** `src/degenscope_v2/call_graph/runtime_operations.py::CallGraphLaneHealth`, `capabilities()` and `snapshot_health()` — existing typed lane/capability owner; add the strategy-specific projection there or in the existing closest operations owner rather than deriving it ad hoc inside StalkFun.

### Change 15 — Consume exact live dependency readiness in StalkFun while preserving capital/operator separation

- **Current seam:** `_refresh_dependency_readiness()` already refreshes TokenAudit and CALLGRAPH status; `_entry_prerequisites_ready()` owns capital readiness; `snapshot_status()` already exposes operator surface separately.
- **Required delta:** replace aggregate TokenAudit/CALLGRAPH checks with their exact live readiness capabilities. Keep Pump listener ACK/coverage, wallet binding, private RPC, fresh blockhash, global trading gate, recovery barrier, outcomes dependency, exit supervision and unresolved-claim/backlog gates intact.
- **Pump source readiness:** use the repaired listener’s acknowledged subscription plus critical-coverage/durable-admission state. A connected socket with an unrepaired tracked-wallet gap is not a ready source.
- **Operator readiness:** continue to report AlertWorker/alert-sink readiness independently. Add/derive a complete operational state only if the existing `StalkFunRuntimeStatus`/observability owner can represent it without changing capital semantics.
- **No regression:** do not put `_alert_worker_ready` into `_entry_prerequisites_ready()` solely because this task validates Telegram. The prior runtime-closure contract intentionally separated the two.
- **Reason codes:** operator/status output must identify which live prerequisite is blocking without exposing secrets or high-cardinality identifiers.
- **Pattern reference:** `src/degenscope_v2/stalkfun/coordinator.py::_refresh_dependency_readiness`, `_entry_prerequisites_ready`, `snapshot_status` and the preserve-not-redesign operator/capital readiness contract in `Resources-tracked/prompts/stalkfun_quantified_coderabbit_runtime_closure_implementation.md`.

### Change 16 — Align WSS startup validation with actual endpoint/fallback capabilities

- **Current seam:** `validate_wss_endpoints()` requires a bounded `getSlot` response and optional `logsSubscribe` ACK per endpoint and logs the endpoint unhealthy on any timeout/error; Pump listener separately owns real connection/subscription ACK/liveness and endpoint rotation.
- **Required delta:** keep startup validation bounded and fail-closed per endpoint, but make the returned/observed state explicit enough that one failed endpoint does not imply the entire configured fallback set is unavailable when another endpoint is healthy. Align the validation commitment/program-subscription contract with the actual Pump listener requirement.
- **No false healthy:** a later successful Pump connection does not retroactively make a genuinely failed startup probe “healthy”; instead status should distinguish endpoint probe failure from active selected-endpoint readiness/fallback availability.
- **Redaction:** continue using `redact_url()` for every startup validation failure.
- **Pattern reference:** `src/degenscope_v2/monitoring/rpc_client.py::validate_wss_endpoints` for bounded per-endpoint probes and `src/degenscope_v2/pumpfun/listener.py` subscription ACK/endpoint rotation for active-lifecycle readiness.

### Change 17 — Make health/observability explain live-path readiness without hiding global degradation

- **Current seam:** latest `main` already refreshes StalkFun readiness before system/trading readiness serialization. Existing components expose separate CALLGRAPH, Pump, TokenAudit and StalkFun status, but the blocking relationship between them is not sufficiently lane-specific.
- **Required delta:** surface the new critical Pump coverage/admission state, TokenAudit live capacity, CALLGRAPH StalkFun live capability and StalkFun operator/capital/operational readiness through the existing observability owner. Preserve global backlog/aggregate health alongside them.
- **HTTP semantics:** do not force `/health` to 200. Existing health/readiness status must remain non-ready when a mandatory safety/live prerequisite truly fails. Background/research degradation must be reported truthfully without being misclassified as a failure of a still-serviceable live StalkFun lane.
- **Metrics:** add bounded counters/gauges for critical Pump durable pending/retry/gap recovery, TokenAudit live capacity waits/rejections, separate CALLGRAPH outcome/relationship queue age/depth, StalkFun dependency blocking category and projection conflicts after classification.
- **Cardinality:** no wallet, mint, signature, endpoint URL, API token, candidate ID or Telegram chat ID as metric labels.
- **Pattern reference:** `src/degenscope_v2/web/routes/observability.py` current readiness projection, `src/degenscope_v2/call_graph/runtime_operations.py` lane health and `src/degenscope_v2/shared/runtime_metrics.py` low-cardinality metric owner.

### Change 18 — Preserve the shared Telegram delivery owner and close the StalkFun alert path by integration, not parallel infrastructure

- **Current seam:** supplied runtime evidence showed the shared AlertWorker starting and ordinary Telegram sends succeeding; StalkFun had no fresh durable arm/decision to deliver. `StalkFunCoordinator` already receives `alert_sink` and `AlertWorkerPort` and exposes operator-surface readiness.
- **Required delta:** do not redesign Telegram transport. Ensure the repaired StalkFun decision/no-trade alert producer reaches its existing durable/shared alert path exactly once when all product conditions are met, and that operator readiness reports the delivery dependency honestly.
- **Idempotency:** replay/restart of the same Pump signature/canonical call/decision must not create duplicate StalkFun Telegram sends.
- **Failure:** if Telegram is unavailable after a valid decision, preserve existing shared retry/dead-letter semantics and operator degradation; do not retroactively invalidate the canonical StalkFun decision or create an alternate network sender.
- **Acceptance:** prove one fully backed fresh episode reaches the shared Telegram delivery record; also prove a valid episode can remain capital-safe while operator surface is unavailable according to the already-established readiness split.
- **Pattern reference:** `src/degenscope_v2/alerting/worker.py` + `alert_router.py` shared delivery lifecycle and `src/degenscope_v2/stalkfun/coordinator.py` existing alert sink/operator readiness integration.

---

## 8) Configuration, Persistence, Lifecycle and Rollback Contract

- Reuse the existing configuration owners. Any new Pump durable-inbox bounds belong with the current Pump listener/source settings; any new TokenAudit live-reserve/fairness setting belongs with the current acquisition-capacity owner; any CALLGRAPH lane allocation setting belongs with the existing CALLGRAPH pipeline/runtime configuration if current worker counts are configurable. Do not create environment-only shadow defaults.
- All new numeric capacity/timeout/retention settings must have typed positive/bounded validation and relationships that cannot permit live reserve to exceed total capacity.
- New durable Pump state, if required, must use the next free ordered migration at implementation time, support clean schema and upgrade-from-current schema, and be included in existing schema/integrity/retention ownership. Do not create tables from feature code.
- Durable work must be idempotent across duplicate WSS frames, program+wallet convergence, process restart, reconnect and replay.
- SQLite remains authoritative. Redis may continue to coordinate shared provider budgets/cooldowns but may not be the sole copy of a critical Pump signature, StalkFun arm/decision or TokenAudit obligation.
- Startup must recover durable Pump work/cursors before declaring the critical source ready. Shutdown must cancel/await new worker tasks through the existing application lifecycle and leave claims recoverable.
- Rollback must be possible through the existing subsystem enablement/readiness gates without deleting durable evidence. A rollback of live reserve or CALLGRAPH lane isolation must not require deleting historical obligations or projections.
- Security rollback does not mean re-exposing endpoint URIs; endpoint sanitization is a permanent safety correction.
- Do not change StalkFun strategy economics, automatic wallet ownership, exact capital allocation or exit policy as part of this reliability task.

---

## 9) Runtime-Closure-First Implementation Order

Follow this order so later changes are validated against a working upstream contract rather than compensating for a broken source:

1. Re-open every named path/symbol against current `main` and complete the Mandatory Claim Verification Gate before any source edit.
2. Repair Pump transaction normalization and flow-fact completeness, then independently re-read the entire BUY/SELL acceptance path through the StalkFun sink.
3. Add durable critical Pump admission and tracked-wallet gap replay, then close startup/reconnect/duplicate/coverage semantics.
4. Close Pump endpoint redaction and Pump API route-scoped authentication/failure-capability handling.
5. Implement TokenAudit priority-aware capacity and separate live readiness; preserve Atlas/GMGN provider controls and policy-required evidence semantics.
6. Remove CALLGRAPH relationship N+1 queries and split outcome/relationship worker lanes.
7. Classify and repair actual projection-conflict producers without weakening repository conflict detection.
8. Add the CALLGRAPH StalkFun-specific live capability and consume exact Pump/TokenAudit/CALLGRAPH dependency readiness in StalkFun.
9. Align WSS validation/observability and verify that global degradation versus live-path readiness is represented truthfully.
10. Re-read the complete production chain from Pump reader to shared Telegram delivery and confirm no write-only, orphaned, duplicated or unreachable seam exists.
11. Only after runtime closure is established, add/adjust focused tests and execute the verification plan below.

Do not “fix” a downstream readiness symptom by weakening an upstream evidence/safety requirement. Each layer must become correctly serviceable on its own contract.

---

## 10) Verification Plan

### 10.1 Pump parser equivalence and negative guarantees

- Replay sanitized structured and base64 representations of equivalent valid Pump BUY and SELL transactions and prove they produce the same participant, mint, token raw amount, decimals, direction, SOL amount and event-time semantics.
- Prove an explicit tracked-wallet participant present in a base64 transaction is recognized through normalized account identity.
- Prove wrong participant, failed transaction, Pump program not invoked, zero/opposite delta, ambiguous mint, missing/contradictory decimals and unavailable required timing remain typed failures.
- Prove accepted BUY/SELL output contains every field required by downstream flow completeness and StalkFun pre-arm logic.

### 10.2 Pump durability, replay and pressure

- Exercise a deliberately tiny in-process queue with sustained notifications and prove no admitted tracked-wallet critical signature is lost: durable pending/retry/completed counts reconcile with observed unique critical signatures.
- Force queue rejection/restart/reconnect after a known cursor and prove `getSignaturesForAddress` recovery crosses the gap and re-enters the normal parser path exactly once.
- Prove coverage remains gap/degraded during unresolved recovery and becomes healthy only after reconciliation criteria are met.
- Prove program+wallet duplicate observations converge to one signature state/pre-arm.
- Restart with pending durable Pump work and prove it is recovered without fabricating freshness.

### 10.3 Security and Pump API capability

- Serialize Pump listener health with synthetic credential-bearing WSS URLs and prove no credential/query/path secret appears.
- Exercise the current public `/following-positions/alerts` contract without inherited Bearer authentication and prove existing response normalization still works.
- Exercise unauthorized/unsupported/rate-limited/subject-not-found route outcomes through typed acquisition capability state and prove deterministic failures do not retry indefinitely.
- Prove `/in-memory-coin/{mint}` subject 404 does not by itself mark the verified route/host globally unavailable.
- Prove no raw response body or secret token is added to logs/metrics.

### 10.4 TokenAudit capacity and provider behavior

- Seed more than the global saturation threshold of historical obligations, occupy catch-up capacity and then submit a fresh StalkFun episode; prove protected live capacity admits it without exceeding total configured concurrency.
- Prove unused live reserve is borrowable according to the implemented fairness policy and historical work resumes/makes progress when live demand is absent.
- Prove global backlog may remain `saturated` while live-episode readiness is `ready` only when worker/provider/capacity conditions actually permit it.
- Prove required Atlas/GMGN evidence unavailable causes policy unknown/fail-closed behavior, while optional asynchronous enrichment cannot consume the protected live floor.
- Re-exercise Atlas 429 and 422 typed handling and prove existing cooldown/caching semantics remain authoritative rather than being duplicated.

### 10.5 CALLGRAPH relationship, lane and projection behavior

- Instrument/measure relationship projection DB reads for a representative near-cap mint and prove caller-pair derivation no longer performs one query per pair.
- Prove optimized relationship output is semantically identical to the pre-change implementation for the same cutoff-safe fixture.
- Saturate the relationship work queue while submitting outcome/fresh critical work and prove the isolated outcome lane continues within its configured bounded worker capacity.
- Verify restart/lease recovery for both isolated lanes and no loss of durable stage work.
- Reproduce each repaired projection conflict class: exact duplicate is idempotent; legitimate revision/latest-state change follows the owning revision/update contract; illegitimate divergent immutable collision remains visible as a conflict.

### 10.6 StalkFun readiness and end-to-end behavior

- With historical TokenAudit and relationship backlog intentionally degraded, prove StalkFun can report its live Pump/TokenAudit/CALLGRAPH path ready only when exact live capabilities are genuinely ready; aggregate components may still report degraded.
- Break each live dependency independently and prove the StalkFun status identifies the correct blocking category without changing unrelated readiness.
- Prove AlertWorker/operator surface down does not silently become a new capital prerequisite, consistent with the prior runtime-closure contract; operator/operational status must still show the outage.
- Preserve all existing wallet, private-RPC, fresh-blockhash, recovery, execution-claim, missing-decision and exit-supervision readiness tests.

### 10.7 Full vertical slice acceptance

Using a real sanitized fixture/replay path that exercises production code rather than manually inserting final rows, prove the following sequence is durably observable: tracked-wallet Pump BUY; verified parsed direct-flow event; persisted StalkFun pre-arm; critical CALLGRAPH callout request; canonical CALLGRAPH callout persistence; policy-required TokenAudit acquisition through live capacity; persisted StalkFun arm/decision; durable StalkFun alert event; exactly-once shared Telegram delivery record when delivery is enabled for the test environment.

Also prove the negative cases: no canonical callout means no fabricated decision; missing required audit evidence remains fail-closed; duplicate Pump signature/replay does not duplicate decision or Telegram delivery; Telegram failure uses the existing shared retry/dead-letter path rather than a second sender.

### 10.8 Repository verification gates

After focused runtime tests pass, run and report the repository-standard Poetry checks applicable to the final changed surface: focused pytest selectors for Pump/StalkFun/TokenAudit/CALLGRAPH/observability, `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`. Run migration/schema integrity and any existing replay/spike wrappers relevant to changed durable/protocol seams. Distinguish newly introduced failures from unrelated pre-existing failures; do not claim unrun checks.

---

## 11) Acceptance Evidence Contract

The task is not complete until the implementation report proves every item below with final paths/symbols and actual command/runtime evidence:

1. **Parser correctness:** valid supported base64 and structured BUY/SELL transactions converge on the same verified flow facts; `token_decimals` and expected-participant identity are no longer self-contradictory contracts.
2. **Parser strictness:** unsupported/failed/ambiguous flows remain reason-coded failures; no safety gate was weakened to raise parse success rate.
3. **Critical durability:** tracked-wallet/retained critical notification identity is recoverable before process-local queue loss can erase it.
4. **Gap repair:** reconnect/queue/restart gaps remain visible until cursor/signature recovery completes; replay is idempotent.
5. **Security:** no raw provider credential appears in Pump health/status/log artifacts changed by this task.
6. **Pump API:** one client remains the owner; route-scoped authentication and typed capability failure prevent stale Bearer poisoning and retry storms without semantic route substitution.
7. **TokenAudit:** global backlog truth remains visible; a protected live lane exists under the same total concurrency ceiling; historical work is not discarded and makes bounded progress.
8. **Provider semantics:** Atlas’s existing 429 controls remain intact; 422/non-retryable and GMGN unavailability remain explicit; required evidence is never replaced with empty-success.
9. **Relationship performance:** per-pair database reads are removed without changing relationship meaning/cutoff/evidence.
10. **CALLGRAPH scheduling:** relationship backlog cannot consume the outcome lane’s entire worker capacity; durable claims/retry/restart remain correct.
11. **Projection integrity:** conflict-producing sources now obey their actual immutable/revision/latest-state contract; repository-wide conflict detection remains enabled.
12. **Live readiness:** StalkFun consumes exact Pump/TokenAudit/CALLGRAPH live capability rather than aggregate global green/red status.
13. **Operator/capital separation:** prior StalkFun trade-readiness semantics remain intact; operator outage is visible without silently changing capital eligibility.
14. **WSS truth:** endpoint probe failures, fallback availability and active subscription readiness are distinguishable and credentials remain redacted.
15. **Telegram architecture:** exactly one existing shared AlertWorker/router/client network path remains; no second StalkFun sender exists.
16. **Vertical slice:** a fresh tracked-wallet BUY can reach a persisted StalkFun decision and exactly-once Telegram delivery record under enabled test delivery, while negative/fail-closed paths remain intact.
17. **Residual PumpSwap boundary:** the completion report must explicitly state whether an authoritative pre-existing PumpSwap BUY/SELL contract was found during mandatory verification. If none exists, PumpSwap trade parsing remains unsupported/fail-closed and is not claimed as solved.
18. **Resolved Groq boundary:** no regression of the already-landed model configuration fix.

A green `/health` or one Telegram message by itself is not acceptance evidence.

---

## 12) Deliverables

1. Production changes in the existing owning modules implementing all applicable `SF-E2E-01` through `SF-E2E-16` findings.
2. The next-free additive migration and `PersistenceStore` methods only if required for critical Pump durable admission; otherwise no speculative schema churn.
3. Typed non-secret configuration for any new bounded live-reserve, durable-work or lane-allocation control required by the final design, placed in the existing configuration owner and tracked YAML.
4. Focused parser, queue-pressure, replay/restart, capacity/fairness, relationship-equivalence, stage-lane, projection-conflict, readiness and full vertical-slice tests in existing test ownership areas.
5. Low-cardinality observability additions proving critical admission/recovery, live-capacity state and separated CALLGRAPH lane health without credentials/high-cardinality labels.
6. Any required ownership/discrepancy documentation update only if current `main` materially contradicts this prompt or the implementation changes an accepted architecture boundary.
7. Final completion report mapping every `SF-E2E-*` row to changed path/symbol, behavior delta, verification evidence, rollback/disable behavior and final verdict.

---

## 13) Requirement Traceability

| Requirement | Finding IDs | Primary producer | Primary consumer / operator surface | Evidence required |
| --- | --- | --- | --- | --- |
| Encoding-independent Pump trade facts | `01`, `02`, `03` | `pumpfun/parser.py` | Pump listener, CALLGRAPH Pump sink, StalkFun pre-arm | valid/negative fixture replay |
| Durable critical Pump admission/replay | `03` | `pumpfun/listener.py` + persistence owner | StalkFun source/readiness | pressure + restart + gap recovery |
| Endpoint redaction | `04` | Pump/WSS health serializers | observability | synthetic-secret redaction test |
| Pump API route/auth capability | `05`, `06` | `pumpfun/api_client.py` | CALLGRAPH acquisition / TokenAudit | route failure/auth matrix |
| Live TokenAudit capacity | `07`, `08`, `09` | TokenAudit coordinator | StalkFun audit/readiness | saturated-backlog live-admission test |
| Provider failure truth | `09` | Atlas/GMGN clients + TokenAudit | policy evaluation | 429/422/unavailable tests |
| Relationship query efficiency | `10` | CALLGRAPH relationships | features/research | semantic equivalence + query-count evidence |
| Projection lane isolation | `11` | `DurableStageCoordinator` | outcomes/relationships | saturated-lane concurrency test |
| Projection identity/revision integrity | `12` | actual projection producers + repository | CALLGRAPH store/health | duplicate/revision/conflict tests |
| StalkFun CALLGRAPH capability | `13` | CALLGRAPH operations/runtime | StalkFun coordinator | aggregate-degraded/live-ready matrix |
| StalkFun dependency readiness | `08`, `13`, `14` | Pump/TokenAudit/CALLGRAPH capabilities | StalkFun status/execution gate | dependency-break matrix |
| WSS capability truth | `15` | `validate_wss_endpoints`, listener | startup/observability | endpoint/fallback tests |
| Existing Telegram vertical slice | `16` | StalkFun alert producer | shared AlertWorker/router/client | exactly-once delivery test |
| PumpSwap residual boundary | `17` | none without authoritative contract | coverage reporting | explicit completion residual |
| Groq already resolved | `18` | existing config | CALLGRAPH/event intelligence | no-regression check only |

---

## 14) Mandatory Claim Verification Gate — Execute Before Writing a Single Line of Code

This is a closed implementation contract, but it is not permission to edit stale symbols blindly. Before writing or changing any code, re-open every pertinent path and symbol named in this prompt against the current `main` checkout.

Confirm that the module names, class/function signatures, configuration owners, table/projection identities, lifecycle relationships, producer/consumer wiring and readiness surfaces referenced above are still accurate. Confirm that each required behavior is not already implemented by a commit newer than the authoring baseline. Follow the actual hot path far enough to validate ordering and reachability, especially for Pump notification admission, TokenAudit acquisition scheduling, CALLGRAPH worker assignment and StalkFun readiness.

For any claim that came from the supplied runtime log or HAR and materially affects implementation, verify that current source still contains the corresponding implementation seam. You are not required to reproduce the historical incident when the current source defect is directly present. Conversely, do not promote an old log/HAR observation into a new provider/protocol implementation if current source or an authoritative repo artifact does not close the contract.

If any claim in this prompt disagrees with current code, **stop before editing the affected seam** and report:

- **Prompt claim:** the exact statement/findings row that no longer matches.
- **Observed code reality:** current path, symbol/signature and behavior.
- **Impact:** whether the discrepancy makes the requested fix already complete, changes the implementation boundary, or blocks a decision-complete implementation.
- **Proposed adjustment:** the smallest architecture-consistent change to this task, or the exact uncertainty that must be resolved before implementation.

Flag all such discrepancies/uncertainties before proceeding with implementation. Update the repository’s existing discrepancy/ownership artifacts when the mismatch affects downstream contracts.

In particular, do not write a PumpSwap BUY/SELL parser unless an already-existing authoritative DegenScope artifact or current production seam proves the exact transaction/instruction contract; the supplied HAR proves program presence but not a trade layout. Do not reintroduce AlertWorker as a StalkFun capital prerequisite; the prior runtime-closure contract explicitly separated operator readiness. Do not add a second Atlas 429 backoff layer; current source already owns that behavior. Do not suppress CALLGRAPH conflict warnings globally; determine and fix the producer identity/revision contract.

Only after this verification gate is complete and all blocking discrepancies are resolved or explicitly reported may implementation begin.