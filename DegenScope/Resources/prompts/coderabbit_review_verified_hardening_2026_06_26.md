# Task Prompt - Verified CodeRabbit Production Hardening Triage and Remediation

## 1) Task Metadata

- **Task ID:** `degenscope-coderabbit-verified-production-hardening-2026-06-26`
- **Target range:** investigate the live state derived from `2bfa1cf6a2dc0c4054020179937c976e015f2fce` through the active `HEAD`.
- **Historical reference:** `fbf8c1d84ad97e411d1ca60ab6244ede379aeaf5` is an older transactional-foundation ancestor, not the direct parent of `2bfa1cf`. Use it only to distinguish established persistence conventions from later changes.
- **Authority:** `Tracked_Resources/modern_degenscope_prd.md` is authoritative when it conflicts with design commentary. Read `Tracked_Resources/modern_degenscope_technical_design.md` in full as the implementation map.
- **Scope:** production correctness, auditability, fail-closed execution, and replay-safe persistence only. Tests and prompt artifacts are supporting evidence, not the reason to make a change.
- **Delivery mode:** verdict-first investigation, narrowly scoped implementation only for re-confirmed defects, focused regression tests, migration safety review, and full repository validation.
- **Current-worktree warning:** inspect `git status`, `git diff`, and relevant commits before acting. A preliminary review pass may have left uncommitted prompt, spike, or source edits. Do not assume those edits are correct, do not silently discard them, and do not build on them until they are reconciled with live code and this prompt.

## 2) Objective and Product Context

Modern DegenScope is a Telegram-first evidence and controlled-execution system. Its Tier 1 Solana fast lane preserves Bags and adds direct Pump.fun and PumpSwap handling; Tier 2 remains intelligence and external-action only. SQLite is the v1 authoritative store, and raw evidence, opportunity decisions, runner outcomes, candidate transitions, and calibration results must remain replayable and auditable.

This task is not a request to accept every automated-review comment. It is a request to verify each comment against the live implementation, its producers and consumers, existing tests, the canonical PRD, and the technical design. A correction is justified only where the live contract can actually lose audit history, misclassify a route or event, bypass a safety boundary, strand recovery, corrupt a report, or misstate measured evidence.

Preserve these non-negotiable boundaries:

- Pump.fun and PumpSwap are direct Solana routes behind the existing ScopeTrade approval, readiness, safety, and wallet controls.
- Tier 2 must not gain internal execution.
- A decision record is not a fill; a simulated or failed attempt is not a confirmed execution.
- Unknown, stale, missing, or unsupported evidence must not become a favorable state.
- Direct ingestion must stay independent of optional Pump API enrichment and calibration work.
- Migrations are append-only rollout artifacts. Do not edit the checksum of an already applied migration to change deployed behavior.

## 3) Required Preflight Investigation

Before writing production code, perform all of the following and record any contradiction:

1. Verify Git ancestry for `fbf8c1d`, `2bfa1cf`, and `HEAD`; inspect the current diff and attribute each implicated line with Git history where useful.
2. Read the full canonical PRD and technical design, then the relevant profitability, Pump, SQLite, entity-graph, and coverage prompts in `Resources/prompts/modern_degenscope_prompt_pack/`.
3. Re-open every file and function named in the findings matrix. Trace direct callers, persistence writers, readers, reporting queries, and focused tests before deciding whether a finding still exists.
4. Run the current focused regression baseline before changing behavior. The earlier investigation observed 87 passing tests across the Pump listener/trader, calibration, profitability, entity graph, persistence, position lifecycle, and coverage benchmark suites; re-establish this from the live checkout rather than trusting the number.
5. For Pump migration parsing, perform a fresh, bounded web/reference review before changing a protocol rule. Use official Pump documentation or the pinned local reference material only to verify the migration wrapper program, event layout, length, and any discriminator. Save sanitized evidence under the established `playground/` convention. Do not invent a discriminator from synthetic fixtures.
6. Keep the worktree clean of unrelated formatting, markdown-only churn, and broad refactors. Preserve user changes.

