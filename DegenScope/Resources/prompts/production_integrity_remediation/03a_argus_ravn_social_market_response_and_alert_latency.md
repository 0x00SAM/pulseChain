# Argus/RAVN Social Market Response and Alert Latency

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_03a`
- **Coverage:** product-DNA gap `PD-ARGUS-RAVN`; depth extension for `F-01`,
  `F-06`, `F-10`, `REM-01`, `REM-05`, and `REM-09`
- **Depends on:** prompts 01, 02, and 03
- **Primary output:** end-to-end Argus/RAVN-style market-response loop from
  movement/direct-launch trigger to recent Twitter search, OG/copycat ranking,
  light/heavy Telegram delivery, and replayable decision traces
- **Allowed production change:** bounded ScopeDex/social/search/narrative/alert/
  lifecycle/persistence/tests work required to close this product loop

## Objective and Business Context

Close the product-DNA gap identified in
`playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`.
Argus/RAVN is not side context: DegenScope must be a superior real-time
multi-chain monitoring bot by pairing market movement with fresh Twitter/X
evidence and trader-readable Telegram delivery.

This prompt must not rediscover foundations that already exist. ScopeDex
`argus_gainers` presets, ScopeDex snapshots/requalification, TwitterFetcher
normalization, narrative clustering, ScopeForge/ScopeLab replay, ProviderBudget,
and SQLite soak evidence are upstream truths. The missing work is the full
runtime response loop: market/direct-launch trigger -> recent Twitter search ->
relation and OG/copycat classification -> fast light alert -> heavier
enrichment/update when available.

## Codebase Anchors

- `Resources/audits/audit_report.md:150-208` - route-specific fan-in gap.
- `Resources/audits/audit_report.md:425-476` - outbound TwitterFetcher search
  gap.
- `Resources/audits/audit_report.md:616-655` - source taxonomy enforcement gap.
- `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
  - required preflight map proving what is already implemented and what remains.
- `Tracked_Resources/modern_degenscope_prd.md:68-79` - Argus/RAVN/Bloom/Axiom/
  BullX hybrid product DNA.
- `Tracked_Resources/modern_degenscope_prd.md:831-903` - ScopeDex WS/HTTP
  market-feed and Argus-style alert mapping.
- `Tracked_Resources/modern_degenscope_prd.md:1759-1811` - launch social
  catalyst and RAVN-style OG/copycat loop.
- `Tracked_Resources/modern_degenscope_prd.md:2014-2030` - product watcher
  inventory including Narrative OG, Launch Catalyst, Reply Shill, Pump Runner,
  ScopeDex Cross-Chain, and Argus Gainers watchers.
- `Tracked_Resources/modern_degenscope_prd.md:2642-2679` - Argus/RAVN
  comparison and DegenScope differentiators.
- `Tracked_Resources/modern_degenscope_technical_design.md:569-598` -
  TwitterFetcher adapter requirements.
- `Tracked_Resources/modern_degenscope_technical_design.md:613-663` - narrative
  features and alert classes.
- `Resources/TwitterFetcher_API_Documentation.md:876-965` - `/twitter/search`,
  `Latest`/`Top`, advanced operators, time-ish and engagement filters.
- `Resources/TwitterFetcher_API_Documentation.md:1880-1938` - author and tweet
  engagement fields.
- `Resources/prompts/modern_degenscope_prompt_pack/16_scopedex_http_ws_discovery_enrich_and_budget_workers.md`
  - ScopeDex worker/preset/budget owner.
- `Resources/prompts/modern_degenscope_prompt_pack/18_scopedex_requalification_and_market_snapshot_engine.md`
  - snapshots and requalification owner.
- `Resources/prompts/modern_degenscope_prompt_pack/24_scopesocial_twitterfetcher_adapter_and_launchpad_correlation.md`
  - ScopeSocial adapter/correlation owner.
