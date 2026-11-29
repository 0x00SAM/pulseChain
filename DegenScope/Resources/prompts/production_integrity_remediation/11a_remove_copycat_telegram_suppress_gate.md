# TASK TITLE: Remove Copycat Telegram Suppress Gate

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11a`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `11_alert_decoupling_and_true_copycat_overview.md`
- **Finding coverage:** `COUPLE-F01`
- **Owner Intent / Done-when:** Telegram light/analyzer enqueue is no longer gated by `is_copycat_deprioritized`; meta registration is not a suppress-side-effect only
- **Allowed production change:** `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/scopedex/copycat_meta_cluster.py` (delivery-gate usage only), focused tests

## 2) Objective and Business Context

Owner rules in `11_alert_decoupling_and_true_copycat_overview.md` require individual alerts to fire when entry gates pass. Current workers set `copycat_suppressed` from Argus labels and skip both light and analyzer enqueue, which silences ScopeDex primary and Pump attention/direct even when materiality passes.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Suppress gate blocks delivery | `scopedex/worker.py` / `pumpfun/worker.py` `copycat_suppressed` around enqueue | verified |
| Meta only on suppress path | `register_copycat_for_cluster_tracking` only when suppressed | verified |
| Soak: planned alerts, zero queue | Primary traces `light_alert_ready` but `alert_queued` = 0 for `SCOPE_ALERT`/`PUMP_*` | soak-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `Resources/prompts/production_integrity_remediation/11_alert_decoupling_and_true_copycat_overview.md`
- `src/degenscope_v2/scopedex/worker.py` — `_queue_argus_ravn_response`
- `src/degenscope_v2/pumpfun/worker.py` — `_queue_argus_ravn_response`
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py` — `is_copycat_deprioritized`
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_argus_*`

## 5) Scope Contract

### In Scope

- Remove Telegram suppress keyed on `is_copycat_deprioritized` for light and analyzer lanes
- Keep product-path gates (materiality, viewer, complete flow, budgets, incomplete flow)
- Leave meta registration callable without requiring suppress (full parallel register is `11g`; here at least do not require suppress to enqueue)

### Out of Scope

- Changing Argus ranking labels (`11b`)
- Pump direct/attention trigger wiring (`11c`/`11d`)
- True copycat runner ledger (`11f`)

### Non-Goals

- Do not disable budgets or lineage gates
- Do not enable trading from alerts

## 6) Behavior Contract

### Change 1: Enqueue without copycat suppress

- **Current:** `if plan.light_alert is not None and not copycat_suppressed` (and analyzer similarly)
- **Required:** evaluate enqueue when plan/product path allows; **do not** skip solely because `is_copycat_deprioritized`
- **Integration:** ScopeDex `SCOPE_*` / `SCOPE_OG_*` and Pump `PUMP_*` enqueue blocks

### Change 2: Observability

- **Required:** structured log when delivery proceeds despite legacy copycat reason codes (low-cardinality), optional `argus_delivery_not_suppressed_by_copycat` debug/info

## 7) Implementation Rules

- Follow `AGENTS.md`; absolute `degenscope_v2.*` imports; structured logs; no secrets

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or argus or copycat or primary_alert' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: plans with historical `copycat_deprioritized` codes still enqueue when other gates pass; tests that required empty `alert_queued` for copycat registration must be updated to allow enqueue + register.

## 9) Acceptance Evidence Contract

1. No `copycat_suppressed` Telegram gate remains on light/analyzer paths
2. Focused tests updated and green
3. Mandatory Python gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Remove suppress gate | workers | tests | `11b`–`11d` still needed for full unblock |

## 11) Mandatory Claim Verification Gate

Re-open workers and confirm no delivery branch still returns early solely on `is_copycat_deprioritized`.

## 12) Post-task verifier

`Resources/prompts/modern_degenscope_prompt_pack/42_post_task_verification_11a_11d_delivery_unblock_gate.md` (after `11a`–`11d`).

## 13) Sibling alignment

Supersedes `08d` “per-copycat Telegram remains suppressed” for delivery. Meta Confirm/Exit mechanics unchanged.
