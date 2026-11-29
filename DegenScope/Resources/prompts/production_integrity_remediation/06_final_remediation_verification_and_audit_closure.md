# Final Remediation Verification and Audit Closure

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_06`
- **Finding coverage:** all production-integrity audit findings and remediation
  stubs
- **Depends on:** prompts 01 through 05, including 03a and 04a, completed or
  explicitly blocked
- **Primary output:** updated audit verdicts, closure matrix, and final
  go/conditional-go/no-go decision
- **Allowed production change:** audit report, bounded prompt-pack/runbook sync,
  small evidence-only diagnostics if required

## Objective and Business Context

Re-run production-integrity closure after the remediation prompts. This prompt
does not assume the previous prompts succeeded. It verifies their artifacts,
quality gates, source-family traces, Pump trade proof, Twitter/ScopeWallet
evidence, Argus/RAVN social-market response, Redis/SQLite hot-path optimization,
local soak, deploy/stop hardening, import cleanup, and prompt-pack sync. Then it
updates `Resources/audits/audit_report.md` with current verdicts.

Completion is blocked if any non-PASS finding lacks evidence, owner, risk,
confidence, effort, and stop condition.

## Codebase Anchors

- `Resources/audits/audit_report.md` - authoritative report to update.
- `Resources/prompts/production_integrity_audit.md` - original audit prompt and
  report structure.
- `Resources/prompts/production_integrity_remediation/00_remediation_series_overview.md`
  through `05_python_style_and_import_contract_cleanup.md`, including
  `03a_argus_ravn_social_market_response_and_alert_latency.md` and
  `04a_redis_sqlite_hot_path_optimization_from_soak.md` - remediation prompt
  requirements.
- `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
  - product-DNA map that must be consumed before closing Argus/RAVN, Redis,
  SQLite, ScopeDex, TwitterFetcher, Gecko, or ScopeForge claims.
- `Tracked_Resources/modern_degenscope_prd.md` and
  `Tracked_Resources/modern_degenscope_technical_design.md` - PRD/TDD truth.
- Pump addendum, profitability addendum, and Pump reference-governance companion
  under `Tracked_Resources/`.
- `Resources/prompts/modern_degenscope_prompt_pack/01_prompt_series_overview.md`,
  `02_validated_anchor_inventory.md`, `03_discrepancy_log.md`, and
  `post_task_verification_runbook.md` - prompt-pack sync targets.
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P and
  `Resources/prompts/production_integrity_remediation/10a_scopedex_identity_mint_pair_pool_earliest_ingest.md`
  through `10i_post_alert_horizon_telemetry_and_bags_mcap_replay.md` - the
  Telegram remediation extension and its explicit owner set. Post-`10i` alert
  decoupling is a separate extension wave (`11a`–`11h`, verifiers `42`/`43`,
  D75); see `11_alert_decoupling_and_true_copycat_overview.md`.
- Artifacts required by prompts 01 through 05 under `playground/out/`.
- Live `src/`, `config/`, `scripts/`, and `tests/` files changed by the
  remediation prompts.

## Scope Contract

### In Scope

- Verify every finding and every `REM-*` has a closure state.
- Re-run quality gates and focused artifact checks.
- Review local-soak artifacts, component logs, error logs, status snapshots,
  trading guard evidence, and deploy/stop script hardening.
- Review Pump live buy/sell proof, signatures, reconciliation, and redaction.
- Review route taxonomy and decision traces.
- Review TwitterFetcher outbound search/recheck evidence and ScopeWallet
  internal source matrix.
- Review Argus/RAVN social-market trigger/search/OG-copycat/light-heavy alert
  artifacts.
- Review Redis/SQLite hot-path optimization artifacts and confirm SQLite
  authority plus optional Redis semantics survived.
- Review import cleanup and style gates.
- Update `Resources/audits/audit_report.md` verdicts with file-line evidence.
- Sync bounded prompt-pack/runbook/discrepancy wording only where
  implementation reality changed.
- Create the smallest audit-only diagnostic under `playground/tests/` only if an
  ambiguity cannot be resolved from existing artifacts or focused commands.

### Out of Scope

- Implementing new product features beyond closure diagnostics.
- Remote production deployment.
- Rewriting historical prompt-pack artifacts to pretend earlier tasks knew later
  evidence.
