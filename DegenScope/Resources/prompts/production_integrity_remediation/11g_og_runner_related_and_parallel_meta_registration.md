# TASK TITLE: OG Runner-Related and Parallel Meta Registration

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11g`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `11f_true_copycat_runner_and_related_cluster.md`
- **Finding coverage:** `COUPLE-F07`
- **Owner Intent / Done-when:** OG requires maturity **and** optional runner-relatedness (not age alone as product OG); meta registration always runs in background for primary/pump candidates that pass quality gates, independent of Telegram delivery
- **Allowed production change:** primary anchors — `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/scopedex/copycat_meta_cluster.py`, focused tests. **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

Owner rules: OG is an old token related to a runner (not any token older than 7d). Meta must run in parallel and must not suppress individual alerts. Pre-11a meta register was suppress-side-effect only; `11a` removed suppress but full parallel register remains this prompt’s job.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Meta only on suppress path | workers called register when `copycat_suppressed` | verified |
| OG age alone | Argus OG when pair age ≥ threshold without runner link | verified |
| Owner rule 5 | meta must not suppress individuals | owner |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md` owner rules 3, 5, 7; delivery matrix
- `src/degenscope_v2/social/argus_ravn_response.py` — OG ranking
- `src/degenscope_v2/scopedex/worker.py`, `pumpfun/worker.py` — register call sites
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py` — `register_copycat_for_cluster_tracking`
- `tests/test_copycat_meta_*.py`, `tests/test_argus_og_pump_delivery.py`

## 5) Scope Contract

### In Scope

- Call meta register for primary and pump candidates that pass existing quality gates (theme, mcap floors, blocked dex), **regardless** of Telegram enqueue outcome
- OG product label / OG lane: maturity (pair age) **plus** relatedness to a known runner when runner evidence exists; age alone must not imply “OG copycat suppress”
- Keep Confirm/Exit mechanics from `10f` / `11f`

### Out of Scope

- Legacy pending fade and docs (`11h`)
- Changing mcap quality floors or blocked dex lists

### Non-Goals

- Do not register chain-as-theme clusters
- Do not block Telegram on register failure (log and continue)

## 6) Behavior Contract

### Change 1: Parallel meta register

- **Current:** register tied to suppress or incomplete paths
- **Required:** after plan evaluation (success or no-op for delivery), attempt background register when quality gates pass
- **Integration:** ScopeDex and Pump workers

### Change 2: OG semantics

- **Current:** OG when age ≥ configured hours
- **Required:** maturity gate retained; `product_label=og_runner_related` when mature **and** related to runner; mature-without-runner may remain neutral/OG-lane only if existing OG delivery path requires age — document choice; must not use age alone to force copycat

### Change 3: Failure isolation

- **Required:** register errors are structured logs; do not suppress Telegram

## 7) Implementation Rules

- Follow `AGENTS.md`; preserve `asyncio.CancelledError`; no network work inside SQLite write lock

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'copycat_meta or argus_og or register' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: enqueue path registers without suppress flag; register failure does not clear alert queue; mature+runner-related gets `og_runner_related` when applicable.

## 9) Acceptance Evidence Contract

1. Meta register independent of Telegram suppress
2. OG not age-alone copycat
3. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Parallel meta | workers | tests | legacy fade in `11h` |
| OG runner-related | argus | tests | none |

## 11) Mandatory Claim Verification Gate

Confirm register is not gated on `is_copycat_deprioritized`; OG path does not equate age-only to copycat.

## 12) Post-task verifier

`43_post_task_verification_11e_11h_taxonomy_meta_gate.md` (after `11e`–`11h`).

## 13) Sibling alignment

Completes owner rules 3, 5, 7 with `11f`; `11h` fades legacy wrong-semantics pending.
