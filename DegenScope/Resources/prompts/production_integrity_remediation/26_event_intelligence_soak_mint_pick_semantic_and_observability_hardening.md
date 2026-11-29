# TASK TITLE: Event Intelligence Soak Hardening — Lived-Book Mint Pick, Semantic Gates, and Groq Observability

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_26`
- **Task Type:** `implementation`
- **Priority:** P0
- **Depends on:** Event Intelligence series through `event_intelligence_replacement_19` (evaluation soak / dual-delivery); mint-pick spike bakeoff artifacts under `playground/out/mint_pick_spike_v1/`
- **Sibling / downstream:** `event_intelligence_replacement_20` (ordered family cutover — sole delivery owner) and `21` (legacy substrate cleanup). **This prompt must not delete or disable legacy F2 delivery.**
- **Parallel track:** none
- **Finding coverage:** `EI-SOAK-01` … `EI-SOAK-16` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:** On live dual-delivery soak traffic, Event Intelligence mint association and alert arming stop promoting dormant/fresh clones, substring false matches, major-asset meme knockoffs, exit-intent “wins,” and product-vocabulary false cashtags; Role lanes persist Groq bodies for forensics; content-keyword exclusion applies only on launchpad webhook lanes while author denylist remains global; soak-feedback author dossiers remain durable and git-tracked; **no Solana-only hardcoding** of chain/launchpad pools
- **Allowed production change:** `src/degenscope_v2/intelligence/` (token linker, market lookup, candidate policy, interpretation aggregator, Role A/S/B persistence callers as needed), `src/degenscope_v2/contracts/launchpad_mint_shape.py` only if multi-chain admit wiring for social EI is incomplete (verify first), `src/degenscope_v2/social/content_exclusion.py` + related config under `config/content_exclusion/` for **lane scoping**, `src/degenscope_v2/core/config.py` + `config/config.yaml` for typed EI mint-pick / movement gates, `src/degenscope_v2/persistence/store.py` only if `record_groq_evaluation` signature gaps block Role S body persistence, focused tests under `tests/`, discrepancy log entry, git-tracked `config/intelligence/author_dossiers_sanitized.json`
- **Out of scope:** Editing legacy F2 ranking in `src/degenscope_v2/social/pair_resolution.py` / `forward_paths.py` for production behavior; prompt-`20`/`21` cutover or substrate deletion; WARP/proxy changes; trading enablement; reinventing a second Redis authority

## 2) Objective and Business Context

During prompt-`19` dual-delivery soak, legacy F2 and Event Intelligence consumed the same tweets. Operator forensics (CDN syndication + SQLite decisions + Dex) showed most bad Telegram **Cashtag live pair** rows were legacy F2, while several **Move confirmed / Early** and association failures were EI-owned. Legacy will be cleaned up in later prompts; improvements in this prompt land **only in Event Intelligence** so that when dual delivery ends, the surviving architecture already matches soak truth.

Product goal (unchanged): surface **actionable low-cap launchpad memecoin** identity and movement — not macro assets, not product go-live prose, not exit PnL celebrations, not dormant ticker clones. DegenScope is **multi-chain** (active ScopeDex / social admit paths include Solana + BSC + TON per `config/scopedex/presets.yaml` and mint-suffix policy; Base/Ethereum remain gated-off where config says so). Any mint-pick promotion must use **configured chain + launchpad admit**, never a Solana-only suffix pool.

Prior owner guidance (soak chat / `Resources/audits/14_july.md`): do **not** optimize on liquidity as the primary mint discriminator; use Dex `priceChange` and volume timeframes; spikes before `src/`.

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Artifact | Production implication (EI only) |
| --- | --- | --- | --- | --- |
| EI-SOAK-01 | Exact-symbol live movers lose to `fresh_pair_24h` / thin clones under legacy; EI often abstains or picks alternate dormant mint | ANSEM/Shikoku/SAYLOR/DeFlock/PUMPCADE forensics; CDN + Dex | `Resources/audits/14_july.md`; `playground/out/mint_pick_spike_v1/gold_labels.json` | Promote lived-book ranking inside EI `TokenLinker` / market pair features — not legacy F2 |
| EI-SOAK-02 | Substring “partial” match: `brain` ⊂ Italian Brainrot; `mstr` ⊂ Armstrong → NEIL A | CDN + Dex + logs `f2_pair_ranked` for MSTR; normalize evidence | gold_labels `brain_vs_italianrot`, `neil_a_mstr_armstrong_substring`; bakeoff boundary experiment | EI identity must be exact or **token-boundary** match only |
| EI-SOAK-03 | Meta membership / freshness dominate same-ticker clusters | Italianrot meta index membership; DeFlock fresh dump | mint-pick scorecard | EI scorer must not reintroduce meta+45 or freshness-as-primary |
| EI-SOAK-04 | Graduated non-suffix golds (PUMPCADE `…2agu`, CHUD `…EsyM6`) win by volume when admitted | Dex + bakeoff soft-pass | `weight_proposal_v2.json` open_questions | Decide via config + `admit_recognized_launchpad_mint` / social ingress — **do not hardcode Solana pump/bonk-only logic**; record discrepancy if defer |
| EI-SOAK-05 | MC ceiling logs `above_market_cap_ceiling` then still `alert_now_selected` on under-ceiling clones | EI policy for `$ANSEM` ~$278M whale tweet; alerts `AXV2` / `FVLq` | gold_labels `ansem_mc_ceiling_clone_fallback` | Terminal abstain when cashtag-dominant identity is only above ceiling — no clone fallback |
| EI-SOAK-06 | Role S correctly returns `major_asset` / product abstain but telegram still fires via dual legacy or `arm_despite_role_block` | TrustlessState/MSTR; BTC Early catalyst in 14_july | intelligence decisions + aggregator | Harden EI aggregator/policy so major_asset and epistemic abstain cannot arm Early/Move |
| EI-SOAK-07 | Role A marks `explicit_cashtag_or_ca` on prose “LIVE NOW” (Bags) | CDN no `$LIVE` entity; stem `live` → LARP | gold_labels `bags_live_product_word` | Tighten Role A / observation cashtag grounding; product vocabulary cannot invent cashtags |
| EI-SOAK-08 | Exit/closed-position whale tweets still treated as live-pair arms | `$febu` “closed a position” | gold_labels `febu_closed_position` | Role S stance / candidate policy abstain for exit/sell/closed-position |
| EI-SOAK-09 | Verb “APED” surfaced as stem noise while Exact CA was correct | F1 + EI exact_ca correct mint | gold_labels `aped_hbull_exact_ca` | EI must prefer exact CA association display/arming; verb stems denylisted for identity |
| EI-SOAK-10 | Move confirmed on dormant / mature-without-move and downward structure | PUMPCADE `42jA…`; Fartcoin down + Base CA | gold_labels move/fartcoin cases; alerts_sent | Separate **move-confirm** gates from mint-pick: non-dormant + upward TF structure; launchpad admit on movement families |
| EI-SOAK-11 | Role S success rows omit `raw_response_json` while Role A stores body | `groq_evaluations` soak query | store `record_groq_evaluation`; `role_s.py` caller omits body | Persist Role S (and other Groq lanes missing body) raw JSON like Role A |
| EI-SOAK-12 | Keyword content exclusion blocked actionable meme tweets (`"rug"`) while product promo still escaped | Fabiano ANSEM content_exclusion; hylo/eHYUSD | 14_july + dual_lane_ingest | Keyword/phrase exclusion **launchpad-webhook lanes only**; author denylist remains global |
| EI-SOAK-13 | Multi-ticker / armed incidental stems pollute subject | “ANSEM whale bought $Chud” | 14_july armed watch | EI observation stem/cashtag preference for explicit subject cashtag (document + candidate_policy) |
| EI-SOAK-14 | Positive controls must not regress | UBI, SEEDCOIN, TOES, GROYPER, WOJAK, Exact-CA HBULL | bakeoff 0 hard-fail for lived_book_v2 | Regression tests from gold_labels positives |
| EI-SOAK-15 | Author dossiers for soak counterparties missing then appended | fxtwitter IDs; ingest script | `config/intelligence/author_dossiers_sanitized.json`; `dossier_ingest.json` | Keep JSON git-tracked under config/; ensure ingest path loads rows; no TF monitor mutation |
| EI-SOAK-16 | Pure momentum weighting fails positives; volume-only is blunt; lived_book_v2 bakeoff winner | weighting bakeoff summary | `weighting_bakeoff.json`, `weight_proposal_v2.json` | Implement lived_book_v2 semantics in EI with multi-horizon fields on `LinkablePair` |

## 4) Spike Reference Matrix

| Deliverable | Spike / forensic module | Machine-readable artifact |
| --- | --- | --- |
| Gold corpus + failure taxonomy | (forensic freeze) | `playground/out/mint_pick_spike_v1/gold_labels.json` |
| Initial scorecard vs legacy-approx | `playground/tests/mint_pick_spike_v1/run_spike.py` | `playground/out/mint_pick_spike_v1/scorecard.json` |
| Multi-scheme bakeoff + recommendation | `playground/tests/mint_pick_spike_v1/weighting_bakeoff.py` | `playground/out/mint_pick_spike_v1/weighting_bakeoff.json` |
| Weight proposal to promote | (bakeoff output) | `playground/out/mint_pick_spike_v1/weight_proposal_v2.json` |
| Dossier append/upsert proof | `playground/tests/mint_pick_spike_v1/ingest_dossiers.py` | `playground/out/mint_pick_spike_v1/dossier_ingest.json` |
| Narrative soak chat log | operator transcript | `Resources/audits/14_july.md` |
| Prompt-19 evaluation context | EI cutover series | `Resources/prompts/event_intelligence_replacement/19_cutover_verification.md` |
| DexScreener true buy/sell USD (locked) | `catalyst_ws_volumeBuy_probe` + pairs-search production wire | `Resources/prompts/modern_degenscope_prompt_pack/volumeBuy_path_spike_artifact_reference.md` → canonical `playground/out/catalyst_buy_volume_verification/ws_volumeBuy_conclusion.json` |

**Binding spike verdict:** promote **`lived_book_v2`** for mint-pick. Reject **`momentum_primary`** and **`activity_x_momentum`** for mint identity. Keep move-confirm upward-structure as a **separate** gate. Treat graduated non-suffix admit as `unknown-needs-spike` until owner decides; do not invent Solana-only admit.

**Buy-pressure fields (post volumeBuy rollout):** when `LinkablePair` has both buy and sell USD windows, lived-book `buy_skew_usd` uses USD share; txn-share is fail-open degradation only. Do **not** re-open “buy USD unavailable on DexScreener” — public API lacks it; production uses pairs-search (see artifact reference above).
## 5) Codebase Anchors (verify before edit)

- `AGENTS.md` / `CLAUDE.md` — style, spikes-first, multi-chain identity, verification gate
- `src/degenscope_v2/intelligence/interpretation/token_linker.py` — `TokenLinker.link`, `LinkablePair`, `_CONTEXT_NATIVE_STEMS`, MC ceiling pool filter, RRF + RF rerank
- `src/degenscope_v2/intelligence/market_lookup.py` — Dex/cache hydration into `LinkablePair` (today hydrates `price_change_m5`; extend for lived_book horizons)
- `src/degenscope_v2/intelligence/candidate_policy.py` — policy outcomes, content exclusion, stem filtering
- `src/degenscope_v2/intelligence/interpretation/aggregator.py` — Role lane fusion, `arm_despite_role_block`
- `src/degenscope_v2/intelligence/interpretation/role_s.py` / Role A lane module — Groq evaluate + `record_groq_evaluation` callers
- `src/degenscope_v2/persistence/store.py` — `record_groq_evaluation` (supports `raw_response_json`)
- `src/degenscope_v2/contracts/launchpad_mint_shape.py` — `admit_recognized_launchpad_mint`, social ingress
- `src/degenscope_v2/social/content_exclusion.py` + `config/content_exclusion/` — author vs keyword exclusion
- `src/degenscope_v2/intelligence/author_alpha/dossier_ingest.py` — `SANITIZED_DOSSIER_JSON_PATH`, forbidden fields (`alert_prior`, `semantic_targets`)
- `src/degenscope_v2/intelligence/alert_contracts.py` — family labels for Early / Move confirmed
- `src/degenscope_v2/core/config.py` + `config/config.yaml` — `event_intelligence` typed settings
- `config/scopedex/presets.yaml` + launchpad YAML — active chains/launchpads (**authority for multi-chain**, not soak Solana anecdotes)
- Dual-lane: `src/degenscope_v2/intelligence/dual_lane_ingest.py`
- **Do not treat as the EI fix target:** `src/degenscope_v2/social/pair_resolution.py` (legacy F2 scorer)

## 6) Scope Contract

### In Scope

1. EI mint association ranking aligned to lived_book_v2 (multi-horizon price% + volume; boundary identity; dormant kill; MC ceiling terminal abstain).
2. EI semantic/action gates: major_asset, product/prose cashtag false positives, exit/closed-position abstain, verb-stem non-identity.
3. Move-confirmed / Early materiality: dormancy + upward structure using TF data; retain configured launchpad admit per chain.
4. Persist Role S (and any other Groq lane that currently drops body) `raw_response_json`.
5. Content exclusion: keyword/phrase lane-scoped to launchpad webhooks; author denylist unchanged globally.
6. Confirm soak-feedback dossiers present in git-tracked sanitized JSON and loadable by ingest service.
7. Focused tests + discrepancy log behavioral entry + mandatory gates.

### Out of Scope

- Changing legacy F2 `_pair_row_score` / cashtag live pair Telegram ownership.
- Prompt `20` family `live` activation or prompt `21` legacy deletion.
- Pump Attention analyzer timeframe noise as a ScopeDex/pump-lane feature (sibling; do not conflate with EI mint-pick). Link-preview Twitter vs Dex formatter polish.
- Liquidity-first ranking; Solana-only hardcoding; re-enabling gated Base/Ethereum social discovery without config authority.

### Non-Goals

- Dual-delivery removal (still evaluation soak until `20`).
- Intelligence-side TwitterFetcher monitor mutation.
- Encoding unspiked graduated-non-suffix admit as default truth — label defer in discrepancy log if not closed by a same-day admit spike.

## 7) Behavior Contract

### Change 1: Lived-book mint association (EI TokenLinker + market features)

- **Current:** `TokenLinker` uses identity + RRF/fuzzy + RF rerank; `LinkablePair` / market hydration emphasize m5 and liquidity-shaped inputs; MC ceiling drops above-ceiling pairs then allows under-ceiling clones to win; identity can behave like unconstrained fuzzy/substring at retrieval edges.
- **Required:** After launchpad admit for the **observation’s chain** (and only configured social-eligible chains), rank candidates with lived_book_v2 semantics from `weight_proposal_v2.json`: exact symbol/name or token-boundary identity; dormant books unselectable; volume horizons primary for which book is “real”; multi-horizon priceChange secondary and asymmetrically capped; no meta+45; no freshness bomb without lived volume; if every strong same-ticker identity is above `max_market_cap_usd`, **abstain** with stable reason codes — do not select a thin clone.
- **Pattern reference:** Existing `TokenLinker.link` + `admit_recognized_launchpad_mint(..., ingress_lane="social")` + `market_lookup` hydration path — extend the same contracts rather than inventing a parallel linker.
- **Integration:** Interpretation pipeline → policy evaluation → alert families that depend on selected candidates; preserve exact-CA force-pass path already present in `TokenLinker`.
- **Spike:** `mint_pick_spike_v1` / `weight_proposal_v2.json` (`lived_book_v2`).
- **Multi-chain care:** Feature extraction and admit must remain parameterized by `chain_id` and mint-suffix/launchpad config. Do not special-case Solana pump/bonk as the only selectable universe.

### Change 2: Semantic and arming guards (Role fusion + candidate policy)

- **Current:** Role S can classify `major_asset` / abstain correctly while aggregator can still `arm_despite_role_block`; Role A may treat ALLCAPS product words as explicit cashtag; exit PnL tweets still arm buy-shaped alerts; verb stems can appear as identity noise.
- **Required:** Major-asset and protocol/product abstains from Role S (and explicit major native stems already in linker context sets) must prevent Early/Move arming; Role A / observation grounding must require true cashtag/CA evidence for `explicit_cashtag_or_ca`; exit/sell/closed-position claims must abstain live-pair / catalyst arm; verb denylist stems cannot be the association basis when cashtags/CA exist.
- **Pattern reference:** `interpretation/aggregator.py` role lane fusion; `candidate_policy.py` suppression/reason codes; Role A/S lane modules’ existing abstain enums.
- **Integration:** Dual-lane observations still arrive; EI decisions must be correct even while legacy may still alert under dual delivery.
- **Spike / forensics:** gold_labels bags LIVE, febu exit, TrustlessState/MSTR, 14_july BTC Early arm sequence.

### Change 3: Move-confirm / Early movement gates (separate from mint-pick)

- **Current:** Mature-pair / starting-move paths can alert without proving multi-horizon non-dormant upward structure; non-launchpad Base pairs may enqueue movement families.
- **Required:** Before Move confirmed / Early delivery from EI, require non-dormant evidence and upward structure across configured horizons (h1/h6 not jointly dumping is the bakeoff lesson; validate exact thresholds against existing materiality helpers and config). Movement families must continue to respect social launchpad admit for the candidate’s chain.
- **Pattern reference:** Existing EI alert materiality / candidate timing reason codes (`starting_move_m5`, `mature_pair_age`, etc. as found in decisions) and social mint-suffix admit — compose, don’t fork a third scorer.
- **Spike:** gold_labels PUMPCADE move dormant; Fartcoin down/Base; weight_proposal job_split section.

### Change 4: Groq raw response persistence for Role S (and incomplete lanes)

- **Current:** `PersistenceStore.record_groq_evaluation` accepts `raw_response_json`; Role A callers store body; Role S success path records tokens/status without body.
- **Required:** Role S success and structured failure paths persist the raw model JSON (and align any other Groq lane that currently drops body). Redaction rules unchanged — no secrets in logs.
- **Pattern reference:** Role A → `record_groq_evaluation` body-persisting call shape in social/intelligence Groq evaluation sites; store method already supports the column.
- **Spike / forensics:** EI-SOAK-11 soak DB observation.

### Change 5: Content exclusion lane scoping

- **Current:** Keyword/phrase exclusion can suppress actionable meme tweets on generic social ingest; author denylist is the operator durable block list.
- **Required:** Keyword/phrase exclusion applies only to **launchpad webhook** content lanes; author denylist continues to apply globally on webhook ingest. Record config keys and rollback in discrepancy log.
- **Pattern reference:** `ContentExclusionEngine` lane configuration already referenced by `dual_lane_ingest` / `candidate_policy`; extend lane allowlists rather than a second engine.
- **Operator intent source:** soak brainstorm in prior chat (not a legacy F2 change).

### Change 6: Author dossier durability (git-tracked JSON)

- **Current:** `config/intelligence/author_dossiers_sanitized.json` is the ingest source (moved out of `Resources/audits/`; parallel to `config/content_exclusion/`); soak feedback dossiers for `@whalewatchalert`, `@saylor`, `@TrustlessState`, `@TommyTrencher` were appended/upserted.
- **Required:** Keep those dossiers in the sanitized JSON; confirm ingest service still loads required fields only (forbidden runtime fields remain stripped). Do not add intelligence monitor mutation.
- **Pattern reference:** `dossier_ingest.py` `SANITIZED_DOSSIER_JSON_PATH` + `_SanitizedDossierRow`; spike `ingest_dossiers.py` / `dossier_ingest.json`.

## 8) Input / Output Contracts

- **Inputs:** Dual-lane social observations (text, cashtags, CAs, author, media revisions as already modeled); market pair snapshots / Dex search members per `chain_id`; EventIntelligenceConfig + MintSuffixFilterConfig; content exclusion config; sanitized dossier JSON.
- **Outputs:** Intelligence decisions/policy evaluations with stable reason codes; selected `TokenCandidate` or epistemic abstain; Groq evaluation rows with bodies for Role S; optional Early/Move enqueue only when gates pass.
- **External dependencies:** DexScreener (and existing Gecko usage only where market_lookup already uses it); Groq for Role lanes; SQLite via `PersistenceStore`; optional Redis remains non-authoritative.
- **Config:** Prefer typed Pydantic keys under `event_intelligence` for mint-pick weights/thresholds and movement gates; no hardcoded secrets; document discrepancy log rollback.

## 9) Implementation Rules

- Spikes-first already satisfied for ranking; do not invent weights that contradict `weight_proposal_v2.json` without a new scorecard artifact.
- Absolute `degenscope_v2.*` imports; Python 3.12; strict mypy; Black/Ruff.
- No liquidity-as-primary; no Solana-only ranking universe; no legacy F2 edits for “quick wins.”
- Preserve exact-CA and positive-control behaviors from gold_labels.
- Dual delivery stays until prompt `20`; EI correctness is the acceptance bar here.

## 10) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_token_linker.py tests/test_intelligence_candidate_policy.py tests/test_intelligence_interpretation_pipeline.py tests/test_content_exclusion.py tests/test_author_alpha_dossier_ingest.py
# adjust to the repo’s actual test module names after claim verification
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run python playground/tests/mint_pick_spike_v1/weighting_bakeoff.py
```

