# Production Soak Audit — Completion Report

**Soak window:** 2026-07-04T22:26Z → 2026-07-05T13:56Z (~15.5h)  
**Production safety:** Read-only operations under `/var/www/degenscope` only. No `git pull`, no service restarts, no config mutations. Snapshot created and **deleted** after analysis.  
**Phase 2 (implementation planning):** `Resources-tracked/production_soak_implementation_plan.md` — see **Implementation Phase Handoff** at end of this report.

---

## Executive Summary

1. **Pump bounded delivery is live** — 268 `alerts_sent` (254 Pump-family triggers). Prior Jul 3 soak had **0** pump-named triggers (**REM-024: fixed/partial**).
2. **ScopeDex enrich lane collapsed this soak** — `market_snapshots` = **0 rows**; `scopedex.log` stopped at **05:39 UTC** (~7h in). No ScopeDex/Argus/copycat-meta Telegram alerts.
3. **Attention lane delivers but precision is weak** — `PUMP_ATTENTION` +15m win rate ≥10% mcap = **24.1%**; overall pumpfun median +15m = **−4.5%**; quality-watch flat-FP rate **61.7%**.
4. **Direct-flow lane is structurally blocked** — zero flow windows; `PUMP_DIRECT_LAUNCH` alerts fire (141) but **6/141** have baseline mcap for outcome replay.
5. **Policy calibration gap** — 706,550 pump signal decisions: **78.5% `unknown`**, 16% `suppress`; `pump_calibration_runs` empty.
6. **Suppression pressure is high** — 31,983 `pump_alert_enqueue_suppressed`; 28,083 `attention_viewer_gate_fail`; 69,353 `scopedex_candidate_skipped` in `degenscope.log`.
7. **Copycat-meta lane dormant** — 0 pending rows, 0 cluster alerts; scopedex component log dominated by `copycat_meta_candidate_rejected` (`missing_liquidity` on Pump attention route).
8. **Gecko rate-limit budget stressed** — 8,207 HTTP 429 events in `geckoterminal.log`.
9. **ScopeDex WS ingest blocked once** — `scopedex_worker_start_blocked` ×1 (residential proxy fix is separate; not expanded per audit scope).
10. **Top actions:** (a) restore ScopeDex snapshot persistence + WS worker uptime, (b) tighten attention materiality/viewer gates using soak Pareto data, (c) unblock direct-flow parser before scaling `PUMP_DIRECT_LAUNCH` volume.

---

## Step Execution Status

| Step | Status | Notes |
|------|--------|-------|
| Read prior art (Telegram report §P, remediation overview) | **PASS** | Methodology and REM ids reused |
| Local log inventory (~376 MB) | **PASS** | `playground/out/production_soak_audit/log_inventory.json` |
| VPS read-only DB snapshot | **PASS** | `degenscope_audit_20260705.db` (6.1 GB); **deleted** after analysis |
| SCP analysis scripts to VPS | **PASS** | 6 scripts copied to `/var/www/degenscope/playground/tests/` |
| `alert_performance_analysis.py` | **PASS** | 268 alerts analyzed |
| `pumpfun_bounded_delivery_soak_analysis.py` | **PASS** | 15.51h soak report |
| `og_material_pump_lane_analysis.py` | **FAIL** | `ValueError: Invalid isoformat string: 'None'` on prod null timestamps |
| `scope_signal_remediation_analysis.py` | **PASS (empty)** | 0 scope rows — no ScopeDex alerts in soak |
| `scope_signal_outcome_replay.py` | **PASS (empty)** | 0 candidates — no ScopeDex surfacing |
| `scope_signal_outcome_breakdown.py` | **SKIPPED** | Depends on replay rows |
| SCP aggregates to local | **PASS** | Tarball → `playground/out/production_soak_audit/` |
| Local Redis dump analysis | **PASS** | DB2: 2 keys only (deployment mirrors) |
| Delete VPS snapshot | **PASS** | Confirmed absent |
| No `src/` changes | **PASS** | Read-only audit |

---

## Pipeline Map

```mermaid
flowchart TB
  subgraph healthy [Healthy Lanes]
    PF[Pump.fun listener\n123,450 events] --> PW[Pump intelligence worker\n43,050 curve snapshots]
    PW --> MAT[Materiality gate\n3,085 first qualified]
    MAT --> AQ[alert_queued 441]
    AQ --> TG[Telegram 268 sent\n254 Pump triggers]
  end

  subgraph broken [Broken / Dormant Lanes]
    SD[ScopeDex WS worker] -->|start_blocked x1| SKIP[69,353 candidate_skipped]
    SD --> MS[(market_snapshots\n0 rows)]
    CM[Copycat-meta worker] --> REJ[22,234 rejected\nmissing_liquidity]
    CM --> CL[(0 cluster alerts)]
    AR[Argus/RAVN primary] -->|no snapshots| OFF[0 Scope alerts]
  end

  subgraph degraded [Degraded]
    GK[GeckoTerminal] --> R429[8,207 x HTTP 429]
    DF[Direct flow parser] --> ZERO[0 flow windows]
  end
```

| Lane | Status | Evidence |
|------|--------|----------|
| Pump.fun listener → intelligence | **Healthy** | 123,450 events; 3,140 candidate states |
| Pump bounded Telegram delivery | **Healthy (new)** | 268 alerts; dedicated PUMP_* triggers |
| Pump direct-flow | **Broken** | 0 flow windows; 9,145 `pump_direct_flow_incomplete` |
| ScopeDex WS → enrich | **Broken** | 0 `market_snapshots`; log stopped 05:39Z |
| Argus/RAVN Scope alerts | **Dormant** | 0 SCOPE_ALERT/ANALYZER in `alerts_sent` |
| Copycat-meta cluster | **Dormant** | 0 pending, 0 confirm/exit alerts |
| Bags SOCIAL_LEAD | **Low volume** | 6 sent; 0 mcap baseline join |
| Trading coordinator | **Minimal** | 2 BUY, 1 SELL_ALL, 4 TRADE_FAILED |
| Twitter/social | **Active logs** | 88,707 social.log lines (full funnel SQL deferred) |

---

## Signal Funnel Metrics (15.5h prod soak)

| Stage | Count | Notes |
|-------|------:|-------|
| `pumpfun_event_detected` (logs) | 123,450 | Listener active full soak |
| `pump_attention_observations` | 43,050 | 180 distinct mints |
| `pump_signal_decisions` | 706,550 | 555,112 unknown / 113,381 suppress |
| `pump_alert_materiality_decisions` | 38,057 | 22,878 cooldown suppress |
| `token_events` `alert_queued` | 441 | 172 unique mints |
| `alerts_sent` | 268 | 100% queued→sent for pump mints |
| Observation → sent rate | 20.6% | 37/180 attention mints got any alert |

**Top suppression reasons (logs):**

| Event | Count |
|-------|------:|
| `scopedex_candidate_skipped` | 69,353 |
| `pump_alert_enqueue_suppressed` | 31,983 |
| `attention_viewer_gate_fail` | 28,083 |
| `pump_direct_flow_incomplete` | 9,145 |
| `direct_policy_degraded` | 13,498 |
| Gecko HTTP 429 | 8,207 |

**`alerts_sent` by trigger:**

