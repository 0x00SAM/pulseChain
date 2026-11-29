# TASK — Post-Task Review, Verification & Soak-Unlock Audit
## Solana Token Audit / Holder Graph / Fee Intelligence Runtime Closure

## 1. Task Metadata

- **Repository:** `0x00SAM/DegenScope-V2-Production`
- **Target branch:** `main`
- **Task type:** post-implementation verification / same-agent remediation / soak-unlock audit
- **Priority:** P0
- **Primary remediation authority:** `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_RUNTIME_CLOSURE_REMEDIATION_TASK.md`
- **Original parent implementation authority:** `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_INTEGRATION_TASK.md`
- **Provider evidence authority:** `Resources-tracked/Pump_GMGN_probe.md`
- **Application layout/navigation authority:** `PYTHON_TREE.md`, then current source/config/schema
- **Implementation-plan authority:** the final revised implementation plan you executed after engineering review
- **Capital safety:** signer, broadcaster, live buy/sell, private-key signing and capital execution remain disabled/unreachable
- **Test policy:** focused tests may remain intentionally gitignored; do **not** alter `.gitignore` or force-add them solely for this verification task
- **Allowed final soak-unlock verdict:** `PASS — new soak unlocked`
- **Done-when:** every in-scope implementation and remediation obligation is source-reviewed, runtime-verified, repaired where necessary, and proven ready for a new production soak with no known local blocker, no dead/parallel implementation path, truthful point-in-time evidence semantics, and the enabled provider lifecycle exercised end to end.

---

# 2. Execution Directive

You have reported completion of the Solana Token Audit / Holder Graph / Fee Intelligence runtime-closure remediation. **Do not treat that completion report as proof.** Perform a fresh post-task verification against the actual current checkout.

This is not another design or research pass. Do not repeat HAR research, search for alternative providers, tune trading thresholds, or redesign the architecture unless the current implementation demonstrably contradicts the accepted contract.

Start by re-reading, in this order:

1. `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_INTEGRATION_TASK.md`
2. `Resources-tracked/prompts/DEGENSCOPE_SOLANA_TOKEN_AUDIT_HOLDER_FEE_INTELLIGENCE_RUNTIME_CLOSURE_REMEDIATION_TASK.md`
3. the **final revised implementation plan** that was approved after engineering review
4. `Resources-tracked/Pump_GMGN_probe.md`
5. `PYTHON_TREE.md`
6. current repository rules, config, schema and source
7. your own implementation walkthrough/completion report, treating it only as a list of claims to verify

Then inspect the actual diff and runtime. Do not verify from memory.

### Same-task remediation rule

If you find an in-scope defect, **fix it during this verification task and rerun the affected checks**. Do not return a list of known local defects and call the work complete. Do not create a downstream prompt to repair anything that belongs to the original implementation or remediation contract.

Only genuinely out-of-scope or external-provider limitations may remain at finalization.

---

# 3. Authority & Non-Negotiable Invariants

The following remain binding during verification:

- Migration 039 is immutable if already applied/checksummed.
- The corrective migration after 039 owns the canonical remediation DDL; do not introduce another parallel schema owner.
- Fresh databases and 039→corrective-migration databases must have **semantic schema parity**.
- There is one canonical normalized schema per concept; no old/new alias-column families remain live in parallel.
- Missing provider evidence remains `NULL` / unknown, never false-zero or false-safe.
- Pump is CALLGRAPH's direct primary audit source.
- Baseline ScopeDex is GMGN-first **after existing cheap gates**.
- Atlas Core is broad structural intelligence; Atlas Expansion is bounded and retains unbiased ordinary-token controls.
- Existing Pump client ownership is reused; no second Pump client.
- One GMGN HTTP lifecycle + one GMGN WSS lifecycle.
- One Atlas HTTP lifecycle + one shared Atlas Socket.IO lifecycle.
- Existing ScopeDex discovery/queue ownership remains authoritative.
- Existing Event Intelligence / CALLGRAPH / Pump outcome authorities remain authoritative; no fourth outcome engine.
- CALLGRAPH Strategy V3 remains explicitly pinned to Feature V4 for hard eligibility.
- Feature V5 remains research/shadow/retrospective and cannot create a second action fan-out.
- New holder/cluster/fee thresholds are not promoted to live suppressive trading gates during this task.
- Existing `max_coordinated_cluster_size`, cabal semantics, ScopeDex concentration semantics, Scalping/Fortress semantics and capital boundaries must remain unchanged unless the original task explicitly required otherwise.
- Pump, GMGN, Atlas and reconstructed concentration/fee semantics remain provider-qualified; do not collapse unlike measurements into one generic authority.

