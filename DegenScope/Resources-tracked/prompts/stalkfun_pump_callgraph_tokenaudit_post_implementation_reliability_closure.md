# TASK TITLE: StalkFun / Pump / TokenAudit / CALLGRAPH Post-Implementation Reliability Closure

## 1) Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Prompt id:** `stalkfun_pump_callgraph_tokenaudit_post_implementation_reliability_closure`
- **Task Type:** `implementation` / post-verification remediation
- **Priority:** P0/P1
- **Target branch:** `main`
- **Authoring standard:** `Resources-tracked/prompts/prompt_structure.md`
- **Verified source baseline:** `main` at `b151f48e25dde03173ca65542b1057d9cfa57fa0`
- **Parent implementation contract:** `Resources-tracked/prompts/stalkfun_pump_callgraph_tokenaudit_end_to_end_runtime_reliability_remediation.md`
- **Parent implementation commit:** `b151f48e25dde03173ca65542b1057d9cfa57fa0`
- **Investigation basis:** completed post-implementation source review, commit-diff review, current-source contract audit, architectural-intent review against the parent remediation, and empirical review of all six CodeRabbit findings. The findings in §3 are closed implementation premises unless the mandatory claim gate proves current `main` has already changed.
- **Done-when:** the verified regressions introduced or left incomplete by the parent implementation are closed without reopening already-correct architecture, every new behavior has focused regression coverage, and the StalkFun live path remains fail-closed for evidence/capital safety while remaining independent of unrelated background/operator degradation.
- **Capital boundary:** no signing, broadcasting, live capital execution, weakening of StalkFun entry prerequisites, or AlertWorker-to-capital coupling is authorized.
- **Production boundary:** do not deploy, restart production, mutate live providers, or send production Telegram messages as part of this task.

---

## 2) Objective and Business Context

The parent remediation correctly repaired several major architectural defects: Pump route-scoped authentication, critical tracked-wallet durable admission, CALLGRAPH projection-lane separation, CALLGRAPH-scoped capability reuse, narrow `/in-memory-coin/{mint}` subject-not-found semantics, typed WSS diagnostics, StalkFun-specific CALLGRAPH readiness ownership, and preservation of the shared Telegram/AlertWorker boundary. Those changes are not to be redesigned.

A strict post-implementation verification of `b151f48...` found a smaller set of correctness gaps that prevent the parent remediation from being considered closed. These are source-proven defects, not hypotheses to rediscover: the bulk relationship query doubles co-call evidence, CALLGRAPH worker error state can remain sticky after successful recovery, unresolved Pump transaction fetches are terminalized too early, durable Pump retry attempts are counted but not bounded, structured Pump account-key normalization can shift balance indices, TokenAudit live-readiness reporting can be vetoed by legitimately borrowed background occupancy, and StalkFun can retain stale `True` CALLGRAPH readiness after a failed refresh.

This task owns only those verified closure defects and the regression tests needed to prevent recurrence. Preserve all working behavior from the parent implementation. Do not broaden this task into another Pump API investigation, PumpSwap protocol spike, CALLGRAPH rewrite, new capability system, new Telegram delivery path, generic provider retry layer, or unrelated formatting/type-cleanup exercise.

---

## 3) Investigation Findings Matrix — Closed Implementation Premises