- Calling external reference repos as runtime dependencies.
- Printing secrets or raw credential-bearing payloads.

### Non-Goals

- Do not mark a finding PASS because a prompt says it should be fixed.
- Do not ignore failed quality gates.
- Do not reopen the Gecko false positive unless product scope now claims Gecko
  primary discovery.
- Do not reclassify accepted Bags baseline behavior as a defect without a new
  explicit Bags policy prompt.

## Behavior Contract

1. Each finding receives one of: `PASS`, `PARTIAL`, `FAIL`,
   `CLOSED_FALSE_POSITIVE`, or `BLOCKED`.
2. Every non-PASS/non-closed finding must include impact, risk, confidence,
   effort, owner, dependency, stop condition, and next action.
3. Every `REM-*` must have one owning prompt and a closure verdict.
4. All claims require file-line evidence or artifact paths.
5. The report must keep Bags baseline and post-baseline Pump/ScopeDex/Twitter/
   Wallet distinctions clear.
6. Gecko remains auxiliary unless a new product artifact proves otherwise.
7. Cielo/PulseChads remain benchmark references only; report any runtime use as
   a failure.
8. Argus/RAVN, ScopeDex gainers, TwitterFetcher search, Redis coordination,
   SQLite soak posture, and ScopeForge/ScopeLab must be evaluated against the
   gap map before any PASS/PARTIAL/CLOSED verdict.
9. The final report must state exact commands run and results.

## Implementation Rules

- Re-open every remediation prompt, artifact directory, and changed file before
  assigning closure verdicts.
- Treat prompt text as a contract, not proof. A finding passes only when code,
  tests, artifacts, or an explicit blocker prove the current state.
- Preserve the accepted Bags baseline and the Gecko auxiliary false-positive
  closure unless a new product artifact explicitly changes scope.
- Keep Cielo/PulseChads and all external reference projects out of runtime
  dependencies.
- Update `Resources/audits/audit_report.md` only with evidence-backed verdicts.
- Do not print secrets. Cite credential type and location only.

## Verification Plan

