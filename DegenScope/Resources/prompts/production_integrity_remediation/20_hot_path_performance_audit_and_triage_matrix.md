# Hot-Path Performance Audit and Triage Matrix

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_20`
- **Task type:** `audit` (read-first, spike-measured, triage output — implementation is a **follow-up** prompt series keyed off matrix rows)
- **Priority:** P0
- **Phase:** Post-F2 / post–content-exclusion / post–catalyst-cluster — closes performance gaps **not** fully addressed by prior optimization prompts
- **Depends on (context, not re-implementation):**
  - [`04a_redis_sqlite_hot_path_optimization_from_soak.md`](04a_redis_sqlite_hot_path_optimization_from_soak.md) — SQLite authority, Redis acceleration, soak baseline
  - [`09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md`](09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md) — coordinator fanout, Redis pop timeouts, alert queue pressure
  - [`03a_argus_ravn_social_market_response_and_alert_latency.md`](03a_argus_ravn_social_market_response_and_alert_latency.md) — discovery → search → alert loop
  - [`14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md`](14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md) — enrich queue lag, hot/cold lanes (may be partial/in progress)
  - [`15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md`](15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md) — catalyst latency instrumentation, social loop closure
  - [`16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md`](16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md) — F1/F3 substrate
  - [`19_f2_cashtag_production_promotion_from_spike_evidence.md`](19_f2_cashtag_production_promotion_from_spike_evidence.md) — F2 Strategy B/C (new hot path)
- **Primary output:** **Hot-Path Triage Matrix** (chat + machine-readable JSON) classifying every reviewed component by latency tier, measured budget, bottleneck type, fix priority, and follow-up prompt ownership
- **Allowed change in this prompt:** `playground/tests/hot_path_audit/`, `playground/out/hot_path_audit/` (spikes + fixtures only). **No `src/` or `config/` edits** unless a measured P0 safety fix is explicitly scoped in a child row (defer to follow-up prompts)
- **Style / verification:** [`AGENTS.md`](../../../AGENTS.md), [`CLAUDE.md`](../../../CLAUDE.md), [`.cursor/rules/project-rules-and-memories.md`](../../../.cursor/rules/project-rules-and-memories.md)

---

## 2) Objective and Business Context

DegenScope is a **trading-adjacent real-time system**. Bad entries are often caused not by strategy logic alone but by **seconds-to-minutes of internal delay** between market/social truth and operator or automated action. Prior remediation prompts (`04a`, `09a`, `14`, `15`) optimized specific subsystems under soak evidence, but **many new hot-path components shipped since then** and were not re-profiled:

| Area | New / expanded since prior optimization prompts |
| --- | --- |
| Social F2 | `signal_ranking`, `pair_resolution`, `stem_fuzzy`, `meta_vocabulary`, `f2_ranking_payload`, multi-stem Dex cascade in `forward_paths` |
| Social substrate | F1/F2/F3 orchestration in `substrate_service`; launchpad correlation; content exclusion (`content_exclusion.py`) |
| Shadow / eval | `f2_groq_shadow` (non-blocking but SQLite + HTTP) |
| Catalyst | `cluster_evaluator`, `social_evidence_consumer`, outbound search consumer loop |
| Ingress | `new_launchpad_tweet` lane shares substrate forward paths with curated tweets |

This prompt does **not** ask for ad-hoc fixes. It asks for a **systematic audit** using a fixed framework so every component is triaged consistently and follow-up work is prioritized by **upside-at-risk** (missed entry, stale pair pick, alert after decay).

**Product latency anchors (use as budget targets, verify against live code):**

| Workflow | Target (investigation hypothesis) | Prior evidence |
| --- | --- | --- |
| Trade catalyst: tweet → coordinator event | &lt; 2 s (webhook response &lt; 1 s) | `webhook_handler` design |
| F1 CA-exact: webhook → `alert_queued` | &lt; 3 s | No Dex HTTP on path |
| F2 cashtag: webhook → `alert_queued` | &lt; 15 s (aspirational; likely violated today) | Sequential `enumerate_cluster` per stem + syndication |
| F3 armed watch: mint tick → alert | &lt; 5 s | Redis stem index + SQLite |
| ScopeDex `primary_alert`: movement → `alert_queued` | &lt; 60 s hot lane | GORDO-LAT-02/03; prompt `14` ARCH-01–08 |
| Catalyst cluster: observation → corroborated alert | &lt; 60 s | GORDO-MISS-06 returns decay |
| Coordinator: `tweet_catalyst_detected` → buy quote | &lt; 5 s | Trading entry window |
| Alert worker: `alert_queued` → Telegram | &lt; 10 s (non-critical lane) | GORDO-LAT-01 p50 ~6 s |
| Enrich queue lag (argus_gainers) | &lt; 60 s p90 | prompt `14` soak: median 16+ min |

---

## 3) Review Framework (mandatory — apply to every component)

### 3.1 Latency chain model

Classify each component by which **chain segment** it dominates:

```mermaid
flowchart LR
  subgraph discover [Discover]
    WS[ScopeDex WS]
    PumpWSS[Pump WSS]
    TWHook[Twitter webhook]
  end
  subgraph decide [Decide]
    Enrich[ScopeDex enrich]
    F2[F2 stem/pair rank]
    Catalyst[Catalyst cluster]
    TradeMatch[Trade tweet match]
  end
  subgraph enqueue [Enqueue]
    Append[append_event SQLite]
    Budget[Argus budget]
  end
  subgraph deliver [Deliver]
    AlertPoll[Alert worker poll]
    Telegram[Telegram HTTP]
  end
  subgraph execute [Execute]
    Coord[Coordinator blpop]
    Router[Trade router RPC]
  end
  discover --> decide --> enqueue --> deliver --> execute
