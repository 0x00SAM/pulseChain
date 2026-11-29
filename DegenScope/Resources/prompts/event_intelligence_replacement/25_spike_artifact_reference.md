# Prompt 25 Spike Artifact Reference (Consumer Contract)

**Spike / remediation id:** `event_intelligence_replacement_25`  
**Status:** COMPLETE (evaluation-soak market reliability + reason honesty) — 2026-07-15  
**Rule:** Downstream prompts **must consume these locked artifacts and discrepancy entries** instead of re-deriving cold-path budgets from soak narratives, re-litigating outer `wait_for` pairing, or reopening launchpad EI dual-lane wiring.

Prompt `05` remains the **cutover design** authority for ≤2s SLO geometry. Prompt `25` owns **evaluation-soak market I/O reliability** and honest reason codes. When they conflict on cold-miss ceilings, prefer completing Dex I/O for soak (per `03_discrepancy_log.md` 2026-07-15 owner revision); do **not** treat the soak roomy budgets as cutover GO without prompt `19` measured enforced-path proof.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Cold path budget v2 | `playground/out/ei_market_cold_path_budget_v2/cold_path_budget_v2.json` |
| Timeout / disposition matrix | `playground/out/ei_market_timeout_semantics/disposition_matrix.json` |
| Reason taxonomy | `playground/out/ei_reason_code_taxonomy/reason_matrix.json` |
| Launchpad URL CA corpus | `playground/out/ei_launchpad_url_ca_extract/ca_extract_corpus.json` |
| Scripts | `playground/tests/{ei_market_cold_path_budget_v2,ei_reason_code_taxonomy,ei_launchpad_url_ca_extract}.py` |
| Discrepancy | `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` (prompt-25 entries dated 2026-07-15) |
| Prompt | `Resources/prompts/event_intelligence_replacement/25_ei_social_market_reliability_and_reason_honesty.md` |

Rebuild (only after market path/stage-budget contract change):

```bash
poetry run python playground/tests/ei_market_cold_path_budget_v2.py
poetry run python playground/tests/ei_reason_code_taxonomy.py
poetry run python playground/tests/ei_launchpad_url_ca_extract.py
poetry run pytest -q tests/test_intelligence_market_lookup.py tests/test_intelligence_interpretation.py -k 'market_lookup or market_timing or pipeline_market'
poetry run python -m json.tool playground/out/ei_market_cold_path_budget_v2/cold_path_budget_v2.json >/dev/null
```

## Locked findings → production mapping

| Finding | Landed production disposition | Downstream must |
| --- | --- | --- |
| `EIR-SOAK-MKT-01` outer wait clears pairs | Outer pipeline `wait_for` around `_market_lookup` **removed**; `SocialMarketLookup` owns Dex/enrich stage budgets | Do not reintroduce a canceling outer wait that empties Dex candidates |
| `EIR-SOAK-MKT-02` false policy miss | Honest market skip reasons + scoreboard `infra_miss` | Treat `market_lookup_timeout` / `market_lookup_failed` / `market_not_attempted_*` as infra, not policy, on disagreement exports |
| `EIR-SOAK-MKT-03` enrich stacks under one deadline | `_pairs_from_dex` split: Dex then best-effort enrich; enrich timeout retains Dex pairs | Keep enrich best-effort; never drop Dex-only candidates on enrich miss |
| `EIR-SOAK-MKT-04` budget drift | Soak yaml/code: cold miss **8000**, Dex **6000**, enrich **2000**; peer stages restored; prompt-05 ≤1000 remains cutover design | Cutover `19`/`20` re-measure enforced path; do not auto-NO_GO soak for using roomy I/O budgets |
| `EIR-SOAK-RC-01` reason inflation | `MarketTimingScorer.assess(..., market_skip_reason=)`; linker `no_pair_candidates` stripped when skip explains absence | Do not revert to blanket `market_evidence_missing` |
| `EIR-SOAK-ING-01` launchpad asymmetry | **Intentional**; scoreboard labels `launchpad_only_ingress_no_ei`; dual-lane **not** enabled for `new_launchpad_tweet` | Ownership of EI launchpad ingress = prompt `21` (cleanup / lane-widening), not soak NO_GO |
| `EIR-SOAK-CA-01` URL mint | `EntityExtractor.launchpad_url_ca_mints` + adapter `_extract_launchpad_url_addresses` on webhook `expanded_url` | Prefer expanded URLs; do not invent network expand clients |

## Locked verdict rows

