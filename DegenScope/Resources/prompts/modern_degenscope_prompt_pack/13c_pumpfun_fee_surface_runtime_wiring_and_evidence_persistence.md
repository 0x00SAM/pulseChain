# TASK TITLE: Wire Pump.fun Fee-Surface Evidence Into Runtime Persistence and Alert Labels

## 1) Task Metadata

- **Task Type**: `implementation`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after prompt 13b is accepted
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Take the spike-backed Pump fee-surface taxonomy from 13b and wire it into the live Pump evidence flow so distinct claim-like surfaces are persisted, labeled, and surfaced without collapsing into one unsupported fee bucket.
- **Depends on**: prompt 13b Pump.fun fee-surface taxonomy and prompt-pack alignment
- **Blocks**: prompt 14 and later prompts until the runtime wiring is accepted

## 2) Objective and Business Context

Prompt 13b already proved that Pump.fun exposes multiple economically relevant claim-like surfaces and that they must remain distinct: creator-fee sharing, cashback claims, fee-recipient attribution, mayhem/cashback creation flags, `non_pump_mention`, and unknown layouts. This task is the actual production wiring step that converts that evidence map into runtime behavior.

The goal is not to rediscover the same surfaces with another spike. The goal is to connect the existing direct Pump parse/lifecycle seam, canonical evidence flow, persistence layer, and alert labels so the build can observe, classify, persist, and report those surfaces with provenance intact. Mention-only traffic remains negative evidence. PumpSwap stays the Dex family for migrated Pump tokens under `pumpfun_curve` and `pumpfun_pumpswap`; it is not a separate product branch.

The spike artifact from 13b is the contract oracle for this task:
`playground/tests/pumpfun_fee_claim_observability_spike.py` and
`playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` show which surfaces are source-backed, which are metadata-only, and which remain negative or unknown. Use that artifact to validate the runtime mapping, not to create a second discovery loop.

## 3) Codebase Anchors

- `Resources/prompts/modern_degenscope_prompt_pack/13b_pumpfun_fee_surface_taxonomy_and_prompt_alignment.md` — spike-backed taxonomy and evidence split.
- `src/degenscope_v2/pumpfun/parser.py` — direct Pump metadata and event classification seam.
- `src/degenscope_v2/pumpfun/lifecycle.py` — canonical lifecycle projection and evidence preservation.
- `src/degenscope_v2/persistence/store.py` — canonical persistence path for provider events, evidence, observations, and decisions.
- `src/degenscope_v2/alerting/alert_router.py` — alert labeling and delivery surface.
- `src/degenscope_v2/monitoring/fee_claim_listener.py` — Bags Fee Share V2 listener pattern only; do not reuse it as Pump coverage.
- `playground/tests/pumpfun_fee_claim_observability_spike.py` — existing regression oracle for the fee-surface split.
- `playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` — sanitized proof artifact for the live evidence classes.
- `Resources/prompts/modern_degenscope_prompt_pack/14_pumpfun_fee_claim_observability_spike.md` — downstream verifier that should check this wiring rather than rediscover it.
- `Tracked_Resources/modern_degenscope_prd.md:123-125 (§2.5)` — conditional Pump fee-claim product requirement.

## 4) Scope Contract

### In Scope

- Wire source-backed evidence categories through the existing Pump runtime path:
  - creator-fee sharing
  - cashback claims
  - fee-recipient attribution
  - mayhem-mode creation metadata
  - cashback-enabled creation metadata
  - `non_pump_mention`
  - unknown/unsupported layout
- Preserve provenance, source identifiers, and route-family information when those categories are persisted or rendered.
- Keep `pumpfun` as the platform and `pumpfun_curve` / `pumpfun_pumpswap` as route families.
- Label alert/persistence output with the evidence category instead of merging all claim-like surfaces into one generic fee signal.
- Leave mention-only traffic as negative evidence and unsupported layouts as unknown-safe.
- Extend the existing canonical evidence/event pipeline rather than introducing a parallel fee-surface table or a separate worker.

### Out of Scope

