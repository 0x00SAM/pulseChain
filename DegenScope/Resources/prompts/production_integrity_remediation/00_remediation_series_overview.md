# Production Integrity Remediation Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_00`
- **Prompt type:** post-audit remediation series control plane
- **Authoritative audit:** `Resources/audits/audit_report.md`
- **Baseline accepted as production foundation:** `2bfa1cf6a2dc0c4054020179937c976e015f2fce`
- **Execution mode:** implementation prompts, strict order, evidence-first
- **Production default:** no remote production deploy, no unbounded trading, no
  external reference repo as runtime dependency

## Objective and Business Context

Turn the production-integrity audit into a sequence of implementation-ready
task prompts. The series must preserve the accepted Bags baseline while closing
post-baseline gaps in Pump.fun, ScopeDex decision fan-in, ScopeSocial outbound
search, ScopeWallet internal evidence, Argus/RAVN social-market response,
Redis/SQLite hot-path optimization, local soak evidence, lifecycle operations,
and Python import/style alignment.

This bundle is not a replacement for the canonical prompt pack. It is a
post-audit remediation wrapper that consumes the pack, the PRD/TDD, the audit
report, and current branch reality. Completed remediation prompts may update the
existing prompt pack, `03_discrepancy_log.md`, and
`post_task_verification_runbook.md` only when implementation reality changes or
when wording would otherwise cause a future agent to rediscover a closed audit
context.

## Codebase Anchors

- `Resources/audits/audit_report.md` - accepted production-integrity findings
  and remediation stubs.
- `Resources/prompts/production_integrity_audit.md` - original audit structure
  and claim-verification standard.
- `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
  - product-DNA preflight map for Argus/RAVN, Redis/SQLite, ScopeDex,
  TwitterFetcher, Gecko, ScopeForge/ScopeLab, and Bags-baseline context.
- `Tracked_Resources/modern_degenscope_prd.md` and
  `Tracked_Resources/modern_degenscope_technical_design.md` - product and
  architecture authorities, including amendments.
- `Resources/prompts/modern_degenscope_prompt_pack/` - canonical prompt-pack
  sequence, validated anchors, discrepancy log, and verification runbook.
- `AGENTS.md`, `pyproject.toml`, and `.cursor/rules/project-rules-and-memories.md`
  - repository style, execution, evidence, and spike boundaries.
- `External_Projects_to_Reference/` - reference-only source material.

## Scope Contract

### In Scope

- Create and govern the production-integrity remediation prompt bundle.
- Map each actionable audit finding and `REM-*` stub to one prompt owner.
- Add product-DNA depth prompts only where the gap map proves end-to-end
  coverage is still missing.
- Sync bounded prompt-pack/runbook/discrepancy context so later agents do not
  rediscover closed baseline or false-positive context.

### Out of Scope

- Runtime implementation fixes.
- Remote production deployment, pushing, or trading.
- Rewriting accepted historical artifacts to hide earlier uncertainty.
- Treating any external reference project as a runtime dependency.

### Non-Goals

- Do not reopen Gecko as a remediation target unless product scope changes.
- Do not rewrite accepted Bags baseline behavior.
- Do not duplicate foundations already verified by the prompt pack or saved
  artifacts.

## Authority Order

1. `Resources/audits/audit_report.md` for the accepted production-integrity
   finding set and remediation backlog.
2. `Tracked_Resources/modern_degenscope_prd.md` as amended by
   `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md` and
   `Tracked_Resources/modern_degenscope_prd_profitability_and_runner_capture_amendment.md`.
3. `Tracked_Resources/modern_degenscope_technical_design.md` as amended by the
   Pump and profitability technical companions.
4. `Resources/prompts/modern_degenscope_prompt_pack/01_prompt_series_overview.md`,
   `02_validated_anchor_inventory.md`, `03_discrepancy_log.md`, and
   `post_task_verification_runbook.md`.
5. `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
   for the accepted PRD/TDD-to-prompt-pack product-DNA gap map that prevents
   Argus/RAVN, ScopeDex, TwitterFetcher, Redis, SQLite, Gecko, and ScopeForge
   false positives.
6. Live repository code, tests, configuration, and saved artifacts.
7. External projects under `External_Projects_to_Reference/` as reference
   material only, never runtime dependencies.

When these sources conflict, prefer live code plus accepted discrepancy-log
resolution over stale prompt text. Record new contradictions before widening a
task.

## Accepted Baseline and Closed False Positives