```

Record for each row: `chain_segment` ∈ `discover | decide | enqueue | deliver | execute | cross_cutting`.

### 3.2 Hot-path tier (priority for fixes)

| Tier | Definition | Examples |
| --- | --- | --- |
| **P0** | Directly bounds **trade entry** or **time-critical operator action** | `coordinator`, `webhook_handler`, `router`, `sender`, F1 enqueue, F3 fire |
| **P1** | Bounds **alert signal freshness** (pair/mint selection before decay) | F2 cascade, ScopeDex enrich hot lane, catalyst fire, `primary_alert` gates |
| **P2** | Corroboration / enrichment / search — may defer without losing core signal | Twitter search worker, syndication for quotes, Groq shadow, cold enrich |
| **P3** | Forensics, traces, shadow eval, maintenance | `source_decision_traces` on hot path, `f2_groq_shadow`, prune loops |

### 3.3 Bottleneck taxonomy (classify every finding)

Use exactly one primary `bottleneck_class` per row:

| Class | Description | Detection signal |
| --- | --- | --- |
| `SYNC_BLOCKING_IO` | Awaits HTTP/DB on request thread before returning | Webhook handler still running F2 Dex |
| `SEQUENTIAL_FANOUT` | N serial I/O calls replaceable by bounded parallel | F2 `enumerate_cluster` per stem; enrich HTTP then holders |
| `POLL_INSTEAD_OF_PUSH` | Consumer polls SQLite/Redis on interval | Alert worker `poll_interval` |
| `QUEUE_INVERSION` | Lower-priority work starves hot lane | ScopeDex `launchpad_discovery` priority 0 vs gainers 1 |
| `WRITE_AMPLIFICATION` | Multiple SQLite statements/commits per unit of work | Forensic traces per enrich snapshot |
| `PER_UNIT_RECOMPILE` | Regex/config/client built per item not per lifecycle | **Fixed** in `content_exclusion` — verify no regressions elsewhere |
| `PER_REQUEST_CLIENT` | New `httpx`/session per call on hot path | Grep lifecycle ownership |
| `HOLD_LOCK_AWAIT_NETWORK` | SQLite transaction open during provider await | Violates `AGENTS.md` |
| `UNBOUNDED_LOOP` | Hot path scans unbounded collections | Working-set stem explosion |
| `MISSING_CACHE` | Repeated identical provider/DB reads | Syndication re-fetch, meta index reload |
| `DUPLICATE_WORK` | Same stem/query/enrich repeated across lanes | Local-first vs outbound search overlap |
| `ACCEPTABLE` | Measured within budget | Document evidence |

### 3.4 Review procedure (per component)

For **each** module in §5 inventory:

1. **Read the full module** (not grep snippets). Record entry points and callers.
2. **Trace the hot path** call graph to first `append_event`, coordinator enqueue, or RPC send.
3. **Identify sync boundaries**: what runs before HTTP 200 on webhooks; what holds SQLite locks.
4. **Spike measure** (if tier P0–P1): micro-benchmark or replay fixture under `playground/tests/hot_path_audit/`; save JSON under `playground/out/hot_path_audit/`.
5. **Compare to budget** (§2 table); mark `within_budget | at_risk | violated | unknown_needs_spike`.
6. **Triage** into matrix row with `fix_archetype` and `disposition`.

**Do not** recommend parallelization where:
- It violates SQLite single-writer semantics without a designed sink;
- It races provider budget / Argus caps;
- Gains are &lt; 10 ms and add complexity (note as `ACCEPTABLE`).

**Do** recommend parallelization where:
- Independent HTTP calls share no ordering requirement (e.g. F2 stem Dex queries with bounded concurrency);
- Work can move to `asyncio.create_task` with explicit non-gating contract (Groq shadow pattern).

---

## 4) Mandatory Claim Verification Gate

Before filling the matrix, grep-verify these anchors exist **same-day**:

| Claim | Verify in live code |
| --- | --- |
| F2 runs on webhook thread | `substrate_service.merge_upsert_from_webhook` → `_evaluate_forward_paths` → `resolve_f2_cashtag_alert` |
| F2 Dex is per-stem sequential | `forward_paths.py` cascade loop + `enumerate_cluster` |
| Alert worker polls SQLite | `alerting/worker.py` `_run_loop` interval |
| Coordinator uses Redis blpop | `trading/coordinator.py` `_run_loop` |
| Content exclusion precompiled | `content_exclusion.ContentExclusionEngine` lifecycle-owned |
| Groq shadow non-blocking | `substrate_service._schedule_f2_groq_shadow` → `create_task` |
| Catalyst reads search evidence | `cluster_evaluator._collect_tweets` → `load_search_evidence_tweets` |
| ScopeDex single enrich consumer | `scopedex/worker.py` `_enrich_loop` (per prompt `14`) |

Stale line numbers are expected; module names and call order are the contract.

---

## 5) Component Inventory (must produce ≥1 matrix row each)

### 5.1 Ingress and webhooks

| Module | Path |
| --- | --- |
| TwitterFetcher webhook router | `src/degenscope_v2/web/routes/twitterfetcher.py` |
| Trading webhook handler | `src/degenscope_v2/trading/webhook_handler.py` |
| Tweet matching | `src/degenscope_v2/trading/tweet_matching.py` |

### 5.2 Social substrate and F2 (new since 04a/14)

| Module | Path |
| --- | --- |
| Substrate orchestrator | `src/degenscope_v2/social/substrate_service.py` |
| F1/F2 forward paths | `src/degenscope_v2/social/forward_paths.py` |
| F2 ranking payload / syndication | `src/degenscope_v2/social/f2_ranking_payload.py` |
| Stem ranking | `src/degenscope_v2/social/signal_ranking.py` |
| Pair resolution | `src/degenscope_v2/social/pair_resolution.py` |
| Stem fuzzy | `src/degenscope_v2/social/stem_fuzzy.py` |
| Meta vocabulary load | `src/degenscope_v2/social/meta_vocabulary.py` |
| Content exclusion | `src/degenscope_v2/social/content_exclusion.py` |
| Groq shadow | `src/degenscope_v2/social/f2_groq_shadow.py` |
| Armed watch F3 | `src/degenscope_v2/social/armed_watch.py` |
| Reverse lookup | `src/degenscope_v2/social/reverse_lookup.py` |
| Syndication client | `src/degenscope_v2/social/tweet_syndication_client.py` |
| Working-set repository | `src/degenscope_v2/persistence/social_working_set_repository.py` |

### 5.3 Catalyst and social search

| Module | Path |
| --- | --- |
| Cluster evaluator | `src/degenscope_v2/catalyst/cluster_evaluator.py` |
| Cluster enumerator (Dex HTTP) | `src/degenscope_v2/catalyst/cluster_enumerator.py` |
| Social evidence consumer | `src/degenscope_v2/catalyst/social_evidence_consumer.py` |
| Twitter search worker | `src/degenscope_v2/social/twitter_search_worker.py` |
| Search allowlist / plans | `src/degenscope_v2/social/search_allowlist.py`, `catalyst_search_plans.py` |

### 5.4 Discovery and enrich

| Module | Path |
| --- | --- |
| ScopeDex worker | `src/degenscope_v2/scopedex/worker.py` |
| ScopeDex client | `src/degenscope_v2/scopedex/client.py` |
| ScopeDex queue | `src/degenscope_v2/scopedex/queue.py` |
| DexScreener WS listener | `src/degenscope_v2/scopedex/dexscreener_events_listener.py` |
| Pump.fun listener | `src/degenscope_v2/pumpfun/listener.py` |
| Pump.fun worker | `src/degenscope_v2/pumpfun/worker.py` |
| Copycat meta worker | `src/degenscope_v2/scopedex/copycat_meta_worker.py` |

### 5.5 Trading execution

| Module | Path |
| --- | --- |
| Trading coordinator | `src/degenscope_v2/trading/coordinator.py` |
| Trading router | `src/degenscope_v2/trading/router.py` |
| Helius sender | `src/degenscope_v2/trading/sender.py` |
| Bags / Jupiter / Pump traders | `src/degenscope_v2/trading/bags_dbc_trader.py`, `jupiter_client.py`, `pumpfun/trader.py` |
| Transaction optimizer / priority fees | `src/degenscope_v2/trading/transaction_optimizer.py`, `priority_fee_manager.py` |
| Telegram trade executor | `src/degenscope_v2/telegram/trade_executor.py` |

### 5.6 Alert delivery

| Module | Path |
| --- | --- |
| Alert worker | `src/degenscope_v2/alerting/worker.py` |
| Alert router | `src/degenscope_v2/alerting/alert_router.py` |
| Message formatter | `src/degenscope_v2/alerting/message_formatter.py` |
| Argus delivery budget | `src/degenscope_v2/alerting/argus_delivery.py` |
| Telegram client | `src/degenscope_v2/alerting/telegram_client.py` |

### 5.7 Persistence and coordination

| Module | Path |
| --- | --- |
| PersistenceStore | `src/degenscope_v2/persistence/store.py` |
| RedisCache | `src/degenscope_v2/persistence/redis_cache.py` |
| Latency samples | `persistence/store.py` `record_latency_sample`; `analysis/coverage_latency_benchmark.py` |

---

## 6) Spike Reference Matrix

| Spike module | Artifact path | Measures |
| --- | --- | --- |
| `playground/tests/hot_path_audit/f2_webhook_path_spike.py` | `playground/out/hot_path_audit/f2_webhook_path.json` | F2 ranking + N× `enumerate_cluster` latency (mock HTTP) |
| `playground/tests/hot_path_audit/content_exclusion_throughput_spike.py` | `playground/out/hot_path_audit/content_exclusion_throughput.json` | Engine match rate / 1000 tweets ms |
| `playground/tests/hot_path_audit/signal_ranking_cpu_spike.py` | `playground/out/hot_path_audit/signal_ranking_cpu.json` | `rank_stem_candidates` on failure corpus fixtures |
| `playground/tests/hot_path_audit/substrate_ingress_spike.py` | `playground/out/hot_path_audit/substrate_ingress.json` | Upsert + mirror + exclusion overhead (no live DB) |
| `playground/tests/hot_path_audit/enrich_queue_lag_replay.py` | `playground/out/hot_path_audit/enrich_queue_lag.json` | Read-only SQLite: `observed_at` vs `received_at` by preset (extends prompt `14`) |
| `playground/tests/hot_path_audit/latency_samples_gap_audit.py` | `playground/out/hot_path_audit/latency_samples_gap.json` | Which workflows lack discovery-anchored samples (extends GORDO-LAT-03) |
| `playground/tests/hot_path_audit/coordinator_path_spike.py` | `playground/out/hot_path_audit/coordinator_path.json` | claim → read → quote bounded replay |

Reuse existing artifacts when fresh (&lt; 7 days): `playground/out/f2_hardening/`, `playground/out/gordo_incident/latency_audit.json`, `playground/out/sqlite_soak/`, `playground/out/content_exclusion/spike_report.json`.

---

## 7) Deliverable: Hot-Path Triage Matrix

Produce **both**:

1. **Chat forensic bundle** — narrative summary, top-10 P0/P1 findings, recommended follow-up prompt ordering
2. **Machine-readable JSON** — `playground/out/hot_path_audit/triage_matrix.json`

### 7.1 Required columns (every row)

| Column | Type | Description |
| --- | --- | --- |
| `finding_id` | string | `HPA-###` monotonic |
| `component` | string | Module or workflow name |
| `file_anchor` | string | Primary `src/` path |
| `workflow_lane` | string | e.g. `F2_cashtag`, `scopedex_primary`, `coordinator_buy`, `catalyst_cluster` |
| `chain_segment` | enum | §3.1 |
| `hot_path_tier` | enum | `P0` \| `P1` \| `P2` \| `P3` |
| `ingress_pattern` | enum | `sync_webhook` \| `ws_push` \| `poll_worker` \| `redis_queue` \| `cpu_only` |
| `bottleneck_class` | enum | §3.3 |
| `budget_target_ms` | int \| null | From §2 or component-specific |
| `measured_p50_ms` | number \| null | Spike or SQLite replay |
| `measured_p99_ms` | number \| null | Spike or SQLite replay |
| `budget_status` | enum | `within_budget` \| `at_risk` \| `violated` \| `unknown_needs_spike` |
| `upside_at_risk` | string | Plain-language trading impact (one sentence) |
| `fix_archetype` | enum | `async_offload` \| `bounded_parallel` \| `cache` \| `precompile` \| `defer_writes` \| `lane_split` \| `poll_to_push` \| `cap_fanout` \| `index_sqlite` \| `none` |
| `priority` | enum | `P0` \| `P1` \| `P2` \| `defer` |
| `disposition` | enum | `fix_next_prompt` \| `spike_first` \| `covered_by_prior_prompt` \| `accept` \| `duplicate` |
| `prior_prompt_ref` | string \| null | e.g. `14`, `09a`, `19` |
| `follow_up_prompt_id` | string \| null | Proposed child prompt slug |
| `evidence_artifact` | string | Path under `playground/out/hot_path_audit/` or prior spike |
| `notes` | string | Bounded; no secrets |

