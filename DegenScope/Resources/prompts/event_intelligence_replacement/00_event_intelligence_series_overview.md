# Event-Centric Social Intelligence Replacement — Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_00`
- **Task Type:** `series_overview`
- **Priority:** P0
- **Authoritative inputs:** `.cursor/plans/event_intelligence_core_b73753b0.plan.md`, live branch, and accepted spike artifacts
- **Depends on:** `event_intelligence_replacement_00_authoring`
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-01..09`, `EIR-GATE-01..10`
- **Owner Intent / Done-when:** every plan todo and measurement-dependent claim has one bounded owner, explicit prerequisites, and a machine-checkable stop condition
- **Allowed production change:** none

## Objective and Business Context

Govern the spike-first replacement of F1/F2/F3/reverse orchestration with a typed Event Intelligence Core. The series must preserve Role A fail-closed and Role B movement-only fail-open semantics, add independent Roles S/N, exploit `tweet_detected` without trusting hidden context, merge complete `new_tweet` revisions, keep SQLite authoritative, and prove `p95 webhook_received_at → decision_completed_at <= 2s` before cutover.

The pack is executable by independent agents. A child prompt may rely only on live paths and the prompt/artifact ids named in its metadata.

## Investigation Findings Matrix

| Finding | Evidence status | Plan todo / requirement | Owner prompt |
| --- | --- | --- | --- |
| `EIR-ARCH-01` | repo-verified | Current F1/F2/F3/reverse live under `SocialSubstrateService`; Role A/B semantics must survive replacement | `09`, `11`, `12` |
| `EIR-ARCH-02` | repo-verified | Cross-lane merge exists, but richer loser lane does not re-evaluate forward paths | `04`, `10` |
| `EIR-ARCH-03` | repo-verified (prompt `06` landed) | Typed observations/events/decisions and four outcomes under `degenscope_v2.intelligence` + migration `034` | `06` done; consumers `07`, `09`–`11` |
| `EIR-ARCH-04` | inferred design | Durable abstention, latency, counterfactual, and outcome ledgers do not exist | `07`, `15` |
| `EIR-ARCH-05` | spike-verified (payload_v2) | Role S lean payload + schema + `json_object`; budget envelope HOLD non-blocking | `08a` done (`08a_spike_artifact_reference.md`); implement in `09` |
| `EIR-ARCH-06` | unknown-needs-spike | Local semantic extraction and hybrid retrieval/reranking lift | `08b`, then `09` |
| `EIR-ARCH-07` | unknown-needs-spike | Role N and streaming narrative cluster value | `08c`, then `13a` |
| `EIR-ARCH-08` | unknown-needs-spike | OCR/ASR/media value and scheduling cost | `08d`, then `13c` |
| `EIR-ARCH-09` | repo-verified (16b) + operator consensus (2026-07-13) | Outcome-oriented alert families, author alpha (16b), operator curation integration (17b) — not automated TF mutation | `14`–`17b` |
| `EIR-GATE-01` | repo-verified | Jupiter DCA must abstain; ANSEM contextual token link must pass | `01`, all replay consumers |
| `EIR-GATE-02` | spike-verified | Dual-lane ordering, lag, new-tweet-only accounts, CDN reliability | `04` (handoff `04_spike_artifact_reference.md`) |
| `EIR-GATE-03` | spike-verified | Accepted workload and stage budgets for the two-second SLO | `05` (handoff `05_spike_artifact_reference.md`) |
| `EIR-GATE-04` | spike-verified | Five keys are independent organizations; health/capacity measured under prompt `05` | `05` (handoff `05_spike_artifact_reference.md`) |
| `EIR-GATE-05` | inferred design | Social-first and market-first coordinator must cover active Solana/BSC/TON scope | `11`, `12` |
| `EIR-GATE-06` | unknown-needs-spike | Author posterior priors and ranking lift | `16a`, then `16b` |
| `EIR-GATE-07` | repo-verified (ingress) + operator consensus | TwitterFetcher ingress is upstream curated + launchpad; denylist local; 17a consolidates evidence; 17b operator integration only | `17a`, then `17b` |
| `EIR-GATE-08` | superseded (2026-07-16) | Dual-delivery evaluation mode removed; soak comparison tables dropped on clean-slate | Historical `18`; do not revive without new spike |
| `EIR-GATE-09` | repo-verified (2026-07-16) | EI sole Telegram owner; legacy F1/F2/F3/reverse delivery deleted (no rollback adapters) | `20`, `21` landed; docs/closure `22`, `23` |
| `EIR-GATE-10` | repo discrepancy | Referenced `05_general_verification_and_evidence_contract.md` is absent | `03`, all prompts use documented fallback |
| `EIR-SOAK-MKT-01..04`, `EIR-SOAK-RC-01`, `EIR-SOAK-ING-01`, `EIR-SOAK-CA-01` | soak + repo (2026-07-15) | EI cold market timeout/enrich stacking + reason honesty; launchpad EI intentional absent | `25` (landed); consume `25_spike_artifact_reference.md` |

### Plan Todo Assignment Matrix

| Plan todo | Spike/design owner | Implementation/closure owner |
| --- | --- | --- |
| `replay-baseline` | `01`, `04`, `05` | consumed by all later replay gates |
| `reference-pattern-review` | `02` | bounded patterns consumed by `08b`, `08c`, `13b`, `16a` |
| `event-contracts` | none; repo patterns verified in prompt | `06` |
| `research-ledger` | bounded SQLite spike only if live schema requires it | `07` |
| `interpretation-pipeline` | `08a`, `08b` | `09`, `10` |
| `unified-lifecycle` | provider/latency evidence from `04`, `05` | `11`, `12` |
| `narrative-alerts` | `08c`, `08d` | `13a`, `13b`, `13c`, `14` |
| `alpha-subscriptions` | `16a`, `17a` (evidence consolidation) | `15`, `16b`, `17b` (operator integration — no TF mutation) |
| `cutover-cleanup` | scoreboard evidence from `18`, independent gate `19`; soak market reliability `25` | `20`, `21`, `22`, `23` |

### Coordination soak ownership (prompt 13b series slotting)

| Capability | Owner |
| --- | --- |
| Sync independence/burst/topology/class + Redis + adapters + enrichment bridge | `13b` |
| Media fingerprint → coordination independence | `13c` |
| Outcomes join (`coordination_observation_id`, class, independence) | `15` |
| Cross-launch author cohorts → `independence` posterior | `16a` → `16b` |
| Validation threshold sweeps / `coordination_gate_candidate.json` | `18` |
| Coordination suppression GO/NO_GO | `19` §21 |
| Enable `coordination_suppression_enabled` | `20` |

## Generated File List

| File | Type | Purpose |
| --- | --- | --- |
| `00_event_intelligence_series_overview.md` | overview | Governance and order |
| `01_replay_baseline_spike.md` | spike | Corpus and current baseline |
| `01_spike_artifact_reference.md` | governance | Prompt 01 consumer handoff (artifacts, gates, baseline confusion) |
| `02_reference_pattern_review.md` | spike | Clone/inspect bounded references |
| `03_discrepancy_log.md` | governance | Series authoring/runtime drift |
| `04_twitter_dual_lane_provider_spike.md` | spike | Provider, merge, CDN contract |
| `04_spike_artifact_reference.md` | governance | Prompt 04 consumer handoff (shapes, lag, loser-lane, CDN, HOLD) |
| `05_latency_groq_market_budget_spike.md` | spike | SLO workload and stage budgets |
| `05_spike_artifact_reference.md` | governance | Prompt 05 consumer handoff (budgets, SLO HOLD/redesign PROCEED, residuals) |
| `06_event_contracts_implementation.md` | implementation | Typed contracts and persistence base |
| `07_research_ledger_implementation.md` | implementation | Point-in-time evaluation ledger |
| `08a_groq_role_s_spike.md` | spike | Semantic role contract |
| `08b_entity_retrieval_spike.md` | spike | Extraction/retrieval/reranking |
| `08c_role_n_narrative_spike.md` | spike | Narrative interpretation/clustering |
| `08d_media_evidence_spike.md` | spike | OCR/ASR/media evidence |
| `09_interpretation_pipeline_implementation.md` | implementation | Roles, linker, scorers, aggregator |
| `10_dual_lane_candidate_policy_implementation.md` | implementation | Revision merge and candidate policy |
| `11_unified_event_lifecycle_implementation.md` | implementation | Four-outcome social-first coordinator |
| `12_market_first_bridges_implementation.md` | implementation | ScopeDex/Pump/Bags/Gecko bridge |
| `13a_narrative_alerts_implementation.md` | implementation | Narrative events and Role N |
| `13b_coordination_evidence_implementation.md` | implementation | Independence evidence |
| `13c_media_evidence_implementation.md` | implementation | Async modality evidence |
| `14_alert_contracts_implementation.md` | implementation | Closed alert families and Argus |
| `15_signal_outcomes_implementation.md` | implementation | Outcomes and counterfactual facts |
| `16a_author_alpha_spike.md` | spike | Priors and ranking validation |
| `16b_author_alpha_implementation.md` | implementation | Versioned author snapshots |
| `17a_subscription_policy_spike.md` | spike | Ingress evidence consolidation (no duplicate API probe) |
| `17b_dynamic_subscriptions_implementation.md` | implementation | Author alpha operator integration (audit export + Grok dossier ingest) |
| `18_evaluation_mode_implementation.md` | implementation | Side-by-side score capture |
| `19_cutover_verification.md` | verification | Independent go/no-go gate |
| `20_family_cutover_implementation.md` | implementation | Ordered event-family activation |
| `21_substrate_cleanup_implementation.md` | implementation | Remove obsolete orchestration |
| `22_documentation_alignment.md` | documentation | KB/API/discrepancy sync |
| `23_final_verification_closure.md` | verification | End-to-end closure |
| `25_ei_social_market_reliability_and_reason_honesty.md` | implementation | Post-soak EI cold market reliability + reason honesty |
| `25_spike_artifact_reference.md` | governance | Prompt 25 consumer handoff (budgets, dispositions, scoreboard classes, launchpad caveat) |
| `26_soak_feedback_forensics_implementation.md` | implementation | Soak feedback remediation: EI semantic/mint/move/format/denylist hardening under dual-delivery (F2 untouched until `20`/`21`) |
| `27_pump_attention_onchain_momentum_gate_implementation.md` | implementation | Pump Attention on-chain momentum gate (Dex multi-TF + curve fallback) before light/analyzer Telegram |
| `28_ei_early_news_wire_ocr_arm_hardening_implementation.md` | implementation | Early admit hardening: Role S skip fail-closed, category/author-gated OCR identity, news-wire raise-bar (dossiers stay descriptive) |
| `29_groq_pool_role_sequencing_and_arm_failclosed_implementation.md` | implementation | Groq pool 429 death-spiral break, Role A persistence, A→S sequencing, dual-lane spend tighten, FAILED/UNAVAILABLE arm fail-closed + Role S sample holes |

`00_prompt_authoring_task.md` is the authoring source, not an executable series step.

## Sequencing Rationale and Parallel Tracks

- Track A (evidence): `01`, `04`, and `05` may run in parallel after `00`.
- Track B (references): `02` may run in parallel with Track A; its clones are patterns only.
- Strict core: `01+04+05 → 06 → 07 → 08a/08b → 09 → 10 → 11 → 12`.
- Slow-lane spikes `08c` and `08d` may run after `01+07`; implementations `13a`–`13c` require `11`.
- Product learning: `14 → 15 → 16a → 16b → 17a → 17b`.
- Closure: all implementation tracks → `18 → 19 → 20 → 21 → 22 → 23`. Post-soak reliability remediation `25` feeds `18`/`19` measurement honesty; soak false-positive forensics `26` hardens EI under dual-delivery and feeds `19`/`20` GO criteria (F2 remains until `20`/`21`). Post-cutover product hardening: `27` (Pump Attention on-chain gate), `28` (EI Early news-wire/OCR/Role-S-skip admit), and `29` (Groq pool death-spiral + Role A→S sequencing + FAILED/UNAVAILABLE arm fail-closed) may run as parallel P0 tracks; `28` and `29` both touch aggregator/pipeline/pool seams and **must coordinate** on the same branch.

## Authority Order

1. Live code/config/tests for current behavior; `AGENTS.md` for workflow/style.
2. This plan for locked target architecture and product intent.
3. Accepted DegenScope spike artifacts for measured contracts/defaults.
4. Child prompts and this overview for sequencing.
5. External research and cloned repositories as reference patterns only.

When sources conflict, stop the affected prompt, record the mismatch in `03_discrepancy_log.md`, and use live behavior plus accepted spike evidence. Never silently revive Role C1, outbound tweet search, shadow Groq, or the deleted monolithic market-intent gate.

## Strict Execution Order

| Order | Prompts | Depends on | Required stop condition |
| --- | --- | --- | --- |
| 0 | `00` | authoring task | Manifest and authority accepted |
| 1 | `01`, `02`, `04`, `05` | `00` | Required JSON verdicts exist; STOP rows and **capability** HOLDs are not consumed as PROCEED. Narrow HOLDs (e.g. current-path ≤2s, fast-only `alert_now`) must be consumed as named constraints — they do not halt the whole track |
| 2 | `06`, then `07` | `01`, `04` | Typed persistence passes restart/Redis-outage tests |
| 3 | `08a`–`08d` | `01`, `05`, `07` as named | Each adopted feature has PROCEED rows |
| 4 | `09`, `10`, `11`, `12` | respective spikes/contracts | Four outcomes and both directions replay without duplicate alerts |
| 5 | `13a`–`13c`, `14`, `15` | core lifecycle | Slow lanes cannot block hot path; alert/outcome contracts are durable |
| 6 | `16a`–`17b` | outcomes | Alpha snapshots prove conservative lift; 17a closes ingress evidence; 17b ships operator integration (no TF mutation) |
| 7 | `18`, `19` | all active families | Scoreboard passes Jupiter/ANSEM, SLO, failure, replay, and per-chain gates |
| 7b | `25`, `26` | dual-delivery soak + `18` | Market reason honesty (`25`) and EI false-positive hardening (`26`) land before or alongside `19` GO; neither activates families |
| 7c | `28`, `29` | post-soak Early/pool incidents | Early admit honesty (`28`) and Groq pool / Role sequencing / arm fail-closed (`29`); coordinate shared aggregator/pipeline edits; neither activates families |
| 8 | `20` | `19` GO | Families activate in locked order with rollback flags |
| 9 | `21`, `22`, `23` | all families stable | Old paths removed, docs match reality, closure PASS |

## Codebase Anchors

- `AGENTS.md`, `.cursor/rules/project-rules-and-memories.md`, `Resources/prompts/prompt_structure.md`
- `.cursor/plans/event_intelligence_core_b73753b0.plan.md`
- `docs/knowledge-base/00-overview.md`, `03-persistence.md`, `07-social-substrate.md`
- `src/degenscope_v2/social/substrate_service.py`, `groq_role_gates.py`, `forward_paths.py`
- `src/degenscope_v2/web/routes/twitterfetcher.py`
- `src/degenscope_v2/persistence/store.py`, `src/degenscope_v2/alerting/alert_router.py`
- `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md`

## Scope Contract

**In scope:** all plan todos, dual-lane ingest, Roles A/B/S/N, typed event/persistence contracts, narrative/coordination/media evidence, alerts, outcomes, author alpha + operator curation integration (17b), evaluation, cutover, cleanup, and docs.

**Out of scope:** trading execution changes, outbound Twitter search, external DB authority, conversational agent frameworks, secrets in artifacts, or importing reference/spike code into production.

## Required Evidence Format

- Spike scripts: `playground/tests/`; machine JSON/CSV: exact child-prompt `playground/out/<name>/` path.
- Production assertions: focused `tests/` plus mandatory Poetry gates.
- Forensic interpretation, failure taxonomy, and operator samples: completion chat only.
- Every child report lists changed files, behavior delta, commands/results, source claims re-opened, discrepancies, risks, and skipped checks with cause.

## Verification Plan

Before starting the series, verify the manifest and todo coverage:

```bash
ls -1 Resources/prompts/event_intelligence_replacement/
rg -n "replay-baseline|reference-pattern-review|event-contracts|research-ledger|interpretation-pipeline|unified-lifecycle|narrative-alerts|alpha-subscriptions|cutover-cleanup" Resources/prompts/event_intelligence_replacement/00_event_intelligence_series_overview.md
rg -L "Mandatory Claim Verification Gate" Resources/prompts/event_intelligence_replacement/*.md
```

Expected: every generated file exists; every plan todo appears in the assignment matrix; only `03_discrepancy_log.md` is exempt from the child-prompt section check.

## Blocking Conditions

Halt the affected dependency chain on: spike `STOP/HOLD`; absent required artifact/key; unexplained mypy regression; Jupiter/ANSEM regression; duplicate alert/restart failure; Redis becoming authority; network I/O inside SQLite transaction; hidden trading path; or cutover scoreboard failure. `RESOLVE` means iterate the bounded spike, not bypass it.

## Mandatory Claim Verification Gate

Before executing any child prompt, re-open every named path/symbol and its upstream artifacts. Confirm files, signatures, config keys, schema columns, event names, and prompt dependencies exist on the active branch. If a claim differs, stop that child, record prompt claim, observed reality, proposed adjustment, and downstream impact in `03_discrepancy_log.md`. Ignore unrelated dirty-worktree changes unless they conflict directly.