- Bags behavior before and at
  `2bfa1cf6a2dc0c4054020179937c976e015f2fce` is accepted as the Bags-first
  production foundation. Do not classify Bags social-tier scoring, Bags direct
  trading, Bags DBC assumptions, or Bags operator controls as defects unless a
  new explicit Bags policy prompt asks for that change.
- Pump.fun, ScopeDex, TwitterFetcher, ScopeWallet, ScopeForge, ScopeLab, and
  route-aware fan-in are post-baseline work. They must not inherit Bags-only
  assumptions silently.
- `F-04` is closed as a false positive. GeckoTerminal remains auxiliary
  enrichment/fallback while ScopeDex/DexScreener remains the primary Tier 2
  market/on-chain source. This series creates no Gecko remediation prompt.
- Cielo and PulseChads are benchmark references for signal shape only. They are
  not runtime clients, provider adapters, direct dependencies, or credential
  sources in this series.
- PumpTires is a reference for alert-class vocabulary and creator-history
  workflow ideas only. Do not copy thresholds, runtime architecture, config, or
  trading posture from it.
- Argus/RAVN are product-DNA benchmarks. Existing ScopeDex gainers, ScopeDex
  snapshots/requalification, TwitterFetcher normalization, narrative clustering,
  ScopeForge/ScopeLab, ProviderBudget, and SQLite soak evidence must be consumed
  as partial implementation truth rather than rediscovered as absent features.

## Behavior Contract

1. Every actionable audit finding has one remediation prompt owner.
2. `F-04` remains closed as a false positive with GeckoTerminal auxiliary.
3. Product-DNA gaps are tracked separately as `PD-ARGUS-RAVN` and `PD-HOTPATH`
   and must not erase existing partial implementation truth.
4. Cielo/PulseChads and external projects remain benchmark/reference material
   only.
5. Each implementation prompt must end with evidence, changed files, skipped
   checks, discrepancy updates, sibling scan, residual risk, and stop condition.
6. Prompt 06 blocks final closure when evidence or owner/stop-condition coverage
   is missing.

## Product-DNA Gap IDs

The audit finding IDs remain the authoritative production-integrity backlog.
The gap map adds two depth IDs that close product-DNA coverage not fully captured
by the original audit:

| Gap id | Owner prompt | Meaning |
|---|---|---|
| `PD-ARGUS-RAVN` | `03a_argus_ravn_social_market_response_and_alert_latency.md` | End-to-end Argus/RAVN social-market response from movement/direct launch to recent Twitter search, OG/copycat ranking, light/heavy Telegram delivery, and replayable decisions. |
| `PD-HOTPATH` | `04a_redis_sqlite_hot_path_optimization_from_soak.md` | Measured Redis/SQLite hot-path optimization that preserves SQLite authority and optional Redis semantics before the final local soak. |

## Implementation Rules

- Execute prompts in the strict order below.
- Do not mark a prompt complete until its mandatory claim-verification gate has
  been satisfied against live files and artifacts.
- Keep source changes inside the owning prompt's scope. Prompt-only sync may
  update this bundle, the prompt pack, discrepancy log, and runbook when needed
  for continuity.
- Save sanitized evidence under `playground/out/<prompt_slug>/`; never include
  secret values.
- Use DegenScope-owned tests, spikes, scripts, and configuration. External
  projects may inform patterns only after the relevant files are inspected.

## Finding Map and Strict Execution Order

Run the remediation prompts in this order. Do not start a later prompt until the
previous prompt's evidence, stop condition, and discrepancy updates are complete
or explicitly blocked.