Re-check gold_labels positives and the clone/major-asset/exit/product cases in unit tests with fixtures (no production secrets). Confirm `git ls-files config/intelligence/author_dossiers_sanitized.json` tracks the dossiers file.

## 11) Acceptance Evidence Contract

In completion chat:

1. Requirement traceability table (each EI-SOAK-id → files → tests → residual gaps).
2. Spike citation proving lived_book_v2 promotion, not a re-invented weight set.
3. Explicit statement that legacy `pair_resolution` was **not** modified for behavior.
4. Explicit multi-chain statement: admit/ranking parameterized by configured chains/launchpads.
5. Commands + results for mypy/black/ruff/pytest/bakeoff.
6. Discrepancy log entry for behavioral flags + rollback.
7. Confirmation dossier JSON is tracked (`git ls-files config/intelligence/author_dossiers_sanitized.json`).

## 12) Deliverables

- EI mint-pick + movement-gate production changes as above
- Role S (lanes) raw Groq persistence
- Content-exclusion lane scoping
- Tests covering lived_book vs substring/fresh-clone/MC-ceiling/exit/major-asset/product cases
- Discrepancy log update
- Git-tracked sanitized dossiers file present on the branch

## 13) Out-of-Scope Guardrails

- Do not “fix” soak Telegram by changing F2.
- Do not activate `alert_family_modes: live` (prompt `20`).
- Do not delete substrate/legacy tables (prompt `21`).
- Do not hardcode Solana suffixes as the only social universe.
- Do not treat momentum-primary bakeoff losers as production ranking.

## 14) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-open and grep-verify every module, function, config key, reason code, and table named in this prompt against the live tree (same-day). Prefer reading the current hot-path files over trusting line numbers.
2. Confirm `TokenLinker`, `LinkablePair`, `market_lookup` field availability, `record_groq_evaluation` parameters, aggregator arm flags, content-exclusion lane APIs, and mint-suffix social ingress still match the claims above.
3. Confirm active chain/launchpad configuration in `config/scopedex/presets.yaml`, launchpad YAMLs, and `MintSuffixFilterConfig` — and that the implementation plan stays multi-chain.
4. Re-read `playground/out/mint_pick_spike_v1/weight_proposal_v2.json` and gold_labels; do not promote rejected schemes.
5. Flag any discrepancy or uncertainty in the completion chat **before** editing. If a claim cannot be verified, stop and ask — do not invent replacements.
6. Re-read this prompt’s scope contract after the diff and refuse scope creep into legacy F2 or cutover cleanup.

This verification layer exists to catch stale soak notes and mis-aimed “Solana-only” shortcuts before they become regressions.