| Trigger | Count |
|---------|------:|
| PUMP_DIRECT_LAUNCH | 141 |
| PUMP_DIRECT_LAUNCH_ANALYZER | 62 |
| PUMP_ATTENTION | 29 |
| PUMP_ATTENTION_ANALYZER | 22 |
| SOCIAL_LEAD_SIGNAL | 6 |
| TRADE_* | 8 |

---

## Outcome Replay Summary

**Methodology:** Anchor at `alerts_sent.sent_at`; measure mcap from `pump_curve_snapshots`; horizons +5m/+15m/+60m/+4h/+24h; win = ≥10% mcap gain at +15m; flat = |change| < 1%.

| Route / trigger | Alerts | Baseline mcap | +15m win ≥10% | Median +15m mcap % |
|-----------------|-------:|--------------:|--------------:|-------------------:|
| PUMP_ATTENTION | 29 | 29/29 | **24.1%** | −4.5% |
| PUMP_ATTENTION_ANALYZER | 22 | 22/22 | 13.6% | −1.3% |
| PUMP_DIRECT_LAUNCH | 141 | 6/141 | 0% | −54.6% (n=1) |
| PUMP_DIRECT_LAUNCH_ANALYZER | 62 | 3/62 | 0% | n/a |
| **All pumpfun** | 254 | 60/254 | **3.9%** | −4.5% (n=43) |

**Quality-watch cohort (pre-alert, from pumpfun analysis):**

| Viewer bucket | n | Median +15m | Win ≥10% |
|---------------|--:|------------:|---------:|
| 21+ viewers | 19 | −0.16% | **15.8%** |
| 6–20 | 50 | −0.21% | 10.0% |
| 1–5 | 250 | −0.02% | 4.0% |
| All deduped watches | 321 | −0.04% | 6.2% |

**vs Jul 3 baseline (§O):** Prior soak had 0 pump triggers and ~2.5h ScopeDex-heavy window. This soak is Pump-dominated with measurable attention outcomes; ScopeDex replay not comparable (0 snapshots).

---

## Token Exemplars

| Mint (prefix) | Route | Decision | +15m mcap | Lesson |
|---------------|-------|----------|----------:|--------|
| `9uaWRZvAyrM21JsW` | PUMP_ATTENTION | Delivered | **+178.8%** | High viewer attention can produce strong short-term runners |
| `ChJqQSFK1JUPCaoG` | PUMP_ATTENTION + ANALYZER | Delivered | +110.0% | Duplicate primary+analyzer on same mint — budget/formatting noise |
| `6mUXxdGMtxKDSw6z` | PUMP_ATTENTION | Delivered | +50.5% / +46.7% | Repeat alerts on same mint at different mcaps |
| `mMWqVjhnEyi4M3Wc` | PUMP_ATTENTION | Delivered | +22.2% | Moderate winner; viewer bucket matters |
| `3jtV4GJZsMzp8aqk` | PUMP_ATTENTION → DIRECT | Delivered | **−48.4% / −54.6%** | Route escalation did not improve outcome |
| `GdZQmjMxkFfgaWSn` | PUMP_ATTENTION | Delivered | −46.9% | False positive despite delivery |
| Graduated cohort (60 mints) | Pump soak | Captured | avg peak +318% | Graduation correlates with upside but only 20.6% observation→alert |

---

## REM Regression Matrix (REM-001…026)

| REM | Prior status | This soak | Evidence |
|-----|-------------|-----------|----------|
| REM-001–003, 006, 008–010, 012–015, 020–023 | Open (formatting) | **Unknown** | Not verified via live Telegram samples |
| REM-004 | Open (rank: copycat) | **N/A** | 0 Argus analyzer alerts sent |
| REM-005 | Open (pool/mint identity) | **N/A** | 0 `market_snapshots`; no DLMM/CLMM rows |
| REM-007 | Open (stale primary_alert gate) | **N/A** | 0 ScopeDex primary alerts |
| REM-011 | Open (copycat duplication 12k/739) | **Fixed?** | 0 pending rows — lane inactive, not proven fixed |
| REM-016 | Open (absurd mcap display) | **Unknown** | 0 cluster alerts to replay |
| REM-017 | Open (cluster sort) | **N/A** | 0 cluster alerts |
| REM-018 | Open (launchpad/lineage gates) | **Partial** | Pump-only soak; BSC/ScopeDex dormant |
| REM-019 | Open (orphan exits) | **N/A** | 0 confirm/exit alerts |
| **REM-024** | **Critical** (0 pump alerts) | **FIXED/PARTIAL** | 254 pumpfun alerts with dedicated triggers |
| REM-025–026 | Analysis/git | **Updated** | This audit |

**SOAK-F07/F08 (ScopeDex ingest):** **Regressed/worse** — 69,353 skips vs ~39,568 prior; 0 snapshots vs thousands before.

---

## Requirement Traceability

| Finding | REM / prompt | Evidence | Recommendation | Owner |
|---------|-------------|----------|----------------|-------|
| Pump delivery activated | REM-024, `10c` | 268 alerts; PUMP_* triggers | Tune caps using soak Pareto; add viewer≥10 gate for primary | config + `10c` |
| ScopeDex enrich dead | REM-024, `08a`/`10b` | 0 market_snapshots; scopedex log 7h | Restore WS worker; fix ingest blocked state; verify snapshot writer | ops + code |
| Direct flow parser missing | `10c`, pump gaps §L | 0 flow windows; 9,145 incomplete | Block or suppress PUMP_DIRECT_LAUNCH until flow lands | code |
| Attention flat-FP 61.7% | `10c` | quality_watch cohort | Raise viewer gate to ≥6–10; cap analyzer at 1/15m | config |
| Policy unknown 78.5% | calibration prompts | 555k unknown decisions | Run calibration soak → `pump_calibration_runs` | ops + `10c` |
| Copycat-meta inactive | REM-011, `10f` | 0 clusters; 22k rejections | Fix `missing_liquidity` registration for Pump route OR disable worker noise | code |
| Bags mcap join blocked | `10i` | 0/6 SOCIAL_LEAD baselines | Persist Bags mcap snapshots | code |
| Gecko 429 storm | F-04 closed (auxiliary) | 8,207 429s | Rate-limit budget/backoff review | config |
| og_material script crash | new | null `observed_at` in prod | Harden script null handling; re-run when ScopeDex returns | spike |
| horizon_results table | `10i` | table absent | Migration/schema follow-up | code |

---

## Prioritized Remediation Backlog

| Priority | Action | Prompt file |
|----------|--------|-------------|
| **P0** | Restore ScopeDex worker + snapshot persistence | `08a_scopedex_ws_candidate_extraction.md`, ops runbook |
| **P1** | Tighten attention delivery gates (viewer≥10, cap 2/15m primary) | `10c_pump_bounded_delivery_activation.md` |
| **P1** | Disable or gate PUMP_DIRECT_LAUNCH until flow parser complete | `10c` / pump flow parser prompt |
| **P1** | Calibration promotion (`unknown` → qualify/suppress) | `10c` + calibration soak |
| **P2** | Copycat-meta Pump route liquidity registration | `10f_copycat_meta_cluster_product_fixes.md` |
| **P2** | Re-run `og_material_pump_lane_analysis.py` after ScopeDex restore | this audit follow-up |
| **P2** | Bags SOCIAL_LEAD mcap persistence | `10i_horizon_results_and_bags_mcap_join.md` |
| **P3** | Telegram formatting REM-001–023 verification | `10e_alert_viewmodel_unification.md` |

---