| Order | Prompt | Findings / REMs | Required stop condition |
|---|---|---|---|
| 00 | This overview | audit map and rules | Every actionable finding maps to exactly one owner; Gecko is closed without a remediation prompt. |
| 01 | `01_source_taxonomy_and_route_aware_decision_fanin.md` | `F-01`, `F-10`, `REM-01`, `REM-09` | Runtime source-family taxonomy and decision traces exist; Bags baseline remains unchanged; every source route produces an allowed output type or explicit no-op. |
| 02 | `02_pumpfun_launch_attention_and_manual_trade_closure.md` | `F-02`, `F-03`, `F-07`, `REM-02`, `REM-03`, `REM-06` | Pump direct and Pump attention paths have Pump-specific enrichment/risk/scoring/delivery; low-stake Pump buy and sell proof is saved or a hard credential/environment blocker is recorded. |
| 02b | `02b_external_source_boundary_normalization_and_aggregator_fallback.md` | boundary follow-up from prompt 02 | Live external-source shapes are normalized at the adapter boundary and manual Solana trading can fall back to the aggregator route when Pump/Bags-specific routing is not appropriate. |
| 03 | `03_scopesocial_search_and_scopewallet_internal_evidence.md` | `F-05`, `F-06`, `REM-04`, `REM-05` | TwitterFetcher outbound search/recheck and ScopeWallet internal evidence routing are wired, unknown-safe, and source-owned; no Cielo/PulseChads runtime client exists. |
| 03a | `03a_argus_ravn_social_market_response_and_alert_latency.md` | `PD-ARGUS-RAVN`; depth extension for `F-01`, `F-06`, `F-10`, `REM-01`, `REM-05`, `REM-09` | ScopeDex/launch movement triggers bounded recent Twitter search, OG/copycat ranking, light/heavy Telegram delivery, and no execution bypass. |
| 04a | `04a_redis_sqlite_hot_path_optimization_from_soak.md` | `PD-HOTPATH`; storage/latency depth extension | Corrected SQLite soak is consumed; any Redis/SQLite optimization is measured, bounded, replay-safe, and preserves SQLite authority. |
| 04 | `04_local_soak_deploy_and_lifecycle_ops.md` | `F-08`, `F-09`, `REM-07`, `REM-08` | Old local logs are deleted, cache is cleared, local development deploy soaks for 15 minutes after 04a, artifacts are saved, observed blockers are fixed or logged, and deploy/stop scripts gain production controls without remote deployment. |
| 05 | `05_python_style_and_import_contract_cleanup.md` | `F-11`, `REM-10` | Relative package re-export/import debt is removed or narrowly documented; `mypy`, `black --check`, and `ruff` outcomes are recorded. |
| 06 | `06_final_remediation_verification_and_audit_closure.md` | all non-PASS findings | Full audit closure is rerun; `Resources/audits/audit_report.md` verdicts, prompt-pack sync, artifact review, and all owner/stop-condition evidence are complete. |

## Soak Evidence Extension (07–09)

A Jul 2, 2026 local soak (~13:39–16:04+ UTC) exposed production-blocking gaps
after prompts `01`–`06` foundations: automated exit failure on runner semantic
duplicates, Bags API 401 forcing Jupiter fallback, alert-worker FIFO starvation,
and alert diversity collapse to `SOCIAL_LEAD_SIGNAL` only. Prompts `07`–`09`
extend this bundle with soak-specific owners. They do not replace audit finding
IDs or reopen closed false positives.

Governance owner: `07_local_soak_remediation_overview.md`

**Do not resume live auto-trading until P0 prompts `07a`–`07d` meet stop
conditions or record a hard environment blocker with cause.**

| Order | Prompt | Soak IDs | Priority | Depends on | Required stop condition |
|---|---|---|---|---|---|
| 07 | `07_local_soak_remediation_overview.md` | SOAK-F01–F16 map | governance | prompts `00`–`06` context | Findings matrix and execution order acknowledged |
| 07a | `07a_coordinator_runner_definition_idempotency_and_automated_exit_closure.md` | SOAK-F01, F02, F16 | P0 | 07 | Insider exit not blocked by `semantic_uq`; regression proof saved |
| 07b | `07b_bags_bearer_restoration_and_primary_route_quote_integrity.md` | SOAK-F03, F16 | P0 | 07 | Bags quote path verified or hard config blocker documented |
| 07c | `07c_alert_delivery_priority_lanes_for_execution_and_position_events.md` | SOAK-F04, F05 | P0 | 07; 07a recommended | `TRADE_DECISION` delivers under backlog; lag metric exposed |
| 07d | `07d_alert_worker_failure_forensics_and_backlog_health_contract.md` | SOAK-F05, F06 | P0 | 07 | Dead-letter root cause diagnosable; backlog health contract defined |
| 08a | `08a_scopedex_candidate_validation_and_pre_enrich_gating.md` | SOAK-F07, F12 | P1 | 07 | ScopeDex enrich error storm reduced; invalid candidates gated early |
| 08b | `08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md` | SOAK-F05, F08 | P1 | 07c, 07d, 08a | Argus family delivery or documented bounded gate |
| 08c | `08c_pump_bounded_delivery_social_lane_and_auxiliary_alert_activation.md` | SOAK-F09, F10, F15 | P1 | 07d | Pump/fee/social matrix verified or config-blocked with reason |
| 09a | `09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md` | SOAK-F11, F12 | P2 | 08b recommended | Hot-path metric improved or evidence-backed deferral |
| 09b | `09b_soak_operator_visibility_manual_trade_messaging_and_exit_block_alerts.md` | SOAK-F13, F14 | P2 | 07a, 07c recommended | Operator messaging and soak artifact template extended |

