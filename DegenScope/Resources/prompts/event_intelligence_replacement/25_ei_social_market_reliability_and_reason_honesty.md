# EI Social-First Market Reliability and Reason-Code Honesty

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_25`
- **Task Type:** `implementation` (post-soak remediation; spike-first where budgets nest)
- **Priority:** P0 (market path + reason honesty); P1 (scoreboard classification + CA-from-URL on EI-eligible ingress)
- **Target Branch/Range:** main
- **Depends on:** landed prompts `05`, `09`, `11`, `12`, `18`; dual-delivery posture from `18` / soak; style contract `AGENTS.md`
- **Parallel track:** none
- **Finding coverage:** `EIR-SOAK-MKT-01` … `EIR-SOAK-MKT-04`, `EIR-SOAK-RC-01`, `EIR-SOAK-ING-01` (measurement caveat only), `EIR-SOAK-CA-01`
- **Owner Intent / Done-when:** Event Intelligence’s social-first market lookup produces durable, honest market evidence (or honest missingness) for EI-eligible webhook lanes within calibrated stage budgets; dual-delivery scoreboard no longer conflates infra timeout with policy disagreement or “market never attempted”; launchpad-only ingress remains intentionally non-EI until a later cleanup lane-widening prompt
- **Allowed production change:** `src/degenscope_v2/intelligence/market_lookup.py`, `src/degenscope_v2/intelligence/interpretation/pipeline.py`, `src/degenscope_v2/intelligence/interpretation/market_timing.py`, `src/degenscope_v2/intelligence/interpretation/aggregator.py` and `token_linker.py` only as required for reason propagation, `src/degenscope_v2/core/config.py` stage-budget fields when spike-justified, `config/config.yaml` `event_intelligence.stage_budgets` when spike-justified, evaluation/scoreboard comparison classification under `src/degenscope_v2/intelligence/` and persistence readers for `intelligence_evaluation_comparisons` as needed for P1, entity/CA extraction seams under `src/degenscope_v2/intelligence/` and/or shared social extract helpers already used by dual-lane ingest (P1 CA-from-URL only on EI-eligible events), focused tests under `tests/`, spike modules under `playground/tests/` and artifacts under `playground/out/`
- **Disallowed:** enabling `_intelligence_dual_lane_ingest` for `new_launchpad_tweet`; making F2 ranked pairs the authoritative EI market input; Gecko rate-limit remediation; Graduated Moving / ScopeDex product changes; trading paths; deleting legacy F2 orchestration (owned by prompt `21`)

## 2) Objective and Business Context

Local soak (restart window beginning approximately `2026-07-15T11:26Z`) showed dual delivery working as designed for operator Telegram: legacy social substrate F2 still delivers cashtag live-pair alerts. Event Intelligence ran Groq Role A / Role S successfully on several of those same observations, then aborted usable market association because social-first market hydrate timed out and treated timeout as an empty candidate set. That destroys dual-delivery scoreboard trust: EI appears to “disagree” with good F2 true positives when the real failure is market I/O budgeting and reason-code collapse.

Separately, novel cashtags almost always miss the F2 meta prior warm cache. Meta prior is an accelerator, not an exclusive source. EI must complete a bounded Dex cold path (and any optional volume enrichment) without aborting into silent emptiness under realistic concurrent substrate load.

A third soak observation — substrate F2 alert on a `new_launchpad_tweet` with zero EI observation/decision — is **intentional ingress asymmetry** today (`new_launchpad_tweet` upserts substrate only; EI dual-lane is reserved for later cleanup lane-widening). This prompt must document that caveat for scoreboard filtering and must **not** “fix” it by wiring EI onto launchpad ingress.

## 3) Investigation Findings Matrix

Prior investigation (read-only soak + code audit). Do not re-derive the operator narrative; verify symbols against live tree, then implement.

| Finding id | Evidence status | Evidence summary | Production implication |
| --- | --- | --- | --- |
| `EIR-SOAK-MKT-01` | soak-verified | Structured log `market_lookup_timeout` from `InterpretationPipeline.interpret` (approximately five events in the post-restart window); paired `intelligence_evaluation_comparisons` latency attribution shows `external_io_delay_ms` approximately equal to configured cold budget (approximately 3001 ms). Live config key `event_intelligence.stage_budgets.market_cold_miss_ms` was observed at `3000`. | Outer `wait_for` around social-first market lookup exhausts; pipeline continues with zero pairs. |
| `EIR-SOAK-MKT-02` | soak-verified | Dual-lane disagreements where `intelligence_legacy_substrate_decisions.outcome = alert_now` (path `f2`) and `intelligence_decisions.outcome = abstain` with reason codes including `cashtag`, `market_evidence_missing`, `no_pair_candidates`, `no_selected_candidate` (example observation ids `2077354012446187564`, `2077356407276335402`). `groq_evaluations` for the first id show Role A `pre_pair_tweet_gate` and Role S `semantic_claim_classifier` success. | Scoreboard records false policy miss; Groq cleared relevance while market stage returned empty. |
| `EIR-SOAK-MKT-03` | repo-verified | `SocialMarketLookup.lookup` cache-miss path calls `_pairs_from_dex`, which awaits `enumerate_cluster` then `_enrich_cluster_members_volume_buy`, while `InterpretationPipeline.interpret` wraps the entire `_market_lookup` await in a single timeout derived from `stage_budgets.market_cold_miss_ms`. | Dex search and pairs-search volume enrich share one deadline; enrich can force timeout after Dex already returned. |
| `EIR-SOAK-MKT-04` | discrepancy | Prompt `05` consumer contract (`05_spike_artifact_reference.md`) locks market cold-miss ceiling approximately ≤1000 ms (arm/abstain on miss). Live yaml observed at 3000 ms and still timed out under nested enrich. | Do not raise budgets arithmetically; re-spike Dex-only versus Dex-plus-volume-buy under concurrent load; update config only from new artifacts; record drift in `03_discrepancy_log.md`. |
| `EIR-SOAK-RC-01` | repo-verified + soak-verified | `MarketTimingScorer.assess` with `market is None` emits reason `market_evidence_missing`. Soak abstains stacked that code with `no_identity_stems`, Role A not-relevant, news-wire, and true empty-pair cases alike. | Inflates “market bridge broken” signal; damages audit and cutover adjudication. |
| `EIR-SOAK-ING-01` | soak-verified + owner-locked intent | Observation/tweet id `2077353829675176002` (`$SBTV`): webhook log shows `event_type=new_launchpad_tweet`; substrate F2 `alert_now` and Telegram path; zero rows in `intelligence_observations` / `intelligence_events` / `intelligence_decisions` / comparisons for that id; Role A row exists only from F2 pre-pair gate persistence. Route owner: `web/routes/twitterfetcher.py` calls `_substrate_upsert` for `new_launchpad_tweet` without `_intelligence_dual_lane_ingest` (unlike `new_tweet` / `tweet_detected`). | **Out of implementation scope for this prompt.** Intentional until cleanup lane-widening. Scoreboard/P1 must treat missing EI for launchpad-only ingress as expected unless later prompts change ingress. |
| `EIR-SOAK-CA-01` | soak-verified product shape | Same soak cashtag alerts often carry shortened links to launchpad landing pages (pump.fun-class URLs). F2 associated via cashtag stem + Dex ranking. EI-eligible lanes still need exact-CA extraction when URL expands and mint is present. | P1 on `new_tweet` / `tweet_detected` (and other already-EI-wired events only): exact CA from launchpad URLs must feed identity precedence already required by prompt `09`. |

### Dual-delivery posture (do not regress)

- Evaluation dual delivery remains active for measurement (`event_intelligence` evaluation flags and prompt `18` contracts).
- Legacy substrate remains the operator delivery owner for cashtag live-pair until family cutover (`20`) and cleanup (`21`).
- This prompt improves EI’s **independent** ability to evaluate and scoreboard; it does not retire F2.

## 4) Codebase Anchors

Verify each symbol exists and still owns the claimed responsibility before editing.

**Social-first market path**

- `src/degenscope_v2/intelligence/market_lookup.py` — `SocialMarketLookup`, `lookup`, `_pairs_from_cache`, `_pairs_from_dex`, `_enrich_cluster_members_volume_buy`, `cluster_member_to_linkable_pair`
- `src/degenscope_v2/intelligence/interpretation/pipeline.py` — `InterpretationPipeline.interpret` market-lookup wait, linker call, market timing assess
- `src/degenscope_v2/intelligence/interpretation/token_linker.py` — `no_pair_candidates` / `no_identity_stems`
- `src/degenscope_v2/intelligence/interpretation/market_timing.py` — `MarketTimingScorer.assess`
- `src/degenscope_v2/intelligence/interpretation/aggregator.py` — decision reason assembly / score components including `market_timing`
- `src/degenscope_v2/catalyst/cluster_enumerator.py` — `enumerate_cluster` (EI cold path uses `include_gecko=False` today)
- `src/degenscope_v2/scopedex/pairs_search.py` — volume buy/sell enrich helpers consumed by market lookup
- `src/degenscope_v2/core/config.py` — `EventIntelligenceConfig`, `EventIntelligenceStageBudgets`, `max_market_lookups_on_hot_path`
- `config/config.yaml` — `event_intelligence.stage_budgets` (`market_warm_ms`, `market_cold_miss_ms`, peer stages)

**Proven adjacent patterns (reuse; do not invent parallel clients)**

- `src/degenscope_v2/social/forward_paths.py` — `resolve_f2_cashtag_alert` / cascade using `enumerate_cluster` and `rank_pairs_for_stems` (substrate reference for Dex-first rostering, not an EI input authority)
- `src/degenscope_v2/social/pair_resolution.py` — pair scoring / cashtag pool restriction
- `src/degenscope_v2/social/meta_vocabulary.py` / `config/f2_market_context` — warm meta prior (accelerator only)
- `src/degenscope_v2/contracts/identity.py` — `TokenIdentity.from_address`
- `src/degenscope_v2/contracts/launchpad_mint_shape.py` — mint suffix filtering already applied in market lookup social ingress lane

**Ingress / dual delivery (read for constraints; do not widen launchpad EI here)**

- `src/degenscope_v2/web/routes/twitterfetcher.py` — `_substrate_upsert`, `_intelligence_dual_lane_ingest`; `new_launchpad_tweet` versus `new_tweet` / `tweet_detected`
- `src/degenscope_v2/intelligence/dual_lane_ingest.py` — revision merge / re-evaluate disposition
- Prompt `18` evaluation tables: `intelligence_legacy_substrate_decisions`, `intelligence_evaluation_comparisons`, `intelligence_evaluation_disagreements`

**Spike / budget authorities**

- `Resources/prompts/event_intelligence_replacement/05_latency_groq_market_budget_spike.md`
- `Resources/prompts/event_intelligence_replacement/05_spike_artifact_reference.md`
- `playground/out/event_intelligence_latency/market_lookup_budget.json`
- `playground/out/event_intelligence_latency/stage_budget_verdict.json`
- `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md`

**URL / cashtag related (P1)**

- `src/degenscope_v2/social/twitterfetcher_adapter.py` — launchpad URL marker awareness
- Working-set / stem / CA ingest paths under `src/degenscope_v2/social/working_set_ingest.py` and entity extractors already feeding interpretation (`EntityExtractor` / association stems in intelligence interpretation)

## 5) Scope Contract

### In scope

1. **P0-A — Social-first cold market reliability** for EI-eligible interpretation hot path.
2. **P0-B — Honest market-related reason codes** on decisions and assessments.
3. **P1 — Scoreboard classification**: infra miss versus policy disagree; expected-absent EI for launchpad-only legacy alerts.
4. **P1 — Exact CA from launchpad-class URLs** on events that already enter `DualLaneRevisionService` / interpretation (`new_tweet`, `tweet_detected`, and any other currently wired EI ingress). Do not use this to justify launchpad webhook EI enablement.
5. Focused spikes and tests proving timeout semantics, budget splits, reason codes, and CA extraction.
6. Discrepancy-log entries for any budget or contract drift versus prompt `05`.

### Out of scope

1. Calling `_intelligence_dual_lane_ingest` for `new_launchpad_tweet` (deferred to later cleanup / lane-widening; `EIR-SOAK-ING-01` is documentary + scoreboard caveat only).
2. F2→EI pair handoff as the primary or exclusive market evidence source.
3. GeckoTerminal 429 storm remediation.
4. Changing Graduated Moving / OG Pump / Pump Graduation (already removed) product paths.
5. Trading, monitor mutation, Bags Social Lead changes.
6. Deleting legacy F2 (prompt `21`).
7. Raising `market_cold_miss_ms` without a new spike artifact that measures Dex-only and Dex-plus-enrich under concurrent substrate load.

## 6) Behavior Contract

### P0-A — Social-first market lookup

1. Warm path: meta prior / snapshot hydrate remains optional acceleration with structured cache-hit logging already present on `SocialMarketLookup`.
2. Cold path: at most one remote Dex roster fetch per lookup when `max_market_lookups_on_hot_path` allows, using the existing enumerator contract with Gecko disabled on this path unless a new spike proves otherwise and updates the discrepancy log.
3. Volume buy/sell enrich must not silently consume the entire cold-miss deadline that was measured for Dex search alone. Dex roster completion and enrich must have explicit stage accounting and failure semantics.
4. When the market stage hits its deadline, the pipeline must record an explicit timeout/degraded disposition. It must not present timeout as a successful empty Dex universe when that would be indistinguishable from “stem had no pairs.”
5. Prefer returning any Dex-complete candidates already in hand before enrich finishes timeout, if that is achievable without inventing pair fields; never invent liquidity or buy volume.
6. Unknown, timeout, empty, and complete remain distinct states through linker and aggregator reason codes.
7. Pattern reference: retain cache-first ownership in `SocialMarketLookup` (prompt `11` / `12` social-first seam). Align budgeting discipline with prompt `05` stage separation and with substrate F2’s Dex-first rostering via `enumerate_cluster` in `forward_paths.resolve_f2_cashtag_alert` — reuse enumerator and mint-suffix filters; do not copy F2 cascade multi-stem behavior (prompt `05` HOLD on multi-stem cascade).

### P0-B — Reason-code honesty

1. `market_evidence_missing` must not be emitted when market lookup was never attempted (for example association stems empty / `no_identity_stems` / Role A blocked before market stage).
2. Introduce or map distinct closed reason codes covering at least: market lookup not attempted (with prior reason preserved), market lookup timeout, market lookup empty after successful Dex response, and usable market evidence present.
3. Linker `no_pair_candidates` must remain truthful: empty after a completed lookup differs from skipped lookup and from timeout abort.
4. Pattern reference: prompt `09` orthogonality of market lateness versus internal budget exceeded; Role A/B fail-closed/outage reason specificity already persisted on `groq_evaluations` and decision reason lists.

### P1 — Scoreboard / evaluation classification

1. Dual-delivery comparisons must be classifiable as infrastructure miss versus semantic/policy disagreement when legacy `alert_now` and EI `abstain` share an observation but EI reasons indicate market timeout/empty vs Role blocks.
2. Launchpad-only substrate alerts without EI decisions (`EIR-SOAK-ING-01`) must not be counted as unexplained EI coverage holes in soak invariants for this series stage; label them as expected absent EI ingress until cleanup widens lanes.
3. Pattern reference: prompt `18` evaluation comparison tables and match_status / comparison context JSON already used for cutover scoreboard exports.

### P1 — Exact CA from launchpad-class URLs (EI-eligible ingress only)

1. When tweet or expanded URL text contains a pump.fun-class (or other already-recognized launchpad) mint path, extract a candidate mint and validate via `TokenIdentity.from_address` for the event chain.
2. Exact CA continues to outrank fuzzy/stem association per prompt `09` identity rules.
3. Do not claim network URL expansion if the lifecycle syndication/expand client is unavailable; document missing expansion as capability/missingness rather than inventing mints.
4. Pattern reference: existing cashtag/CA ingest and F1 exact-CA precedence on the social substrate and `EntityExtractor` / association stem feeding of `InterpretationPipeline`; URL marker awareness already present in `twitterfetcher_adapter` for launchpad domains.

## 7) Spike Contract

Spikes run before corresponding production edits when budgets or provider timing are still unproved under current nesting.

| Spike id | Purpose | Location | Artifact | Gate |
| --- | --- | --- | --- | --- |
| `ei_market_cold_path_budget_v2` | Measure Dex-only versus Dex-plus-`enrich_pair_volume_metrics` / `_enrich_cluster_members_volume_buy` latency under concurrent substrate-like load; compare to prompt `05` artifacts | `playground/tests/` (extend or sibling of `event_intelligence_latency`) | `playground/out/ei_market_cold_path_budget_v2/` machine-readable JSON | PROCEED to change stage budgets or enrich placement only with p50/p95 and timeout rates; never silent raise |
| `ei_market_timeout_semantics` | Replay interpretation with forced slow enrich / forced Dex delay to prove distinct reason codes and non-empty Dex candidates retained when enrich times out | `playground/tests/` + focused unit tests | JSON disposition matrix under `playground/out/ei_market_timeout_semantics/` | PROCEED when timeout ≠ empty-search and decisions persist distinct codes |
| `ei_reason_code_taxonomy` | Map current aggregator/linker/timing emissions to the honest taxonomy (static analysis + fixture decisions) | `playground/tests/` and/or `tests/` | `playground/out/ei_reason_code_taxonomy/reason_matrix.json` | PROCEED when every soak abstain class maps to one primary market disposition |
| `ei_launchpad_url_ca_extract` (P1) | Fixture corpus of cashtag + short-link / pump.fun URL shapes used on EI-eligible events; prove extract+validate without live secrets | `playground/tests/` | `playground/out/ei_launchpad_url_ca_extract/` | PROCEED only for chain-validated mints; HOLD network expand if client ownership unclear |

Consume prior artifacts rather than reinventing workload defs: `playground/out/event_intelligence_latency/*` and `05_spike_artifact_reference.md`.

Do not import `playground/tests` from production.

## 8) Implementation Rules

- Follow `AGENTS.md` / `CLAUDE.md`: Poetry, absolute `degenscope_v2` imports, structured logging with low-cardinality reason fields, no network await inside `PersistenceStore.transactional()`.
- Prefer extending `SocialMarketLookup` and interpretation stage accounting over adding a second market client.
- Preserve `include_gecko=False` on the EI social-first cold path unless a dedicated spike and discrepancy entry say otherwise (Gecko 429 is a known soak issue and out of remediation scope here).
- Keep evaluation mode non-delivering for EI product families per prompt `18`.
- Record behavioral config budget changes in `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` with rollback values.
- Every durable change ships focused tests; do not rely on full suite runtime.

## 9) Work Item Sequence (coding agent checklist)

Execute in order. Each item lists a **Pattern reference**.

### Work item 1 — Claim verification gate (mandatory first)

Re-read live modules listed in §4. Confirm function names, timeout application site, enrich call order, config field names, and evaluation table columns. Flag any drift versus this prompt in chat and `03_discrepancy_log.md` before writing production code.

**Pattern reference:** series Mandatory Claim Verification Gate practice in prompts `09`, `12`, `18`.

### Work item 2 — Spike `ei_market_cold_path_budget_v2`

Produce artifacts proving Dex-only and Dex-plus-enrich timing under contention.

**Pattern reference:** `playground/tests/event_intelligence_latency/probe_market_lookup.py` and `05_spike_artifact_reference.md` cold-miss contract.

### Work item 3 — P0-A production market path

Implement budget separation / enrich placement / timeout disposition per §6 P0-A using spike PROCEED rows only.

**Pattern reference:** `SocialMarketLookup` ownership + `enumerate_cluster` Dex rostering as used by F2 cascade without adopting F2 multi-stem cascade or F2 alert enqueue.

### Work item 4 — Spike `ei_reason_code_taxonomy` + P0-B production reason honesty

Implement distinct codes and stop blanket `market_evidence_missing` on non-attempts.

**Pattern reference:** `MarketTimingScorer` and prompt `09` orthogonal reason discipline; linker reason strings already used by aggregator.

### Work item 5 — Focused tests for P0

Cover: warm hit unchanged; cold Dex success; enrich timeout with Dex candidates retained or explicit degraded state; full stage timeout with `market_lookup_timeout` (or agreed synonym) not labeled as empty search; not-attempted path without market_evidence_missing; dual-delivery fixture where Role A/S success + market timeout cannot look like Role A block.

**Pattern reference:** existing `tests/test_intelligence_interpretation.py` / market bridge tests style (locate current names via claim gate).

### Work item 6 — P1 scoreboard classification

Persist or derive infra-versus-policy labels; exclude or flag expected-absent EI for launchpad-only legacy alerts.

**Pattern reference:** `intelligence_evaluation_comparisons` / prompt `18` scoreboard export paths.

### Work item 7 — P1 CA-from-URL (EI-eligible ingress)

Spike then implement extract+validate; wire into association/exact-CA inputs for interpretation without enabling launchpad webhook EI.

**Pattern reference:** exact-CA precedence from prompt `09` and substrate CA/cashtag ingest ownership.

### Work item 8 — Gates and acceptance evidence

Run §10 commands; complete §11–§12 tables in the task completion chat (forensic narrative in chat only; machine fixtures under `playground/out/` as needed).

## 10) Verification Plan

```bash
# Spikes (as sequenced)
poetry run python playground/tests/<ei_market_cold_path_budget_v2_module>.py
poetry run python playground/tests/<ei_reason_code_taxonomy_module>.py
# P1 spike when reached
poetry run python playground/tests/<ei_launchpad_url_ca_extract_module>.py

# Focused production tests (adjust names after claim gate / new files)
poetry run pytest -q tests/test_intelligence_interpretation.py tests/test_intelligence_market_lookup.py tests/test_intelligence_evaluation_comparisons.py

poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/

# Regressions against accidental launchpad EI enablement
rg -n "new_launchpad_tweet" src/degenscope_v2/web/routes/twitterfetcher.py
# Confirm dual-lane ingest is still not invoked for launchpad in this change set unless a later prompt explicitly owns it
```

Soak (operator optional): after restart, sample EI decisions for `new_tweet` cashtag events; confirm absence of unexplained `market_lookup_timeout`→`no_pair_candidates` when Dex pairs exist; confirm launchpad-only F2 alerts still lack EI rows by design.

## 11) Acceptance Evidence Contract

In the completion chat, provide:

1. Findings traceability: each `EIR-SOAK-*` id → spike artifact and/or production change or explicit deferred owner.
2. Before/after semantics for market timeout and reason codes (no code dumps required; name functions and reason strings).
3. Exact Poetry commands and results for mypy/black/ruff and focused pytest.
4. Confirmation that `new_launchpad_tweet` EI ingest was **not** enabled.
5. Confirmation that F2 pair handoff was **not** installed as EI’s sole market authority.
6. Discrepancy-log entries for any budget drift versus prompt `05`.
7. Residual risks and which prompt owns launchpad lane-widening / substrate cleanup.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| P0 cold market path survives without meta prior under calibrated budgets | Split Dex/enrich in `SocialMarketLookup`; soak budgets 8000/6000/2000; no canceling outer wait | `cold_path_budget_v2.json` + unit tests; discrepancy 2026-07-15 | Live post-land soak sample → `19`; cutover latency GO still `05`/`19` |
| Timeout ≠ empty Dex universe | Dispositions + honest skip reasons; enrich timeout retains Dex pairs | `disposition_matrix.json` + market_lookup/interpretation tests | Soft soak confirm |
| Honest market reason codes | `market_skip_reason` + linker filter | `reason_matrix.json` + tests | — |
| Scoreboard infra vs policy | `infra_miss` / `policy_disagree` in `scoreboard.py` | code review + evaluation mode suite | Family adjudication `20` |
| Expected-absent EI for launchpad-only | `launchpad_only_ingress_no_ei` on missing/disagree | code + handoff | Lane-widening `21` |
| Exact CA from launchpad URLs on EI ingress | EntityExtractor + adapter expanded_url mint extract | `ca_extract_corpus.json` (TokenIdentity-gated) + code | Narrow HOLD: raw `t.co` without expanded_url |
| No F2→EI handoff authority | Not introduced | route/diff review | — |
| No Gecko 429 “fix” | N/A (`include_gecko=False`) | — | known soak issue, out of scope |
| Gates green | touched modules | pytest 76 focused; mypy/black/ruff on touched files | Full `mypy src/` at `19` if desired |
| No launchpad EI dual-lane enablement | Still substrate-only for `new_launchpad_tweet` | `twitterfetcher.py` | `21` |

## 13) Mandatory Claim Verification Gate

Before writing a single line of production code, the coding agent must:

1. Re-open every module and config key named in this prompt and confirm symbols, signatures, call order, and ownership against the live tree.
2. Re-read `05_spike_artifact_reference.md` and live `config/config.yaml` stage budgets; record any drift in `03_discrepancy_log.md`.
3. Confirm `InterpretationPipeline.interpret` still applies the market lookup timeout and still clears pairs on timeout as described — or update this prompt’s behavioral targets to match reality before coding.
4. Confirm `new_launchpad_tweet` still does not call `_intelligence_dual_lane_ingest`, and that this omission remains **intentional** for this task.
5. Confirm no existing helper already solves cold/enrich split or reason taxonomy; reuse rather than duplicate.
6. If any claim in this prompt is wrong, **stop**, report the discrepancy, and do not invent compensating architecture.

This verification layer is required to catch misdiagnoses or stale line-number narratives from the soak write-up.

## 14) Deliverables

- Spike artifacts under `playground/out/` for budget, timeout semantics, reason taxonomy, and (P1) URL CA extract.
- Production changes bounded to §1 allowed paths.
- Focused tests for P0 and P1 behaviors.
- Discrepancy-log updates for budget or contract drift.
- Task completion chat with §11–§12 filled; no markdown forensic dumps under `playground/out/`.

## 15) Explicit Non-Goals Recap

Do not enable Event Intelligence dual-lane ingest for `new_launchpad_tweet` in this prompt. Do not treat F2 ranked pairs as EI’s required market authority. Do not remediate Gecko 429. Do not delete legacy substrate.


## Prompt 26 boundary (do not conflate)

Prompt `26` (soak feedback forensics) owns semantic/mint/move/formatting/denylist false-positive hardening. Prompt `25` owns market cold-path budgets and reason-code honesty. Keep scoreboard classes separate:

- EI abstain with `major_asset` / `non_crypto` / `equity_headline` / `reply_context_required_abstain` / `dormant_no_move` = **policy/semantic** (26), not market timeout.
- EI abstain with `market_lookup_timeout` / honest empty market = **25**.
- Legacy F2 Telegram on the same observation while EI abstains = expected dual-delivery until prompt `20`, not a 25 market bug.
