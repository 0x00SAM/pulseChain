# Asynchronous Media Evidence Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_08d`
- **Task Type:** `spike`
- **Priority:** P2
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_01`, `event_intelligence_replacement_05`, `event_intelligence_replacement_07`, `event_intelligence_replacement_08a` (identity / hot-path / Groq boundary findings locked)
- **Parallel track:** D
- **Finding coverage:** `EIR-ARCH-08`
- **Owner Intent / Done-when:** image/video evidence stages have independent value, provenance, conflict, and scheduling verdicts
- **Allowed production change:** `playground/tests/media_evidence_spike/`, `playground/out/media_evidence_spike/` only

## 2) Objective and Business Context

Determine whether deterministic media metadata, OCR, ASR, and optional visual interpretation improve low-cap event understanding beyond text. Media work must be asynchronous, idempotent, and unable to delay webhook persistence.

## 4) Codebase Anchors

- `src/degenscope_v2/trading/models.py` — media/entity payload fields
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — current media projection
- `src/degenscope_v2/social/models.py` — working-set fields currently omit media
- `Resources/prompts/research_paper_2.md`
- `src/degenscope_v2/intelligence/` evidence contracts from prompt `06`

## 5) Scope Contract

**In:** sanitized media sample; descriptor identity; OCR/ASR with timestamps; deterministic CA/cashtag extraction; optional visual interpretation; modality conflicts; provider failure; restart idempotency; queue/scheduling overhead.

**Out:** hot-path blocking, face/vocal emotion scoring, scalar sentiment, downloading private media, production dependency/config changes, or alerting on unverified OCR addresses.

## 6) Behavior Contract

| Hypothesis | Gate |
| --- | --- |
| Inbound descriptors are persistable without blob duplication | Mandatory PROCEED |
| OCR adds verified entity/event recall | Independent PROCEED/HOLD |
| ASR adds transcript value | Independent PROCEED/HOLD |
| Visual interpretation adds value beyond OCR/ASR | Independent PROCEED/HOLD |
| Conflicts and failures remain explicit | Mandatory PROCEED |
| Scheduling cannot threaten two-second path | Mandatory PROCEED |

## 7) Spike Contract

- Scripts: `build_media_fixture_bank.py`, `benchmark_media_stages.py`.
- Artifacts: `media_capability_matrix.json`, `media_quality_metrics.json`, `media_scheduling_profile.json`, `verdict.json`.
- Verify OCR-derived CAs/cashtags against deterministic chain/pair evidence.
- Each stage has its own version and verdict; prompt `13c` implements only PROCEED stages while retaining descriptor/provenance contracts.

## 9) Verification Plan

```bash
poetry run python playground/tests/media_evidence_spike/build_media_fixture_bank.py
poetry run python playground/tests/media_evidence_spike/benchmark_media_stages.py
poetry run python -m json.tool playground/out/media_evidence_spike/verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Report sample composition, per-stage accuracy/latency/failures, incremental value, redaction, and HOLD rows. Store no binary media or sensitive payload unless explicitly sanitized and required.

## 11) Deliverables

- Four artifacts consumed by `13c` and `19`.

## 13) Mandatory Claim Verification Gate

Verify actual media fields, URL sensitivity, current clients/dependencies, and evidence schema before probing. Do not fetch inaccessible/private content or add packages. Record contract drift in `03_discrepancy_log.md`.

## 14) Prompt 08a Spike Consumer Contract (locked — anti-regression)

**Do not re-open Role S payload soak or put media LLM work on the webhook hot path.** Consume `08a_spike_artifact_reference.md`.

| Locked finding | Duty for `08d` |
| --- | --- |
| Lean Role S payload uses `has_media` bool, not t.co URL dumps | Persist media as **separate evidence** with identity/extraction status; do not stuff raw media URLs into Role S user JSON |
| Exact CA/cashtag identity still requires verification | OCR/ASR-extracted CAs/cashtags are candidates only until chain/pair checks pass — same rule as text CAs (no auto `alert_now`) |
| Role S does not select mint; fail-closed on provider failure for tweet-first alert | Media stages cannot silent-allow alerts; conflicts → explicit `modality_conflict` / abstain-or-corroborate, never averaged with Role S stance into scalar “sentiment” |
| Omit Premium `verified` / engagement from Groq meaning features | If any media stage calls an LLM, apply the same epistemic omit-list (no blue-tick trust theater, no engagement-as-meaning) |
| Hot path ≤2s / Role S budget envelope | Media is async only; scheduling overhead must not threaten the two-second path (mandatory PROCEED already in §6) |
| `EIR-JUPITER-DCA` product media/charts | Image of a protocol product UI must not become low-cap identity via OCR of the word “DCA” alone |