### 7.2 Summary sheet (required in chat)

| Metric | Required |
| --- | --- |
| Components reviewed | count |
| P0 violated | count + list |
| P1 violated | count + list |
| Unknown (needs spike) | count |
| Covered by prior prompts (no new work) | count |
| Recommended next implementation prompt | single title + scope |

---

## 8) Known high-probability gaps (seed hypotheses — must confirm or falsify)

These are **not** conclusions. Each must become a matrix row with evidence.

| Hypothesis ID | Hypothesis | Why it matters for entries |
| --- | --- | --- |
| HPA-SEED-01 | F2 `enumerate_cluster` runs **sequentially** on webhook thread before HTTP 200 | Stale pair pick; webhook timeout risk |
| HPA-SEED-02 | F2 syndication fetch runs **before** stem rank on truncated tweets | Adds RTT to every F2 tweet |
| HPA-SEED-03 | ScopeDex enrich **single consumer** still starves `argus_gainers` | Alerts minutes late — prompt `14` ARCH-01 |
| HPA-SEED-04 | Forensic SQLite writes on enrich hot path | Write lock contention delays coordinator |
| HPA-SEED-05 | Alert worker **poll interval** dominates enqueue→Telegram for non-critical lane | Operator sees stale prices |
| HPA-SEED-06 | Catalyst corroboration **waits** for search worker poll + SQLite evidence read | Cluster alert after decay |
| HPA-SEED-07 | Coordinator **duplicate event** handling under high `alert_queued` fanout | Delayed `tweet_catalyst_detected` processing |
| HPA-SEED-08 | `meta_vocabulary` / fuzzy / ranking CPU acceptable but unmeasured on F2 path | Death by a thousand cuts |
| HPA-SEED-09 | Content exclusion **fixed** (~0.07 ms/tweet) — confirm no other per-tweet recompile paths | Regression guard |
| HPA-SEED-10 | Trading path unaffected by social exclusion — confirm curated webhook latency | Trade catalyst must stay &lt; 2 s |