---

# 4. First Pass — Worktree, Commit & Diff Attribution

Before testing anything:

1. Record current `HEAD` SHA, working-tree status, remediation implementation commit(s), the base immediately before remediation, and any unrelated operator/user changes that must be preserved.
2. Review the complete production diff from the remediation base to current `HEAD`.
3. Build a changed-file inventory grouped by migrations/schema; contracts/models; repositories/persistence; Pump; GMGN REST/WSS; Atlas HTTP/Socket.IO/protobuf; holder graph/fusion/clustering; fee integrity; audit policy; CALLGRAPH runtime/features/outcomes; ScopeDex/baseline evaluators; Event Intelligence outcomes; application lifecycle/config; monitoring/health; tests/harnesses; documentation/runbooks.
4. For every changed production file answer: why was it changed, which requirement owns it, is it still needed, is another live path doing the same job, and did it alter unrelated business logic?

Do not proceed to PASS based only on tests without source-reviewing every changed production file.

---

# 5. Required Verification Matrix

Create a verification matrix with columns equivalent to:

| Requirement / Finding | Implemented seam | Source-reviewed | Runtime/test proof | Status | Notes/remediation |
|---|---|---|---|---|---|

It must cover:

1. all materially relevant original parent acceptance requirements;
2. all `TA-R001` through `TA-R046` findings;
3. all final closure conditions in the remediation task;
4. every corrective point in the approved revised implementation plan;
5. every production path exercised by the enabled-provider mini-soak.

A table/class/method merely existing is not proof. Verify producer, consumer, persistence and runtime reachability where applicable.

---

# 6. Migration, Schema & Persistence Verification — P0

## 6.1 Migration integrity

Verify Migration 039 has not changed; the corrective migration is the sole remediation DDL owner; `schema.sql` represents the final fresh-DB schema; migration ordering/checksums are valid; and no compatibility helper duplicates the corrective DDL.

## 6.2 Fresh vs upgraded parity

Using real temporary SQLite DBs prove:

- **Fresh:** empty DB → `apply_schema()` → final canonical schema.
- **Upgrade:** representative DB at 039 → corrective migration → final canonical schema.

Compare semantic parity: tables, canonical columns, types/nullability/default semantics, FKs, CHECKs, uniqueness and required indexes. Do not require textual DDL equality.

## 6.3 Repository CRUD

Execute every `TokenAuditRepository` read/write path against real migrated SQLite, including audit snapshots, holders, funding relationships, graph nodes/edges, graph membership, classifications, clusters/members, relationship classifications if separate, lineage, fee activity, policy evaluations, obligations, Atlas Expansion samples, outcome links and point-in-time reads.

Verify FK and uniqueness enforcement actually fires.

## 6.4 DB gates

Run and record:

```sql
PRAGMA integrity_check;
PRAGMA foreign_key_check;
```

Inspect `EXPLAIN QUERY PLAN` for hot as-of audit, graph/cluster, due-obligation, outcome-link and restart-reconstruction queries.

## 6.5 No duplicate schema semantics

Search for live parallel naming/authority such as `wallet` vs `wallet_address`, `rank` vs `holder_rank`, `percentage` vs `supply_pct_observed`, duplicate funding directions, duplicate lineage schemas, duplicate native/SOL fee authorities, or independent `snapshot_id` and `audit_snapshot_id`. Compatibility aliases may only resolve to one canonical identity.

---

# 7. Epistemics & Missingness Verification — P0

Create fixtures proving three states remain distinct: explicit zero/false, explicit nonzero/true, and field absent/unavailable.

Round-trip through:

`provider parser → normalized model → graph/fusion → repository → hydration → feature/policy`

for holder count/amount/percentage, Top-10, dev/sniper/bundler/insider/bot/fresh-wallet, mint/freeze authority, volume/activity and all fee fields.

Eliminate in these paths `or 0`, `or 0.0`, nullable boolean coercion to false, and decoding/schema fallbacks to numeric zero. `None -> SQL NULL`, `False -> 0`, `True -> 1`.

---

# 8. Pump Runtime Verification

Verify exact saved Pump contracts through the existing shared client: in-memory aggregate audit, detailed top holders, market activity, holder-PnL POST.

Prove holder amount, rank, dev/sniper/bundler, `enteredAt` and typed funding source survive; no second Pump client exists; fresh CALLGRAPH episodes schedule aggregate audit without blocking first action; holder-PnL has a bounded live producer and cluster-economics consumer; missed current-only Pump checkpoints remain missed; and initial/5m/15m/30m/60m/120m/240m obligations are durable/restart-safe.

Baseline ScopeDex must not retain the failed implementation's unconditional Pump aggregate audit.

---

# 9. GMGN REST & WSS Verification

## 9.1 REST parity

Using saved/redacted fixtures verify exact route, HTTP method, params/body and mapping for multi-token full info, token stat, holder stat, detailed holders, top buyers, token trades and multi-window token state.

Every deep route must have a bounded real consumer; dead client methods do not satisfy the task.

## 9.2 Microbatch/singleflight/cache

Prove cheap rejection creates zero GMGN work; multiple qualified mints batch; repeated same mint coalesces; TTL freshness is respected; max batch size is enforced; and batch wait remains within the configured decision budget.

## 9.3 WSS exact contract

Fixture-test every enabled channel's exact subscription/unsubscription payload and compact map. Verify `trf` remains trade fee, `r_fw` fresh-wallet semantics, one multiplexed socket, refcounted reasons, reconnect/resubscribe, staleness, final unsubscribe and no personal/authenticated channels. Force disconnect/reconnect.

---

# 10. Atlas HTTP / Protobuf / Socket.IO Verification

## 10.1 HTTP

Verify exact holder/link/intermediary/behavioral contracts and point-in-time cutoff behavior. Historical requests must preserve requested cutoff, provider-represented cutoff where available, received time, `available_at`, and historical/current capability. Later catch-up must never masquerade as live-available evidence.

## 10.2 Protobuf

Verify event-specific decoding from saved binary fixtures. Do not infer semantics from wire type. Test nested/repeated/packed fields where present, unknown fields/enums, malformed/truncated data, drift, and ensure undecodable numeric values remain unknown rather than zero.

## 10.3 Complete Socket.IO lifecycle

Exercise Engine.IO open, negotiated heartbeat, namespace connect, app subscription, binary packet announcement, attachment placeholders/count, subsequent bytes, complete binary assembly, live `holder:updated` / `transfer:new` decoding as applicable, ACK/error handling, disconnect, reconnect, resubscribe, unsubscribe and clean shutdown.

Prove binary frames are never discarded and exactly one shared Atlas Socket.IO lifecycle exists.

---

# 11. Atlas Core, Expansion & Holder-Graph Verification

## 11.1 Atlas Core

Prove broad qualified-cohort admission, not suspicious-token-only selection. Persist distinguishable denominator states for not eligible, eligible, attempted, completed, partial/truncated, provider unavailable and terminal failure.

## 11.2 Atlas Expansion

If bounded, prove deterministic versioned stable sampling with stratum, sampling probability, selection key, ordinary control cohort and sampled/not-sampled/unavailable/partial/completed states. Repeat after restart and prove selection stability.

## 11.3 Strong relationship classification

A private pair may union only for: same private funder; same private intermediary; reciprocal transfers; the same pair linked via >=2 distinct assets; or direct link corroborated by shared funder/private intermediary.

Prove one uncorroborated edge does not form a private cluster, behavioral tag alone does not union, common infrastructure does not union unrelated wallets, and generic `contract` tag alone does not mean Hidden/system. Persist pair-level reason/evidence/classifier version.

