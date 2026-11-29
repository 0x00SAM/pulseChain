## Task prompt

---

### Production soak audit — metrics, pipelines, and entry/exit signal quality

**Repository:** `DegenScope-V2-Production` (`degenscope_v2`, Poetry, `src/`)  
**Style / verification:** `AGENTS.md`, `CLAUDE.md`, `Resources-tracked/prompts/prompt_structure.md` (§8–§9 acceptance)  
**Prompt type:** audit + analysis (read-only on production; no `src/` changes unless a separate implementation task is explicitly authorized)

---

#### Objective

Production has been running for **several hours** on the Contabo VPS. Use **metric-driven, evidence-backed analysis** of soak data to produce concrete recommendations (and, where clearly justified, fix proposals) for:

- Business logic that should be revised  
- Logic flaws and broken pipelines  
- Refinements to maximize **entry** and **exit** signal quality, grounded in how captured tokens actually performed  

Think beyond current app constraints: identify bottlenecks, blind spots, and missed opportunities with an open mind. Recommendations must cite **data**, not intuition alone.

**Reuse prior audit work** — this is not a greenfield investigation. Read the references in §Prior art, adapt existing `playground/tests/` analysis scripts, and map new findings to **`REM-*`** / remediation prompt ids where they overlap closed or open backlog items.

---

#### Data assets (local)

| Asset | Path | Notes |
|-------|------|--------|
| Production logs (downloaded) | `/home/sam-g/CODING/2025/DegenScope/logs/` | Multi‑MB per component; structlog JSON |
| Redis dump | `/home/sam-g/CODING/2025/DegenScope/data/dump.rdb` | Point-in-time mirror of prod DB 2 |
| Pre-prod DB backup | `Resources/audits/degenscope.db` | Smaller local baseline for schema/script dry-runs only — **not** prod soak authority |
| Production SQLite | **On VPS only** (`/var/www/degenscope/data/`) | ~6 GB — analyze via SSH; **never download** |
| Prior audit reports | `Resources/audits/` | See §Prior art |

**Log components to prioritize:** `scopedex`, `pumpfun`, `alerting`, `trading`, `social`, `errors`, `degenscope`, `geckoterminal`, `persistence`, `monitoring`.

---

#### Production access (remote, read-only)

**Credentials:** `/home/sam-g/CODING/2025/DegenScope/.env.server.credential` (`username`, `host`, `password`) — **never commit or paste into artifacts**.

**Hard rules on the server:**

1. **Only operate under** `/var/www/degenscope` — do not modify, install, or read outside that tree.  
2. **First step:** create a **read-only snapshot** on the VPS (~6 GB):

   ```bash
   sqlite3 /var/www/degenscope/data/degenscope.db \
     ".backup '/var/www/degenscope/data/degenscope_audit_YYYYMMDD.db'"
   ```

3. Run **all SQL analysis on the server** against the snapshot (or read-only `sqlite3` queries), not against the live WAL writer when avoidable.  
4. **No production mutations:** no `systemctl`, no `.env` edits, no `git pull`, no deploy, no Redis/SQLite writes, no service restarts.  
5. **Do not download the production SQLite file** (~6 GB) — out of bounds. Run analysis scripts on the VPS (`poetry run python ...` with `--db /var/www/degenscope/data/degenscope_audit_YYYYMMDD.db`), then `scp` **aggregated CSV/JSON only** into local `playground/out/production_soak_audit/`. Delete the VPS snapshot when done if disk is tight.

**Production context:**

- URL: `https://scope.twitgram.xyz`  
- App root: `/var/www/degenscope`  
- SQLite: `/var/www/degenscope/data/degenscope.db`  
- Redis: DB 2 (`redis://localhost:6379/2`)  
- Deploy manual: `Resources-tracked/deploy/Degenscope_Deploy_Manual.md`

---

#### Explicitly out of scope

- **DexScreener / ScopeDex datacenter IP / CF 403** — residential proxy acquired; runtime lane fix is separate. Note in **one line** if soak logs show `scopedex_worker_start_blocked`; do **not** treat as open remediation or spend depth on proxy/cookie workarounds.  
- **Implementing fixes in `src/`** unless findings are unambiguous and the user authorizes a follow-up implementation prompt.  
- Committing secrets or copying `.env` / credential contents into artifacts.

**Important distinction:** Out-of-scope applies to **production ScopeDex WS/browser ingest**. **Retrospective market analysis** (§Market data) may still call **`api.dexscreener.com`** and GeckoTerminal OHLCV from the **audit machine** to score token outcomes — that is not the blocked production ingest path.

---

#### Prior art — read before inventing analysis