---

## 9) Out of Scope (this audit prompt)

- Implementing fixes (child prompts own implementation)
- Postgres migration or Redis as sole authority
- Disabling discovery loops or trading
- Full test suite soak (use targeted spikes + SQLite read-only replay)
- Remote production deploy
- Rewriting strategy logic / entry rules

---

## 10) Acceptance Criteria

1. **Coverage:** ≥1 matrix row per module in §5 (42+ rows minimum including workflow sub-rows for F1/F2/F3).
2. **Evidence:** Every `violated` or `fix_next_prompt` row has `evidence_artifact` or cites fresh prior spike path.
3. **Prior prompt dedup:** Rows covered by `04a`/`09a`/`14`/`15` marked `covered_by_prior_prompt` with ref — not re-proposed unless **new regression** or **new module** (F2, content_exclusion, etc.).
4. **Trading focus:** ≥5 rows tagged `workflow_lane` ∈ `{coordinator_buy, tweet_catalyst, F1, F2, F3}` with explicit `upside_at_risk`.
5. **No guesswork:** `unknown_needs_spike` rows include named spike module to add in `playground/tests/hot_path_audit/`.
6. **Forensic bundle in chat** per `AGENTS.md` — not as markdown under `playground/out/` except `triage_matrix.json`.
7. **Follow-up roadmap:** Ordered list of 3–7 child implementation prompts (e.g. `20a_f2_async_dex_cascade`, `20b_webhook_fast_ack_substrate_defer`, `20c_enrich_hot_lane_split`) — titles only, no implementation in this task.

