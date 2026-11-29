# Production Integrity Audit Report

Audit target: DegenScope-V2-Production on `main`  
Baseline: `2bfa1cf6a2dc0c4054020179937c976e015f2fce`  
Prompt executed: `Resources/prompts/production_integrity_audit.md`  
Revision note: updated after operator feedback to separate accepted Bags baseline
behavior from post-baseline Pump.fun, ScopeDex, GeckoTerminal, TwitterFetcher,
ScopeWallet, ScopeTrade, and operations work.

## Executive Summary

Overall verdict: `PARTIAL / CONDITIONAL-GO FOR BAGS BASELINE, NO-GO FOR BROAD
MODERN DEGENSCOPE CLAIMS`.

The baseline commit matters. DegenScope before
`2bfa1cf6a2dc0c4054020179937c976e015f2fce` is accepted as the Bags-first
production foundation. The README describes the system as focused on Bags.fm
with Bags on-chain discovery, Bags DBC trading, social enrichment, risk scoring,
and tiered Fortress/Scalping behavior (`README.md:3`, `README.md:55`,
`README.md:59`, `README.md:61`, `README.md:67`, `README.md:68`). Therefore,
the old audit claim that "social-tier led scoring" is itself a production
failure was too broad. It is an accepted Bags baseline behavior unless a
post-baseline prompt explicitly changes Bags policy.

The remaining production-integrity concern is narrower and more important:
post-baseline lanes do not yet have route-specific decision closure. Pump.fun,
ScopeDex/DexScreener, GeckoTerminal, TwitterFetcher, and ScopeWallet have real
evidence surfaces, but the system still lacks a unified route-aware fan-in that
turns each source type into the right score, policy, alert, update, or trade
decision without flattening everything into Bags assumptions.

Top production blockers after false-positive cleanup:

1. `PARTIAL` Pump direct on-chain create events are wired into
   `token_discovered`, but downstream identity/risk/scoring still uses
   Bags-specific recipient and DBC-pool assumptions
   (`src/degenscope_v2/pumpfun/lifecycle.py:155`,
   `src/degenscope_v2/pumpfun/lifecycle.py:230`,
   `src/degenscope_v2/analysis/enrichment_worker.py:145`,
   `src/degenscope_v2/bags/identity_resolver.py:1`,
   `src/degenscope_v2/analysis/risk_metrics_service.py:145`).
2. `PARTIAL` Pump platform API/livestream attention is intentionally shadow and
   must not be confused with direct-chain launch alerting; a bounded early/watch
   alert product still needs explicit delivery wiring if desired
   (`src/degenscope_v2/pumpfun/worker.py:59`,
   `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:40`,
   `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:43`,
   `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:404`).
3. `PARTIAL` ScopeWallet has an unknown-safe model but no production provider
   clients or runtime queue from fresh ScopeDex EVM candidates
   (`src/degenscope_v2/wallet_intelligence/provider.py:586`,
   `src/degenscope_v2/wallet_intelligence/provider.py:692`).
4. `PARTIAL` TwitterFetcher is inbound/webhook capable, but active outbound
   candidate search/recheck is absent; it should search by contract address,
   ticker, and token name using the documented advanced search surface
   (`src/degenscope_v2/web/routes/twitterfetcher.py:100`,
   `Resources/TwitterFetcher_API_Documentation.md:876`,
   `Resources/TwitterFetcher_API_Documentation.md:890`,
   `Resources/TwitterFetcher_API_Documentation.md:896`).
5. `PARTIAL` live trading YAML is accepted as intentional soak posture, not an
   automatic FAIL, but the repo lacks an auditable low-balance/blocked-trade
   soak artifact and operator runbook guard proving that live toggles cannot
   spend material funds (`config/config.yaml:58`, `config/config.yaml:940`,
   `src/degenscope_v2/trading/capital_policy.py:41`).
6. `PARTIAL` deployment/lifecycle scripts are thinner than the battle-tested
   TwitterFetcher standard: DegenScope has a simple restart/health loop, while
   the reference has worker-state capture, rollback, log-event barriers,
   graceful reverse-order shutdown, and SQLite handle checks
   (`scripts/deploy_production.sh:239`,
   `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:100`,
   `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:193`,
   `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:31`).

Closed false positives:

- GeckoTerminal not adopting the reference candidate/search pipeline is not a
  production blocker when Gecko is auxiliary enrichment. The PRD says
  CoinGecko/GeckoTerminal are secondary enrichment, DexScreener/ScopeDex is the
  primary cross-chain gateway, and Gecko free-path holder/concentration data is
  useful but rate-limited (`Tracked_Resources/modern_degenscope_prd.md:85`,
  `Tracked_Resources/modern_degenscope_prd.md:86`,
  `Tracked_Resources/modern_degenscope_prd.md:924`,
  `Tracked_Resources/modern_degenscope_prd.md:940`,
  `Tracked_Resources/modern_degenscope_prd.md:942`).
- Bags manual buy not going through the newer router is baseline-acceptable for
  Bags. The still-open issue is Pump manual fallback directly calling the Pump
  trader when the router is missing (`src/degenscope_v2/telegram/trade_executor.py:561`,
  `src/degenscope_v2/telegram/trade_executor.py:571`,
  `src/degenscope_v2/telegram/trade_executor.py:585`).

## Verification Checklist

