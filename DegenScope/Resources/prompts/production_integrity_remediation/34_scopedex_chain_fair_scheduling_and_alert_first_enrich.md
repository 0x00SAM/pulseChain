# ScopeDex Chain-Fair Scheduling, M5 Priority, and Alert-First Enrich

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_34`
- **Supersedes / extends:** `production_integrity_remediation_14` (architectural items still open after 2026-07-14 capacity lift and partial forensic sink)
- **Priority:** P0
- **Task type:** implementation (architectural; multi-phase within one bounded delivery)
- **Finding coverage:** SOAK-F-ENRICH-LAG (panda BSC four.meme, 2026-07-06), BRUNO-MID-REHEAT-LAG (Solana pumpfun Mid Reheat, 2026-07-21), extends `14`, `10e`, `10d`, `08b`, `08a`, `07d`, `04a`, `09a`, `03a`
- **Planning authority:** `.cursor/plans/scopedex_enrich_remediation_5df9caa5.plan.md` (revised remediation plan; do not edit the plan file — implement against this prompt)
- **Depends on:** accepted `10e` primary and mid-age gainer gate contracts; `10d` lineage gating; `08b` Argus enqueue contract; `04a` SQLite authority / Redis acceleration rules; `AGENTS.md` and `CLAUDE.md`
- **Primary output:** ScopeDex enrich path with **chain-fair partitioned scheduling**, **granular configurable knobs** (workers, admission, priority, WS pools, enrich profiles), and **alert-first enrich** for operator-critical Solana argus gainers — without disabling any chain preset or reducing aggregate discovery throughput
- **Allowed production change:** `src/degenscope_v2/scopedex/` (new `scheduling.py`, `worker.py`, `queue.py`, `client.py`, `ws_concurrency.py`, `presets.py`, `models.py`), `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/scopedex/presets.yaml`, bounded extensions in `src/degenscope_v2/contracts/provider.py`, `src/degenscope_v2/shared/runtime_metrics.py`, optional bounded `persistence/` latency sample wiring, focused tests under `tests/`, spike scripts under `playground/tests/` and machine-readable fixtures under `playground/out/scopedex_enrich_scaling/`, discrepancy log entry in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Reference-only (not runtime dependencies):** `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/customer_runtime_store.py` for versioned Redis mirror patterns; prompt `14` for historical panda investigation (ARCH-03 priority inversion claim in prompt `14` is **stale** — see audit below)

---

## Live topology snapshot (repo-verified 2026-07-21 — re-read before coding)

### Enabled presets (`config/scopedex/presets.yaml` — exactly 14, all use hot lane today)

| Preset id | Role | Chain | refresh_s | enrich_kind | Notes |
| --- | --- | --- | --- | --- | --- |
| `solana_pumpfun_gainers_m5` | argus_gainers | solana | 10 | token | `ws_page_depth: 3`; Bruno incident preset; pumpfun late-bind path |
| `solana_bags_gainers_m5` | argus_gainers | solana | 10 | token | `ws_page_depth: 3` |
| `solana_launchlab_gainers_m5` | argus_gainers | solana | 10 | token | `ws_page_depth: 3` |
| `solana_printr_gainers_m5` | argus_gainers | solana | 10 | token | `ws_page_depth: 3` |
| `bsc_fourmeme_gainers_m5` | argus_gainers | bsc | 15 | token | `ws_page_depth: 3`; dominant BSC gainer flood class |
| `ton_uranus_gainers_m5` | argus_gainers | ton | 20 | token | `ws_page_depth: 3` |
| `bsc_fourmeme_on_curve` | launchpad_discovery | bsc | 15 | pair | `trendingScoreH6` WS rank (not m5) |
| `bsc_fourmeme_graduated` | launchpad_discovery | bsc | 60 | pair | launchpad_member lineage |
| `solana_launchlab_on_curve` | launchpad_discovery | solana | 10 | pair | |
| `solana_launchlab_graduated` | launchpad_discovery | solana | 60 | pair | |
| `solana_printr_on_curve` | launchpad_discovery | solana | 10 | pair | |
| `solana_printr_graduated` | launchpad_discovery | solana | 60 | pair | |
| `ton_uranus_on_curve` | launchpad_discovery | ton | 20 | pair | `discovery_source: http_search` auxiliary |
| `ton_uranus_graduated` | launchpad_discovery | ton | 60 | pair | `discovery_source: http_search` auxiliary |

**Disabled but present in YAML (do not re-enable without operator sign-off):** `solana_launchpad_gainers_m5`, `solana_pumpfun_on_curve`, `solana_trending_h6`, Base/Ethereum gainers, etc.

**Lane mapping today:** `_hot_lane_roles = {"argus_gainers", "launchpad_discovery"}` — all 14 enabled presets enqueue to **hot**. Cold lane (`cold_lane_worker_count: 4`) serves `trending` (no enabled presets) and `community_takeover` targets from `dexscreener_events_listener.py` (not discovery loops).

**Worker topology today:** `ScopeDexWorker.start` spawns 12 hot + 4 cold enrich loops plus **one `_discover_loop` per enabled preset** (14 tasks). All hot workers dequeue from a **single shared** hot `asyncio.PriorityQueue` inside one `ScopeDexCandidateQueue` instance (hot/cold are two queues in one wrapper sharing dedupe TTL cache).

**Community takeover ingress:** Separate from the 14 discovery loops — `scopedex/dexscreener_events_listener.py` enqueues enrich targets with `priority=-10` and role `community_takeover`; scheduler must preserve CTO precedence band when partitioning.

---

## Prior Investigation Summary (authoritative — verify against live code and SQLite before building)

The implementing agent must treat the following as **prior forensic conclusions** from investigation sessions on 2026-07-21 (Bruno Mid Reheat) and cross-reference with prompt `14` panda evidence (2026-07-06). **Do not re-run the full forensic investigation** unless SQLite replay or live code contradicts a row. Evidence sources: local `data/degenscope.db` tables `market_snapshots`, `alerts_sent`, `scope_reports`, `evidence_records` (provider budget), GeckoTerminal OHLCV for Bruno pump timing. Re-derive only where live modules or SQLite contradict a row; record discrepancies before coding.

### Bruno incident (Solana Mid Reheat — mint `CKv8UuRDpEYou2QQvwQ2ivVK8yA9wxoM5wYnYpbGpump`)

| Event | Timestamp (UTC) | Detail |
| --- | --- | --- |
| Pair created (PumpSwap graduated) | 2026-07-19T16:52:37 | Pair age ~41h at alert; Band B mid-age only |
| Pump start (GeckoTerminal 1m OHLCV) | 2026-07-21T09:46 | No meaningful volume 09:20–09:46 |
| First WS discovery (`market_snapshots.observed_at`) | 2026-07-21T09:47:27 | Preset `solana_pumpfun_gainers_m5`; ~87s after pump start |
| m5 likely crosses mid gate floor (40%) | ~2026-07-21T09:50 | Estimated from 1m candles |
| Enrich completion (`received_at`) | 2026-07-21T10:01:20 | Lag **833s** observed→received |
| Telegram Mid Reheat alert | 2026-07-21T10:01:23 | Trigger `SCOPE_MID_ALERT`; m5 +67.47% at fire time |
| Suppression before alert | None durable | Single snapshot; no lifecycle/review rows |

**Bruno root-cause conclusion:** Discovery was timely (~1 min after pump). Alert lateness was dominated by **shared hot-lane enrich backlog** (~14 min queue wait), not Argus budget cap, not HTTP ProviderBudget 429 rejects, not WS discovery miss. Primary alert path correctly failed (`primary_gate_stale_pair` — pair age >2h); **Mid Reheat** lane (`mid_age_gainer`) passed at +67% m5 only when enrich finally ran.

### Systemic lag spike window (local `data/degenscope.db`, 2026-07-21 09:40–10:10 UTC)

| Metric | Value | Implication |
| --- | --- | --- |
| `bsc_fourmeme_gainers_m5` snapshot share | ~76% of hot-lane completions in 30 min window | BSC **gainer** preset dominates; also 2 enabled BSC launchpad presets (`on_curve` 15s, `graduated` 60s) enqueue separately |
| Avg enrich lag (all presets in window) | ~588s | Systemic backlog, not Bruno-only |
| Max enrich lag | ~949s | Queue depth >> worker drain rate |
| `solana_pumpfun_gainers_m5` enrich lag before spike (09:22–09:31) | 5–25s | Healthy baseline when queue not saturated |
| `solana_pumpfun_gainers_m5` during spike | 833s (Bruno), up to 1119s (other mint) | Degradation began ~09:36 UTC |
| Provider budget decisions in window | 1110 `budget_available`, **0** reject/cooldown on scopedex HTTP | Budget not binding |
| `shared_budget_lock_busy` | 67 | Minor Redis lock contention only |
| Lag recovery | ~10:13–10:14 UTC avg lag drops to 44–261s | Transient overload, not permanent misconfig |

### Prompt 14 panda incident (BSC four.meme — 2026-07-06) — still valid class

Panda-class tokens on `bsc_fourmeme_gainers_m5` showed median ~16.4 min enrich lag with enrich completing long after WS discovery; `alert_queued` occurred only when the enrich consumer processed the target. Telegram delivery lag after `alert_queued` was secondary (~9s). Same **observed_at versus received_at** semantics apply.

### Ruled-out hypotheses (Bruno + systemic window)

| Hypothesis | Verdict |
| --- | --- |
| WS discovery miss / ranking failure for Bruno | Not binding; first sighting ~1 min after pump |
| Argus per-window delivery cap | Not binding in Bruno window |
| Provider HTTP 429 / budget reject | Not binding (0 rejects in evidence window) |
| `scopedex_queue_full` drops | Not observed; backlog grew instead of silent loss |
| `launchpad_discovery` priority starving `argus_gainers` | **Incorrect for live code** — see ARCH-03 correction below |
| Mid-age gate suppression before enrich | Partial — m5 <40% until ~09:50 would fail mid gate even with instant enrich; secondary to queue lag |

---

## Prompt 14 Implementation Audit (live codebase, 2026-07-21)

Prompt `14` proposed architecture; the following is what **actually exists** in production modules today. Implement remaining items via this prompt; do not re-litigate settled capacity lifts.

| Prompt 14 item | Status | Live evidence |
| --- | --- | --- |
| Multiple hot/cold enrich workers | **Partial** | `config/config.yaml` `hot_lane_worker_count: 12`, `cold_lane_worker_count: 4` (2026-07-14 emergency lift) |
| `queue_max_entries: 8192` | **Done** | Addresses `scopedex_queue_full` at 1024; does not fix cross-chain starvation |
| Lag / stage metrics | **Partial** | `scopedex_enrich_queue_lag_ms` has `lane`, `role` (`worker.py`); `scopedex_enrich_stage_latency_ms` has `stage`, `lane` (worker) and `route_family` (client HTTP/holders); **missing `chain_id`, `preset_id`, `enrich_profile`**; `scopedex_queue_depth` gauge has `preset`, `lane` at discovery only (aggregate hot depth, not per-chain); no scopedex `latency_samples` rows |
| Pre-alert / post-alert I/O split | **Not done** | **Pre-alert (blocking):** cache miss → budget admit → `fetch_market_snapshot` (HTTP + holders + pairs-search) → `_finalize_enrich_after_snapshot` (lineage classify, venue/lineage gates) → `_record_enrichment` alert gates. **Post-alert (async via sink):** `record_provider_event`, lineage evidence persist, `upsert_market_snapshot`, requal — already offloaded to `ScopeDexForensicSink` inside `_record_enrichment` |
| Discovery admission | **Partial** | Global `hot_lane_admission_limit_per_observation: 72` (hot); `cold_lane_admission_limit_per_observation: 96` (cold); no per-preset/chain/rank knobs |
| Queue priority / m5 | **Not done** | Role priority only: `argus_gainers=0`, `launchpad_discovery=1`, other roles `2` (`worker.py` `_enqueue_observation`); CTO `priority=-10` via `dexscreener_events_listener.py`; **no m5 magnitude in priority** |
| Forensic sink | **Partial** | `ScopeDexForensicSink` offloads discovery persist (`scopedex_discovery`) and post-alert enrichment persist (`scopedex_enrichment`); sync fallback on backpressure; **does not shorten pre-alert I/O** |
| WS concurrency gate | **Done** | `scopedex/ws_concurrency.py`; `ws_max_concurrent: 4` (2026-07-21 CF probe: burst 6 → all 429) |
| Chain-partitioned queues | **Not done** | Single shared hot queue for all 14 enabled presets |
| Redis snapshot mirror | **Not done** | Deferred unless Phase 4 insufficient |
| Provider budget scale-up | **Partial** | Live `scopedex_http_pair` **240 req/min** (not prompt 14’s 120 figure); not auto-scaled with worker count |

**ARCH-03 correction (prompt 14 errata):** Live `_enqueue_observation` assigns priority **0 to `argus_gainers`**, **1 to `launchpad_discovery`** (`scopedex/worker.py`). Bruno starvation was **volume contention** from BSC `bsc_fourmeme_gainers_m5` flooding the shared hot queue (~76% of completions), not launchpad priority inversion.

---

## Investigation Findings Matrix

| ID | Finding | Evidence anchor | Production implication |
| --- | --- | --- | --- |
| BRUNO-01 | WS discovery ~87s after pump; alert ~15 min after pump | SQLite `market_snapshots`, `alerts_sent`, GeckoTerminal OHLCV | Product latency loss is post-discovery |
| BRUNO-02 | Enrich lag 833s for Bruno (`observed_at`→`received_at`) | Single `solana_pumpfun_gainers_m5` row | Queue backlog metric is the right SLO |
| BRUNO-03 | Mid Reheat path: primary stale_pair → mid_age_gainer | `scope_reports.reason_codes_json` | Gate order must remain unchanged |
| BRUNO-04 | No durable suppression record | Absence of prior snapshots/transitions | Fix scheduling, not dedupe suppression |
| LAG-01 | BSC fourmeme ~76% hot-lane completions in spike window | SQLite preset_id counts 09:40–10:10 | Partition or fair-schedule BSC vs Solana |
| LAG-02 | Pumpfun lag healthy (5–25s) before 09:36; degraded after | `solana_pumpfun_gainers_m5` lag series | Regression guard for post-fix soak |
| LAG-03 | Hot completion rate ~12/min vs enqueue rate far higher during spike | SQLite completion counts 09:40–10:10; Little’s Law ~117 implied depth at 588s avg lag (approximate) | Need partitioned capacity + alert-first |
| LAG-04 | HTTP budget not binding | `evidence_records` provider_budget_decision window | Do not blame ProviderBudget first |
| LAG-05 | WS CF hard cap 4 concurrent | `config/config.yaml` comment; `ws_concurrency.py` docstring | Repartition slots, do not raise without spike |
| ARCH-01 | 14 discovery loops → one hot queue | `ScopeDexWorker.start` | Chain-fair scheduler required |
| ARCH-02 | Each enrich ≈ HTTP + io pair-details + pairs-search WS + lineage | `ScopeDexClient.fetch_market_snapshot` | Alert-first profile defers cold I/O |
| ARCH-03 | Dedupe TTL 60s rejects duplicate dedupe_key outright | `ScopeDexCandidateQueue.put`, Bruno momentum window | M5-aware dedupe upgrade (see ARCH-07) |
| ARCH-04 | WS argus boards m5-ranked but queue priority ignores m5 magnitude | `rankBy[key]=priceChangeM5` on enabled argus presets; `_pair_m5_value` / `_extract_candidate_pair_hints` in `client.py`; launchpad presets use `trendingScoreH6` — m5 composer applies to **argus_gainers** role only unless extended deliberately | Extract m5 hints at discovery for argus presets |
| ARCH-05 | Post-alert persist already async; pre-alert I/O blocks alert gates | `_record_enrichment` runs alert enqueue **before** forensic sink `_persist_cold_work`; gates blocked by full `fetch_market_snapshot` + `_finalize_enrich_after_snapshot` | Phase 4 splits **pre-alert** I/O, extends existing sink for deferred holders/pairs-search |
| ARCH-06 | `scheduling.enabled=false` must reproduce today’s behavior | Rollback contract | Feature flag mandatory |
| ARCH-07 | Dedupe drops re-enqueues silently within TTL | `ScopeDexCandidateQueue.put` returns `False` on duplicate dedupe_key; increments `scopedex_queue_drop_total` reason `duplicate` | Priority upgrade or m5-aware re-admission required for momentum ramps |
| ARCH-08 | Cache-hit path can block on pair-details origin HTTP | `_ensure_pair_details_launchpad_origin` before `_finalize_enrich_after_snapshot` on cache hits | Alert-first must bound or defer origin fetch where safe per prompt `33` contracts |

---

## Spike Reference Matrix

Consume these artifacts and modules **before** choosing defaults. Do not invent thresholds that contradict spike or discrepancy-log evidence.

| Deliverable / decision | Spike module (under `playground/tests/`) | Machine-readable artifact (under `playground/out/`) | Notes |
| *(local-only)* | Paths below are **gitignored** per `AGENTS.md`; may be absent in checkout — create or extend locally before config promotion | | |
| --- | --- | --- | --- |
| Queue lag forensic (panda class) | `probe_scopedex_enrich_queue_lag.py` | SQLite `market_snapshots` on local `data/degenscope.db` | Canonical `observed_at` vs `received_at` interpreter; extend for Bruno window |
| Pumpfun admission trim at 48/48 | — | `pumpfun_gainers_pipeline_admission_dump/admission_dump.json` | Discrepancy 2026-07-17; justified `hot_lane_admission_limit` 48→72 |
| WS CF concurrency limit | Live probe documented in config | — | `ws_max_concurrent: 4`; burst 6 → 429; **2026-07-21** |
| ScopeDex WS preset soak | `spike_scopedex_ws_extraction_regression.py`, `spike_scopedex_preset_matrix_audit.py` | `scopedex_ws_preset_remediation/`, `scopedex_preset_soak_audit.json` | Discrepancy 2026-07-10 |
| BSC fourmeme lineage | `spike_scopedex_fourmeme_gainers_lineage.py` | — | KB index `12-config-ref-and-spikes.md` |
| Enrich scaling / budget | `spike_scopedex_discovery_enrich_budget.py` (if present locally) | `scopedex_enrich_scaling/` (create under this prompt) | Bounded load before/after |
| Cache-hit alert path | `spike_scopedex_cache_hit_alert_path.py` | — | Re-audit when splitting hot/cold |
| Pumpfun origin (adjacent, do not conflate) | — | `pump_api_origin_probe.json`, cert under `scopedex_gainer_pair_and_admission_cert/` | Prompt `33`; separate from queue lag |
| Bruno replay fixture | Extend `probe_scopedex_enrich_queue_lag.py` | Optional JSON under `scopedex_enrich_scaling/bruno_20260721/` | Mint `CKv8UuRD…`, preset `solana_pumpfun_gainers_m5` |

**Index authority:** `docs/knowledge-base/12-config-ref-and-spikes.md` (note KB default config values may lag live `config/config.yaml`; discrepancy log wins for capacity keys).

---

## Objective and Business Context

Operators require ScopeDex — especially Solana `argus_gainers` presets delivering Mid Reheat and primary alerts — to emit `alert_queued` within **minutes of momentum**, not after multi-minute shared-queue backlog. Current architecture after the 2026-07-14 capacity lift sustains ~12 enrichments/minute aggregate while fourteen discovery loops enqueue at a much higher rate during BSC-heavy windows. **Disabling or globally throttling BSC/TON to help Solana is forbidden.** The fix must **add isolated capacity**, **momentum-aware ordering**, and **alert-first I/O scheduling** while preserving every enabled preset’s discovery throughput.

Business outcomes after full delivery:

- Solana `argus_gainers`: p95 enrich-queue lag **under 120s** after Phase 1+2; p95 **observed_at→alert_queued under 60s** after Phase 4 (alert-first) under representative soak
- BSC/TON: preserve historical throughput and alert delivery; BSC p95 lag target **600s** acceptable per plan (tier2 chains)
- No chain preset disabled; sum of partitioned workers ≥ current 12 hot workers; sum of queue capacity ≥ 8192
- SQLite remains durable authority; `alert_queued` and token upsert remain synchronous on hot path per `AGENTS.md`
- `scheduling.enabled: false` restores monolithic queue behavior for rollback

---

## Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, `pyproject.toml`, `docs/knowledge-base/05-scopedex-pipeline.md`
- `src/degenscope_v2/scopedex/worker.py` — includes `evaluate_scopedex_enrich_candidate` (pre-enrich gate), `_discover_loop`, `_enqueue_observation`, `_enrich_loop`, `_handle_enrich_target`, `_finalize_enrich_after_snapshot`, `_record_enrichment`, `_queue_argus_ravn_response`, `_maybe_queue_mid_age_gainer`, `_ensure_pair_details_launchpad_origin`, `PUMPFUN_GAINERS_PRESET_ID`
- `src/degenscope_v2/scopedex/dexscreener_events_listener.py` — CTO enrich enqueue (`priority=-10`, role `community_takeover`)
- `src/degenscope_v2/scopedex/queue.py` — `ScopeDexCandidateQueue`, `_QueuedTarget` priority ordering
- `src/degenscope_v2/scopedex/client.py` — `discover_preset`, `fetch_market_snapshot`, `_extract_candidate_pair_hints`, `_pair_m5_value`
- `src/degenscope_v2/scopedex/models.py` — `ScopeDexEnrichTarget`, dedupe_key contract
- `src/degenscope_v2/scopedex/presets.py` — `ScopeDexPreset`, `ScopeDexPresetRegistry`
- `src/degenscope_v2/scopedex/ws_concurrency.py` — process-wide WS upgrade semaphore
- `src/degenscope_v2/scopedex/forensic_sink.py` — `ScopeDexForensicSink`
- `src/degenscope_v2/scopedex/pairs_search.py` — pairs-search WS enrich (uses `scopedex_ws_slot`)
- `src/degenscope_v2/social/argus_ravn_response.py` — `evaluate_primary_alert_materiality_gate`, `evaluate_mid_age_gainer_gate`
- `src/degenscope_v2/core/config.py` — `ScopeDexConfig`
- `config/config.yaml` — live scopedex capacity values and gate families
- `config/scopedex/presets.yaml` — 14 enabled presets (6 `argus_gainers`, 8 `launchpad_discovery`); see Live topology snapshot table
- `src/degenscope_v2/persistence/store.py` — `record_latency_sample` / `LatencySample` contract for Phase 0
- `src/degenscope_v2/alerting/alert_router.py` — existing `manual_alert_delivery` latency sample pattern
- `src/degenscope_v2/contracts/provider.py` — `ProviderCapabilityRegistry.admit`
- `src/degenscope_v2/shared/runtime_metrics.py`, `src/degenscope_v2/shared/measurement_telemetry.py`
- `src/degenscope_v2/web/main.py` — ScopeDex worker lifecycle
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — record behavioral changes with rollback
- Prior prompts: `14`, `10e`, `10d`, `08b`, `08a`, `07d`, `04a`

---

## Scope Contract

### In Scope

- Phase 0: Enrich lag and stage observability with chain/preset/enrich_profile labels; scopedex `latency_samples` for argus alert path
- Phase 1: `ScopeDexScheduler` module; chain-partitioned queues and worker pools; `scopedex.scheduling` config schema; admission resolution chain (preset → chain → role → global defaults)
- Phase 2: WS m5 hints at discovery; m5-aware priority composer; dedupe priority upgrade within TTL
- Phase 3: WS sub-pools (discovery vs enrich) within hard cap 4
- Phase 4: `alert_first` enrich profile — hot path `alert_queued` before holders, pairs-search, durable lineage/requal
- Phase 5: Provider budget auto-scale tied to worker pools (floor = live 240/min pair)
- Phase 6 (optional, defer): Redis snapshot mirror — only if Phase 1+4 miss SLO after soak
- Discrepancy log entry documenting scheduling rollout and rollback via `scheduling.enabled: false` **and** prompt `14` partial-implementation status (audit-p14 deliverable — see Deliverables)
- Focused tests; spike script extensions; forensic bundle in task completion chat (not markdown under `playground/out/`)

### Out of Scope

- Disabling BSC, TON, or any enabled preset to fix Solana lag
- Raising `ws_max_concurrent` above 4 without new CF spike evidence
- Lowering global `hot_lane_admission_limit_per_observation` below 72 without per-preset override and soak proof
- Changing `primary_alert_gate`, `mid_age_gainer_gate`, or OG gate thresholds
- GeckoTerminal / Twitter Fetcher / Bags bridge concurrency changes
- Remote production deploy unless explicitly authorized
- Prompt 14 item 10 (BSC liquidity 25k→10k) — separate bounded change with own soak
- Prompt 33 Pump API late-binding work — adjacent; do not refactor in this prompt

### Non-Goals

- Do not add ad-hoc second enrich loop without scheduler contracts and metrics
- Do not bypass `ProviderCapabilityRegistry.admit` on HTTP enrich
- Do not skip durable `alert_queued` / required token upsert on hot path
- Do not promote Redis to sole gate authority
- Do not copy TwitterFetcher package layout or import namespace

---

## Configuration Rationale Guardrails (do not regress)

Documented in discrepancy log and `05-scopedex-pipeline.md`. New scheduling knobs are **additive overrides**; when unset, behavior must match live values.

| Knob | Live value | Why set | Regression if violated |
| --- | --- | --- | --- |
| `queue_max_entries` | 8192 | 2026-07-14: >5k `scopedex_queue_full` at 1024 | Silent candidate loss |
| `hot_lane_worker_count` | 12 | 2026-07-14 soak | Enrich lag under load |
| `hot_lane_admission_limit_per_observation` | 72 | 2026-07-17: pumpfun board trimmed 48/48 | Missed pumpfun gainers |
| `ws_max_concurrent` | 4 | 2026-07-21 CF probe | WS 429 storms |
| `ws_page_depth` | 3 on enabled argus gainers | Preset field in `presets.yaml` (not top-level `config.yaml`) | Miss off-page movers |
| `cold_lane_admission_limit_per_observation` | 96 | Live cold-lane default | CTO/trending starvation if lowered globally |
| `ws_min_interval_seconds` | 0.2 | Paired with WS concurrency gate | Discovery storm if removed |
| `forensic_sink_queue_max_entries` | 4096 | Post-alert async persist | Sync fallback pressure on SQLite if sink saturated |
| Gate order in `_record_enrichment` | 05-scopedex-pipeline | Primary → mid on stale_pair → OG | Wrong alert family |
| `expected_launchpad_id: pumpfun` | 2026-07-17 | Upstream-empty launchpadIds | Origin-proof failures |
| `request_reuse_ttl_seconds` | 60 | Queue dedupe + cache freshness | Duplicate storm if removed |

**Resolution order for scheduling overrides:** preset → chain profile → role defaults → global defaults under `scopedex.scheduling.defaults`.

**Feature flag:** `scopedex.scheduling.enabled: false` must restore single shared hot queue, legacy worker counts from top-level `hot_lane_worker_count` / `cold_lane_worker_count`, and legacy admission limits.

---

## Behavior Contracts

Each item: current behavior, required behavior, contracts, integration points, **Pattern reference**. Confirm live code before implementing.

### Phase 0 — Enrich lag and lane observability

**Current behavior:** `scopedex_enrich_queue_lag_ms` emitted at `_handle_enrich_target` dequeue with labels `lane`, `role` only. `scopedex_enrich_stage_latency_ms` emitted from worker (`stage`, `lane`) and client (`stage`, `route_family` for HTTP/holders). `scopedex_queue_depth` gauge emitted per discovery poll with `preset`, `lane` but reflects **aggregate** queue size for that lane (not per-chain partition). Bruno-class analysis still required manual SQL joins. `record_source_decision_trace` exists on alert enqueue (`record_trace=True`) but is **not** the same as `latency_samples` table coverage.

**Required behavior:** Add labels `chain_id`, `preset_id`, and (after Phase 4) `enrich_profile` to queue lag and worker-side stage latency metrics. After Phase 1, emit partition-aware queue depth (per scheduler partition key, not only per-preset discovery gauge). Insert `latency_samples` rows for scopedex argus alert path via `PersistenceStore.record_latency_sample` using a new stable `workflow_kind` (e.g. `scopedex_alert_delivery`) with `source_received_at` = enrich target `observed_at`, `alert_enqueued_at` when `_queue_argus_ravn_response` succeeds, and optional `alert_delivered_at` when delivery telemetry exists — mirror field population patterns from `alert_router.py` `manual_alert_delivery` samples. Extend spike script to replay Bruno and BSC fourmeme windows.

**Input/output contract:** Input `ScopeDexEnrichTarget` at dequeue and alert enqueue; output metrics compatible with `runtime_metrics`; `LatencySample` rows upserted on `(workflow_kind, workflow_instance_key)`.

**Integration points:** `scopedex/worker.py`, `shared/runtime_metrics.py`, `persistence/store.py`, `contracts/` `LatencySample` model.

**Pattern reference:** Prompt `07d` alert worker backlog health; prompt `14` item 1; `alert_router.py` manual delivery latency samples; `.cursor/rules/project-rules-and-memories.md` discovery-anchored latency preference.

---

### Phase 1 — Chain-partitioned scheduling topology

**Current behavior:** One `ScopeDexCandidateQueue` instance wrapping shared hot and cold `asyncio.PriorityQueue`s; twelve hot workers all call `queue.get("hot")`; `_enqueue_observation` uses global hot/cold admission caps; `_preset_lane` maps both `argus_gainers` and `launchpad_discovery` to hot (all 14 enabled presets → hot).

**Required behavior:** Introduce `ScopeDexScheduler` in new module `scopedex/scheduling.py` that resolves partition key: when `scheduling.enabled` and `mode=chain_partitioned`, route hot targets to `hot:{chain_id}` partitions (**both** `argus_gainers` and `launchpad_discovery` on the same chain share that chain’s hot partition unless a future preset override says otherwise). Preserve global cold queue and four cold workers for `community_takeover` / `trending`. Spawn `chains.<id>.hot_worker_count` enrich tasks per active chain; cold worker count remains configurable via `defaults.cold_worker_count` (live 4). Per-partition queue max entries configurable with **sum ≥ 8192**. Admission limit resolved preset → chain → global default (**global hot default remains 72**). Dedupe TTL semantics (`request_reuse_ttl_seconds`) must remain per-partition or documented cross-partition behavior — claim-verify before sharing dedupe cache across partitions. All fourteen enabled presets continue to enqueue; none disabled.

**Input/output contract:** Input `ScopeDexEnrichTarget` + preset metadata at enqueue; output partition queue key and worker binding; dequeue ordering unchanged (priority then `enqueued_at`).

**Integration points:** `scopedex/queue.py`, `scopedex/worker.py` `start`/`stop`, `ScopeDexConfig`, `config/config.yaml`, `web/main.py` lifecycle (partial startup failure closes resources).

**Pattern reference:** `AlertWorker` priority lanes (`07c`); existing hot/cold lane split in `ScopeDexWorker.start`; `ScopeDexPresetRegistry.by_chain`; `ScopeDexCandidateQueue` dedupe + `scopedex_queue_full` metrics.

---

### Phase 2 — M5-aware priority and dedupe upgrade

**Current behavior:** Priority set solely by preset role in `_enqueue_observation` (`argus_gainers=0`, `launchpad_discovery=1`, else `2`); WS argus boards sorted by Dex `priceChangeM5` URL param but enqueue priority ignores magnitude; launchpad presets ranked by `trendingScoreH6` — out of scope for m5 boost unless explicitly extended. Dedupe within `request_reuse_ttl_seconds` **rejects** re-enqueues with same `dedupe_key` (`put` returns `False`, metric `duplicate`) even when WS shows higher m5 on next poll.

**Required behavior:** At discovery for **argus_gainers** presets, extract per-candidate m5 from WS payload into observation/enrich context (reuse `_extract_candidate_pair_hints` / `_pair_m5_value` in `client.py`). Priority composer: when role config enables m5 priority, compute priority as role base minus clamped integer m5 boost (lower number = higher precedence; consistent with CTO at -10 from `dexscreener_events_listener.py`). Default plan: **enable m5 priority for `argus_gainers` only**; keep `launchpad_discovery` at base priority 1 without m5 boost unless soak proves benefit. Dedupe upgrade: if duplicate dedupe_key arrives within TTL with strictly higher m5, bump queue priority or replace queued item per safe semantics (**must not duplicate alerts** — coordinate with existing Argus dedupe / cooldown contracts). Threshold references for logging only bind to `mid_age_gainer_gate.min_price_change_m5` (40.0 live) and `primary_alert_gate.min_price_change_m5` (20.0 live) — no duplicate magic numbers.

**Input/output contract:** Input WS observation payload + role scheduling config; output integer priority on `ScopeDexEnrichTarget`; dedupe store may track best-known m5 per key.

**Integration points:** `scopedex/client.py` discover path, `scopedex/worker.py` `_enqueue_observation`, `scopedex/queue.py`.

**Pattern reference:** Dex WS `rankBy[key]=priceChangeM5` on argus presets; CTO priority -10; `_QueuedTarget` ordering in `queue.py`.

---

### Phase 3 — WS pool split (discovery vs enrich)

**Current behavior:** Single `scopedex_ws_slot()` semaphore (`ws_max_concurrent: 4`) shared by all discovery loops and pairs-search enrich.

**Required behavior:** Nested sub-pools under configured shares (`discovery_share` + `enrich_share` ≤ `total_max_concurrent`, default 3+1). Discovery loops acquire discovery pool; `pairs_search.py` enrich acquires enrich pool. Preserve `ws_min_interval_seconds` (live 0.2) between slot acquisitions. Hard total cap remains 4 unless new spike documented. Emit `scopedex_ws_slot_wait_ms` by pool kind.

**Input/output contract:** Context managers replace or wrap existing `scopedex_ws_slot`; no change to WS message contracts.

**Integration points:** `scopedex/ws_concurrency.py`, `scopedex/client.py` discover_preset, `scopedex/pairs_search.py`.

**Pattern reference:** Existing `ws_concurrency.py` module docstring and 2026-07-21 config comment; `monitoring/rpc_client.py` shared semaphore pattern.

---

### Phase 4 — Alert-first enrich profile

**Current behavior (cache miss path, accurate call order):** `_handle_enrich_target` → pre-enrich skips (`evaluate_scopedex_enrich_candidate`, mint suffix) → optional cache hit branch → budget `ProviderCapabilityRegistry.admit` → **`fetch_market_snapshot`** (HTTP api.dexscreener.com, then **`_enrich_holders`**, then **`_enrich_pairs_search_volume`**) → **`_finalize_enrich_after_snapshot`** (for `solana_pumpfun_gainers_m5`: suffix → pump late-bind → lineage classify → mayhem block → venue gate → lineage gate; other presets: lineage classify → suffix → venue → lineage) → **`_record_enrichment`** (primary / mid_age / OG / launchpad graduated gates → `_queue_argus_ravn_response`) → forensic sink schedules post-alert persist (`record_provider_event`, lineage evidence, `upsert_market_snapshot`, requal). **Cache hit path** may still await `_ensure_pair_details_launchpad_origin` (HTTP pair-details) before `_finalize_enrich_after_snapshot`. Alert gates therefore wait for full HTTP+holders+pairs-search+lineage classify even though post-alert SQLite writes are already async.

**Required behavior:** Configurable enrich profiles (`alert_first` vs `full`). For `alert_first` (enable on Solana `argus_gainers` presets only after Phase 4 tests — not launchpad_discovery initially): after **HTTP-only** snapshot fetch (or minimal fetch contract that satisfies gate fields — claim-verify against `evaluate_primary_alert_materiality_gate` / `evaluate_mid_age_gainer_gate`), run in-memory gates in existing `_finalize_enrich_after_snapshot` order (**preserve pumpfun late-bind ordering** for `PUMPFUN_GAINERS_PRESET_ID`), then `_record_enrichment` and `_queue_argus_ravn_response` **before** awaiting holders and pairs-search WS. Durable `alert_queued` and required token upsert on hot path remain synchronous per `AGENTS.md`. Defer holders fetch, pairs-search WS, durable lineage evidence append, `record_provider_event`, `upsert_market_snapshot`, requalification via expanded `ScopeDexForensicSink` / cold follow-up on same target. Mid-age and primary holder concentration gates **fail-open on unknown** when holders not yet fetched (`argus_ravn_response.py`). Re-audit **cache-hit** and **pair-details origin** paths — defer or bound origin HTTP where prompt `33` contracts allow. Gate order **inside** `_record_enrichment` unchanged (primary → `primary_gate_stale_pair` → mid_age → graduated_moving → OG). `launchpad_discovery` role keeps `full` profile and `graduated_discovery_gate` behavior unless separately approved.

**Input/output contract:** Hot path: `alert_queued` when gates pass; cold path: eventual full snapshot and forensic rows. Return status strings remain compatible with enrich loop logging.

**Integration points:** `scopedex/worker.py`, `scopedex/client.py` (stage-split fetch), `scopedex/forensic_sink.py`, `social/argus_ravn_response.py`, `alerting/argus_delivery.py`.

**Pattern reference:** Prompt `10e` gate functions; prompt `08b` Argus enqueue; existing post-alert forensic sink in `_record_enrichment`; prompt `14` item 3; prompt `33` pumpfun late-bind order in `_finalize_enrich_after_snapshot` docstring.

---

### Phase 5 — Provider budget auto-scale

**Current behavior:** Fixed internal RPM caps in `config/config.yaml` provider_registry: `scopedex_http_pair` **240/min**, `scopedex_http_token` **240/min**, `scopedex_http_search` **120/min** (rolling 60s windows). Twelve hot workers can contend for budget; Bruno window showed budget was **not** the binding constraint (0 rejects).

**Required behavior:** When `scheduling.provider_budget.scale_with_workers` true, derive scopedex HTTP route rolling caps from sum of hot worker counts × documented expected enrich rate per worker per route family, with **floor** at current live values above. Still call `ProviderCapabilityRegistry.admit`; never bypass. Spike or soak before raising floors. Budget evidence persist via forensic sink (`scopedex_budget`) must remain intact.

**Input/output contract:** Unchanged `ProviderBudgetRequest` / admission result semantics.

**Integration points:** `contracts/provider.py`, `config/config.yaml`, scheduler worker counts.

**Pattern reference:** Prompt `14` item 6; existing budget evidence records in `evidence_records`.

---

### Phase 6 — Redis snapshot mirror (optional, defer)

**Current behavior:** `_load_cached_snapshot` reads SQLite only.

**Required behavior:** Only implement if Phase 1+4 fail Solana SLO after soak. TTL mirror with version and timestamp; fail-open to SQLite; no gate authority on Redis alone.

**Pattern reference:** Prompt `04a`; TwitterFetcher `customer_runtime_store.py` reference-only.

---

## Configuration Schema (describe in Pydantic — no new magic defaults)

Add nested `scheduling` under `ScopeDexConfig` with validated models. Key groups the implementing agent must model:

- **Master switch:** `enabled` boolean; `mode` enum `shared | chain_partitioned | preset_partitioned` (implement `chain_partitioned` first; others may raise not-implemented until needed)
- **defaults:** hot worker count, hot queue max, hot/cold admission limits — defaults must equal live top-level scopedex values when scheduling disabled
- **chains:** per-chain hot worker count, hot queue max, hot admission limit, ws discovery slots, ws enrich slots, optional weight for future WFQ
- **roles:** base priority, m5 priority enabled flag, max boost, optional threshold references pointing at existing gate config keys not duplicated values
- **presets:** optional overrides for admission, enrich_profile name, priority bias
- **enrich_profiles:** named profiles with booleans for skip holders before alert, skip pairs-search before alert, defer lineage persist, defer requalification
- **ws_pools:** total max concurrent (≤ existing `ws_max_concurrent`), min interval, discovery share, enrich share
- **provider_budget:** scale_with_workers flag, baseline http pair RPM floor
- **slo:** per-chain hot lane p95 lag ms targets for metrics/alerts only

Extend `ScopeDexPreset` optionally with `hot_admission_limit_per_observation`, `enrich_profile`, `priority_bias` — all optional null meaning “inherit scheduler resolution.”

Ship conservative production defaults in `config/config.yaml`: scheduling enabled with `chain_partitioned`; Solana 8 / BSC 3 / TON 1 hot workers (sum 12); m5 priority enabled for `argus_gainers` role only; **do not** enable `alert_first` on any preset until Phase 4 tests pass — then enable for all six enabled Solana/BSC/TON **argus_gainers** presets or subset starting with `solana_pumpfun_gainers_m5` per soak sign-off. Keep `launchpad_discovery` presets on `full` profile initially.

---

## Implementation Phasing

| Phase | Items | Done when |
| --- | --- | --- |
| 0 | Observability | Bruno replay produces labeled lag breakdown via spike; metrics visible in runtime_metrics |
| 1 | Scheduler + partitions | `scheduling.enabled=false` identical to today; Bruno replay Solana pumpfun p95 lag <180s under recorded load OR documented blocker |
| 2 | M5 priority + dedupe | Stress test: high-m5 Solana dequeues before low-m5 in same partition |
| 3 | WS pools | Discovery not blocked by pairs-search soak; no WS 429 regression in 30m |
| 4 | alert_first | Solana argus p95 observed→alert_queued <60s soak; scopedex gainer tests pass |
| 5 | Budget scale | No sustained budget reject at configured worker sum |
| 6 | Redis mirror | Only if SLO miss after Phase 4 |

Implement phases **sequentially**; each phase must pass its done condition before enabling dependent config in production defaults.

---

## Acceptance Criteria

- Requirement traceability checklist in task completion chat per `AGENTS.md` Task completion verification gate
- No enabled preset removed or disabled
- Sum partitioned hot workers ≥ 12; sum partitioned queue capacity ≥ 8192
- `scheduling.enabled: false` rollback verified by test
- `evaluate_primary_alert_materiality_gate` and `evaluate_mid_age_gainer_gate` behavior unchanged unless Phase 4 documents intentional fail-open timing for holders-only fields
- Gate order in `_record_enrichment` unchanged
- SQLite durable authority preserved; Redis optional phase fail-open
- No regression to `10d` lineage for `launchpad_member` presets in existing tests
- `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` pass
- Focused `poetry run pytest` for scopedex worker, queue, scheduling config, alert-first path
- Discrepancy log entry with rollback path for scheduling and alert-first profile
- Forensic narrative in chat; machine-readable spike JSON only under `playground/out/scopedex_enrich_scaling/` if needed

---

## Verification Plan

1. Mandatory Claim Verification Gate (below) before any production edit
2. Extend `probe_scopedex_enrich_queue_lag.py` for Bruno and BSC fourmeme windows; compare before/after lag distributions
3. Bounded soak or replay: discovery enqueue rate with scheduling enabled; capture p95 lag per chain and preset
4. ProviderBudget: no sustained scopedex HTTP reject at scaled caps
5. WS: no 429 storm in 30m soak with pool split; total concurrent ≤4
6. Regression: cache-hit path, `_ensure_pair_details_launchpad_origin`, graduated discovery gate, `evaluate_scopedex_enrich_candidate` skips, pumpfun late-bind path (`PUMPFUN_GAINERS_PRESET_ID`), CTO enqueue from `dexscreener_events_listener.py`
7. Config rollback test: scheduling disabled restores legacy queue topology

---

## Deliverables

- Production modules and config as scoped above
- New `scopedex/scheduling.py` and tests
- Updated `03_discrepancy_log.md` with **two** entries: (1) **audit-p14** — prompt `14` partial status (capacity lift, WS concurrency, forensic post-alert sink done; chain partition, m5 priority, alert-first pre-I/O split not done; ARCH-03 errata); (2) scheduling + alert-first rollout with rollback via `scheduling.enabled: false`
- Spike script updates under `playground/tests/` (local-only)
- Optional JSON fixtures under `playground/out/scopedex_enrich_scaling/` (local-only)
- Chat forensic bundle: findings matrix confirmation, before/after lag table, config knob table, operator-facing note on Mid Reheat latency improvement expectation

---

## Blocking Conditions

- Claim verification proves module names, worker startup shape, or priority assignment differ materially from this prompt — stop and revise prompt/discrepancy log first
- Hot path cannot satisfy `10e`/`mid_age_gainer_gate` without HTTP snapshot — document minimal hot fetch contract; do not skip HTTP
- Concurrent workers cause SQLite lock retry exhaustion when forensic sink backpressure forces **sync** `_persist_cold_work` — expand sink capacity or bound sync fallback before raising worker counts further
- WS pool split causes discovery 429 spike in soak — revert shares, keep total 4
- Redis mirror would become gate authority — do not ship Phase 6

---

## Traceability Map

| Finding ID | Phase owner | Stop condition |
| --- | --- | --- |
| BRUNO-01, BRUNO-02 | 1, 4 | Solana observed→alert p95 within SLO |
| LAG-01, LAG-02 | 1, 2 | Solana lag decoupled from BSC flood in replay |
| ARCH-01 | 1 | Partitioned queues live |
| ARCH-02, ARCH-05, ARCH-08 | 4 | alert_queued before holders/pairs-search; cache-hit origin bounded |
| ARCH-03, ARCH-04, ARCH-07 | 2 | M5 bump + dedupe upgrade in soak |
| LAG-05 | 3 | WS wait metrics balanced |
| LAG-04 | 5 | Budget not binding at scale |
| Panda (prompt 14) | 1, 4 | BSC lag documented; not worsened |
| Prompt 14 open items | 0–5 | Audit table all **Done** or deferred with reason |

---

## Sibling and Downstream Coordination

- Prompt `33` pumpfun late-bind: do not reorder venue/lineage for pumpfun in ways that conflict with alert-first split — claim-verify gate order on `PUMPFUN_GAINERS_PRESET_ID` path
- Prompt `09a`: if Redis mirror added in Phase 6, measure fanout pressure
- Do not weaken `10e` Argus budgets without operator sign-off
- Update KB `04-config-and-lifecycle.md` only if operator requests; discrepancy log is primary for capacity/scheduling changes
- Copycat meta and gainer exit workers remain separate sequential loops; ensure snapshot reads remain consistent

---

## Mandatory Claim Verification Gate (read before writing code)

**Every statement in this prompt is a hypothesis until re-verified against the live codebase the same day you implement.**

Before editing any file under `src/degenscope_v2/scopedex/` or `config/`:

1. **Read whole hot-path modules** — especially `scopedex/worker.py` (`_discover_loop`, `_enqueue_observation`, `_handle_enrich_target`, `_finalize_enrich_after_snapshot`, `_record_enrichment`), `scopedex/queue.py`, `scopedex/client.py`, `scopedex/ws_concurrency.py`, `scopedex/forensic_sink.py`, and `core/config.py` `ScopeDexConfig` — not just line anchors from this prompt.

2. **Confirm naming and relationships** — Verify class and method names, worker task spawn counts in `ScopeDexWorker.start`, priority assignment in `_enqueue_observation`, dedupe_key composition on `ScopeDexEnrichTarget`, CTO enqueue path in `dexscreener_events_listener.py`, and that live `config/config.yaml` values match the Rationale Guardrails table (not stale KB defaults in `04-config-and-lifecycle.md`).

3. **Correct known stale claims** — Prompt `14` ARCH-03 priority inversion is **wrong** for current code (`argus_gainers=0`, `launchpad_discovery=1`); Bruno starvation is BSC volume on a shared hot queue, not launchpad priority. Prompt `14` HTTP budget 120/min is stale; live pair/token routes are 240/min, search 120/min. Prompt `14` “single enrich consumer” is obsolete after 12 hot workers — backlog is shared-queue topology. **Post-alert persist is already async** via forensic sink; Phase 4 targets **pre-alert** holders/pairs-search/lineage blocking, not moving alert after sink. `scopedex_enrich_queue_lag_ms` already has `lane`/`role` labels — Phase 0 adds `chain_id`/`preset_id`. `ws_page_depth` lives on presets, not top-level config.

4. **Verify enabled presets** — Use the Live topology snapshot table; do not assume `solana_launchpad_gainers_m5` or `solana_pumpfun_on_curve` are enabled.

5. **Gate order** — Read `_record_enrichment` and `05-scopedex-pipeline.md`; read `_finalize_enrich_after_snapshot` pumpfun late-bind branch; Phase 4 must not reorder primary → mid_age on stale_pair → OG logic inside `_record_enrichment`.

6. **Spike artifacts** — `playground/` is gitignored; if local paths missing, run or extend spikes before promoting config.

7. **Flag discrepancies** — If any contract conflicts with live code, config, or SQLite replay, **stop**, document in chat and `03_discrepancy_log.md`, propose prompt amendment before proceeding.

8. **Style and gates** — Follow `AGENTS.md` / `CLAUDE.md`; run `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` before sign-off.

**Only after steps 1–7 are satisfied may you write production code for this prompt.**
