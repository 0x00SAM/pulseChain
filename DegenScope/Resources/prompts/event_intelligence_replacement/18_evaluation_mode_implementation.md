# Side-by-Side Evaluation Mode and Cutover Scoreboard

> **Post-cutover status (2026-07-16) — SUPERSEDED for production runtime.**
> Owner decided EI is sole Telegram owner with **no** dual-delivery soak loop.
> Production deleted: `evaluation_mode` / `evaluation_dual_delivery_*` knobs,
> `intelligence/evaluation/` package, and evaluation comparison/disagreement
> SQLite tables (clean-slate schema). This prompt remains as **historical
> measurement design** only. Do not reintroduce dual-delivery or evaluation
> audit tables without a new owner-scoped spike. Scoreboard/replay tooling
> that still imports deleted modules is residual for prompts `22`/`23`.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_18`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `11`, `12`, `14`, `15`; include `13a/b/c`, `16b`, `17b` when audit export columns are in scope
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-08`, plan todo `cutover-cleanup`
- **Owner Intent / Done-when:** old and new decisions run on identical persisted observations, produce a durable scoreboard, and cannot duplicate delivery
- **Allowed production change:** intelligence evaluation service/config/persistence/metrics, narrow observation fanout, replay tooling, focused tests

## 2) Objective and Business Context

Measure precision, recall, token linking, latency, abstention coverage, and alpha decay before any new family becomes live. This is evaluation, not deleted shadow-Groq infrastructure.

## 3) Investigation Findings Matrix

| Finding | Required proof |
| --- | --- |
| Prior completion claims | Re-run; treat as hypotheses |
| Old/new comparison | Same event/revision/cutoff and explicit missingness |
| Duplicate risk | New engine cannot enqueue in evaluation mode |
| Cross-chain | Report Solana/BSC/TON separately |

## 4) Codebase Anchors

- All implemented `src/degenscope_v2/intelligence/` services
- Prompt-07 ledger: compare old/new on identical `observation_id` / `event_id` / `feature_cutoff_at`; use `sample_denominator` + `leakage_spec.json` for full-denominator scoreboard rows (alerted + abstained + suppressions); never treat working-set TTL rows as research truth
- Legacy `SocialSubstrateService` and social alert triggers
- `src/degenscope_v2/alerting/alert_router.py`, Argus delivery
- Corpus and all upstream verdict artifacts
- `src/degenscope_v2/shared/runtime_metrics.py`
- Prompt-`13b` landed modules: `src/degenscope_v2/intelligence/coordination/{fingerprints,classify,topology,adapters,bridge,service}.py`; table `intelligence_coordination_observations`; config keys `coordination_*` under `event_intelligence`; tests `tests/test_intelligence_coordination.py`
- Prompt-`13c` landed modules: `src/degenscope_v2/intelligence/media/*`; migrations `040_intelligence_media_extractions`, `041_intelligence_media_revision_claims`; `media_*` config; tests `tests/test_intelligence_media.py`; ASR EXCLUDED; media fingerprints reduce independence via `apply_media_fingerprint` (suppression still off)

## 5) Scope Contract

**In:** identical-observation fanout; old/new decision join; disagreement/adjudication queue; score vectors/counterfactuals; latency attribution; no-send guard; chronological/per-chain metrics; machine scoreboard export; coordination class confusion columns; independence-threshold sweeps on the **validation** split using prompt-`15` coordination joins + replay corpus (`EIR-LINGUA-RAID` etc.); emit `playground/out/event_intelligence_cutover/coordination_gate_candidate.json` (versioned thresholds — not live Telegram).

**Out:** activation, old-path changes/deletion, threshold tuning on final holdout, duplicate Telegram, or treating market movement as semantic truth.

## 6) Behavior Contract