---

## 11) Suggested child prompt series (fill after matrix)

| Proposed id | Trigger condition |
| --- | --- |
| `20a_f2_webhook_fast_ack_and_deferred_dex` | HPA-SEED-01/02 confirmed `violated` |
| `20b_scopedex_enrich_hot_lane_completion` | prompt `14` partial — queue lag still `violated` |
| `20c_alert_delivery_push_or_priority_poll` | HPA-SEED-05 `violated` for P1 lanes |
| `20d_catalyst_corroboration_latency` | HPA-SEED-06 `violated` |
| `20e_coordinator_fanout_and_dedup_tuning` | HPA-SEED-07 `violated`; extends `09a` |
| `20f_latency_samples_full_workflow_coverage` | GORDO-LAT-03 gap remains |
| `20g_social_cpu_path_micro_optimizations` | HPA-SEED-08 `at_risk` aggregate |

Assign and rename based on actual matrix output.

---

## 12) Verification commands (audit task only)

```bash
# Read-only SQLite replay (no writes)
poetry run python playground/tests/hot_path_audit/enrich_queue_lag_replay.py
poetry run python playground/tests/hot_path_audit/latency_samples_gap_audit.py

# CPU / mock-HTTP spikes
poetry run python playground/tests/hot_path_audit/f2_webhook_path_spike.py
poetry run python playground/tests/hot_path_audit/signal_ranking_cpu_spike.py
poetry run python playground/tests/hot_path_audit/content_exclusion_throughput_spike.py
```

No `mypy`/`pytest` gate on `src/` for this audit-only prompt unless spikes import production modules (then spikes must run clean).