## Production Safety Attestation

- Operations confined to `/var/www/degenscope`
- **No** `systemctl`, `.env` edits, `git pull`, deploy, Redis/SQLite writes, or restarts
- Read-only SQLite snapshot via `.backup`; snapshot **deleted** after analysis
- Only aggregated JSON/CSV pulled locally (~37 KB tarball)
- Credentials referenced from `.env.server.credential` only; not embedded in artifacts
- No `src/` changes; no quality gates required

---

## Machine-Readable Artifacts (local)

```
playground/out/production_soak_audit/
├── vps_mint_manifest.json          # 4,490 prod mints
├── vps_soak_subset.db              # 403 MB mint-scoped prod subset
├── alert_performance/alert_performance_analysis.json
├── pumpfun_bounded/analysis_report.json
├── gate_pareto_simulation.json
├── false_negative_analysis.json
├── direct_flow_audit.json
├── config_behavior_delta.json
├── log_forensics.json
├── dexscreener_cache/              # 322 token fixtures
├── deep_winrate/                   # full deep pass
├── pnl_strategy/                   # PnL + tiered_gate_counterfactual.json
├── log_inventory.json
├── redis_inventory.json
└── scope_replay/*.json
```

See **Implementation Phase Handoff** (end of document) for Phase 2 planning index.

---

## Remaining Gaps / Blockers

1. **`og_material_pump_lane_analysis.py`** — failed on prod null timestamps; needs script hardening (separate spike, not authorized `src/` change here).
2. **ScopeDex outcome replay** — blocked by 0 `market_snapshots`; cannot assess REM-005/007/018 on this soak.
3. **External OHLCV backfill** — not run at scale (replay returned 0 ScopeDex candidates); DexScreener spot checks deferred.
4. **`coverage_latency_measurements`** — table absent on prod schema migration 025.
5. **Long horizons (+4h/+24h)** — most alerts too recent within soak window for reliable +4h/+24h stats.

---

## What Changed Since Prior Audits

| Metric | Jul 3 soak | This soak (Jul 4–5) |
|--------|-----------|---------------------|
| Pump triggers in `alerts_sent` | **0** | **254** |
| Total alerts | ~54 | **268** |
| `market_snapshots` | 2,915+ Solana | **0** |
| `scopedex_candidate_skipped` | ~39,568 | **69,353** |
| Copycat pending rows | 12,048 / 739 | **0 / 0** |
| Soak duration | ~2.5h (analysis window) | **15.5h** |
| Pump listener events | ~5,806–6,557 | **123,450** |

**Bottom line:** Pump bounded delivery remediation landed and is producing volume, but **entry signal quality is weak** (3.9% aggregate +15m win rate, 61.7% flat on quality watches). ScopeDex/Argus/copycat-meta lanes regressed to near-zero this soak and should be treated as **P0 ops/code** before rebalancing attention caps or expanding direct-launch volume.

---

## Follow-up Analysis (Full Pass — Jul 5)

Second VPS read-only snapshot (`degenscope_audit_20260705.db`, 6.1 GB) created, full script suite executed, aggregates pulled, snapshot **deleted**. Local log forensics, DexScreener exemplars, and config cross-link completed.

### Corrected findings vs initial pass

| Initial claim | Follow-up evidence | Revised conclusion |
|---------------|-------------------|-------------------|
| 0 complete `pump_flow_windows` | **20,841 complete**, 6,764 incomplete | Direct-flow parser **partially landed**; gate enforced |
| Direct-launch gate bypass (P0) | **0** alerts without complete flow window | **Retracted** — not a gate bypass |
| `og_material` script crash | Hardened null `observed_at`; re-ran on VPS | **0 market_snapshots** — N/A this soak |
| False-negative set | 51 quality watches, 32 queued, **19 never alerted** | Recall gap on attention lane |

### Gate Pareto (viewer threshold)

| Threshold | Eligible watches (est.) | Win ≥10% @ +15m (est.) |
|-----------|------------------------:|------------------------:|
| 6 (current) | 69 | 11.6% |
| 8 | 19 | 15.8% |
| **10 (recommended)** | **19** | **15.8%** |
| 21 | 19 | 15.8% |

Delivered `PUMP_ATTENTION` win rate: **24.1%** (29 alerts). Quality-watch flat-FP rate: **61.7%**.

### Direct-flow lane

- 203 direct-family alerts (`PUMP_DIRECT_LAUNCH` 141 + analyzer 62)
- Flow windows: 20,841 complete / 6,764 incomplete (top missing field: `sol_amount`)
- **Outcome replay blocker:** only **6/141** `PUMP_DIRECT_LAUNCH` alerts have pump_curve baseline mcap — fix snapshot join, not enqueue gate

### Schema / infra

- Migration: `025_copycat_meta_runners`
- `coverage_latency_measurements`: **absent** (latency budget analysis blocked)
- `pump_calibration_runs`: **empty** (78.5% `unknown` policy decisions unpromoted)
- Social lane: 15,780 search requests, 68k+ rate-limit log events, 6 `SOCIAL_LEAD_SIGNAL` alerts

---

## Actionable Recommendations (Follow-up)

Each item: priority, exact change, target, evidence, remediation prompt, expected impact.

### P0 — ScopeDex ingest restore (ops)

| Field | Value |
|-------|-------|
| **Action** | Deploy residential proxy; restart ScopeDex WS worker; verify `market_snapshots` writer |
| **Target** | Ops runbook + `08a_scopedex_ws_candidate_extraction.md` |
| **Evidence** | 0 `market_snapshots`; `scopedex.log` stopped 05:39Z; 69,353 `scopedex_candidate_skipped` |
| **Impact** | Restores Argus/copycat-meta/Scope alert lanes |

### P1 — Raise attention viewer enqueue threshold 6 → 10

| Field | Value |
|-------|-------|
| **Action** | Change `should_enqueue_pump_attention_light()` minimum viewers from 6 to 10 (prefer config-driven) |
| **Target** | `src/degenscope_v2/pumpfun/alert_payload.py` L82-93; optional `config/config.yaml` |
| **Evidence** | Gate Pareto: threshold 10 → 15.8% win vs 11.6% at 6; 28,083 `attention_viewer_gate_fail` |
| **Prompt** | `10c_pump_bounded_delivery_activation.md` |
| **Impact** | Cuts low-viewer noise (~73% of quality-watch cohort in 1-5 bucket at 4.0% win) |

### P1 — Tighten attention delivery caps

| Field | Value |
|-------|-------|
| **Action** | Set bounded delivery: `PUMP_ATTENTION` **2/900s**, `PUMP_ATTENTION_ANALYZER` **1/900s** |
| **Target** | `config/config.yaml` bounded delivery section |
| **Evidence** | 61.7% flat-FP on quality watches; median 20 deduped watches/h |
| **Prompt** | `10c_pump_bounded_delivery_activation.md` |
| **Impact** | Reduces Telegram noise; aligns caps with soak Pareto |

### P1 — Fix direct-launch outcome baseline join

| Field | Value |
|-------|-------|
| **Action** | Ensure `pump_curve_snapshots` baseline is persisted/joined for all `PUMP_DIRECT_LAUNCH` alerts before outcome replay |
| **Target** | `alert_performance_analysis.py` join path + pump intelligence snapshot writer |
| **Evidence** | 6/141 alerts with baseline mcap; 20,841 complete flow windows exist |
| **Prompt** | `10c_pump_bounded_delivery_activation.md` |
| **Impact** | Enables evidence-based direct-launch tuning (currently blind) |

