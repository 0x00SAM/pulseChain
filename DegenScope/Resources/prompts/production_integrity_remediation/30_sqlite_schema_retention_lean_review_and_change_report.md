# SQLite Schema, Retention Lean Review, and Change Report

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_30`
- **Task type:** `verification` / gap audit (read-first, spike-measured, **report only**)
- **Priority:** P0
- **Finding coverage:** `LEAN-01` through `LEAN-10` (post–Prompt 25 lean gap); operational trigger `LEAN-MIGRATE-2026-07-17`
- **Depends on (context — do not re-implement Prompt 25):**
  - [`25_sqlite_durable_retention_pruning_and_storage_lifecycle.md`](25_sqlite_durable_retention_pruning_and_storage_lifecycle.md) — landed `PersistenceMaintenanceCoordinator`, day-based prune families, offline `scripts/sqlite_maintenance.py`
  - [`03_discrepancy_log.md`](../modern_degenscope_prompt_pack/03_discrepancy_log.md) — § **2026-07-11 — SQLite retention lifecycle defaults (Prompt 25)**
  - [`docs/knowledge-base/03-persistence.md`](../../../docs/knowledge-base/03-persistence.md) — clean-slate schema (~104 tables), max 30-day retention cap, VACUUM isolation rules
  - EI clean-slate dead-table work: `event_intelligence_replacement/21_substrate_cleanup_implementation.md`, `22_documentation_alignment.md`, `23_final_verification_closure.md`
  - [`14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md`](14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md) — deferred storage scaling / write amplification context
  - [`04a_redis_sqlite_hot_path_optimization_from_soak.md`](04a_redis_sqlite_hot_path_optimization_from_soak.md) — SQLite durable authority
  - [`AGENTS.md`](../../../AGENTS.md) / [`CLAUDE.md`](../../../CLAUDE.md) — SQLite/Redis authority, spike/artifact rules, no raw WAL copy
  - [`Resources/prompts/prompt_structure.md`](../prompt_structure.md) — verification prompt skeleton
  - [`Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`](../modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md)
- **Primary output:** **Lean Review Report** (chat forensic narrative) + machine-readable spike JSON under `playground/out/sqlite_lean_review/` + prioritized backlog for a follow-up **implementation** prompt (e.g. Prompt 31+)
- **Allowed change in this prompt:** `playground/tests/` spike scripts and `playground/out/sqlite_lean_review/` JSON fixtures only. **No `src/` or `config/` edits.** Do not run offline `VACUUM` against a live serve-owned DB in this prompt unless the operator has explicitly stopped services and authorized a destructive compaction probe; prefer read-only metrics first.
- **Product goal (verify feasibility):** steady-state local/dev `data/degenscope.db` in the **few-hundred-MB** range (target band **≤ ~300–400 MiB** after prune + offline VACUUM on a typical soak machine). Spike must state whether retention alone can hit that band or write-path reduction is also required.
- **Local development posture (authoritative for Prompt 30/31 recommendations):** DegenScope is still in **local development / soak**. The on-disk `data/degenscope.db` holds **disposable soak data only** — it is **not** a production customer database. **No data migrations are required** to reshape the schema for lean goals. When Prompt 31+ changes DDL (drop dead tables, slim columns, tighten indexes), the preferred operator path is: **stop serve → delete `data/degenscope.db` (+ `-wal`/`-shm`) → redeploy** so `schema.sql` / `apply_schema` recreates a clean slate. Do **not** invent multi-step `ALTER`/`COPY`/`DROP` data-migration plans solely to preserve soak rows. Retention/prune design still matters for **ongoing** soak growth after a clean slate.
- **Reference-only (patterns, not runtime dependencies):**
  - `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/sqlite_maintenance.py` — offline checkpoint / VACUUM / integrity / service-stop contract
  - `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/sqlite_backup.py` — online backup API (not raw `cp` of live WAL DB)
  - `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/monitor_store.py` — batched prune (`SQLITE_PRUNE_BATCH_SIZE = 5000`), schema hygiene drop-after-migrate
  - `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/sqlite_startup_lock.py` — exclusive lease ideas only (DegenScope has not adopted flock; do not import)
  - TF `config/config.yaml` “keep SQLite lean” framing and short forensic retention caps
- **Style / verification:** `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`

---

## Crash-recovery resume contract (2026-07-17 — **read first**)

A prior agent **crushed mid-session** after approving a plan and producing a
**first-pass** spike + JSON artifacts. Do **not** restart from a blank slate.
Treat this section as the authoritative handoff.

### Resume posture

| Item | Status |
| --- | --- |
| Task type | Still **verification / report-only** — no `src/` or `config/` edits |
| Approved approach | **Standalone** read-only spike (`playground/tests/spike_sqlite_lean_review.py`); **do not** retrofit or mutate Prompt 25 artifacts under `playground/out/sqlite_retention_audit/` |
| Spike module | **Already exists** — refine and re-run; do not rewrite from scratch unless the file is missing |
| First-pass artifacts | Present under `playground/out/sqlite_lean_review/` — **not acceptance-ready** until known defects below are fixed and the spike is re-run |
| Completion chat report | **Not delivered** — this is the remaining primary deliverable after a clean re-run |
| Production mutation | Still forbidden: no VACUUM, no `migrate_sqlite.py` against the live soak DB for this prompt, no offline compaction unless operator explicitly stops serve and authorizes |

### Approved plan decisions (locked)

1. One CLI spike:

```bash
poetry run python playground/tests/spike_sqlite_lean_review.py \
  --db data/degenscope.db \
  --schema src/degenscope_v2/persistence/schema.sql \
  --config config/config.yaml \
  --out playground/out/sqlite_lean_review
