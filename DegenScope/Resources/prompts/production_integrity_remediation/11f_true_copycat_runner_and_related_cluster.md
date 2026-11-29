# TASK TITLE: True Copycat Runner Ledger and Related Cluster

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11f`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `11e_product_label_taxonomy_and_operator_copy.md`
- **Finding coverage:** `COUPLE-F06`
- **Owner Intent / Done-when:** `true_copycat` / meta Confirm require a prior **runner** (≥ configurable gain, default 500%) and **≥5** related name/ticker members; age alone never qualifies
- **Allowed production change:** primary anchors — `src/degenscope_v2/scopedex/copycat_meta_cluster.py`, `copycat_meta_worker.py`, `src/degenscope_v2/persistence/copycat_meta_repository.py`, `src/degenscope_v2/social/argus_ravn_response.py` (label assignment), `config/config.yaml` (`scopedex.copycat_meta` runner thresholds), focused tests. **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

Owner rules: true copycat only when an earlier runner did very well (default ≥500%), then ≥5 related ticker/name tokens appear. Meta pending historically registered under age-copycat semantics and Confirm could fire without runner linkage. 

New concern: There is a need to ensure 'earlier runner ' is captured properly, probbaly comparing name and or ticker to past tokens that are persisted that did well? What's the correct, production grade approach that is robust enough and scales for our product? and of course aligned with the larger architecture as much as possible? 

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Age-copycat pending | soak pending themes from young gainers | soak-verified |
| Confirm without runner | Confirm thresholds on member count/mcap only | verified |
| No runner ledger | no durable runner gain threshold in meta path | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md` owner rules 2–3, delivery matrix
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py`, `copycat_meta_worker.py`
- `src/degenscope_v2/persistence/copycat_meta_repository.py`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `config/config.yaml` — `scopedex.copycat_meta`
- `tests/test_copycat_meta_*.py`, `tests/test_copycat_meta_theme_and_quality.py`

## 5) Scope Contract

### In Scope

- Configurable runner gain threshold (default 500%) and relatedness (≥5 members by name/ticker stems — reuse existing theme relatedness, not chain)
- Durable or in-process runner ledger sufficient for Confirm gating (SQLite authority if persisted)
- Set `product_label=true_copycat` only when runner-linked relatedness holds
- Meta Confirm only for runner-linked clusters meeting existing quality gates

### Out of Scope

- OG maturity + parallel register (`11g`)
- Legacy pending fade (`11h`)
- Telegram suppress (owned by `11a`)

### Non-Goals

- Do not use chain/route as theme
- Do not Confirm on age-only clusters
- Do not suppress individual Telegram for true_copycat (owner rule 7)

## 6) Behavior Contract

### Change 1: Runner evidence

- **Current:** cluster forms from relatedness alone
- **Required:** cluster eligible for `true_copycat` / Confirm only if a runner member meets gain threshold (configurable)
- **Integration:** meta cluster evaluation and Argus label assignment

### Change 2: Related count

- **Required:** ≥5 related name/ticker members (configurable min_members if already present — align default to 5)

### Change 3: Observability

- **Required:** structured reasons `runner_missing`, `related_below_min`, `true_copycat_eligible`

## 7) Implementation Rules

- Follow `AGENTS.md`; SQLite authority for durable runner/cluster state; optional Redis fail-open only for acceleration

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'copycat_meta or true_copycat or runner' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: cluster with 5 related but no runner ⇒ no Confirm / no `true_copycat`; runner + ≥5 related ⇒ eligible; age-only young tokens never true_copycat.

## 9) Acceptance Evidence Contract

1. Runner threshold configurable and enforced
2. Confirm gated on runner linkage
3. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Runner + ≥5 related | meta/argus | tests | OG link in `11g` |

## 11) Mandatory Claim Verification Gate

Confirm no Confirm path fires without runner evidence; no age-only true_copycat.

## 12) Post-task verifier

`43_post_task_verification_11e_11h_taxonomy_meta_gate.md` (after `11e`–`11h`).

## 13) Sibling alignment

Preserves `10f` Confirm/Exit pairing and mcap quality gates; extends eligibility with runner rule.
