# Ordered Event-Family Cutover

> **Post-cutover status (2026-07-16) — LANDED with owner corrections.**
> Production outcome differs from the original staged dual-owner plan:
> - All product `alert_family_modes` are `live`; EI `IntelligenceAlertEnqueue` is sole social product Telegram owner.
> - Legacy F1/F2/F3/reverse delivery was **fully deleted** (prompt `21`); **no** rollback flags / suppress adapters.
> - Dual-delivery / `evaluation_mode` knobs deleted (not parked false).
> - `HIGH_ALPHA_AUTHOR_SIGNAL` wired fail-closed via `author_alpha/qualification.py`.
> - `new_launchpad_tweet` → EI observation ingest; exact CA skips Role A/S Groq.
> - Remaining work for this series: docs honesty (`22`), closure residual scan (`23`), ScopeForge/legacy-table reader cleanup.
> Treat sections below that mention rollback adapters, dual-delivery windows, or retaining evaluation tables as **historical plan text** superseded by `03_discrepancy_log.md` (2026-07-16 cutover entries).

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_20`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_19` GO rows; execute only families individually marked GO
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-09`, plan todo `cutover-cleanup`
- **Owner Intent / Done-when:** EI sole Telegram owner for live families; high-alpha fail-closed; no dual-delivery; soak evidence recorded (rollback flags explicitly rejected by owner)
- **Allowed production change:** typed enable/config routing, alert-family activation, discrepancy log, focused tests (no permanent legacy suppress adapters)

## 2) Objective and Business Context

Move production ownership gradually: token-linked social, market-confirmed, narrative, then high-alpha author signals. Cleanup is separate and forbidden until all required families are stable. TwitterFetcher ingress remains operator-curated upstream — stage 4 does **not** enable intelligence-side monitor mutation.

## 3) Investigation Findings Matrix

| Stage | Gate |
| --- | --- |
| 1 `SOCIAL_CATALYST_EARLY` + risk if GO | Prompt `19` family GO |
| 2 `SOCIAL_MOVE_CONFIRMED` | Stage 1 soak + family GO |
| 3 `NARRATIVE_EMERGENCE` | Stage 2 soak + narrative GO |
| 4 `HIGH_ALPHA_AUTHOR_SIGNAL` | Stage 3 soak + alpha GO (`19` §23); **no** intelligence TF mutation (`19` §24) |

## 4) Codebase Anchors

- Prompt `19` completion matrix and scoreboard
- `src/degenscope_v2/intelligence/` coordinator/evaluation/enqueue/subscriptions
- `src/degenscope_v2/social/substrate_service.py` compatibility path
- `src/degenscope_v2/web/routes/twitterfetcher.py`
- `src/degenscope_v2/alerting/argus_delivery.py`, `alert_router.py`
- `config/config.yaml`, `core/config.py`
- Pack `03_discrepancy_log.md`

## 5) Scope Contract

**In:** typed per-family modes `evaluation|live|disabled`; one producer ownership switch; Argus budgets; rollback; stage soak/metrics; `HIGH_ALPHA_AUTHOR_SIGNAL` activation last (reads 16b snapshots only); flip `event_intelligence.coordination_suppression_enabled` only after prompt-`19` coordination GO (recorded as policy suppression outcome, never silent drop).

**Out:** deleting old code/schema/config, enabling NO_GO/HOLD family, remote deployment without owner request, trading changes, or simultaneous dual delivery.

## 6) Behavior Contract

1. Activate one stage at a time; later stage cannot begin until prior stop condition and discrepancy entry complete.
2. For a live family, legacy equivalent becomes non-delivering while compatibility reads remain.
3. Idempotency/dedupe spans old/new during transition; restart cannot double-send.
4. Rollback restores prior legacy delivery without losing intelligence facts.
5. Argus suppression remains a recorded policy outcome.
6. Intelligence does not mutate TwitterFetcher monitors at any stage; stage 4 activates `HIGH_ALPHA_AUTHOR_SIGNAL` from 16b snapshots only.
7. Coordination suppression enablement requires `19` §21 GO; rollback sets `coordination_suppression_enabled: false` (metadata-only) without losing coordination observations.

## 18) Prompt 18 Evaluation Handoff (consume)

Before any stage activation:

- Soak must have run with `event_intelligence.enabled: true` and
  `evaluation_mode: true` (prompt 18 landed config). Legacy substrate remains
  delivery owner until this prompt's family GO + stage soak in prompt `20`.
- Consume `playground/out/event_intelligence_cutover/scoreboard.json` +
  `coordination_gate_candidate.json` from runtime export (not replay-only).
- `evaluation_mode: false` and `alert_family_modes: live` are **this prompt's
  forbidden scope** — only prompt `20` may flip them per-family after GO rows.
- Do not delete `intelligence_legacy_substrate_decisions` or comparison tables;
  prompt `21` cleanup retains evaluation facts for audit.

## 7) Spike Contract

Prompt `19` GO matrix is binding. Live soak does not repair a NO_GO family; return to its owning implementation/spike prompt.

## 8) Implementation Rules

- Typed Pydantic config; safe defaults remain evaluation/disabled.
- Record each behavioral flag, evidence, and rollback in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`.
- Preserve the user’s current `alert_router.py` diff and Bags Social Lead.