Run the required closure checks:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/ -x --tb=short
git diff --check
find Resources/prompts/production_integrity_remediation -maxdepth 1 -type f | sort
rg -n "F-01|F-02|F-03|F-04|F-05|F-06|F-07|F-08|F-09|F-10|F-11|REM-01|REM-02|REM-03|REM-04|REM-05|REM-06|REM-07|REM-08|REM-09|REM-10|PD-ARGUS-RAVN|PD-HOTPATH" Resources/prompts/production_integrity_remediation Resources/audits/audit_report.md playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md
rg -n "Cielo|PulseChads" src/degenscope_v2 tests Resources/prompts/production_integrity_remediation Resources/audits/audit_report.md
rg -n "real low-stake|manual_buy_sell_proof|15 minutes|source_family|decision_trace|twitter/search|ScopeWallet|argus|ravn|OG|copycat|light_alert|heavy|RedisCache|ProviderBudget|KEEP SQLITE|deploy_production|stop_production_services" Resources/prompts/production_integrity_remediation playground/out src tests scripts
```

Review artifacts:

```text
playground/out/source_taxonomy_decision_fanin/
playground/out/pumpfun_launch_attention_manual_trade/
playground/out/scopesocial_scopewallet_internal_evidence/
playground/out/argus_ravn_social_market_response/
playground/out/redis_sqlite_hot_path_optimization/
playground/out/production_integrity_local_soak/
playground/out/python_style_import_cleanup/
playground/out/dexscreener_spike/transport_decoder_report.json
playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json
playground/out/scopedex_ws_candidate_extraction_audit/extraction_replay_report.json
playground/out/dexscreener_spike/launchpad_fields_probe.json
```

Telegram extension status (verifier 39 / 40, 2026-07-04):

- **`10a`/`10b`/`10c`/`10d` accepted** — identity, structured extraction, dedicated `PUMP_*` triggers, launchpad-member gainer discovery + universal lineage status line (D69; any launchpad token, not BSC four.meme-only).
- **`10e` accepted (verifier 40)** — primary_alert gate, lane budgets, family counters; Change 4 wiring `consume_direct_event_cursor` → `process_flow_window` (D70 wiring half). Do **not** PASS live Pump direct delivery until **`10i` Change 4** soak proves `PUMP_*` / `pump_flow_windows` (or records an exact blocker).
- **`10f` accepted (verifier 40, 2026-07-04, D73)** — meta-cluster pending dedupe, confirm-before-exit pairing, pipe mcap / member sort / humanized routes. Live paths: `scopedex/copycat_meta_worker.py`, `persistence/copycat_meta_repository.py`.
- **`10g` accepted (verifier 40, 2026-07-04, D71)** — shared `AlertViewModel` seam (Scope + Pump); Scope/Pump/analyzer bodies strip Analysis Ref / reason codes / evidence ids; operator trigger/rank labels; Argus symbol/name headlines; meta headers `META CLUSTER CONFIRM`/`EXIT`; URL-preserving `strip_markdown_v2`. Full 10e–10g bundle accepted. Residual: `format_scope_review_message` still prints review/reason/evidence refs (SCOPE_REVIEW, outside 10g family set).
- **`10i` partially accepted (2026-07-04)** — exit horizon write path live; exit-vs-peak measured in `playground/out/alert_performance_analysis/alert_performance_analysis.json`. Bags SOCIAL_LEAD mcap join **blocked** (no Bags snapshots). **Change 4 Pump live soak blocked** with exact owners in `playground/out/pumpfun_bounded_delivery_activation/post_fix_replay.json` (historical soak DB; needs post-deploy window). Do **not** PASS live Pump direct delivery until those counters are non-zero or blockers are superseded.

Additional Telegram artifacts to review:

```text
playground/out/pumpfun_bounded_delivery_activation/
playground/out/pumpfun_flow_parser_completion/spike_report.json
playground/out/dexscreener_spike/launchpad_fields_probe.json
playground/out/launchpad_lineage_gating/   # if 10d emits machine-readable evidence
playground/out/argus_delivery_mix_rebalance/  # if 10e emits machine-readable evidence
```

If an artifact is missing, inspect whether the owning prompt recorded a blocking
condition. If neither artifact nor blocker exists, closure fails.

## Required Audit Report Update

Update `Resources/audits/audit_report.md` in the same structured style as the
current report:

- Executive Summary;
- Verification Checklist;
- Source Taxonomy and Lifecycle Clarification;
- Product-DNA Gap Map Closure;
- Layer-by-Layer Findings Table;
- Detailed Findings;
- Reference Fidelity Summary;
- Pipeline Integrity Matrix;
- Quality Gate Results;
- Prioritized Remediation Backlog with dependency graph and execution order;
- Final Closure Verdict.

Every changed verdict must cite file-line evidence or artifact paths. Do not
include secret values. For any remaining non-PASS finding, preserve a remediation
stub with owner, dependency, risk, confidence, effort, stop condition, and next
action.

## Deliverables

- Updated `Resources/audits/audit_report.md`.
- Closure matrix under
  `playground/out/production_integrity_remediation_closure/closure_matrix.md`.
- Command output summary under
  `playground/out/production_integrity_remediation_closure/quality_gates.md`.
- Artifact review summary under
  `playground/out/production_integrity_remediation_closure/artifact_review.md`.
- Product-DNA closure summary under
  `playground/out/production_integrity_remediation_closure/product_dna_closure.md`.
- Prompt-pack/runbook/discrepancy sync diff summary if any sync edits were made.
- Final go/conditional-go/no-go recommendation.

## Blocking Conditions

- Any required quality command cannot run at all because the environment is
  broken.
- A remediation prompt has no artifact and no recorded blocker.
- Pump live buy/sell proof is missing and no hard credential/environment blocker
  was recorded.
- Argus/RAVN social-market response artifacts are missing and no hard upstream
  blocker was recorded.
- Redis/SQLite hot-path optimization artifacts are missing and no measured
  no-change rationale or hard blocker was recorded.
- Local 15-minute soak evidence is missing and no hard local environment blocker
  was recorded.
- Cielo/PulseChads runtime usage is found.
- Gecko is promoted to primary discovery without a new explicit product scope.
- Any non-PASS finding lacks owner, evidence, or stop condition.

## Traceability Map

| Required closure | Evidence source | Stop condition |
|---|---|---|
| Route taxonomy | prompt 01 artifacts and code | Every source family has runtime decision trace evidence. |
| Pump launch/attention/manual trade | prompt 02 artifacts and code | Pump direct/attention separation and buy/sell proof are verified. |
| ScopeSocial/ScopeWallet | prompt 03 artifacts and code | Outbound search and internal wallet evidence are verified; no Cielo/PulseChads runtime. |
| Argus/RAVN social-market response | prompt 03a artifacts and code | Trigger/search/OG-copycat/light-heavy alert path is verified or blocked with owner. |
| Redis/SQLite hot path | prompt 04a artifacts and code | SQLite authority, optional Redis semantics, and measured optimization/no-change rationale are verified. |
| Local soak/lifecycle ops | prompt 04 artifacts and scripts | 15-minute post-04a soak or hard blocker plus deploy/stop hardening verified. |
| Python style/import cleanup | prompt 05 artifact and gates | Import grep and source gates are recorded. |
| Audit closure | updated report | Every finding/REM has current verdict, evidence, and owner/stop condition if non-PASS. |
| Copycat meta-cluster (`08d`) | `08d` completed pass + focused tests | SOAK-COPYCAT-01..04: cluster detection on replay fixture, exit reason codes, link policy, persistence/calibration tables; live Telegram proof may remain PARTIAL until `04` bounded soak. |
| Telegram remediation extension (`10a`–`10i`) | `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P and the new `10*` prompt files | REM-001…REM-026, REM-INT-* and §P.7 open unknowns must be explicitly owned before final closure. |

