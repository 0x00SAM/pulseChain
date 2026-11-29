# Alert Decoupling and True Copycat Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11`
- **Prompt type:** soak-evidence remediation series control plane
- **Priority:** P0 (governance; blocks treating Telegram silence as healthy)
- **Depends on:** prompts `00`–`10i` context; forensic alert-coupling audit (chat, 2026-07-04)
- **Primary output:** governed execution order and owner map for `11a`–`11h`
- **Allowed production change:** none in this overview; prompt authoring and continuity sync only

## Objective and Business Context

Live soaks after clean restart showed **zero** `SCOPE_ALERT` / `PUMP_*` Telegram delivery while ScopeDex and Pump pipelines still planned alerts. Root cause: **over-coupling** of Argus “copycat” labeling (young pair age → `copycat_deprioritized`) with Telegram suppress gates in ScopeDex and Pump workers, plus Pump `trigger_kind=no_op` voiding the accepted `10c` viewer≥6 gate.

This wave **supersedes** the broad `08d` assumption that “per-copycat Telegram remains suppressed.” Owner rules below are authoritative for `11*`.

## Owner Rules (authoritative)

1. **Copycat is not “young token” or “deprioritized gainer.”**
2. **True copycat only when:** an earlier **runner** did very well (default ≥500% gain, configurable), **then** new tokens with **similar ticker and/or name** appear — **≥5** related members for a copycat/meta cluster to make sense.
3. **OG:** an **old** token pumps with ticker and/or name **similar to that runner** (not “any token older than 7d”).
4. **5m DexScreener/ScopeDex gainers must not** be classified as copycat solely because they are young.
5. **Meta evaluation runs in parallel/background** — must **not** suppress individual alerts via wrong copycat labels.
6. **Young launchpad individual alerts must fire** when entry (and later exit) gates pass.
7. **Even true copycats** may Telegram-fire if entry gates pass; always record for meta evaluation/surfacing.

## Investigation Findings Matrix

| Finding id | Evidence summary | Severity | Owner |
|---|---|---|---|
| COUPLE-F01 | `copycat_suppressed` blocks light+analyzer enqueue in `scopedex/worker.py` and `pumpfun/worker.py` | P0 | `11a` |
| COUPLE-F02 | Argus ranks young pairs as `copycat` via `og_age_too_young`; sets `unknown_reason=copycat_deprioritized` for all non-OG | P0 | `11b` |
| COUPLE-F03 | Complete Pump flow windows (hundreds) never enqueue: policies `unknown` → `no_op` → no `light_alert` | P0 | `11c` |
| COUPLE-F04 | Viewer≥6 gate dead: only runs inside `light_alert and not copycat_suppressed` | P0 | `11d` |
| COUPLE-F05 | Operator copy maps non-OG to “Deprioritized”; no `product_label` | P1 | `11e` |
| COUPLE-F06 | Meta pending registered under age-copycat semantics; Confirm without runner | P1 | `11f` |
| COUPLE-F07 | Meta register only on suppress path; OG age alone | P1 | `11g` |
| COUPLE-F08 | Legacy pending rows / 08d wording still imply suppress coupling | P1 | `11h` |

Soak snapshot (illustrative, refresh live): primary plans all `copycat_deprioritized`+`og_age_too_young`; `SCOPE_ALERT`/`PUMP_*` = 0; only rare `SCOPE_OG_*` delivered; attention viewer≥6 and complete direct windows present but not queued.

## Codebase Anchors

