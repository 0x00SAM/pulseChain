# Latency, Groq Pool, and Market-Evidence Budget Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_05`
- **Task Type:** `spike`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_00`, corpus manifest from `event_intelligence_replacement_01`
- **Parallel track:** A
- **Finding coverage:** `EIR-GATE-03`, `EIR-GATE-04`
- **Owner Intent / Done-when:** an accepted workload defines stage budgets and proves or falsifies the two-second internal SLO
- **Allowed production change:** `playground/tests/event_intelligence_latency/`, `playground/out/event_intelligence_latency/` only

## 2) Objective and Business Context

Measure the hot path honestly. Provider delay, queueing, local compute, Groq, market I/O, enqueue, and Telegram delivery are separate. The five keys are independent organizations; measure health/capacity without re-litigating that fact.

## 4) Codebase Anchors

- `.cursor/plans/event_intelligence_core_b73753b0.plan.md` latency/Groq invariants
- `src/degenscope_v2/social/groq_role_gates.py`, `groq_key_pool.py`
- `src/degenscope_v2/social/forward_paths.py`, `pair_resolution.py`
- `src/degenscope_v2/catalyst/cluster_enumerator.py`
- `src/degenscope_v2/persistence/store.py`, `shared/runtime_metrics.py`
- `playground/out/event_intelligence_replay/corpus_manifest.json`
- `Resources/prompts/event_intelligence_replacement/01_spike_artifact_reference.md` — baseline latency/Groq seed (do not re-measure from scratch)
- `playground/out/twitter_dual_lane_spike/arrival_latency.json` — provider inter-event lag seed
- `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md`

## 5) Scope Contract

**In:** replay and bounded live probes for local extraction, cache reads, one market lookup, Role A/B payload baselines, representative Role S-shaped request, queue contention, 429/failure, warm/cold latency, token counts, and workload definition.

**Out:** production config/source changes, Groq Batch on hot path, unbounded load, secret output, or excluding stalled calls from SLO denominators.

## 6) Behavior Contract

| Hypothesis | Measurement | Gate |
| --- | --- | --- |
| Accepted workload is representative | event mix, concurrency, chains, cache state, hardware | PROCEED only with manifest |
| Internal p95 can be ≤2s | receipt→decision plus stage attribution including failures | PROCEED if full denominator passes |
| One bounded market lookup fits | hit rate and p50/p95/p99 by cache/provider | PROCEED or HOLD remote lookup |
| Groq requests fit queue/token budget | per-role prompt/completion tokens, latency, 429, key health | PROCEED rows per role/model |
| Deadline fallback is safe | timeout produces arm/abstain, never silent allow | PROCEED with replay proof |

## 7) Spike Contract

- Scripts: `benchmark_pipeline_budget.py`, `probe_groq_pool.py`, `probe_market_lookup.py`.
- Artifacts: `workload_manifest.json`, `latency_attribution.json`, `groq_pool_budget.json`, `market_lookup_budget.json`, `stage_budget_verdict.json`.
- Pre-register target `p95 <= 2000ms`; derive stage budgets from measurement, not arithmetic guesswork.
- Record actual prompt/completion tokens; approximately 400–420 is a target to test, not a pass-by-assertion value.
- Preserve `CancelledError`; bound retries and concurrency.

## 9) Verification Plan

```bash
poetry run python playground/tests/event_intelligence_latency/benchmark_pipeline_budget.py
poetry run python playground/tests/event_intelligence_latency/probe_groq_pool.py
poetry run python playground/tests/event_intelligence_latency/probe_market_lookup.py
poetry run python -m json.tool playground/out/event_intelligence_latency/stage_budget_verdict.json >/dev/null
```

Expected: every sample has inclusion status and latency buckets; failures remain in denominator; secrets/headers are absent.

## 10) Acceptance Evidence Contract

Chat reports workload, p50/p95/p99, error/timeout counts, tokens by role, cache hit rate, and PROCEED/HOLD rows. Artifacts include SHA, UTC timestamp, hardware/runtime, and sample sizes.

## 11) Deliverables

- Five machine-readable artifacts consumed by `08a`, `09`, `11`, and `19`.

## 13) Mandatory Claim Verification Gate

Verify current models, timeouts, key-pool health API, market client ownership, and available metrics before writing probes. Do not log key values. Record drift that changes downstream budgets in `03_discrepancy_log.md`.

## 14) Prompt 01 Spike Consumer Contract

Use prompt `01` artifacts as the **accepted workload seed**; do not rebuild the gate corpus or re-litigate Jupiter/ANSEM IDs.

| Seed metric | Source | Value (SHA `10557966`) |
| --- | --- | --- |
| Workload rows | `corpus_manifest.json` | 24 rows, 10 ready + 14 synthetic |
| F2 baseline p50/p95 | `baseline_metrics.json` | ~373 ms / ~2187 ms |
| Groq pool | `baseline_metrics.json` | `groq_status: available`, 5 keys |
| Role A tokens | baseline run logs + `groq_role_a_token_note` | ~549–605 typical per call |
| Confusion denominator | `baseline_decisions.json` | Jupiter + retweet + stale + pre-mint buckets |

Derive stage budgets from **new** attribution probes; treat prompt `01` numbers as floor evidence only. Full handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 04 Spike Consumer Contract

**Do not re-parse dual-lane webhook logs for provider lag.** Consume `04_spike_artifact_reference.md` and `arrival_latency.json`:

| Seed metric | Value |
| --- | --- |
| Both orders observed | true |
| Inter-event lag p50 / p95 / max | ~1105 / ~2792 / ~10136 ms |
| TD-first / NT-first sample counts | 47 / 149 |
| Hardcoded 500ms | rejected |

Keep provider inter-event lag in a **separate attribution bucket** from DegenScope-owned `webhook_received_at → decision_completed_at`. Dual-lane wait must not be silently folded into the ≤2s SLO denominator. CDN hydration latency (syndication_matrix p50 ~759 ms) is also external — bound/optional on hot path per prompt `10`, not assumed free.