| ID | Severity | Accepted code reality | Required consequence |
| --- | --- | --- | --- |
| `POST-E2E-01` | P1 correctness | `call_graph/relationships.py` bulk co-call SQL joins both caller directions for the same mint; the following normalization folds both directions into one canonical pair, so `prior_co_call_count` and source evidence are inflated versus the pre-bulk per-pair semantics. | Preserve the bounded bulk-query optimization but ensure each logical co-call pair/call combination contributes once with the same cutoff and evidence semantics as the prior pairwise implementation. |
| `POST-E2E-02` | P1 readiness | `CalloutIngestionWorker.poll_once()` records success/cooldown recovery but does not clear the worker's prior `_last_error`; `CallGraphRuntimeOperations.snapshot_stalkfun_readiness()` treats `worker_health.last_error` as canonical-persistence unavailability. | A successful canonical ingestion outcome must clear the relevant recovered error state so readiness can recover after a transient failure. |
| `POST-E2E-03` | P0 durability | `_finalize_critical_notification()` terminalizes every `PumpfunParseFailure`; parser failure `transaction_failed_or_unavailable` also covers the case where transaction data is unavailable, so unresolved evidence can become terminal and disappear from due-work recovery. | Separate retryable unresolved acquisition/evidence from genuinely terminal/accounted transaction outcomes. |
| `POST-E2E-04` | P0 boundedness | Migration `044_pumpfun_critical_admission.sql` persists `attempt_count`, and `PersistenceStore.claim_pumpfun_critical_notifications()` increments it, but current listener/recovery code has no max-attempt decision. | Implement a bounded retry ceiling and backoff for retryable critical Pump work; exhaustion must remain a visible terminal coverage gap rather than healthy completion. |
| `POST-E2E-05` | P0 parser integrity | `_extract_account_keys()` can omit unusable structured `accountKeys` entries; `_flow_facts_from_rpc()` relies on account position for `preBalances`/`postBalances`, so compaction can shift participant balance attribution. | Preserve one normalized position per structured account-key entry while allowing consumers to reject/skip unusable placeholders. |
| `POST-E2E-06` | P1 readiness | TokenAudit intentionally permits background/catch-up work to borrow unused live reserve when no live work is waiting. That borrowing is correct, but `status_async()` can report live capacity unavailable solely because borrowed work currently occupies the total pool. | Preserve borrowing and the total concurrency ceiling; change only live-readiness semantics so they reflect the scheduler's protected-live admission contract rather than raw instantaneous total occupancy. |
| `POST-E2E-07` | P0 fail-closed | `StalkFunCoordinator._refresh_dependency_readiness()` assigns `_callgraph_ready` on successful readiness evaluation but does not reset it before a new evaluation; an exception/unavailable result can leave a prior `True` cached. | Reset CALLGRAPH readiness fail-closed before each current evaluation and promote to `True` only from current successful evidence. |
| `POST-E2E-08` | P1 verification | The parent commit changed production behavior across Pump, TokenAudit, CALLGRAPH, persistence and StalkFun without adding task-specific regression tests for the edge cases above; the reported focused suite therefore did not pin these newly introduced contracts. | Add focused tests for every accepted defect and run the parent remediation's relevant verification surface again. |

### 3.1 CodeRabbit verdicts already resolved by peer review

- **ACCEPT:** duplicate CALLGRAPH self-join direction; sticky CALLGRAPH ingestion error; unresolved Pump fetch terminality; structured account-key index compaction; stale StalkFun CALLGRAPH readiness.
- **PARTIAL ACCEPT:** TokenAudit finding. Accept the readiness-status defect only.
- **REJECT:** CodeRabbit's suggestion to exclude `_live_critical_reserve` unconditionally from non-live capacity. Current design intentionally allows unused reserve borrowing; do not remove that behavior.
- **Correction to CodeRabbit premise:** there is no existing persisted Pump retry-attempt ceiling to “preserve”; only an `attempt_count` counter exists. This task must close that missing boundedness contract.

### 3.2 Parent implementation behavior that is already correct and must be preserved

- Pump API authentication remains route-scoped; `/following-positions/alerts` remains public, known uncertain read routes remain anonymous-first/optional-auth, and unknown auth contracts remain fail-closed.
- `/in-memory-coin/{mint}` remains the only evidence-backed Pump 404 subject-not-found special case from the parent remediation.
- Critical durable Pump admission remains limited to tracked-wallet/StalkFun-critical/retained-watch ownership; ordinary program-wide traffic remains bounded in-memory work.
- Migration `044` remains the durable Pump critical admission/cursor owner; do not create parallel tables for this fix unless mandatory claim verification proves an unavoidable schema delta.
- CALLGRAPH retains its existing `CapabilityRegistry`; do not introduce an application-wide second registry.
- `DurableStageCoordinator` keeps outcomes and relationships as independently isolated lanes.
- The generic CALLGRAPH projection-conflict guard remains active; do not suppress or broaden it as part of this task.
- Existing Atlas retry/cooldown ownership remains unchanged.
- `CallGraphStalkFunReadiness` remains CALLGRAPH-owned and limited to the critical canonical callout path.
- `_entry_prerequisites_ready()` continues to exclude AlertWorker; Telegram/operator readiness remains separate from capital readiness.
- PumpSwap remains unsupported/fail-closed unless a separately authoritative contract already exists; do not implement it here.
- Preserve the current Groq configuration fix; do not reopen the historical model incident.