## 4) Investigation Findings Matrix

The following is a handoff hypothesis matrix, not authority. Re-confirm every row against current code before implementation. “Proposed” means a change may be appropriate after that confirmation; it does not authorize a blind patch.

| ID | Finding and current evidence | Proposed verdict | Proposed investigation and delivery | Pattern reference |
|---|---|---|---|---|
| 1 | `runner_outcomes` in migration 005 references both opportunities and runner definitions with cascading deletes. The PRD requires retained alerts, trade results, positions, and schema metadata until explicit archival. | Real data-integrity risk. | Propose a new forward migration that preserves runner outcomes when either authoritative parent is deleted. Verify all current deletion paths and choose restrictive semantics that do not make ordinary inserts or archival impossible. | `src/degenscope_v2/persistence/migrations/005_bags_runner_truth_ledger.sql:134-163`; `src/degenscope_v2/persistence/sqlite.py:131-188`; `Resources/prompts/modern_degenscope_prompt_pack/10b_bags_runner_capture_and_execution_truth_ledger.md`. |
| 2 | `PumpIntelligenceWorker.process_sample_batch` records missing creator follower fields as `creator_follower_features_disabled` even though the feature is enabled. | Real telemetry classification defect. | Propose a source-field-missing reason that distinguishes enabled-but-unavailable API fields from a disabled feature. Preserve the current explicit unavailable capability state and missing-field details. | `src/degenscope_v2/pumpfun/worker.py:123-152`; `src/degenscope_v2/pumpfun/repository.py` route-health persistence. |
| 3 | Listener persistence normalizes a parse failure to the `parse_failure` event family, but post-persistence listener health, metrics, and logs use the parser's original family. | Likely telemetry-coherence defect. | Propose one normalized family for all post-parse event-level telemetry while retaining the parser's attempted family in raw payload and reason evidence. Confirm expected parse-failure reporting in tests and downstream dashboards. | `src/degenscope_v2/pumpfun/listener.py:537-603, 647-751`; `src/degenscope_v2/pumpfun/models.py:59-85`. |
| 4 | Coordinator strategy execution persists Pump opportunities using Bags inclusion rule/version; discovery already chooses a Pump rule by actual platform. Live Telegram manual paths contain analogous Bags-labelled calls. | Real route-classification defect. | Propose one narrow platform-to-inclusion-rule resolver and pass its result through strategy and manual execution persistence. Ensure dry-run records preserve the underlying route classification, and do not rename broad APIs merely for terminology. | `src/degenscope_v2/trading/coordinator.py:1289-1405, 2684-2732, 5038-5138, 5856-5943`; `src/degenscope_v2/telegram/trade_executor.py`; `Resources/prompts/modern_degenscope_prompt_pack/13_pumpfun_curve_migration_lifecycle_and_scopetrade_adapter.md`. |
| 5 | Alert result persistence reads only `created_at`, while Redis-delivered event payloads may carry `timestamp`. | Real measurement-completeness defect. | Propose a timestamp fallback that preserves the existing parser and treats neither field as a fabricated time. Verify both database-polled and Redis-shaped alerts produce a valid latency sample when a valid timestamp is available. | `src/degenscope_v2/alerting/alert_router.py:1013-1090`; `tests/test_event_driven_transition.py:81-119`; `src/degenscope_v2/analysis/coverage_latency_benchmark.py:14-35`. |
| 6 | Scalping restoration converts any non-empty persisted value to true, including string false. | Real restart-state defect. | Propose a strict persisted-boolean coercion boundary that accepts actual booleans and recognised serialized forms, rejects ambiguous values, and avoids altering peak restoration behavior. | `src/degenscope_v2/trading/strategies/scalping.py:665-704`; `src/degenscope_v2/persistence/models.py` lifecycle JSON fields; `tests/test_position_lifecycle_durable.py`. |
| 7 | Pump signature cache insertion happens only after persistence, which correctly avoids data loss after a write failure, but no early read suppresses already cached duplicate notifications before RPC enrichment. | Real efficiency and side-effect defect, with an important existing safety constraint. | Propose a read-only cache check before delay/RPC/enrichment, keep cache insertion after successful persistence, and share expiry/pruning logic. Do not move insertion before persistence. | `src/degenscope_v2/pumpfun/listener.py:265-291, 457-603`; prior listener persistence ordering and `tests/monitoring/test_pumpfun_fast_lane.py`. |
| 8 | `CapitalAllocationDecision.to_opportunity_decision` maps `manual_override_required` to eligible or downsized even though its presentation guidance labels it blocked pending explicit operator confirmation. | Real ledger-projection defect. | Propose a blocked generic opportunity projection until a separately audited override exists. Preserve the original capital decision status and manual override record in context. | `src/degenscope_v2/contracts/profitability.py:394-408`; `src/degenscope_v2/trading/capital_policy.py:51-112`; `src/degenscope_v2/trading/coordinator.py:4725-4773`; prompt pack 10c. |
| 9 | Calibration facts filter decisions by policy but compute outcome completeness over every outcome row. | Real rollout-gating defect. | Propose filtering outcomes through primary signal IDs belonging to the current policy decision slice. Confirm whether route-health is intentionally global before narrowing it. | `src/degenscope_v2/pumpfun/calibration.py:308-393`; `src/degenscope_v2/pumpfun/candidate_service.py:54-127`; `src/degenscope_v2/pumpfun/outcomes.py:13-37`. |
| 10 | Provider config names Pump discovery/enrichment route families but not Pump curve or PumpSwap execution families. No current production caller instantiates or consumes the provider-budget registry for Pump trade execution. | Needs deeper investigation, not a config-only patch. | Determine whether the missing names cause live behavior today. If the registry is not wired into execution, adding entries alone is inert and may create false assurance. Any runtime integration must be separately justified, configuration-backed, and preserve existing router/trader safety. | `config/config.yaml:110-280`; `src/degenscope_v2/contracts/provider.py:651-827`; `src/degenscope_v2/pumpfun/trader.py`; `src/degenscope_v2/trading/coordinator.py:4403-4413`. |
| 11 | PumpSwap wraps `MeteoraTradeResult` with `reason_code=None`, but the current Meteora result contract has no reason-code field and its error is retained. | False positive on current contract. | Do not manufacture or parse a reason code from free-form errors. Revisit only if the Meteora backend gains a typed reason-code field; then propagate it unchanged. | `src/degenscope_v2/pumpfun/trader.py:205-232, 287-321`; `src/degenscope_v2/trading/meteora_damm_v2_trader.py:164-174`. |
| 12 | Entity graph child tables have materialization IDs but no foreign keys to the materialization summary. Repository writes are transactional and parent-first, yet schema does not prevent malformed/manual orphan writes or parent deletion. | Real integrity hardening opportunity. | Propose parent foreign keys with restrictive deletion semantics for nodes, edges, evidence, feature snapshots, and cohorts. For existing databases, use a compatible migration path that accounts for schema application order and verifies existing orphan counts before rebuild. Do not silently delete historical graph rows. | `src/degenscope_v2/persistence/schema.sql:975-1118`; `src/degenscope_v2/persistence/entity_graph_repository.py:54-234`; `src/degenscope_v2/persistence/sqlite.py:71-188`. |
| 13 | Recovery marks positions `open_reconciling`, but `get_open_positions` excludes that state; a crash after marking makes the next recovery skip it. | Real recovery-liveness defect. | Propose a recovery-only inclusion option while retaining the normal automation exclusion and the existing `has_open_position_for_mint` safety behavior. | `src/degenscope_v2/trading/coordinator.py:649-715`; `src/degenscope_v2/persistence/store.py:3951-4005`; prompt pack 10a. |
| 14 | Migration parsing accepts a fixed layout after a Migrate log without validating the documented migration wrapper invocation; current synthetic fixture has no independently verified discriminator. A local spike demonstrated acceptance of a wrong-program payload of the expected size. | Real parser-attribution defect; protocol details need fresh verification. | Propose a pre-implementation spike and reference review. If the wrapper program, exact layout size, or discriminator is verified, enforce only those evidence-backed constraints and fail closed otherwise. Keep valid captured migration replay working and record parser-version implications. | `src/degenscope_v2/pumpfun/parser.py:293-338, 631-800`; `playground/tests/spike_pumpfun_migration_identity.py`; `playground/out/pumpfun_protocol_spike/`; prompt pack 11 and 13. |
| 15 | Store lookup reuses every non-null execution key despite documentation saying only confirmed non-simulated signed executions are idempotent. A caller-supplied key for failed/simulated rows also conflicts with the partial unique index unless storage nulls that non-confirmed key. | Real idempotency defect. | Propose a single true-execution predicate for lookup and persistence. Confirmed, signed, non-simulated executions may reuse a key; failed, attempted, signature-less, and simulated rows must remain independently stored without retaining a unique execution key. | `src/degenscope_v2/persistence/models.py:954-976`; `src/degenscope_v2/persistence/store.py:3549-3621`; `src/degenscope_v2/persistence/schema.sql:342-364`; `tests/test_persistence.py:686-725`. |
| 16 | Calibration declares a `trade_intent_count` no-go gate but its input contract contains no trade-intent producer, and Pump candidate service explicitly does not construct trade intents. | False positive or deliberately structural safeguard. | Do not add a new trade-intent persistence path merely to make a defensive zero gate nonzero. Revisit only if a real Pump policy execution producer is introduced, at which point the authoritative intent source and policy linkage must be designed together. | `src/degenscope_v2/pumpfun/calibration.py:117-142, 396-408`; `src/degenscope_v2/pumpfun/candidate_service.py:18-45`; `tests/test_pumpfun_attention_intelligence.py:104-130`. |
| 17 | Live Telegram manual buy catches policy-context construction failure, sets context to none, then continues to reserve/slippage/router execution with all Pump route gates granted. It also passes platform rather than derived Pump route family to policy evaluation. | Real fail-open and route-attribution defect. | Propose fail-closed behavior before any live manual execution when policy context cannot be built. For valid contexts, derive and persist the actual Pump curve or PumpSwap route family through the existing coordinator resolver. Preserve dry-run behavior only after confirming its intended audit semantics. | `src/degenscope_v2/telegram/trade_executor.py:350-557, 600-710`; `src/degenscope_v2/trading/coordinator.py:4403-4421, 4507-4829`; prompt pack 10c and 13. |
| 18 | Benchmark uses SQL limits without validating non-positive input; SQLite can interpret a negative limit as unbounded. | Real bounded-report defect. | Propose input validation before any query. Preserve deterministic ordering and normal positive-limit behavior. | `src/degenscope_v2/analysis/coverage_latency_benchmark.py:127-270`; `tests/test_coverage_latency_measurements.py`. |
| 19 | Intentional listener shutdown closes the websocket, which can enter disconnect/error handlers and rotate/sleep before the outer loop notices `_running` is false. | Real shutdown-latency and misleading-health defect. | Propose guards that bypass reconnection rotation/backoff after intentional stop, while preserving real-disconnect behavior and endpoint rotation. Check the analogous Bags listener before changing the Pump path. | `src/degenscope_v2/pumpfun/listener.py:293-392`; `src/degenscope_v2/monitoring/bags_onchain_listener.py`; prompt pack 12. |
| 20 | Feed coverage uses healthy/degraded/unknown while opportunity coverage uses available-observed/available-derived/coverage-unknown. Coordinator explicitly maps the former contract at the latency boundary. | False positive on current design. | Retain the two vocabularies and their explicit normalizer. Add tests only if a producer bypasses the normalizer or uses a value outside the measurement contract. | `src/degenscope_v2/trading/coordinator.py:1197-1204, 4781-4811`; `src/degenscope_v2/persistence/models.py:828-912`; `src/degenscope_v2/pumpfun/listener.py`. |
| 21 | Pump trader logs a concrete gate/backend cause but writes generic `route_unavailable` into the result reason code. | Real classification defect. | Propose preserving the concrete typed reason code in the result while retaining any broad route-unavailable context in the error/message. Audit consumers and tests that currently assert the generic code before changing it. | `src/degenscope_v2/pumpfun/trader.py:67-155`; `src/degenscope_v2/trading/router.py`; `tests/monitoring/test_pumpfun_lifecycle_and_trader.py`. |
| 22 | Candidate transition and outcome history in migration 011 cascades when the candidate state is deleted. | Real history-retention risk. | Include this in the forward migration investigation with finding 1. Preserve transitions and outcomes, verify no legitimate cleanup path depends on cascade, and avoid modifying migration 011 in place. | `src/degenscope_v2/persistence/migrations/011_pump_candidate_lifecycle_outcomes.sql:31-84`; `src/degenscope_v2/pumpfun/candidates.py:83-177`; prompt pack 14c. |
| 23 | Entity graph identity-index cleanup deletes duplicate edges/evidence but does not refresh parent edge/evidence counts. | Real summary-drift defect. | Propose recalculating only the affected materialization summary counts after deduplication, inside the existing SQLite schema-maintenance flow. Verify no other child collection is deleted by this helper. | `src/degenscope_v2/persistence/sqlite.py:367-422`; `src/degenscope_v2/persistence/entity_graph_repository.py:54-234`; `tests/test_entity_graph.py:368-467`. |
| 24 | Shadow calibration report persistence commits the run, policy decisions, operator reviews, and closure rows independently. | Real atomicity defect. | Propose one store transaction with no internal commits. Preserve the existing public record methods for independent callers and ensure an intermediate failure leaves no authoritative partial report. | `src/degenscope_v2/pumpfun/repository.py:574-704`; `src/degenscope_v2/persistence/store.py` transactional context; `tests/test_pumpfun_shadow_calibration_rollout.py`. |
| 25 | Runtime consumer calls batch processing without an exception boundary; one batch failure exits the consumer task. Cursor consumption on idle timeout has the same unhandled-task risk. | Real resilience defect. | Propose per-operation exception containment that records bounded degraded health when possible, always acknowledges dequeued work, re-raises cancellation, and continues processing later batches. Do not let optional enrichment own the direct lane. | `src/degenscope_v2/pumpfun/runtime.py:131-166`; `src/degenscope_v2/pumpfun/worker.py:105-191`; prompt pack 14d. |
| 26 | Flow aggregation checks missing-mint buy/sell events across the full input list, not only the requested time window. | Real completeness-scoping defect. | Propose applying window bounds before assessing missing mint identity, while preserving conservative incompleteness for an in-window unattributed buy/sell event. | `src/degenscope_v2/pumpfun/flow.py:42-113`; `tests/test_pumpfun_attention_intelligence.py:83-101`. |