- Creating a new discovery spike for the same surfaces.
- Reusing Bags Fee Share V2 program IDs, heuristics, or adapters as Pump coverage.
- Treating PumpSwap as a separate platform.
- Heuristic attribution from names, suffixes, or recipient guesses.

### Non-Goals

- Forecasting creator wallets, inferring economics from ambiguous transfers, or adding a second Pump-specific claim bucket.

### Assumptions Allowed

- If a surface cannot be verified from source data, it stays `unknown`, `inconclusive`, or negative rather than becoming a false positive.

## 5) Behavior Contract

1. **Current behavior:** the direct Pump seam already parses launches, buys, sells, mention-only traffic, and unknown layouts.
2. **Required behavior:** the runtime path persists and labels the distinct fee-like surfaces from 13b without flattening them.
3. **Input/Output contract:** source signature, slot, mint/creator/recipient hints, route family, confidence, and evidence category remain explicit.
4. **Integration points:** parser, lifecycle projection, canonical persistence, alert router, and prompt-pack/runbook alignment.
5. **Risk notes:** false creator attribution, cashback ambiguity, mayhem layout drift, and accidental overclaiming of fee coverage.

## 6) Implementation Rules

- Use discriminator-, account-, and layout-backed evidence only.
- Keep `non_pump_mention` negative.
- Keep the runtime contract additive: new evidence labels are okay, but do not add a new fee-surface schema table unless a later prompt explicitly proves it is required.
- Preserve `route_platform="pumpfun"` and the existing route-family split.
- Do not add a new spike file or a second fixture suite for the same taxonomy split.
- If the source is insufficient, emit unknown-safe output rather than forcing a claim.

## 7) Verification Plan

```bash
poetry run pytest tests/ playground/tests/ -k 'pumpfun or fee_claim or cashback or mayhem or lifecycle or parser or trader' -q
poetry run python playground/tests/pumpfun_fee_claim_observability_spike.py --mode fixture
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: the runtime path keeps the 13b evidence split intact, mention-only traffic stays negative, unsupported layouts stay unknown-safe, and the existing spike artifact still matches the current live contract rather than a merged fee bucket.

## 8) Deliverables

- Runtime evidence-class wiring for the Pump fee-surface split.
- Parser/lifecycle/persistence/alert-label updates as needed.
- Focused regression tests proving the runtime contract.
- Updated prompt-pack references where the implementation contract changed.

## 9) Blocking Conditions

- If the runtime path still collapses distinct fee-like surfaces into one merged claim class, stop and fix the flattening.
- If a change would require a fresh discovery spike to justify the same surfaces, the prompt has drifted and must be corrected.
- PRD remains authoritative.

## 10) Traceability Map

13b spike-backed taxonomy → runtime wiring → canonical persistence and labels → downstream verification prompts.

## 11) Mandatory Claim Verification Gate

Before calling any Pump fee-like surface "wiring complete," re-check the live parser, lifecycle projection, persistence, and alert labels against the 13b spike artifact. If the implementation cannot preserve the distinct evidence classes, it is not complete.

## 12) Detailed Behavior and Pattern References

- **Spike oracle:** Pattern reference: `playground/tests/pumpfun_fee_claim_observability_spike.py` and `playground/out/pumpfun_fee_surface_taxonomy/spike_report.json` — the live contract split that this task must wire, not re-discover.
- **Direct Pump seam:** Pattern reference: `src/degenscope_v2/pumpfun/parser.py` and `src/degenscope_v2/pumpfun/lifecycle.py` — the existing runtime seam that should carry the evidence categories.
- **Canonical persistence:** Pattern reference: `src/degenscope_v2/persistence/store.py` — the shared event/evidence path, not a parallel fee-surface store.
- **Alert labeling:** Pattern reference: `src/degenscope_v2/alerting/alert_router.py` — labels should preserve evidence category and route family.
- **Listener scope:** Pattern reference: `src/degenscope_v2/monitoring/fee_claim_listener.py` — Bags listener pattern only; not Pump semantic reuse.
