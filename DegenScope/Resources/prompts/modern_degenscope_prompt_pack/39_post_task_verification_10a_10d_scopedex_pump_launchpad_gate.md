# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Telegram Ingest, Pump Delivery, and Launchpad Gating

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after completed `10a` through `10d` task work is accepted for the subset being verified
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Verify the completed ScopeDex/Pump/launchpad gate bundle, fix only confirmed regressions, and keep the remaining prompt chain aligned with the actual ingest, delivery, and lineage decisions.

## 2) Objective and Business Context

This is the verification pass for the Telegram ingest and delivery cluster:

- `10a_scopedex_identity_mint_pair_pool_earliest_ingest.md`
- `10b_scopedex_structured_ws_candidate_extraction.md`
- `10c_pump_dedicated_trigger_formatter_bounded_delivery.md`
- `10d_launchpad_lineage_gating_registry_and_enrichment_line.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/modern_degenscope_prompt_pack/39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md` for the completed 10a through 10d task subset and update any later prompt-pack files or the runbook where needed to align with the changes and decisions we have made so far.

Primary goals:

1. Verify the completed 10a–10d work against the Telegram audit, PRD/TDD, `prompt_structure.md`, and the task prompts themselves.
2. Confirm the ingest boundary, candidate extraction, Pump activation, and launchpad lineage contracts are implemented as written, not as assumed.
3. Fix only confirmed defects inside the 10a–10d bundle and update later prompt-pack files or the discrepancy log in place when implementation reality changed.

Prompt-chain alignment rule:

- Keep continuity updates inside existing prompt-pack files, the discrepancy log, and the runbook.
- Do not create separate handoff artifact files.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/production_integrity_remediation/10a_scopedex_identity_mint_pair_pool_earliest_ingest.md`
- `Resources/prompts/production_integrity_remediation/10b_scopedex_structured_ws_candidate_extraction.md`
- `Resources/prompts/production_integrity_remediation/10c_pump_dedicated_trigger_formatter_bounded_delivery.md`
- `Resources/prompts/production_integrity_remediation/10d_launchpad_lineage_gating_registry_and_enrichment_line.md`
- `src/degenscope_v2/scopedex/client.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/contracts/identity.py`
- `src/degenscope_v2/pumpfun/runtime.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/calibration.py`, `src/degenscope_v2/pumpfun/attention.py`, `src/degenscope_v2/pumpfun/live_sampler.py`
- `src/degenscope_v2/scopedex/lineage.py`, `src/degenscope_v2/alerting/message_formatter.py`
- `config/launchpads/bsc.yaml`, `config/launchpads/solana.yaml`, `config/scopedex/presets.yaml`
- `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json`
- `playground/out/dexscreener_spike/transport_decoder_report.json`
- `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json`
- `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json`
- `playground/out/dexscreener_spike/launchpad_fields_probe.json`

## 4) Scope Contract

### In Scope

- Verify task docs, dependencies, filenames, claims, headings, anchors, and discrepancy mappings for 10a–10d.
- Validate mint vs pair vs pool typing, structured candidate extraction, Pump dedicated triggers/formatter activation, and launchpad lineage gating.
- Verify that the Pump `shadow_mode` semantics and lineage status line match the live code and the audit decision surface.
- Verify that later prompt assumptions are updated in place if any of the completed tasks changed a shared contract.

### Out of Scope

- New production features beyond the 10a–10d subset.
- Broad refactors not required to correct a confirmed gap.
- Treating formatter work as a fix for ingest/root-cause bugs.

### Non-Goals

- Rewriting the 10e–10i bundle unless the verified 10a–10d behavior changed a shared assumption.
- Hiding gaps by claiming the verifier already ran on tasks it did not inspect.

## 5) Behavior Contract

The verification must enforce all of these:

1. Typed ingest identity remains mint vs pair vs pool at the earliest boundary and does not rely on Telegram formatting to recover correctness.
2. Structured WS candidate extraction does not harvest arbitrary payload text, passes valid structured fixtures, and was spike-validated on this checkout (iterate decode/field paths if assumed keys differ — do not accept STOP-without-fix).
3. Pump listener and intelligence semantics remain separate; `shadow_mode` is not misrepresented as a promotion switch.
4. Dedicated Pump triggers and livestream-aware formatting are present where the task promised them, or an exact config blocker is documented.
5. Launchpad-gainer discovery uses per-chain m5 presets with `minLaunchpadProgress=1` and activity floors (no liquidity/volume/sells floors); post-enrich `launchpad_member` gate requires eligible lineage + matched launchpad when the chain has registry entries (graduated eligible); Solana `launchlab`/`printr` entries are spike-verified rather than invented; every Tier-1/2 body renders the lineage status line.
6. Python changes continue to follow the repo-local baseline: typed boundaries, structured redacted logs, absolute `degenscope_v2.*` imports, explicit errors, lifecycle ownership, and Poetry gates.
7. Later prompt files and the discrepancy log are updated in place when the verified implementation changes a shared assumption.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
poetry run pytest tests/ playground/tests/ -k 'scopedex or pumpfun or lineage or candidate or extraction or gate or alert' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

For Python source changed in the bundle, run the source gates against changed production code under `src/`. Tests and spikes stay in the pytest/spike lane unless the task explicitly changed production code there.

Assertions:

- pool/pair keys never re-enter mint-facing persistence or Argus planning;
- Solana invalid-address skips are materially reduced by structured extraction;
- Pump dedicated triggers are distinct from generic analyzer delivery;
- launchpad status lines and launchpad-member lineage gating match the live branch;
- any exact blocker is reported as a blocker, not guessed around.

## 7) Deliverables

- Findings-first verification report.
- Prompt-pack updates for any downstream files affected by the 10a–10d decisions.
- Discrepancy log updates for every confirmed drift.
- Evidence paths for the spike or test commands that proved the bundle shape.
- Python style-baseline compliance note listing applicable rules, changed paths, command results, and exceptions.

## 8) Blocking Conditions

Missing typed ingest identity, unstructured candidate extraction still present, `shadow_mode` semantics misrepresented, launchpad labels invented without a spike-backed probe, Python changes that contradict `prompt_structure.md` or `AGENTS.md`, a skipped mandatory source gate without cause, or missing prompt-chain updates for changed assumptions blocks completion.

## 9) Traceability Map

Telegram audit §P -> 10a–10d bundle -> tests/spikes and live code -> Python style baseline check -> downstream prompt updates -> runbook synchronization.

## 10) Mandatory Claim Verification Gate

Re-verify the actual filenames, symbols, tests, measured outcomes, and affected Python boundaries before marking the 10a–10d bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code, stop, record the prompt claim, observed reality, and proposed adjustment or blocker, and update `03_discrepancy_log.md` before proceeding.

## 11) Verification record (2026-07-03, re-run after `10d` + launchpad-gainer consolidation)

**Subset verified:** `10a`, `10b`, `10c`, and **`10d` accepted** (D69 resolved).

| Check | Result |
| --- | --- |
| Typed ingest identity (`10a`) | **PASS** — `contracts/identity.py`, enqueue classification, `pool_key_not_mint` gate, enrich mint-only, `social/argus_ravn_response.py` fail-closed via `resolve_scopedex_alert_mint` |
| Structured WS extraction (`10b`) | **PASS** — `_extract_candidates` uses structured `baseToken.address` / `pairAddress` only (no regex); `discover_preset` passes `preset.enrich_kind`; spike artifacts present with `PROCEED` / `root_cause_confirmed` / replay acceptance |
| Pump dedicated triggers (`10c`) | **PASS** — `PUMP_ATTENTION` / `PUMP_ATTENTION_ANALYZER` / `PUMP_DIRECT_LAUNCH` / `PUMP_DIRECT_LAUNCH_ANALYZER` in `alerting/argus_delivery.py`, `pumpfun/worker.py`, `pumpfun/alert_payload.py`; `alert_router.py` `PUMP_ALERT_TRIGGERS` branch; `format_pump_attention_message` / `format_pump_direct_launch_message`; soak-calibrated budgets (2/1/3/1) in `config/config.yaml`; viewer≥6 or qualify enqueue gate; `shadow_mode: true` enables intelligence (not promotion switch) |
| Launchpad lineage gating (`10d`) | **PASS** — five enabled `*_launchpad_gainers_m5` presets (`lineage_gate: launchpad_member`, m5 + `minLaunchpadProgress=1` + `txns.h24.min=300`, no liquidity/volume/sells); `passes_launchpad_member_gate` + worker skip `non_launchpad_lineage`; graduated eligible; `format_lineage_status_line` on Tier-1/2 bodies; spike-backed `launchlab`/`printr` in `solana.yaml`; `primary_launchpad_id` on lineage evidence. Policy: any launchpad token (not BSC four.meme-only). |
| Python gates on bundle diff | **PASS** — `mypy`, `black`, `ruff` on `src/` |
| Focused tests (`10a`–`10d`) | **PASS** — identity/extraction/pump/lineage/formatter/preset tests including `tests/test_scopedex_gainer_presets_m5.py`, `tests/test_lineage_status_line_formatter.py`, `tests/test_scopedex_lineage.py` |
| Broad pytest filter | **PARTIAL** — 257 passed / 9 failed in scopedex/pumpfun/lineage/alert filter; **1 bundle regression fixed** (`test_scopedex_preset_registry_loads_versioned_file`). Remaining failures pre-existing outside bundle (`test_scopedex_chain_profile_registry_loads_versioned_file` / scopealert action-surface notes when `external_bot_templates` present; alert-worker cursor; playground alert-lane/fee-claim/analyzer rendering) |

**10b spike evidence (this checkout):**

- `playground/out/dexscreener_spike/transport_decoder_report.json` — `PROCEED`
- `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` — `root_cause_confirmed` (regex invalid-address **8** vs structured **1** on fixtures; structured valid mint **3**)
- `playground/out/scopedex_ws_candidate_extraction_audit/extraction_replay_report.json` — `PROCEED` with `production_client` extractor (regex **17** vs structured **4** candidates; binary unstructured → `[]`)

**10c activation evidence (this checkout):**

- `playground/out/pumpfun_bounded_delivery_activation/enablement_checklist.json` — steps 5–6 **implemented**
- `playground/out/pumpfun_bounded_delivery_activation/post_fix_replay.json` — code-fix counterfactual + unit-test evidence (historical soak DB predates deploy)
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_pump_alert_formatting.py`, `tests/test_pumpfun_livestream_enrichment.py`