| Original requirement | What was done | What was verified | Result |
|---|---|---|---|
| Re-read `production_integrity_audit.md` afresh | Re-opened the prompt and preserved its required structure | Report includes executive summary, layer table, detailed findings, reference fidelity, pipeline matrix, quality gates, and remediation backlog | `PASS` |
| Respect baseline commit | Reinterpreted post-baseline findings against `2bfa1cf6a2dc0c4054020179937c976e015f2fce` | Bags-first social/tier execution is treated as accepted baseline; Pump/ScopeDex/Twitter/Wallet gaps are treated as post-baseline integration issues | `PASS` |
| Read Bags thesis and code comments/docstrings | Re-opened README and key live modules | Bags focus, Bags DBC trader, risk/social/tier language, Fortress/Scalping intent, and Bags identity resolver were verified | `PASS` |
| Compare Pump.fun references | Re-opened `pump-public-docs` and `pumpfun-bonkfun-bot-main` | Verified Pump-specific Token-2022, decimals, quote-mint, virtual reserve, curve, create/buy/sell, and logsSubscribe differences from Bags | `PASS` |
| Separate token source families | Added source taxonomy and pipeline matrix | Bags new tokens, Pump direct tokens, Pump API/livestream tokens, ScopeDex first-seen/requalification, Gecko, Twitter inbound/outbound, and ScopeWallet are separated | `PASS` |
| Revisit F-02 | Re-traced `token_discovered` ingestion | Pump direct creates do emit `token_discovered`; the actual issue is downstream Bags-shaped enrichment/risk/scoring, not total Pump ingest absence | `PASS` |
| Revisit Pump alert claim | Separated direct Pump listener from Pump attention worker | `pumpfun/worker.py` no-hooks applies to attention/shadow processing, not direct on-chain create persistence | `PASS` |
| Revisit Gecko finding | Re-read PRD/TDD Gecko/DexScreener sections | Gecko missing primary candidate pipeline is closed as false positive; Gecko is auxiliary unless product changes | `PASS` |
| Explain ScopeWallet issue | Traced router/client/runtime usage | Exact issue is missing provider-client construction and candidate queue, not unsafe wallet verdict logic | `PASS` |
| Expand Twitter outbound search | Re-read TwitterFetcher API docs | `/twitter/search` supports advanced queries; remediation now requires contract address, ticker, and token-name search variants | `PASS` |
| Revisit Bags manual route finding | Traced manual buy/sell and router | Bags direct trader is baseline-accepted; Pump direct fallback remains a post-baseline route-boundary concern | `PASS` |
| Revisit live config finding | Checked config defaults, YAML, capital policy | Live YAML is intentional soak posture; finding reframed around missing auditable soak guard evidence | `PASS` |
| Incorporate devops standards | Compared DegenScope deploy with TwitterFetcher deploy/stop scripts | Remediation now requires rollback-aware deploy, graceful stop, log barriers, and SQLite handle verification | `PASS` |
| Quality gates | Retained prior audit run output | `mypy`, `black --check`, `ruff`, and full tests passed in the audit run; no production code changed in this revision | `PASS` |
| No secrets | Only cited credential/config locations | No secret values copied | `PASS` |

## Source Taxonomy and Lifecycle Clarification

| Source family | Current lifecycle | Correct interpretation | Gap |
|---|---|---|---|
| Bags new tokens | Direct Bags listener -> `token_discovered` -> Bags API identity -> Bags risk -> social/tier score -> alert/trade path | Accepted baseline. Social-tier-led Fortress behavior is valid for Bags because Bags exposes fee recipient/creator identity data (`README.md:55`, `README.md:59`, `README.md:61`, `README.md:68`). | Do not retrofit Pump/ScopeDex expectations onto Bags without an explicit post-baseline Bags policy change. |
| Pump.fun direct RPC/WSS tokens | Pump listener parses create logs, records provider event/opportunity, and appends `token_discovered` (`src/degenscope_v2/pumpfun/listener.py:845`, `src/degenscope_v2/pumpfun/listener.py:880`, `src/degenscope_v2/pumpfun/lifecycle.py:155`, `src/degenscope_v2/pumpfun/lifecycle.py:230`). | This is the fast lane. It must stay independent of Pump API, ScopeDex, social, and optional enrichment (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:541`). | Downstream enrichment/risk/scoring still runs through Bags-shaped identity and DBC assumptions. |
| Pump.fun platform API/livestream | README records verified current-live, mint, metadata, creator, and stream fields (`README.md:122`, `README.md:127`). The Pump worker processes attention observations in shadow and has no alert/trade hooks (`src/degenscope_v2/pumpfun/worker.py:59`). | This is attention/context, not direct-chain truth. It may become an explicitly labelled watch/early alert, but cannot imply safety or create trade intent (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:40`, `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:74`). | If product wants Pump attention alerts, add bounded material-update delivery without blocking direct Pump alerts. |
| ScopeDex/DexScreener first-seen candidates | ScopeDex is primary Tier 2 market/on-chain intelligence for Base/BSC/Ethereum/TON and Solana enrichment (`Tracked_Resources/modern_degenscope_prd.md:86`, `Tracked_Resources/modern_degenscope_prd.md:90`, `Tracked_Resources/modern_degenscope_technical_design.md:17`, `Tracked_Resources/modern_degenscope_technical_design.md:18`). | ScopeDex candidates are not the same as direct Bags/Pump launches. Non-Solana action surfaces are external bot/terminal links, not internal execution (`Tracked_Resources/modern_degenscope_prd.md:121`, `Tracked_Resources/modern_degenscope_technical_design.md:658`). | Unified route-aware scoring/policy fan-in is still partial. |
| ScopeDex requalification tokens | Boost/profile/trending/rank changes operate on existing canonical candidates (`Tracked_Resources/modern_degenscope_technical_design.md:223`, `Tracked_Resources/modern_degenscope_technical_design.md:235`). | Requalification changes evidence and can produce updates; it is not a standalone default buy signal. | Keep deduped update path; do not collapse into first-seen token alerts. |
| GeckoTerminal | PRD says Gecko is secondary enrichment and useful for holder/concentration or fallback endpoints (`Tracked_Resources/modern_degenscope_prd.md:85`, `Tracked_Resources/modern_degenscope_prd.md:928`, `Tracked_Resources/modern_degenscope_prd.md:940`). | Not adopting the reference Gecko candidate poller is acceptable while Gecko remains auxiliary. | Only reopen if product claims Gecko primary discovery/alert coverage. |
| Twitter inbound | Webhook route normalizes incoming TwitterFetcher events (`src/degenscope_v2/web/routes/twitterfetcher.py:100`, `src/degenscope_v2/web/routes/twitterfetcher.py:154`). | Useful for launchpad monitor matches and active-trade catalysts. | Does not actively search fresh candidates. |
| Twitter outbound search/recheck | Not wired in DegenScope runtime. TwitterFetcher docs expose advanced `/twitter/search` with query, cursor, Latest/Top, time and engagement operators (`Resources/TwitterFetcher_API_Documentation.md:876`, `Resources/TwitterFetcher_API_Documentation.md:890`, `Resources/TwitterFetcher_API_Documentation.md:896`, `Resources/TwitterFetcher_API_Documentation.md:976`). | Candidate search should query exact CA, ticker/cashtag, and token name aliases with bounded false-positive handling. | Missing worker and persisted match/recheck state. |
| ScopeWallet | Eligibility and router are unknown-safe, but source clients are missing (`src/degenscope_v2/wallet_intelligence/provider.py:586`). | Phase 2 only for fresh lineage-qualified EVM candidates (`Tracked_Resources/modern_degenscope_technical_design.md:19`, `Tracked_Resources/modern_degenscope_technical_design.md:387`). | Need provider clients, runtime queue, persistence, and score fan-in. |

## Layer-by-Layer Findings Table

