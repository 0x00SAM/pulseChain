# External Source Boundary Normalization and Aggregator Fallback

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_02b`
- **Finding coverage:** boundary-shape follow-up from prompt 02, with
  additional source-adapter and aggregator-route mismatch checks
- **Depends on:** prompts 01 and 02 completed or explicitly blocked
- **Primary output:** normalized external-source adapters, route-aware
  aggregator fallback for non-Pump/Bags Solana tokens, and live-shape regressions
- **Allowed production change:** Pump, trading, scoring, alerting, Telegram,
  Twitter/source adapters, tests, docs, and sanitized artifacts as required

## Objective and Business Context

The live Pump proof work exposed a broader contract risk: several seams are
still assuming a source payload shape or route identity that may only hold for a
subset of live providers. The repo already proved that Pump creator stats and
live attention can be fetched from the frontend surfaces, but the production
path must not depend on stale field names, RPC-only assumptions, or doc-only
shape guesses.

This prompt is a remediation prompt, not a proof-only note. The next agent
should fix the confirmed boundary mismatches it finds, add the narrow
regressions that lock the fix in, and only use artifacts to document what was
changed or why a specific seam was already correct.

This prompt exists to harden the boundary layer around every external source the
production runtime actually consumes:

- Pump.fun API, livestream, metadata, creator/history, and attention payloads;
- DexScreener/ScopeDex HTTP and WS surfaces;
- TwitterFetcher shared downstream API surfaces documented in
  `Resources/TwitterFetcher_API_Documentation.md`;
- any other live source adapter that currently normalizes payloads only
  partially or relies on a stale field alias;
- manual Solana trading route selection when the token is not Pump.fun or Bags
  native, where the correct fail-open alternative is the aggregator route
  already implemented in the trading stack.

The goal is not documentation parity. The goal is to confirm that live payload
shapes are actually ingested and processed by the production code, that source
families remain distinct end to end, and that manual trading can still execute
any Solana token through the aggregator fallback when the token is not a Pump
or Bags asset.

## Codebase Anchors

- `AGENTS.md` - repo-local Python style, logging, typing, and evidence rules.
- `Resources/prompts/production_integrity_remediation/02_pumpfun_launch_attention_and_manual_trade_closure.md`
  - the current Pump proof prompt and its live boundary context.
- `Resources/TwitterFetcher_API_Documentation.md` - shared downstream API shape
  reference that must be checked against live code, not trusted blindly.
- `Tracked_Resources/modern_degenscope_prd.md` - product authority for
  route-aware source families, manual routing, and external data boundaries.
- `Tracked_Resources/modern_degenscope_technical_design.md` - architecture
  authority for routing, adapters, and source-family separation.
- `src/degenscope_v2/pumpfun/` - Pump adapters, quality, worker, listener,
  attention, and live API normalization.
- `src/degenscope_v2/analysis/` - HTTP/WS market-data adapters and scoring
  helpers that may still assume one source shape.
- `src/degenscope_v2/alerting/` - message formatting and route-aware rendering.
- `src/degenscope_v2/trading/` - router, Bags trader, Jupiter/aggregator
  client, PumpSwap/Meteora trader, capital policy, and manual execution seams.
- `src/degenscope_v2/telegram/` - manual buy/sell callback execution.
- `tests/` - existing source-taxonomy, routing, capital, pumpfun, and telegram
  regressions to extend rather than duplicate.

## Scope Contract

### In Scope

- Re-open live code paths that consume external payloads, confirm their actual
  runtime shape, and patch any confirmed mismatch at the boundary.
- Normalize Pump.fun creator/profile/attention payloads so live frontend fields
  such as followers, following, linked X handles, and live viewer counts are
  recognized at the boundary instead of being treated as missing or unknown.
- Check for the same pattern anywhere else we ingest live HTTP/WS/source data:
  DexScreener, ScopeDex, TwitterFetcher, and any other adapter that can surface
  stale or alias-shaped responses, then fix confirmed mismatches in the same
  pass.
- Preserve route-family context end to end so Pump curve, PumpSwap, Bags, and
  aggregator outputs remain distinct.
- Make manual trading fail closed for missing wallet/capital context, but route
  any non-Pump, non-Bags Solana token through the aggregator fallback already
  present in the trading stack instead of forcing a route-specific dead end.
- Add narrow regressions that prove the boundary normalization and fallback
  behavior against live-shaped payloads, and keep the regression focused on the
  actual fix rather than a doc-only discrepancy note.

### Out of Scope

- Rewriting the accepted Bags baseline.
- Adding a new execution provider.
- Copying external repository code or thresholds.
- Replacing direct Pump truth with API or social evidence.
- Remote deployment or production branch push.

### Non-Goals

- Do not assume a source is correct because its docs say so.
- Do not convert an unknown or stale field into a successful eligible result
  without an explicit normalization rule and test.
- Do not stop at identifying a fixable mismatch if it can be safely corrected in
  scope.
- Do not turn attention or enrichment into trade intent.
- Do not weaken capital, reserve, or operator-wallet guards in order to force a
  proof.

## Behavior Contract

1. Direct launch truth remains source-owned: Pump on-chain events are still the
   authority for launch lifecycle and flow.
2. External payload normalization happens at the adapter or worker boundary, not
   in downstream business logic.
3. Unknown, stale, unsupported, and unavailable remain distinct states.
4. Manual trading must handle all Solana tokens by choosing the right route:
   Pump/Bags-specific paths when appropriate, aggregator fallback when not.
5. If a live source shape changes, the code must normalize it explicitly or fail
   closed with a traceable reason.
6. A doc-only match is not sufficient. Live shape, code path, and regression must
   all agree.
7. If a confirmed mismatch is safe to fix in scope, the expected outcome is a
   code change plus regression, not just an artifact.
8. No secret values may appear in logs, artifacts, or prompt output.

## Implementation Rules

- Start by re-reading the live modules and current tests, not just this prompt.
- Verify actual response payloads before patching aliases or introducing a new
  adapter branch.
- If the live payload shape is wrong, patch the seam and then prove the fix with
  a regression.
- Keep normalization logic close to the source boundary:
  - Pump API/worker/quality for Pump shapes;
  - market-data adapters for DexScreener/ScopeDex and any WS/HTTP payloads;
  - TwitterFetcher integration points for social shape contracts;
  - trading router/manual executor for route-family fallback.
- Preserve structured logging and secret redaction.
- Keep route-family, source-family, and lifecycle-state fields separate.
- If a live source shape is already handled correctly, do not rewrite it.
  Instead, add a regression and document the confirmed no-op.
- If a source shape is not yet wired in production, patch only the confirmed
  seam and keep the change narrow.
- Save sanitized evidence under
  `playground/out/external_source_boundary_normalization_and_aggregator_fallback/`.

## Verification Plan

Run focused tests and the relevant source gates first:

```bash
poetry run pytest tests/test_source_taxonomy_decision_fanin.py tests/test_trading_router.py tests/test_tradeability_capital_policy.py tests/test_telegram_integration.py tests/monitoring/test_pumpfun_fast_lane.py tests/monitoring/test_pumpfun_lifecycle_and_trader.py -q
poetry run pytest tests/ -k "pumpfun or twitter or scopewallet or scopesocial or router or trade_executor or capital_policy" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

