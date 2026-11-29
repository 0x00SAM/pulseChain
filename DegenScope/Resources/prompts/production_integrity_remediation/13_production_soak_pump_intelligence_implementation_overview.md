# Production Soak Pump Intelligence Implementation — Prompt Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13`
- **Task Type:** `series_overview`
- **Priority:** P0 (governance)
- **Depends on:** `10c` (pump bounded delivery), `11d` (attention viewer gate first-class), `12*` accepted; Phase-2 plan `production_soak_implementation_plan_44b5fa54` (T0–T9 + §6/§7)
- **Authoritative inputs:** `Resources/audits/Production_Soak_Audit_July_4.md`; survivorship/backfill spikes under `playground/out/production_soak_audit/`; the implementation plan (T0–T9)
- **Allowed production change:** none in this overview

## Objective and Business Context

The Jul-4/5 soak audit was independently re-derived; the correction exposed survivorship bias in long-horizon stats (F1), an overfit `hold_60m` default (F2), a cap-vs-recall contradiction (F6), and a direct-launch lane that is 80% of alerts with no proven edge (F7). Follow-up spikes this session resolved the open questions: a robust exit rule (E1), no post-graduation snipe edge (E2), direct-launch stays shadowed on honest baselines (E3), a death/graduation taxonomy (E4), a working CF-cookie + GeckoTerminal backfill lane (E5), and the root-cause curve-observability gap for direct launches (E6).

This series lands the Pump attention intelligence changes (T0–T9) and the one net-new production item (direct-lane curve persistence, §7) so the shadowed direct lane becomes measurable. **All changes are config-gated with current-behavior defaults; trading stays disabled.** Intelligence sampling remains `shadow_mode: true`; this series does not enable trading, does not touch ScopeDex WS restore (`08a`), and does not reopen `11*`/`12*` semantics.

## Contabo production transport boundary (locked — do not chase, do not delete)

On the Contabo VPS (`173.249.50.34`), **DexScreener/ScopeDex internal scraping does not work** from the datacenter IP today (e.g. `io.dexscreener.com` pair-details/charts return **403** Cloudflare; ScopeDex WS issues are the separate `08a` track). A **residential proxy will be implemented and configured later** to restore production access — that is **infra/deployment**, not application architecture.

**Do not chase:** No `13*` prompt may attempt to fix Contabo transport here — no CF-cookie prefetch spikes landed in `src/`, `cf_clearance` hacks, IP rotation, or proxy wiring as part of this series (defer to infra + `08a`).

**Do not delete:** Agents must **not** remove, stub out, feature-flag off, or “simplify away” existing DexScreener/ScopeDex client pipelines, WS decode paths, enrich loops, or `scopedex/` / `ScopeDexClient` call sites because endpoints fail on Contabo. Local development and analysis hosts are **not** IP-blocked; the application must remain **wired end-to-end** so those paths work when transport is available. Datacenter Cloudflare is a **runtime deployment** concern, not permission to dismantle code.

| Surface | Role in `13*` | Contabo today | Preserve wiring |
| --- | --- | --- | --- |
| E3/E5 backfill spikes (`playground/out/…/dex_historical_backfill/`) | **Analysis-host-only** replay evidence | Not used on VPS | Spikes stay; do not delete spike libs |
| `13b` baseline join | Reads **local** `pump_curve_snapshots` in SQLite | No live Dex fetch in this task | Dex clients elsewhere unchanged |
| `13f` curve persistence | **Pump.fun API** only | Reachable (HTTP 200 frontend probe, Jul 2026) | Independent of Dex/Scope |
| ScopeDex WS / Dex internal (`io.dexscreener.com`, `ScopeDexClient`) | **Out of scope for `13*` changes** | Blocked pending residential proxy | **Keep intact** — `08a` + future proxy config |

If a task appears blocked by missing Dex/Scope data on VPS, **stop** and record under `08a` or infra (residential proxy). Do **not** expand `13*` scope to fix transport, and do **not** delete pipelines that will work once proxy is configured.

