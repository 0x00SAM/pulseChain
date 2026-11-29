# Production Soak Implementation Plan — Phase 2 Task Prompt

**Repository:** DegenScope-V2-Production  
**Phase:** 2 of 2 — **Implementation planning only** (no `src/` changes in this task)  
**Prerequisite:** Phase 1 audit complete — `Resources/audits/Production_Soak_Audit_July_4.md`  
**Soak window:** 2026-07-04T22:26Z → 2026-07-05T13:56Z (~15.5h)  
**VPS:** root@173.249.50.34 — app `/var/www/degenscope`, DB `/var/www/degenscope/data/degenscope.db`  
**Credentials:** `.env.server.credential` (gitignored; never commit or embed in artifacts)

---

## Objective

Read the completed Phase 1 production soak audit, all machine-readable artifacts, and relevant source modules. Produce a **single, ordered implementation plan** that an engineer (or follow-on execution prompts) can implement **before redeployment** to improve Pump attention **win rate, delivery recall, and simulated PnL**.

This phase is **planning and traceability only**. Do not modify production code, config on VPS, or deploy unless explicitly authorized in a separate execution task.

---

## Authority and style

Follow:

- `AGENTS.md` / `CLAUDE.md` — Python style, SQLite/Redis boundaries, verification gate
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`
- Prior remediation prompts under `Resources/prompts/production_integrity_remediation/` (especially `10c_pump_bounded_delivery_activation.md`, `08a_scopedex_worker_recovery.md`)

When audit findings conflict with live code, **read the code** and note the delta in the plan.

---

## Primary inputs (read in this order)

1. **`Resources/audits/Production_Soak_Audit_July_4.md`** — full narrative, P0–P2 recommendations, **Implementation Phase Handoff** section (finding IDs SOAK-JUL5-001…012, code anchors, success metrics)
2. **`Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`** — REM-001…026 regression matrix (avoid re-breaking fixed items)
3. **Machine-readable artifacts** under `playground/out/production_soak_audit/`:
   - `vps_soak_subset.db` — authoritative local replay DB (**not** `Resources/audits/degenscope.db`)
   - `deep_winrate/` — gate sensitivity, false negatives, materiality outcomes
   - `pnl_strategy/` — `summary.json`, `tiered_gate_counterfactual.json`, `attention_mint_records.json`
   - `alert_performance/`, `gate_pareto_simulation.json`, `false_negative_analysis.json`
   - `direct_flow_audit.json`, `pumpfun_bounded/analysis_report.json`
   - `dexscreener_cache/` — exemplar price paths
4. **Source modules** (verify anchors before proposing changes):
   - `src/degenscope_v2/pumpfun/alert_payload.py` — `should_enqueue_pump_attention_light`
   - `src/degenscope_v2/pumpfun/worker.py` — attention delivery path ~L1095+
   - `src/degenscope_v2/pumpfun/candidate_lifecycle.py` — `materiality_for_decision`
   - `src/degenscope_v2/pumpfun/signals.py` — policy decisions
   - `src/degenscope_v2/pumpfun/calibration.py`
   - `config/config.yaml` — `pumpfun.intelligence.*`, `argus_delivery.budgets`
5. **Phase 1 prompt** (workflow reference): `Resources-tracked/production_soak_audit.md`

---

## Tentative actionable findings to plan against

These are **hypotheses validated in Phase 1** — Phase 2 must confirm against code and artifacts, then turn into concrete tasks.

### P0 — Must ship before redeploy (Pump attention PnL track)

| ID | Change area | Audit summary | Key evidence |
|----|-------------|---------------|--------------|
| SOAK-JUL5-002 | Tiered viewer gate | quality_watch≥10, organic≥21; not blunt floor_50 | Gate matrix +30m 32.1%→40.3% @ floor 10; `tiered_gate_counterfactual.json` |
| SOAK-JUL5-003 | Organic fast-path | Deliver when organic qualify + viewers≥21 even if other policies watch | FN exemplars `8oYncHS…`, `9QRSeFEL…` |
| SOAK-JUL5-004 | Materiality cap | Limit `cooldown_active` / `same_evidence` stacking on high-signal mints | `4SnKwnz6…` 412 suppressions; 8% win on cooldown cohort |
| SOAK-JUL5-001 | Direct-launch baseline join | Fix mcap at alert time for replay | 9/203 replayable in direct cohort |

### P1 — High value, same deploy window if low risk

| ID | Change area | Audit summary |
|----|-------------|---------------|
| SOAK-JUL5-006 | Signal policy | Stop `quality_confirmed:suppress` when viewers≥21 (~30.4% win) |
| SOAK-JUL5-007 | Delivery recall | Close 33% tiered-eligible → delivered gap (32/97) |
| SOAK-JUL5-008 | Operator guidance | Default exit framing: hold_60m (+$51.90 vs +$26 actual @ send) |

### P2 / defer / separate track

| ID | Notes |
|----|-------|
| SOAK-JUL5-005 | ScopeDex dead — **separate ops + code track**, not bundled with pump gate work |
| SOAK-JUL5-009 | Keep 60s cooldown for viewers<21 (8% win — do not loosen) |
| SOAK-JUL5-010 | Calibration promotion after gate changes |
| SOAK-JUL5-011 | Direct-flow parser completeness |
| SOAK-JUL5-012 | **Do not** implement blunt global floor_50 |

### Combined strategy (plan as one coherent bundle)

Phase 2 should treat these as **interdependent**, not isolated toggles:

1. **Tiered enqueue gate** (10 / 21) replacing hardcoded 6 in `alert_payload.py`
2. **Organic qualify fast-path** in worker enqueue / materiality path
3. **Materiality suppress caps** for viewers≥50 or quality_watch tier
4. **Signal policy audit** for `quality_confirmed` suppress on strong viewer cohorts
5. **Optional:** Argus cap re-tune after simulated delivery volume change
6. **Parallel track:** direct-launch baseline join (SOAK-JUL5-001) before direct-flow volume tuning

---

## Required deliverable: Implementation Plan Document

Produce the plan **in the task completion chat** (not as a new markdown file under `playground/out/` unless the user requests a tracked doc). Structure:

### 1. Executive summary

- 3–5 bullets: what changes, expected impact on win rate / recall / PnL, deploy risk
- Explicit **out of scope** and **separate tracks**

### 2. Requirement traceability table

For each SOAK-JUL5-* finding (at minimum P0 + P1):

| Finding ID | Evidence (artifact + metric) | Module(s) | Change type (config/code/test) | Proposed change | Tests / spike | Deploy order | Rollback |
|------------|------------------------------|-----------|--------------------------------|-----------------|---------------|--------------|----------|

### 3. Ordered implementation tasks

Number tasks **T1, T2, …** with:

- **Goal** — one sentence
- **Files** — exact paths
- **Config keys** — YAML paths and proposed values
- **Behavior change** — before/after in operator-visible terms
- **Safety** — shadow_mode, calibration, trading disabled defaults preserved
- **Dependencies** — which task must complete first
- **Verification** — which script + expected metric shift
- **REM regression check** — which REM-* items must not break

Suggested default ordering (adjust after code read):

1. T1: Config schema for tiered viewer thresholds (`min_viewers_quality_watch`, `min_viewers_organic`, etc.)
2. T2: `should_enqueue_pump_attention_light` → tiered logic + tests
3. T3: Worker organic fast-path + logging events
4. T4: Materiality tiered bypass / per-mint suppress cap
5. T5: `quality_confirmed` suppress policy change
6. T6: Argus budget re-calibration (if delivery volume shifts materially)
7. T7: Direct-launch baseline mcap join + replay spike
8. T8: Post-impl local verification suite (scripts below)
9. T9: Staged deploy + soak re-run checklist

### 4. Test and spike strategy

- **Unit tests:** gate functions, materiality decisions, policy wiring
- **Replay spikes:** re-run against `vps_soak_subset.db` — no VPS required if artifacts present
- **Commands:**

```bash
poetry run python playground/tests/production_soak_deep_winrate_analysis.py \
  --db playground/out/production_soak_audit/vps_soak_subset.db \
  --dexscreener-cache-dir playground/out/production_soak_audit/dexscreener_cache