These artifacts informed prior remediations. Use them for methodology, SQL patterns, finding IDs, and artifact shape.

##### Authoritative audit reports (`Resources/audits/`)

| File | Use for |
|------|---------|
| `audit_report.md` | Original production-integrity audit; `REM-*` stubs; Bags baseline vs post-baseline lanes |
| `DegenScope-Telegram-Alert-Investigation-Report.md` | **Primary handoff** — REM-001…026, taxonomy (§B), soak counts (§D), spike evidence (§K), Pump gaps (§L), **post-alert performance (§O)**, remediation task templates (§P) |
| `Telegram_chat_feedbacks.json` | Operator feedback raw input |
| `degenscope.db` | Pre-prod / prior soak SQLite for comparison |

##### Remediation series (`Resources/prompts/production_integrity_remediation/`)

| File | Use for |
|------|---------|
| `00_remediation_series_overview.md` | Series control plane, authority order, closed false positives (e.g. Gecko auxiliary) |
| `07_local_soak_remediation_overview.md` | Local soak remediation tracks |
| `04a_redis_sqlite_hot_path_optimization_from_soak.md`, `09a_*` | Redis/SQLite hot-path findings pattern |
| `07d_alert_worker_failure_forensics_and_backlog_health_contract.md` | Alert backlog / failure taxonomy |
| `08a`–`08d`, `10a`–`10i`, `11a`–`12f` | Implemented or planned fixes — **verify which landed** in current `main` before re-reporting as open |
| `production_integrity_audit.md` | Original audit executor instructions and verdict system |

##### Gap map and verification

| File | Use for |
|------|---------|
| `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md` | PRD/TDD vs prompt-pack product-DNA gaps |
| `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` | Closed contradictions — do not rediscover |
| `Resources/pumpfun_attention_flow_intelligence.md` | Pump attention / livestream domain context |

##### Saved spike outputs (`playground/out/` — sanitized fixtures)

Reuse as comparison baselines: `dexscreener_spike/`, `scopedex_ws_candidate_extraction_audit/`, `scope_signal_remediation/`, `alert_performance_analysis/`, `pumpfun_bounded_delivery_activation/`, `og_material_pump_lane/`, `redis_sqlite_hotpath_soak_jul02/`, `alert_priority_lanes/`, `alert_worker_forensics/`.

---

#### Reusable analysis scripts (`playground/tests/`)

**Prefer adapting these** over writing from scratch. Run on the VPS against the audit snapshot path; use `Resources/audits/degenscope.db` locally only to validate script changes before remote execution.

| Script | Purpose |
|--------|---------|
| `alert_performance_analysis.py` | Post-alert mcap trajectories from `alerts_sent` + snapshots; horizons +5m/+15m/+1h/+4h/+24h |
| `scope_signal_outcome_replay.py` | Candidate baseline at first signal → horizon price/mcap; **DexScreener `api.dexscreener.com`** + **GeckoTerminal OHLCV minute** backfill |
| `scope_signal_outcome_breakdown.py` | Winners/losers breakdown by chain/meta/launchpad; mint vs pair identity checks |
| `scope_signal_remediation_analysis.py` | Broader scope-signal remediation metrics |
| `pumpfun_bounded_delivery_soak_analysis.py` | Pump materialization rates, attention vs direct flow, livestream correlation |
| `og_material_pump_lane_analysis.py` | OG / aged-pair gate threshold sensitivity (+m5, liq, vol, buys) |
| `redis_sqlite_hotpath_jul02_spike.py` | Redis/SQLite contention patterns |
| `test_alert_worker_forensics.py` / `alert_performance_analysis` out dir | Alert worker backlog forensics |
| `scopedex_ws_candidate_extraction_audit_spike.py` | WS candidate extraction audit replay |
| `scopedex_transport_decoder_spike.py` | Transport decoder fixtures |
| `pumpfun_attention_flow_replay_spike.py` | Pump attention flow replay |

Run via Poetry: `poetry run python playground/tests/<script>.py --help`

---

#### Market data for token outcome analysis (OHLC / OHLCV)

Production soak DB holds **point-in-time snapshots** (`market_snapshots`, `pump_curve_snapshots`). For **entry/exit quality** you must often reconstruct price paths **after** the signal timestamp.

**Layer 1 — In-soak SQLite (authoritative for what the system saw):**

- `market_snapshots` — ScopeDex enrich path (`price_usd`, `market_cap`, `observed_at`, `candidate_key`, `chain_id`)  
- `pump_curve_snapshots` — Pump path (`current_market_price`, `usd_market_cap`)  
- `copycat_meta_*` / `meta_mcap_cluster` tables — cluster confirm/exit baselines  
- `alerts_sent`, `token_events`, `pump_signal_decisions`, `source_decision_traces` — funnel anchors  
- `coverage_latency_measurements` — ingest→decision latency if populated  