- `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/pumpfun/worker.py`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py`, `copycat_meta_worker.py`
- `src/degenscope_v2/pumpfun/alert_payload.py`, `signals.py`
- `src/degenscope_v2/alerting/message_formatter.py`, `scope_models.py`
- `config/config.yaml` (`scopedex.copycat_meta`, Argus budgets)
- `Resources/prompts/production_integrity_remediation/08c_*.md`, `08d_*.md`, `10c_*.md`
- `AGENTS.md`, `Resources/prompts/prompt_structure.md`

## Implementation file scope (owner override)

Child prompts list **primary anchors**. Implementers may touch **any additional production file** required for a robust, production-grade fix (decision traces, policies, flow models, config, sibling seams). Listed paths are not hard ceilings. Prefer the smallest correct surface, but do not leave inconsistent decision/delivery layers to honor a file list.

## Scope Contract

### In Scope

- Govern `11a`–`11i` and verifiers `42` / `43`
- Encode owner rules and stop conditions
- Supersede 08d per-token suppress coupling for wrong copycat labels

### Out of Scope

- Runtime implementation in this overview
- Reopening Bags baseline or Gecko primary claims
- Enabling trading from alerts

### Non-Goals

- Do not regress mcap quality gates, blocked dex IDs, launchpad lineage, incomplete-flow suppress, or Argus budgets
- Do not treat chain/route as meta theme

## Authority Order

1. Owner rules in this overview
2. Live code, tests, config, soak DB/logs
3. PRD/TDD as amended
4. Prior remediation prompts (`08d` suppress wording **superseded** for delivery)
5. External projects as reference only

## Strict Execution Order

| Order | Prompt | Priority | Depends on | Stop condition |
|---|---|---|---|---|
| 11 | This overview | governance | `00`–`10i` context | Owner rules and order acknowledged |
| 11a | `11a_remove_copycat_telegram_suppress_gate.md` | P0 | 11 | Telegram enqueue no longer gated by `is_copycat_deprioritized` |
| 11b | `11b_stop_young_age_as_copycat_label.md` | P0 | 11a | Young age does not set copycat / `copycat_deprioritized` |
| 11c | `11c_pump_direct_launch_without_argus_noop.md` | P0 | 11b | Complete flow can enqueue `PUMP_DIRECT_LAUNCH` without Argus `no_op` |
| 11d | `11d_pump_attention_viewer_gate_first_class.md` | P0 | 11c | Viewer≥6 or qualify enqueues `PUMP_ATTENTION` without `no_op` short-circuit; emit `quality_completed_launches` |
| 42 | `modern_degenscope_prompt_pack/42_post_task_verification_11a_11d_delivery_unblock_gate.md` | P1 | 11a–11d | Bundle accepted or blockers recorded |
| 11e | `11e_product_label_taxonomy_and_operator_copy.md` | P1 | 42 | `product_label` on plans; operator copy not blanket Deprioritized; compact USD + human age; Telegram `*Links*`; creator/history lines when facts present |
| 11f | `11f_true_copycat_runner_and_related_cluster.md` | P1 | 11e | True copycat = runner + ≥5 related; Confirm runner-linked only |
| 11g | `11g_og_runner_related_and_parallel_meta_registration.md` | P1 | 11f | Parallel meta register; OG maturity + optional runner link |
| 11h | `11h_legacy_pending_fade_and_docs_errata.md` | P1 | 11g | Legacy pending faded; discrepancy/runbook/08d errata |
| 11i | `11i_pump_creator_history_enrich_and_calibrated_gates.md` | P1 | 11h | Async creator enrich after direct (non-blocking); calibrated creator gates (config + soak) |
| 43 | `modern_degenscope_prompt_pack/43_post_task_verification_11e_11h_taxonomy_meta_gate.md` | P1 | 11e–11i | Bundle accepted or blockers recorded |

## Delivery Rules Matrix (target)

| Label | Individual Telegram | Meta register | Meta Confirm |
|---|---|---|---|
| `young_launchpad` / primary | Yes if materiality + budgets | Yes (theme watch) | Only if later true_copycat |
| `pump_attention` | Yes if viewer≥6 or qualify | Yes | Same |
| `pump_direct` | Yes if complete flow + materiality | Yes | Same |
| `true_copycat` | Yes if entry gates pass | Yes | Confirm when ≥5 + thresholds |
| `og_runner_related` | Yes via OG lane | Optional | N/A |

Meta registration and Telegram delivery are **independent**.

## Do-Not-Regress Checklist

- Meta Confirm/Exit mechanics and outcome tracking
- Mcap quality + blocked dex IDs + name/ticker relatedness (not chain themes)
- Primary materiality gate and launchpad lineage
- Pump incomplete-flow suppress
- Argus per-lane budgets and duplicate windows
- Shadow-mode / no trading enablement from alerts

## Required creator/history work (owned — not optional)

| Item | Owner prompt | Stop condition |
|---|---|---|
| Emit `quality_completed_launches` on attention sampler | `11d` | Feature present for `quality_confirmed` |
| Operator-facing creator/history lines when facts present | `11e` | Telegram/payload shows launch/completed counts or explicit unknown |
| Async creator enrich after `PUMP_DIRECT_LAUNCH` (non-blocking material update) | `11i` | Primary enqueue never waits on creator API; enrich persisted + surfaced |
| Calibrated creator gates (past launches / non-migrated patterns) | `11i` | Config-backed gates; soak posture documented; no PumpTires thresholds |

## Residual Follow-Up (out of 11a–11i)

- Full direct-policy richness (`buyer_funder_cluster_ratio`, reserve/curve deltas) when evidence exists
- Budget rebase after alert volume returns
- Broader Launch Entity Graph (funder/cohort features beyond creator launch-history)

## Blocking Conditions

Block when live code still suppresses Telegram solely via `is_copycat_deprioritized` or age-only copycat labels; when complete Pump flows or viewer≥6 never enqueue; when Confirm fires without runner linkage; when continuity docs still mandate 08d suppress coupling.

## Mandatory Claim Verification Gate

Before marking any `11*` prompt complete, re-open this overview, the child prompt, and live files. State that owner rules, implementation, tests/gates, and discrepancy updates were verified against repository state.
