# TASK TITLE: P0 Analyzer Enrich-Only Dedupe — Material Sections Required

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12b`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `12_telegram_feedback_and_pump_taxonomy_overview.md`; `11a` accepted
- **Parallel track:** `A`
- **Finding coverage:** `TG-F04`
- **Owner Intent / Done-when:** Scope and Pump analyzer lanes enqueue **only** when the analyzer payload adds material sections beyond the primary alert; duplicate clone messages stop
- **Allowed production change:** `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/alerting/message_formatter.py`, focused tests

## 2) Objective and Business Context

Feedback: Pump Direct Launch and Pump Direct Launch Analyzer are identical; Scope analyzer duplicates primary when `heavy_update` adds no new operator-visible sections. Owner decision: **`enrich_only`** — fire analyzer only when material sections are added.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Duplicate Pump analyzer | `Telegram_chat_feedbacks.txt` §9:02 (primary + analyzer same body) | repo-verified |
| Analyzer enqueues on `heavy_update` presence | `scopedex/worker.py`, `pumpfun/worker.py` | repo-verified |
| Materiality not compared | no diff gate between light and heavy payloads | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `src/degenscope_v2/social/argus_ravn_response.py` — `_build_heavy_update`, `ScopeAnalyzerReport`
- `src/degenscope_v2/scopedex/worker.py` — analyzer enqueue block (~`heavy_update`)
- `src/degenscope_v2/pumpfun/worker.py` — analyzer lane, `plan.heavy_update`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `PUMP_*_ANALYZER` triggers
- `src/degenscope_v2/alerting/message_formatter.py` — `format_scope_analyzer_report_message`
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`

## 5) Scope Contract

### In Scope

- Define **material section** contract: analyzer must add at least one operator-visible section (or non-empty field group) not present in primary — e.g. social evidence, wallet intel, extended market table, creator enrich block, risk summary
- Implement shared helper (Scope + Pump) to compare primary vs analyzer view models / report sections; skip analyzer enqueue when diff empty
- Log `analyzer_skipped_no_material_sections` with trigger, mint, lane (low-cardinality)
- Preserve budgets and `11a` non-suppress; analyzer skip is not a suppress gate on primary

### Out of Scope

- Disabling analyzer globally
- Rewriting analyzer enrichment providers
- Pump coin type display (`12c`)

### Non-Goals

- Do not drop primary when analyzer skipped
- Do not treat empty analyzer as success
- Do not compare raw JSON blobs without stable section keys

## 6) Behavior Contract

### Change 1: Material-section diff gate (ScopeDex)

- **Current:** `response.heavy_update is not None` → enqueue `SCOPE_ANALYZER`
- **Required:** enqueue only if `heavy_update` has material sections vs `light_alert` / primary presentation
- **Pattern reference:** `ScopeAnalyzerReport` presentation + evidence blocks
- **Integration:** scopedex worker analyzer branch; Argus budget still checked after materiality passes

### Change 2: Material-section diff gate (Pump)

- **Current:** analyzer lane mirrors primary when `scope_analyzer_model` empty or duplicate
- **Required:** `PUMP_DIRECT_LAUNCH_ANALYZER` / `PUMP_ATTENTION_ANALYZER` only when analyzer adds sections beyond direct/attention primary payload
- **Integration:** `pumpfun/worker.py`, `alert_payload.py`

### Change 3: Operator-visible definition

- **Required:** document section keys used in diff (headline/summary alone insufficient if identical); social/evidence/wallet/creator/risk counts as material when populated
- **Integration:** formatters remain source of truth for which fields render

## 7) Implementation Rules

- Follow `AGENTS.md`; shared helper in alerting or social module — avoid duplicate Pump/Scope logic
- Explicit `unknown` when analyzer build fails — do not enqueue empty analyzer

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'analyzer or heavy_update or pump_direct or scope_analyzer' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "analyzer_skipped_no_material|heavy_update" src/degenscope_v2/
```

**Task-specific assertions:**

- fixture: primary + identical heavy → no analyzer `alert_queued`
- fixture: heavy adds social/evidence section → analyzer enqueued
- Pump direct window with no analyzer content → single Telegram, not pair

## 9) Acceptance Evidence Contract

1. Material-section diff documented with stable keys
2. Scope and Pump analyzer paths use shared gate
3. Duplicate clone from feedback replay no longer enqueues
4. Python gates pass

## 10) Deliverables

- Diff helper + worker integration
- Tests with primary-only and enriched fixtures
- Chat forensic: section key matrix, sample log line

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| enrich_only Scope | scopedex worker | pytest | — |
| enrich_only Pump | pumpfun worker | pytest | — |
| Shared materiality contract | helper module | unit tests | — |

## 12) Mandatory Claim Verification Gate

Re-read `argus_ravn_response._build_heavy_update` and Pump worker analyzer branch. Confirm whether `heavy_update` can be non-None yet semantically empty today. Adjust section keys to match live `ScopeAnalyzerReport` shape before implementing diff.