### P1 — Calibration promotion soak

| Field | Value |
|-------|-------|
| **Action** | Run 24h prod soak with `pump_calibration_runs` persistence; promote policies meeting `max_unknown_rate: 0.25` |
| **Target** | Ops + `config/config.yaml` `pumpfun.intelligence` calibration thresholds |
| **Evidence** | 555,112/706,550 decisions `unknown`; 0 calibration runs |
| **Prompt** | `10c` + calibration soak |
| **Impact** | Converts 78.5% unknown mass into qualify/suppress signal |

### P2 — Direct-flow parser completion (`sol_amount`)

| Field | Value |
|-------|-------|
| **Action** | Complete `sol_amount` parsing for remaining 6,764 incomplete flow windows |
| **Target** | `src/degenscope_v2/pumpfun/flow.py`, listener parser |
| **Evidence** | 9,145 `pump_direct_flow_incomplete` log events; incomplete field `[sol_amount]` ×5000 |
| **Prompt** | `10c` / pump flow parser prompt |
| **Impact** | Raises direct-flow materiality quality |

### P2 — Social search rate-limit budget

| Field | Value |
|-------|-------|
| **Action** | Review Twitter search concurrency/backoff; reduce `search_rate_limited` storm |
| **Target** | Social worker config |
| **Evidence** | 68,863 rate-limit events vs 14 enrichments in soak |
| **Impact** | Restores social→market response funnel |

### P2 — Copycat-meta Pump route registration

| Field | Value |
|-------|-------|
| **Action** | Fix `missing_liquidity` rejection for Pump attention route OR disable worker when ScopeDex down |
| **Target** | `10f_copycat_meta_cluster_product_fixes.md` |
| **Evidence** | 22,234 `copycat_meta_candidate_rejected` in scopedex log |
| **Impact** | Stops log noise; prepares cluster lane for ScopeDex restore |

### P2 — Apply migration for latency measurements

| Field | Value |
|-------|-------|
| **Action** | Deploy migration adding `coverage_latency_measurements` |
| **Target** | `scripts/migrate_sqlite.py` / persistence migrations |
| **Evidence** | Table absent at migration 025 |
| **Impact** | Enables ingest→alert latency SLO tracking |

### P3 — Telegram markdown formatting

| Field | Value |
|-------|-------|
| **Action** | Fix 4 `telegram_markdown_parse_error` events (plaintext fallback) |
| **Target** | `10e_alert_viewmodel_unification.md` |
| **Evidence** | `alerting.log` |
| **Impact** | Operator UX consistency |

### N/A — ScopeDex REM-005…019, og_material gate sensitivity

Re-verify after proxy deploy and non-zero `market_snapshots`. og_material script hardened; 0 rows this soak.

---

## Follow-up Production Safety Attestation

- Read-only `.backup` on VPS; snapshot **deleted** after analysis
- No `systemctl`, `.env` edits, `git pull`, live DB writes, or service restarts
- Only aggregated JSON/CSV pulled locally (~39 KB tarball)
- Spike scripts added under `playground/tests/`; `pexpect` added as dev dependency for VPS runner

---

## Follow-up Machine-Readable Artifacts

```
playground/out/production_soak_audit/
├── schema_inventory.json
├── direct_flow_audit.json
├── gate_pareto_simulation.json
├── false_negative_analysis.json
├── config_behavior_delta.json
├── log_forensics.json
├── exemplar_ohlcv.json
├── social_funnel.json
├── deep_winrate/ (full VPS snapshot deep pass)
│   ├── summary.json
│   ├── gate_sensitivity_matrix.json
│   ├── false_negative_ranking.json
│   └── ...
├── alert_performance/alert_performance_analysis.json
├── pumpfun_bounded/analysis_report.json
└── scope_replay/*.json (0 ScopeDex candidates)
```

---

## Deep Win-Rate & Filter Forensics (Jul 5 — local VPS subset)

**Method:** Mint-scoped `vps_soak_subset.db` (403 MB, gzip-pulled from VPS production read-only DB). Deep analysis runs **locally** via `production_soak_deep_winrate_analysis.py`; DexScreener from `dexscreener_cache/`. Anchor = first `pump_attention_observation` per mint; horizons from `pump_curve_snapshots` at +5/+15/+30/+60/+240m and peak post-anchor.

**Cohort:** 180 distinct attention mints → **37 delivered** (20.6% observation→alert recall), **50 false negatives** (≥10% at +30m/+60m/peak, never delivered).

Cross-reference: shallow `gate_pareto_simulation.json` used quality-watch buckets only (+15m); this pass uses full mint-level replay with organic_qualify bypass and multi-horizon materiality joins.

### Multi-horizon performance (delivered vs not-delivered)

| Horizon | All n | All win ≥10% | Delivered n | Del. win | Not-del. n | Not-del. win | Del. mean Δ |
|---------|------:|-------------:|------------:|---------:|-----------:|-------------:|------------:|
| **+5m** | 180 | 16.7% | 37 | **27.0%** | 143 | 14.0% | +7.1% |
| **+15m** | 180 | 18.9% | 37 | **32.4%** | 143 | 15.4% | +12.7% |
| **+30m** | 114 | 24.6% | 29 | **31.0%** | 85 | 22.4% | +29.6% |
| **+60m** | 71 | 21.1% | 22 | **31.8%** | 49 | 16.3% | +65.7% |
| **+240m** | 42 | 28.6% | 15 | **46.7%** | 27 | 18.5% | +176.5% |

**Interpretation:** Delivery gate adds precision at short horizons (+15m: 32.4% vs 15.4%) but **not-delivered mints still win 22.4% @ +30m** — recall loss is expensive. Mean return gap widens at +60m/+240m (delivered +65.7%/+176.5% vs not-delivered +1.3%/+2.8%), confirming late-stage runners are disproportionately filtered out.

### Gate sensitivity matrix (viewer floor × organic_qualify bypass)

Eligible = `max_viewers ≥ threshold` OR `organic_qualify`. Strong winner missed = not delivered with ≥25% at horizon.

**@ +15m**

| Floor | Eligible n | Win ≥10% | Strong ≥25% | Flat ≤1% | Delivery recall | Strong missed |
|------:|-----------:|---------:|------------:|---------:|----------------:|--------------:|
| 6 (current) | 126 | 24.6% | 15.1% | 28.6% | 27.8% | 10 |
| 8 | 118 | 25.4% | 16.1% | 28.0% | 28.8% | 10 |
| **10** | **109** | **26.6%** | **17.4%** | **26.6%** | **28.4%** | **10** |
| 15 | 100 | 27.0% | 19.0% | 27.0% | 31.0% | 10 |
| 21 | 95 | 28.4% | 20.0% | 26.3% | 32.6% | 10 |
| 50 | 84 | 29.8% | 20.2% | 25.0% | 33.3% | 8 |

**@ +30m**

| Floor | Eligible n | Win ≥10% | Strong ≥25% | Flat ≤1% | Delivery recall | Strong missed |
|------:|-----------:|---------:|------------:|---------:|----------------:|--------------:|
| 6 (current) | 78 | 32.1% | 20.5% | 24.4% | 34.6% | 10 |
| 8 | 71 | 35.2% | 22.5% | 23.9% | 36.6% | 10 |
| **10** | **62** | **40.3%** | **25.8%** | **24.2%** | **37.1%** | **10** |
| 15 | 56 | 39.3% | 26.8% | 25.0% | 41.1% | 9 |
| 21 | 54 | 40.7% | 27.8% | 24.1% | 42.6% | 9 |
| 50 | 44 | **43.2%** | **29.5%** | 20.4% | 45.5% | **8** |