---

## 4) Codebase Anchors — Required First Pass

Re-open these paths and exact symbols before editing, following only the immediate producer/consumer chain needed for each change:

- `Resources-tracked/prompts/prompt_structure.md` — claim verification, evidence and task structure.
- `Resources-tracked/prompts/stalkfun_pump_callgraph_tokenaudit_end_to_end_runtime_reliability_remediation.md` — parent requirements and preserve-boundaries.
- `src/degenscope_v2/call_graph/relationships.py` — bulk caller-pair/co-call query, `prior_by_pair` normalization and relationship projection.
- `src/degenscope_v2/call_graph/ingestion.py` — `CalloutIngestionWorker.poll_once`, worker success/error/cooldown state and `WorkerHealth`.
- `src/degenscope_v2/call_graph/runtime_operations.py` — `CallGraphStalkFunReadiness`, `snapshot_stalkfun_readiness`.
- `src/degenscope_v2/pumpfun/parser.py` — `_extract_account_keys`, `_flow_facts_from_rpc`, `_transaction_succeeded`, `parse_pumpfun_observation`.
- `src/degenscope_v2/pumpfun/listener.py` — `_admit_critical_notification`, `_critical_recovery_loop`, notification worker claim/finalize flow, `_finalize_critical_notification`, critical coverage state.
- `src/degenscope_v2/persistence/store.py` — Pump critical list/claim/recover/update/count methods.
- `src/degenscope_v2/persistence/migrations/044_pumpfun_critical_admission.sql` and `src/degenscope_v2/persistence/schema.sql` — durable state and `attempt_count`.
- `src/degenscope_v2/core/config.py` — `PumpfunConfig` and `AuditPolicyConfig`; keep retry/capacity settings with their existing typed owners.
- `config/config.yaml` — tracked non-secret runtime defaults only if a new typed Pump retry setting is required.
- `src/degenscope_v2/scopedex/token_audit_coordinator.py` — `_capacity_slot`, `_can_admit_capacity`, active/waiter counters and `status_async`.
- `src/degenscope_v2/stalkfun/coordinator.py` — `_refresh_dependency_readiness`, `_entry_prerequisites_ready`, `snapshot_status`.
- Existing focused tests that currently exercise these owning modules; extend the nearest existing test owner instead of creating duplicate test harnesses unless no suitable owner exists.

---

## 5) Scope Contract

### In scope

- Exact semantic preservation for the CALLGRAPH bulk relationship optimization.
- Recovery of CALLGRAPH canonical-persistence readiness after a successful ingestion following a transient failure.
- Pump critical retryable-versus-terminal classification, bounded retry/backoff, retry exhaustion, restart eligibility and coverage truth.
- Pump structured-account positional normalization needed for correct SOL balance indexing.
- TokenAudit live-capacity/readiness reporting consistent with the already-landed borrowing/protected-floor scheduler.
- Fail-closed StalkFun CALLGRAPH readiness refresh.
- Focused regression tests and verification for all changed seams.
- Minimal typed configuration only where current code has no owner for the required Pump retry ceiling/backoff.

### Out of scope / preserve

- Do not redesign route auth, Pump API acquisition, CALLGRAPH capability ownership, CALLGRAPH durable pipeline architecture, Atlas/GMGN provider retry architecture, Telegram delivery, StalkFun strategy rules, trading execution, or projection-conflict semantics.
- Do not make ordinary Pump program-wide traffic durable.
- Do not add a new parser result hierarchy solely for these fixes.
- Do not add a new capability registry, Telegram client/worker, Atlas 429 layer, source-lane database column, or PumpSwap parser.
- Do not perform broad Black/Ruff/mypy cleanup unrelated to changed lines.

