# TASK TITLE: Soak Feedback Forensics - Production EI Hardening

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_26`
- **Task Type:** `implementation`
- **Priority:** P0
- **Authoritative inputs:** `.cursor/plans/soak_feedback_forensics_24a3fd85.plan.md`, `Resources/audits/14_july.md`, `Resources/prompts/production_integrity_remediation/26_event_intelligence_soak_mint_pick_semantic_and_observability_hardening.md`, `playground/out/mint_pick_spike_v1/*`, and the live code paths listed below
- **Depends on:** prompt `19_cutover_verification` and the accepted mint-pick / dossier / volume artifacts already produced by the earlier spikes
- **Parallel track:** none
- **Finding coverage:** `SOAK-FB-01..10` plus the existing `EI-SOAK-01..16` lessons already captured in prompt `26`
- **Owner Intent / Done-when:** harden the Event Intelligence side of the dual-delivery soak so the observed false positives, ranking failures, preview bugs, and config gaps are fixed in production code and config, while legacy F2 delivery remains untouched until prompt `20` / `21`
- **Allowed production change:** `src/degenscope_v2/intelligence/`, `src/degenscope_v2/alerting/`, `src/degenscope_v2/social/content_exclusion.py`, `src/degenscope_v2/social/tweet_embed.py`, `src/degenscope_v2/persistence/store.py` only if Role S persistence needs it, `config/config.yaml`, `config/content_exclusion/blocked_authors.json`, `config/intelligence/author_dossiers_sanitized.json`, and focused tests under `tests/`
- **Out of scope:** legacy F2 scoring / pair resolution / forward-path edits, prompt `20` activation, prompt `21` cleanup, trading enablement, new authority layers, or any secondary Redis truth

## 2) Objective and Business Context

The soak evidence is clear: the bad Telegram rows were not one bug, but a set of related production gaps in semantic gating, mint association, movement gating, formatting, and dossier / denylist coverage. The next implementation must fix those gaps using the patterns already proven in this codebase, not a new one-off path.

Treat every case below as a production contract issue, not an MVP issue. If a record is only missing a field, a raw payload, or a census slice, that is a measurement gap, not a capability blocker. Preserve the deterministic behavior that already exists, log the gap in the discrepancy log, and avoid inventing a new failure mode when the evidence is thin.

Legacy F2 still owns `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` and still runs without Role S. Do not modify F2 ranking in this prompt. Use the failures as EI hardening lessons so the cutover prompt can inherit a cleaner architecture.

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Artifact | Production implication |
| --- | --- | --- | --- | --- |
| `SOAK-FB-01` | Major assets, stocks, and non-crypto prose fired as meme alerts (`$MSTR`, CLARITY Act, GPT, `$ASTS`) | CDN syndication for tweet IDs `2077411109242290463`, `2077409343771930928`, `2077460485151273083`, `2077499979254395240` | Tweet text from `cdn.syndication.twimg.com`; `config/intelligence/author_dossiers_sanitized.json`; `src/degenscope_v2/social/signal_ranking.py`; `src/degenscope_v2/intelligence/interpretation/aggregator.py` | EI must classify these as major asset / protocol product / non-crypto and abstain before any mint selection or delivery |
| `SOAK-FB-02` | Product / livestream prose was treated like a token (`LIVE` -> `$LARP`) | CDN syndication for `2077408187293339726` | `src/degenscope_v2/intelligence/interpretation/pipeline.py`; `src/degenscope_v2/social/signal_ranking.py`; `src/degenscope_v2/intelligence/interpretation/role_s.py` | Role A grounding and Role S semantic classification must not invent a cashtag from product language |
| `SOAK-FB-03` | Reply / sponsor pollution was promoted instead of the core subject | CDN syndication for `2077431948473925758` and parent `2077407999258497122` | `src/degenscope_v2/social/tweet_embed.py`; `src/degenscope_v2/intelligence/candidate_policy.py`; `src/degenscope_v2/intelligence/interpretation/role_s.py` | EI must respect reply context and `context_required` so sponsor noise does not become the alert subject |
| `SOAK-FB-04` | HBULL surfaced fake pump / bonk lineage and absurd MC / dead-liquidity candidates | CDN syndication for `2077412295466959327` | `src/degenscope_v2/intelligence/interpretation/token_linker.py`; `src/degenscope_v2/contracts/launchpad_mint_shape.py`; `playground/out/mint_pick_spike_v1/weight_proposal_v2.json` | EI mint association must enforce live-book ranking and lineage gating so suffix-only clones do not win |
| `SOAK-FB-05` | Dead clones beat the live `reptilecoin` volume candidate | CDN syndication for `2077457932015276189` | `src/degenscope_v2/intelligence/interpretation/token_linker.py`; `src/degenscope_v2/intelligence/candidate_policy.py`; `playground/out/mint_pick_spike_v1/scorecard.json` | EI mint ranking must prefer the active volume book and abstain when only dead clones remain |
| `SOAK-FB-06` | Telegram preview pinned DexScreener instead of fxtwitter, and em dashes appeared in alert copy | CDN syndication for `2077416547337785453`; parent tweet text for `2077431948473925758`; existing formatter behavior | `src/degenscope_v2/alerting/message_formatter.py`; `src/degenscope_v2/alerting/operator_format.py`; `src/degenscope_v2/alerting/alert_router.py`; `src/degenscope_v2/social/tweet_embed.py` | Final Telegram bodies must sanitize dash punctuation and preserve the FxTwitter preview pin when matching tweets exist |
| `SOAK-FB-07` | Positive control: `FITTED` was correct | CDN syndication for `2077416718910025966` | `src/degenscope_v2/social/signal_ranking.py`; `src/degenscope_v2/intelligence/interpretation/token_linker.py` | Preserve exact cashtag / exact-CA force-pass behavior |
| `SOAK-FB-08` | Positive control: `CASHCAT` / `NUTHOUSE` multi-token alert was correct | CDN syndication for `2077434362514059383` | `src/degenscope_v2/social/signal_ranking.py`; `src/degenscope_v2/intelligence/interpretation/token_linker.py`; `src/degenscope_v2/intelligence/interpretation/pipeline.py` | Preserve multi-cashtag subject handling and do not collapse explicit second tokens |
| `SOAK-FB-09` | Author `@OnlyHuffy` should be blocked globally | CDN syndication for `2077418961604321316`; author id `2038715454307368960` | `config/content_exclusion/blocked_authors.json`; `src/degenscope_v2/social/content_exclusion.py`; `src/degenscope_v2/intelligence/dual_lane_ingest.py` | Add the author to the durable denylist without creating a separate monitor mutation path |
| `SOAK-FB-10` | `@TrendSpider` needs a durable dossier with protocol-official product context | CDN syndication for `2077499979254395240`; author id `969571031030616071` | `config/intelligence/author_dossiers_sanitized.json`; `src/degenscope_v2/intelligence/author_alpha/dossier_ingest.py`; `src/degenscope_v2/intelligence/author_alpha/service.py` | Append the dossier using the existing ingest contract and keep forbidden runtime fields out of the stored JSON |

## 4) Spike Reference Matrix

| Change area | Relevant spikes / artifacts | What the next agent must reuse |
| --- | --- | --- |
| Mint association and live-book ranking | `playground/out/mint_pick_spike_v1/scorecard.json`, `playground/out/mint_pick_spike_v1/weighting_bakeoff.json`, `playground/out/mint_pick_spike_v1/weight_proposal_v2.json` | The lived-book winning scheme, exact-vs-boundary identity rules, dormant-book rejection, and terminal abstain when only thin clones remain |
| Semantic gating and arming | `Resources/audits/14_july.md`, `playground/out/mint_pick_spike_v1/gold_labels.json` | The major-asset, product-vocabulary, exit-intent, and reply-context lessons that already passed the spike checks |
| Raw Groq body persistence | `EI-SOAK-11` soak DB observation from prompt `26` | The role-lane persistence contract already used by Role A and the store method that accepts raw JSON |
| Content exclusion scoping | `Resources/audits/14_july.md`, `dual_lane_ingest` observations, prompt `26` `EI-SOAK-12` | Lane scoping only; do not convert this into a new author-subscription or monitor-CRUD flow |
| Dossier ingestion | `playground/out/mint_pick_spike_v1/dossier_ingest.json` | The sanitized JSON shape and the runtime ingest contract that strips forbidden fields |
| Link preview and formatting | live Telegram output from the soak, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/social/tweet_embed.py` | Existing FxTwitter URL rewrite and Telegram preview settings logic |

## 5) Codebase Anchors

- `src/degenscope_v2/intelligence/interpretation/token_linker.py`
- `src/degenscope_v2/intelligence/market_lookup.py`
- `src/degenscope_v2/intelligence/interpretation/pipeline.py`
- `src/degenscope_v2/intelligence/interpretation/aggregator.py`
- `src/degenscope_v2/intelligence/interpretation/role_s.py`
- `src/degenscope_v2/intelligence/candidate_policy.py`
- `src/degenscope_v2/intelligence/alert_contracts.py`
- `src/degenscope_v2/intelligence/dual_lane_ingest.py`
- `src/degenscope_v2/intelligence/major_assets.py`
- `src/degenscope_v2/social/groq_role_gates.py`
- `src/degenscope_v2/social/signal_ranking.py`
- `src/degenscope_v2/social/content_exclusion.py`
- `src/degenscope_v2/social/tweet_embed.py`
- `src/degenscope_v2/alerting/message_formatter.py`
- `src/degenscope_v2/alerting/operator_format.py`
- `src/degenscope_v2/alerting/alert_router.py`
- `src/degenscope_v2/persistence/store.py`
- `src/degenscope_v2/contracts/launchpad_mint_shape.py`
- `src/degenscope_v2/core/config.py`
- `config/config.yaml`
- `config/content_exclusion/blocked_authors.json`
- `config/intelligence/author_dossiers_sanitized.json`
- `config/intelligence/major_crypto_assets.json`
- `config/scopedex/presets.yaml`

## 6) Scope Contract

### In scope

1. Add the `@OnlyHuffy` author id and handle to the global content-exclusion denylist.
2. Append the `@TrendSpider` dossier in the sanitized JSON using the existing ingest contract.
3. Remove em dashes from the final Telegram text paths where they leak into user-facing copy, and preserve the FxTwitter preview pin.
4. Fix EI semantic gates so major-asset, protocol-product, product-go-live, and exit-intent cases do not arm like low-cap meme tokens.
5. Tighten EI mint association so dead clones, suffix-only fake launchpad tokens, and absurd-MC thin books do not outrank the active book.
6. Keep movement families separate from mint-pick, but require non-dormant and upward-structure evidence before `SOCIAL_MOVE_CONFIRMED` / `SOCIAL_CATALYST_EARLY` delivery.
7. Persist Role S raw model JSON the same way Role A already does.
8. Scope keyword / phrase content exclusion to launchpad-webhook lanes while keeping the author denylist global.
9. Add focused tests, discrepancy-log updates, and the mandatory verification gates.

### Out of scope

- Legacy F2 scoring, pair resolution, or prompt `20` / `21` cleanup
- Trading enablement or a new execution path
- Replacing SQLite authority with Redis
- Adding a second monitor / subscription mutation layer

### Non-goals

- Recreating a parallel ranking engine instead of extending the existing one
- Turning a measurement gap into a capability-blocking statement
- Hardcoding Solana-only assumptions when the codebase and config are multi-chain

## 7) Behavior Contract

### Change 1: Configuration updates for denylist and dossier durability

- **Current:** The evidence shows `@OnlyHuffy` is still ingesting through the global pipeline, and `@TrendSpider` is not yet represented in the sanitized dossier file.
- **Required:** Add the author to `config/content_exclusion/blocked_authors.json` and append the TrendSpider dossier to `config/intelligence/author_dossiers_sanitized.json` with only the fields that the ingest contract already accepts. Keep forbidden runtime-only fields out of the stored JSON and fold any useful context into `summary_text`.
- **Pattern reference:** `src/degenscope_v2/intelligence/author_alpha/dossier_ingest.py` for the sanitized row contract, and `src/degenscope_v2/social/content_exclusion.py` for the durable global denylist semantics.
- **Spike(s):** `playground/out/mint_pick_spike_v1/dossier_ingest.json` and the soak-side evidence already captured for `@saylor` / `@TrendSpider`.
- **Code blocks to re-open:** `config/content_exclusion/blocked_authors.json`, `config/intelligence/author_dossiers_sanitized.json`, `src/degenscope_v2/intelligence/author_alpha/dossier_ingest.py`, `src/degenscope_v2/social/content_exclusion.py`

### Change 2: Telegram formatting and preview pinning

- **Current:** The alert body can still surface em dashes, and Telegram link previews can fall back to DexScreener instead of the intended FxTwitter status preview.
- **Required:** Normalize the final user-facing alert text so dash punctuation does not leak through, and keep the preview logic pinned to a real FxTwitter status URL whenever matching tweets are present.
- **Pattern reference:** Existing behavior in `src/degenscope_v2/alerting/operator_format.py` and the preview assembly path in `src/degenscope_v2/social/tweet_embed.py` / `src/degenscope_v2/alerting/alert_router.py`.
- **Spike(s):** The soak-side preview mismatch for `@SOLdiers` and the BitcoinNewsCom parent text that exposed the dash punctuation issue.
- **Code blocks to re-open:** `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/alerting/operator_format.py`, `src/degenscope_v2/alerting/alert_router.py`, `src/degenscope_v2/social/tweet_embed.py`

### Change 3: Semantic and arming guards

- **Current:** Role A and the downstream EI fusion still allow product, bill, equity, and reply-noise cases to look like actionable low-cap calls.
- **Required:** Make EI fail closed for major-asset, protocol-product, product-go-live, and exit-intent cases; keep reply-aware context handling; and ensure explicit cashtags / contract addresses are required when the system claims a token association.
- **Pattern reference:** `src/degenscope_v2/intelligence/interpretation/role_s.py` for semantic class boundaries, `src/degenscope_v2/intelligence/interpretation/aggregator.py` for role-lane fusion and arm suppression, `src/degenscope_v2/intelligence/candidate_policy.py` for exit intent, and `src/degenscope_v2/social/groq_role_gates.py` / `src/degenscope_v2/social/signal_ranking.py` for the legacy grounding heuristics that the EI path must not contradict.
- **Spike(s):** `SOAK-FB-01`, `SOAK-FB-02`, `SOAK-FB-03`, `SOAK-FB-07`, `SOAK-FB-08`, and the prompt `26` cases `EI-SOAK-06`, `EI-SOAK-07`, `EI-SOAK-08`, `EI-SOAK-13`, `EI-SOAK-14`.
- **Code blocks to re-open:** `src/degenscope_v2/intelligence/interpretation/pipeline.py`, `src/degenscope_v2/intelligence/interpretation/role_s.py`, `src/degenscope_v2/intelligence/interpretation/aggregator.py`, `src/degenscope_v2/intelligence/candidate_policy.py`, `src/degenscope_v2/social/groq_role_gates.py`, `src/degenscope_v2/social/signal_ranking.py`, `src/degenscope_v2/intelligence/major_assets.py`

### Change 4: Mint association and lineage filtering

- **Current:** Thin or fake launchpad clones can still outrank the live candidate when the token string looks close enough or the suffix happens to match.
- **Required:** Keep the lived-book ranking from the earlier spike as the production contract, enforce boundary-safe identity, reject dormant or near-empty books, and prevent suffix-only fake pump / bonk tokens and absurd-MC dead books from winning over the active volume candidate.
- **Pattern reference:** `src/degenscope_v2/intelligence/interpretation/token_linker.py` for the lived-book scoring path, and `src/degenscope_v2/contracts/launchpad_mint_shape.py` for the configured launchpad admit contract.
- **Spike(s):** `playground/out/mint_pick_spike_v1/scorecard.json`, `playground/out/mint_pick_spike_v1/weighting_bakeoff.json`, `playground/out/mint_pick_spike_v1/weight_proposal_v2.json`, and the prompt `26` live findings `EI-SOAK-01`, `EI-SOAK-04`, `EI-SOAK-05`, `EI-SOAK-09`, `EI-SOAK-10`, `EI-SOAK-16`.
- **Code blocks to re-open:** `src/degenscope_v2/intelligence/interpretation/token_linker.py`, `src/degenscope_v2/intelligence/market_lookup.py`, `src/degenscope_v2/contracts/launchpad_mint_shape.py`, `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/scopedex/presets.yaml`

### Change 5: Movement gates

- **Current:** A tweet can still move far enough through the system to trigger `SOCIAL_MOVE_CONFIRMED` / `SOCIAL_CATALYST_EARLY` without proving the book is non-dormant and structurally moving in the configured horizons.
- **Required:** Keep movement detection separate from mint association, but require the non-dormant and upward-structure evidence already implied by the movement family contract before EI delivery.
- **Pattern reference:** `src/degenscope_v2/intelligence/alert_contracts.py` for the family definitions and `src/degenscope_v2/intelligence/candidate_policy.py` / `src/degenscope_v2/intelligence/interpretation/aggregator.py` for the decision gating that precedes delivery.
- **Spike(s):** `EI-SOAK-10`, plus the prompt `26` movement cases around PUMPCADE and Fartcoin / Base.
- **Code blocks to re-open:** `src/degenscope_v2/intelligence/alert_contracts.py`, `src/degenscope_v2/intelligence/candidate_policy.py`, `src/degenscope_v2/intelligence/interpretation/aggregator.py`, `src/degenscope_v2/core/config.py`

### Change 6: Groq raw-response persistence

- **Current:** Role A already persists raw model JSON, but Role S success rows still lose that body.
- **Required:** Persist the raw model JSON for Role S success and failure paths using the same store contract already accepted for Role A. Keep the logging redaction rules intact.
- **Pattern reference:** The existing Role A persistence call shape in `src/degenscope_v2/social/groq_role_gates.py` and the store method in `src/degenscope_v2/persistence/store.py`.
- **Spike(s):** `EI-SOAK-11`.
- **Code blocks to re-open:** `src/degenscope_v2/intelligence/interpretation/role_s.py`, `src/degenscope_v2/persistence/store.py`, `src/degenscope_v2/social/groq_role_gates.py`

### Change 7: Content-exclusion lane scoping

- **Current:** Keyword / phrase exclusions can suppress useful launchpad-webhook content, while the author denylist is already intended to be global.
- **Required:** Scope keyword / phrase exclusions to the launchpad-webhook lanes only, and keep the author denylist global across webhook ingest. Do not create a new monitor mutation path or a second authority for these lists.
- **Pattern reference:** `src/degenscope_v2/social/content_exclusion.py` and the existing lane-aware ingest flow in `src/degenscope_v2/intelligence/dual_lane_ingest.py`.
- **Spike(s):** `EI-SOAK-12` and the prompt `26` content-exclusion findings.
- **Code blocks to re-open:** `src/degenscope_v2/social/content_exclusion.py`, `src/degenscope_v2/intelligence/dual_lane_ingest.py`, `src/degenscope_v2/intelligence/candidate_policy.py`

## 8) Input / Output Contracts

- **Inputs:** webhook observations, parent/quoted tweet context, deterministic cashtags and contract addresses, configured chain / launchpad metadata, the sanitized dossier JSON, the global denylist JSON, and the existing `EventIntelligenceConfig`
- **Outputs:** stable abstain / arm / alert decisions with reason codes, cleaned Telegram bodies, preserved FxTwitter preview pinning, raw Groq evaluation rows for Role S, and deterministic config-backed denies for blacklisted authors
- **External dependencies:** Groq, DexScreener, Telegram, SQLite via `PersistenceStore`, and the current TwitterFetcher syndication / replay data already used by the soak
- **Configuration:** use typed settings in `config/config.yaml` and the existing config JSON files; do not add secrets or hardcode path assumptions that break the repo-relative deployment model

## 9) Implementation Rules

- Re-open the live code and the spike artifacts before writing code. If a claim cannot be re-verified, stop and flag it.
- Keep the implementation aligned to the existing patterns that already work: Role A / Role S contract separation, `PersistenceStore` ownership, `ContentExclusionEngine` lane scoping, `tweet_embed` preview normalization, and the lived-book mint-linker path.
- Do not turn a measurement gap into a blocker statement. If the evidence is only partial, record the discrepancy and keep the behavior deterministic.
- Preserve exact-cashtag and exact-CA positive controls.
- Preserve multi-cashtag surface behavior.
- Keep the work multi-chain. Do not replace the configured admit logic with Solana-only shortcuts.
- Do not touch legacy F2 ranking for this prompt. Use the findings to harden EI and the supporting config / UI surfaces.

## 10) Verification Plan

Run focused tests that cover the changed behavior areas, then run the mandatory Poetry gates for Python source changes:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Add or update focused tests for:

- denylist ingestion and sanitized dossier loading
- Telegram body formatting and FxTwitter preview pinning
- major-asset / product / reply / exit-intent abstain behavior
- mint association, dormant-book rejection, and live-volume preference
- movement-family gating
- Role S raw response persistence
- lane-scoped content exclusion

## 11) Acceptance Evidence Contract

The completion report must include:

1. A requirement traceability table mapping each `SOAK-FB-*` item to the files changed, tests run, and any residual gap.
2. The spike references that justified the chosen mint-ranking behavior and the semantic gates.
3. Explicit confirmation that legacy F2 pair resolution was not changed for behavior in this prompt.
4. The commands and results for the mandatory Poetry gates plus the focused tests.
5. The discrepancy log entry for any measurement gap or deferred observation.
6. Confirmation that the dossier JSON is tracked and loadable, and that the blacklist JSON contains the new author.

## 12) Mandatory Claim Verification Gate

Before writing a single line of production code, the coding agent must re-open the relevant modules, configs, and spike artifacts and confirm that the module names, function signatures, config keys, and architectural relationships named above are accurate on the live branch. If anything differs, or if a claim is only partially supported by the evidence, flag the discrepancy before proceeding. Do not guess, do not silently substitute a different implementation, and do not convert a measurement gap into a capability blocker.

