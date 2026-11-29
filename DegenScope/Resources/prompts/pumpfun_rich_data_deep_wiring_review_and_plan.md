# Task Prompt: Pump.fun Rich Data Deep-Wiring Review and Revision Plan

## 1) Task Metadata

- **Task Type**: `report_and_plan`
- **Priority**: `P0`
- **Target Branch/Range**: active branch; run after the current Pump live-probe and prompt-pack alignment work
- **Stack Surface**: `cross-stack`
- **Owner Intent**: Review the verified Pump.fun rich-data surfaces, all downstream Pump-related prompts, the existing implementation seams, and the canonical Tracked_Resources docs, then produce a concrete plan for deeply wiring every useful Pump field into DegenScope so we do not leave signal on the table.
- **Default delivery mode**: report, gap analysis, and staged revision plan only. Do not implement production code in this task.
- **Depends on**: the verified Pump live probe, the Pump prompt-pack alignment work, the Pump Intelligence addendum, the Pump reference-governance companion, and the PRD/TDD anchors listed below.

## 1a) Revised Execution Boundary

This planning task has been reconciled with the current prompt-pack execution frontier. In this workspace, `Resources/prompts/modern_degenscope_prompt_pack/14a0_pumpfun_reference_acquisition_and_spike_harness.md` is the completed Pump reference-acquisition frontier. Do not edit or reinterpret already-executed Pump prompts as if they can absorb new rich-data work retroactively.

All remaining rich Pump data wiring must be forward-owned by:

- `14b_pumpfun_attention_flow_and_manipulation_intelligence.md` for capability preflight, Pump API observation ingestion, creator profile/history ingestion, curve/progress/reserve snapshots, attention and quality features, direct-flow correlation, and shadow-only signal decisions.
- `14c_pumpfun_candidate_lifecycle_alerts_and_outcomes.md` for one candidate per mint, material updates, Telegram rendering, creator/social/history display, outcome ledger, first-qualified-signal accounting, and no-trade-intent assertions.
- `14d_pumpfun_shadow_calibration_and_rollout.md` for policy/profile promotion decisions, false-positive review, unknown/stale rates, duplicate suppression, route health, rollback gates, and bounded-delivery decisions.
- Later prompts only for their own domains: 17 consumes lineage `complete`/`progress`/reserve facts; 20 consumes creator/history eligibility evidence; 27 renders capability-aware Pump cards; 31/33/36/39 handle docs, audit, verification, and style alignment.

## 2) Objective and Business Context

Pump.fun now exposes richer live data than the original build assumptions appear to have covered. The system can already verify live discovery, per-mint stream context, creator profile/social graph, creator launch history, metadata/progress, and bonding-curve reserve state. The next step is to review the entire Pump-related contract surface and determine how to revise the build so it actually exploits that richness instead of treating the data as incidental enrichment.

The second agent should treat this as a re-architecture planning pass, not a prompt-only cleanup. The goal is to understand:

- which Pump fields are already verified and live;
- which downstream prompts and implementation seams already consume them;
- which important fields are still underused, mischaracterized, or missing from the data model;
- what needs to change in prompts, code, tests, persistence, alerting, and docs to wire the data deeply and coherently.

The currently verified live Pump surfaces to treat as evidence are:

- `frontend-api-v3.pump.fun/coins/currently-live`
- `frontend-api-v3.pump.fun/coins/{mint}`
- `advanced-api-v2.pump.fun/coins/metadata/{mint}`
- `frontend-api-v3.pump.fun/users/{id}`
- `frontend-api-v3.pump.fun/following/followers/{id}`
- `frontend-api-v3.pump.fun/following/{userId}`
- `frontend-api-v3.pump.fun/coins-v2/user-created-coins/{userId}`

The mint and metadata companions also expose bonding-curve context such as `complete`, `progress`, `market_cap`, `usd_market_cap`, `current_market_price`, `graduation_date`, reserve balances, and social-link fields. Use the live probe artifacts as current truth, not the old prompt wording.

## 3) Codebase Anchors

