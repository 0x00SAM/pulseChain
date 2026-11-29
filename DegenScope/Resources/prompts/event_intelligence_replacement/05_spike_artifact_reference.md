# Prompt 05 Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_05`  
**Status:** COMPLETE — git SHA `10557966bd02dad162febad75bfcb5fbf0ed8b55` (2026-07-12 UTC)  
**Method:** Synthesis-first — consumed prompt 01/04 seeds + prior Groq/hot-path spikes; local CPU timing + mocked deadline replay; one cold Dex sample only. Did **not** re-run full live Groq/Dex baseline or re-parse dual-lane logs.  
**Rule:** Downstream prompts **must consume these artifacts** instead of re-deriving stage budgets, re-soaking Groq TPM, re-measuring dual-lane provider lag, or treating current F2 wall-clock as receipt→decision GO proof.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Workload | `playground/out/event_intelligence_latency/workload_manifest.json` |
| Latency attribution | `playground/out/event_intelligence_latency/latency_attribution.json` |
| Groq pool / tokens | `playground/out/event_intelligence_latency/groq_pool_budget.json` |
| Market lookup | `playground/out/event_intelligence_latency/market_lookup_budget.json` |
| Stage budget verdict | `playground/out/event_intelligence_latency/stage_budget_verdict.json` |
| Scripts | `playground/tests/event_intelligence_latency/{benchmark_pipeline_budget,probe_groq_pool,probe_market_lookup,common}.py` |
| Discrepancy | `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` (entry “Latency / Groq / market budgets”) |

Rebuild (only after substrate/timeout/pool/market contract change):

```bash
poetry run python playground/tests/event_intelligence_latency/benchmark_pipeline_budget.py
poetry run python playground/tests/event_intelligence_latency/probe_groq_pool.py
poetry run python playground/tests/event_intelligence_latency/probe_market_lookup.py
poetry run python -m json.tool playground/out/event_intelligence_latency/stage_budget_verdict.json >/dev/null
```

## Locked hypothesis rows (`stage_budget_verdict.json` → `hypotheses`)

| Hypothesis id | Verdict | Meaning for downstream |
| --- | --- | --- |
| `accepted_workload_representative` | **PROCEED** (gate corpus) | Use prompt-01 24-row corpus; not a production concurrency soak |
| `internal_p95_le_2s` (current F2 proxy) | **HOLD** | Baseline p50/p95/max ≈ **373 / 2187 / 6259 ms**; 2/24 rows >2s. Do **not** claim current substrate meets ≤2s |
| `internal_p95_le_2s.redesign_path_with_enforced_stage_budgets` | **PROCEED** | Warm stage sum ≈ **710 ms** (~1290 ms slack). Design gate for `09`/`11` only — cutover still needs measured enforced-path p95 |
| `one_bounded_market_lookup_fits` | **PROCEED** (cache-first) | Warm ≤**300 ms**; cold-miss ≤**1000 ms** (live cold ≈740 ms). Multi-stem serial cascade = **HOLD** (`cascade_multi_stem`) |
| `groq_requests_fit_queue_token_budget` | **PROCEED** | 5-org pool; compact ~498 tok p50; Role A/B/S-shaped envelope fits; provider p95 ≈190 ms |
| `deadline_fallback_safe` | **PROCEED** | Role A queue/timeout → fail-closed abstain; Role B timeout → explicit `groq_fail_open_movement` |

`verdict.json` equivalent is `stage_budget_verdict.json` → `downstream_rows` for prompts `08a`, `09`, `11`, `19`.

## Derived stage budgets (enforce in `09` / `11`)

| Stage | Budget | Source key |
| --- | --- | --- |
| Local extract + rank | p95 ≤ **5 ms** | `stage_budgets.stages.local_extract_and_rank_ms` |
| Groq role call | p95 ≤ **350 ms** | `…groq_role_call_ms` |
| Market warm / cache-first | p95 ≤ **300 ms**; **max 1** remote lookup | `…market_one_bounded_lookup_ms` |
| Market cold miss | ≤ **1000 ms** else `arm_for_market` / abstain | same + cold ceiling |
| Pair rank + gates | ≤ **5 ms** | `…pair_rank_and_gates_ms` |
| Decision assemble | ≤ **50 ms** | `…decision_assemble_ms` |
| Internal SLO target | p95 `webhook_received_at → decision_completed_at` ≤ **2000 ms** | `internal_slo_p95_ms` |

Token target **~400–420** is a budget to test (`tokens_per_call_target`), not a pass-by-assertion. Compact measured p50 ≈498; Role A production logs ~549–605 typical.