Crosswalk to product-DNA gaps:

| Gap | Soak extension |
|---|---|
| `PD-ARGUS-RAVN` (`03a`) | `08b` delivery under soak load |
| `PD-HOTPATH` (`04a`) | `09a` Jul 2 measured pressure |
| Runner truth ledger (`10b` pack) | `07a` coordinator idempotency parity |
| Local soak ops (`04`) | `09b` artifact contract extension |

## Alert Decoupling Extension (11*)

A post-`10i` soak (2026-07-04) showed **zero** `SCOPE_ALERT` / `PUMP_*` Telegram
delivery while pipelines still planned alerts. Root cause: over-coupling of Argus
age-based “copycat” labels with Telegram suppress gates, plus Pump `no_op`
voiding the accepted `10c` viewer gate. Owner rules in
`11_alert_decoupling_and_true_copycat_overview.md` are authoritative for `11*`
and **supersede** the `08d` assumption that per-copycat Telegram remains
suppressed for wrong (age-only) copycat labels.

Governance owner: `11_alert_decoupling_and_true_copycat_overview.md`

Cluster verifiers: `42` (`11a`–`11d` delivery unblock), `43` (`11e`–`11i`
taxonomy / true copycat / parallel meta / legacy fade / creator history). Do
**not** renumber `10*` prompts.

| Order | Prompt | Findings | Priority | Depends on | Required stop condition |
|---|---|---|---|---|---|
| 11 | `11_alert_decoupling_and_true_copycat_overview.md` | COUPLE-F01–F08 map | governance | `00`–`10i` context | Owner rules and order acknowledged |
| 11a | `11a_remove_copycat_telegram_suppress_gate.md` | COUPLE-F01 | P0 | 11 | Telegram enqueue not gated by `is_copycat_deprioritized` |
| 11b | `11b_stop_young_age_as_copycat_label.md` | COUPLE-F02 | P0 | 11a | Young age does not set copycat / `copycat_deprioritized` |
| 11c | `11c_pump_direct_launch_without_argus_noop.md` | COUPLE-F03 | P0 | 11b | Complete flow can enqueue `PUMP_DIRECT_LAUNCH` without Argus `no_op` |
| 11d | `11d_pump_attention_viewer_gate_first_class.md` | COUPLE-F04 | P0 | 11c | Viewer≥6 / qualify enqueues attention without `no_op` short-circuit; emit `quality_completed_launches` |
| 42 | `modern_degenscope_prompt_pack/42_post_task_verification_11a_11d_delivery_unblock_gate.md` | 11a–11d | P1 | 11a–11d | Bundle accepted or blockers recorded |
| 11e | `11e_product_label_taxonomy_and_operator_copy.md` | COUPLE-F05 | P1 | 42 | `product_label` on plans; no blanket Deprioritized; creator/history lines when facts present |
| 11f | `11f_true_copycat_runner_and_related_cluster.md` | COUPLE-F06 | P1 | 11e | True copycat = runner + ≥5 related; Confirm runner-linked only |
| 11g | `11g_og_runner_related_and_parallel_meta_registration.md` | COUPLE-F07 | P1 | 11f | Parallel meta register; OG maturity + optional runner link |
| 11h | `11h_legacy_pending_fade_and_docs_errata.md` | COUPLE-F08 | P1 | 11g | Legacy pending faded; discrepancy/runbook/08d errata |
| 11i | `11i_pump_creator_history_enrich_and_calibrated_gates.md` | creator/history | P1 | 11h | Async creator enrich after direct; calibrated creator gates |
| 43 | `modern_degenscope_prompt_pack/43_post_task_verification_11e_11h_taxonomy_meta_gate.md` | 11e–11i | P1 | 11e–11i | Bundle accepted or blockers recorded |

## 2026 Social–Market Intelligence Closure (22)

