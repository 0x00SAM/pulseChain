# Telegram Feedback and Pump Taxonomy Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12`
- **Task Type:** `series_overview`
- **Priority:** P0 (governance)
- **Depends on:** `11*` series accepted (verifiers `42`/`43` or explicit blockers recorded); `10d`/`10g` context for lineage and formatter seams
- **Authoritative inputs:** `Resources/audits/Telegram_chat_feedbacks.txt`; owner locked decisions (2026-07-04)
- **Allowed production change:** none in this overview

## Objective and Business Context

Live Telegram feedback (2026-07-04) shows rugs from ungated EVM/TON young-launchpad presets, Meteora DBC/DYN2 direct launches reaching Argus Primary, duplicate analyzer alerts, missing Pump coin-type/creator context, wrong curve progress, and confusing operator copy (`Action Surface`, evidence hashes). This wave lands **P0 venue/chain gating and analyzer dedupe** plus **P1 Pump taxonomy, holder quality, formatter cleanup, and curve/link UX**, with optional gainer-pagination spike.

This series **does not reopen** `11a`–`11i` delivery-unblock or true-copycat semantics. It extends them with operator-facing quality and ScopeDex→Argus pre-enqueue gates.

## Owner Rules (locked — do not re-ask)

| Decision | Value |
| --- | --- |
| Analyzer lane | `enrich_only` — enqueue analyzer only when material sections added beyond primary |
| ETH / Base / TON presets | `disable_presets` — turn off young-launchpad / generic gainer presets (no trusted bonding-curve lane) |
| BSC discovery | `fourmeme_only` — enable `bsc_fourmeme_gainers_m5`; disable generic BSC gainer presets |
| Action Surface label | Rename to DexScreener market-scan style (not “Argus/RAVN social response”) |
| Gainer pagination | `spike_first` — prove WS/page traversal before production preset changes |
| Pump coin type display | `composed_single_line` — e.g. `Mayhem · Cashback` |
| Direct creator enrich timing | `material_update` follow-up — never block primary enqueue |
| Non-default badges | `always_all` — list every non-default dimension explicitly |
| Verifier | `12f` after `12a`–`12e` subset complete |

## Investigation Findings Matrix

| Finding id | Evidence summary | Severity | Owner |
| --- | --- | --- | --- |
| TG-F01 | Meteora DBC/DYN2 and PancakeSwap direct launches reach Primary | P0 | `12a` |
| TG-F02 | ETH/Base Young Launchpad alerts without bonding-curve protocol | P0 | `12a` |
| TG-F03 | BSC non-four.meme gainers (PancakeSwap direct) | P0 | `12a` |
| TG-F04 | Duplicate Pump/Scope analyzer = primary clone | P0 | `12b` |
| TG-F05 | Mayhem/cashback decoded but not in Telegram | P1 | `12c` |
| TG-F06 | Creator info unknown; profile API totals missing | P1 | `12c` |
| TG-F07 | Holders/concentration skew (LP/contracts counted) | P1 | `12d` (**accepted** — wallet-adjusted concentration) |
| TG-F08 | Action Surface, evidence hashes, internal refs in body | P1 | `12d` (**accepted** — market-scan copy, hash stripping) |
| TG-F09 | Curve progress 9765% / Pump link UX | P1 | `12e` |
| TG-F10 | Gainer latency; possible page-1-only WS bias | P1 spike | `12e` |

## Generated File List

| File | Type | Purpose |
| --- | --- | --- |
| `12_telegram_feedback_and_pump_taxonomy_overview.md` | overview | Series control plane |
| `12a_p0_venue_chain_gating_blocked_dex_and_presets.md` | implementation | Blocked dex on ScopeDex→Argus; preset disable; BSC fourmeme |
| `12b_p0_analyzer_enrich_only_dedupe.md` | implementation | Analyzer only when material sections added |
| `12c_p1_pump_coin_type_creator_snapshot_and_badges.md` | implementation | PumpCoinTypeSnapshot, composed label, creator material update |
| `12d_p1_holder_concentration_and_operator_message_cleanup.md` | implementation | Holder quality, Action Surface rename, hash stripping |
| `12e_p1_curve_progress_pump_link_ux_gainer_pagination_spike.md` | implementation + spike | Curve progress, Pump link UX; optional pagination spike |
| `12f_post_task_verification_12a_12e_telegram_pump_gate.md` | verification | Bundle gate modeled on pack `42`/`43` |

## Parallel Tracks

| Track | Prompts | Theme |
| --- | --- | --- |
| A | `12a`, `12b` | P0 gates and analyzer dedupe (may run in parallel after overview) |
| B | `12c` | Pump taxonomy + creator (depends on `11i` material-update pattern) |
| C | `12d`, `12e` | Operator copy + market metrics (formatter-heavy; coordinate with `12c`) |

**Do not trade off:** P0 blocked-dex/ preset work vs analyzer dedupe — both must land before claiming Telegram quality fixed.

## Strict Execution Order

| Order | Prompt | Priority | Depends on | Stop condition |
| --- | --- | --- | --- | --- |
| 1 | `12a` | P0 | overview | Meteora DBC still reaches Primary |
| 2 | `12b` | P0 | overview (parallel with `12a` OK) | Duplicate analyzer still fires |
| 3 | `12c` | P1 | `11i` accepted; `12b` if Pump analyzer shares dedupe seam | Coin type still absent on alerts |
| 4 | `12d` | P1 | `12a` for holder gate context | LP still counted as top holder |
| 5 | `12e` | P1 | `12c` for Pump link lines | Curve progress still >100% without documented semantics |
| 6 | `12f` | P1 | completed `12a`–`12e` subset | Run AGENTS.md verification gate |

## Authority Order

1. Owner locked decisions in this overview
2. `Resources/audits/Telegram_chat_feedbacks.txt`
3. Live code, config, tests
4. `11_alert_decoupling_and_true_copycat_overview.md` (non-regression)
5. Child prompts `12a`–`12f`
6. `reference pattern` external repos

## Codebase Anchors

- `AGENTS.md`, `Resources/prompts/prompt_structure.md`
- `config/scopedex/presets.yaml`, `config/config.yaml` (`scopedex.copycat_meta.blocked_dex_ids`)
- `src/degenscope_v2/scopedex/worker.py`, `lineage.py`, `social/argus_ravn_response.py`
- `src/degenscope_v2/pumpfun/parser.py`, `worker.py`, `alert_payload.py`
- `src/degenscope_v2/alerting/message_formatter.py`
- `playground/tests/pump_coin_type_fixture_spike.py` (optional bounded probe for `12c`)

## Blocking Conditions

- Claiming PASS while ETH/Base/TON young-launchpad presets remain enabled
- Blocked dex applied only to meta cluster, not ScopeDex→Argus Primary
- Analyzer fires without added material sections
- Forensic markdown written under `playground/out/`

## Mandatory Claim Verification Gate

Before starting any child prompt, re-open preset enable flags, `blocked_dex_ids` consumers, and Telegram samples in `Telegram_chat_feedbacks.txt`. Confirm which gaps remain on the live branch. Record drift in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` when `10d` BSC policy text conflicts with owner `fourmeme_only` decision.