| Layer | Mode A verdict | Reference fidelity | Critical findings |
|---|---:|---:|---|
| 1. SQLite persistence, replay, Redis boundary | `WIRED` | `ADOPTED` | Centralized SQLite authority and soak evidence pass; no remediation. |
| 2. Canonical identity and provider envelopes | `WIRED` | `ADOPTED` | Identity/provider contracts are real; route-specific fan-in remains covered by `F-01`. |
| 3. Bags/profitability foundation | `WIRED` | `ADOPTED` | Bags baseline accepted. Do not classify Bags social/tier behavior as a defect without a new Bags policy prompt. |
| 4. Pump.fun direct lane | `PARTIAL` | `PARTIAL` | `F-02`: direct create is persisted and emits `token_discovered`; downstream identity/risk/scoring is Bags-shaped. |
| 5. Pump.fun platform API/livestream attention | `PARTIAL` | `PARTIAL` | `F-03`: shadow evidence is intentional; bounded alert/update delivery is not complete. |
| 6. ScopeDex/DexScreener | `PARTIAL` | `ADOPTED` | Source/enrichment/requalification are real; unified route-aware score fan-in remains partial (`F-01`, `F-10`). |
| 7. GeckoTerminal | `WIRED` | `ADOPTED` | `F-04` closed false positive; Gecko is secondary enrichment/fallback by design. |
| 8. ScopeWallet | `PARTIAL` | `PARTIAL` | `F-05`: provider clients/runtime queue missing. |
| 9. TwitterFetcher/social | `PARTIAL` | `PARTIAL` | `F-06`: inbound exists; outbound candidate search/recheck missing. |
| 10. ScopeForge/ScopeLab/narrative memory | `WIRED` | `ADOPTED` | Read-only replay/recommendation surfaces preserve no-execution edge; no remediation. |
| 11. ScopeScore and hard gates | `PARTIAL` | `PARTIAL` | `F-01`: accepted Bags scoring is not enough for post-baseline route-specific lanes. |
| 12. ScopeTrade/manual safety | `PARTIAL` | `PARTIAL` | `F-07`: Bags direct route accepted; Pump fallback should be router-strict or documented. |
| 13. Python quality/style | `PARTIAL` | `ADOPTED` | `F-11`: gates pass; relative import grep remains non-zero. |
| 14. Cross-pipeline integrity | `PARTIAL` | `PARTIAL` | `F-01` to `F-10`: multiple sources stop before route-specific decision closure. |
| 15. Failure/unknown semantics | `PARTIAL` | `PARTIAL` | `F-01`, `F-02`, `F-05`: unknown evidence is modeled but not uniformly hard-gated. |
| 16. Dual Twitter path | `PARTIAL` | `PARTIAL` | `F-06`: inbound path real, active search path absent. |
| 17. Startup/lifecycle/config | `PARTIAL` | `PARTIAL` | `F-08`, `F-09`: soak-mode evidence and lifecycle/devops controls incomplete. |
| 18. Bags depth/risk alerting | `WIRED` | `ADOPTED` | Bags depth is accepted baseline; only route-specific post-baseline score fan-in remains partial. |

## Detailed Findings

### F-01 - `PARTIAL` Route-specific score/policy fan-in is missing after the accepted Bags baseline

Evidence:

- Bags baseline is explicitly Bags-first (`README.md:3`) with Bags listener,
  Bags risk, Bags social enrichment, and Bags tier scoring (`README.md:55`,
  `README.md:59`, `README.md:60`, `README.md:61`).
- Current score computation still derives final score from fee-recipient and
  creator social tiers (`src/degenscope_v2/scoring/score_computer.py:165`,
  `src/degenscope_v2/scoring/score_computer.py:195`,
  `src/degenscope_v2/scoring/score_computer.py:202`).
- The resolver docstring says it queries fee recipients/creator, computes score,
  and applies a creator/social gate (`src/degenscope_v2/scoring/scoring_resolver.py:75`,
  `src/degenscope_v2/scoring/scoring_resolver.py:80`,
  `src/degenscope_v2/scoring/scoring_resolver.py:84`).
- The live gate checks the social lead and emits a `SOCIAL_LEAD_SIGNAL`
  (`src/degenscope_v2/scoring/scoring_resolver.py:298`,
  `src/degenscope_v2/scoring/scoring_resolver.py:347`).
- The modern PRD requires Bags/Pump direct fast lanes plus ScopeDex Tier 2 and
  distinct route/action surfaces (`Tracked_Resources/modern_degenscope_prd.md:16`,
  `Tracked_Resources/modern_degenscope_prd.md:86`,
  `Tracked_Resources/modern_degenscope_prd.md:87`,
  `Tracked_Resources/modern_degenscope_prd.md:90`).
- The TDD says ScopeDex requalification changes evidence, not truth, and no
  requalification source creates an auto-buy path
  (`Tracked_Resources/modern_degenscope_technical_design.md:167`,
  `Tracked_Resources/modern_degenscope_technical_design.md:223`,
  `Tracked_Resources/modern_degenscope_technical_design.md:235`).

Impact: Bags alerts may remain valid baseline behavior, but Pump.fun,
ScopeDex, Gecko, Twitter, and ScopeWallet evidence cannot be safely evaluated
with one Bags/social-led gate. Pump virtual-reserve/flow data, ScopeDex lineage,
requalification evidence, wallet facts, and active social matches need
route-specific decision semantics.

Risk: `HIGH` for post-baseline production claims; `LOW` for accepted Bags-only
baseline claims.

Confidence: `HIGH`.

Effort: `L`.

Production closure recommendation: add a versioned route-aware decision fan-in.
It must preserve the Bags baseline path while adding Pump direct, Pump attention,
ScopeDex first-seen, ScopeDex requalification, Twitter inbound/outbound, Gecko
auxiliary, and ScopeWallet evidence as separate source families with explicit
output types: primary alert, material update, review-only, external-action link,
tradeability decision, or no-op.

Prompt-pack ownership: scoring/policy closure prompt after Pump, ScopeDex,
Twitter, Gecko, Wallet, and ScopeTrade prompts; final audit must require the
route taxonomy and decision traces as evidence.

Sibling scan: `src/degenscope_v2/analysis/enrichment_worker.py:152` still says
all stages are fail-open, so missing route facts can become absent context
rather than blocked/degraded route decisions.

Remediation: `REM-01`.

### F-02 - `PARTIAL` Pump direct create events are real, but downstream enrichment/risk remains Bags-shaped

Evidence:

- DegenScope Pump parser recognizes Pump program IDs and Pump-specific create,
  buy, sell, migration markers (`src/degenscope_v2/pumpfun/parser.py:22`,
  `src/degenscope_v2/pumpfun/parser.py:387`,
  `src/degenscope_v2/pumpfun/parser.py:397`,
  `src/degenscope_v2/pumpfun/parser.py:409`).
- DegenScope parses Pump create fields including mint, bonding curve, creator,
  virtual reserves, real reserves, total supply, token program, mayhem, and
  cashback (`src/degenscope_v2/pumpfun/parser.py:260`,
  `src/degenscope_v2/pumpfun/parser.py:281`,
  `src/degenscope_v2/pumpfun/parser.py:290`,
  `src/degenscope_v2/pumpfun/parser.py:296`).