**Layer 2 — External retrospective (audit machine; rate-limit aware):**

| Provider | Endpoint / pattern | Used in | Notes |
|----------|-------------------|---------|-------|
| DexScreener | `GET https://api.dexscreener.com/latest/dex/tokens/{mint}` | `scope_signal_outcome_replay.py` | Current price/mcap; pair selection by `pairAddress` when known |
| DexScreener | `GET .../latest/dex/pairs/{chain}/{pair}` | `ScopeDexClient` enrich path | Pair-level detail + holders when needed |
| GeckoTerminal | `.../pools/{pool}/ohlcv/minute?aggregate=1&...` | `scope_signal_outcome_replay.py` | **Minute OHLCV** for +5m/+15m/+30m/+60m backfill when DB sparse |
| GeckoTerminal | Token info (auxiliary) | `geckoterminal.log` patterns | Rate-limited (`http_429`); use with retry budget |

**Outcome metrics to compute per token / alert:**

- Mcap and price **% change** at +5m, +15m, +30m, +1h, +4h (and +24h if data allows) from signal/alert anchor  
- **Peak mcap** and **drawdown from peak** before exit (for exit-signal calibration)  
- **Win / flat / loss** buckets (scripts use thresholds like 0%, 5%, 10% — document chosen cuts)  
- **False negative set:** high post-signal runners that were `pump_alert_enqueue_suppressed` or never queued — compare to delivered alerts  

**Residential proxy:** required for **production ScopeDex ingest only**; not required for read-only `api.dexscreener.com` / GeckoTerminal outcome fetches from the audit environment unless those APIs also block (test once; record status code).

---

#### Analysis dimensions (minimum + extended)

**Core (required):**

1. **Pipeline health** — Pump.fun listener → candidate lifecycle → enrichment → alerting → Telegram; Twitter search; trading coordinator; persistence. Silent drops, error storms, retry exhaustion, queue backlog.  
2. **Signal funnel** — detected → enriched → materiality gate → `alert_queued` → `alerts_sent` → manual buy click. Top suppression `reason` codes (logs + `pump_signal_decisions` + `token_events`).  
3. **Token outcome correlation** — anchor at first surface/alert; measure forward performance (§Market data). Which gates helped vs hurt?  
4. **Redis state** — `dump.rdb` dedupe keys, queues, TTL mirrors vs SQLite authority.  
5. **Error / rate-limit budget** — Gecko 429s, RPC unhealthy, SQLite contention, `ProviderBudget` denials.  
6. **Config vs behavior** — `config/config.yaml`, `config/scopedex/presets.yaml`, `config/local_product_gates.yaml` (prod uses base config only) vs runtime.  
7. **Entry/exit recommendations** — prioritized, data-backed threshold/timing/route-family changes.

**Extended (required for this prod soak):**

8. **Post-alert horizon replay** — extend `alert_performance_analysis.py` on prod DB; compare to §O baselines in Telegram investigation report.  
9. **Missed winners / false negatives** — tokens with strong post-capture performance that never alerted; tie to `direct_flow_below_materiality`, calibration, budget, identity skips.  
10. **Exit pairing integrity** — `meta_mcap_cluster_confirm` vs `meta_mcap_cluster_exit` orphan exits (REM-019 pattern); `horizon_results_json` population if applicable.  
11. **Identity contamination** — pool/pair keys (DLMM/CLMM) vs mints in snapshots and alerts (REM-005); rate vs prior soak.  
12. **Latency budget** — listener event → queue → enrich → alert sent (`coverage_latency_measurements`, log timestamps).  
13. **Route-family performance** — win rates split by `pumpfun_direct_flow`, `pumpfun_platform_attention`, `scopedex_*`, `twitterfetcher_*`, Bags if any.  
14. **Pump bounded delivery** — `shadow_mode` semantics vs actual `alerts_sent.trigger` values; viewer_velocity / flow windows; livestream field population.  
15. **Copycat-meta / cluster lane** — registration volume, dedupe, rejection reasons (`missing_liquidity`, `missing_name_ticker_theme`), confirm/exit rates.  
16. **Twitter / social lane** — search ledger depth, Argus/RAVN response latency, social-market response triggers.  
17. **Trading / coordinator** — positions opened, manual buy failures, exit blocks (if any trades in soak).  
18. **Schema drift vs prior DB** — table row counts, new migrations applied, tables empty that should be hot.  
19. **Regression vs prior audits** — for each REM-001…026 still relevant: **fixed / partial / regressed / N/A** with evidence.  
20. **Gate sensitivity** — OG/material thresholds (`og_material_pump_lane_analysis.py` style) on prod candidates; document Pareto tradeoffs for entry precision vs recall.