Post-implementation review for the uncommitted 2026 SMI slice (Groq classifier,
F2 narrow, search hydration, leading indicator). Authority:
[`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md),
[`Resources/audits/midtask_steer.md`](../../audits/midtask_steer.md) (filtered),
spikes S1–S9. Orthogonal to ScopeDex WS preset work (`21_*` when authored).

| Order | Prompt | Finding IDs | Priority | Depends on | Required stop condition |
|---|---|---|---|---|---|
| 22 | `22_2026_social_market_intelligence_post_implementation_review_and_closure.md` | SMI-01–SMI-20 | P0/P1 | 2026 architecture audit + preliminary spikes | Closure workstreams A–E complete or explicit blockers; Groq intel stays disabled until S8 PASS |

## 2026 SMI Groq One-Pass Role A/B/C1 (23–24)

Architectural placement fix for F2 false positives: Stage 0 TF author denylist, Role A pre-pair gate, Role B movement homonym, Role C1 catalyst corroboration, retire post-pair F2 v1 SMI and `f2_groq_shadow`. Authority: Phase 2 spike package [`playground/out/groq_prompt_v2/`](../../../playground/out/groq_prompt_v2/), [`.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md`](../../../.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md).

| Order | Prompt | Finding IDs | Priority | Depends on | Required stop condition |
|---|---|---|---|---|---|
| 23 | `23_smi_groq_one_pass_role_abc_implementation.md` | SMI-GROQ-01–16 | P0/P1 | Prompt 22 partial slice + Phase 2 spikes | One-pass landing: Stage 0, Role A/B/C1, F2 reorder, shadow retired; all role flags false in yaml |
| 24 | `24_smi_groq_one_pass_post_implementation_review_and_closure.md` | GROQ-24-01–14, SMI-GROQ-01–16 re-verify | P0/P1 | Prompt 23 landed | Independent audit + gap closure; STRUCTURAL_PASS_STAGING_READY or explicit NO_GO; no prod Groq enable |

## SQLite Lean Review Extension (30)

Post–Prompt 25 gap audit: retention coordinator landed, but local soak DBs can still reach multi-GB and stall `migrate_sqlite.py` (~6 min on ~1.3 GiB observed 2026-07-17). Prompt 30 is **verification-only** (report + backlog); implementation belongs in a follow-up Prompt 31+. **Local soak posture:** `data/degenscope.db` is disposable soak data — schema changes may recommend wipe + clean-slate redeploy; **no soak-preserving data migrations required.** Authority: [`25_sqlite_durable_retention_pruning_and_storage_lifecycle.md`](25_sqlite_durable_retention_pruning_and_storage_lifecycle.md), [`docs/knowledge-base/03-persistence.md`](../../../docs/knowledge-base/03-persistence.md), Twitter-Fetcher SQLite lean patterns (reference-only).

**Crash-recovery (2026-07-17):** a prior agent crushed after a first-pass spike. Resume from the prompt’s **Crash-recovery resume contract** — refine `playground/tests/spike_sqlite_lean_review.py`, fix known scanner defects, re-run artifacts, then deliver the chat Lean Review Report. Do not restart from a blank slate or mutate Prompt 25 audit outputs.

| Order | Prompt | Finding IDs | Priority | Depends on | Required stop condition |
|---|---|---|---|---|---|
| 30 | `30_sqlite_schema_retention_lean_review_and_change_report.md` | LEAN-01–LEAN-10; `LEAN-MIGRATE-2026-07-17` | P0 | Prompt 25 landed; live `data/degenscope.db` or quiesced backup | Crash-recovery spike defects fixed; artifact quality gates pass; chat Lean Review Report + `playground/out/sqlite_lean_review/`; ≤few-hundred-MB feasibility verdict; wipe-friendly Prompt 31+ backlog; no `src/`/`config/` edits |

## Required Evidence Format

Every implementation prompt must close with:

- changed files;
- behavior delta;
- source-family or subsystem impact;
- command results with exact command strings;
- skipped checks with cause;
- sanitized artifacts under `playground/out/<prompt_slug>/`;
- discrepancy-log, runbook, or downstream prompt-pack updates when reality
  changed;
- sibling scan results;
- non-PASS residuals with owner, risk, confidence, effort, and stop condition;
- mandatory claim-verification statement naming the evidence inspected.

Never include secret values. Cite only credential type, environment variable, or
configuration location.

## Verification Plan

Before finalizing this bundle or any downstream prompt, verify:

```bash
find Resources/prompts/production_integrity_remediation -maxdepth 1 -type f | sort
rg -n "F-01|F-02|F-03|F-04|F-05|F-06|F-07|F-08|F-09|F-10|F-11|REM-01|REM-02|REM-03|REM-04|REM-05|REM-06|REM-07|REM-08|REM-09|REM-10|PD-ARGUS-RAVN|PD-HOTPATH" Resources/prompts/production_integrity_remediation Resources/audits/audit_report.md playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md
rg -n "Cielo|PulseChads" Resources/prompts/production_integrity_remediation
git diff --check
```

For implementation prompts that change Python source, also run the mandatory
repo gates from `AGENTS.md`: `poetry run mypy src/`,
`poetry run black src/ --check`, and `poetry run ruff check src/`.

## Traceability Map

### Original Requirement Verification Checklist

| Original requirement | Prompt-series treatment | Verification target |
|---|---|---|
| Create new remediation bundle under `Resources/prompts/production_integrity_remediation/` | This file defines the bundle and order. | `find Resources/prompts/production_integrity_remediation -type f`. |
| Turn every actionable audit finding into task prompts | Finding map assigns `F-01` through `F-11`, with `F-04` closed false positive. | `rg -n "F-01|F-11|REM-10" Resources/prompts/production_integrity_remediation`. |
| Preserve accepted Bags baseline | Every prompt states Bags baseline is preserved unless explicit Bags policy changes are requested. | Prompt 01, 02, and 06 claim gates. |
| Close Gecko false positive with no remediation prompt | `F-04` is marked closed and auxiliary. | No Gecko-owned remediation prompt exists; prompt 06 checks no primary-Gecko claim was introduced. |
| Cielo/PulseChads benchmark only | Overview and prompt 03 forbid runtime clients/providers. | `rg -n "Cielo|PulseChads" Resources/prompts/production_integrity_remediation`. |
| Runtime-enforced source taxonomy | Prompt 01 requires code-level source-family enforcement and decision traces. | Focused tests plus source taxonomy artifact. |
| Pump-specific launch/attention/manual trade closure | Prompt 02 requires Pump-specific logic and low-stake buy/sell proof. | Pump artifacts under `playground/out/pumpfun_launch_attention_manual_trade/`. |
| Twitter outbound search and ScopeWallet internal evidence | Prompt 03 requires query families and internal source hierarchy. | Search/recheck and wallet evidence artifacts. |
| Argus/RAVN social-market product loop | Prompt 03a requires trigger-to-search-to-alert/update wiring and OG/copycat ranking. | Argus/RAVN artifacts under `playground/out/argus_ravn_social_market_response/`. |
| Redis/SQLite hot-path optimization from measured evidence | Prompt 04a requires corrected soak consumption and bounded optimization. | Hot-path artifacts under `playground/out/redis_sqlite_hot_path_optimization/`. |
| Local 15-minute soak and lifecycle ops | Prompt 04 requires log deletion, cache clear, local deploy, soak artifacts, and script hardening. | Local soak output and deploy/stop tests. |
| Python style/import cleanup | Prompt 05 owns `F-11` and `REM-10`. | `mypy`, `black --check`, `ruff`, focused import greps. |
| Final closure and audit report update | Prompt 06 reruns closure and updates audit verdicts. | Updated `Resources/audits/audit_report.md` plus closure matrix. |

## Deliverables

- Remediation prompt bundle under
  `Resources/prompts/production_integrity_remediation/`.
- Product-DNA gap map under
  `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`.
- Bounded prompt-pack/runbook/discrepancy sync entries that preserve Bags,
  Gecko, Cielo/PulseChads, Argus/RAVN, and Redis/SQLite context.
- Final closure prompt that requires updated audit verdicts and evidence.

## Blocking Conditions

Block the series, record the block, and do not invent behavior when:

- an implementation prompt cannot establish its upstream prompt evidence;
- a live credential or `.env` requirement is absent for a prompt that requires
  live proof;
- a reference repo path is missing and the task depends on inspecting it;
- a command cannot run because the local environment is broken;
- a prompt would require Cielo/PulseChads runtime calls;
- a proposed fix would alter accepted Bags behavior without a new explicit Bags
  policy requirement;
- a prompt tries to treat Argus/RAVN, ScopeDex gainers, TwitterFetcher search,
  Redis coordination, SQLite soak posture, Gecko auxiliary scope, or
  ScopeForge/ScopeLab as unknown without first consuming the gap map;
- a remote production deploy or push would be required.

## Mandatory Claim Verification Gate

Before marking any prompt complete, re-open this overview,
`Resources/audits/audit_report.md`, the relevant PRD/TDD sections, and the live
files changed by the prompt. Then state:

> I verified the requirement, implementation, evidence, discrepancy updates, and
> residual gaps against the production-integrity remediation overview and the
> current repository state.
