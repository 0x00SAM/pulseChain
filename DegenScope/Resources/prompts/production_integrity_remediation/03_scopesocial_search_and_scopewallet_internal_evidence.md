# ScopeSocial Search and ScopeWallet Internal Evidence

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_03`
- **Finding coverage:** `F-05`, `F-06`, `REM-04`, `REM-05`
- **Depends on:** prompts 01 and 02
- **Primary output:** outbound TwitterFetcher search/recheck plus internal
  ScopeWallet evidence routing
- **Downstream consumer:** `03a_argus_ravn_social_market_response_and_alert_latency.md`
  consumes the generic search/recheck primitives from this prompt and owns the
  full market-response/OG/copycat alert loop
- **Allowed production change:** TwitterFetcher client/worker, social
  correlation, ScopeWallet provider/router, persistence/tests/spikes as needed

## Objective and Business Context

Build the social and wallet evidence moat that the audit found missing. Current
TwitterFetcher support is inbound/webhook-oriented; DegenScope also needs active
token-to-tweet and narrative-to-token search/recheck. Current ScopeWallet has an
unknown-safe model, but it must be wired from DegenScope-owned/internal evidence
sources instead of imagined external provider clients.

Cielo and PulseChads are benchmark references only. They are not runtime
clients, provider adapters, credential sources, or direct infrastructure in this
prompt.

This prompt is the foundation, not the entire Argus/RAVN product loop. It must
produce reusable outbound search/recheck primitives, query-family persistence,
ambiguity states, and ScopeWallet source routing. Prompt 03a then wires those
primitives into ScopeDex gainers/requalification, existing-token pumps, OG/
copycat scoring, and light/heavy alert delivery.

## Codebase Anchors

- `Resources/audits/audit_report.md:381-424` - `F-05` ScopeWallet runtime queue
  and provider-client issue.
- `Resources/audits/audit_report.md:425-476` - `F-06` TwitterFetcher outbound
  search/recheck issue.
- `Resources/audits/audit_report.md:806-833` - `REM-04`, `REM-05`.
- `playground/out/production_integrity_remediation/prd_tdd_prompt_pack_gap_map.md`
  - product-DNA map proving TwitterFetcher API search support exists while
  DegenScope runtime search wiring remains missing.
- `Resources/TwitterFetcher_API_Documentation.md:876-976` - documented
  advanced `/twitter/search` parameters and operators.
- `Tracked_Resources/modern_degenscope_prd.md:1162-1209` - deterministic-first
  token/social analysis and search/correlation contract.
- `Tracked_Resources/modern_degenscope_prd.md:1436-1440` - correlation
  direction and relation classes.
- `Tracked_Resources/modern_degenscope_prd.md:1712-1721` - narrative/ticker
  search path and unsupported-language guard.
- `Tracked_Resources/modern_degenscope_prd.md:1768-1769` - launch-to-tweet
  reverse correlation for exact identity, aliases, and timing proximity.
- `Tracked_Resources/modern_degenscope_prd.md:1786-1790` - OG token discovery
  distinction between old tokens and fresh copycats.
- `Tracked_Resources/modern_degenscope_prd.md:2021-2030` - reply/quote,
  Pump.fun runner, ScopeDex cross-chain, and gainer watcher products.
- `Tracked_Resources/modern_degenscope_prd.md:2572-2579` - search outage must
  be visible and cannot block direct alerts.
- `Tracked_Resources/modern_degenscope_technical_design.md:215-218` -
  deterministic extraction of CAs, tickers, names, replies, quotes, and URLs.
- `Tracked_Resources/modern_degenscope_technical_design.md:420-427` -
  TwitterFetcher auxiliary/corroborative role.
- `Tracked_Resources/modern_degenscope_technical_design.md:569-598` -
  TwitterFetcher adapter requirements and alias resolution order.
- `Tracked_Resources/modern_degenscope_technical_design.md:613-644` - meta
  clustering and cross-chain related-token discovery.
- `Resources/prompts/modern_degenscope_prompt_pack/21_cielo_and_pulsechads_wallet_provider_contract_spike.md`
  - benchmark-only wallet signal contract.
- `Resources/prompts/modern_degenscope_prompt_pack/22_scopewallet_provider_adapter_and_analyzer_evidence.md`
  - internal ScopeWallet source hierarchy.
- `src/degenscope_v2/web/routes/twitterfetcher.py`,
  `src/degenscope_v2/social/`, `src/degenscope_v2/wallet_intelligence/`,
  `src/degenscope_v2/scopedex/`, `src/degenscope_v2/pumpfun/`, and
  `src/degenscope_v2/geckoterminal/` - live code to inspect.

## Scope Contract

### In Scope

- A TwitterFetcher outbound search/recheck client or worker using supported API
  operations, pagination, rate limits, and outage semantics.
- Search query construction for:
  - exact contract address;
  - ticker and cashtag;
  - token name;
  - aliases and normalized variants;
  - replies and quotes;
  - candidate ambiguity checks;
  - related-meta discovery and cross-chain narrative expansion.
- Search/recheck coverage for Pump.fun, ScopeDex fresh candidates, ScopeDex
  gainers/pumps, OG/narrative candidates, cross-chain meta expansion, and
  ScopeForge/ScopeLab follow-through.
- Bags remains on its existing tier path unless prompt 01's route fan-in
  requests corroboration for a specific Bags event.
- Persisted search state, query families, result provenance, relation classes,
  ambiguity state, and retry/freshness metadata.
- Reusable search/recheck interface, fixtures, and artifacts that prompt 03a can
  call without creating a second TwitterFetcher search client or query schema.
- ScopeWallet runtime wiring from DegenScope-owned/internal sources only:
  ScopeDex/DexScreener market context, Gecko auxiliary holder/concentration
  evidence where accepted, Pump creator/context where relevant, TwitterFetcher
  corroboration, persisted evidence records, and unknown-safe fallback.
- Tests and artifacts under
  `playground/out/scopesocial_scopewallet_internal_evidence/`.

### Out of Scope

- Direct Cielo/PulseChads infrastructure calls, credentials, runtime clients,
  SDKs, scraping, or provider adapters.
- Broad wallet monitoring unrelated to fresh eligible candidates.
- EVM/TON internal execution.
- New speculative AI interpretation that bypasses deterministic matching.
- Remote production deployment.

### Non-Goals

- Do not make TwitterFetcher replace direct Bags/Pump launch detection or
  ScopeDex Tier 2 discovery.
- Do not treat search silence as proof that no social evidence exists.
- Do not promote ScopeWallet unknowns into safe or eligible states.
- Do not turn ScopeForge/ScopeLab read-only recommendations into execution
  signals.
- Do not claim Argus/RAVN social-market response is complete merely because
  generic outbound search exists; prompt 03a owns the product loop.

## Behavior Contract

1. Outbound search must produce durable query records with source candidate,
   query string, query family, time window, result count, cursor/page state,
   freshness, and failure/outage classification.
2. Exact contract address matches outrank ticker/name/alias matches.
3. Ticker/cashtag and token-name matches must record ambiguity: none, single,
   multiple, stale, conflicting, or unknown.
4. Reply/quote collection must preserve parent/quoted tweet identity and not
   flatten context into a standalone direct endorsement.
5. Narrative/meta searches must label relation class and inference level.
6. Search outages and rate limits must be visible, retry-bounded, and
   non-blocking for direct launch alerts.
7. Search records must be consumable by prompt 03a using source candidate,
   query family, result identity, freshness, relation class, and ambiguity state
   without rereading raw provider payloads.
8. ScopeWallet evidence must name the internal source and freshness for each
   field.
9. Missing wallet facts remain `unknown`; stale facts remain `stale`; failed
   source calls remain `unavailable` or `failed`.
10. ScopeWallet may influence profile/risk/review/tradeability only through
   prompt 01's route-aware output types.
11. Cielo/PulseChads names may appear only as benchmark labels in docs/tests;
    no runtime path may call or configure them.

## Implementation Rules

- Re-open current TwitterFetcher docs and live API adapter code before editing.
- Use existing provider budget/backoff patterns. Do not hardcode broad polling
  intervals without a config or evidence basis.
- Use deterministic query generation first. Optional semantic expansion must be
  separately gated and must not invent ticker/name certainty.
- Store raw search result identifiers and sanitized relation evidence, not
  unbounded raw payloads in logs.
- Query constructors must be testable from fixtures for CA, ticker, name,
  aliases, replies/quotes, OG/narrative, and cross-chain meta cases.
- ScopeWallet must reuse internal candidate/evidence/provenance models where
  possible. Add only the smallest adapter/router surface needed.
- If a source field cannot be backed by an internal source, mark it unavailable
  or unknown rather than building a fake provider.
- Update prompt-pack/runbook/discrepancy wording only when implementation
  reality changes.

## Verification Plan

Run focused tests first, then full source gates:

```bash
poetry run pytest tests/ -k "twitterfetcher or scopesocial or social_search or scopewallet or wallet_intelligence or correlation" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "twitter/search|TwitterFetcher|search_query|reply|quote|cashtag|alias|ScopeWallet|wallet_intelligence" src tests playground
rg -n "Cielo|PulseChads" src/degenscope_v2 tests Resources/prompts/production_integrity_remediation/03_scopesocial_search_and_scopewallet_internal_evidence.md
```

Save sanitized artifacts:

```text
playground/out/scopesocial_scopewallet_internal_evidence/search_query_matrix.md
playground/out/scopesocial_scopewallet_internal_evidence/search_recheck_samples.json
playground/out/scopesocial_scopewallet_internal_evidence/scopewallet_source_matrix.md
playground/out/scopesocial_scopewallet_internal_evidence/unknown_stale_unavailable_cases.md
playground/out/scopesocial_scopewallet_internal_evidence/no_cielo_pulsechads_runtime_check.md
```

The search matrix must include CA, ticker/cashtag, token name, alias,
reply/quote, OG/narrative, and cross-chain meta examples.

The ScopeWallet source matrix must include each wallet field, internal source,
freshness rule, fallback state, and downstream output type.

## Deliverables

- Outbound TwitterFetcher search/recheck implementation with tests.
- Query-family and ambiguity fixtures.
- ScopeWallet internal evidence routing implementation with unknown-safe tests.
- Saved artifacts and redaction/no-runtime-provider proof.
- Prompt-pack/runbook/discrepancy updates where implementation reality changed.
- A handoff note naming the public interface/artifacts that prompt 03a must
  consume for Argus/RAVN market response.
- Sibling scan covering TwitterFetcher routes/client/worker, social correlation,
  candidate identity, ScopeDex market snapshots, Gecko auxiliary evidence,
  Pump context, ScopeWallet provider/router/analyzer, alert/review rendering, and
  route-aware decision fan-in.

## Blocking Conditions

- TwitterFetcher API documentation or current client cannot establish an
  authorized search route and no local fixture can validate query construction.
- Search implementation would block direct launch alerts on TwitterFetcher
  availability.
- ScopeWallet would require a Cielo/PulseChads runtime call.
- ScopeWallet would classify unknown or stale as safe/eligible.
- A query path would expose bearer tokens or raw secret-bearing headers.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Audit item | Implementation owner | Stop condition |
|---|---|---|
| `F-05` | ScopeWallet internal evidence routing | Internal sources feed unknown-safe wallet evidence; no external runtime clients. |
| `F-06` | TwitterFetcher outbound search/recheck | CA/ticker/name/alias/reply/quote/meta query families are implemented and persisted. |
| `REM-04` | ScopeWallet closure | Source matrix proves field provenance, freshness, fallback, and output type. |
| `REM-05` | ScopeSocial search closure | Search/recheck artifacts prove outbound candidate coverage. |
| `PD-ARGUS-RAVN` prerequisite | Search primitive handoff | Prompt 03a can consume search/recheck records without creating a second search system. |

## Mandatory Claim Verification Gate

Before completion, re-open the audit findings, TwitterFetcher API docs,
ScopeWallet prompt 21/22 contracts, changed files, and artifacts. State exactly
which non-Bags source families now receive outbound search and which internal
sources now feed ScopeWallet. Confirm explicitly that Cielo/PulseChads remain
benchmark references only. Name the artifact/interface that prompt 03a must use
for Argus/RAVN social-market response.

## Scope Signal Remediation Handoff (2026-07-03, from `08c`)

### Soak finding: social search lane idle (`SOAK-F15`)

- **Enqueue path verified:** Pump/ScopeDex Argus planning calls `upsert_social_search_request()`; soak DB has 10,089 rows — enqueue is working.
- **Processing blocker:** all rows `pending` with `attempts=0` — `TwitterSearchWorker` never claimed work during soak window. Classified as **runtime/credentials**, not a persistence/enqueue code gap.
- **Unblock checklist (owner/ops):** valid `TWITTERFETCHER_API_KEY` in `.env`; web process running with `twitterfetcher.scopesocial_search_enabled=true` and `search.enabled=true` (both true in `config/config.yaml`); confirm `twitter_search_worker_started` in logs (not `twitter_search_worker_skipped`).
- **`monitor_creation_failed` is out of scope here:** emitted by `TwitterMonitorManager` on post-buy trading monitor creation — separate from outbound ScopeSocial search worker. Owner: trading/coordinator path.
- **Downstream:** no second search system; `03a` and Pump bounded delivery should consume existing `social_search_requests` / `TwitterSearchWorker` once runtime is live.