## 11.4 Hidden vs infrastructure

Verify private-cluster member, hidden/system holder, other/unclustered holder and infrastructure mediator are distinct. CEX/router/bridge mediation may suppress union without automatically classifying its balance as Hidden.

## 11.5 Cluster metrics

Verify private cluster count, clustered wallets/supply, largest/top3/top5 supply, Hidden, Other, infrastructure context, independent units, compression, cluster-adjusted Top-10, absolute/relative uplift, and reconciliation to **covered supply**:

`abs(holder_covered_supply - (private_cluster_supply + hidden_system_supply + other_unclustered_supply)) <= tolerance`

## 11.6 Cluster economics

Where coverage permits verify realized/unrealized PnL, cost basis, entry-time dispersion, synchronized buy/sell timing, buy/sell volume, net flow, activity share, priority/tip/separable-base footprint, fee/tip behavioral similarity and source coverage. Missing remains missing.

## 11.7 Lineage

Verify stable, new, disappeared, membership/supply change, multi-parent merge, multi-child split, overlap/Jaccard, additions/removals and supply delta with no fabricated IDs.

---

# 12. Fee Integrity Verification

Portable fee components are only: priority fee, builder/private-orderflow tip, and independently separable Solana base transaction fee.

For every used provider/route verify a semantic registry records raw field, normalized meaning, window/accumulation semantics, overlap/inclusion and adapter version.

Prove raw `tx_fee`/`gas` is not automatically base, GMGN `trf` is not base, no synthetic 5,000-lamport-per-trade base without qualifying evidence, provider total is not required to equal portable components, no invalid micro-lamports-per-CU inference remains, ratios use compatible windows, resets/corrections are explicit, and insufficient baseline returns `insufficient_baseline`.

---

# 13. CALLGRAPH V4/V5 Isolation & Runtime Reachability

Trace one fresh canonical episode end to end:

`call → episode → Pump audit + Atlas Core → persistence → V5 source bundle → V5 materialization → research/shadow consumer → outcome/research linkage`

Prove Strategy V3 explicitly reads V4; V5 is genuinely materialized; V5 readers explicitly request V5; optional audit absence does not poison V3; V5 selection is point-in-time safe; and repeated audit/V5 revisions cause **zero additional production action fan-out**.

For one episode with multiple V5 revisions assert no duplicate New Callout, shadow entry, clean outcome schedule, trade intent or episode transition caused solely by research evidence.

---

# 14. Baseline ScopeDex — Six Product Families

Build/verify a seam matrix for:

1. Argus Primary / Young Launchpad
2. Move confirmed
3. Mid Reheat
4. New Graduated Moving
5. Early social catalyst
6. Argus Ravn Og Pump / Scope Gainer

For each prove actual producer/evaluator → cheap gate → GMGN/Atlas admission → deadline → audit policy → longitudinal reuse → outcome authority → compact formatter.

Cheap rejection means zero GMGN/Atlas calls. Audit runs concurrently after admission. Late evidence remains unavailable-at-decision. Internal evaluation—not just formatting—uses the data. Unvalidated audit policy stays observe/shadow. Existing business rules remain intact.

---

# 15. Counterfactual Outcomes & Point-in-Time Linkage

At decision time freeze exact audit, cluster, fee and policy-evaluation IDs that were actually available. Live linkage requires source/event cutoff <= decision cutoff **and** `available_at <= decision_at`. Outcome maturity must never substitute latest evidence.

Historical Atlas catch-up has a separate research linkage and cannot replace live evidence.

Prove audit `would_reject` candidates remain in the existing Event Intelligence denominator, retain horizon outcomes, and do not create a parallel outcome system. Verify CALLGRAPH and Pump outcomes use the canonical repository/link contract with no stale direct SQL or broad swallowed exceptions.

---

# 16. Longitudinal Work, Restart & Idempotency

Verify obligations have stable semantic identity, target cutoff/horizon, due/next-attempt, state, attempts, lease owner/expiry, typed error/terminal reason, retry/backoff, priority and timestamps.

Test restart at: pending-before-claim; claimed-before-complete; provider-complete-before-persist; persist-before-obligation-complete; active subscriptions; Atlas binary event during disconnect.

