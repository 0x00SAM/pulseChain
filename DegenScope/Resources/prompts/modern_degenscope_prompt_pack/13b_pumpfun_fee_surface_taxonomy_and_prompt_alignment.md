# TASK TITLE: Add Pump.fun Fee-Surface Taxonomy, Verified Claim Adapter Seams, and Prompt-Pack Alignment

## 1) Task Metadata

- **Task Type**: `implementation`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after prompt 13 is accepted
- **Stack Surface**: `cross-stack`
- **Owner Intent**: Extend the Pump.fun build so claim-like Pump surfaces are modeled as distinct evidence classes instead of being flattened into a legacy fee-claim bucket, then align all downstream prompt-pack files and the runbook to the implemented contract.
- **Depends on**: prompt 13 Pump.fun curve/migration lifecycle and gated ScopeTrade adapter
- **Blocks**: prompt 14 and later prompts until the Pump fee-surface taxonomy, code seams, and prompt-pack alignment are accepted

## 2) Objective and Business Context

Pump.fun exposes more than one economically relevant claim-like surface. Creator-fee sharing, cashback claims, fee-recipient metadata, and mayhem/cashback creation flags are all part of the production evidence picture, but they are not all the same thing and they must not be collapsed into a single unsupported alert class. The goal of this task is to define the evidence map and handoff contract for those surfaces so the later runtime-wiring step can observe, classify, persist, and alert on them without losing provenance or overclaiming protocol coverage.

The wiring must be driven by the spike findings, not by taxonomy prose alone: `playground/tests/pumpfun_fee_claim_observability_spike.py` and `playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` show how the live Pump seam currently separates creator-fee sharing, cashback claims, fee-recipient attribution, mayhem/cashback creation flags, `non_pump_mention`, and unknown layouts. Use those findings to decide which surfaces become distinct evidence classes, which stay metadata-only, and which remain negative evidence.

The work must stay production-grade: use the current direct Pump parse/lifecycle seam, reuse the canonical evidence and event pipeline, keep approval/readiness/safety gates intact, and preserve `pumpfun` as the platform with `pumpfun_curve` and `pumpfun_pumpswap` as route families. PumpSwap is the Dex family for migrated Pump tokens, not a separate product branch. Mention-only traffic remains negative evidence. The actual runtime wiring belongs in 13c; this task is the taxonomy and prompt-pack bridge that feeds it.

This task also exists to realign the surrounding prompt pack. If the implementation changes the meaning of Pump fee surfaces, downstream prompts and the post-task runbook must be updated in the same bundle so future agents do not reintroduce the old narrow framing. The result should be a clear evidence mapping from spike-backed surfaces into the existing Pump evidence flow, not a merged claim bucket.

## 3) Codebase Anchors

- `Resources/prompts/modern_degenscope_prompt_pack/13_pumpfun_curve_migration_lifecycle_and_scopetrade_adapter.md` — implemented Pump lifecycle and route-family baseline.
- `Resources/prompts/modern_degenscope_prompt_pack/14_pumpfun_fee_claim_observability_spike.md` — current fee-claim verification prompt that needs to reflect the broader Pump surface taxonomy.
- `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md` — bundle verifier guidance that must stay aligned with the Pump implementation contract.
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — record any taxonomy or sequencing drift discovered while aligning prompts.
- `playground/tests/pumpfun_fee_claim_observability_spike.py` — spike harness that proves the current fee-surface split.
- `playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` — sanitized artifact showing the live evidence classes and negative cases.
- `Tracked_Resources/modern_degenscope_prd.md:123-125 (§2.5)` — conditional Pump fee-claim requirement.
- `Tracked_Resources/modern_degenscope_technical_design.md:283-292 (§4.3)` — Pump fee claims remain spike-first and evidence-backed.
- `src/degenscope_v2/pumpfun/parser.py` — current Pump parser already exposes `is_mayhem_mode` and `is_cashback_enabled`.
- `src/degenscope_v2/pumpfun/lifecycle.py` — existing Pump lifecycle projector and canonical evidence seam.
- `src/degenscope_v2/monitoring/fee_claim_listener.py` — Bags Fee Share V2 listener pattern only; do not miscast it as Pump coverage.
- `src/degenscope_v2/alerting/alert_router.py` — current alert routing surface for fee-claim style messages.
- `src/degenscope_v2/persistence/store.py` — canonical persistence path for provider events, evidence, observations, and decisions.

## 4) Scope Contract

### In Scope

- Add a focused Pump fee-surface spike in `playground/tests/` that replays the prompt-11 and prompt-12 fixtures and adds synthetic coverage for:
  - creator-fee sharing
  - cashback claims
  - mayhem-mode creation metadata
  - cashback-enabled creation metadata
  - fee-recipient attribution metadata
  - `non_pump_mention`
  - unknown/unsupported layout