```

2. Required JSON artifacts (overwrite on re-run):
   `baseline_metrics.json`, `table_inventory.json`, `retention_coverage_matrix.json`,
   `writer_reader_matrix.json`, `payload_size_profile.json`,
   `steady_state_projection.json`, `compaction_readiness.json`
3. Inventory every non-internal schema table via live row counts + `dbstat`;
   **dynamically inspect columns** — never assume Prompt 25 names such as
   `payload_json` on tables that do not have them.
4. Retention coverage must derive from **live** coordinator families +
   `prune_`/`purge_` method bodies + YAML/config keys. Unmapped tables stay
   explicit `unbounded_unknown` until writer/reader/product evidence justifies
   `unbounded` (bounded contract) vs a Prompt 31 prune-family gap.
5. Recommend schema removal only when **both** writer and reader evidence are
   absent **after** a corrected multiline-aware source scan (see defects).
6. Projection scenarios: configured retention, ~7-day retention-only, and
   retention-plus-write/payload-reduction vs the **300–400 MiB** band.
   Verdicts: `CONFIRMED` | `NOT_FEASIBLE_WITH_RETENTION_ALONE` | `UNKNOWN`.
7. Local clean-slate wipe + redeploy remains the preferred schema-reshape path;
   no soak-preserving data-migration design.
8. Historical **6.51 GiB** (Prompt 25) is context only — never current truth.

### First-pass measurements (seed — **re-measure on resume**)

These came from the crashed session’s first spike run
(`generated_at` ≈ `2026-07-17T09:43:03Z`). The on-disk DB may have grown since;
**always re-measure** before the Lean Review Report.

| Metric | First-pass value | Notes |
| --- | --- | --- |
| Schema tables | **104** | Matches `CREATE TABLE` count in `schema.sql` |
| File size | ~**1753 MiB** (`size_bytes` 1_838_264_320) | Later host checks saw ~**2.2 GiB** — re-measure |
| `freelist_count` | **0** | Offline prune+VACUUM not reclaiming yet |
| WAL / SHM | Non-empty (tens of MiB WAL observed) | Compaction blocked while WAL non-empty / ownership unknown |
| Process ownership | **`unknown`** | `fuser` failed with namespace socket errors — **do not** upgrade to “stopped” without host-visible `pgrep`/`fuser` proof |
| Top tables (dbstat MiB) | `evidence_records` ~575, `source_decision_traces` ~257, `market_snapshots` ~179, `scope_review_decisions` ~122, `pump_creator_launch_history` ~73, `provider_events` ~62, `pump_signal_decisions` ~57, `intelligence_coordination_observations` ~55 | Re-rank after re-run |
| Fat columns (LENGTH) | `evidence_records.observed_value_or_value_ref` ~362 MiB, `market_snapshots.raw_json` ~161 MiB, `source_decision_traces.decision_context_json` ~114 MiB, `scope_review_decisions.evidence_ids_json` ~77 MiB | Still the leading payload hypothesis |
| First-pass coverage | Only **~16** `covered` / **~88** `unbounded_unknown` | **Inflated unknowns** — see defects; do not treat as final LEAN-01 matrix |
| First-pass projection | All scenarios `UNKNOWN` with huge “unknown recent writers” lists | Expected until coverage/writer scanners are fixed |
| Drop candidates (first pass) | 7 rows with empty writers/readers | **Likely false positives** — see defects; do not recommend DDL drop from this list |

### Known spike defects (must fix before accepting artifacts)

The crashed agent identified these **audit-tool** bugs mid-edit. Fix them in
`playground/tests/spike_sqlite_lean_review.py`, then **fully re-run** the CLI so
all seven JSON files share one `generated_at`.

1. **Prune-method extraction over-scoping** — method-body slicing must not cross
   into unrelated `async def` methods. Table literals attributed to the wrong
   prune owner corrupt coverage.
2. **Retention family mapping incomplete** — `FAMILY_METADATA` lacked per-family
   `tables` lists / coordinator tuple parsing was weak, so live pruned tables
   (e.g. `groq_evaluations`, `market_snapshots`, `source_decision_traces`,
   `scope_review_decisions`, pump audit subset) appeared as
   `unbounded_unknown` with `coordinator_family_present: false`. Parse
   `PersistenceMaintenanceCoordinator.maintenance_tick` family tuples as truth
   and map each prune owner’s SQL tables explicitly.
3. **Writer/reader scanner misses multiline SQL** — f-string / concatenated
   `INSERT INTO` / `FROM` across lines produced false `drop_candidate=true`
   (e.g. live tables like `pump_feature_snapshots`, `pump_candidate_transitions`,
   `tradeability_decisions`). Require a multiline-aware scan (or AST/sql
   string join) before any DROP recommendation.
4. **Process probe must stay fail-closed** — if `fuser`/`lsof` errors or
   namespace visibility fails, `process_ownership.status` remains `unknown` and
   `vacuum_allowed_now` stays `false`. Prefer host `pgrep -af degenscope` as
   supplementary evidence in chat, but never claim “serve stopped” from a
   failed probe.
5. **Timestamp / connection metadata** — ensure ISO timestamps and read-only
   open (`mode=ro` / URI) are consistent; do not leave write-capable handles
   open on the soak DB.

### Artifact quality gates (acceptance blockers)

Reject the spike run (and do not write the Lean Review Report yet) if any hold:

- `retention_coverage_matrix.json` still marks coordinator-pruned tables such as
  `groq_evaluations`, `market_snapshots`, `source_decision_traces`,
  `scope_review_decisions`, `provider_events`, or `evidence_records` as
  `unbounded_unknown`
- `writer_reader_matrix.json` marks a table `drop_candidate=true` while
  `rg` in `src/degenscope_v2` clearly shows INSERT/SELECT for that table
- `baseline_metrics.json` / `compaction_readiness.json` claim serve is stopped
  while ownership evidence is error/`unknown`
- Any required JSON file is missing or fails `json.load`
- `git status --short src/ config/` is non-empty from this task

### Resume checklist (execute in order)

1. Re-open this prompt + live anchors in the Mandatory Claim Verification Gate.
2. Confirm spike path exists; if missing, recreate per Spike Reference Matrix
   (still standalone — leave Prompt 25 audit untouched).
3. Fix the known spike defects above.
4. Re-measure process ownership on the **host** (`pgrep -af 'degenscope|uvicorn'`;
   optional `fuser`/`lsof` on `data/degenscope.db`). Record
   `process_ownership_unknown` if unclear.
5. Re-run the spike CLI; overwrite `playground/out/sqlite_lean_review/`.
6. Validate every JSON file parses; run artifact quality gates.
7. Produce the **chat** Lean Review Report (outline below) with LEAN-01…LEAN-10
   statuses, feasibility verdict, and P0/P1/P2 backlog using proposed owners
   such as `31_retention_gap_closure`, `31_payload_write_amplification`,
   `31_clean_slate_schema_hygiene`, `31_offline_compaction_migrate`.
8. Draft discrepancy-log text only (do not apply).
9. Confirm no `src/` / `config/` diffs; `python -m py_compile` on the spike;
   `git diff --check` on touched tracked files if any prompt markdown changed.

### Explicit non-actions on resume

- Do not treat first-pass `unbounded_unknown` counts or `drop_candidate` lists as
  final findings.
- Do not run `scripts/sqlite_maintenance.py`, `VACUUM`, or `migrate_sqlite.py`
  against the current DB for this prompt.
- Do not invent soak-preserving `ALTER`/`COPY` migrations.
- Do not re-implement Prompt 25; only audit residual lean gaps.

---

## Prior Investigation Summary (re-verify — do not treat as current truth)

Treat the following as **seed context**. Every size, row count, and freelist figure must be re-measured against the live local `data/degenscope.db` (or an operator-provided quiesced backup) before ranking recommendations.

### Operational trigger (2026-07-17 — `LEAN-MIGRATE-2026-07-17`)

| Observation | Detail | Status |
| --- | --- | --- |
| Deploy blockage | `scripts/deploy_development.sh` step `[4/6]` ran `scripts/migrate_sqlite.py` for **~6 minutes** before serve came up | investigation-verified (redeploy session) |
| Database file size | Local `data/degenscope.db` ~**1.3 GiB** at migrate session; first lean spike ~**1.75 GiB**; host later ~**2.2 GiB** | **re-measure required** on every resume |
| WAL/SHM | Non-empty WAL/SHM sidecars present during migrate and first lean spike | re-measure required |
| Post-start health | Serve started cleanly after migrate; pipelines healthy | investigation-verified |
| Local soak DB | Disposable soak artifact; **safe to delete** for a clean-slate restart after schema edits | operator-confirmed (this prompt) |
| Crash-recovery | Prior Prompt 30 agent crushed after first spike run; resume from spike + defect list above | operator-confirmed |

### Local clean-slate allowance (simplifies schema change recommendations)

| Rule | Detail |
| --- | --- |
| Environment | Local development / soak only — not a production deploy DB |
| Soak data value | Forensic soak rows are **expendable**; preserving them is not a product requirement |
| Schema change path | Prefer **edit authoritative `schema.sql` (and related code) → wipe local DB → redeploy** over writing numbered data-migration scripts to transform existing soak rows |
| What still needs design | Retention/prune/payload policy so the **next** soak does not re-grow to multi-GB; offline VACUUM remains useful if wipe is deferred |
| What not to over-engineer | Do not block lean recommendations on “how to migrate 1.3 GiB of soak data in place”; do not require `ON DELETE` gymnastics solely to protect soak history |

### Prompt 25 historical audit (2026-07-11 — stale snapshot)

| Observation | Detail | Status |
| --- | --- | --- |
| File size | **6.51 GiB**; `freelist_count = 0` | **stale** — re-measure |
| Root cause then | ~2-day soak write amplification + incomplete retention (pre-coordinator) | partially addressed by Prompt 25 |
| Top tables by dbstat | `evidence_records` ~28%, `source_decision_traces` ~20%, `pump_creator_launch_history` ~10%, `scope_review_decisions` ~5.6%, `pump_signal_decisions` ~5.5%, `market_snapshots` ~5%, `provider_events` ~4.1% | **stale** — re-rank |
| Daily insert rates (then) | ~300k/day traces; ~250k/day pump signals; ~240k/day evidence | re-measure |
| Fat JSON | `evidence_records.observed_value_or_value_ref`, `source_decision_traces.decision_context_json`, `market_snapshots.raw_json`, scope/pump JSON columns | still relevant hypothesis |

### What Prompt 25 already landed (repo-verified — confirm still live)

| Seam | Expected location |
| --- | --- |
| Central orchestrator | `src/degenscope_v2/persistence/maintenance_coordinator.py` (`PersistenceMaintenanceCoordinator`, ~300s tick) |
| Lifecycle registration | `src/degenscope_v2/web/main.py` |
| Config surface | `persistence.maintenance.*`, `persistence.retention.*` in `config/config.yaml` + `PersistenceRetentionConfig` in `core/config.py` |
| Offline compaction script | `scripts/sqlite_maintenance.py` (refuse non-empty WAL unless `--i-know-service-stopped`) |
| Max retention cap | `Field(..., le=30)` on day-based retention fields; `0` = skip family |

### Suspected residual lean gaps (hypotheses for this audit)

These are **not** proven failures. Confirm or refute with live `dbstat`, writer/reader greps, and retention-coverage matrix:

1. Tables with **no prune path** still grow unbounded (trading history, wallet evidence, event processing ledger, scope reports/lifecycle, pump FSM/outcomes, EI narrative/media/coordination, exit tracking, ATA queue).
2. **Pruned** high-volume tables still oversized because retention windows are longer than product usage, or write amplification remains multi-GiB/week.
3. **Fat JSON** columns dominate page size even when row counts are moderate.
4. Config keys exist without implementation (`market_snapshots_raw_json_strip_after_days`, `pumpfun.intelligence.observation_retention_seconds`).
5. Dead / orphan tables or soft-delete without physical delete (narrative `forgotten_at`, residual `entity_graph_*` on old DBs).
6. Offline prune+VACUUM not run after Prompt 25 → file size stays large even if freelist grew.
7. `migrate_sqlite.py` / full `apply_schema` + `verify_schema_integrity` remains expensive at current size.
8. Doc/config drift vs discrepancy-log Prompt 25 defaults (e.g. provider/groq day defaults).

---

## Objective and Business Context

Operators need local soak databases that stay **lean enough** for fast migrate/deploy and practical disk use, without weakening SQLite durable authority or operator-critical trading/alert replay.

Prompt 25 closed the “no centralized retention” gap. This prompt answers: **what still needs to change** so steady-state size can approach a few hundred megabytes, and which changes are retention, payload slim, write-path reduction, dead-table retirement, or offline compaction.

Because this is still **local soak**, the auditing agent must treat schema-shape recommendations as **clean-slate friendly**: recommend dropping dead tables / slim columns from `schema.sql` and wiping the local DB rather than designing soak-preserving data migrations.

**Business outcomes:**

- Evidence-backed inventory of every user table’s size, growth rate, and retention coverage
- Clear P0/P1/P2 backlog for Prompt 31+ (implementation), with FK/safety constraints
- Explicit verdict: few-hundred-MB achievable via retention+VACUUM alone **or** also requires write amplification cuts
- No production code changes in this prompt

---

## Investigation Findings Matrix

Seed findings. The auditing agent must mark each **CONFIRMED / PARTIAL / REFUTED / UNKNOWN** with live evidence paths.

| ID | Suspected finding | Evidence anchors to verify | Production implication if confirmed |
| --- | --- | --- | --- |
| LEAN-01 | Tables with **no** day-based or TTL prune path | `schema.sql` vs `maintenance_coordinator.py` family list vs `store.prune_*` / intelligence / social repos | New prune families or explicit `unbounded` policy with justification |
| LEAN-02 | Pruned tables still dominate dbstat | Live dbstat + `retention_coverage_matrix.json` + daily insert rates | Shorten TTLs, reduce write rate, or slim payloads |
| LEAN-03 | Fat JSON/text columns drive MiB | LENGTH aggregates on evidence / traces / `market_snapshots.raw_json` / scope review / pump JSON | Payload slim, truncate, or archive policy (respect Prompt 25 `raw_json` spike block unless re-proven) |
| LEAN-04 | Config keys without SQLite impl | `market_snapshots_raw_json_strip_after_days` in `core/config.py` (no yaml/impl); `pumpfun.intelligence.observation_retention_seconds` | Implement, remove, or document as deferred |
| LEAN-05 | Dead/orphan tables or soft-delete without DELETE | Grep writers/readers for `entity_graph_*`, narrative tables, residual EI eval tables; `forgotten_at` without prune | Prefer **remove from `schema.sql` + wipe local soak DB** (no soak data migration); optional one-off offline DELETE only if wipe is deferred |
| LEAN-06 | Index footprint disproportionate | dbstat index vs table pages; query grep for unused indexes | Defer index drops unless query-proven unused (prefer Prompt 31+ with soak) |
| LEAN-07 | Offline compaction readiness | `freelist_count`, WAL size, whether `scripts/sqlite_maintenance.py` has been run post-25 | Operator runbook: stop → prune → VACUUM → restart |
| LEAN-08 | Migrate / `apply_schema` cost | Wall time of `migrate_sqlite.py`; `verify_schema_integrity` cost | Fast-path or compact-before-migrate recommendation |
| LEAN-09 | Doc/config drift | Discrepancy log Prompt 25 defaults vs live `config/config.yaml` vs KB | Align docs or record intentional drift |
| LEAN-10 | Steady-state vs ≤few-hundred-MB goal | `steady_state_projection.json` at current insert rates × proposed policies | Gate Prompt 31 scope: retention-only vs write-path work |

### Candidate no-prune / partial-prune tables (confirm with greps)

**High suspicion (LEAN-01):** `wallet_evidence`, `event_processing_ledger`, `event_consumer_offsets`, `feed_coverage_windows`, `scope_reports`, `scope_candidate_memory_snapshots`, `scope_candidate_lifecycle_*`, `scope_report_deliveries`, `trades_taken`, `positions`, position lifecycle tables, `trade_volume_ledger`, `tokens` / identity tables, `twitter_profiles`, `twitter_monitors`, `pump_candidate_states`, `pump_candidate_transitions`, `pump_outcomes`, `pump_calibration_runs`, `pump_operator_reviews`, `pump_closure_matrix`, `pump_policy_promotion_decisions`, `pump_attention_exit_tracking`, `scopedex_gainer_exit_tracking`, `intelligence_evidence` (orphan risk after parent prune), `intelligence_media_*`, `intelligence_coordination_observations`, `intelligence_narrative_*`, `ata_cleanup_queue`.

**Already pruned families (LEAN-02 — re-measure sizes):** social working set TTL; `evidence_records`; `provider_events`; pump audit subset; `scope_review_decisions`; `scopedex_requalification_decisions`; `source_decision_traces`; `groq_evaluations`; `market_snapshots`; `token_events`; intelligence research ledger; signal outcomes; author alpha; `latency_samples`; `alerts_sent`; catalyst clusters; opportunity audit; trade policy audit; copycat meta.

**RET-15 / protected (do not recommend auto in-place prune without explicit policy):** `pump_candidate_transitions`, `pump_outcomes`, `runner_outcomes` (`ON DELETE RESTRICT`); treat `trades_taken` / `positions` carefully for **live file prune**. Whole-DB **wipe** of local soak is allowed and preferred when reshaping schema.

---

## Codebase Anchors

### Live (must open same-day)

- `src/degenscope_v2/persistence/schema.sql`
- `src/degenscope_v2/persistence/sqlite.py` — `open_sqlite`, `apply_schema`, `verify_schema_integrity`
- `src/degenscope_v2/persistence/store.py` — all `prune_*`, `_chunked_delete_before_cutoff`, `_PUMP_AUDIT_TABLES`
- `src/degenscope_v2/persistence/maintenance_coordinator.py`
- `src/degenscope_v2/persistence/intelligence_repository.py` — intelligence prune methods; narrative soft-delete
- `src/degenscope_v2/persistence/social_working_set_repository.py`
- `src/degenscope_v2/persistence/copycat_meta_repository.py` — `purge_expired_runners`
- `src/degenscope_v2/core/config.py` — `PersistenceRetentionConfig`, `PersistenceMaintenanceConfig`
- `config/config.yaml` — `persistence.retention.*`, `scopedex.snapshot_retention_days`, `trading.coordinator.data_retention_days`, substrate retention days
- `scripts/sqlite_maintenance.py`, `scripts/migrate_sqlite.py`, `scripts/deploy_development.sh`
- `src/degenscope_v2/web/main.py` — maintenance coordinator registration
- `data/degenscope.db` — local investigation target (do not commit)

### Prior artifacts (reuse methodology; re-run metrics)

- `playground/tests/spike_sqlite_lean_review.py` — **in-progress Prompt 30 spike** (fix defects, then re-run)
- `playground/out/sqlite_lean_review/` — first-pass JSON (**not** acceptance-ready until quality gates pass)
- `playground/out/sqlite_retention_audit/` (Prompt 25; leave unchanged; may be absent/gitignored)
- Discrepancy log Prompt 25 entry

### Reference-only

- Twitter-Fetcher paths listed in Task Metadata

---

## Scope Contract

### In Scope

- Phase 0 read-only spikes on available local DB (or quiesced backup)
- Full table inventory + retention coverage matrix for every user table
- Writer/reader proof for dead-table and drop candidates
- Payload size profile for fat columns
- Steady-state projection vs ≤few-hundred-MB goal
- Compaction readiness assessment (freelist / need for VACUUM) — including “wipe DB instead” as a first-class local option
- Migrate-time risk note (and wipe-before-redeploy as the preferred local remediation when schema changes)
- Lean Review Report in **task completion chat**
- Machine-readable JSON under `playground/out/sqlite_lean_review/`
- Prioritized P0/P1/P2 backlog mapping each LEAN-* → proposed Prompt 31+ work items
- Draft discrepancy-log rows for any **intentional** policy recommendations (do not apply config changes here)

### Out of Scope

- Implementing prune methods, DDL drops, config default changes, or VACUUM in production code
- Postgres / Timescale migration
- **Inventing soak-preserving data migrations** (`ALTER`/`COPY`/`DROP` row transforms) for local `data/degenscope.db` — wipe + recreate is enough
- Importing Twitter-Fetcher flock lease or TF scripts into DegenScope
- Hot-path VACUUM
- Remote production deploy
- Changing `PRAGMA busy_timeout`
- Dropping indexes without query proof (recommend only)

### Non-Goals

- Do not re-derive Prompt 25 from scratch — consume coordinator as current truth and audit **gaps**
- Do not treat 6.51 GiB / 2026-07-11 counts as current without re-measure
- Do not raw-copy a live WAL-mode DB as proof (`AGENTS.md`)
- Do not recommend DROP TABLE without zero live writer **and** reader proof
- Do not conflate Redis TTLs with SQLite retention
- Do not treat local soak trading/outcome rows as irreplaceable production history — whole-DB wipe is allowed; live **in-place** prune of outcome tables while retaining the same file still needs explicit Prompt 31+ policy (RET-15)

---

## Spike Reference Matrix

| Deliverable | Spike module (create under `playground/tests/`) | Artifact path | Gates |
| --- | --- | --- | --- |
| Baseline size metrics | `spike_sqlite_lean_review.py` (or split modules) | `playground/out/sqlite_lean_review/baseline_metrics.json` | file bytes, `page_count`, `page_size`, `freelist_count`, WAL/SHM bytes, process ownership note |
| Table inventory | same | `playground/out/sqlite_lean_review/table_inventory.json` | every user table: rows, dbstat MiB, avg bytes/row; ranked |
| Retention coverage | same + code grep | `playground/out/sqlite_lean_review/retention_coverage_matrix.json` | per table: `(retention_days\|ttl\|unbounded)`, timestamp column, prune owner, cadence, config key |
| Writer/reader matrix | grep + optional SQL | `playground/out/sqlite_lean_review/writer_reader_matrix.json` | for each LEAN-01/LEAN-05 candidate: production modules that INSERT/UPDATE/SELECT |
| Payload profile | same | `playground/out/sqlite_lean_review/payload_size_profile.json` | LENGTH aggregates on fat columns; total MiB contribution |
| Steady-state projection | same | `playground/out/sqlite_lean_review/steady_state_projection.json` | daily insert rates × current and proposed policies → projected MiB; compare to 300–400 MiB band |
| Compaction readiness | same | `playground/out/sqlite_lean_review/compaction_readiness.json` | whether freelist suggests reclaim; whether offline prune+VACUUM is recommended; **do not VACUUM live** |

**Spike hard rules:**

- Poetry: `poetry run python playground/tests/...`
- Redact secrets; no private keys or tokens in JSON
- Forensic narrative in **chat only** — no markdown reports under `playground/out/`
- Prefer read-only `sqlite3` / `aiosqlite` against a **stopped** serve DB, or a controlled backup produced while quiesced; if serve is running, use documented read-only query posture and record contention risk
- Do not import `playground/tests` from production code
- **Resume rule:** refine the existing spike; do not delete first-pass artifacts until the replacement re-run succeeds (overwrite in place is fine)
- **Scanner honesty:** multiline SQL + correct prune-method body bounds are mandatory before DROP / unbounded claims (see Crash-recovery resume contract)
- Leave Prompt 25 `sqlite_retention_audit` artifacts untouched for reproducibility

---

## Behavior Contracts (audit behaviors)

### 1. Phase 0 — Live baseline (mandatory first)

**Current:** Prompt 25 metrics are stale; migrate latency observed at ~6 min on ~1.3 GiB.

**Required:** Produce `baseline_metrics.json` + `table_inventory.json` on the live target DB; record whether `degenscope --serve` holds the file.

**Pattern reference:** Prompt 25 Prior Investigation Summary methodology; TF maintenance script metrics fields (`page_count`, `freelist_count`).

### 2. Retention coverage completeness

**Current:** `PersistenceMaintenanceCoordinator` owns a fixed family list.

**Required:** Every `schema.sql` user table appears in `retention_coverage_matrix.json` with either a prune path or an explicit `unbounded` justification tied to a bounded read/product contract (e.g. open positions, ACL lists).

**Pattern reference:** TF “keep SQLite lean” + every forensic table has retention days + prune owner.

### 3. Dead-table / soft-delete honesty

**Current:** Clean-slate removed many legacy tables from DDL; residuals may remain on disk or as soft-delete.

**Required:** Writer/reader matrix proves drop candidates; never recommend DROP on live writers. For confirmed dead tables, Prompt 31+ recommendation is **remove from `schema.sql` + stop serve + delete local DB (+ WAL/SHM) + redeploy** — not a soak-row data migration.

**Pattern reference:** EI prompts 21–23 clean-slate; local wipe is simpler than TF migrate-then-drop because soak data is disposable.

### 4. Payload and write amplification

**Current:** Fat JSON columns and high insert rates known historically.

**Required:** Quantify current top contributors; separate “too many rows” vs “rows too fat”; note Prompt 25 spike that blocked `raw_json` strip unless re-proven safe.

### 5. Compaction, wipe, and migrate risk

**Current:** `scripts/sqlite_maintenance.py` exists; operators may not have run it; migrate is slow on large soak files.

**Required:** Rank local options explicitly:
1. **Preferred for schema reshape / immediate size reset:** stop serve → delete `data/degenscope.db` (+ `-wal`/`-shm`) → redeploy (clean slate from `schema.sql`)
2. **If wipe deferred:** stop serve → `scripts/sqlite_maintenance.py` prune + VACUUM → restart
3. Estimate migrate-time risk if the large soak file is kept

**Pattern reference:** DegenScope `sqlite_maintenance.py` WAL guard; local clean-slate allowance above.

### 6. Feasibility verdict for ≤few-hundred-MB

**Required:** Explicit CONFIRMED / NOT_FEASIBLE_WITH_RETENTION_ALONE / UNKNOWN with numbers from `steady_state_projection.json`.

---

## Acceptance Criteria

1. Crash-recovery resume contract followed (existing spike refined; Prompt 25 artifacts untouched).
2. Known spike defects fixed; artifact quality gates pass on a fresh re-run.
3. All LEAN-01…LEAN-10 rows have a status and evidence citation from **post-fix** artifacts.
4. All spike artifacts listed in the Spike Reference Matrix exist (or a hard environment blocker is recorded with cause).
5. Chat Lean Review Report includes:
   - executive verdict (≤few-hundred-MB feasibility)
   - top-20 tables by MiB
   - retention coverage summary (covered / unbounded / gap)
   - dead-table candidates with proof (no false-empty writer/reader drops)
   - write-amplification hotspots
   - recommended TTL / prune-family / payload-slim / compaction actions
   - offline maintenance runbook steps **and** wipe+redeploy ranking
   - migrate-time risk
   - P0/P1/P2 backlog for Prompt 31+ (suggested owners: `31_retention_gap_closure`, `31_payload_write_amplification`, `31_clean_slate_schema_hygiene`, `31_offline_compaction_migrate`)
6. No `src/` or `config/` diffs from this prompt.
7. Requirement traceability checklist completed (below).
8. Blocking conditions respected.

---

## Verification Plan

```bash
# Resume: confirm handoff surfaces
test -f playground/tests/spike_sqlite_lean_review.py
ls playground/out/sqlite_lean_review/

