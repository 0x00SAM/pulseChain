# TASK TITLE: Stop Young Pair Age as Copycat Label

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11b`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `11a_remove_copycat_telegram_suppress_gate.md`
- **Finding coverage:** `COUPLE-F02`
- **Owner Intent / Done-when:** Young / unknown pair age no longer sets Argus label `copycat` or `unknown_reason=copycat_deprioritized`; age remains for OG maturity checks only
- **Allowed production change:** `src/degenscope_v2/social/argus_ravn_response.py`, focused tests, optional operator-copy touch in formatters if required for non-Deprioritized headlines

## 2) Objective and Business Context

Owner rules: 5m ScopeDex gainers and young launchpad tokens must not be classified as copycat solely because young. Current ranking maps `og_age_too_young` / non-OG into `copycat` and sets `unknown_reason=copycat_deprioritized` for all non-OG labels, which oversteps Argus and poisons delivery semantics.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Young → copycat | `rank_argus_ravn_market_candidates` age branch | verified |
| Non-OG → copycat_deprioritized | `_build_light_alert` / `_build_heavy_update` `unknown_reason` | verified |
| Soak: 100% primary plans age-copycat | traces with `og_age_too_young` + `copycat_deprioritized` | soak-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md` owner rules
- `src/degenscope_v2/social/argus_ravn_response.py` — ranking, light/heavy builders, `evaluate_primary_alert_materiality_gate`, OG age helpers
- `tests/test_argus_ravn_social_market_response.py`, `tests/test_argus_og_pump_delivery.py`

## 5) Scope Contract

### In Scope

- Remove young/unknown-age → `copycat` promotion
- Stop setting `unknown_reason="copycat_deprioritized"` for non-true-copycat labels
- Default young material primary candidates to `neutral` or explicit young-launchpad semantics (full `product_label` enum is `11e`; here at minimum do not use copycat)
- Keep real `pairCreatedAt` age for OG maturity checks only

### Out of Scope

- Runner ledger / true copycat (≥5 related) — `11f`
- Telegram suppress gate — owned by `11a`
- Pump trigger wiring — `11c`/`11d`

### Non-Goals

- Do not remove primary materiality gate (m5 + max pair age)
- Do not invent true_copycat without runner evidence

## 6) Behavior Contract

### Change 1: Ranking

- **Current:** non-OG or young age ⇒ label `copycat`
- **Required:** young/unknown age ⇒ `neutral` (or interim non-copycat label); `copycat` only when true-copycat evidence exists (may remain unused until `11f`)
- **Integration:** `rank_argus_ravn_market_candidates`

### Change 2: unknown_reason

- **Current:** `unknown_reason=None if best.label == "og" else "copycat_deprioritized"`
- **Required:** do not set `copycat_deprioritized` unless label is true copycat; young/neutral use null or a non-suppress reason code for traces only

### Change 3: Operator-facing strings

- **Required:** headlines/summaries must not say “Deprioritized” solely for young gainers (align with `11e` if formatter maps labels)

## 7) Implementation Rules

- Follow `AGENTS.md`; keep pair-age measurement from `pairCreatedAt` for OG maturity

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'argus or og_pump or primary_alert or copycat' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: fixture age 1h, m5 strong, low concentration → not `copycat`; `unknown_reason` not `copycat_deprioritized`.

## 9) Acceptance Evidence Contract

1. No age-only path sets copycat / `copycat_deprioritized`
2. OG maturity still uses pair age ≥ configured hours
3. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Young ≠ copycat | ranking | tests | true_copycat in `11f` |

## 11) Mandatory Claim Verification Gate

Re-open `argus_ravn_response.py` and confirm no branch maps `og_age_too_young` alone to copycat delivery semantics.

## 12) Post-task verifier

`42_post_task_verification_11a_11d_delivery_unblock_gate.md` (after `11a`–`11d`).

## 13) Sibling alignment

Owner rules in `11` overview; `11f` owns runner-based true copycat.