- Pump direct creates persist opportunity observations and provider events
  (`src/degenscope_v2/pumpfun/listener.py:845`,
  `src/degenscope_v2/pumpfun/listener.py:847`,
  `src/degenscope_v2/pumpfun/listener.py:880`,
  `src/degenscope_v2/pumpfun/listener.py:887`).
- Pump lifecycle builds `TokenDiscovered(platform="pumpfun")` for create events
  and appends `token_discovered`
  (`src/degenscope_v2/pumpfun/lifecycle.py:152`,
  `src/degenscope_v2/pumpfun/lifecycle.py:155`,
  `src/degenscope_v2/pumpfun/lifecycle.py:160`,
  `src/degenscope_v2/pumpfun/lifecycle.py:230`).
- The enrichment worker consumes `token_discovered` events, so Pump direct
  creates enter the legacy enrichment loop (`src/degenscope_v2/analysis/enrichment_worker.py:92`,
  `src/degenscope_v2/analysis/enrichment_worker.py:114`).
- That loop resolves identities via the Bags API and says so in its docstring
  (`src/degenscope_v2/analysis/enrichment_worker.py:145`,
  `src/degenscope_v2/bags/identity_resolver.py:1`,
  `src/degenscope_v2/bags/identity_resolver.py:179`,
  `src/degenscope_v2/bags/identity_resolver.py:206`).
- Risk derivation extracts a pool with the Bags DBC program ID and computes risk
  with the Bags program ID (`src/degenscope_v2/analysis/risk_metrics_service.py:145`,
  `src/degenscope_v2/analysis/risk_metrics_service.py:219`,
  `src/degenscope_v2/analysis/risk_metrics_service.py:225`).
- Pump public docs differ from Bags: `create_v2` initializes a Token-2022 mint
  with decimals 6 and has optional quote mint/accounts
  (`External_Projects_to_Reference/pump-public-docs/docs/instructions/COIN_CREATION.md:3`,
  `External_Projects_to_Reference/pump-public-docs/docs/instructions/COIN_CREATION.md:8`,
  `External_Projects_to_Reference/pump-public-docs/docs/instructions/COIN_CREATION.md:24`).
- Pump buy uses base token units and quote-mint semantics, not Bags DBC
  recipient social semantics
  (`External_Projects_to_Reference/pump-public-docs/docs/instructions/BUY.md:3`,
  `External_Projects_to_Reference/pump-public-docs/docs/instructions/BUY.md:46`,
  `External_Projects_to_Reference/pump-public-docs/docs/instructions/BUY.md:64`).
- The Pump reference computes price and buy output from virtual reserves
  (`External_Projects_to_Reference/pumpfun-bonkfun-bot-main/src/platforms/pumpfun/curve_manager.py:82`,
  `External_Projects_to_Reference/pumpfun-bonkfun-bot-main/src/platforms/pumpfun/curve_manager.py:109`,
  `External_Projects_to_Reference/pumpfun-bonkfun-bot-main/src/platforms/pumpfun/curve_manager.py:113`).

Impact: The old report's "Pump has no alert hook" was too broad. The direct
Pump lifecycle does emit `token_discovered`, but the next stage is not
Pump-aware enough to evaluate Pump create/curve/flow facts correctly or alert
with Pump-specific evidence.

Risk: `HIGH` for Pump production readiness.

Confidence: `HIGH`.

Effort: `L`.

Production closure recommendation: add Pump-specific identity/risk/scoring
adapters after `token_discovered`. They must consume direct-chain Pump fields
first, use Pump virtual-reserve/real-reserve/Token-2022/quote-mint semantics,
carry unknown states for unavailable flow, and avoid Bags API identity as a
required Pump alert precondition.

Prompt-pack ownership: Pump direct lane closure before any Pump production
delivery or ScopeTrade approval.

Sibling scan: tests already assert Pump create persistence; extend them to prove
post-discovery Pump evaluation does not call Bags-only pool derivation.

Remediation: `REM-02`.

### F-03 - `PARTIAL` Pump platform API/livestream attention is correctly shadow, but delivery policy is unfinished

Evidence:

- README records verified Pump platform surfaces: currently-live, mint metadata,
  creator profile/history, stream URLs, participant counts, progress, price, and
  reserve/curve fields (`README.md:122`, `README.md:124`, `README.md:125`,
  `README.md:126`, `README.md:127`).
- The Pump addendum says a single mint should map to one candidate/update thread
  and attention is a lead, not proof
  (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:39`,
  `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:40`).
- Platform APIs are enrichment, not the direct-chain source of truth
  (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:43`).
- The four-plane model separates direct chain, Pump API attention, ScopeDex
  context, and policy/lifecycle (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:131`,
  `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:132`,
  `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:139`).
- The attention worker explicitly has no alert or trade hooks
  (`src/degenscope_v2/pumpfun/worker.py:54`,
  `src/degenscope_v2/pumpfun/worker.py:59`).
- The addendum says attention/API failures must not block direct Pump alerts or
  cause duplicate trade intent
  (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:404`).
