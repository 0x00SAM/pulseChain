# TASK TITLE: Legacy Pending Fade and Docs Errata

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11h`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `11g_og_runner_related_and_parallel_meta_registration.md`
- **Finding coverage:** `COUPLE-F08`
- **Owner Intent / Done-when:** Wrong-semantics pending meta rows are faded/expired; continuity docs supersede `08d` per-token suppress coupling; discrepancy log and runbook point at `11*` / verifiers `42`/`43`
- **Allowed production change:** primary anchors — `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `src/degenscope_v2/persistence/copycat_meta_repository.py`, focused tests; prompt/docs under `Resources/prompts/` only for errata (no production feature beyond fade). **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

Owner rules supersede `08d` “per-copycat Telegram remains suppressed.” Legacy pending rows registered under age-copycat semantics can still Confirm incorrectly. Continuity docs must not instruct agents to keep suppress coupling.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Legacy pending | soak pending without runner | soak-verified |
| 08d suppress wording | `08d_*.md` and older runbook notes | verified |
| D75 open | young→copycat + suppress over-coupling | authoring |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md`
- `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `persistence/copycat_meta_repository.py`
- `Resources/prompts/production_integrity_remediation/08c_*.md`, `08d_*.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md`
- `Resources/prompts/production_integrity_remediation/00_remediation_series_overview.md`

## 5) Scope Contract

### In Scope

- Fade/expire pending clusters that lack runner linkage or were created under age-only copycat semantics (bounded migration or startup/worker pass)
- Errata notes on `08c`/`08d` (or overview pointers) that delivery suppress for wrong copycat labels is **superseded by `11*`**
- Update discrepancy log D75 resolution notes when fade lands; ensure runbook rows for `42`/`43` exist (authoring may already have them — verify in place)

### Out of Scope

- Re-implementing P0 delivery (`11a`–`11d`)
- Full policy richness / budget rebase (overview residual)

### Non-Goals

- Do not delete historical outcomes needed for telemetry
- Do not renumber `10*` prompts

## 6) Behavior Contract

### Change 1: Legacy pending fade

- **Current:** pending rows from age-copycat registration remain Confirm-eligible
- **Required:** expire/fade pending without runner evidence; structured log `copycat_meta_legacy_faded` with low-cardinality reason
- **Integration:** meta worker or repository maintenance path owned by PersistenceStore patterns

### Change 2: Docs errata

- **Required:** `08d` (and any `08c` suppress coupling claims) carry a short superseded-by-`11*` note; `00` overview lists Alert Decoupling Extension; D75 documents owner rules and resolution owner `11a`–`11h`

## 7) Implementation Rules

- Follow `AGENTS.md`; forensic narrative in chat only (no new forensic `.md` under `playground/out/`); machine-readable fixtures only if tests require

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'copycat_meta or legacy_fade or pending' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "superseded|11a|Alert Decoupling|D75" Resources/prompts/production_integrity_remediation Resources/prompts/modern_degenscope_prompt_pack
```

Assertions: pending without runner not Confirm-eligible after fade; docs mention `11*` supersession.

## 9) Acceptance Evidence Contract

1. Legacy wrong-semantics pending faded or non-Confirmable
2. Continuity docs updated (D75, runbook, 08d errata, 00 overview)
3. Gates pass for any Python changes

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Fade legacy pending | meta repo/worker | tests | residual policy richness |
| Docs errata | prompts | rg | none |

## 11) Mandatory Claim Verification Gate

Re-open `08d`, discrepancy log, runbook, and fade path; confirm no doc still mandates Telegram suppress solely for age-copycat labels.

## 12) Post-task verifier

`43_post_task_verification_11e_11h_taxonomy_meta_gate.md` (run after this prompt).

## 13) Sibling alignment

Closes taxonomy/meta continuity for `11e`–`11h`. **`11i` accepted (verifier `43`, 2026-07-04):** async creator enrich after direct + calibrated creator gates (`shadow` default). Broader residuals remain in `11` overview §Residual.