poetry run python playground/tests/production_soak_pnl_strategy_analysis.py \
  --db playground/out/production_soak_audit/vps_soak_subset.db
```

- Define **acceptance thresholds** from audit **Success metrics** table (e.g. tiered recall ≥50%, direct replayable ≥90%)

### 5. Deploy and rollback

- Config-only vs code deploy order
- `shadow_mode: true` until post-deploy soak promotes
- Rollback: config revert + which flags restore prior behavior
- VPS paths: `/var/www/degenscope`, systemd/service restart notes (read-only inspection only in this phase)

### 6. Open questions / unknown-needs-spike

List anything that cannot be resolved from audit + code read. Label `unknown-needs-spike` with a bounded spike proposal.

---

## Constraints

- **No implementation** in this task — plan only
- **Do not** use `Resources/audits/degenscope.db` as production evidence
- **Do not** run analysis on VPS live DB; local subset + cache only
- **Do not** commit secrets or copy `.env.server.credential`
- **Do not** enable trading or disable safety defaults in the plan
- Preserve SQLite authority, single `PersistenceStore`, optional Redis fail-open semantics
- Forensic narrative in chat; machine JSON stays under `playground/out/`

---

## Success criteria (Phase 2 complete when)

1. Every P0 and P1 finding (SOAK-JUL5-001…008) maps to at least one numbered task with file paths
2. Engineer can implement **without re-running the full soak** (replay scripts + thresholds documented)
3. Dependencies and separate tracks (ScopeDex, REM Telegram) are explicit
4. Combined tiered-gate + organic + materiality strategy is one coherent rollout narrative
5. Post-deploy verification checklist with baseline vs target metrics is included
6. No contradiction with `AGENTS.md` verification gate or live code anchors

---

## Optional follow-on (not this task)

After user approves the plan, spawn **execution prompts** per task group (e.g. "Implement T1–T3 tiered gate bundle") with mandatory gates:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest <focused tests>
```

---

## Reference: Phase 1 vs Phase 2

| | Phase 1 (`production_soak_audit.md`) | Phase 2 (this prompt) |
|---|--------------------------------------|------------------------|
| Goal | Measure, analyze, recommend | Plan concrete code/config changes |
| VPS | Read-only extract + subset | Not required if artifacts exist |
| Output | Audit report + JSON artifacts | Ordered implementation plan |
| Code changes | None | None (plan only) |
