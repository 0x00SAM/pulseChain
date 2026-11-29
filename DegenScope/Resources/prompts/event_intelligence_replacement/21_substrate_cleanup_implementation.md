# Legacy Social Substrate Retirement and Cleanup

> **Post-cutover status (2026-07-16) — LANDED (owner-accelerated).**
> Delivery orchestration deleted: `SocialAlertEnqueue` / `maybe_enqueue_f*`,
> `movement_reactions`, `armed_watch`, `materiality_gate`, `forward_paths`,
> `pair_resolution`, `reverse_lookup`. Substrate = working-set ingest +
> evidence reads + GroqRoleGates reused by EI. ScopeDex/Pump → EI market bridge
> only. Clean-slate schema dropped unused `entity_graph_*` /
> legacy `narrative_cluster_*` / evaluation comparison tables; retention ≤30d.
> **Still open for `22`/`23`:** ScopeForge SQL against dropped
> `narrative_cluster_*`; offline `analysis/entity_graph.py`; historical
> `SCOPE_SOCIAL_*` formatter branches (no producer); playground scoreboard
> scripts that import deleted `intelligence/evaluation/`.
> Sections that require retaining prompt-18 evaluation tables or dual-delivery
> rollback windows are **superseded**.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_21`
- **Task Type:** `refactor`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `20` (EI sole-owner posture)
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-09`, plan todo `cutover-cleanup`
- **Owner Intent / Done-when:** obsolete F1/F2/F3/reverse orchestration and shims are removed without deleting shared evidence or Bags Social Lead
- **Allowed production change:** legacy social orchestration/config/schema consumers proven obsolete, lifecycle wiring, tests/docs references

## 2) Objective and Business Context

Remove duplicate decision ownership only after production cutover. Delete by verified consumer graph, not name similarity.

## 3) Investigation Findings Matrix

| Candidate | Rule |
| --- | --- |
| F1/F2/F3/reverse orchestration | Remove only when replacement owns equivalent outcomes |
| Compatibility adapter | Remove only after rollback window/owner approval |
| Working-set/evidence helpers | Keep if catalyst/intelligence still consumes |
| Role A/B | Preserve in Event Intelligence |
| Bags Social Lead/profile enrichment | Preserve |
| Retired outbound/Role C1/shadow paths | Do not reintroduce |
| `new_launchpad_tweet` EI dual-lane | Enable only here / explicit lane-widen after cutover; until then treat missing EI as expected (`EIR-SOAK-ING-01`) |

## 4) Codebase Anchors

- `src/degenscope_v2/social/substrate_service.py`, `forward_paths.py`, `armed_watch.py`, `movement_reactions.py`, `reverse_lookup.py`
- `src/degenscope_v2/social/working_set_ingest.py`, `social_alert_enqueue.py`
- `src/degenscope_v2/web/main.py`, webhook route
- `src/degenscope_v2/catalyst/` consumers
- `config/config.yaml`, `core/config.py`, persistence schema/migrations
- Prompt `20` stage/rollback evidence

## 5) Scope Contract

**In:** consumer graph; deletion of obsolete orchestration/shims/flags/tests; trigger/config/schema cleanup only when no live/history reader needs them; lifecycle simplification; stale comments/docs pointers; **optional lane-widening** to call `_intelligence_dual_lane_ingest` for `new_launchpad_tweet` once family cutover proves EI can own launchpad outcomes (finding `EIR-SOAK-ING-01` / `25_spike_artifact_reference.md`).

**Out:** intelligence contracts, Role A/B, catalyst evidence, Bags Social Lead, historical durable facts needed for audit, unrelated social cleanup, or destructive migration without retention proof.

## 6) Behavior Contract

1. No two production decision paths remain for replaced families.
2. All queue/callback/alert producers and consumers remain contract-consistent.
3. Historical rows remain readable or migrate with explicit reversible proof.
4. No import/config/log/schema reference to deleted symbols remains.
5. Intelligence replay, restart, Redis outage, cutover rollback window, and active alerts remain healthy.
6. Telegram tweet preview contract survives cleanup: plain fxtwitter status URLs in message body + pinned first-tweet preview (`social/tweet_embed.py` helpers; `matching_items_from_alert_payload` including catalyst `tweet_bullets`).

