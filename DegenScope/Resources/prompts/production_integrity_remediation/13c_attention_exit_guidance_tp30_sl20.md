# TASK TITLE: Attention Exit Guidance (tp_30_sl_20_first) — Operator Copy, No Trading

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13c`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `13a` (config keys)
- **Parallel track:** `B`
- **Finding coverage:** `F2`, `E1`, `F8`, `SOAK-JUL5-008`
- **Owner Intent / Done-when:** When `attention_exit_guidance_enabled` is true, `PUMP_PLATFORM_API` attention alerts carry a config-driven exit-guidance line (default `tp_30_sl_20_first`); disabled by default; strictly informational — no `TradeIntent`.
- **Allowed production change:** `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/alerting/pump_alert_models.py`, `src/degenscope_v2/alerting/message_formatter.py`, focused tests.

## 2) Objective and Business Context

The audit's `hold_60m` default is overfit — ~49% of its portfolio is one mint (F2) — and recall without a fast exit backfires because top misses are fast pump-and-rug (F8). On survivorship-trimmed data, `tp_30_sl_20_first` best caps the rug tail (E1). We surface it as **operator guidance copy only**; ScopeTrade remains the sole execution consumer. Candidate implementation exists in the working tree — verify against this contract.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| `hold_60m` overfit | `pnl_strategy/summary.json`, `top_winners.json` | repo-verified |
| TP+SL robust on trimmed data | `survivorship_exit/survivorship_exit_analysis.json` | spike-verified |
| Fast pump-and-rug misses | plan F8 | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `attention_exit_guidance_label` (~L101); `exit_guidance_label` param threaded into the attention payload (~L405, L506)
- `src/degenscope_v2/pumpfun/worker.py` — attention build passes `exit_guidance_label=attention_exit_guidance_label(self.config)` (~L445, `PUMP_PLATFORM_API` branch)
- `src/degenscope_v2/alerting/pump_alert_models.py` — `exit_guidance_label` field (~L64) + serialization key (~L80)
- `src/degenscope_v2/alerting/message_formatter.py` — `*Exit playbook*` section (~L1283–1286)
- **Config keys:** `attention_exit_strategy`, `attention_exit_guidance_enabled`, `attention_exit_trailing_stop_pct`
- `tests/test_pumpfun_bounded_delivery_triggers.py`

## 5) Scope Contract

### In Scope

- `attention_exit_guidance_label(config)` returns `None` when disabled; maps `tp_30_sl_20_first` and known variants (`trail_*pct`, `scale_50_at_30_rest_trail_20`, `hold_15m`) to operator text; safe fallback for unknown strategy
- Thread `exit_guidance_label` onto the attention payload/view model and render under `*Exit playbook*` only when present
- Guidance applies to `PUMP_PLATFORM_API` attention only (not direct/other families)

### Out of Scope

- Direct-lane shadow gate (`13b`)
- Any trade execution / `TradeIntent`
- Changing exit thresholds by lane without evidence (scalping vs fortress)

### Non-Goals

- Do not attach guidance to non-attention families
- Do not enable by default (`attention_exit_guidance_enabled=False` default; `config.yaml` turns it on)
- Do not present guidance as an automated action

## 6) Behavior Contract

### Change 1: Guidance label builder

- **Current:** builder present in working tree
- **Required:** deterministic mapping; `None` when disabled; verified fallback text for unknown strategy; no exceptions on empty/whitespace strategy

### Change 2: Payload + formatter

- **Current:** `exit_guidance_label` field + `*Exit playbook*` render present
- **Required:** label serialized on the payload and rendered only when non-empty; markdown-escaped; absent when disabled

## 7) Implementation Rules

- Follow `AGENTS.md`; escape operator copy via existing `escape_markdown_v2`
- No trading; guidance text must read as advisory

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or attention or exit or formatter' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "attention_exit_guidance_label|exit_guidance_label|Exit playbook" src/degenscope_v2
```

**Task-specific assertions:**

- enabled + `tp_30_sl_20_first` → payload carries label; formatted message contains `*Exit playbook*` + text
- disabled → label `None`; no `*Exit playbook*` in output
- unknown strategy → non-empty fallback, no crash
- direct/other families → no exit guidance

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. Config-driven label; off by default
2. Rendered only for attention when enabled
3. No trade execution path introduced
4. Mandatory Python gates pass

## 10) Deliverables

- alert_payload/model/formatter changes; focused tests
- Chat: sample attention message with/without guidance

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Exit guidance label | `alert_payload.py` | pytest + rg | strategy tuning → future soak |
| Payload + render | `pump_alert_models.py`/`message_formatter.py` | pytest | — |
| No trading | — | rg (no `TradeIntent`) | — |

## 12) Mandatory Claim Verification Gate

Re-open `attention_exit_guidance_label`, the payload field, and the formatter section before editing. Confirm guidance is scoped to attention and gated by `attention_exit_guidance_enabled`. If any path creates or implies automated execution, stop and record it. Update `03_discrepancy_log.md` on drift.