---

## 6) Behavior Contract

- Unknown or unavailable evidence remains unknown/unavailable; it must not be converted into successful completion merely to clear readiness.
- A confirmed on-chain failed transaction and an RPC transaction that could not yet be fetched are different states and must not share a terminal outcome.
- Critical Pump work remains durably replayable until successful/accounted completion or bounded terminal exhaustion; process-local queues remain accelerators only.
- Retry exhaustion is terminal for scheduling but must remain a coverage gap/degraded condition visible to health/readiness.
- Exact replay/duplicate critical observations remain idempotent by the existing signature authority.
- CALLGRAPH relationship results after the bulk fix must be behaviorally equivalent to the old bounded per-pair computation, while retaining the small fixed query count.
- TokenAudit total active provider acquisitions must never exceed the configured `max_concurrent_acquisitions`.
- Background work may borrow unused live reserve when no protected live work is waiting; when protected live work is waiting, the configured protection/fairness rules remain authoritative.
- StalkFun must fail closed when current CALLGRAPH readiness cannot be evaluated; previous successful readiness is not evidence for the current refresh.
- AlertWorker availability must not become a capital prerequisite.

---

## 7) Required Changes and Pattern References

### Change 1 — Restore exact co-call semantics without reintroducing N+1 SQL

- **Current seam:** `RelationshipGraphProjector` bulk-loads prior co-calls and normalizes caller order in `prior_by_pair`.
- **Required behavior:** ensure the bulk query/normalization produces one logical observation for each co-call relationship that the pre-bulk `combinations(caller_ids, 2)` path would have counted. Preserve cutoff filtering, deterministic caller ordering, source/target call orientation, evidence/source IDs, the existing edge cap and bounded query count.
- **Failure rule:** do not “fix” duplication by dropping legitimate multiple historical calls for the same caller pair/mint; deduplicate only the reverse-direction duplication created by the self-join.
- **Verification:** include a fixture where two callers each have one qualifying call for the same mint and prove the prior co-call count/evidence contains one logical relation, plus a multi-call fixture proving legitimate repeated history still counts.
- **Pattern reference:** the parent implementation's own `prior_by_pair` caller-order normalization and the pre-bulk bounded `combinations(caller_ids, 2)` semantics in this module are the behavior floor; retain the new bounded bulk-read architecture.

### Change 2 — Make CALLGRAPH persistence readiness recover after proven success

- **Current seam:** `CalloutIngestionWorker.poll_once()` owns ingestion outcome state; `snapshot_stalkfun_readiness()` consumes `WorkerHealth.last_error`.
- **Required behavior:** for terminal successful ingestion outcomes (`ACCEPTED`, `REVISED`, `DUPLICATE`), clear the general worker error that the successful operation proves recovered, alongside the existing success timestamp/cooldown recovery. If the worker has lane-specific error state, clear only the error proven recovered by that same lane/result.
- **Failure rule:** rejected/unavailable/exceptional ingestion must continue to retain truthful failure state; do not clear errors merely because the poll loop continued.
- **Verification:** exercise failure → readiness unavailable → successful canonical ingestion → error cleared → readiness recovered.
- **Pattern reference:** existing worker health state transitions and successful cooldown reset in `CalloutIngestionWorker`, consumed by `CallGraphRuntimeOperations.snapshot_stalkfun_readiness`; recovery must follow the same owner rather than adding a second health flag.

### Change 3 — Correct Pump critical retryable/terminal evidence semantics

