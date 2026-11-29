# Outcome-Oriented Social Intelligence Alert Contracts

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_14`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `11`, `12`; `13a` only for narrative family; `13c` only for media fields
- **Parallel track:** E
- **Finding coverage:** `EIR-ARCH-09`
- **Owner Intent / Done-when:** closed product-facing alert families render and budget correctly while evaluation mode remains non-delivering
- **Allowed production change:** alert product labels/models/router/formatter, Argus typed config, intelligence enqueue adapter, focused tests

## 2) Objective and Business Context

Replace implementation-path headers with outcomes operators can act on while preserving chain/mint identity, reasons, source tweets, timing, budgets, dedupe, and the existing nested tweet preview behavior.

## 3) Investigation Findings Matrix

| Family | Required meaning |
| --- | --- |
| `SOCIAL_CATALYST_EARLY` | Credible token-linked event before material move |
| `SOCIAL_MOVE_CONFIRMED` | Recent event now launch/movement confirmed |
| `NARRATIVE_EMERGENCE` | Approved multi-author narrative with low-cap opportunities |
| `HIGH_ALPHA_AUTHOR_SIGNAL` | Qualified historical author plus credible current event |
| `SOCIAL_RISK_WARNING` | Dedicated token-specific bearish/risk policy |

## 4) Codebase Anchors

- `src/degenscope_v2/alerting/product_labels.py`, `argus_delivery.py`
- `src/degenscope_v2/alerting/alert_router.py` — `process_alert_queued_event`, link-preview helpers
- `src/degenscope_v2/alerting/message_formatter.py`
- `src/degenscope_v2/social/social_alert_enqueue.py`
- `config/config.yaml` — Argus budgets; verify exact typed owner
- `tests/test_social_alert_link_preview.py`, `test_alert_markdown_v2_audit.py`

## 5) Scope Contract

**In:** closed enums/payload models; evaluation-to-enqueue adapter; per-family Argus budgets; message/keyboard/link preview; chain-safe token identity; decision/evidence/latency fields; dedupe/idempotency.

**Out:** live enable/cutover, trading execution, generic sentiment, bullish thresholds reused for risk warning, unapproved narrative/author family, or legacy trigger deletion.

## 6) Behavior Contract

1. Payload includes event kind/id, token/chain, timing, source/quoted tweets, component confidence/reasons, evidence timestamps, and why early/confirmed/risky.
2. Invalid/unknown identity cannot create buy action; risk warning has no bullish buy implication.
3. Argus budget uses canonical platform/chain/route/family trigger and records suppression as policy outcome.
4. Router remains idempotent and preserves pinned first tweet preview.
5. Evaluation mode serializes preview/test payloads but never enqueues.
6. Legacy alerts remain supported until family cutover.

## 7) Spike Contract

`NARRATIVE_EMERGENCE` requires `08c` alert PROCEED; media fields require `08d`/`13c` PROCEED (vision OCR + `modality_conflict` / `product_collision` → `content_exclusion`; ASR EXCLUDED); `HIGH_ALPHA_AUTHOR_SIGNAL` remains disabled until `16a`; risk-warning thresholds require focused replay evidence or conservative disabled config.

## 8) Implementation Rules

- Extend closed taxonomies consistently across producer/router/formatter/budgets/tests.
- Reuse existing callback-data and MarkdownV2 helpers; avoid parallel formatter paths.
- Preserve user’s pre-existing `alert_router.py` changes; inspect diff before edit.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_alert_contracts.py tests/test_social_alert_link_preview.py tests/test_alert_markdown_v2_audit.py tests/test_social_materiality_gate.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover every family, missing identity, risk warning, Argus suppression, dedupe/restart, Markdown/link preview, chain actions, and evaluation non-delivery.

## 10) Acceptance Evidence Contract

Report taxonomy/payload/budget mappings, formatter examples in completion chat, commands, and disabled/HOLD families. No forensic examples under `playground/out/*.md`.

## 11) Deliverables

- Closed alert contracts, enqueue/router/formatter integration, budgets, tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Five families | enums/payloads/formatters | contract tests | activation `20` |
| Argus/dedupe | enqueue/router | suppression/restart tests | soak `19` |
| Preview regression | router helper reuse | link-preview tests | plain fxtwitter URLs (not markdown-embedded); pinned preview via `LinkPreviewOptions` |

## 13) Mandatory Claim Verification Gate

Re-open all producers/consumers, current dirty diff, trigger sets, Argus resolver, callback actions, and formatter tests. Confirm each optional family’s upstream verdict. Record conflicts in `03_discrepancy_log.md`; do not overwrite unrelated alert-router work.

## 14) Prompt 12 Market-First Handoff (consume)

Market-first path is **evaluation-complete** but **non-delivering**:

| Landed (prompt 12) | Still this prompt / later |
| --- | --- |
| ScopeDex/Pump/Bags/Gecko → `MarketObservation` → rank → Role B → event revision | Product family mapping for `SOCIAL_MOVE_CONFIRMED` (and related) |
| `evaluation_mode` remaps `alert_now` → `arm_for_market` + `market_first_evaluation_mode_non_delivery` | Evaluation→enqueue adapter that serializes preview without live Telegram |
| No EI Telegram / `TradeIntent` | Argus budgets + router idempotency for market-confirmed family |

Do **not** assume legacy F3/reverse is gone — dual delivery remains until `20`/`21`. Consume `tests/test_intelligence_market_bridges.py` and `03_discrepancy_log.md` (prompt-12 entry) before inventing a parallel market-confirmed producer.

## 15) Prompt 13a Narrative Handoff (consume)

Prompt `13a` landed **decision-eligible** narrative lifecycle; this prompt owns **product delivery** for `NARRATIVE_EMERGENCE`.

| Landed (prompt 13a) | Still this prompt / later |
| --- | --- |
| Streaming TF-IDF `streaming_tfidf_v1` + Role N `role_n_narrative_intelligence_v1` / `role_n_schema_v1` | Product enum/label/budget/formatter for `NARRATIVE_EMERGENCE` |
| Persist `alert_narrative` → `ALERT_NOW`, `watch_narrative` → `ACCUMULATE_NARRATIVE`, `abstain`; policy ledger `narrative_key`; `telegram_enqueued: false` | Evaluation→enqueue adapter that maps narrative `ALERT_NOW` + mint-gated association to Telegram only when family mode allows |
| Async `NarrativeBridgeService` / `NarrativeEventService` (off `InterpretationPipeline`) | Do not put Role N on the token hot path or duplicate clusterer |
| Config: `event_intelligence.narrative_enabled` (default `false`); mint gate after Role N | Cutover enable remains `19`/`20`; do not flip live delivery here |
| Catalyst / `meta_mcap_cluster` adapters as evidence only | No second eligibility path from market clusters |

**Binding constraints for `NARRATIVE_EMERGENCE`:**

- Consume `tests/test_intelligence_narratives.py` + `03_discrepancy_log.md` (08c/13a entry); do not re-derive 08c thresholds.
- Mint-less / `theme_only` watch stays non-product until an explicit later spike says otherwise.
- Payload must carry `narrative_key` / Role N recommendation / associated symbols when present; preserve evaluation non-delivery.
- Do not revive dormant `narrative.meta.v1` / entity-graph writers.

## 16) Prompt 13c Media Handoff (consume)

Prompt `13c` landed **async media evidence** (decision enrichment); this prompt may surface media-backed reasons/fields on product payloads but must **not** invent OCR-only alert families.

| Landed (prompt 13c) | Still this prompt / later |
| --- | --- |
| `MediaEvidenceBridge` / `MediaEvidenceService`; migration `040` extractions + `041` revision claims | Payload fields for media identity / `modality_conflict` / product-collision suppression when present |
| Vision model `meta-llama/llama-4-scout-17b-16e-instruct`; ASR EXCLUDED | Do not add Whisper/MP4 or scalar sentiment |
| `product_collision` → `SuppressionKind.CONTENT_EXCLUSION` + `modality_conflict` via claim-guarded re-eval | Preserve collision abstain in product copy; never average modalities |
| `apply_media_fingerprint` independence metadata only | Telegram suppression from media similarity remains `20` after `19` GO |
| Config: `event_intelligence.media_enabled` (shipped `true` after 13c verification) | Cutover of media-influenced delivery still gated by evaluation mode + family modes |

**Binding constraints:** Consume `tests/test_intelligence_media.py` + `08d_spike_artifact_reference.md` + discrepancy entry (Jupiter `product_collision` live-artifact drift). OCR CAs use `try_validate_ca` / `TokenIdentity` only.