## 5) Recommended Workstreams After Reconfirmation

### 5.1 Immutable ledgers and migration safety

Investigate findings 1, 12, 22, and 23 together. Deliver only a forward-compatible migration and schema-maintenance change that preserves historical runner, candidate, and entity-graph evidence. The migration must be safe for fresh databases and existing databases because migrations run before `schema.sql` is applied. Account for foreign-key enforcement, existing child-row integrity, index recreation, and materialization summary accuracy. If existing orphan rows are found, stop and report them rather than deleting or inventing parent records.

Pattern reference: `src/degenscope_v2/persistence/sqlite.py` owns ordered checksum migration application and existing compatibility helpers; `src/degenscope_v2/persistence/entity_graph_repository.py` shows parent-first transactional graph persistence; prompt pack 10b and 14c establish audit-history expectations.

### 5.2 Pump parser and listener integrity

Investigate findings 2, 3, 7, 14, and 19 as one direct-lane hardening unit. Keep successful persistence as the point at which a signature becomes cached. Add only a cache read before enrichment. Ensure failed parser observations remain dedicated parse failures in normalized telemetry but preserve their original attempted classification as raw evidence. Validate migration identity from independently researched current protocol evidence; do not infer a layout discriminator from synthetic data. Treat intentional shutdown as a terminal operation, not a reconnect event.