**Cross-check vs shallow Pareto:** Prior `gate_pareto_simulation.json` estimated threshold 10 → 15.8% win @ +15m on quality-watch buckets only (n=19). Full-cohort replay @ +30m shows **40.3% win (n=62)** at floor 10 — the shallow pass understated precision because it excluded organic_qualify bypass paths and longer horizons.

**Gate tuning conclusion:** Floor **6→10** is necessary but insufficient. Floor **50** maximizes +30m precision (43.2%) but misses **8 strong winners** including `8oYncHSbnkqyY63G` (+103% @ +30m, 17 viewers) and `FGmPC1SX3cffdGxS` (+80%, 62 viewers). Recommended: **tiered enqueue** — floor 10 default, floor 15 for organic-only qualifies without quality_watch, never floor 50 globally.

### Suppression reason × +30m outcome matrix

| Bucket | n | Median Δ | Mean Δ | Win ≥10% | Strong ≥25% | Flat ≤1% |
|--------|--:|---------:|-------:|---------:|------------:|---------:|
| **delivered** | 29 | +0.03% | +29.6% | **31.0%** | 20.7% | 17.2% |
| materiality_suppressed | 39 | +0.01% | −5.6% | 12.8% | 5.1% | 51.3% |
| quality_confirmed_suppressed | 46 | +0.23% | +11.3% | **30.4%** | 17.4% | 43.5% |

**Materiality reason breakdown** (all materiality decision rows with horizon join):

| Reason code | Decision rows | +30m win ≥10% | Median Δ |
|-------------|-------------:|--------------:|---------:|
| `cooldown_active` | 14,393 | **8.0%** | −0.08% |
| `same_evidence` | 7 | 14.3% | −47.5% |

**Policy implications:**

1. **`cooldown_active` (60s default in `candidate_lifecycle.py`)** — correctly filters noise (8.0% win). Do **not** loosen globally.
2. **`quality_confirmed_suppressed`** — **30.4% win rate matches delivered (31.0%)** with 46 mints at +30m. Largest precision-neutral recall leak: policy suppress fires on mints that perform as well as delivered alerts.
3. **`materiality_suppressed`** — 12.8% win (39 mints) is appropriate for generic blocks, but **24/50 top false negatives** have `materiality_suppress_n > 0`, including `4SnKwnz6DyagftnF` (412× suppress, +123% peak, $3.47M post-soak).

### False-negative forensics (top 50 ranked by peak/+30m/+60m)

**Category breakdown:**

| Blocker class | Count in top-50 | Notes |
|---------------|----------------:|-------|
| materiality suppress | 24 | Includes `4SnKwnz6DyagftnF` (412× suppress, +123% peak) |
| high-viewer, no single gate | 14 | Passed viewer gate; dead-ended elsewhere |
| organic_qualify, no delivery | 9 | Bypass viewer gate but never enqueued |
| viewer 6–9 | 2 | Below proposed floor 10 |
| viewer <6 | 1 | Correctly blocked |

**Top exemplars (DB replay + DexScreener spot check):**

| Mint prefix | Viewers | +5m | +15m | +30m | +60m | Peak | Suppression signal | DexScreener (post-soak) |
|-------------|--------:|----:|-----:|-----:|-----:|-----:|--------------------|-------------------------|
| `9QRSeFELZrKV8je2` | 67 | +191% | +115% | +35% | +13% | +191% | organic_qualify; 2× mat. | $2.3K mcap / −29% h24 (rugged) |
| `9jsimRoSN5D3ukkT` | 10 | 0% | 0% | +173% | +51% | +173% | no mat.; never queued | $2.3K mcap / −1% h24 |
| `4SnKwnz6DyagftnF` | 115 | −0.6% | +0.9% | +0.2% | −0.5% | +123% | quality_watch; **412× mat.** | **$3.47M** / **+255%** h24 (graduated) |
| `8oYncHSbnkqyY63G` | 17 | −20% | +30% | +103% | — | +103% | organic_qualify only | $10.4K / +277% h24 |
| `4hDoJHPU4WKktnfA` | 37 | +13% | +49% | — | — | +93% | organic_qualify; 6× mat. | $2.3K / −6% h24 |
| `FGmPC1SX3cffdGxS` | 62 | +40% | +67% | +80% | — | +80% | organic_qualify only | $2.3K / −0.2% h24 |
| `Ghu6XTFiMk8vZyA2` | 42 | — | — | +78% | — | +78% | high-viewer, no delivery | enriched in artifact |

**Recall gap quantified:** 37/180 mints delivered (20.6%) vs 50 strong performers missed. Shallow `false_negative_analysis.json` estimated 19/51 quality watches never alerted; deep pass confirms **materiality cooldown stacking** (not viewer gate alone) as the dominant recall killer for high-viewer mints.

### Direct-launch lane (separate cohort)

| Metric | Value | Evidence |
|--------|------:|----------|
| Direct-family alerts | **203** | 141 `PUMP_DIRECT_LAUNCH` + 62 analyzer |
| Baseline mcap for replay | **9/203** (4.4%) | `direct_launch_cohort.json` |
| +5m replay (n=8) | 0% win, median −10.4% | All losers at short horizon |
| +15m replay (n=8) | 0% win, median −33.6% | |
| +30m replay (n=1) | −57.0% | Single replayable alert |
| Complete flow windows | 20,841 | `direct_flow_audit.json` — parser landed |

**Direct-launch policy:** Gate is **not bypassed** (0 alerts without complete flow window). Problem is **outcome blindness**: 95.6% of alerts lack baseline mcap join. Do not tune direct-launch volume, SOL thresholds, or caps until `pump_curve_snapshots` is joined at `alerts_sent.sent_at` for all 203 alerts.

### Code/config targets (beyond viewer 6→10)

| Component | Current behavior | Deep-pass finding | Proposed change |
|-----------|-----------------|---------------------|-----------------|
| `alert_payload.py` L82-93 | Viewer floor **6**; `qualify` bypasses | Floor 10 → +30m win 32.1%→40.3% | Config-driven `min_viewers_for_enqueue: 10` |
| `candidate_lifecycle.py` L61-64 | 60s `cooldown_active` on all mints | 8.0% win on 14,393 rows — correct | Viewer-tier bypass: ≥50 viewers → 30s cooldown or allow `edit` on viewer delta >20% |
| Quality policy (`quality_confirmed:suppress`) | Suppresses watches | **30.4% win @ +30m** (n=46) | Never suppress quality_watch mints with viewers≥21 |
| Organic qualify path | Bypasses viewer gate | 9 FN in top-50 | Fast-path delivery when organic_qualify + viewers≥21 |
| Bounded delivery caps | Not tuned | 61.7% flat-FP on quality watches | `PUMP_ATTENTION` 2/900s, analyzer 1/900s |
| Direct-launch replay join | 4.4% baseline coverage | 0% win on 8 replayable | Fix snapshot writer before lane tuning |

### Prioritized actions (deep-pass evidence)

