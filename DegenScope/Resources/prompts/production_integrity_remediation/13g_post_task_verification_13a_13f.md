# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Pump Intelligence (13a–13f)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13g`
- **Task Type:** `verification_only`
- **Priority:** `P1`
- **Target Branch/Range:** active branch; only after the completed `13a`–`13f` subset is accepted
- **Depends on:** `13a`–`13f` (whichever subset is being verified)
- **Owner Intent:** Verify the Pump intelligence bundle against locked decisions in `13_*_overview.md`, fix only confirmed regressions, keep the prompt chain and discrepancy log aligned, and run the `AGENTS.md` task-completion gate.

## 2) Objective and Business Context

Verification pass for:

- `13a_pump_intelligence_config_schema_and_values.md`
- `13b_direct_launch_shadow_gate_and_baseline_join.md`
- `13c_attention_exit_guidance_tp30_sl20.md`
- `13d_tiered_viewer_gate_and_organic_fastpath.md`
- `13e_recall_caps_and_materiality_monitoring.md`
- `13f_direct_launch_curve_observability.md`

Confirm current-behavior defaults, config-gated posture, and the soak-corrected decisions (F1–F8, E1–E6). Fix only confirmed defects inside the bundle; continuity updates go into existing prompt-pack files and `03_discrepancy_log.md`. Forensic narrative in **chat** only.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`; `AGENTS.md`, `CLAUDE.md`
- `Resources/prompts/production_integrity_remediation/13_production_soak_pump_intelligence_implementation_overview.md`
- `13a`–`13f` prompt paths (this directory)
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`, `05_general_verification_and_evidence_contract.md`
- `config/config.yaml` — `pumpfun.intelligence.*`, `argus_delivery.budgets`
- `src/degenscope_v2/core/config.py` — `PumpfunIntelligenceConfig`
- `src/degenscope_v2/pumpfun/{worker.py,alert_payload.py,signals.py,repository.py}`
- `src/degenscope_v2/alerting/{pump_alert_models.py,message_formatter.py}`
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_pumpfun_candidate_lifecycle.py`
- Spike evidence: `playground/out/production_soak_audit/{survivorship_exit,bonded_graduation,open_questions,dex_historical_backfill}/` — **analysis/replay only; not production transport on Contabo**

## 4) Scope Contract

### In Scope

- **AGENTS.md task-completion gate:** requirement traceability table (Requirement | Implemented | Verified | Gaps) for every acceptance criterion in the verified prompts
- Cross-cutting pass: no scope drift; `PersistenceStore`/Redis patterns preserved; no duplicate parallel helpers; queue/alert/formatter contracts consistent across producers and consumers
- Validate: config keys + validator + safe defaults (`13a`); direct shadow/off events + honest baseline join (`13b`); exit guidance off-by-default + attention-only render (`13c`); tiered gate + organic fast-path coupling to exit rule (`13d`); cap 3/900s + quality_confirmed non-block + materiality monitor-only (`13e`); direct curve persistence reachable + observable (`13f`)
- Python gates: `poetry run mypy src/`, `black --check`, `ruff check`; focused pytest
- Update `03_discrepancy_log.md` for any confirmed drift between prompts and live code

### Out of Scope

- Reopening `10c`/`11d`/`12*` except non-regression checks
- Enabling trading; flipping `shadow_mode` to `false`
- Historical backfill of soak curve gaps (spike-only)
- **Fixing DexScreener/ScopeDex scraping on Contabo** (403 on `io.dexscreener.com`, WS dead — residential proxy + `08a`/infra; not `13*`)
- **Removing or stubbing** Dex/Scope client pipelines because datacenter endpoints fail (wiring must remain for local dev E2E)

### Non-Goals

- Claiming live soak PASS without post-deploy counters when the environment is blocked
- Forensic markdown under `playground/out/`

## 5) Behavior Contract

The verification must enforce, for the verified subset:

1. **13a:** all keys present with bounds; schema defaults = pre-soak behavior; validator rejects `min_viewers_quality_watch > min_viewers_default`; `config.yaml` soak posture set.
2. **13b:** `direct_launch_delivery_mode` `shadow`/`off` suppress `PUMP_DIRECT` light enqueue with `direct_launch_delivery_shadow`/`direct_launch_delivery_off`; `live` unchanged; baseline join never substitutes a live spot price.
3. **13c:** exit guidance off by default; when enabled, `tp_30_sl_20_first` label renders under `*Exit playbook*` for attention only; no `TradeIntent`.
4. **13d:** tiered gate order + distinct reasons; organic fast-path gated + observable and not shipped without the `13c` exit rule; `11d` first-class gate intact.
5. **13e:** `PUMP_ATTENTION` cap = 3/900s (not tighter); `quality_confirmed:suppress` does not block viewers≥21; materiality monitor-only with 60s cooldown intact.
6. **13f:** admitted direct alert persists a curve at `sent_at` when reachable; `pump_alert_curve_fetch_unavailable` on failure without blocking delivery; API client lifecycle-owned.
7. **Non-regression:** `10c` bounded delivery, `11d` viewer gate first-class, `12*` gates intact; **DexScreener/ScopeDex client pipelines** (`src/degenscope_v2/scopedex/`, `ScopeDexClient`) remain wired — not deleted/stubbed due to Contabo 403 (residential proxy planned).
8. Python changes follow `AGENTS.md`/`CLAUDE.md`; mandatory gates run or skipped with documented cause.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
poetry run pytest tests/ -k 'pumpfun_bounded or pumpfun_candidate or attention or viewer or organic or direct or exit or formatter or materiality or quality_confirmed or curve or config' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "direct_launch_delivery_mode|direct_launch_delivery_shadow|attention_exit_guidance_label|Exit playbook|should_enqueue_pump_attention_light|organic_fastpath|PUMP_ATTENTION|materiality_suppress_log_threshold|_persist_alert_time_curve_snapshot|pump_alert_curve_fetch_unavailable" src/degenscope_v2 config/config.yaml
```