Pattern reference: `src/degenscope_v2/pumpfun/listener.py` already owns coverage windows, cache lifetime, persistence ordering, and reconnect rotation; `src/degenscope_v2/monitoring/bags_onchain_listener.py` is the analogous production listener pattern; prompt packs 11, 12, and 13 define the versioned-fixture and direct-lane requirements.

### 5.3 Pump classification, routing, and manual safety

Investigate findings 4, 10, 11, 17, and 21 together. Preserve route identity across strategy execution, manual execution, opportunity observations, policy evaluation, and result telemetry. Treat `pumpfun_curve` and `pumpfun_pumpswap` as route classifications where current coordinator lifecycle code already derives them. Do not add inert provider-budget configuration merely because a route name is missing; first prove a production registry consumer and decide whether a separate approved integration task is needed. Do not invent a PumpSwap backend reason code where the current Meteora result lacks one. Fail closed for live manual buy when mandatory policy context cannot be constructed.

Pattern reference: `src/degenscope_v2/trading/coordinator.py` already maps platform and lifecycle to route family; `src/degenscope_v2/trading/router.py` is the approval-gated execution boundary; `src/degenscope_v2/telegram/trade_executor.py` owns manual ACL/callback behavior; prompt packs 10c and 13 establish the reusable Solana-only policy and route contract.