- `Tracked_Resources/modern_degenscope_prd.md`
- `Tracked_Resources/modern_degenscope_technical_design.md`
- `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md`
- `Tracked_Resources/modern_degenscope_pumpfun_reference_acquisition_and_adapter_governance.md`
- `Tracked_Resources/modern_degenscope_prd_profitability_and_runner_capture_amendment.md`
- `Tracked_Resources/modern_degenscope_technical_design_profitability_and_position_lifecycle_addendum.md`
- `README.md`
- `Resources/Pumpfun_Live_Probe_Runbook.md`
- `playground/out/pumpfun_reference_acquisition/reference_manifest.json`
- `playground/out/pumpfun_reference_acquisition/route_hypothesis_handoff.json`
- `playground/out/pumpfun_reference_acquisition/pump_platform_capability_matrix.json`
- `playground/out/pumpfun_reference_acquisition/spike_report.json`
- `playground/tests/test_pumpfun_platform_contract_spike.py`
- `External_Projects_to_Reference/pumpfun-bonkfun-bot-main`
- `External_Projects_to_Reference/pump-public-docs`
- `Resources/prompts/modern_degenscope_prompt_pack/00_handoff_author_prompt.md`
- `Resources/prompts/modern_degenscope_prompt_pack/01_prompt_series_overview.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/13b_pumpfun_fee_surface_taxonomy_and_prompt_alignment.md`
- `Resources/prompts/modern_degenscope_prompt_pack/13c_pumpfun_fee_surface_runtime_wiring_and_evidence_persistence.md`
- `Resources/prompts/modern_degenscope_prompt_pack/14a0_pumpfun_reference_acquisition_and_spike_harness.md`
- `Resources/prompts/modern_degenscope_prompt_pack/14a_pumpfun_livestream_and_api_contract_spike.md`
- `Resources/prompts/modern_degenscope_prompt_pack/14b_pumpfun_attention_flow_and_manipulation_intelligence.md`
- `Resources/prompts/modern_degenscope_prompt_pack/14c_pumpfun_candidate_lifecycle_alerts_and_outcomes.md`
- `Resources/prompts/modern_degenscope_prompt_pack/14d_pumpfun_shadow_calibration_and_rollout.md`
- `Resources/prompts/modern_degenscope_prompt_pack/17_scopedex_dynamic_launchpad_lineage_classifier.md`
- `Resources/prompts/modern_degenscope_prompt_pack/20_scopewallet_fresh_launch_eligibility_and_unknown_safe_contract.md`
- `Resources/prompts/modern_degenscope_prompt_pack/26_narrative_meta_clustering_recent_migrations.md`
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`
- `Resources/prompts/modern_degenscope_prompt_pack/31_documentation_diagrams_and_implementation_handoff_update.md`
- `Resources/prompts/modern_degenscope_prompt_pack/33_final_audit_and_rollout_verification.md`
- `Resources/prompts/modern_degenscope_prompt_pack/36_post_task_verification_11_14d_pump_intelligence_gate.md`
- `Resources/prompts/modern_degenscope_prompt_pack/39_python_style_baseline_extraction_and_prompt_alignment.md`

## 4) Scope Contract

### In Scope

- Review all downstream task prompts that reference Pump.fun, launchpad lineage, creator/profile enrichment, attention, lifecycle, alerting, social corroboration, or wallet/eligibility logic.
- Review the existing implementation seams that already consume or could consume Pump data.
- Review the canonical Tracked_Resources documents for current product, technical, and rollout intent.
- Produce a field-by-field gap analysis that shows which verified Pump fields are currently used, which are ignored, and which are still only implied by stale prompt wording.
- Produce a prioritized plan for deeply wiring the richer Pump data into the system architecture, prompt pack, persistence model, alerting surface, and downstream scoring/lifecycle logic.
- Identify where the build should be revised to exploit bonding-curve progress, reserve state, creator social graph, launch history, and metadata/social links without inventing unsupported facts.

### Out of Scope

- Implementing production code in this task.
- Claiming support for an endpoint or field that has not been verified in the current live probe artifacts.
- Re-running broad, unbounded probe traffic.
- Treating prompt text as the source of truth when it conflicts with live evidence or the PRD/TDD.
- Collapsing bonding-curve progress, reserve state, and `complete` into one boolean or one pseudo-label.

### Non-Goals

- A greenfield rewrite.
- A shallow “prompt cleanup only” answer.
- Recommending broader runtime architecture changes without first tying them to verified Pump evidence and current repo seams.

## 5) Behavior Contract

1. Reopen the PRD, technical design, Pump addenda, runbook, prompt pack, and live probe artifacts before drawing any conclusion.
2. Build a matrix of `verified field -> current consumer -> missing consumer -> recommended owner -> architecture implication`.
3. Distinguish data domains explicitly:
   - live discovery and stream context;
   - mint-level lifecycle and curve state;
   - creator profile and social graph;
   - creator launch history;
   - metadata and bonding-curve progression;
   - social links and third-party profile links.
4. Treat `complete` as the bonding-curve end-state flag, but also use `progress`, reserve balances, and graduation metadata to reason about proximity to graduation.
5. Treat creator profile and launch-history surfaces as first-party enrichment inputs, not manual-review placeholders.
6. Treat `market_cap`, `usd_market_cap`, `ath_market_cap`, and other market values as live snapshots that must be modeled as time-sensitive facts.
7. Identify which downstream prompts still push the operator toward manual review, stale routes, or stale field names, and propose exact revision targets.
8. When a field is not yet available or not yet verified, call it out as unsupported or insufficiently fresh instead of folding it into the plan as if it were real.
9. Keep the plan aligned with the current direct-chain-first Pump design and the existing Solana-only control boundaries.

## 6) Required Report Sections

The second agent must produce a report with, at minimum, these sections:

1. **Executive Summary**
2. **Verified Pump Surface Inventory**
3. **Current Consumer Map**
4. **Downstream Prompt Drift Map**
5. **Implementation Gap Analysis**
6. **Deep-Wiring Plan**
7. **Sequencing and Dependencies**
8. **Risks, Unknowns, and Constraints**
9. **Recommended Prompt Revisions**
10. **Recommended Code/Schema/Doc Revision Tranches**
11. **Open Questions for Follow-up**

## 7) Analysis Checklist

The report should explicitly answer all of the following:

- Which Pump fields are already verified live, and which are only implied by prompt text?
- Which downstream prompts still sound like the data is hypothetical?
- Which modules currently consume Pump data, and what do they drop?
- Where should creator profile, follower/following counts, X linkage, and creator launch history feed into scoring, alerts, or filtering?
- Where should bonding-curve progress, reserve balances, and graduation context feed into lifecycle or alert decisions?
- Where should social links from the mint/metadata payload be surfaced in alerts or UI?
- Which fields belong in canonical persistence versus transient evidence-only payloads?
- Which fields should remain annotations only, because they are useful but not decision-authoritative?
- What should be the source-of-truth split between mint payload, metadata companion, creator profile, launch history, and direct-chain evidence?
- Which prompt-pack files need concrete rewording so later agents stop re-running manual reviews or stale route guesses?
- What is the minimum safe tranche to start wiring the richer data without destabilizing the direct chain or current alerting?

## 8) Deliverables

The second agent must return:

- a concise report of what was found;
- a prioritized architecture revision plan;
- a prompt-revision backlog with exact file targets;
- a module/data-plane revision backlog with exact source areas;
- a sequencing plan with prerequisites and dependencies;
- a list of unresolved questions and which evidence would close them.

If the review exposes a clear doc drift or prompt drift issue, it may be noted as a proposed edit list, but do not apply code or prompt changes in this task unless explicitly authorized later.

## 9) Blocking Conditions

Stop and record a blocker if any of the following occurs:

- the live Pump evidence cannot be reopened and verified;
- the current codebase seams cannot be located;
- a prompt or implementation claim cannot be tied to live evidence or a tracked resource;
- the review requires inventing unsupported endpoints, fields, or behaviors;
- the review finds that the current build cannot safely absorb the richer data without a staged plan.

## 10) Mandatory Claim Verification Gate

Before making any architecture recommendation, state:

```text
Claim:
Evidence source:
Verified live field or implementation seam:
Current consumer:
Missing consumer or gap:
Planned use:
Decision: verified / conditional / blocked
```

No architecture recommendation may rely on prompt wording alone.

## 11) Detailed Behavior and Pattern References

- `Tracked_Resources/modern_degenscope_prd.md:16, 87-123, 568-580, 1003-1109` - Tier 1 Pump fast lane, launchpad lineage, and direct-chain / enrichment boundaries.
- `Tracked_Resources/modern_degenscope_technical_design.md:16-18, 194, 266-283, 347-354, 440, 496, 710, 742, 842` - Pump direct fast lane, lifecycle, evidence, and route-state design.
- `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md` - Pump evidence, attention, lifecycle, and rollout requirements.
- `Tracked_Resources/modern_degenscope_pumpfun_reference_acquisition_and_adapter_governance.md` - probe containment and reference-governance rules.
- `Resources/Pumpfun_Live_Probe_Runbook.md` - current live Pump acquisition notes and bonding-curve semantics.
- `playground/out/pumpfun_reference_acquisition/*.json` - verified route and capability artifacts.
- `Resources/prompts/modern_degenscope_prompt_pack/14a0_pumpfun_reference_acquisition_and_spike_harness.md` through `14d_pumpfun_shadow_calibration_and_rollout.md` - current Pump prompt chain that must be reconciled against the richer live data.
- `Resources/prompts/modern_degenscope_prompt_pack/17_scopedex_dynamic_launchpad_lineage_classifier.md` and `20_scopewallet_fresh_launch_eligibility_and_unknown_safe_contract.md` - downstream consumers that may need broader evidence models.
- `Resources/prompts/modern_degenscope_prompt_pack/26_narrative_meta_clustering_recent_migrations.md`, `27_scopealert_analyzer_and_chain_safe_action_rendering.md`, and `31_documentation_diagrams_and_implementation_handoff_update.md` - reporting, alerting, and handoff surfaces likely to need revision.
- `External_Projects_to_Reference/pumpfun-bonkfun-bot-main/README.md` and `learning-examples/bonding-curve-progress/get_bonding_curve_status.py` - reference pattern for bonding-curve progress, graduation, and migration semantics.
