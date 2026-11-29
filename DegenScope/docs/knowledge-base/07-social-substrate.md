# 07 — Social Substrate

## Post-cutover architecture (prompts 20/21)

Event Intelligence owns **all** product Telegram social alerts via
`IntelligenceAlertEnqueue` + `alert_family_modes` (all live). The social
substrate is an evidence plane — not a product alert coordinator.

Retained flows:

1. TwitterFetcher inbound webhook ingest → `social_tweet_working_set` in SQLite,
   mirrored to optional Redis stem/CA/tweet indexes.
2. Ephemeral syndication-CDN hydration for incomplete or known tweet IDs.
3. `SocialSubstrateService.load_working_set_evidence()` for catalyst corroboration
   and EI interpretation.
4. Parallel EI path: `IntelligenceObservationIngestService` merges observations and
   runs `EventCoordinator` for `new_tweet`, `tweet_detected`, and
   `new_launchpad_tweet`.
5. **Exact-CA skip Groq:** when `observation.cas` is non-empty (including all
   `new_launchpad_tweet` deliveries — TF always attaches a token address in
   `meta.crypto.matches`), Role A and Role S Groq calls are skipped. Normal
   content exclusion, mint-suffix admit, market lookup, and family mapping still
   run. Role B remains on market-first ticks.
6. ScopeDex/Pump movement → EI `MarketBridgeService` (market-first).

Deleted: legacy F1/F2/F3/reverse producers, `forward_paths` / `pair_resolution`,
armed-watch / movement-reactions delivery, dual-delivery evaluation tables
(`intelligence_legacy_substrate_decisions`, comparisons, disagreements), and the
`intelligence/evaluation/` soak package.

Historical Telegram formatters for `SCOPE_SOCIAL_*` payloads may remain for old
queue rows; there is no live producer.

## Substrate service (evidence only)

`SocialSubstrateService` owns lifecycle for:

- `working_set_ingest.py`: webhook row construction, monotonic merge, SQLite
  upsert, Redis mirror, content exclusion, transient syndication hydration.
- `load_working_set_evidence()`: local evidence for catalyst + EI.

Groq Role A/B pool settings live under `social_substrate` config and feed EI
`InterpretationPipeline` (not substrate Telegram delivery).

## Bags Social Lead (separate surface)

`SOCIAL_LEAD_SIGNAL` via Bags scoring + TwitterFetcher **profile** lookup is
unchanged and is not part of the substrate product-alert cutover.

## Catalyst corroboration

`CatalystClusterEvaluator` applies market materiality before social
corroboration via `load_working_set_evidence()`.

## Config posture

- `social_substrate.enabled` + `ingest_enabled: true` — evidence plane on.
- No delivery flags (`forward_f2_*`, `armed_watch_*`, `evaluation_mode`) — removed.
- Launchpad webhooks: `scopesocial_launchpad_webhook_enabled` gates operator
  acceptance; when enabled, launchpad events hit substrate **and** EI ingest.