### 5.4 Decision, execution, recovery, and restored strategy state

Investigate findings 6, 8, 13, and 15 together. Ensure persisted state restores exactly rather than by truthiness. Ensure generic opportunity projections reflect a pending manual override as blocked. Ensure recovery can resume positions stranded in reconciliation without reopening them to ordinary automation. Ensure only a confirmed, signed, non-simulated execution can participate in execution-key idempotency, and ensure storage does not retain a conflicting key for other attempts.

Pattern reference: `src/degenscope_v2/trading/strategies/scalping.py` owns strategy-local restoration; `src/degenscope_v2/persistence/store.py` owns transactional idempotency and open-position filtering; `src/degenscope_v2/trading/coordinator.py` owns recovery; prompt packs 10a and 10c define lifecycle and override semantics.

### 5.5 Pump enrichment, calibration, and bounded reporting

Investigate findings 9, 16, 18, 24, 25, and 26 together. Scope each policy's completeness metric to its own primary signals. Keep the structural no-trade-intent guard unless a real producer is added in a separately justified task. Keep benchmark reads bounded. Make authoritative calibration-report persistence atomic. Keep optional enrichment failures isolated to the optional worker, with cancellation and queue accounting correct. Limit flow completeness to events within the requested window.

Pattern reference: `src/degenscope_v2/pumpfun/calibration.py` defines policy facts and promotion gates; `src/degenscope_v2/pumpfun/repository.py` owns report persistence; `src/degenscope_v2/pumpfun/runtime.py` owns optional runtime lifecycle; `src/degenscope_v2/pumpfun/flow.py` owns direct-only flow evidence; prompt pack 14d establishes calibration-only and fast-lane isolation.