## Scope Signal Remediation Handoff (2026-07-03)

- **`08d` landed:** 3-lane copycat meta-cluster contract with soak+scalping exit defaults, new persistence tables (`024`), rich Confirm/Exit Telegram formatter, GMGN/Sigma/Stonks link policy. Verify SOAK-COPYCAT findings at closure; treat `horizon_results_json` population and live Argus Confirm/Exit delivery as PARTIAL until `09a`/`04` soak evidence unless replay tests suffice for PASS on detection/evaluator scope.
- **`08c` landed:** Pump bounded delivery + fee-claim path fixes (see `08c` completed pass). Do not revert `08d` per-copycat suppression when auditing Pump enqueue volume.
- **`10a`–`10i` Telegram remediation extension** (authority: `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` **§P**): owns REM-001…REM-026, REM-INT-*, and §P.7 open unknowns. Explicit owner map, REM inventory, and §P.4 taxonomy glossary live in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` (section **Telegram remediation extension (`10a`–`10i`)**). Do **not** collapse those gaps back into the pre-`10` chain (`03a` / `04a` / `07*`–`09*` alone). Cluster verifiers: `39` (`10a`–`10d`), `40` (`10e`–`10g`), `41` (`10h`–`10i`).

### Telegram extension closure checklist (cite §P)

Before final audit PASS on Telegram/product-integrity items, confirm:

1. **§P cited** — this prompt and `03_discrepancy_log.md` name `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P as the handoff authority.
2. **Owner set searchable** — every `10a`–`10i` prompt id appears in the discrepancy-log owner map with status.
3. **Canonical taxonomy** — docs use `meta_mcap_cluster`, `argus_deprioritized`, `pump_attention`, `pump_direct_launch`, `og_candidate` (never blanket “copycat meta” / rank “copycat” in operator copy).
4. **Accepted through `10h`** — `10a`–`10g` implementation accepted (verifiers 39/40); `10h` doc sync accepted (D64). **`10i` remains open** for horizon telemetry, Bags mcap join, and Pump direct soak (Change 4 / D70 remainder).
5. **Deferred gaps stay open** — D63 manual buy/sell, `young_launchpad` / `narrative_vamp` PRD rewrite, +4h/+24h soak, D74 tier-2 test drift, SCOPE_REVIEW ref residual (D71).

## Mandatory Claim Verification Gate

Before final completion, re-read this prompt, the overview, the audit report,
§P of `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`, the
product-DNA gap map, all prompt 01-05 artifacts including 03a and 04a, the new
`10a`–`10i` prompt files, changed files, and command outputs. Then state:

> I verified the remediation closure against current repository state, artifacts,
> quality gates, prompt-pack sync, and every audit finding. No non-PASS finding
> remains without evidence, owner, and stop condition.