| Pri | Action | Evidence citation | Expected tradeoff |
|-----|--------|-------------------|-------------------|
| **P0** | Fix direct-launch baseline mcap join | 9/203 replayable; 0% win on n=8 @ +15m | Enables lane tuning; no precision change until re-measured |
| **P0** | Materiality cooldown bypass for viewers≥50 OR quality_watch | `4SnKwnz6DyagftnF`: 115 viewers, 412 suppressions, +123% peak | +1–3 high-conviction alerts/soak |
| **P0** | Audit `9QRSeFELZrKV8je2` end-to-end (67 viewers, organic_qualify, never delivered) | +191%/+115%/+35% horizons | Template for organic fast-path design |
| **P1** | Raise viewer floor 6→10 (config, not hardcode) | +30m eligible win 32.1%→40.3%; recall 34.6%→37.1% | −16 eligible mints/soak |
| **P1** | Tiered enqueue: quality_watch≥10, organic-only≥21 | Threshold 21: 40.7% win, 42.6% recall | Balanced vs blunt floor-50 |
| **P1** | Stop `quality_confirmed:suppress` on viewers≥21 | 46 mints @ 30.4% win — matches delivered | Pair with 2/900s cap |
| **P1** | Organic qualify fast-path delivery | 9 FN; `8oYncHS…` +103% @ +30m | Requires materiality guardrails |
| **P2** | Keep `cooldown_active` at 60s for viewers<21 | 14,393 rows, 8.0% win | No change |
| **P2** | Calibration promotion (`unknown`→qualify/suppress) | 555k/706k decisions unknown | Reduces upstream ambiguity |
| **P2** | Direct-flow `sol_amount` parser completion | 6,764 incomplete windows | Improves direct materiality post-replay fix |

### Deep analysis artifacts

```
playground/out/production_soak_audit/deep_winrate/
├── summary.json
├── horizon_summary.json
├── mint_cohort.json (180 mints)
├── gate_sensitivity_matrix.json
├── suppression_outcome_matrix.json
├── false_negative_ranking.json (50 mints)
├── dexscreener_enrichment.json (30 FN + 10 delivered losers, live)
├── direct_launch_cohort.json (203 alerts)
└── materiality_reason_outcomes.json
```

**VPS commands used:**
```bash
poetry run python playground/tests/_vps_audit_runner.py run \
  "sqlite3 /var/www/degenscope/data/degenscope.db \".backup '.../degenscope_audit_20260705_deep.db'\""

cd /var/www/degenscope && poetry run python playground/tests/production_soak_deep_winrate_analysis.py \
  --db /var/www/degenscope/data/degenscope_audit_20260705_deep.db \
  --out playground/out/production_soak_audit/deep_winrate \
  --dexscreener-top 30
```

---

## PnL & Exit-Strategy Simulation (Argus-style)

**Method:** For each replayable alert, simulate **$1 entry at `sent_at` mcap** and walk `pump_curve_snapshots` forward. Metrics mirror Argus Bot analyzer dashboard (median/average/highest PnL, winrates at +20/+30/+50%, ATH +100%, mooners 10x+, rugs, bad plays). Script: `playground/tests/production_soak_pnl_strategy_analysis.py` → `playground/out/production_soak_audit/pnl_strategy/`.

**Caveat:** Only **57/254** pump alerts have baseline mcap at send time (51 attention + 6 direct). Direct-launch PnL remains mostly **outcome-blind** until baseline join is fixed. Optimal-peak exits are **hindsight upper bounds**, not operator playbooks.

### Attention alerts — Argus dashboard @ hold_30m (n=42)

| Metric | Value |
|--------|------:|
| Notifications (replayable) | **51** attention alerts with curve data |
| Alerts / day (soak extrapolated) | **393** pump alerts / **15.5h** window |
| Median PnL | **−6.13%** |
| Average PnL | **+4.49%** |
| Highest PnL | **+297.8%** |
| Total portfolio ($1 each, hold 30m) | **+$1.89** on $42 |
| Total optimal profit (peak sum) | **+17,659%** (theoretical) |
| Winrate (+20%) | **14.3%** |
| Winrate (+30%) | **14.3%** |
| Winrate (+50%) | **14.3%** |
| ATH success (+100%) | **21.4%** |
| Mooners (10×+) | **4** |
| Rugs (−50%) | **4** |
| Mild rugs (−20%) | **13** |
| Bad plays (<+20%) | **36** |

**Distribution insight:** Median trade loses ~6% at +30m; the portfolio barely breaks even because **4 mooners** (including `6mUXxdGM…` at **+2,536% @ +60m**) skew the mean. This is a classic high-variance degen curve — winrate alone misleads without PnL tail analysis.

### Best achievable exit strategies (attention, $1/trade)

Ranked by total portfolio PnL excluding hindsight optimal:

| Strategy | n | Median PnL | Portfolio $ | Win +20% | Rugs −50% |
|----------|--:|----------:|------------:|---------:|----------:|
| **hold_60m** | 32 | −7.8% | **+$51.90** | 21.9% | 6 |
| hold_240m | 21 | −0.3% | +$27.09 | 33.3% | 5 |
| hold_to_last_snapshot | 51 | −10.5% | +$15.24 | 17.6% | 14 |
| hold_30m | 42 | −6.1% | +$1.89 | 14.3% | 4 |
| hold_15m | 51 | −7.9% | **−$1.74** | 15.7% | 2 |
| tp_50_or_end | 51 | −2.4% | −$5.02 | 25.5% | 11 |
| tp_30_or_end | 51 | −0.5% | −$4.30 | 33.3% | 9 |

**Conclusion:** Fixed take-profit at +30/+50 **underperformed** simple time-based holds in this soak. **hold_60m** maximized achievable portfolio return (+$51.90) but increased rug exposure (6 vs 4). Early exit (+15m) was net negative.

### Hindsight vs achievable capture

| Exit rule | Portfolio ($1×n) | Capture vs optimal peak |
|-----------|------------------:|------------------------:|
| Optimal peak (ceiling) | +$176.59 (n=51) | 100% |
| hold_60m (best realistic) | +$51.90 (n=32) | ~29% of optimal $ |
| hold_30m | +$1.89 (n=42) | **~1.1%** |

Operators cannot capture peak — but extending hold from 30m→60m improved capture ~27× in this window.

### Top winner exemplar

`6mUXxdGMtxKDSw6z…` (`PUMP_ATTENTION`, entry mcap $5,953):

| Exit | PnL |
|------|----:|
| +15m | +50.5% |
| +30m | +297.8% |
| +60m | **+2,536%** |
| Peak | +6,148% |

### Tiered-gate counterfactual ($1 entry at first observation)

**Method:** For each of **180** attention mints with curve paths, simulate alerting if a gate policy would have included the mint at first `pump_attention_observation`. Compare portfolio PnL under operator exit **hold_60m** (best achievable exit from prior section). Script output: `pnl_strategy/tiered_gate_counterfactual.json`.