# Inventory schema vs prune owners (adjust paths after claim gate)
rg -n "CREATE TABLE" src/degenscope_v2/persistence/schema.sql | wc -l
rg -n "prune_|purge_expired|maintenance_tick" src/degenscope_v2/persistence/
rg -n "market_snapshots_raw_json_strip|observation_retention_seconds" src/ config/
pgrep -af 'degenscope|uvicorn' || true

# Compile + re-run spike after defect fixes
poetry run python -m py_compile playground/tests/spike_sqlite_lean_review.py
poetry run python playground/tests/spike_sqlite_lean_review.py \
  --db data/degenscope.db \
  --schema src/degenscope_v2/persistence/schema.sql \
  --config config/config.yaml \
  --out playground/out/sqlite_lean_review

# Artifact quality spot-checks (must not fail known false-negative patterns)
python - <<'PY'
import json
from pathlib import Path
root = Path("playground/out/sqlite_lean_review")
for name in [
    "baseline_metrics.json",
    "table_inventory.json",
    "retention_coverage_matrix.json",
    "writer_reader_matrix.json",
    "payload_size_profile.json",
    "steady_state_projection.json",
    "compaction_readiness.json",
]:
    json.loads((root / name).read_text())
cov = json.loads((root / "retention_coverage_matrix.json").read_text())
by_table = {row["table"]: row for row in cov["tables"]}
for must_cover in (
    "evidence_records",
    "provider_events",
    "groq_evaluations",
    "market_snapshots",
    "source_decision_traces",
    "scope_review_decisions",
):
    status = by_table[must_cover]["status"]
    assert status == "covered", (must_cover, status)