- The final acceptance bullets forbid direct-flow confirmation when flow
  evidence is unavailable or stale and forbid Pump intelligence signals from
  creating trade intent outside the shared gate
  (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:546`,
  `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:547`).

Impact: There is no evidence that non-on-chain Pump API or livestream tokens are
supposed to create automatic alerts/trades today. The open question is product
delivery: whether attention-only or attention-plus-flow conditions should emit a
watch alert/material update, and under which capability state.

Risk: `MEDIUM`.

Confidence: `HIGH`.

Effort: `M`.

Production closure recommendation: keep Pump API attention shadow unless a
specific alert profile is approved. If approved, route it through the same
candidate lifecycle as direct Pump with clear labels: attention-only watch,
attention/flow divergence, attention-confirmed update, and no trade intent.

Prompt-pack ownership: Pump attention/calibration prompt plus final delivery
prompt.

Sibling scan: `src/degenscope_v2/pumpfun/signals.py` contains unknown-safe
policy primitives; delivery should consume those instead of ad hoc thresholds.

Remediation: `REM-03`.

### F-04 - `PASS / CLOSED_FALSE_POSITIVE` GeckoTerminal is auxiliary by design

Evidence:

- PRD says CoinGecko/GeckoTerminal provide secondary enrichment, not the primary
  price source or fast-lane event source (`Tracked_Resources/modern_degenscope_prd.md:85`).
- PRD says DexScreener/ScopeDex is the primary cross-chain market and pair
  gateway (`Tracked_Resources/modern_degenscope_prd.md:86`).
- Gecko free-path holder/concentration and fallback endpoints are useful but
  constrained (`Tracked_Resources/modern_degenscope_prd.md:928`,
  `Tracked_Resources/modern_degenscope_prd.md:940`,
  `Tracked_Resources/modern_degenscope_prd.md:942`,
  `Tracked_Resources/modern_degenscope_prd.md:943`).
- TDD marks Gecko as an optional proposed adapter below ScopeDex, not as a
  direct launch detector (`Tracked_Resources/modern_degenscope_technical_design.md:97`,
  `Tracked_Resources/modern_degenscope_technical_design.md:99`,
  `Tracked_Resources/modern_degenscope_technical_design.md:131`).

Impact: Missing adoption of the external onchain-twitter Gecko candidate/search
pipeline is not a defect if Gecko remains auxiliary holder/concentration and
fallback evidence.

Risk: `LOW`, unless product language claims Gecko primary discovery.

Confidence: `HIGH`.

Effort: `NONE`.

Production closure recommendation: no production remediation required. Keep
docs/prompts precise: Gecko may enrich/corroborate/fallback; ScopeDex/DexScreener
is the discovery gateway.

Prompt-pack ownership: none unless a future prompt changes Gecko into a
candidate source.

Sibling scan: ScopeDex and Twitter outbound search still need fan-in/search
work; do not hide those behind Gecko.

Remediation: none.

### F-05 - `PARTIAL` ScopeWallet exact issue: unknown-safe model exists, provider clients/runtime queue do not

Evidence:

- TDD limits ScopeWallet to Phase 2 fresh-launch EVM candidates after ScopeDex
  lineage (`Tracked_Resources/modern_degenscope_technical_design.md:19`,
  `Tracked_Resources/modern_degenscope_technical_design.md:387`,
  `Tracked_Resources/modern_degenscope_technical_design.md:395`).
- The router iterates source precedence, but missing clients are marked
  `unsupported` with `source_client_missing`
  (`src/degenscope_v2/wallet_intelligence/provider.py:586`,
  `src/degenscope_v2/wallet_intelligence/provider.py:589`,
  `src/degenscope_v2/wallet_intelligence/provider.py:598`).
- The convenience wrapper defaults `source_clients` to `None`
  (`src/degenscope_v2/wallet_intelligence/provider.py:692`,
  `src/degenscope_v2/wallet_intelligence/provider.py:696`,
  `src/degenscope_v2/wallet_intelligence/provider.py:702`).
- Runtime grep found `WalletEvidenceRouter(` only in tests and the wrapper, not
  in production lifecycle wiring (`tests/test_wallet_intelligence_router.py:166`,
  `tests/test_wallet_intelligence_router.py:347`,
  `src/degenscope_v2/wallet_intelligence/provider.py:702`).

Impact: ScopeWallet is not unsafe; it is incomplete. It can represent unknown,
unsupported, and degraded wallet facts, but production cannot fetch provider
facts or feed them into route decisions.

Risk: `MEDIUM`.

Confidence: `HIGH`.

Effort: `M`.

Production closure recommendation: instantiate lifecycle-owned provider clients,
queue eligible fresh ScopeDex EVM candidates, persist source responses/evidence,
and feed wallet verdicts into score/policy as unknown-safe evidence.

Prompt-pack ownership: ScopeWallet provider wiring prompt after ScopeDex
fresh-lineage evidence.

Sibling scan: wallet router tests already cover source precedence; add runtime
queue and lifecycle tests rather than rewriting the model.

Remediation: `REM-04`.

### F-06 - `PARTIAL` TwitterFetcher lacks active token-to-tweet search/recheck

Evidence:

- DegenScope exposes an inbound TwitterFetcher webhook route
  (`src/degenscope_v2/web/routes/twitterfetcher.py:100`).
- Incoming `new_tweet` events are handled through legacy active-trade matching
  and normalized ScopeSocial event recording
  (`src/degenscope_v2/web/routes/twitterfetcher.py:154`,
  `src/degenscope_v2/web/routes/twitterfetcher.py:159`).
- The launchpad correlation function is pure and requires supplied candidates;
  runtime usage was found in tests, not a live worker
  (`src/degenscope_v2/social/launchpad_correlation.py:103`).
- TwitterFetcher documents `GET /twitter/search`, a required `query`, cursor,
  Latest/Top type, and advanced search operators
  (`Resources/TwitterFetcher_API_Documentation.md:876`,
  `Resources/TwitterFetcher_API_Documentation.md:890`,
  `Resources/TwitterFetcher_API_Documentation.md:891`,
  `Resources/TwitterFetcher_API_Documentation.md:892`,
  `Resources/TwitterFetcher_API_Documentation.md:896`).
- The docs also support pagination and `since_id`/`max_id`
  (`Resources/TwitterFetcher_API_Documentation.md:976`,
  `Resources/TwitterFetcher_API_Documentation.md:983`).
- Launchpad shared monitor routes exist for Bags/Pump-style inbound discovery
  (`Resources/TwitterFetcher_API_Documentation.md:1270`,
  `Resources/TwitterFetcher_API_Documentation.md:1281`,
  `Resources/TwitterFetcher_API_Documentation.md:1282`).

Impact: DegenScope can receive social evidence, but cannot actively ask "who is
talking about this new candidate now?" across exact contract address, ticker,
cashtag, token name, and bounded alias variants.

Risk: `MEDIUM-HIGH` for social freshness and narrative corroboration.

Confidence: `HIGH`.

Effort: `M`.

Production closure recommendation: build a candidate-driven Twitter search
worker that schedules query variants by candidate source. Use exact CA first,
then ticker/cashtag and token name aliases, with ambiguity scoring, pagination
budget, retry windows, and persisted search/match evidence. Social must remain
auxiliary and cannot replace direct Bags/Pump or ScopeDex lineage.

Prompt-pack ownership: TwitterFetcher/social correlation prompt after canonical
candidate and ScopeDex lineage are stable.

Sibling scan: include Pump/Bags launchpad monitor payloads and active search in
one dual-path design; do not rely on inbound monitors alone.

Remediation: `REM-05`.

### F-07 - `PARTIAL` Bags manual route bypass is accepted baseline; Pump manual fallback should be router-strict or documented

Evidence:

- Manual buy evaluates policy before live execution
  (`src/degenscope_v2/telegram/trade_executor.py:467`,
  `src/degenscope_v2/telegram/trade_executor.py:520`,
  `src/degenscope_v2/telegram/trade_executor.py:533`).
- Bags manual buy calls `coordinator.bags_trader.execute_buy(...)` directly
  (`src/degenscope_v2/telegram/trade_executor.py:560`,
  `src/degenscope_v2/telegram/trade_executor.py:561`).
- Pump manual buy uses router when present
  (`src/degenscope_v2/telegram/trade_executor.py:568`,
  `src/degenscope_v2/telegram/trade_executor.py:571`,
  `src/degenscope_v2/telegram/trade_executor.py:572`).
- Pump manual buy falls back directly to `coordinator.pumpfun_trader` when the
  router is absent (`src/degenscope_v2/telegram/trade_executor.py:585`,
  `src/degenscope_v2/telegram/trade_executor.py:586`).
- Pump manual sell has the same router-first/direct-fallback shape
  (`src/degenscope_v2/telegram/trade_executor.py:1196`,
  `src/degenscope_v2/telegram/trade_executor.py:1215`).
- The router already handles Pump route unavailable when `pumpfun_trader` is
  missing (`src/degenscope_v2/trading/router.py:108`,
  `src/degenscope_v2/trading/router.py:109`,
  `src/degenscope_v2/trading/router.py:120`).

Impact: Bags direct execution should not be treated as a post-baseline defect.
The real route-boundary issue is post-baseline Pump parity: direct fallback can
skip router-level unavailability/result normalization.

Risk: `MEDIUM`.

Confidence: `HIGH`.

Effort: `S-M`.

Production closure recommendation: either require router presence for Pump
manual execution or document direct Pump trader fallback as a tested equivalent
boundary with identical decision IDs, approval/readiness/safety gates, and
failure semantics.

Prompt-pack ownership: ScopeTrade/Pump manual execution closure.

Sibling scan: verify buy and sell together.

Remediation: `REM-06`.

### F-08 - `PARTIAL` Live trading YAML is intentional soak posture, but lacks auditable guard evidence

Evidence:

- Safe typed defaults disable manual trading and live coordinator execution
  (`src/degenscope_v2/core/config.py:183`,
  `src/degenscope_v2/core/config.py:716`,
  `src/degenscope_v2/core/config.py:717`).
- Committed YAML enables manual trading and coordinator live mode
  (`config/config.yaml:58`, `config/config.yaml:940`,
  `config/config.yaml:942`).
- Capital policy blocks when balance after reserve is exhausted
  (`src/degenscope_v2/trading/capital_policy.py:41`,
  `src/degenscope_v2/trading/capital_policy.py:42`,
  `src/degenscope_v2/trading/capital_policy.py:51`).
- Manual execution also checks SOL reserve before calling the trader
  (`src/degenscope_v2/telegram/trade_executor.py:533`,
  `src/degenscope_v2/telegram/trade_executor.py:542`).

Impact: The operator intent is valid: live toggles can collect production soak
logs while a deliberately low wallet balance prevents successful trades. The
audit cannot verify that low balance or blocked-spend behavior from repository
files alone, so production approval needs a redacted evidence artifact.

Risk: `MEDIUM-HIGH` if the guard artifact is missing or stale; `LOW-MEDIUM`
when a redacted low-balance soak proof is current.

Confidence: `HIGH` on config state, `MEDIUM` on runtime low-balance assertion
because it is operator-provided context.

Effort: `S`.

Production closure recommendation: keep the YAML posture if it is needed for
live soak, but add a runbook and `playground/out/production_soak_guard/`
artifact proving wallet public key, redacted balance, reserve threshold,
blocked decision IDs, no fill signatures, and no retry storm.

Prompt-pack ownership: final rollout/runbook gate.

Sibling scan: no secret values should enter the artifact; cite credential type
and public key/address only if safe.

Remediation: `REM-07`.

### F-09 - `PARTIAL` Lifecycle/devops scripts need TwitterFetcher-grade production controls

Evidence:

- DegenScope deploy applies migrations, restarts one systemd service, and polls
  `/health` (`scripts/deploy_production.sh:239`,
  `scripts/deploy_production.sh:241`,
  `scripts/deploy_production.sh:242`,
  `scripts/deploy_production.sh:249`).
- DegenScope starts several in-process workers with unretained `create_task`
  calls (`src/degenscope_v2/web/main.py:288`,
  `src/degenscope_v2/web/main.py:499`,
  `src/degenscope_v2/web/main.py:505`,
  `src/degenscope_v2/web/main.py:507`).
- TwitterFetcher deploy captures running worker groups and can roll them back
  (`External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:100`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:116`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:134`).
- TwitterFetcher deploy waits for log-event barriers
  (`External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:193`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:200`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh:209`).
- TwitterFetcher stop script stops in reverse dependency order and verifies
  SQLite handles (`External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:3`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:31`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:55`,
  `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:205`).

Impact: A green `/health` check may not prove every worker lane started, stayed
alive, or released SQLite handles cleanly during deploy/stop.

Risk: `MEDIUM`.

Confidence: `HIGH`.

Effort: `M`.

Production closure recommendation: add DegenScope-owned deploy/stop scripts
with service-state capture, rollback, named worker health, log-event barriers,
graceful reverse-order shutdown, and SQLite WAL/SHM handle verification.

Prompt-pack ownership: operations/runbook closure before final launch approval.

Sibling scan: also add in-app task registry so script-level status reflects real
worker state.

Remediation: `REM-08`.

### F-10 - `PARTIAL` Source taxonomy is documented, but not enforced as a single decision contract

Evidence:

- PRD defines Tier 1 Solana direct Bags/Pump and Tier 2 ScopeDex-only
  non-Solana intelligence (`Tracked_Resources/modern_degenscope_prd.md:16`,
  `Tracked_Resources/modern_degenscope_prd.md:90`,
  `Tracked_Resources/modern_degenscope_prd.md:121`,
  `Tracked_Resources/modern_degenscope_prd.md:122`).
- TDD says ScopeDex on Solana enriches/reconciles but never replaces Bags/Pump
  direct detection (`Tracked_Resources/modern_degenscope_technical_design.md:17`,
  `Tracked_Resources/modern_degenscope_technical_design.md:18`).
- TDD explicitly separates ScopeDex discovery, requalification, and external
  action surfaces (`Tracked_Resources/modern_degenscope_technical_design.md:206`,
  `Tracked_Resources/modern_degenscope_technical_design.md:223`,
  `Tracked_Resources/modern_degenscope_technical_design.md:658`).
- Pump addendum requires one active Pump candidate per mint and deduped
  material updates (`Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:222`,
  `Tracked_Resources/modern_degenscope_pumpfun_intelligence_addendum.md:545`).

Impact: The intended taxonomy exists in docs, but product decisions remain easy
to flatten in code/reports: "new token", "DexScreener token", "tweet token",
and "Pump token" are not equivalent candidate states.

Risk: `MEDIUM`.

Confidence: `HIGH`.

Effort: `M`.

Production closure recommendation: add a source taxonomy matrix to the runbook
and enforce it in the route-aware fan-in: source family, candidate state,
allowed output, disallowed output, required evidence, and owner prompt.

Prompt-pack ownership: cross-stack service gate / final audit prompt.

Sibling scan: alert copy should name the source family to avoid implying false
causality or launch authority.

Remediation: `REM-09`.

### F-11 - `PARTIAL` Python style grep remains non-zero for relative imports

Evidence:

- Required relative import grep found package `__init__.py` re-export imports in
  `src/degenscope_v2/web/middleware/__init__.py:1`,
  `src/degenscope_v2/web/middleware/__init__.py:2`,
  `src/degenscope_v2/core/__init__.py:3`, and
  `src/degenscope_v2/core/__init__.py:8`.
- `from src.` grep returned no hits in the audit run.
- `poetry run mypy src/`, `poetry run black src/ --check`, and
  `poetry run ruff check src/` all passed in the audit run.

Impact: This is style-contract debt, not a runtime production blocker.

Risk: `LOW`.

Confidence: `HIGH`.

Effort: `S`.

Production closure recommendation: either convert these re-exports to absolute
`degenscope_v2.*` imports or document a narrow package `__init__.py` exception
in the style baseline and prompt checks.

Prompt-pack ownership: Python style/post-task verification contract.

Sibling scan: no `src.degenscope_v2` imports were found.

Remediation: `REM-10`.

## Reference Fidelity Summary

| Reference | Verdict | Evidence-backed assessment |
|---|---:|---|
| Bags production baseline | `ADOPTED` | Accepted baseline. README and live modules confirm Bags-first design. Social/tier scoring and direct Bags trader are not defects by themselves (`README.md:3`, `README.md:61`, `README.md:73`). |
| Pump public docs | `PARTIAL` | DegenScope parser captures many Pump create fields, but downstream evaluation must respect Token-2022, 6 decimals, quote mint/account, virtual reserves, and Pump buy/sell semantics (`External_Projects_to_Reference/pump-public-docs/docs/instructions/COIN_CREATION.md:8`, `External_Projects_to_Reference/pump-public-docs/docs/instructions/BUY.md:3`). |
| pumpfun-bonkfun-bot | `PARTIAL` | Direct logsSubscribe and virtual-reserve patterns are represented, but DegenScope still needs Pump-specific post-discovery risk/score closure (`External_Projects_to_Reference/pumpfun-bonkfun-bot-main/src/monitoring/universal_logs_listener.py:80`, `External_Projects_to_Reference/pumpfun-bonkfun-bot-main/src/platforms/pumpfun/curve_manager.py:82`). |
| DexScraper/DexScreener | `ADOPTED` | ScopeDex is the intended primary Tier 2 and Solana enrichment gateway; Gecko does not replace it (`Tracked_Resources/modern_degenscope_prd.md:86`, `Tracked_Resources/modern_degenscope_technical_design.md:296`). |
| Gecko/onchain-twitter pipeline | `ADOPTED` | Adopted as auxiliary enrichment only. Reference candidate search is not mandatory because DegenScope PRD makes Gecko secondary enrichment/fallback (`Tracked_Resources/modern_degenscope_prd.md:85`, `Tracked_Resources/modern_degenscope_prd.md:940`). |
| TwitterFetcher API | `PARTIAL` | Inbound webhook path exists; outbound `/twitter/search` and launchpad monitor capabilities are documented but not runtime-wired for DegenScope candidate search (`Resources/TwitterFetcher_API_Documentation.md:876`, `Resources/TwitterFetcher_API_Documentation.md:1270`). |
| ScopeWallet references | `PARTIAL` | Unknown-safe contracts exist; provider-client/runtime queue adoption is missing (`src/degenscope_v2/wallet_intelligence/provider.py:586`). |
| TwitterFetcher deploy/stop ops scripts | `PARTIAL` | DegenScope has a deploy script, but not the rollback/log-barrier/reverse-stop/SQLite-handle standards visible in TwitterFetcher (`scripts/deploy_production.sh:239`, `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh:55`). |
| External containment | `ADOPTED` | No production runtime imports from `External_Projects_to_Reference` were required or recommended; references remain patterns/data. |

## Pipeline Integrity Matrix

| Pipeline | Source | Processing | Persistence | Scoring/policy | Output | Verdict |
|---|---|---|---|---|---|---:|
| A. Bags new token -> alert/trade | Bags direct WSS/RPC | Bags identity, risk, social, scoring | SQLite tokens/events/scores | Bags social/tier + strategy checks | Telegram/trading coordinator | `WIRED (accepted baseline)` |
| B. Pump direct RPC/WSS create -> candidate | Pump program logs | Pump parser/lifecycle | provider event, opportunity, `token_discovered` | Legacy Bags-shaped enrichment after discovery | Possible legacy path, not Pump-specific | `PARTIAL at post-discovery Pump evaluation (F-02)` |
| C. Pump API/livestream -> attention | Pump platform API | attention features/policies | attention/features/decisions/calibration | shadow/watch semantics only | no alert/trade hook | `PARTIAL / INTENTIONAL_SHADOW (F-03)` |
| D. ScopeDex first-seen -> candidate | DexScreener WS/HTTP | ScopeDex decode/enrich/lineage | provider events/snapshots/candidates | route-aware score fan-in incomplete | alerts/external action partial | `PARTIAL (F-01, F-10)` |
| E. ScopeDex requalification -> update | profile/boost/trending changes | requalification decision | market/review memory rows | review/update decision | `SCOPE_REVIEW` update | `WIRED for update, no auto-buy` |
| F. Gecko -> enrichment | GeckoTerminal API | bounded polling/client | provider records/evidence | auxiliary only | no primary alert | `WIRED as auxiliary (F-04 closed)` |
| G. Twitter inbound -> social evidence | TwitterFetcher webhook | route discriminator/normalizer | provider/social event | active-trade catalyst or evidence | inbound-triggered only | `PARTIAL` |
| H. Twitter outbound -> candidate corroboration | Missing worker | Missing CA/ticker/name search | Missing search/match rows | Missing correlation fan-in | none | `PARTIAL (F-06)` |
| I. ScopeWallet -> wallet evidence | Missing provider clients | unknown-safe router model | wallet evidence models ready | no live verdict fan-in | none | `PARTIAL (F-05)` |
| J. Telegram manual -> trade | Telegram callback | ACL/cooldown/policy/reserve | decision/trade records | policy prelude exists | Bags direct; Pump router-first/direct fallback | `PARTIAL for Pump fallback (F-07)` |

## Quality Gate Results

| Gate | Result | Evidence |
|---|---:|---|
| `poetry run mypy src/` | `PASS` | `Success: no issues found in 147 source files` |
| `poetry run black src/ --check` | `PASS` | `147 files would be left unchanged` |
| `poetry run ruff check src/` | `PASS` | `All checks passed!` |
| `poetry run pytest tests/ -x --tb=short` | `PASS with warnings` | `617 passed, 30 warnings in 64.40s` |
| SQLite connection grep | `PASS` | Runtime connect only at `src/degenscope_v2/persistence/sqlite.py:44` |
| `from src.` grep | `PASS` | no hits |
| relative import grep | `DEBT` | package `__init__.py` hits only; see `F-11` |
| external reference import grep | `PASS` | hits are comments/docstrings, not runtime imports |
| f-string logger grep | `PASS` | no hits in required scan |
| stub/TODO/pass grep | `REVIEWED` | no `NotImplementedError` production path was found in audited seams |

Pytest warning note: the audit run emitted unawaited coroutine warnings in
tests touching `alert_router.py:1492`, `trading/coordinator.py:1209`,
`trading/coordinator.py:1339`, and `trading/coordinator.py:3792`. They did not
fail the gate, but warning-only async leaks should remain operational-quality
debt.

## Prioritized Remediation Backlog

Dependency graph:

`REM-07` -> `REM-08` -> `REM-09` -> `REM-01` -> `REM-02` -> (`REM-03`, `REM-04`, `REM-05`) -> `REM-06` -> `REM-10`

Execution order:

1. Capture live-soak guard evidence first (`REM-07`) so live toggles are
   auditable.
2. Add deploy/stop/lifecycle observability (`REM-08`) before adding more
   workers.
3. Enforce source taxonomy in a route-aware decision contract (`REM-09`,
   `REM-01`).
4. Close Pump direct post-discovery evaluation (`REM-02`).
5. Wire bounded optional lanes: Pump attention, ScopeWallet, Twitter outbound
   (`REM-03` to `REM-05`).
6. Normalize Pump manual fallback behavior (`REM-06`).
7. Clean or explicitly exempt import-style debt (`REM-10`).

### REM-01 - Route-aware score/policy fan-in

Done criteria:

- A versioned decision contract distinguishes Bags direct, Pump direct, Pump
  attention, ScopeDex first-seen, ScopeDex requalification, Gecko auxiliary,
  Twitter inbound, Twitter outbound, and ScopeWallet evidence.
- Each source family has allowed outputs and forbidden outputs.
- Bags baseline behavior remains intact unless explicitly changed.
- Decision traces persist evidence IDs, source family, route family,
  capability state, policy/config version, output type, and reason codes.
- Tests prove social-only Bags can pass under Bags policy while Pump/ScopeDex
  candidates require their own route facts.

Stop condition: do not claim broad Modern DegenScope score readiness while
post-baseline sources are evaluated only through the Bags/social gate.

### REM-02 - Pump-specific post-discovery enrichment/risk/scoring

Done criteria:

- Pump `token_discovered` events route to Pump-specific identity/risk/evidence
  adapters before generic scoring.
- Pump virtual reserves, real reserves, 6-decimal base units, Token-2022,
  quote-mint/token-program semantics, creator, lifecycle, and flow capability
  states are represented.
- Missing flow or API evidence remains `unknown`, not safe or neutral.
- Tests prove Pump direct create does not require Bags API recipients or Bags
  DBC pool extraction to produce a Pump candidate decision.

Stop condition: Pump production readiness remains `PARTIAL` while
`analysis/risk_metrics_service.py` derives Pump risk through the Bags DBC
program path.

### REM-03 - Pump attention/watch delivery

Done criteria:

- Product decision records whether Pump API/livestream attention can emit
  watch alerts/material updates.
- If enabled, attention output uses one canonical candidate/thread per mint and
  labels attention-only, attention/flow-confirmed, and divergence states.
- No attention policy creates trade intent.
- Direct Pump alerts never wait on Pump API or livestream success.

Stop condition: keep attention shadow-only until alert labels, capability
states, and delivery tests are accepted.

### REM-04 - ScopeWallet provider-client/runtime wiring

Done criteria:

- Lifecycle-owned provider clients are configured and closed safely.
- Fresh lineage-qualified ScopeDex EVM candidates enqueue wallet requests.
- Source responses and selected evidence persist with unknown/outage/stale
  states.
- Wallet verdicts feed route-aware scoring as evidence only.

Stop condition: ScopeWallet remains `PARTIAL` while all live source clients are
absent or only test-injected.

### REM-05 - TwitterFetcher active search/recheck

Done criteria:

- Candidate-driven worker issues bounded TwitterFetcher `/twitter/search`
  queries for exact CA, ticker/cashtag, token name, and safe aliases.
- Queries support pagination, `since_id`/`max_id`, retry budget, and rate-limit
  handling.
- Matches persist with query text, result type, ambiguity class, tweet ID,
  author, timestamp, and candidate relation.
- Social search can emit corroboration/update evidence but cannot replace direct
  Bags/Pump or ScopeDex lineage.

Stop condition: inbound-only Twitter evidence remains `PARTIAL`.

### REM-06 - Pump manual router/fallback parity

Done criteria:

- Pump manual buy/sell either require `TradingRouter` or document/test direct
  `pumpfun_trader` fallback as an equivalent route boundary.
- Approval, readiness, safety, reserve, policy, and failure reason semantics are
  identical across router and fallback.
- Bags direct manual execution remains documented as accepted baseline unless a
  future Bags router migration prompt changes it.

Stop condition: Pump direct fallback remains `PARTIAL` if router absence can
silently change route decision semantics.

### REM-07 - Live soak guard artifact

Done criteria:

- Add a redacted artifact under `playground/out/production_soak_guard/` showing
  wallet public identifier, redacted balance, reserve threshold, live toggles,
  blocked decision IDs, no fill signatures, and no retry storm.
- Add runbook wording explaining why live YAML is intentional and what evidence
  must be refreshed before a live soak.
- No private keys, tokens, or secret-bearing URLs appear in the artifact.

Stop condition: live-on config remains `PARTIAL` until low-balance/no-spend
evidence is current and reproducible.

### REM-08 - Deploy/stop/lifecycle production controls

Done criteria:

- DegenScope deploy script captures pre-deploy service/worker state and can
  roll back failed worker starts.
- Deploy waits for named log/event barriers per required worker, not only
  `/health`.
- Stop script shuts down in reverse dependency order and verifies SQLite
  DB/WAL/SHM handles are released.
- In-app lifecycle tracks named task handles, exceptions, health, and awaited
  shutdown.

Stop condition: deployment remains `PARTIAL` while production workers are
unretained `asyncio.create_task(...)` calls and ops scripts only restart one
systemd service.

### REM-09 - Source taxonomy enforcement

Done criteria:

- Runbook/prompt matrix lists source family, candidate state, evidence required,
  allowed output, forbidden output, and owner prompt.
- Alert payloads and decision traces include source family and route family.
- Requalification cannot create default buy intent.
- Pump API attention cannot overwrite direct-chain Pump facts.

Stop condition: keep cross-pipeline verdict `PARTIAL` while source families can
be flattened into generic "new token" handling.

### REM-10 - Import style debt closure

Done criteria:

- Relative import hits are converted to absolute `degenscope_v2.*` imports, or
  package `__init__.py` re-exports are explicitly exempted in the style
  baseline and prompt checks.
- Required grep output is documented as clean or intentionally exempt.

Stop condition: do not call import containment fully clean while the required
relative-import grep is non-zero.