| Gate policy | Eligible | Replay @ 60m | Portfolio $ | Median PnL | Win +30% | Newly vs actual |
|-------------|----------:|-------------:|------------:|-----------:|---------:|------------------:|
| **baseline_floor_6** (current) | 126 | 50 | **+$15.43** | +0.77% | 18.0% | 30 |
| **tiered_quality_10_organic_21** | 97 | 35 | +$14.22 | −0.09% | **20.0%** | 19 |
| tiered_organic_fastpath_21 | 64 | 31 | +$13.93 | −0.09% | 22.6% | 15 |
| tiered_10_21_mat_bypass_≥50 | 97 | 35 | +$14.22 | −0.09% | 20.0% | 19 |
| blunt_floor_50 | 84 | 28 | +$13.59 | −0.10% | 17.9% | 14 |
| actual delivered (obs anchor) | 32 | 22 | +$14.45 | +2.22% | 27.3% | — |
| **actual @ alert send** | 20 | 20 | **+$26.01** | −1.07% | — | — |

**Gate policy definitions:**
- **tiered_quality_10_organic_21:** `quality_watch` → viewers≥10; `organic_qualify` bypasses floor; else viewers≥21
- **tiered_organic_fastpath_21:** `quality_watch` → ≥10; `organic_qualify` requires ≥21; else ≥21
- **mat_bypass_≥50:** tiered plus viewers≥50 + quality_watch + ≥10 materiality suppressions (added **0** mints this soak)

**Tiered vs alternatives (@ hold_60m):**

| Comparison | Portfolio Δ | Eligible Δ | Interpretation |
|------------|------------:|-----------:|----------------|
| tiered vs baseline floor_6 | **−$1.21** | −29 mints | Pays ~8% portfolio for 23% fewer alerts; win +30% **+2.0pp** |
| tiered vs blunt floor_50 | **+$0.63** | +13 mints | Beats high-precision blunt gate on dollars **and** volume |
| mat bypass vs tiered | $0.00 | 0 | No extra mints qualified under bypass rule this window |

**Delivery recall gap:** Only **32/97** (33%) tiered-eligible mints actually received attention alerts — the PnL gap is primarily **non-delivery**, not bad gate thresholds.

**Top mints tiered would add (never delivered, hold_60m / hold_30m):**

| Mint prefix | Viewers | Signal | +60m PnL | +30m PnL | Peak |
|-------------|--------:|--------|----------:|---------:|-----:|
| `8oYncHSbnkqyY63G` | 17 | organic_qualify | — | **+103%** | +103% |
| `FGmPC1SX3cffdGxS` | 62 | organic_qualify | — | **+80%** | +80% |
| `9QRSeFELZrKV8je2` | 67 | organic_qualify | +13% | +35% | **+191%** |
| `D3n4nJomr3psQFu3` | 63 | none (≥21 path) | +46% | — | +48% |
| `DUZpfZokykPdYgfK` | 45 | none (≥21 path) | +50% | — | +50% |
| `GpcsaMUY3rMo1Rkd` | 10 | organic + 168× mat. | — | +71% | +84% |

These are the highest-value targets for **organic fast-path delivery** and **materiality cap** changes.

### Combined strategy (gate + exit)

| Layer | Recommendation | Soak evidence |
|-------|----------------|---------------|
| **Alert** | Deploy **tiered_quality_10_organic_21** | +$0.63 vs floor_50; 20% win @ +30m; 97 eligible |
| **Recall** | Fix non-delivery on organic_qualify (≥21 fast-path) | 19 tiered mints never delivered; top 5 avg +60%/+30m |
| **Materiality** | Cap suppress on organic_qualify + viewers≥10 | `GpcsaMUY3rMo1Rkd`: 168 suppressions, +71% @ +30m |
| **Exit** | Operator default **hold_60m** | +$51.90 delivered replayable; +$26 actual @ alert send (n=20) |
| **Avoid** | blunt floor_50; rigid TP +30/+50; direct launch PnL | Lower portfolio or negative vs tiered/time-hold |

**Illustrative combined PnL (not additive — shares mints):** If tiered gate had fired on all 97 eligible with hold_60m → **+$14.22** portfolio; actual delivery captured **+$26.01** on only 20 alert-time entries — underscoring that **faster/broader delivery** on high-signal mints dominates gate fine-tuning.

### PnL-driven recommendations (updated)

| Pri | Action | Evidence |
|-----|--------|----------|
| **P0** | Deploy **tiered_quality_10_organic_21** gate (config, not hardcode) | 97 eligible; +$0.63 vs floor_50 @ hold_60m; 20% win @ +30m |
| **P0** | **Organic qualify fast-path:** deliver when organic_qualify + viewers≥21 | `8oYncHS…` +103%, `FGmPC1SX…` +80%, `9QRSeFEL…` +191% peak — all tiered-in, never delivered |
| **P0** | Operator exit playbook: **hold_60m** default for attention | +$51.90 replayable; +$26.01 actual @ alert send (n=20) |
| **P0** | Fix direct-launch baseline join before PnL-based volume decisions | 6/203 replayable; hold_30m n=1 at −57% |
| **P1** | Cap materiality suppress on organic_qualify + viewers≥10 | `GpcsaMUY3rMo1Rkd`: 168× suppress, +71% @ +30m |
| **P1** | Do **not** adopt blunt floor_50 as default | +$13.59 portfolio vs tiered +$14.22; misses organic runners |
| **P1** | Set subscriber expectations: median trade negative; edge is tail | median −6.1% @ hold_30m delivered; 4 mooners |
| **P2** | mat_bypass viewers≥50 — monitor; no soak lift | 0 additional mints vs tiered alone |
| **P2** | Avoid rigid +30/+50 TP in attention lane | tp_50 portfolio −$5.02 |

### PnL artifacts

```
playground/out/production_soak_audit/pnl_strategy/
├── summary.json
├── tiered_gate_counterfactual.json
├── attention_mint_records.json
├── all_trades.json
├── attention_trades.json
└── top_winners.json
```

**Command:**
```bash
poetry run python playground/tests/production_soak_pnl_strategy_analysis.py \
  --db playground/out/production_soak_audit/vps_soak_subset.db
```

---

## Implementation Phase Handoff (for Phase 2 planning agent)

This section consolidates everything needed to produce a **pre-redeploy implementation plan** without re-running the soak. Phase 2 prompt: `Resources-tracked/production_soak_implementation_plan.md`.

### Soak authority and data layout

| Asset | Path | Role |
|-------|------|------|
| **Primary audit report** | `Resources/audits/Production_Soak_Audit_July_4.md` | This document — findings, P0–P2, code targets |
| **VPS mint manifest** | `playground/out/production_soak_audit/vps_mint_manifest.json` | 4,490 mints; full contract addresses from prod |
| **Local pump subset DB** | `playground/out/production_soak_audit/vps_soak_subset.db` | 403 MB mint-scoped prod tables; **use for replay**, not `Resources/audits/degenscope.db` |
| **Deep win-rate** | `playground/out/production_soak_audit/deep_winrate/` | Horizons, gate matrix, 50 FNs, materiality outcomes |
| **PnL / tiered gate** | `playground/out/production_soak_audit/pnl_strategy/` | Argus-style PnL, `tiered_gate_counterfactual.json` |
| **Alert performance** | `playground/out/production_soak_audit/alert_performance/` | Post-alert horizon replay |
| **Gate Pareto (shallow)** | `playground/out/production_soak_audit/gate_pareto_simulation.json` | Quality-watch buckets @ +15m |
| **Direct flow** | `playground/out/production_soak_audit/direct_flow_audit.json` | Flow window completeness |
| **DexScreener cache** | `playground/out/production_soak_audit/dexscreener_cache/` | 322 token JSON fixtures (local fetch) |
| **Local logs** | `logs/` | structlog JSON; suppression reason counts |
| **Prior investigations** | `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` | REM-001…026 taxonomy |
| **Remediation series** | `Resources/prompts/production_integrity_remediation/` | Prior prompt ids (`10c`, `08a`, etc.) |