## Working-tree note (read before starting)

A **candidate implementation for T1–T8 already exists uncommitted** in the working tree (`config/config.yaml`, `core/config.py`, `pumpfun/alert_payload.py`, `pumpfun/worker.py`, `pumpfun/repository.py`, `alerting/pump_alert_models.py`, `alerting/message_formatter.py`). Each child prompt must **verify the candidate against its behavior contract**, complete gaps, add/confirm focused tests, and run gates — not re-author from scratch. Record any drift in `03_discrepancy_log.md`.

## Locked decisions (resolved — do not re-ask)

| Decision | Value | Evidence |
| --- | --- | --- |
| Attention exit rule | `tp_30_sl_20_first` (guidance/copy only, no trading) | E1, F2 |
| Direct-launch delivery | `shadow` until lane shows edge | E3, F7 |
| Graduation-snipe strategy | not adopted (no edge) | E2 |
| Viewer gate role | modest precision lever (`default 21`, `quality_watch 10`); flow/organic is the real discriminator | F4 |
| Materiality cap | monitor-only (no PnL support); keep 60s cooldown | F5 |
| `PUMP_ATTENTION` cap | recall-driven → 3/900s (do not tighten) | F6 |
| Death/graduation label | first `complete=1` transition proxy; taxonomy in `13f`/plan §6 | E4 |
| Dex internal OHLC | analysis-host spikes only; production via **residential proxy (planned)** | E5 |
| Dex/Scope pipeline preservation | **Do not delete** client/WS/enrich wiring because Contabo 403; local dev E2E must work | infra + `08a` |

## Investigation Findings Matrix

| Finding id | Evidence summary | Severity | Owner prompt |
| --- | --- | --- | --- |
| F7/E3 | Direct-launch 80% of alerts, no replayable edge → shadow + baseline join | P0 | `13b` |
| F2/E1 | `hold_60m` overfit; ship `tp_30_sl_20_first` operator guidance | P0 | `13c` |
| F4 | Viewer floor weak; tiered gate + organic fast-path (with fast-exit) | P1 | `13d` |
| F8 | Recall without fast-exit backfires (fast pump-and-rug) | P1 | `13d`+`13c` |
| F6 | Cap/recall contradiction; set `PUMP_ATTENTION` from recall | P1 | `13e` |
| F5 | Materiality cap no PnL support → monitor-only logging | P3 | `13e` |
| SOAK-JUL5-006 | `quality_confirmed:suppress` must not block viewers≥21 | P2 | `13e` |
| E6 | Direct-lane alert-time curve not persisted during soak (observability gap) | P1 | `13f` |
| T8 | Config schema for all keys above; defaults preserve behavior | P0 (prereq) | `13a` |

## Generated File List

| File | Type | Purpose |
| --- | --- | --- |
| `13_production_soak_pump_intelligence_implementation_overview.md` | overview | Series control plane |
| `13a_pump_intelligence_config_schema_and_values.md` | implementation | T8: `PumpfunIntelligenceConfig` keys + validator + `config.yaml` values |
| `13b_direct_launch_shadow_gate_and_baseline_join.md` | implementation | T1: shadow gate for `PUMP_DIRECT` + curve baseline join fallback |
| `13c_attention_exit_guidance_tp30_sl20.md` | implementation | T2: `tp_30_sl_20_first` exit guidance label + formatter copy |
| `13d_tiered_viewer_gate_and_organic_fastpath.md` | implementation | T3+T4: tiered enqueue gate + organic fast-path (gated on `13c`) |
| `13e_recall_caps_and_materiality_monitoring.md` | implementation | T5+T6+T7: recall-driven cap, `quality_confirmed` verify, suppress logging |
| `13f_direct_launch_curve_observability.md` | implementation | §7/E6: alert-time curve persistence for the direct lane |
| `13g_post_task_verification_13a_13f.md` | verification | Bundle gate modeled on `12f` |

