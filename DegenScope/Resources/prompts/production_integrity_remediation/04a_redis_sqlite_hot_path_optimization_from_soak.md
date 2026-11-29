# Redis/SQLite Hot-Path Optimization From Soak Evidence

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_04a`
- **Coverage:** product-DNA gap `PD-HOTPATH`; depth extension for local-soak,
  provider-budget, and runtime-latency closure
- **Depends on:** prompts 01, 02, 03, and 03a; prompt-pack 05a and prompt-pack
  30 storage-soak artifacts
- **Primary output:** measured Redis/SQLite hot-path optimization that preserves
  SQLite durable authority and optional Redis semantics
- **Allowed production change:** bounded persistence/cache/provider-budget/
  worker/tests/spike changes justified by measured DegenScope load

## Objective and Business Context

Optimize DegenScope's hot read/write paths before the final local product soak.
The goal is not to migrate storage, copy TwitterFetcher, or create Redis
authority. The goal is to use the measured DegenScope soak evidence plus the
TwitterFetcher reference patterns to harden the current SQLite/Redis primitives
where the new Pump, ScopeDex, ScopeSocial, Argus/RAVN, ScopeWallet, and alert
loops or any other component in the modern degescope build creates real pressure.

`playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
proved that Redis coordination and SQLite soak posture are not absent:
`ProviderBudget` already has Redis-backed shared-budget state, `RedisCache`
already has claim/hash/list primitives, and the corrected soak result is
`KEEP SQLITE`. This prompt must improve that foundation only where measured
DegenScope evidence justifies it.

## Codebase Anchors

- `Resources/audits/audit_report.md:524-615` - local soak and lifecycle evidence
  findings whose closure depends on observable hot-path behavior.
- `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
  - required preflight map and false-positive guardrails.
- `Tracked_Resources/modern_degenscope_prd.md:2518-2535` - SQLite/Supabase/
  ScopeLab storage direction.
- `Tracked_Resources/modern_degenscope_prd.md:2557-2564` - launch/search/
  enrichment latency targets.
- `Tracked_Resources/modern_degenscope_prd.md:2630` - slow enrichment batching
  expectation.
- `Tracked_Resources/modern_degenscope_technical_design.md:431-532` - SQLite
  v1 posture, Redis budget coordination, soak measures, and move trigger.
- `Tracked_Resources/modern_degenscope_technical_design.md:455-479` -
  ProviderBudget and Redis deployment-wide coordination.
- `Resources/prompts/modern_degenscope_prompt_pack/05a_sqlite_connection_foundation_and_maintenance_boundaries.md`
  - one-owner SQLite/Redis authority baseline.
- `Resources/prompts/modern_degenscope_prompt_pack/30_sqlite_storage_soak_benchmark_and_postgres_gate.md`
  - representative storage soak and posture gate.
- `playground/out/sqlite_soak/summary.json` and
  `playground/out/sqlite_soak/summary.md` - corrected `KEEP SQLITE` soak
  evidence.
- `.vscode/python-style.md` and `AGENTS.md` - repo-local Python, lifecycle,
  SQLite/Redis, spike, and quality-gate rules.
- `src/degenscope_v2/persistence/store.py`, `src/degenscope_v2/persistence/sqlite.py`,
  `src/degenscope_v2/persistence/redis_cache.py`, and
  `src/degenscope_v2/contracts/provider.py` - live persistence/cache/budget
  boundaries.
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/sqlite_startup_lock.py`,
  `customer_runtime_store.py`, and `sqlite_maintenance.py` - reference patterns
  only; do not import or copy wholesale.

## Scope Contract

### In Scope

- Re-read corrected SQLite soak artifacts and summarize the current bottleneck
  baseline before editing code.
- Identify hot paths introduced or stressed by prompts 01-03a:
  source-family traces, Pump direct/attention, ScopeDex gainers/requalification,
  Twitter search/recheck, Argus/RAVN alert updates, ScopeWallet, and alert
  delivery/review traces.
- Add or adjust only measured, DegenScope-owned optimizations, such as:
  - missing SQLite indexes for accepted query patterns;
  - batched read/write helpers that keep transactions short;
  - cache key helpers or TTL-backed optional Redis acceleration;
  - ProviderBudget Redis-state hardening where the existing primitive is too
    lossy under multi-worker pressure;
  - queue/backlog age visibility;
  - read/write health metrics and operational status snapshots.
- Preserve SQLite as durable authority and Redis as optional cache/dedupe/queue/
  coordination support.
- Verify Redis-disabled, Redis-outage, stale/malformed Redis state, replay, lock
  contention, and maintenance-isolation behavior.
- Save sanitized artifacts under
  `playground/out/redis_sqlite_hot_path_optimization/`.

### Out of Scope

- Postgres/Timescale migration.
- Changing `busy_timeout=5000` without a new representative soak proving the
  change is required.
- Opening per-operation SQLite connections to avoid locks.
- Awaiting network/provider calls while holding a SQLite write transaction.
- Copying TwitterFetcher lock, mirror, script, timeout, or package layout.
- Making Redis a source of truth for trades, migrations, provider facts, safety
  decisions, or durable evidence.
- Raw copying a live WAL-mode SQLite database as proof.
- Remote production deployment or branch push.

### Non-Goals

- Do not optimize by deleting evidence, suppressing writes, or weakening replay.
- Do not hide Redis outages behind successful authoritative decisions.
- Do not treat one laptop benchmark as a universal scaling claim.
- Do not introduce generic Lua/pipeline machinery unless a DegenScope-specific
  benchmark proves the atomicity requirement and failure behavior.