| Row | Verdict | Meaning |
| --- | --- | --- |
| Dex-only cold path under light concurrency | **PROCEED** (`cold_path_budget_v2.json` → `verdict.dex_only`) | p95 ≈ 979 ms in spike sample; n=9, concurrency=3 |
| Dex+enrich combined under 1000 ms design ceiling | **PROCEED_DEX_ONLY_ENRICH_UNMEASURED** | Enrich probe skipped — **measurement gap**, not capability unknown; unit tests prove enrich-timeout retains Dex |
| Timeout ≠ empty Dex universe | **PROCEED** (`disposition_matrix.json`) | Distinct dispositions + tests |
| Reason taxonomy | **PROCEED** (`reason_matrix.json` → `verdict.all_cases_pass`) | not-attempted / timeout / empty / residual |
| Launchpad URL mint extract (validated shapes) | **PROCEED** with TokenIdentity gate | Invalid / fixture-fake mints correctly reject; network `t.co` expand **HOLD** (narrow) |
| Launchpad EI dual-lane | **OUT** / intentional absent | Owned by cleanup lane-widening |

## Evaluation-soak stage budgets (code + yaml — 2026-07-15)

| Key | Soak value | Note |
| --- | --- | --- |
| `market_cold_miss_ms` | 8000 | Slack ceiling; not a canceling outer wait |
| `market_cold_dex_roster_ms` | 6000 | Prefer completing Dex |
| `market_cold_enrich_ms` | 2000 | Best-effort |
| `market_warm_ms` | 800 | Restored soak peer |
| `local_extract_and_rank_ms` | 100 | Restored soak peer |
| `pair_rank_and_gates_ms` | 500 | Restored soak peer |
| `decision_assemble_ms` | 100 | Restored soak peer |
| `internal_slo_p95_ms` | 30000 | Evaluation measurement window; cutover GO still prompt `19` ≤2s enforced path |

Constraint (Pydantic): `dex_roster + enrich ≤ cold_miss`.

## Per-prompt consumption map

### Prompt `18` (evaluation / scoreboard)
- Consume disagreement classifications: `infra_miss`, `policy_disagree`, `launchpad_only_ingress_no_ei`.
- Consume missing-row classification for `legacy_only` + `last_source_event=new_launchpad_tweet`.
- Do not re-open reason taxonomy; use landed codes from `reason_matrix.json`.

### Prompt `19` (cutover verification)
- Consume market-path reliability as landed; re-check soak for **unexplained** timeout→empty stacking (should be gone).
- Latency GO still requires enforced-path p95 ≤2s (prompt `05`); roomy soak I/O budgets are **not** latency GO and **not** automatic NO_GO.
- Do not re-spike Dex cold budgets from scratch unless contracts change.
- Treat enrich UNMEASURED as measurement gap: use unit proof + live soak journal, not capability HOLD.

### Prompt `20` (family cutover)
- Activation still requires `19` GO; do not treat prompt-25 soak budget posture as product live proof.

### Prompt `21` (substrate cleanup / lane widening)
- Owns enabling `_intelligence_dual_lane_ingest` for `new_launchpad_tweet` (finding `EIR-SOAK-ING-01`).
- Until then, expected-absent EI for launchpad-only ingress is a **scoreboard filter**, not a coverage bug.

### Prompt `05` consumers (historical)
- Keep `05_spike_artifact_reference.md` design ceilings for cutover geometry.
- Evaluation soak overrides for market I/O completeness are documented in discrepancy log + this file — do not silently re-tighten yaml to 1000 ms without owner + new concurrent-load evidence.

## Residuals (impact-classified — do not over-block)

| Residual | Class | `blocks_implementation` | `blocks_cutover` | What is still known / minimum proof |
| --- | --- | --- | --- | --- |
| Enrich live p95 unmeasured in `cold_path_budget_v2` | Measurement / observability gap | **false** | Soft / report in soak journal | Code path + tests: enrich timeout returns Dex pairs; disposition `dex_only_enrich_timeout` |
| Dex p95 sample n=9, concurrency=3 (not full substrate soak) | Measurement gap | **false** | Soft — `19` live soak owns load proof | Split stages + roomy Dex budget + no outer cancel; spike proves Dex completes under light contention |
| Prompt-05 ≤1000 cold-miss vs soak 8000 | Narrow policy / dual contract | **false** for soak reliability | Cutover latency GO still uses `05`/`19` enforced path | Completing Dex is soak priority; cutover must re-measure |
| `t.co` without `expanded_url` mint extract | Narrow capability HOLD | Blocks **mint-from-short-link only** | **false** if cashtag/Dex path works | Adapter uses webhook `expanded_url`; EntityExtractor scans body/quoted; no network expand invented |
| CA spike fixture “2 expected” vs 1 TokenIdentity-valid mint | Measurement / fixture gap | **false** | **false** | Production rejects invalid mints by design; `/coin/` valid shapes + adapter URL extract are the contract |
| Post-restart operator soak sample after this land | Measurement gap | **false** | Soft for `19` | Unit/contract PROCEED; soak confirms no timeout→`no_pair_candidates` stacking |
| Gecko 429 | Out of scope | **false** for this path | **false** | `include_gecko=False` on EI social-first cold path |

**Hard rule:** Do **not** convert enrich-UNMEASURED or thin concurrent Dex sample into a capability STOP for SocialMarketLookup, reason honesty, or scoreboard classification. Those are measurement residuals; production contracts and unit proofs are enough to proceed.