The live boundary proof should record, at minimum, the following in sanitized
artifacts:

- Pump creator/profile/attention payload shape evidence;
- at least one confirmed live field normalization for followers/following or
  live-viewer counts;
- at least one source-adapter regression for a live-shaped alias or missing
  field;
- a manual-trade route matrix showing Pump/Bags-specific versus aggregator
  fallback routing;
- a blocker note if live credentials are missing or invalid.

## Deliverables

- Normalized source-boundary adapters or worker/service seams for confirmed
  mismatches.
- Manual-trading route fallback that can execute any Solana token through the
  aggregator path when Pump/Bags-specific routing is not appropriate.
- Focused tests for the confirmed normalization and fallback behavior.
- Concise notes for any surfaces that were already correct and did not require
  a code change.
- Sanitized artifacts under
  `playground/out/external_source_boundary_normalization_and_aggregator_fallback/`.
- Any prompt-pack or runbook updates only if live reality changes.

## Blocking Conditions

- Live response shapes cannot be inspected from the actual source.
- A credential needed to verify a live external source is missing or invalid.
- The aggregator route is not available in the current runtime and no safe
  fallback exists.
- A boundary change would weaken direct Pump truth, Bags baseline behavior, or
  capital/reserve safety.
- Source normalization would require secrets to be logged or saved.
- A confirmed mismatch is discovered but the agent leaves it unfixed without a
  valid blocker.

## Traceability Map

| Focus area | Owning seam | Stop condition |
|---|---|---|
| Pump creator/profile/attention shape | `src/degenscope_v2/pumpfun/api_client.py`, `quality.py`, `worker.py`, `attention.py` | Live frontend fields are normalized and regressions prove the shape is ingested. |
| Pump direct vs attention boundary | `src/degenscope_v2/pumpfun/listener.py`, `alerting/alert_router.py`, `alerting/message_formatter.py` | Attention remains enrichment-only unless the route contract explicitly allows a bounded update. |
| TwitterFetcher downstream shape | `Resources/TwitterFetcher_API_Documentation.md`, any consuming adapter or service seam | Live code and docs agree on the shared API fields actually consumed by DegenScope. |
| DexScreener/ScopeDex payload shape | market-data adapter or scoring seam discovered in the repo | Confirmed alias/missing-field mismatches are normalized or blocked with a reason. |
| Manual Solana route fallback | `src/degenscope_v2/trading/router.py`, `telegram/trade_executor.py`, `trading/jupiter_client.py`, `trading/coordinator.py` | Any non-Pump, non-Bags Solana token can route through the aggregator without violating caps. |

## Mandatory Claim Verification Gate

Before completion, re-open the live source files, the documentation surface,
the relevant tests, and any saved artifacts. State separately:

- which live source shapes were verified;
- which payload aliases or missing fields were normalized;
- how manual trade routing falls back to the aggregator for non-Pump/Bags
  tokens;
- which boundary mismatches remain blocked, if any;
- how direct Pump truth and Bags baseline behavior were preserved.