## 15) Prompt 18 Evaluation Tables — SUPERSEDED (owner 2026-07-16)

Owner clean-slate decision: **drop** dual-delivery / evaluation comparison
tables from `schema.sql` (no multi-year audit retention of soak comparison
rows). Migration history collapsed to `001_clean_slate_baseline.sql`.

| Table | Status |
| --- | --- |
| `intelligence_legacy_substrate_decisions` | Removed from clean-slate DDL |
| `intelligence_evaluation_comparisons` | Removed |
| `intelligence_evaluation_disagreements` | Removed |

Do **not** re-add these tables in `22`/`23` unless a new measurement spike
requires them. Historical soak JSON under `playground/out/` remains the audit
artifact surface.

## 7) Spike Contract

No provider spike. If table deletion/maintenance behavior is uncertain, run a bounded fresh/upgrade DB spike first; do not drop data speculatively.

## 8) Implementation Rules

- Use `rg` consumer proof before deletion; remove tests only when replaced by stronger contract tests.
- Keep migrations forward-safe; never edit historical migration files.
- Record deletions/rollback in discrepancy log.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_*.py tests/test_catalyst_corroboration_regression.py tests/test_social_alert_link_preview.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "forward_f1|forward_f2|armed_watch|reverse_lookup" src config
git diff --check
```

Classify every remaining match as intentional or fix it; run migration fresh/upgrade tests and restart/replay.

## 10) Acceptance Evidence Contract

Report deleted/retained symbols with consumer proof, migration/config changes, tests/gates, rollback window, and Bags/Role A/B/catalyst preservation.

## 11) Deliverables

- Bounded deletion/refactor and replacement tests.
- Discrepancy-log cleanup entry.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Remove duplicate orchestration | deletions/wiring | consumer rg/tests | none |
| Preserve shared contracts | retained modules | regression suites | docs `22` |
| Safe schema/config cleanup | migration/config | fresh/upgrade tests | none |

## 13) Mandatory Claim Verification Gate

Re-open prompt `20` evidence and every candidate file’s complete consumer graph. Confirm all required families are live/stable and rollback window permits removal. If any consumer or family is unresolved, stop that deletion and record it in `03_discrepancy_log.md`.

## 14) Prompt 12 Parallel-Hook Cleanup Map (consume)

Prompt `12` intentionally left **parallel** producers. Delete only after `20` stage-2 soak proves EI market-first is sole delivery owner:

| Legacy surface | EI replacement (retain) | Cleanup rule |
| --- | --- | --- |
| `movement_reactions` / F3 hooks in ScopeDex/Pump | `market_observation_from_*` → `MarketBridgeService` | Remove F3 enqueue only when `SOCIAL_MOVE_CONFIRMED` live + soak |
| `armed_watch` / `reverse_lookup` orchestration | `CandidatePolicy.rank_social_candidates` + coordinator re-eval | Remove orchestration; keep shared evidence helpers if catalyst/EI still read |
| Gecko catalyst-only path | Parallel EI `market_observation_from_gecko` consumer | Do not delete catalyst registration; remove only duplicate alert eligibility if any |
| Bags launch callback ordering | Typed launch observation beside persist/canonical | Preserve Bags Social Lead / profile enrichment |

Do **not** remove `MarketBridgeService`, migration `037`, or market-eval claims. Do **not** reintroduce outbound search / Role C1.


## 16) Prompt 26 Soak Feedback Forensics Cleanup Implications — UPDATED

Cutover completed: F2 product enqueue and `pair_resolution.py` are gone.
`signal_ranking.py` / mint-admit helpers remain where EI mint-pick still uses them.

Preserve shared helpers reused by EI mint-pick: `admit_recognized_launchpad_mint`,
`LaunchpadRegistry` on_curve ids, `passes_copycat_market_quality_gate`,
content-exclusion author denylist. Do not collapse keyword exclusion back onto
`working_set_evidence`.