1. Evaluation mode persists new decisions but hard-blocks Telegram delivery and **does not mutate TwitterFetcher monitors** (ingress is upstream; denylist is local config).
2. Comparison key includes observation/event revision and cutoff; unmatched/missing rows remain explicit.
3. Pre-register metrics/splits: token precision/Recall@K, event precision/recall, Telegram-budget precision, false alerts/day/chain, selective precision/coverage, calibration, duplicates, lead time, latency.
4. Purge overlapping token/author/creator/narrative/campaign groups across chronological blocks.
5. Report CIs/paired comparisons and each active chain/launchpad separately.
6. Jupiter and ANSEM are mandatory named rows.
7. Coordination-gate candidate thresholds are selected on validation only; holdout remains untouched for prompt `19`.

## 7) Spike Contract

Consume existing accepted artifacts; no new measurement-dependent threshold becomes production truth here. Scoreboard status is FAIL until evidence satisfies prompt `19`.

**Prompt-25 consumer (mandatory after 2026-07-15 land):** read `25_spike_artifact_reference.md`. Scoreboard disagreement/missing classification must preserve:

- `infra_miss` — EI abstain for market timeout/failed/not-attempted or Role unavailable fail-closed
- `policy_disagree` — residual semantic/policy mismatch
- `launchpad_only_ingress_no_ei` — legacy_only or launchpad-marked rows where EI was intentionally not dual-laned

Do **not** re-open reason taxonomy or re-derive cold-path budgets from soak chat; use landed codes and prompt-25 artifacts.

## 8) Implementation Rules

- SQLite score facts; exports are reproducible JSON.
- New mode is not called “shadow Groq” and does not revive deleted tables.
- Stable low-cardinality metrics; no token/author labels.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_evaluation_mode.py tests/test_event_coordinator.py tests/test_intelligence_alert_contracts.py
poetry run python playground/tests/event_intelligence_replay/run_evaluation_scoreboard.py
poetry run python -m json.tool playground/out/event_intelligence_cutover/scoreboard.json >/dev/null
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover no-send, exact join, missing rows, restart, duplicate, split leakage, per-chain metrics, stalled-call denominator, and optional-family absence.

## 10) Acceptance Evidence Contract

Report files/mode guard, workload/splits, metrics/CIs, disagreements, commands, and unresolved blockers. Scoreboard JSON includes SHA/timestamp/config/model versions and no secrets.

## 11) Deliverables

- Evaluation service/mode, tests, and `playground/out/event_intelligence_cutover/scoreboard.json`.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Side-by-side decisions | fanout/join | evaluation tests | go/no-go `19` |
| No duplicate delivery | hard no-send | enqueue spy tests | activation `20` |
| Per-chain scoreboard | exporter | JSON assertions | none |

## 13) Mandatory Claim Verification Gate

Re-open all active family producers, old/new decision schemas, delivery guards, and artifact versions. Confirm the same observations feed both paths and no existing evaluation mode conflicts. Record drift in `03_discrepancy_log.md`; do not enable any family.

## 16b handoff (2026-07-13)

Author alpha is live (`author_alpha_enabled: true`). Scoreboard columns should include:

- `author_credibility_lower_bound` availability (`AVAILABLE` vs `UNKNOWN`) from `CandidatePolicy` / `ProvenanceScorer`
- Per-capability posterior status (`known` / `hold` / `unknown`) when snapshot exists
- Measurement gaps (`missing_twitter_profile`, etc.) as explicit missingness — not denominator blockers

Do not enable `HIGH_ALPHA_AUTHOR_SIGNAL` in evaluation mode. Author curation audit exports (`17b`) are allowed read-only. See `03_discrepancy_log.md` §2026-07-13 (16b, 17a/17b rescope).

## 17b handoff (operator integration — landed 2026-07-13)

`17b` is production-complete. Scoreboard may include optional columns from `AuthorCurationAuditService` export:

- `on_curated_list` (from `accounts.txt` mirror compare)
- `curation_recommendation` (`already_curated` | `candidate_for_curation` | `hold` | `denylist_candidate`)
- `dossier_ingest_version` when Grok ingest ran

**Landed behavior:** startup Grok dossier ingest (`GrokDossierIngestService`); audit export at startup + periodic interval (`author_curation_audit_interval_seconds`); ingest is **not** re-run on periodic ticks. Exports are **operator review artifacts** — they do not call TwitterFetcher or edit `blocked_authors.json` at runtime. Tests: `tests/test_intelligence_author_curation.py`.