**10d lineage / discovery evidence (this checkout):**

- `playground/out/scopedex_launchpad_gainers_filter_probe/spike_report.json` — preferred WS URLs without sells/liquidity/volume
- `playground/out/launchpad_lineage_gating/probe_summary.json` — filter contract + enabled preset list
- `playground/out/dexscreener_spike/launchpad_fields_probe.json` — launchlab/printr `launchpadIds` + graduated venues
- `config/scopedex/presets.yaml`, `config/launchpads/solana.yaml`, `scopedex/lineage.py`, `scopedex/worker.py`, `alerting/message_formatter.py`

**Live module correction:** Argus planner is `src/degenscope_v2/social/argus_ravn_response.py`, not `intelligence/argus_ravn_response.py` (D66).

**Follow-up (owned, not abandoned):**

| Gap | Owner prompt | Required outcome |
| --- | --- | --- |
| `consume_direct_event_cursor` → `process_flow_window` (unlock qualify + `PUMP_DIRECT_LAUNCH`) | **`10e` Change 4** | Fixture-backed flow windows; incomplete windows stay suppressed (D70) |
| Live soak: `PUMP_*` in `alerts_sent`, `viewer_velocity` complete > 0, `pump_flow_windows` > 0 | **`10i` Change 4** | Refresh `playground/out/pumpfun_bounded_delivery_activation/post_fix_replay.json` |
| Optional live WS probe for preset-family skip reduction | bounded `scopedex_transport_decoder_spike.py --mode live` | Only if fixture-only evidence is insufficient |
| Populate alert `context_json` with `primary_launchpad_id` / `lineage_status` for non-Pump families | **`10g`** | Status line already renders; producers should pass lineage fields when available |

Redeploy readiness for Pump direct delivery requires **`10e` + `10i`** (or exact blockers), not documentation alone.