- **Current seam:** the notification worker claims durable critical work, parses/fetches the transaction, then `_finalize_critical_notification()` writes completed/terminal state.
- **Required behavior:** distinguish transaction/evidence unavailability from a transaction that was actually retrieved and proved failed or otherwise deterministically accounted. RPC fetch absence, missing transaction metadata, or another presently unresolved fetch state must remain retryable when a later fetch can supply the missing evidence.
- **Terminal behavior:** a transaction actually observed with on-chain failure metadata may be accounted terminal; deterministic unsupported/non-trade outcomes may terminate only when current evidence is sufficient to make that classification. Unsupported/ambiguous evidence that still depends on missing acquisition must remain a gap.
- **Coverage behavior:** retryable rows remain due-eligible and keep critical coverage degraded/gapped; successful/accounted rows close their own obligation; exhausted unresolved rows become terminal-gap, never healthy.
- **Persistence behavior:** keep signature identity, claim/lease recovery and current migration/table authority. Do not persist raw provider frames.
- **Pattern reference:** `DurableStageCoordinator` claim/lease/retry/terminal philosophy cited by the parent remediation, plus `PersistenceStore.recover_expired_pumpfun_critical_notifications`, `list_due_pumpfun_critical_notifications` and `update_pumpfun_critical_notification`.

### Change 4 — Finish bounded Pump critical retry ownership

- **Current seam:** `attempt_count` is persisted in migration `044` and incremented on each durable claim, but no current listener decision enforces a ceiling.
- **Required behavior:** introduce the minimum typed Pump-owned retry policy needed to bound attempts and retry delay. Reuse an existing Pump config field if mandatory verification finds one; otherwise add narrowly named non-secret fields to `PumpfunConfig` and tracked YAML, validate positive/bounded values, and pass them through the existing listener composition owner.
- **Scheduling behavior:** retryable work receives bounded retry timing and remains recoverable across restart; no immediate hot-loop retries. Once the persisted attempt ceiling is reached, transition to terminal coverage gap with a stable reason and release the claim.
- **Migration rule:** prefer no schema change because `attempt_count`, `next_attempt_at`, `terminal_reason`, coverage fields and claim fields already exist. Add a new migration only if current schema verification proves a required durable field is genuinely absent.
- **Verification:** prove retry delay eligibility, attempt increment, ceiling exhaustion, expired-claim recovery, restart recovery, duplicate signature idempotency and terminal-gap observability.
- **Pattern reference:** `PumpfunConfig` already owns listener queue/concurrency/backoff-style settings; persistence claim/retry timing patterns in `PersistenceStore` and `DurableStageCoordinator` are the bounded-work precedent.

### Change 5 — Preserve account-key indices during structured transaction normalization

- **Current seam:** `_extract_account_keys()` normalizes structured `transaction.message.accountKeys`; `_flow_facts_from_rpc()` uses the normalized position to match `preBalances`/`postBalances`.
- **Required behavior:** for structured account keys, preserve one output slot for every raw entry. Valid keys retain their normalized string value; unusable entries remain an explicit unusable/blank placeholder rather than being removed. Base64 `VersionedTransaction` key order remains unchanged.
- **Consumer behavior:** participant matching must not accept blank/unusable placeholders; mint-hint/account scans continue to skip unusable entries; balance indexing must use the original transaction position.
- **Verification:** construct a transaction with an unusable key before the expected participant and prove SOL/token attribution still uses the participant's original index. Preserve existing structured/base64 equivalence tests.
- **Pattern reference:** Solana transaction `accountKeys` and balance arrays are positional contracts already consumed by `_flow_facts_from_rpc`; preserve that existing positional relationship rather than introducing a second index map.

### Change 6 — Report TokenAudit live readiness from the protected admission contract

- **Current seam:** `_capacity_slot`/`_can_admit_capacity` own admission; `status_async()` exposes live/global capacity; StalkFun consumes the live view.
- **Required behavior:** preserve the current total ceiling, live reserve, unused-reserve borrowing and single-slot temporal-fairness behavior. Adjust only the live-capacity status so it answers whether protected StalkFun-critical work can be admitted/progress according to the scheduler contract, separately from total/background pressure.
- **Do not implement:** unconditional subtraction of `_live_critical_reserve` from non-live capacity when no live waiter exists; that is a reviewed CodeRabbit false positive.
- **Status contract:** keep truthful total active/shared pressure and backlog state visible while preventing legitimate borrowed background occupancy from independently marking the protected live path unavailable. If current active work truly prevents the scheduler from honoring its protected-live guarantee, live readiness must still fail closed.
- **Verification:** cover multi-slot reserve with idle borrowing, live waiter arrival while borrowed capacity exists, total-cap invariant, catch-up progress/fairness, and the configured single-slot mode.
- **Pattern reference:** the already-landed `AuditPolicyConfig.live_critical_reserve` validation and `_capacity_slot`/`_can_admit_capacity` ownership are authoritative; `status_async()` must describe those same semantics rather than inventing a separate capacity model.