### 5.6 Alert timestamp and coverage contract

Investigate findings 5 and 20 together. Accept a valid Redis-shaped timestamp as a fallback for alert delivery latency without changing the distinction between feed-health vocabulary and opportunity-coverage vocabulary. Do not collapse the two contracts or alter the coordinator normalizer without proof that a producer bypasses it.

Pattern reference: `src/degenscope_v2/alerting/alert_router.py` owns delivery samples; `src/degenscope_v2/trading/coordinator.py` owns coverage normalization; `src/degenscope_v2/persistence/models.py` owns typed latency sample values; prompt pack 10e defines measurement/replay expectations.

## 6) Required Verification and Regression Coverage

Add or update focused tests only where they prove a corrected production contract. At minimum, verify the following after re-confirming the associated change:

1. Historical runner outcomes and Pump candidate transitions/outcomes cannot be erased by parent deletion under the adopted migration semantics.
2. Entity graph child rows cannot reference a missing materialization, and duplicate-edge/evidence cleanup refreshes affected parent counts without deleting unrelated graph materialization data.
3. An enabled follower feature with absent source fields records a source-data reason rather than a disabled-feature reason.
4. A parse failure emits the normalized parse-failure telemetry family while retaining raw classification evidence.
5. A duplicate signature already cached incurs no transaction fetch or persistence; a persistence failure still permits a later retry.
6. A wrong-program or otherwise unverified migration payload fails closed; captured valid migration evidence continues to parse only after the external reference check confirms the adopted rule.
7. Intentional listener stop does not sleep, rotate endpoints, or record a false reconnect.
8. Pump strategy and manual execution observations retain the Pump inclusion rule/version and actual route family; a missing live manual policy context blocks before router submission.
9. A concrete Pump gate reason remains visible in the result classification; an unchanged Meteora result still preserves its error without invented reason parsing.
10. Redis-style alert timestamps populate delivery-latency samples.
11. Serialized false does not restore TP1 as taken, while legitimate boolean state still restores.
12. Manual-override-required capital decisions project as blocked in the generic opportunity ledger until a separately recorded override exists.
13. Recovery includes prior `open_reconciling` rows only in the recovery path; normal strategy and ownership queries keep excluding them.
14. Failed, attempted, simulated, and signature-less trade rows remain distinct even when callers provide a reusable key; a confirmed non-simulated signed retry remains idempotent.
15. Non-positive benchmark limits fail before querying.
16. Calibration outcome completeness changes only for the policy owning a primary signal; unrelated outcomes do not change another policy's rollout state.
17. Calibration report persistence rolls back all report rows when a later component fails.
18. One Pump enrichment batch failure and one idle cursor failure are recorded and do not terminate later processing; cancellation still exits cleanly and queued work is acknowledged once.
19. A missing-mint buy or sell outside the aggregation window does not degrade the requested window, while an in-window missing mint does.