---

#### Methodology

1. Read §Prior art (at minimum: Telegram investigation §P + `00_remediation_series_overview.md`).  
2. Inventory log time range and event taxonomy (`rg` + small Python under `playground/tests/`).  
3. Snapshot prod DB on VPS; record migration version and table inventory.  
4. **Adapt** existing analysis scripts (§Reusable analysis scripts); parameterize DB path and soak date window.  
5. On VPS: run focused SQL aggregations and analysis scripts on the snapshot; `scp` aggregates (not the DB) to `playground/out/production_soak_audit/`.  
6. Load/analyze local Redis dump (`redis-cli --rdb` or Python).  
7. Fetch external OHLCV for exemplar mints (top winners, top missed, delivered losers).  
8. Cross-link logs ↔ DB by `mint`, `candidate_key`, `trace_id`, `alert_id`, timestamps.  
9. Rank findings: **P0 broken**, **P1 logic flaw**, **P2 refinement**, **P3 nice-to-have**.  
10. Map each finding to **REM-*** id and/or suggested remediation prompt filename when applicable.  
11. Deliver forensic bundle **in chat** (per `AGENTS.md`); machine-readable JSON/CSV only under `playground/out/production_soak_audit/`.

---

#### Deliverables (acceptance)

| # | Deliverable |
|---|-------------|
| 1 | **Executive summary** — 5–10 bullets: what worked, what didn’t, top 3 actions |
| 2 | **Requirement traceability table** — finding → REM/soak id → evidence (log event, SQL, counts) → recommendation → owner (config/code/ops) |
| 3 | **Pipeline map** — healthy vs broken lanes (mermaid or table) |
| 4 | **Signal funnel metrics** — numeric table for full soak window |
| 5 | **Outcome replay summary** — win/flat/loss rates by route family and horizon; methodology stated |
| 6 | **Token exemplars** — 5–10 mints: captured → decision → OHLCV outcome → lesson |
| 7 | **REM regression matrix** — REM-001…026 (and SOAK-F* if cited) status vs this soak |
| 8 | **Prioritized remediation backlog** — concrete next prompt filenames under `production_integrity_remediation/` or new ids |
| 9 | **Production safety attestation** — no writes outside `/var/www/degenscope`, no service disruption |

Do **not** write forensic markdown under `playground/out/`; narrative lives in chat.

---

#### Key code anchors (read, don’t guess)

- `src/degenscope_v2/pumpfun/` — listener, worker, candidate lifecycle, calibration, attention  
- `src/degenscope_v2/alerting/` — router, `analyzer_materiality.py`, message formatter  
- `src/degenscope_v2/scopedex/` — worker, client, copycat-meta, lineage, venue_gate  
- `src/degenscope_v2/social/` — twitter search, Argus/RAVN response  
- `src/degenscope_v2/trading/` — coordinator, monitors  
- `src/degenscope_v2/persistence/` — store, migrations (`scripts/migrate_sqlite.py`)  
- `config/config.yaml`, `config/scopedex/presets.yaml`, `config/launchpads/`

---

#### Commands (on VPS — prod DB stays remote)

```bash
# SSH to VPS, then from /var/www/degenscope:
DB=/var/www/degenscope/data/degenscope_audit_YYYYMMDD.db
poetry run python playground/tests/alert_performance_analysis.py --db "$DB"
poetry run python playground/tests/scope_signal_outcome_replay.py --db "$DB"
poetry run python playground/tests/pumpfun_bounded_delivery_soak_analysis.py --db "$DB"
poetry run python playground/tests/og_material_pump_lane_analysis.py --db "$DB"

# Pull aggregates only (from local machine):
scp root@<host>:/var/www/degenscope/playground/out/production_soak_audit/* \
  playground/out/production_soak_audit/
```

Local logs/Redis: analyze on the dev machine. Local `Resources/audits/degenscope.db`: script dry-runs only.

Do not run `mypy`/`black` unless you touch `src/`.

---

**Success criterion:** A new engineer could read your output and know exactly what to fix, why, with what evidence, and in what order — without re-running the full soak. Findings must show **what changed since prior audits** and **which tokens would have been better entries/exits** under defensible metric definitions.

---

### Security note

`.env.server.credential` contains live production credentials and is gitignored — reference the path only; never commit or embed values in artifacts.