## Behavior Contract

1. SQLite remains the authoritative source for durable events, evidence,
   decisions, alerts, positions, and migrations.
2. Redis acceleration is optional and every operation declares fail-open,
   fail-closed, or degraded/unknown semantics.
3. Any Redis mirror/cache value used for a read shortcut must include a version,
   UTC update timestamp or TTL, source key, and stale/malformed rejection path.
4. Multi-statement SQLite writes use `PersistenceStore.transactional()` and keep
   write locks short.
5. Batch optimizations must be replay-safe and idempotent.
6. ProviderBudget state must distinguish outage, budget exhaustion, lock busy,
   cooldown, and missing evidence.
7. Direct Bags/Pump persistence must remain available when optional Pump API,
   Twitter search, ScopeDex, or Redis paths are degraded.
8. Any optimization that changes read/write behavior must include a before/after
   artifact and a rollback note.

## Implementation Rules

- Start with evidence: open `playground/out/sqlite_soak/summary.md`, relevant
  profile reports, current store/cache/budget code, and the prompt 03a artifacts.
- Classify every proposed optimization as `required_by_measurement`,
  `nice_to_have_deferred`, or `rejected_false_positive`.
- Prefer one bounded primitive in `RedisCache` or `PersistenceStore` over raw
  Redis/SQLite calls scattered through providers.
- Keep transaction scopes short and never wrap provider/network calls inside
  `BEGIN IMMEDIATE`.
- Do not change operational defaults merely to make a benchmark pass.
- Treat TwitterFetcher as a canonical optimization reference pattern only after
  mapping its idea to DegenScope ownership, failure modes, and tests.
- Update `03_discrepancy_log.md`, `post_task_verification_runbook.md`, or
  downstream prompt wording only when implementation reality changes.

## Verification Plan

Run focused benchmarks/tests first, then source gates:

```bash
test -f playground/out/sqlite_soak/summary.md
test -f playground/out/sqlite_soak/summary.json
poetry run python playground/tests/sqlite_soak_benchmark.py --profile baseline
poetry run python playground/tests/sqlite_soak_benchmark.py --profile redis-outage-recovery
poetry run python playground/tests/sqlite_soak_benchmark.py --profile sqlite-lock-contention
poetry run pytest tests/ playground/tests/ -k "sqlite or redis_cache or provider_budget or persistence or scopedex or twitterfetcher or argus or ravn" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "aiosqlite.connect|busy_timeout|BEGIN IMMEDIATE|claim_once|hgetall|hset|pipeline|lua|ProviderBudget|RedisCache|wal_checkpoint|VACUUM" src tests playground Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md
```

Save sanitized artifacts:

```text
playground/out/redis_sqlite_hot_path_optimization/baseline_hot_path.md
playground/out/redis_sqlite_hot_path_optimization/optimization_matrix.md
playground/out/redis_sqlite_hot_path_optimization/sqlite_query_index_review.md
playground/out/redis_sqlite_hot_path_optimization/redis_semantics_matrix.md
playground/out/redis_sqlite_hot_path_optimization/provider_budget_state_review.md
playground/out/redis_sqlite_hot_path_optimization/post_optimization_soak_delta.md
playground/out/redis_sqlite_hot_path_optimization/reference_pattern_containment.md
playground/out/redis_sqlite_hot_path_optimization/rollback_notes.md
```

## Deliverables

- Baseline hot-path review tied to corrected soak artifacts.
- Bounded implementation changes only for measured bottlenecks.
- Tests proving SQLite authority, Redis outage semantics, replay/idempotency,
  ProviderBudget state behavior, contention handling, and direct-lane isolation.
- Saved artifacts under `playground/out/redis_sqlite_hot_path_optimization/`.
- Completion summary with changed files, behavior delta, command results, skipped
  checks with cause, discrepancy/runbook updates, sibling scan, and residual
  non-PASS items with owner/risk/confidence/effort/stop condition.

## Blocking Conditions

- Corrected SQLite soak artifacts are missing or internally contradictory.
- The proposed optimization would require Postgres/Timescale.
- The proposed optimization makes Redis authoritative for durable facts or
  safety decisions.
- The proposed optimization requires copying TwitterFetcher runtime code or
  changing DegenScope package layout.
- A benchmark cannot separate direct fast-lane persistence from optional
  enrichment/search pressure.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Gap | Upstream evidence | This prompt closes | Stop condition |
|---|---|---|---|
| Redis/SQLite optimization not absent but not load-hardened | Prompt-pack 05a/30, gap map, `summary.md` | Measured hot-path matrix and bounded changes | No before/after artifact or outage/replay proof. |
| ProviderBudget Redis coordination exists but may need hardening | `contracts/provider.py`, `RedisCache` | State review, multi-worker semantics, tests | Budget state cannot distinguish outage/exhaustion/lock/cooldown. |
| New social-market loop may add read/write pressure | Prompt 03a artifacts | Benchmarks include search/alert/update traces | 04 local soak would validate an unmeasured hot path. |
| TwitterFetcher reference patterns need containment | External reference only | DegenScope-owned mapping and no-runtime-import proof | Reference code is copied/imported or treated as authority. |

## Mandatory Claim Verification Gate

Before completion, re-open the corrected soak summary, prompt 03a artifacts,
store/cache/provider-budget code, changed files, and all new artifacts. State
which optimizations were accepted, which were rejected/deferred, how SQLite
authority and Redis optionality were preserved, and which local-soak checks
prompt 04 must rerun after these changes.