**Assertions:**

- schema defaults preserve behavior; validator rejects inverted tiers;
- `mode=shadow` direct fixture does not enqueue `PUMP_DIRECT` light; `mode=live` does;
- exit guidance absent when disabled, present + attention-only when enabled;
- quality_watch/default/organic tiers gate as specified; fast-path promotes only with exit rule;
- `PUMP_ATTENTION` budget resolves cap 3/window 900s; quality_confirmed suppress does not block viewers≥21;
- direct-alert curve persistence reachable; unavailable event on route error; delivery not blocked.

## 7) Deliverables

- Findings-first verification report in **chat** with the `AGENTS.md` traceability table
- Prompt-pack / discrepancy log updates for confirmed drift
- Python baseline note: changed paths, command results, pre-existing vs new failures
- Forensic bundle in chat: policy decisions, operator message samples, failure taxonomy — not disk markdown

## 8) Blocking Conditions

Any `13*` change adds Dex internal transport fixes, CF-cookie prefetch, or residential-proxy wiring to `src/`; **deletes, stubs, or disables** DexScreener/ScopeDex pipelines because Contabo 403 (residential proxy planned — preserve E2E wiring for local dev); verifier attempts to fix Contabo `io.dexscreener.com` 403 / ScopeDex WS / IP reputation (defer to `08a` or infra); `direct_launch_delivery_mode` defaults to `live` after `13a`; direct lane delivers live under `shadow`; baseline join substitutes a live spot price or calls live Dex/Gecko; exit guidance enabled by default or attached to non-attention; organic fast-path shipped without the `13c` exit rule; `PUMP_ATTENTION` cap tightened below 3/900s; quality_confirmed blocks viewers≥21; materiality path alters delivery eligibility; direct-alert curve persistence unreachable or silent; trading enabled; `shadow_mode` flipped false; skipped mandatory gates without cause; missing traceability table — any blocks completion.

## 9) Traceability Map

Soak findings F1–F8 + spikes E1–E6 + locked decisions → `13a`–`13f` → tests/config/live code → `AGENTS.md` gates + traceability table → `03_discrepancy_log.md` → staged deploy checklist (`Resources-tracked/production_soak_staged_deploy_checklist.md`).

## 10) Mandatory Claim Verification Gate

Re-verify actual filenames, symbols, config values, tests, and log events before marking the bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code, stop, record prompt claim vs observed reality, update `03_discrepancy_log.md`, and list blockers. Do not claim production Pump quality PASS until this verifier accepts the completed `13a`–`13f` subset or documents explicit blockers per prompt.