### Change 7 — Reset StalkFun CALLGRAPH readiness before every current evaluation

- **Current seam:** `_refresh_dependency_readiness()` evaluates `snapshot_stalkfun_readiness()` when available and falls back to aggregate health for compatibility.
- **Required behavior:** set `_callgraph_ready` to a fail-closed value before entering either evaluation path. Promote it only from the current successful typed/fallback result. Exceptions, unavailable owners or malformed readiness must leave it false and add the existing blocking reason.
- **Preserve:** `_entry_prerequisites_ready()` continues to consume the refreshed boolean; `snapshot_status()` continues to expose operator state; AlertWorker remains outside capital prerequisites.
- **Adjacent audit:** while editing this method, check whether `_token_audit_ready` has the same stale-success-on-exception defect. Change it only if current source proves the same bug; otherwise leave it untouched and report the check.
- **Verification:** success → subsequent exception/unavailable result must flip readiness false immediately; subsequent successful evaluation must recover it.
- **Pattern reference:** existing fail-closed private-RPC/listener/readiness gates in `StalkFunCoordinator` and the parent StalkFun runtime-closure contract are the safety floor.

### Change 8 — Add regression coverage for the closure defects

- Add or extend the nearest existing focused tests for all seven behavior changes above; do not build parallel fixtures/services when existing helpers already model the owning runtime.
- Keep tests deterministic and side-effect free: fake RPC/provider data, temporary SQLite, no live network, no Telegram send, no signing/broadcast.
- Assert both positive recovery and negative/fail-closed behavior, not only happy paths.
- Re-run the parent remediation tests that cover Pump durable admission/parser, TokenAudit capacity, CALLGRAPH runtime/relationships and StalkFun readiness so the fixes do not regress already-closed behavior.
- **Pattern reference:** current repository test helpers and the parent remediation's local focused verification are the execution floor; this task adds missing contract-specific regressions rather than replacing the existing suite.

---

## 8) Implementation Rules

- Work from current `main`; do not revert or rewrite the parent remediation wholesale.
- Prefer the smallest change in each existing owner. New abstractions require a concrete gap in the current owner and must not create parallel state.
- Preserve public signatures where practical. If a signature/config shape must change, update every current caller and test in the same task.
- Keep persistence operations transactional/idempotent according to existing `PersistenceStore` conventions.
- Keep queues/concurrency/retries bounded and cancellation-safe.
- Logs/health remain sanitized; do not add raw endpoint credentials, provider bodies or wallet secrets to new diagnostics.
- No production-capital side effect is permitted from tests or implementation verification.
- Do not suppress warnings/health failures to obtain green tests; fix the source behavior that makes them incorrect.

---

## 9) Verification Plan

Run verification through Poetry and record exact commands/results in the completion report.

1. Run focused tests for every changed Pump parser/listener/persistence, TokenAudit capacity/status, CALLGRAPH relationship/ingestion/runtime-readiness and StalkFun readiness seam.
2. Run the parent remediation's relevant focused suite and any directly affected existing test modules.
3. Run migration/schema verification from a temporary database that starts before migration `044`, plus clean-schema creation, proving no duplicate/parallel schema path.
4. Run `python -m compileall` over the changed Python surface through Poetry.
5. Run Ruff on all changed Python files and tests.
6. Run Black check on changed Python files/tests only; do not broad-format unrelated repository debt.
7. Run mypy on the changed surface or the repository's existing targeted type-check command; classify pre-existing unrelated errors separately.
8. Run `git diff --check`.
9. Inspect the final diff for temporary diagnostics, dead branches, unused imports/config, duplicated state, accidental capability/Telegram/provider code and unrelated formatting churn.