After restart prove leases reclaim, completed work does not duplicate, subscription reasons reconstruct from durable state, one socket/provider remains, Pump missed checkpoints remain missed, Atlas historical catch-up preserves later availability, and Atlas Expansion sample selection remains deterministic.

---

# 17. Application Lifecycle, Degradation & Health

Boot the **real application composition** with controlled provider fixtures/stubs and GMGN + Atlas enabled. Exercise startup, providers, workers, subscriptions, call/candidate acquisition, persistence, policy/features/outcomes, forced failures, reconnect/recovery and shutdown.

Simulate timeout/network, 401, 403, 429, 5xx, schema drift, malformed payload/protobuf, stale streams and reconnect/circuit behavior. Optional provider failure must degrade capability without killing core incorrectly, looking falsely healthy, converting missing to safe zero, or retrying deterministic schema failures forever.

---

# 18. Queue, Concurrency & Backpressure

Confirm deliberate priority: fresh discovery/mandatory work → aggregate Pump/GMGN → Atlas Core → required checkpoints → Atlas Expansion/detailed holders/trades/PnL research.

Under burst prove discovery is not starved; cheap gates stay first; batch queues remain bounded; deep enrichment sheds before hot paths; durable work survives pressure; queue depth/age is observable; and required work is not silently dropped.

---

# 19. Existing Business Logic Preservation

Targeted regressions must prove unchanged ScopeDex raw/wallet-adjusted Top-10, existing holder concentration, `max_coordinated_cluster_size` semantics, existing cabal logic, Scalping/Fortress inputs, cheap filtering order, Strategy V3 core eligibility, alert dedupe/cardinality and capital/signing/broadcast reachability.

Atlas private clusters must remain distinct from existing similarly named metrics.

---

# 20. Configuration & Ownership Audit

Verify all new settings are centrally typed/configured: GMGN REST/WSS, Atlas HTTP/Socket.IO, Atlas Core/Expansion, deep-route/PnL admission, checkpoint horizons, queue/backpressure and audit policy mode. Search for hardcoded duplicates.

Providers may remain disabled in production rollout config, but enabled config must be complete and tested.

If Redis was touched, verify it uses existing repository-standard client/session/key/TTL patterns. If not touched, do not introduce Redis for this review. SQLite must continue through existing shared store/repository lifecycle, not ad-hoc per-request connections.

---

# 21. Cleanup & Dead-Path Audit

Remove safely task-created dead/duplicate code: old/new parallel columns; duplicate clients/sockets; obsolete routes/maps; unused method aliases; baseline unconditional Pump audit; dead V5 helpers; placeholder infrastructure addresses; duplicate config/policy thresholds; abandoned schema helpers; ad-hoc outcome SQL; broad silent exception paths; unused imports/constants/models; TODO/FIXME/stub/NotImplemented in owned runtime paths.

Historical read-only compatibility may remain only where required and must have no live writer.

---

# 22. Observability Verification

Confirm metrics/health expose route attempts/success/errors/latency; GMGN batching/cache/singleflight; 401/403/429/5xx/drift/circuit; stream state/staleness/reconnect; subscriptions/reasons; Pump coverage; Atlas Core/Expansion denominator coverage; graph/cluster counts/truncation/reconciliation; checkpoint due/completed/missed/late; fee compatible/incompatible/reset/insufficient baseline; audit-policy states by product family; outcome-link and counterfactual coverage; queue depth/age/backpressure.

Provider degradation must be visible without falsely marking core dead or coverage complete.

---

# 23. Required Enabled-Provider Mini-Soak

Run a deterministic local mini-soak using real application composition, real migrated SQLite, controlled enabled GMGN/Atlas transports, shared Pump fixtures, multiple CALLGRAPH episodes, baseline cheap reject + six product paths, repeated audit revisions, Atlas Core + Expansion/control, checkpoint advancement, forced disconnect/reconnect, one restart, and a shadow-rejected candidate whose outcomes are retained.

Demonstrate with deterministic row/cardinality assertions:

- one lifecycle owner/provider;
- no pre-cheap-gate GMGN/Atlas calls;
- CALLGRAPH first path does not await optional audit;
- V5 materializes while V4 stays hard-strategy authority;
- no V5 action duplication;
- provider nulls remain null;
- strong-evidence clusters/Hidden semantics are correct;
- fee semantics are isolated;
- decision-time evidence is frozen;
- historical Atlas evidence is separate;
- would-reject candidate remains measured;
- restart does not duplicate semantic rows;
- subscriptions reconstruct;
- health reflects degradation/recovery;
- clean shutdown succeeds.

---

# 24. Targeted Tests & Quality Gates

Do not run the prohibitively slow full repository suite solely for this review. Run focused suites for migrated CRUD, provider contracts, GMGN WSS, Atlas binary Socket.IO, strong clustering, Hidden/infrastructure, cluster economics/lineage, fee semantics, CALLGRAPH isolation/checkpoints, six baseline products, counterfactual outcomes, point-in-time linkage, restart/idempotency, degradation and the mini-soak.

If coverage is missing for owned behavior, add focused tests. Tests may remain intentionally gitignored.

Then run:

```bash
git status --short --untracked-files=all
git diff --stat
git diff --check
poetry run python -m compileall src
poetry run mypy src/
poetry run ruff check src/
poetry run black src/ --check
```

Use the current repository formatter command if it differs. Separate new/in-scope failures (fix now) from unrelated pre-existing failures (document exactly).

---

# 25. Mandatory Static Searches

Search production source/config/migrations for credentials/session/device literals; personal GMGN channels; duplicate Pump/GMGN/Atlas clients; per-token sockets; obsolete routes; ignored Atlas bytes; nullable evidence `or 0`; nullable booleans forced false; cross-provider total-fee merge; `trf` mis-mapping; synthetic base fee; invalid priority micro-lamports inference; V5→action fan-out; Strategy V3 “latest” rather than explicit V4; baseline generic Pump spend; direct outcome SQL; broad swallowed exceptions; placeholder infrastructure constants; TODO/FIXME/stub/NotImplemented in owned paths.

Every remaining hit must have a legitimate reason.

---

# 26. Required End-to-End Trace Proofs

Document at least these traces from the deterministic harness:

- **Trace A — Fresh CALLGRAPH:** call → episode → Pump audit → Atlas Core → persistence → V5 → research evaluation → frozen outcome link.
- **Trace B — Cheap-rejected baseline:** candidate → cheap rejection → zero GMGN/Atlas work.
- **Trace C — Qualified Argus Primary:** cheap pass → GMGN batch + Atlas Core concurrently → shadow policy → alert decision → frozen evidence → outcome tracking.
- **Trace D — Longitudinal:** initial evidence → checkpoint → WSS/Socket.IO update → cluster revision → follow-up/research context.
- **Trace E — Shadow-rejected audit candidate:** would_reject → production behavior unchanged → existing denominator retained → later outcome measured.
- **Trace F — Restart:** pending/claimed work + active subscriptions → restart → lease reclaim/subscription reconstruction → no duplicate semantic rows.

If any trace cannot be shown, the application is not ready for the new soak.

---

# 27. Same-Task Remediation Loop

For any failure: identify root cause; map it to the requirement; fix production completely; remove obsolete superseded path; add/update focused regression coverage; rerun failed and adjacent integration checks; rerun applicable static/type/lint gates; rerun mini-soak if persistence/lifecycle/cardinality changed.

Continue until local in-scope failures are closed. Do not call a local defect an external limitation.

---

# 28. New-Soak Unlock Criteria

A new production soak unlocks only if all are true:

1. all `TA-R001`–`TA-R046` are closed;
2. all remediation closure conditions pass;
3. no parent-contract runtime obligation remains locally incomplete;
4. fresh and upgraded DB paths pass;
5. all repository CRUD paths pass on real SQLite;
6. no false-zero/false-safe semantics remain;
7. exact Pump/GMGN/Atlas fixtures pass;
8. GMGN WSS reconnect/subscription passes;
9. Atlas binary Socket.IO lifecycle passes;
10. strong-evidence clusters pass;
11. cluster metrics reconcile to covered supply;
12. bounded cluster economics/lineage work where coverage exists;
13. portable fee semantics pass;
14. V5 has a real producer and research consumer;
15. Strategy V3 is explicitly V4;
16. V5 produces zero action-cardinality duplication;
17. all six baseline products have internal integration;
18. cheap-gate ordering/latency remain intact;
19. shadow-rejected candidates remain in the existing outcome denominator;
20. decision evidence freezes without future leakage;
21. longitudinal obligations execute/recover;
22. restart/replay is idempotent;
23. provider degradation/health is truthful;
24. backpressure preserves hot paths;
25. existing ScopeDex/Scalping/Fortress/cabal/concentration semantics are preserved;
26. capital remains disabled/unreachable;
27. no task-created dead/parallel runtime path remains;
28. focused tests/quality gates pass except precisely documented unrelated pre-existing failures;
29. enabled-provider real-composition mini-soak passes;
30. application starts, runs, reconnects/restarts and shuts down cleanly.

There is no local “mostly complete” soak unlock.

---

# 29. Required Verification Artifact

Commit/update one concise tracked verification artifact under `Resources-tracked/` (not the historical CALLGRAPH prompt pack) containing starting/final SHA; implementation range; verification matrix; DB results; provider results; mini-soak configuration/cardinalities; six traces; quality gates; fixes made during verification; genuine external limitations; final verdict.

It must contain executed evidence, not architecture restatement.

---

# 30. Final Report Format

## A. Verdict

Use exactly one:

- **`PASS — new soak unlocked`**
- **`FAIL — new soak remains locked`**

Do not use `CONDITIONAL_PASS` for local defects.

## B. Contract coverage

Report original requirements reviewed, `TA-R001`–`TA-R046` closure count, remediation closure conditions passed, and justified non-applicable items.

## C. Production implementation reviewed

List major production files/subsystems reviewed and whether duplicate/dead/parallel paths were found.

## D. Fixes during verification

For each: defect, root cause, path, regression coverage, result. If none, state so.

## E. Database proof

Fresh DB, 039→corrective upgrade, checksum, CRUD, integrity/FK, query plans.

## F. Provider proof

Pump, GMGN REST/WSS and Atlas HTTP/Socket.IO fixtures/lifecycle/reconnect/degradation.

## G. Graph/cluster proof

Strong-evidence cases, infrastructure suppression, reconciliation, economics, lineage.

## H. Fee proof

Portable semantics, incompatible-window handling, resets, insufficient baseline.

## I. CALLGRAPH proof

V4/V5 isolation, V5 runtime production, checkpoints, action-cardinality, frozen linkage.

## J. Baseline proof

Six product seams, cheap-gate zero-call, shadow policy, counterfactual outcome continuation.

## K. Restart / mini-soak proof

Composition, provider enablement, restart/reconnect, cardinalities, idempotency, clean shutdown.

## L. Quality gates

Exact test/type/lint/format/diff/static-search commands and results.

## M. Business-logic preservation

ScopeDex/concentration/cabal/Scalping/Fortress/Strategy-V3/capital semantics.

## N. Remaining risks / assumptions

Only genuine external provider instability/contract-change risk, unrelated pre-existing repository failures, and rollout settings intentionally disabled pending the real soak. Do not place known local incomplete implementation here.

## O. Soak instructions

If and only if PASS, state exact configuration/feature flags for the new soak, metrics to watch, and immediate abort/degradation conditions.

---

# 31. Final Principle

This review must prove the intelligence lifecycle is **real, point-in-time safe, restart-safe, latency-aware, provider-semantic-safe and empirically measurable** in the same application composition that will be soaked.

A table/parser/feature definition with no reachable producer/consumer is not implemented.
A provider path that works only while disabled is not verified.
A migration that passes `integrity_check` but cannot execute repository CRUD is not closed.
A cluster that cannot explain why wallets were unioned is not trustworthy.
An outcome linked to evidence available after the decision is not prospective evidence.
A V5 feature that duplicates actions is not isolated research.

**Only return `PASS — new soak unlocked` when the complete enabled runtime is demonstrably ready for the next soak.**