print("artifact_quality_gate_ok")
PY

# Confirm no production edits
git status --short src/ config/
git diff --check
```

No mandatory `mypy`/`black`/`ruff` on `src/` for this prompt. If Python under
`playground/tests/` is changed, keep it typed enough to run cleanly under Poetry
and compile-clean via `py_compile`.

---

## Deliverables

1. **Chat: Lean Review Report** (forensic narrative — primary operator deliverable)
2. **Spike JSON** under `playground/out/sqlite_lean_review/`
3. **Prioritized backlog** table: finding id → severity → proposed Prompt 31+ owner slug → recommended change type (`retention` | `payload_slim` | `write_path` | `ddl_drop` | `compaction` | `docs_drift`)
4. **Draft discrepancy-log entries** (text only; do not apply unless a sibling docs prompt owns it)
5. **Requirement traceability checklist** + final verification summary

---

## Blocking Conditions

Block recommendations (and record the block) when:

- live DB is unavailable and no quiesced backup exists (for size audit — wipe recommendations still allowed if file presence is confirmed)
- a DROP-from-schema recommendation lacks writer/reader proof
- VACUUM is proposed while serve owns the DB
- Prompt 25 static sizes are used as current truth without re-measure
- **In-place** prune of RET-15 outcome/lifecycle tables is recommended without an explicit Prompt 31+ policy (whole-DB wipe for local soak is **not** blocked by RET-15)
- raw WAL `cp` would be used as evidence
- a recommendation invents soak-preserving data migrations as a prerequisite for lean schema changes
- first-pass (pre-fix) spike artifacts are used as final LEAN findings without re-run after the known scanner defects are fixed
- `drop_candidate=true` recommendations are made without a multiline-aware writer/reader proof (or a confirming `rg` check)

---

## Traceability Map

| Requirement | Implemented by (audit) | Verified by | Gaps / follow-up |
| --- | --- | --- | --- |
| Re-measure live DB size and freelist | Phase 0 baseline spike (re-run after crash-recovery fixes) | `baseline_metrics.json` | Prompt 31 if compaction needed |
| Inventory all tables + sizes | table inventory spike | `table_inventory.json` | — |
| Map retention coverage / gaps | coverage matrix + coordinator grep (no false-unknown pruned tables) | `retention_coverage_matrix.json` + artifact quality gate | Prompt 31 prune families |
| Prove dead-table candidates | writer/reader matrix (multiline-aware; no false drops) | `writer_reader_matrix.json` | Prompt 31 DDL / wipe |
| Quantify fat payloads | payload profile | `payload_size_profile.json` | Prompt 31 slim / re-spike raw_json |
| Project steady-state vs few-hundred-MB | projection spike | `steady_state_projection.json` + chat verdict | write-path prompt if NOT_FEASIBLE |
| Compaction / migrate risk | compaction + migrate notes (fail-closed ownership) | `compaction_readiness.json` + chat | operator runbook / wipe |
| Doc/config drift | LEAN-09 | chat + optional draft discrepancy text | docs-only sync |
| No production code in this prompt | scope contract | `git status` on `src/`/`config/` | — |
| Backlog for Prompt 31+ | deliverables | chat P0/P1/P2 table | implementation series |
| Crash-recovery continuity | resume contract | fixed spike + quality gates + chat report | — |

---

## Mandatory Claim Verification Gate

Before ranking recommendations or writing the Lean Review Report, re-open and confirm against **live** files:

1. `src/degenscope_v2/persistence/schema.sql` — current table set
2. `src/degenscope_v2/persistence/maintenance_coordinator.py` — current prune family list and config keys
3. `config/config.yaml` — live retention defaults (do not trust discrepancy-log numbers alone)
4. `scripts/sqlite_maintenance.py` — offline compaction contract
5. `docs/knowledge-base/03-persistence.md` — max retention and VACUUM rules
6. Prompt 25 + discrepancy log Prompt 25 entry — what already shipped
7. Available `data/degenscope.db` size and whether serve holds it

Then state in the completion chat:

> I verified LEAN findings against live schema, maintenance coordinator, config retention keys, and re-measured database metrics after fixing the crash-recovery spike defects (prune-body bounds, retention family mapping, multiline writer/reader scan, fail-closed process ownership). Prompt 25 static 6.51 GiB figures and the first-pass inflated `unbounded_unknown` / false `drop_candidate` lists were not used as current truth. Local soak DB wipe + clean-slate redeploy was treated as the preferred path for schema reshape (no soak-preserving data migrations). No production `src/` or `config/` changes were made. In-place prune recommendations respect FK/RET-15 and offline-VACUUM isolation.

---

## Suggested chat report outline (for the auditing agent)

1. Executive verdict (≤few-hundred-MB)
2. Baseline metrics (file / pages / freelist / WAL)
3. Top-20 tables by MiB
4. Retention coverage matrix summary
5. LEAN-01…LEAN-10 status table
6. Dead-table / soft-delete candidates
7. Payload hotspots
8. Steady-state projection (current vs proposed)
9. Offline compaction vs **local wipe + clean slate** recommendation
10. Migrate-time risk (if soak file is kept)
11. P0/P1/P2 backlog for Prompt 31+ (schema edits assume wipe-friendly local deploy)
12. Draft discrepancy-log text (if any)
13. Requirement traceability + verification summary