**Re-pull VPS subset if missing/corrupt:**
```bash
poetry run python playground/tests/production_soak_local_analysis_runner.py --force-subset-pull
```

### Consolidated finding IDs (SOAK-JUL5-*)

Map each to implementation tasks in Phase 2. Evidence columns point to sections/artifacts above.

| ID | Priority | Finding | Primary evidence | Expected owner |
|----|----------|---------|------------------|----------------|
| **SOAK-JUL5-001** | P0 | Direct-launch baseline mcap join broken | 9/203 replayable; `direct_launch_cohort.json` | `pumpfun/worker.py`, curve writer, replay join |
| **SOAK-JUL5-002** | P0 | Tiered viewer gate: quality_watch≥10, organic≥21 | Gate matrix +30m 40.3% @ floor 10; `tiered_gate_counterfactual.json` | `alert_payload.py`, `config.yaml` |
| **SOAK-JUL5-003** | P0 | Organic qualify fast-path delivery (viewers≥21) | 9 FN top-50; `8oYncHS…` +103%, `9QRSeFEL…` +191% peak | `worker.py`, enqueue path |
| **SOAK-JUL5-004** | P0 | Materiality suppress cap for high-signal mints | `4SnKwnz6…` 412× suppress; `GpcsaMUY…` 168× | `candidate_lifecycle.py`, tiered cooldown |
| **SOAK-JUL5-005** | P0 | ScopeDex lane dead (0 snapshots) | Pipeline map; REM regression | ops + `scopedex/worker.py` — **separate deploy track** |
| **SOAK-JUL5-006** | P1 | Stop `quality_confirmed:suppress` on viewers≥21 | 46 mints @ 30.4% win @ +30m | `pumpfun/signals.py` / policy wiring |
| **SOAK-JUL5-007** | P1 | Delivery recall gap (33% tiered-eligible delivered) | 32/97 delivered; materiality + enqueue | worker + materiality + caps |
| **SOAK-JUL5-008** | P1 | Operator exit guidance: hold_60m default | `pnl_strategy/summary.json` hold_60m +$51.90 | docs / message_formatter (optional) |
| **SOAK-JUL5-009** | P2 | Keep `cooldown_active` 60s for viewers<21 | 8.0% win, 14,393 rows | no change |
| **SOAK-JUL5-010** | P2 | Calibration promotion (78.5% unknown) | 555k unknown decisions | `pumpfun/calibration.py`, soak job |
| **SOAK-JUL5-011** | P2 | Direct-flow `sol_amount` parser gaps | 6,764 incomplete windows | direct flow parser |
| **SOAK-JUL5-012** | defer | blunt floor_50 as global gate | Worse PnL vs tiered; 8 strong missed | do not implement |

### Verified code anchors (read before planning)

| Area | File | Function / config | Current behavior | Audit target |
|------|------|-------------------|------------------|--------------|
| Viewer enqueue gate | `src/degenscope_v2/pumpfun/alert_payload.py` | `should_enqueue_pump_attention_light()` L82–93 | `qualify` bypass OR viewers≥**6** | Tiered: quality_watch≥10, organic path≥21 |
| Worker gate call | `src/degenscope_v2/pumpfun/worker.py` | `_process_attention…` ~L1095–1121 | Logs `attention_viewer_gate_pass/fail` | Wire tiered gate; organic fast-path |
| Materiality cooldown | `src/degenscope_v2/pumpfun/candidate_lifecycle.py` | `materiality_for_decision()` L38–69 | 60s `cooldown_active`; `same_evidence` | Tiered bypass viewers≥50 / quality_watch |
| Materiality config | `config/config.yaml` | `material_update_cooldown_seconds: 60.0` | Global 60s | Optional tier overrides |
| Delivery caps | `config/config.yaml` | `argus_delivery.budgets` PUMP_* rows | 2/900s ATTENTION, 1/900s ANALYZER | Re-tune post gate change |
| Signal policies | `src/degenscope_v2/pumpfun/signals.py` | `quality_confirmed`, `organic_accumulation` | suppress/watch/qualify | Suppress policy audit SOAK-JUL5-006 |
| Direct flow gate | `src/degenscope_v2/pumpfun/alert_payload.py` | `should_enqueue_pump_direct_lane()` | Requires complete flow | Keep; fix baseline join first |
| Curve persistence | `src/degenscope_v2/pumpfun/worker.py` | `process_curves()` | Snapshots written | Join at alert `sent_at` for replay |
| Analyzer materiality | `src/degenscope_v2/alerting/analyzer_materiality.py` | (read in Phase 2) | Secondary lane | Cap analyzer FPs |

### Implementation scope boundaries

**In scope for Phase 2 plan (Pump attention win-rate / PnL):**
- SOAK-JUL5-001 through SOAK-JUL5-004, 006, 007, 008 (config + code)
- Verification spikes reusing `playground/tests/production_soak_*.py`
- Config changes in `config/config.yaml` (not prod `.env` in plan)

**Separate tracks (document dependencies, do not merge blindly):**
- SOAK-JUL5-005 ScopeDex / proxy / WS worker — ops + `08a` remediation
- REM-001–023 Telegram formatting — `10e` series
- Copycat-meta / Bags — `10f`, `10i`

**Out of scope for implementation:**
- Re-running full VPS soak during planning (optional post-impl verification only)
- Trading execution / ScopeTrade enablement
- DexScreener production ingest (residential proxy)

### Success metrics for post-deploy verification

Re-run locally against fresh VPS subset or new soak:

| Metric | Baseline (this soak) | Target direction |
|--------|---------------------|------------------|
| Attention +30m win ≥10% (delivered) | 31.0% | Maintain or improve |
| Tiered-eligible → delivered recall | 33% (32/97) | **≥50%** |
| False negatives ≥10% peak (top-50 count) | 50 | Reduce ≥30% |
| Direct-launch replayable baseline | 4.4% (9/203) | **≥90%** |
| hold_60m portfolio $ (attention, replayable) | +$51.90 | Improve via recall |
| `quality_confirmed:suppress` on viewers≥21 | 30.4% win cohort suppressed | Near-zero suppress |
| Materiality suppress on organic+viewers≥10 with +30m win | e.g. `GpcsaMUY…` | Cap ≤N per mint |

### Analysis scripts for post-impl verification

| Script | Purpose |
|--------|---------|
| `production_soak_deep_winrate_analysis.py` | Horizons, gate matrix, FNs |
| `production_soak_pnl_strategy_analysis.py` | PnL + tiered gate counterfactual |
| `production_soak_gate_pareto.py` | Viewer threshold Pareto |
| `production_soak_false_negative_analysis.py` | Suppression × outcome |
| `production_soak_direct_flow_audit.py` | Direct flow + baseline join |
| `alert_performance_analysis.py` | Alert-time horizon replay |
| `production_soak_local_analysis_runner.py` | Orchestrator (VPS subset pull) |

### Phase 1 → Phase 2 dependency note

Phase 1 (this audit) is **read-only analysis complete**. Phase 2 must output an **implementation plan only** — ordered tasks with file paths, config keys, test strategy, rollout/rollback, and soak re-verification checklist — **no `src/` changes** until user authorizes execution prompts per task.