# TASK TITLE: Documentation, Taxonomy, and Discrepancy Log Sync

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10h`
- **Task Type:** `documentation`
- **Priority:** `P2`
- **Depends on:** `10a_scopedex_identity_mint_pair_pool_earliest_ingest.md` through `10g_telegram_formatting_quick_wins_and_alert_view_model.md`; may run in parallel with implementation once reality is clear. **As of verifier 40 (2026-07-04 post-`10g`):** `10a`–`10g` accepted (D69–D73); docs **may** claim full 10e–10g formatter/AlertViewModel hygiene for Scope/Pump/Argus/meta-cluster operator bodies. Residual SCOPE_REVIEW ref leakage and D74 tier-2 action-surface test drift remain non-blocking.
- **Parallel track:** `H`
- **Finding coverage:** `REM-025`, `REM-026`, `REM-INT-03`
- **Owner Intent / Done-when:** the discrepancy log, prompt-pack glossary, and final closure checklist all reference the new `10a`–`10i` Telegram remediation series and the canonical taxonomy
- **Allowed production change:** `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`, `Resources/prompts/production_integrity_remediation/06_final_remediation_verification_and_audit_closure.md`, prompt-pack glossary docs only

## 2) Objective and Business Context

The audit handoff created a new Telegram remediation series. Downstream agents need the discrepancy log and final closure prompt to name those owners explicitly so the pack does not keep referring only to the older `03a` / `04a` / `07`–`09` chain. This task is documentation-only and must not silently rewrite PRD tables or pretend unresolved gaps are implemented.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Documentation drift risk | §P.8 and §P.9 now add `10a`–`10i`, but older docs still point to older owner sets | verified |
| Canonical taxonomy | §B.1, §P.4, and §C.2 define the operator-facing names | verified |
| Open doc rows | `REM-025`, `REM-026`, `REM-INT-03` remain doc/sync items | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `Resources/prompts/prompt_structure.md`
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §§P, B, C.2, G, H, I, O
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/26_narrative_meta_clustering_recent_migrations.md`
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`
- `Resources/prompts/production_integrity_remediation/06_final_remediation_verification_and_audit_closure.md`
- `Resources/prompts/production_integrity_remediation/10a_scopedex_identity_mint_pair_pool_earliest_ingest.md` through `10g_telegram_formatting_quick_wins_and_alert_view_model.md`

## 5) Scope Contract

### In Scope

- Sync `03_discrepancy_log.md` to name the new `10a`–`10i` owners where the log still speaks in generic “later prompts” language
- Update the final closure checklist to cite `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P and the new series
- Align pack glossary / operator terminology with the canonical names in §P.4
- Add discrepancy rows only for open gaps or remaining unknowns

### Out of Scope

- Silent PRD/TDD matrix edits
- Forensic markdown under `playground/out/`
- Changing any runtime code
- Reopening closed false positives

### Non-Goals

- Do not claim `10a`–`10i` are implemented if they are not
- Do not delete historical discrepancy rows
- Do not relabel Bags baseline behavior as a defect

## 6) Behavior Contract

### Change 1: Explicit owner mapping

- **Current:** the log and closure docs still point at older chains of prompts
- **Required:** the new Telegram remediation owner set is explicit and searchable by prompt id
- **Pattern reference:** §P.8 ordering and §P.9 cross-references

### Change 2: Canonical taxonomy

- **Current:** legacy and operator-facing terms can drift apart in docs
- **Required:** the glossary uses `meta_mcap_cluster`, `argus_deprioritized`, `pump_attention`, `pump_direct_launch`, and the lineage names from §P.4
- **Pattern reference:** §B.1 and §P.4

### Change 3: Closure checklist alignment

- **Current:** final closure text does not yet name the Telegram remediation extension
- **Required:** the closure checklist cites §P and the `10a`–`10i` series so the next agent does not rediscover the same handoff

## 7) Spike Contract