- Use the spike findings to map those surfaces into the existing evidence flow: keep creator-fee sharing, cashback claims, fee-recipient metadata, and mayhem/cashback creation flags distinct where source-backed, and leave mention-only or unknown layouts as negative/unknown evidence.
- Extend the Pump parsing or projection seam only where the source evidence is actually verifiable.
- Classify claim-like Pump surfaces into separate evidence classes instead of one merged fee-claim bucket.
- Persist the canonical Pump evidence through the existing event/evidence/opportunity flow.
- If the data is source-backed and deterministic, surface it in alert payloads as a labeled Pump evidence category.
- Update downstream prompt-pack files so they describe the implemented Pump evidence taxonomy instead of the older narrow fee-claim framing.
- Update the post-task runbook so later bundles reference the live Pump contract and the correct prompt ordering.

### Out of Scope

- Rewriting the Bags fee-claim listener into a generic Pump adapter without proof.
- Adding a new schema table just to hold Pump fee surfaces.
- Treating PumpSwap as a separate platform.
- Allowing mention-only traffic or ambiguous account mapping to become claim proof.

### Non-Goals

- Heuristic attribution, unsupported creator-wallet inference, or alerting on unrelated transfers.

### Assumptions Allowed

- If a claim-like Pump surface cannot be verified from source data, it should remain `unknown` or `inconclusive` rather than being forced into a false positive.

## 5) Behavior Contract

1. **Current behavior:** Pump launch and migration evidence already flow through the direct parser/lifecycle seam.
2. **Required behavior:** Pump fee-like surfaces are split into distinct evidence classes and can be observed, persisted, and alerted on without flattening the taxonomy.
3. **Input/Output contract:** the build should preserve source signature, slot, account/recipient hints, and confidence taxonomy, with `pumpfun` as the platform and route-family detail left intact.
4. **Integration points:** Pump parser/lifecycle, canonical persistence, alert routing, prompt-pack files, and runbook alignment.
5. **Risk notes:** false creator attribution, cashback ambiguity, mayhem-mode layout drift, and accidental overclaiming of fee coverage.

## 6) Implementation Rules

- Use discriminator-, account-, and layout-backed evidence; do not classify a Pump fee surface by names, suffixes, or recipient guesses alone.
- Keep `non_pump_mention` as negative evidence only.
- Preserve `route_platform="pumpfun"` and the existing route-family split; do not rename PumpSwap into a separate platform.
- Prefer additive evidence records and payload fields over new tables or a parallel worker loop.
- When the source is not sufficient, emit `unknown`, `inconclusive`, or `route_unavailable` as appropriate instead of forcing a claim.

## 7) Verification Plan

```bash
poetry run python playground/tests/spike_pumpfun_curve_lifecycle_and_adapter.py
poetry run python playground/tests/pumpfun_fee_claim_observability_spike.py --mode fixture
poetry run pytest tests/ playground/tests/ -k 'pumpfun or lifecycle or trader or router or fee_claim or cashback or mayhem' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: the spike distinguishes creator-fee sharing from cashback and mayhem metadata; `non_pump_mention` remains negative evidence; unsupported layouts stay unknown-safe; alert/routing behavior remains gated; downstream prompt files and the runbook match the implemented contract.

## 8) Deliverables

- Pump fee-surface spike and fixtures
- Any required Pump parser/lifecycle/persistence/alerting code changes
- Updated prompt-pack files for Pump 13/14/14a+ and the post-task runbook
- Updated discrepancy-log entry if the implemented taxonomy changes prior assumptions
- Verification output proving the new contract

## 9) Blocking Conditions

- If the source evidence cannot verify a claim-like Pump surface, stop and mark it `DEFER` or `INCONCLUSIVE` rather than inventing an adapter.
- If aligning downstream prompts would contradict the live implementation contract, update the prompt pack before expanding scope.
- PRD remains authoritative.

## 10) Traceability Map

Pump direct parse → lifecycle projector → claim-surface taxonomy → canonical persistence → alert presentation → prompt-pack/runbook alignment.

## 11) Mandatory Claim Verification Gate

Re-check the live parser output, lifecycle projection, current `FeeClaimListener` scope, and the source Pump docs before calling anything a verified fee claim. If the evidence only supports a distinct creator-fee sharing or cashback class, preserve that distinction.

## 12) Detailed Behavior and Pattern References

- **Pump parser metadata:** Pattern reference: `src/degenscope_v2/pumpfun/parser.py:134-148` — source `create` parsing already carries mayhem/cashback flags.
- **Pump lifecycle projection:** Pattern reference: `src/degenscope_v2/pumpfun/lifecycle.py:69-165` — direct-lane Pump evidence projects into canonical lifecycle states and route families.
- **Fee listener scope:** Pattern reference: `src/degenscope_v2/monitoring/fee_claim_listener.py:1-139` — Bags Fee Share V2 listener pattern only.
- **Prompt-14 contract:** Pattern reference: `Resources/prompts/modern_degenscope_prompt_pack/14_pumpfun_fee_claim_observability_spike.md:15-16` — current prompt should be updated to reflect the broader Pump surface taxonomy and remain source-backed.
- **Spike proof:** Pattern reference: `playground/tests/pumpfun_fee_claim_observability_spike.py` and `playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` — the live seam currently distinguishes creator-fee sharing, cashback claims, fee-recipient attribution, mayhem/cashback creation flags, `non_pump_mention`, and unknown layouts.
- **Prompt-pack/runbook sync:** Pattern reference: `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md` — downstream verifier guidance must stay aligned with the live Pump contract.