- `Resources/prompts/modern_degenscope_prompt_pack/26_narrative_meta_clustering_recent_migrations.md`
  - deterministic cluster owner.
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`
  - Telegram/analyzer/action renderer owner.
- `Resources/prompts/modern_degenscope_prompt_pack/28_scopememory_lifecycle_and_review_decision_trace.md`
  - lifecycle/review/update owner.
- `Resources/prompts/modern_degenscope_prompt_pack/29_scopeforge_and_scopelab_replay_foundation.md`
  - read-only recommendation/replay owner.
- `src/degenscope_v2/scopedex/`, `src/degenscope_v2/social/`,
  `src/degenscope_v2/narrative/`, `src/degenscope_v2/scopeforge/`,
  `src/degenscope_v2/alerting/`, `src/degenscope_v2/persistence/`, and
  `src/degenscope_v2/contracts/provider.py` - live code to inspect.

## Scope Contract

### In Scope

- Runtime trigger mapping for:
  - direct Bags/Pump launches when prompt 01/02 allow corroboration;
  - Pump direct and Pump attention candidates;
  - ScopeDex `argus_gainers` presets;
  - ScopeDex trending/pumping/new-pair candidates;
  - ScopeDex material requalification;
  - existing/OG token movement from market snapshots.
- Recent TwitterFetcher query policy using prompt 03 search primitives:
  exact CA, URL, ticker/cashtag, token name, aliases, reply/quote context,
  related-meta terms, and chain-specific variants.
- Freshness discipline for time-sensitive searches: `Latest` first, a bounded
  3-5 minute recent window where the API supports it, and/or durable
  `since_id`/candidate-observed-at cursoring when minute-level operators are not
  available.
- Tweet/tweep enrichment for alert priority and display: author followers,
  verified state where available, reply/quote/retweet/like/bookmark/view counts,
  conversation/quote/reply context, and source freshness.
- RAVN-style OG/copycat ranking:
  deterministic aliases -> DexScreener/ScopeDex and Gecko auxiliary search ->
  merge/dedupe -> score age, market cap/liquidity, `dexId`, holder count/
  concentration where available, and `priceChange.m5` temporal association.
- Fast light Telegram alert path with the minimum safe evidence needed for
  timely operator action, plus heavy enrichment/update path when search, OG
  ranking, tweet metrics, wallet/context, or ScopeForge follow-through arrives.
- Decision traces using prompt 01 output types: `primary_alert`,
  `material_update`, `review_only`, `external_action`, `tradeability_decision`,
  or `no_op`.
- Sanitized artifacts under
  `playground/out/argus_ravn_social_market_response/`.

### Out of Scope

- Rebuilding prompt 03's generic TwitterFetcher search foundation.
- Rebuilding ScopeDex workers, narrative cluster persistence, ScopeForge replay,
  or ScopeAlert house style from scratch.
- GeckoTerminal primary discovery.
- Internal EVM/TON execution.
- Cielo/PulseChads runtime providers.
- Autonomous token launch or autonomous forge/vamp execution.
- Blocking direct Bags/Pump launch alerts on social search or heavy enrichment.
- Remote production deployment or branch push.

### Non-Goals

- Do not claim causality from ticker/name overlap alone.
- Do not make social silence proof that no catalyst exists.
- Do not turn a ScopeDex gainer into an internal buy by default.
- Do not show a heavy analyzer card when a light alert is the only latency-safe
  product surface.
- Do not treat ScopeForge/ScopeLab recommendations as launch or trade
  authorization.

## Behavior Contract

1. Every market/direct-launch trigger is classified by source family, trigger
   type, observed time, candidate identity, and allowed output type.
2. A fast light alert may be emitted before heavy enrichment only when required
   identity and route-specific safety evidence are present.
3. Heavy search/enrichment must be bounded, retry-aware, ProviderBudget-admitted,
   and allowed to arrive as a material update.
4. Direct Bags/Pump alerts never wait for TwitterFetcher, Gecko, ScopeWallet, or
   ScopeForge.
5. Twitter search results preserve result IDs, author IDs, created time, query
   family, freshness, engagement metrics, and ambiguity/relation class.
6. OG/copycat decisions include the compared candidates and reason codes; fresh
   copies are labelled `copycat`/deprioritized instead of being erased.
7. Non-Solana outputs can use `external_action`; they must never produce
   internal execution.
8. Telegram messages distinguish light alert, enriched update, OG alert,
   copycat/deprioritized alert, forge/vamp recommendation, and review-only
   output.
9. Every alert/update has a replayable decision trace and artifact sample.

## Implementation Rules

- Start by re-opening the gap map and proving each upstream owner exists. If an
  upstream surface is absent, stop or route back to its owning prompt instead of
  inventing a parallel path.
- Consume prompt 03's outbound search primitives. If prompt 03 has not produced
  them, this prompt blocks rather than creating a second social-search client.
- Use deterministic query generation and ranking first. Optional semantic or AI
  expansion must be shadow/deferred and cannot gate alerts.
- Keep light-alert construction small and typed. Do not render raw provider
  payloads or secret-bearing URLs.
- Keep ProviderBudget route families distinct. Search, ScopeDex HTTP, Gecko
  auxiliary, and replay/enrichment cannot share an unlabelled global limiter.
- Preserve low-cardinality metrics. Token, wallet, tweet, and URL identifiers
  belong in persisted evidence/log context, not metric labels.
- Update `03_discrepancy_log.md`, `post_task_verification_runbook.md`, or
  downstream prompt wording only when implementation reality changes.

## Verification Plan

Run focused tests first, then source gates:

```bash
poetry run pytest tests/ -k "argus or ravn or social_market or twitterfetcher or scopedex or narrative or scopeforge or scopealert or decision_trace" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "argus|ravn|OG|copycat|social_market|light_alert|heavy|Latest|since_id|priceChange.m5|source_family|decision_trace" src tests playground
rg -n "Cielo|PulseChads" src/degenscope_v2 tests Resources/prompts/production_integrity_remediation/03a_argus_ravn_social_market_response_and_alert_latency.md
```

Save sanitized artifacts:

```text
playground/out/argus_ravn_social_market_response/product_dna_gap_consumption.md
playground/out/argus_ravn_social_market_response/trigger_to_search_matrix.md
playground/out/argus_ravn_social_market_response/latest_query_matrix.json
playground/out/argus_ravn_social_market_response/og_copycat_scoring_samples.json
playground/out/argus_ravn_social_market_response/light_heavy_alert_snapshots.md
playground/out/argus_ravn_social_market_response/latency_budget_report.md
playground/out/argus_ravn_social_market_response/no_execution_bypass.md
```

The matrix must include at least: ScopeDex Argus gainer, ScopeDex material
requalification, Pump direct launch, Pump attention update, existing/OG token
pump, fresh copycat, reply/quote token, cross-chain meta expansion, and
ScopeForge/ScopeLab follow-through.

## Deliverables

- End-to-end social-market response implementation.
- Tests for trigger classification, recent query construction, stale/outage
  behavior, OG/copycat ranking, light/heavy alert split, and no execution bypass.
- Saved artifacts under `playground/out/argus_ravn_social_market_response/`.
- Completion summary with changed files, behavior delta, command results, skipped
  checks with cause, discrepancy/runbook updates, sibling scan, and residual
  non-PASS items with owner/risk/confidence/effort/stop condition.

## Blocking Conditions

- Prompt 03 has not produced a usable outbound TwitterFetcher search/recheck
  foundation.
- ScopeDex gainer/requalification evidence cannot be loaded from the current
  branch or accepted artifacts.
- The task would block direct Bags/Pump alerts on slow social or OG enrichment.
- Freshness cannot be represented without inventing unsupported TwitterFetcher
  API semantics.
- The task requires Gecko primary discovery, Cielo/PulseChads runtime providers,
  internal EVM/TON execution, or autonomous forge/vamp launch.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Product gap | Upstream owner | This prompt closes | Stop condition |
|---|---|---|---|
| ScopeDex Argus gainers configured but not product-delivered | Prompts 16/18/28 | Trigger -> search -> alert/update trace | Gainer movement cannot produce a route-aware alert/update sample. |
| Twitter outbound search generic but not market-response-shaped | Prompt 03 | Latest/freshness query matrix and durable search trace | No trigger-specific query families or freshness proof. |
| RAVN OG/copycat loop partial | Prompts 24/26/29 | OG/copycat scoring and alert/update samples | Old-vs-fresh candidates cannot be compared with evidence. |
| Tweet/tweep metrics captured but not alert-used | Prompts 24/27 | Light/heavy alert rendering and priority evidence | Metrics remain stored-only with no renderer/priority sample. |

## Mandatory Claim Verification Gate

Before completion, re-open the gap map, PRD/TDD sections, prompt 03 artifacts,
ScopeDex artifacts, narrative/ScopeForge artifacts, changed source files, and all
new artifacts. State exactly which trigger families now produce light alerts,
which produce heavy updates, which remain review-only/no-op, and why no direct
Bags/Pump alert or internal execution path was widened.