## Attribution buckets (do not conflate)

| Bucket | In internal ≤2s denominator? | Seed |
| --- | --- | --- |
| Provider dual-lane inter-event lag | **No** | prompt 04 `arrival_latency.json` p50/p95 ≈ 1105 / 2792 ms |
| CDN hydration | **No** (optional/bounded) | prompt 04 `syndication_matrix.json` p50/p95 ≈ 348 / 776 ms |
| Queue / Telegram delivery | Reported **absent**, not silently excluded | `latency_samples` empty for F2 (`hot_path_audit`) |
| Baseline F2 wall clock | Proxy only (not receipt-anchored) | prompt 01 `baseline_decisions.json` / `baseline_metrics.json` |

## Per-prompt consumption map

### Prompt `08a` (Role S)
- Consume `groq_pool_budget.json` → `per_role_verdicts.role_s_shaped` + `compact_token_latency_proxy`.
- Latency/token envelope: p95 ≤350 ms; aim near 420 tok; do not re-soak 5-org independence.
- Accuracy/schema owned by 08a; budget PROCEED does **not** equal Role S accuracy PROCEED.

### Prompt `09` (interpretation pipeline)
- Enforce stage budgets from this file / `stage_budget_verdict.json`.
- `max_market_lookups_on_hot_path=1`, cache-first; no sequential multi-stem Dex cascade on hot path.
- Persist per-component latency including failures/timeouts in the denominator.
- Instrument receipt→decision (`latency_samples` or equivalent); absence today is an observability gap to close here — not a reason to invent budgets.

### Prompt `11` (coordinator)
- Shared monotonic deadline; on expiry → `arm_for_market` or scored `abstain`, never silent allow.
- Consume `deadline_fallback_replay` semantics; preserve `CancelledError`.
- Do not fold provider dual-lane wait into the internal deadline.

### Prompt `19` (cutover)
- Latency GO requires measured p95 ≤2s on the **enforced** path with full denominator.
- Current-baseline HOLD is expected; redesign PROCEED is **not** cutover GO by itself.
- Do not re-measure prompt-04 provider lag as the internal SLO.
- Missing exclusive concurrency soak or empty historical `latency_samples` before `09`/`11` instrumentation is **not** automatic NO_GO if the enforced-path measurement exists on the branch under review.
- **Evaluation-soak market I/O budgets** after prompt `25` may exceed these design ceilings (prefer completing Dex). That is **not** cutover GO and **not** automatic NO_GO — consume `25_spike_artifact_reference.md` and `03_discrepancy_log.md` (2026-07-15); re-measure enforced path for latency GO instead of re-tightening soak yaml to 1000 ms.

## Residuals (impact-classified — do not over-block)

| Residual | Class | `blocks_implementation` | `blocks_cutover` | What is still known / minimum proof |
| --- | --- | --- | --- | --- |
| No F2 receipt→decision `latency_samples` rows pre-replacement | Measurement / observability gap | **false** — implement budgets + instrument in `09`/`11` | **true for latency GO only** until enforced-path samples exist | Stage budgets + denominator policy locked; prove with instrumented run under accepted workload |
| No production concurrency webhook soak in workload | Measurement gap | **false** | Soft — report separately; does not invalidate gate-corpus budgets | Gate corpus PROCEED; concurrency is a separate load report for `19` |
| No F2 Dex local cache hit-rate histogram | Measurement gap | **false** | **false** if cache-first + one-miss policy is implemented | Policy PROCEED: cache-first then ≤1 lookup; warm/cold ceilings locked |
| Role A/B live token histogram not re-soaked this spike | Measurement gap | **false** | **false** | Compact actual tokens + Role A log notes + char estimates; 08a owns Role S live tokens |
| Role S accuracy / schema unspiked | Narrow — owned by `08a` | Blocks **Role S accuracy adoption only** | Blocks Role S family only | Budget envelope PROCEED; do not HOLD A/B path |
| Thin live Dex sample (n=1 cold) | Measurement gap | **false** | **false** | Structural warm ~200 ms p50 + cold ceiling 1000 ms; policy arm on deadline |
| Spike process may lack `.env` keys | Measurement gap | **false** | **false** | Capacity seeded from prompt-01 `groq_status: available` + prior 5-key pool; five-org independence is repo fact |

**Hard rule:** Do **not** convert the current-baseline `internal_p95_le_2s` HOLD into a series-wide STOP. It blocks claiming the **legacy F2 path** meets ≤2s and blocks latency **GO** until the enforced path is measured — it does **not** block implementing contracts, Role S budgeted spikes, or coordinator wiring under the redesign PROCEED row.
