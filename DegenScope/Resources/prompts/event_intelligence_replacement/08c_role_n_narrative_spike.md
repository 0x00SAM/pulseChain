# Role N and Streaming Narrative Baseline Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_08c`
- **Task Type:** `spike`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_01`, `event_intelligence_replacement_02`, `event_intelligence_replacement_05`, `event_intelligence_replacement_07`, `event_intelligence_replacement_08a` (Role S / identity boundaries locked; do not merge Role N with Role S)
- **Parallel track:** D
- **Finding coverage:** `EIR-ARCH-07`, plan todo `narrative-alerts`
- **Owner Intent / Done-when:** a deterministic streaming baseline and bounded Role N contract prove useful narrative formation without blocking token alerts
- **Allowed production change:** `playground/tests/narrative_intelligence_spike/`, `playground/out/narrative_intelligence_spike/` only

## 2) Objective and Business Context

Detect emerging low-cap narratives from semantic compatibility, time decay, distinct authors, novelty, and associated tokens—not ticker similarity alone. Role N interprets already-formed compact clusters off the two-second hot path.

## 4) Codebase Anchors

- Plan narrative/coordination sections
- `src/degenscope_v2/catalyst/`, current `meta_mcap_cluster` evidence
- `src/degenscope_v2/contracts/entity_graph.py` — identity patterns only
- `playground/out/event_intelligence_replay/`, reference pattern matrix
- `online-ml/river` TextClust clone if prompt `02` succeeded

## 5) Scope Contract

**In:** deterministic/TF-IDF streaming baseline; optional TextClust/dense comparator; event inheritance/merge/forget/restart; Role N compact digest/schema; cluster purity, fragmentation, merge errors, novelty, latency, operator usefulness; token-linked versus tokenless watch state.

**Out:** live alert, unbounded timelines, Role N on hot path, lexical token identity, external graph/vector authority, or numeric production thresholds without replay.

## 6) Behavior Contract

| Hypothesis | Required evidence | Gate |
| --- | --- | --- |
| Streaming baseline is replayable | Stable event IDs and restart-equivalent clusters | Mandatory PROCEED |
| Semantic clustering beats lexical-only | Paired purity/fragmentation without homonym regression | PROCEED selected algorithm |
| Role N adds interpretation value | Blinded adjudication on compact cluster digests | PROCEED/HOLD independently |
| Narrative alert is useful | Associated low-cap opportunities and early timing on replay | PROCEED for alert; otherwise watch-only |
| Hot path unaffected | Scheduling overhead within prompt `05` async budget | Mandatory PROCEED |

## 7) Spike Contract

- Scripts: `benchmark_streaming_clusters.py`, `run_role_n_replay.py`.
- Artifacts: `cluster_baseline_verdict.json`, `role_n_contract.json`, `role_n_replay.json`, `narrative_alert_verdict.json`.
- Use `meta_mcap_cluster` operator term; legacy `copycat_*` may appear only as code mapping.
- RESOLVE cluster errors by bounded iteration; do not lower acceptance after seeing final test.

## 9) Verification Plan

```bash
poetry run python playground/tests/narrative_intelligence_spike/benchmark_streaming_clusters.py
poetry run python playground/tests/narrative_intelligence_spike/run_role_n_replay.py
poetry run python -m json.tool playground/out/narrative_intelligence_spike/narrative_alert_verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Chat reports datasets/splits, cluster metrics, adjudication method, Role N tokens/latency, tokenless policy, and all HOLD rows. Machine artifacts contain versioned parameters.

## 11) Deliverables

- Four artifacts consumed by `13a` and `19`.

## 13) Mandatory Claim Verification Gate

Verify current catalyst/meta-cluster producers and consumers, reference clone/license, corpus narrative labels, and absence of a live equivalent. Record drift in `03_discrepancy_log.md`; do not revive dormant writers blindly.

## 14) Prompt 08a Spike Consumer Contract (locked — anti-regression)

**Do not re-derive Role S or put Role N on the two-second token-alert path.** Consume `08a_spike_artifact_reference.md`.

| Locked finding | Duty for `08c` |
| --- | --- |
| Role S is independent; no merged A/B/S (or N) Groq prompt | Role N remains a **separate** prompt/schema/version; cluster digests only — never a second mint picker |
| Keywords / narrative terms are features, not identity | `meta` / `lore` / `cult` / `normies` / runners language may form narrative clusters but **cannot** bind a mint without exact CA/cashtag/event evidence (same boundary as 08a/09) |
| Jupiter protocol/product abstain | Product/protocol tweets must not become token-linked narrative members via ticker collision alone (`EIR-JUPITER-DCA`) |
| Protocol author + explicit low-cap cashtag is actionable | Do not drop `EIR-PROTOCOL-LOWCAP-MENTION`-class events from narrative association solely for `protocol_official` |
| Quote/reply context matters | Cluster digests must preserve anchor vs quoted polarity when available (Role S `quote_stance_relation` / reply self-contained concepts) |
| `author_context` descriptive only | If digests include author class/reach, no `alert_prior` / suppress language; alert eligibility stays aggregator-side |
| Fail-closed for tweet-first `alert_now` on Role S errors | Narrative path remains async/watch unless its own PROCEED alert row says otherwise — never silent-allow from Role N timeout |