- **None required:** this is a docs-only sync task
- **HOLD:** if a proposed text edit would imply runtime implementation or PRD mutation, stop and scope it back to prompt/docs only

## 8) Implementation Rules

- Keep edits narrow and source-of-truth aligned
- Update only the docs that are in scope
- Use canonical operator terminology
- Preserve historical rows in the discrepancy log
- Do not invent fresh evidence or claim implementation that is not live

## 9) Verification Plan

```bash
rg -n "10a|10b|10c|10d|10e|10f|10g|10h|10i|§P" Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md Resources/prompts/production_integrity_remediation/06_final_remediation_verification_and_audit_closure.md
rg -n "meta_mcap_cluster|argus_deprioritized|pump_attention|pump_direct_launch" Resources/prompts/modern_degenscope_prompt_pack Resources/prompts/production_integrity_remediation
git diff --check
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/41_post_task_verification_10h_10i_docs_telemetry_gate.md`.

**Task-specific assertions:**

- the discrepancy log names the new owner series where needed
- the closure checklist cites the investigation report §P
- canonical names appear in docs and not only in live code

## 10) Acceptance Evidence Contract

1. `03_discrepancy_log.md` names the new `10a`–`10i` series where the log previously used vague later-prompt wording
2. `06_final_remediation_verification_and_audit_closure.md` cites the investigation report §P and the new series
3. Canonical operator-facing taxonomy is reflected in the glossary / doc sync text
4. Historical rows remain intact and unresolved gaps stay marked open

## 11) Deliverables

- Doc sync edits to the discrepancy log and closure checklist
- Optional brief sync note in the completion chat summarizing the text changes

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| New 10a–10i series named | discrepancy log / closure docs | ripgrep and diff check | none |
| Closure checklist cites §P | `06_final_remediation_verification_and_audit_closure.md` | ripgrep and review | none |
| Canonical taxonomy recorded | glossary / sync text | ripgrep | none |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `03_discrepancy_log.md`, `06_final_remediation_verification_and_audit_closure.md`, the audit report §P, and the `10a`–`10g` prompt files. Confirm the docs still omit or under-name the new owner set. If the sync has already been made, stop and update the evidence instead of rewriting the same wording again.

**Accepted (2026-07-04):** D64 resolved. `03_discrepancy_log.md` now has an explicit **Telegram remediation extension (`10a`–`10i`)** section (owner map, REM/REM-INT inventory, §P.4 taxonomy glossary, open-gap list). `06_final_remediation_verification_and_audit_closure.md` cites §P and includes a Telegram extension closure checklist. Canonical terms `meta_mcap_cluster`, `argus_deprioritized`, `pump_attention`, `pump_direct_launch` appear in the glossary. Historical discrepancy rows preserved; `10i` and §P.7 deferred gaps remain open.

## 14) Downstream alignment (verifier 39, 2026-07-03)

- `03_discrepancy_log.md` rows D66–D70: **`10a`–`10d` accepted** (D69 resolved; launchpad-member gate + status line); **D70** assigns Pump direct-lane cursor wiring to **`10e`** and live soak proof to **`10i`**.
- **`10b` resolution contract:** documented in `prompt_structure.md` §7.5 and `10b` §15 — spikes iterate until replay acceptance; task completes with landed extractor.
- `39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md` §11 holds the verification record; cite it instead of re-running discovery.
- Unfinished items from accepted prompts must be slotted into named downstream owners (not left as documentation-only gaps).

## 15) Series resolution contract (10a–10d cluster)

When spike evidence is missing or assumed provider shape differs from live payloads:

1. **Iterate in spikes first** — expand probe, fix decode, discover verified field paths, replay before/after.
2. **Land production code** once replay acceptance is met.
3. **Hard reject only** — broad regex harvest, invented registry labels, or PRD-conflicting lineage mappings.

Record forensic rationale in chat; machine-readable artifacts under `playground/out/`. Do not treat "document discrepancy and stop" as task completion for ingest/extraction prompts (`10b`, and probe-dependent `10d`).