Run the focused tests first, then run the repository gates required by `AGENTS.md`: the applicable test suite through Poetry, `poetry run mypy src/`, `poetry run black src/`, `poetry run ruff check src/`, and `git diff --check`. Do not run a formatter in a way that creates unrelated churn; report any pre-existing failures separately.

## 7) Deliverables

- A finding-by-finding final verdict: real bug, likely bug, false positive, or needs more investigation.
- A concise description of every confirmed production change, its producer/consumer impact, and why it preserves the PRD/TDD contract.
- Forward migrations and schema changes only where verified, with fresh- and existing-database tests.
- Focused regression coverage and any required sanitized Pump protocol spike evidence.
- A report of configuration items deliberately not changed because no live consumer exists.
- A complete validation report, including pre-existing warnings or failures that were not caused by the task.
- No remote PR-thread resolution unless GitHub tooling is available and the task owner explicitly requests it.

## 8) Blocking Conditions

Stop and report rather than guessing when any of the following occurs:

- The current Pump migration program, payload layout, or discriminator cannot be independently verified from a current authoritative source or pinned reference.
- Existing database rows violate a proposed foreign-key rule and no lossless migration path is established.
- A proposed migration changes the checksum of an already applied migration or requires destructive deletion of audit history.
- A change would make optional Pump API enrichment capable of blocking direct listener processing.
- A change could create a live trade, bypass manual ACL/approval/readiness/safety checks, or add non-Solana internal execution.
- A configuration-only modification has no verified production consumer.
- A requested outcome depends on parsing free-form backend errors into a new semantic code.
- The current worktree contains conflicting user changes that materially alter an implicated contract.

## 9) Completion Report Format

Return the results in this order:

1. baseline and documentation/research evidence reviewed;
2. finding matrix with final verdicts and exact live anchors;
3. confirmed changes grouped by workstream;
4. false positives and intentionally deferred items, including why no code was changed;
5. migrations, compatibility posture, and any data-integrity audit result;
6. focused tests and full validation commands/results;
7. remaining risks, blocked protocol questions, and configuration gaps requiring a separate task.

## 10) Detailed Behavior and Pattern References

- **Canonical product boundary:** Pattern reference: `Tracked_Resources/modern_degenscope_prd.md:115-147, 1046-1144, 2182-2258, 3001-3029` — direct Solana execution, Pump/PumpSwap route position, non-Solana restriction, immutable retention, and acceptance criteria.
- **Technical architecture:** Pattern reference: `Tracked_Resources/modern_degenscope_technical_design.md:1-860` — SQLite authority, direct-lane versus enrichment separation, Pump parser/listener/trader roles, and migration posture.
- **Migration ownership:** Pattern reference: `src/degenscope_v2/persistence/sqlite.py:71-188` and prompt pack `06_canonical_identity_and_legacy_migration_foundation.md` — ordered checksum-protected migrations and compatibility helpers.
- **Runner and lifecycle audit truth:** Pattern reference: prompt packs `10a_bags_durable_position_lifecycle_and_handover.md`, `10b_bags_runner_capture_and_execution_truth_ledger.md`, and `14c_pumpfun_candidate_lifecycle_alerts_and_outcomes.md` — decision, fill, outcome, and history distinctions.
- **Manual policy boundary:** Pattern reference: prompt pack `10c_shared_tradeability_and_internal_capital_policy.md`; `src/degenscope_v2/trading/coordinator.py:4507-4829`; `src/degenscope_v2/telegram/trade_executor.py` — policy evidence precedes, but does not replace, the existing controlled execution boundary.
- **Pump direct-lane protocol and lifecycle:** Pattern reference: prompt packs `11_pumpfun_listener_parser_protocol_spike.md`, `12_pumpfun_direct_fast_lane_listener_and_parser.md`, and `13_pumpfun_curve_migration_lifecycle_and_scopetrade_adapter.md`; `playground/out/pumpfun_protocol_spike/` — reference-driven parser versioning, captured fixtures, reconnect, and route lifecycle.
- **Listener resilience:** Pattern reference: `src/degenscope_v2/pumpfun/listener.py` and `src/degenscope_v2/monitoring/bags_onchain_listener.py` — direct-listener cache, coverage, shutdown, and reconnect patterns must remain coherent.
- **Entity graph integrity:** Pattern reference: `src/degenscope_v2/persistence/entity_graph_repository.py:54-234`; `src/degenscope_v2/persistence/sqlite.py:367-422`; `tests/test_entity_graph.py` — transactional materialization persistence and duplicate cleanup.
- **Measurement contract:** Pattern reference: `src/degenscope_v2/analysis/coverage_latency_benchmark.py`; `src/degenscope_v2/alerting/alert_router.py`; `src/degenscope_v2/persistence/models.py`; prompt pack `10e_coverage_latency_and_strategy_benchmarking.md` — UTC parsing, bounded evidence reads, and vocabulary normalization.
- **Shadow isolation:** Pattern reference: prompt pack `14d_pumpfun_shadow_calibration_and_rollout.md`; `src/degenscope_v2/pumpfun/runtime.py`; `src/degenscope_v2/pumpfun/candidate_service.py` — optional enrichment/calibration cannot own the direct lane or create trade intents.

## 11) Mandatory Claim Verification Caveat

Before writing a single line of code, double-check every claim and assumption in this prompt against the live repository. Re-read the pertinent source, schema, migration, tests, reports, configuration, PRD, and technical design; confirm every referenced module name, function signature, caller, producer/consumer relationship, and architectural boundary is accurate. Independently research the current Pump migration protocol before imposing any parser identity, length, or discriminator rule. Treat this prompt, CodeRabbit findings, prior investigation notes, and any preliminary worktree edits as hypotheses rather than authority. Flag every discrepancy, uncertainty, stale reference, missing external proof, or conflicting user change before implementation proceeds.