Minimum behavioral acceptance evidence:

- one logical co-call relation is counted once after bulk normalization while legitimate historical repeats remain intact;
- CALLGRAPH persistence readiness recovers after a successful operation following failure;
- unresolved critical Pump fetch retries, a confirmed failed transaction is accounted correctly, and exhaustion becomes terminal-gap;
- critical Pump retry attempts/backoff are actually bounded and restart-safe;
- structured account-key placeholders preserve balance indexing;
- TokenAudit background borrowing remains enabled while protected live readiness is truthful;
- StalkFun cannot retain stale `True` CALLGRAPH readiness after an evaluation failure;
- AlertWorker remains absent from capital prerequisites;
- zero signing/broadcast/live Telegram delivery occurs.

---

## 10) Acceptance Evidence Contract

The completion report must state:

- exact files/symbols changed and why;
- focused test commands and pass counts;
- static verification results and any pre-existing unrelated failures;
- proof that CodeRabbit item 5's unconditional-reserve recommendation was not implemented;
- proof of the new Pump retry ceiling/backoff and terminal-gap semantics;
- proof that no new migration was added unless current schema made one necessary;
- proof that no second capability registry, Telegram sender, provider retry owner or parser hierarchy was introduced;
- any production-only proof still outstanding, clearly separated from code completion.

Do not claim production/live-provider success from local fake-provider tests.

---

## 11) Deliverables

- Production fixes in the existing owning modules only.
- Minimal config updates if required for Pump retry boundedness.
- Focused regression tests for every accepted finding.
- No forensic markdown, new design document or broad refactor unless current-source discrepancy makes a small tracked note mandatory.
- Final completion report with the evidence in §10.

---

## 12) Requirement Traceability

The final report must map every row to implementation and tests:

- `POST-E2E-01` → CALLGRAPH co-call deduplication/equivalence.
- `POST-E2E-02` → CALLGRAPH worker error recovery.
- `POST-E2E-03` → Pump unresolved-versus-terminal classification.
- `POST-E2E-04` → Pump bounded retry/backoff/exhaustion.
- `POST-E2E-05` → Pump account-key positional integrity.
- `POST-E2E-06` → TokenAudit live-readiness semantics with borrowing preserved.
- `POST-E2E-07` → StalkFun fail-closed readiness refresh.
- `POST-E2E-08` → committed regression coverage and verification.

A row is not complete merely because code was edited; identify the exact current symbol and focused test evidence that closes it.

---

## 13) Mandatory Claim Verification Gate — Perform Before Any Edit

Before writing a single line of code, re-open every path and symbol named by the change you are about to implement and confirm the current checkout still matches this prompt.

For each material claim, verify:

- the file/module exists at the named path;
- the symbol/function/class still has the described signature and ownership;
- its direct caller/consumer relationship is still the one stated here;
- the relevant config field, persistence column/state and migration are still current;
- no newer commit has already fixed or intentionally replaced the behavior;
- the proposed Pattern reference still represents reachable production behavior.

If a material claim does not match current `main`, **STOP only the affected seam before editing it** and report:

- **Prompt claim:** what this task states;
- **Observed code reality:** what current source actually does;
- **Impact:** whether the planned fix is unnecessary, unsafe or needs a bounded adjustment;
- **Proposed adjustment:** the smallest change that preserves the objective and existing architecture.

Do not silently reinterpret a mismatch, invent a replacement module, or broaden the task. Continue unaffected verified changes only when they are independent.

Specifically re-confirm the peer-review decisions before implementation: the CALLGRAPH reverse-direction duplication exists; `last_error` is sticky across successful callout ingestion; unresolved Pump fetches can be terminalized; `attempt_count` has no enforced ceiling; structured account-key normalization can compact positions; TokenAudit currently allows unused-reserve borrowing; and StalkFun CALLGRAPH readiness can retain a prior `True` after an evaluation failure.

Only after those claims are verified may implementation begin.