## Parallel Tracks

| Track | Prompts | Theme |
| --- | --- | --- |
| A | `13a` | Config schema prereq (must land first) |
| B | `13b`, `13c` | P0 direct-lane shadow + exit guidance |
| C | `13d` | Tiered gate + organic fast-path (needs `13c` exit rule per F8) |
| D | `13e` | Caps + monitoring + `quality_confirmed` verify (config-heavy) |
| E | `13f` | Direct-lane curve observability (unblocks measuring the shadow lane) |

**Do not trade off:** organic fast-path recall (`13d`) vs the fast-exit rule (`13c`) — F8 shows recall without fast-exit delivers tops; ship together.

## Strict Execution Order

| Order | Prompt | Priority | Depends on | Stop condition |
| --- | --- | --- | --- | --- |
| 1 | `13a` | P0 | overview | Config keys missing or validator absent |
| 2 | `13b` | P0 | `13a` | `PUMP_DIRECT` still delivers live by default |
| 3 | `13c` | P0 | `13a` | Attention alerts lack exit guidance when enabled |
| 4 | `13d` | P1 | `13a`, `13c` | Organic fast-path ships without exit rule |
| 5 | `13e` | P1 | `13a` | Cap tightened below recall target; `quality_confirmed` blocks viewers≥21 |
| 6 | `13f` | P1 | `13a`, `13b` | Direct alert stores no curve baseline / no unavailable event |
| 7 | `13g` | P1 | `13a`–`13f` subset | Run AGENTS.md verification gate |

## Authority Order

1. Live code, tests, config, saved spike artifacts
2. Implementation plan `production_soak_implementation_plan_44b5fa54` (T0–T9, §6/§7)
3. `Resources/audits/Production_Soak_Audit_July_4.md`
4. `Tracked_Resources/modern_degenscope_prd.md` (+ amendments)
5. Child prompts `13a`–`13g`
6. `reference pattern` external repos

## Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, `Resources/prompts/prompt_structure.md`
- `config/config.yaml` — `pumpfun.intelligence.*`, `argus_delivery.budgets`
- `src/degenscope_v2/core/config.py` — `PumpfunIntelligenceConfig`
- `src/degenscope_v2/pumpfun/{worker.py,alert_payload.py,signals.py,repository.py}`
- `src/degenscope_v2/alerting/{pump_alert_models.py,message_formatter.py}`
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_pumpfun_candidate_lifecycle.py`
- Spike artifacts: `playground/out/production_soak_audit/{survivorship_exit,bonded_graduation,open_questions,dex_historical_backfill}/` — **replay/analysis only; not production transport**

## Blocking Conditions

- Any `13*` task adds Dex internal transport fixes, CF-cookie prefetch, or residential-proxy wiring to `src/` (defer to infra + `08a`)
- **Deleting, stubbing, or disabling** existing DexScreener/ScopeDex pipelines (`scopedex/`, `ScopeDexClient`, WS decode, enrich loops) because Contabo returns 403 — residential proxy is planned; local dev must stay E2E wired
- Attempting to fix Contabo `io.dexscreener.com` 403 / ScopeDex WS / IP reputation inside this series (defer to `08a` or infra)
- Claiming PASS while `direct_launch_delivery_mode` defaults to `live`
- Any config key added without a validator bound or without a current-behavior default
- Organic fast-path shipped without the `13c` exit rule (F8)
- Enabling trading or flipping `shadow_mode` to `false`
- Forensic markdown written under `playground/out/`

## Mandatory Claim Verification Gate

Before starting any child prompt, re-open the named symbols/keys on the live branch and confirm which behavior already exists in the uncommitted working tree vs what remains. Do not re-implement landed behavior. If a claim here disagrees with live code, stop, record prompt claim vs observed reality, and update `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`. Ignore unrelated dirty-worktree changes unless they conflict with this series.