## 9) Verification Plan

For each stage:

```bash
poetry run pytest -q tests/test_intelligence_cutover.py tests/test_intelligence_alert_contracts.py tests/test_social_substrate_integration.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Run the accepted bounded soak command from prompt `19`; require zero duplicate sends, budget correctness, healthy backlog, SLO report, and rollback drill before next stage.

## 10) Acceptance Evidence Contract

Report per stage: GO artifact, flags before/after, sole delivery owner, soak metrics, duplicate count, rollback proof, commands, and any stage left disabled.

## 11) Deliverables

- Per-family routing/config and compatibility ownership changes.
- Cutover/rollback tests and discrepancy entries.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Ordered activation | per-family modes | stage tests/soak | disabled families named |
| One delivery owner | compatibility switch | duplicate tests | cleanup `21` |
| Rollback | flags/adapter | rollback drill | none |
| Tweet preview invariant | plain fxtwitter URLs + pinned `LinkPreviewOptions` | `test_social_alert_link_preview.py` + live soak (`19`) | do not revert to embedded status URLs |

## 13) Mandatory Claim Verification Gate

Before each stage, re-open its prompt `19` GO row, live routing/config/budgets, prior-stage soak, and dirty worktree. Confirm one producer owner and rollback. Record discrepancies before edit; never activate from an earlier/stale scoreboard.

## 14) Prompt 12 Market-First Handoff (consume)

For stage 2 `SOCIAL_MOVE_CONFIRMED`:

- Delivery owner switch targets `MarketBridgeService` / `EventCoordinator.evaluate_market_observation` outcomes — **not** a new producer rewrite.
- While activating, keep ScopeDex/Pump/Bags/Gecko **legacy** movement/catalyst hooks non-delivering for that family only; do not delete until `21`.
- Preserve evaluation→live flip via typed family mode; default remains evaluation/non-delivering until this stage’s GO + soak.
- Bags/Pump already start under `event_intelligence.enabled` without trading — cutover must not re-gate them behind `trading.enabled` alone.
- Idempotency spans EI market-eval claims (`intelligence_market_eval_claims` / Redis) and legacy F3/reverse dedupe during the dual-owner window.

## 15) Prompt 13a Narrative Handoff (consume)

For stage 3 `NARRATIVE_EMERGENCE`:

- Activate only after prompt `19` narrative **delivery** GO (requires `14` product contracts + 13a decision path). Decision-eligible `ALERT_NOW` from Role N alone is not live Telegram.
- Flip ownership via typed family mode + `event_intelligence.narrative_enabled`; default remains `false` / evaluation / non-delivering.
- Sole producer is `NarrativeBridgeService` / `NarrativeEventService` outcomes with mint-gated association — do not invent a parallel clusterer or revive dormant `narrative.meta.v1`.
- Keep market-bridge Role B token-event only (`EventFamily.NARRATIVE` skipped in market candidate pool); do not route narrative family through market-confirmed delivery.
- Idempotency spans intelligence narrative decisions (`narrative_key` / event+decision ids) and any legacy narrative-adjacent hooks during dual-owner window; soak must show zero duplicate Telegram.
- Rollback: disable family mode + `narrative_enabled` without dropping persisted clusters/Role N claims (facts retained for replay).

## 16) Prompt 13c Media Handoff (consume)

Media is **decision enrichment**, not a product family. After prompt `19` §22 media GO:

- Do **not** invent a Telegram family owned by media OCR alone.
- `event_intelligence.media_enabled` ships `true` after 13c verification; keep it on during cutover unless rollback is required (disable without dropping `intelligence_media_extractions` / revision claims).
- Telegram abstain from **coordination media similarity** still requires `19` §21 coordination GO then `coordination_suppression_enabled` flip — media fingerprints already reduce independence metadata (prompt 13c); suppression enablement stays this prompt’s coordination stage.
- Preserve `product_collision` → `content_exclusion` / `modality_conflict` from SQLite-claimed `reevaluate_after_media`; do not weaken that gate when activating families that consume media-backed reason codes.
- Rollback: set `media_enabled: false` (bridge unwires); SQLite extractions/claims retained for replay.

## 17) Prompt 16b / 17b Handoff (consume)

Author alpha (16b) is production-complete and **enabled** (`author_alpha_enabled: true`). Operator integration (17b) is **landed** — read/export/ingest only; no TwitterFetcher subscription mutation.

**Landed 17b modules:** `AuthorCurationAuditService`, `GrokDossierIngestService`, `AuthorCurationWorker` under `intelligence/author_alpha/`; config keys `author_curation_audit_*` + `author_dossier_*`; tests `tests/test_intelligence_author_curation.py`.

**Stage 4 (`HIGH_ALPHA_AUTHOR_SIGNAL`) must:**

- Flip `HIGH_ALPHA_AUTHOR_SIGNAL` from `disabled` only after prompt `19` §23 GO and prior stage soak
- Consume 16b snapshot lower bounds on the alert path via `AuthorAlphaService` — never recompute posteriors at cutover
- Preserve neutral-unknown prior for authors without measured snapshots (`exploration_eligible`)
- **Not** enable intelligence-side monitor `POST`/`PATCH`/`DELETE` — ingress remains operator-curated upstream

**Rollback:** `author_alpha_enabled: false` stops worker ticks and hot-path reads (neutral prior); `HIGH_ALPHA_AUTHOR_SIGNAL: disabled` restores pre-stage-4 alert posture.

See `03_discrepancy_log.md` §2026-07-13 (16b, 17a/17b rescope).


## 18) Prompt 26 Soak Feedback Forensics Handoff (consume before family flips)

Prompt `26` landed EI false-positive hardening under dual-delivery. Family cutover **inherits** these contracts; do not weaken them when flipping modes:

1. **Semantic fail-closed:** `major_asset` / `non_crypto` / `equity_headline` / protocol-product / reply-context abstains stay hard gates on ALERT_NOW / ARM.
2. **Mint-pick:** Prefer lived-book + copycat mcap/ratio sanity; launchpad origin = mint suffix + optional **on_curve** dexId boost only. Migration venues are not launchpad labels.
3. **Movement ≠ mint-pick:** Activate `SOCIAL_MOVE_CONFIRMED` / `SOCIAL_CATALYST_EARLY` only with non-dormant + upward multi-TF evidence already enforced in `DecisionAggregator`.
4. **Dual-delivery reality (historical):** Under the pre-cutover soak, Telegram could still show F2 rows when EI abstained. **After 2026-07-16 cutover, F2 product enqueue is deleted** — score live Telegram on EI families (+ Bags Social Lead / catalyst) only.
5. **Content exclusion:** Keep author denylist global; do not restore keyword matching on `working_set_evidence` as a cutover “fix.”
6. **No TF mutation:** Denylist/dossier remain operator/config paths (17b contract).

Per-family disable (`alert_family_modes: disabled`) remains the only Telegram off-switch; do not restore deleted F1/F2/F3/reverse producers as “rollback.”
