# TASK TITLE: meta_mcap_cluster Confirm/Exit Formatter and Dedupe

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10f`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `08d_copycat_meta_cluster_alert_exit_signal_and_outcome_tracking_contract.md`; coordinate with `10g`
- **Parallel track:** `F`
- **Finding coverage:** `REM-011` through `REM-021`, `REM-019`
- **Owner Intent / Done-when:** the operator-facing `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` lane has stable dedupe, sane mcap display, confirm-before-exit pairing, sorted member output, and humanized labels
- **Allowed production change:** `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `src/degenscope_v2/persistence/copycat_meta_repository.py`, `src/degenscope_v2/alerting/message_formatter.py`, `config/config.yaml`, tests, sanitized artifacts

## 2) Objective and Business Context

The cluster lane is already detected. What remains is operator-grade formatting and durable outcome bookkeeping: eliminate duplicate pending rows, keep exits paired to confirms, humanize the labels, and stop absurd mcap output from reading like a broken calculator. Keep the detection contract from `08d`; do not re-implement the cluster engine here.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Pending duplication | §D.1 / §J show 12,048 rows / 739 unique keys | verified |
| Exit without entry | §E and §O.4 show exits without a matched confirm delivery ref | verified |
| Absurd mcap formatting | §A / §N / §P.7 flag the `$12572197M` row as unresolved | partially verified |
| Threshold guidance | §O.7 says 15% confirm / 25% exit remain valid for scalping | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/scopedex/copycat_meta_worker.py` (live path; do not invent `intelligence/copycat_meta_worker.py`)
- `src/degenscope_v2/persistence/copycat_meta_repository.py` (live path; do not invent `intelligence/copycat_meta_repository.py`)
- `src/degenscope_v2/alerting/message_formatter.py`
- `config/config.yaml` - legacy `copycat_meta.*` keys
- `playground/out/scope_signal_remediation/copycat_price_mcap_replay.json`
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`
- `playground/out/scope_signal_remediation/copycat_meta_analysis.md`

## 5) Scope Contract

### In Scope

- Deduplicate pending rows by stable cluster/candidate identity
- Require confirm delivery ref before exit Telegram, or suppress with a logged reason
- Sort cluster members by entry mcap asc and surfaced_at desc
- Humanize route/reason labels and render sane mcap display
- Keep the 15%/25% threshold guidance intact

### Out of Scope

- Replacing the cluster detection engine
- Promoting Tier-2 alerts to internal execution
- Renaming DB triggers in the same PR unless the migration is owned
- Sequencing this ahead of Pump or Solana P0 repairs

### Non-Goals

- Do not make the formatter the sole source of truth for exit eligibility
- Do not break the existing replay fixture
- Do not invent new thresholds without evidence

## 6) Behavior Contract

### Change 1: Stable dedupe

- **Current:** pending rows can duplicate heavily across cycles
- **Required:** unique `(cluster_key, candidate_key)` behavior remains stable across replay and soak
- **Pattern reference:** `copycat_meta_repository.py:62-97`
- **Integration:** pending registration, outcome rows, worker replay

### Change 2: Confirm-before-exit pairing

- **Current:** exits can be delivered without a confirmed entry reference
- **Required:** exit Telegram requires a prior confirm delivery ref or suppresses with an explicit reason
- **Pattern reference:** `copycat_meta_worker.py` confirm/exit path
- **Integration:** alert routing, `alerts_sent`, outcome tracking tables

### Change 3: Format hygiene

- **Current:** mcap can render as absurd or unhelpful text
- **Required:** member sorting, pipe-style delta display, and humanized route labels are stable
- **Pattern reference:** `message_formatter.py` cluster-render helpers and compact USD formatting
- **Integration:** `meta_mcap_cluster_confirm`, `meta_mcap_cluster_exit`, telemetry

## 7) Spike Contract

- **PROCEED:** existing replay artifacts in `playground/out/scope_signal_remediation/` prove the cluster product exists
- **PROCEED:** §O.4 provides the threshold basis for confirm/exit
- **HOLD:** if the absurd mcap row still cannot be reproduced or capped, stop and record the remaining unknown instead of inventing a value bound

## 8) Implementation Rules

- Keep legacy `copycat_meta_*` identifiers in storage unless a migration is explicitly owned
- Preserve the existing replay fixture and threshold evidence
- Use `degenscope_v2` absolute imports only
- Keep formatter changes bounded and deterministic
- Do not change outcome semantics by accident while fixing display text

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'copycat_meta or meta_mcap_cluster or formatter' -q
poetry run pytest playground/tests/ -k 'copycat_meta or mcap or replay' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/40_post_task_verification_10e_10g_argus_meta_formatter_gate.md`.

**Task-specific assertions:**

- pending row duplication falls materially
- exit alerts require confirm-delivery provenance or log a suppression reason
- cluster member sort order is deterministic

## 10) Acceptance Evidence Contract

1. Pending dedupe is stable
2. Confirm-before-exit pairing is enforced
3. Mcap display is sane and pipe-formatted
4. Member sort order is deterministic
5. Confirm/exit thresholds remain at the evidence-backed defaults unless a blocker is recorded
6. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Formatter and dedupe cleanup for the meta-cluster lane
- Focused tests and sanitized artifacts under `playground/out/meta_mcap_cluster_formatter_dedupe/` if machine-readable proof is needed

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Stable dedupe | repository + worker | tests + counts | none |
| Confirm-before-exit pair | worker/router | replay or soak proof | none |
| Humanized mcap/labels | formatter | snapshot tests | if absurd mcap persists, record blocker and defer |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `scopedex/copycat_meta_worker.py`, `persistence/copycat_meta_repository.py`, `message_formatter.py`, and the replay/analysis artifacts under `playground/out/scope_signal_remediation/`. Confirm the live branch still exposes the duplication and formatting problems this prompt targets. If the absurd mcap row is already fixed, stop and update the evidence instead of reworking the display logic again.

**Verifier 40 (2026-07-04):** **accepted**. Stable pending dedupe, confirm-before-exit pairing (`confirm_delivery_ref` / `copycat_meta_exit_suppressed`), member sort, pipe mcap, humanized routes, and B/T compact USD are live under `scopedex/copycat_meta_worker.py`, `persistence/copycat_meta_repository.py`, and `message_formatter.py`. Evidence: D73; tests `tests/test_copycat_meta_pending_dedupe.py`, `tests/test_copycat_meta_confirm_before_exit.py`, `tests/test_copycat_meta_formatter.py`. Downstream `10g` may integrate cluster copy; `10i` may assume stable exit pairing.
