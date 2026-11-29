# Pump.fun Launch, Attention, and Manual Trade Closure

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_02`
- **Finding coverage:** `F-02`, `F-03`, `F-07`, `REM-02`, `REM-03`,
  `REM-06`
- **Depends on:** prompt 01 route-aware source taxonomy and decision traces
- **Primary output:** Pump-specific post-discovery enrichment/risk/scoring,
  alert delivery, and manual buy/sell proof
- **Allowed production change:** Pump, scoring/policy, alerting, manual trade,
  persistence/tests/spikes as required

## Objective and Business Context

Close the Pump.fun production-integrity gap without weakening the accepted Bags
baseline. Pump direct on-chain discovery exists, but downstream assumptions must
be Pump-specific rather than Bags-shaped. Pump platform API/livestream/attention
evidence exists, but the product boundary must be explicit: direct RPC/WSS
launches are fast-lane launch truth; API/livestream/attention evidence is a
separate route that may create bounded Pump alerts or updates only when a mint is
verified and freshness/risk rules are satisfied.

This prompt also closes Pump manual buy/sell parity. Documentation parity is not
enough. The task must produce low-stake real Pump buy and sell proof using
existing `.env` credentials, the operator wallet/cap precedent from the Bags
live spike, saved signatures, reconciliation, and sanitized artifacts.

## Codebase Anchors

- `Resources/audits/audit_report.md:209-286` - `F-02` Pump direct downstream
  gap.
- `Resources/audits/audit_report.md:287-340` - `F-03` Pump attention delivery
  policy gap.
- `Resources/audits/audit_report.md:477-523` - `F-07` Pump manual fallback
  boundary.
- `Resources/audits/audit_report.md:775-805` - `REM-02`, `REM-03`.
- `Resources/audits/audit_report.md:834-847` - `REM-06`.
- `Tracked_Resources/modern_degenscope_prd.md:2394-2395` - Bags/Pump direct
  Solana and Tier 2 ScopeDex separation.
- `Tracked_Resources/modern_degenscope_prd.md:2431-2438` - ScopeTrade route
  checks and independent Bags/Pump strategy enablement.
- `Tracked_Resources/modern_degenscope_prd.md:2557-2560` - Pump launch
  normalization target and non-blocking slow enrichment.
- `Tracked_Resources/modern_degenscope_technical_design.md:194-203` - direct
  Bags/Pump fast lane, raw event storage, async enrichment.
- `Tracked_Resources/modern_degenscope_technical_design.md:266-283` -
  Pump.fun/PumpSwap direct fast lane and fee-like surfaces.
- `Resources/prompts/modern_degenscope_prompt_pack/11_pumpfun_listener_parser_protocol_spike.md`
  through `14d_pumpfun_shadow_calibration_and_rollout.md` - current Pump prompt
  chain and accepted artifacts.
- `External_Projects_to_Reference/pump-public-docs` - Pump trade-surface docs,
  Token-2022/decimals, `buy_v2`, `sell_v2`, creator-fee and curve semantics;
  reference material only.
- `External_Projects_to_Reference/pumpfun-bonkfun-bot-main` - listener,
  virtual-reserve curve, transaction-builder, and lifecycle patterns; reference
  material only.
- `External_Projects_to_Reference/pumpfun-apis` and
  `External_Projects_to_Reference/pumpfun-apis-bankkroll` - platform API,
  livestream, creator/history, market, mayhem/cashback, and metadata capture
  inventory; reference material only.
- `External_Projects_to_Reference/PumpTires-main` - alert-class and
  creator-history pattern inspiration only; do not copy thresholds.
- `src/degenscope_v2/pumpfun/`, `src/degenscope_v2/trading/`,
  `src/degenscope_v2/telegram/`, `src/degenscope_v2/alerting/`,
  `src/degenscope_v2/analysis/`, and `src/degenscope_v2/scoring/` - live code
  to inspect before editing.

## Scope Contract

### In Scope

- Pump direct RPC/WSS post-discovery enrichment/risk/scoring that understands
  Pump mint, creator, bonding curve, associated bonding curve, virtual reserves,
  real reserves, token program, quote token, decimals, migration/graduation,
  PumpSwap, mayhem/cashback/fee-surface labels, direct flow, and creator/history
  context where available.
- Primary Pump alerts for direct RPC/WSS launches, including non-livestream Pump
  launches.
- Bounded primary Pump alerts for verified mint plus fresh Pump API/attention
  evidence when the route-aware decision contract allows it.
- Material updates for Pump livestream/API/creator/history/flow evidence that
  arrives after a direct launch alert.
- PumpTires-inspired alert classes only as vocabulary: new deployment, King of
  the Hill style attention, returning attention, graduated/migrated, and
  creator-history context. Thresholds must come from DegenScope config,
  artifacts, calibration, or explicit owner-approved defaults.
- Manual Pump buy and sell parity with Bags: route policy, quote/freshness,
  slippage, operator wallet cap, reserve/capital guard, signature capture,
  confirmation/reconciliation, and safe failure states.
- Real low-stake Pump buy and sell proof using `.env` credentials and existing
  low-balance safeguards. Use live discovery via direct RPC/WSS, Pump API,
  DexScreener/ScopeDex, or Gecko auxiliary lookups only to find suitable test
  candidates; do not log secrets.

### Out of Scope

- Changing accepted Bags route behavior except where shared contracts require a
  non-regressing adapter.
- Copying external project code, configs, thresholds, or runtime package layout.
- Broad automated Pump strategy enablement beyond existing explicit gates.
- EVM/TON execution.
- Remote production deployment or branch push.

### Non-Goals

- Do not require Pump API/livestream evidence for a direct RPC/WSS Pump launch
  alert.
- Do not turn attention into trade intent.
- Do not call a simulated or mocked buy/sell "production proof".
- Do not silently route Pump through Bags DBC recipient identity or Bags-only
  risk assumptions.

## Behavior Contract

1. Pump direct create/migration events remain the launch-lifecycle authority.
2. Pump platform API/livestream/creator/history/metadata evidence can enrich,
   corroborate, or produce its own clearly labelled attention alert only after a
   mint is verified and freshness/source-family checks pass.
3. Non-livestream Pump launches from RPC/WSS must be alertable and must not wait
   for attention data.
4. Pump-specific risk/scoring must account for virtual-reserve and bonding-curve
   facts, token decimals, migration/graduation, creator/history context, direct
   flow, and unknown/stale states.
5. ScopeDex/Gecko can enrich/reconcile Pump market context; they must not
   replace direct Pump truth.
6. Twitter/ScopeWallet can corroborate or update; they must not create Pump
   trade intent.
7. Manual buy must evaluate Pump route policy before calling a Pump trader.
8. Manual sell must support the same route identity, slippage, confirmation,
   reconciliation, and audit proof discipline as buy.
9. If a safe route is missing, manual Pump execution fails closed with an
   operator-visible reason.
10. Live trade proof must record signatures and reconciliation outcome while
    redacting wallet secrets and private keys.

## Implementation Rules

- Read the current Pump code and accepted prompt-pack artifacts before editing.
  Do not assume the audit report alone is current.
- Compare Pump public docs and references to live code before implementing:
  `pump-public-docs`, `pumpfun-bonkfun-bot-main`, `pumpfun-apis`,
  `pumpfun-apis-bankkroll`, current DegenScope Pump code, PRD, and TDD.
- Use PumpTires only to name useful alert classes and creator-history workflow
  ideas. Any threshold, interval, scoring cutoff, risk block, or creator-history
  interpretation copied from PumpTires fails this prompt.
- Keep direct chain, API/attention, ScopeDex market context, Twitter social
  evidence, and manual trade policy as separate source families in prompt 01's
  taxonomy.
- Use the existing capital policy and operator wallet caps. If the Bags live
  spike precedent is not obvious, inspect saved Bags proof artifacts and cite the
  exact file/field used.
- Use `.env` credentials only at runtime call sites. Do not print or save
  private keys, bearer tokens, RPC URLs with secrets, or raw authorization
  headers.
- A missing live credential is not a skip. It is a blocking condition that must
  name the credential type/location without revealing its value.
- If a real buy succeeds, a real sell or documented failed-safe sell attempt must
  follow in the same proof window unless the wallet balance/capital guard blocks
  execution before funds move.
- Save sanitized artifacts under
  `playground/out/pumpfun_launch_attention_manual_trade/`.

## Verification Plan

Run focused tests and live proof first, then source gates:

```bash
poetry run pytest tests/ -k "pumpfun and (launch or attention or scoring or manual or trade or router or lifecycle)" -q
poetry run pytest tests/ -k "trade_executor or trading_router or capital_policy or pumpfun" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "pumpfun|Pump|buy_v2|sell_v2|virtual_|bonding_curve|source_family|decision_trace" src/degenscope_v2 tests playground
rg -n "PumpTires|Pump Tires|King of the Hill|creator-history" Resources/prompts/production_integrity_remediation/02_pumpfun_launch_attention_and_manual_trade_closure.md src tests
```

Live proof must include, at minimum:

```text
playground/out/pumpfun_launch_attention_manual_trade/candidate_selection.md
playground/out/pumpfun_launch_attention_manual_trade/manual_buy_sell_proof.json
playground/out/pumpfun_launch_attention_manual_trade/reconciliation.md
playground/out/pumpfun_launch_attention_manual_trade/alert_delivery_matrix.md
playground/out/pumpfun_launch_attention_manual_trade/redaction_check.md
```

The proof must show:

- selected on-curve or graduated Pump candidate and why it was safe for
  low-stake proof;
- wallet cap/reserve decision;
- buy route, quote/freshness, slippage, submitted signature, confirmation, and
  persisted trade/evidence IDs;
- sell route, quote/freshness, slippage, submitted signature, confirmation, and
  persisted reconciliation IDs;
- failure reason if any step fails closed;
- no secret values in artifacts.

## Deliverables

- Pump-specific post-discovery enrichment/risk/scoring implementation.
- Pump direct and Pump attention alert/update delivery paths with route-aware
  output types.
- Manual Pump buy/sell parity implementation and tests.
- Real low-stake Pump buy/sell proof or a hard environment blocker with exact
  missing credential type/location.
- Sanitized artifacts.
- Discrepancy/runbook/prompt-pack updates if current reality changes.
- Sibling scan covering Pump listener/parser/lifecycle/runtime/worker,
  enrichment worker, scoring resolver, score computer, alert router, message
  formatter, Telegram trade executor, trading router, capital policy, and
  persistence reconciliation.

## Blocking Conditions

- Direct RPC/WSS Pump launch alerting would become dependent on API/livestream
  evidence.
- Attention evidence would create trade intent or bypass route policy.
- Pump execution would bypass capital/reserve/operator wallet caps.
- Live proof would require exposing secrets or spending above the accepted
  low-stake cap.
- `.env` credentials needed for proof are missing or invalid.
- No safe live Pump candidate can be found after direct RPC/WSS, Pump API,
  DexScreener/ScopeDex, and Gecko auxiliary candidate search; save the search
  evidence and stop.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Audit item | Implementation owner | Stop condition |
|---|---|---|
| `F-02` | Pump post-discovery enrichment/risk/scoring | Pump route facts replace Bags-shaped downstream assumptions. |
| `F-03` | Pump attention/API delivery | Direct launch and attention alert/update paths are separated and tested. |
| `F-07` | Pump manual route boundary | Manual buy/sell use route policy or fail closed. |
| `REM-02` | Pump-specific enrichment closure | Pump curve/creator/flow/decimals/migration facts are represented. |
| `REM-03` | Pump attention/watch closure | Verified-mint attention alerts or updates are delivered without trade intent. |
| `REM-06` | Pump manual parity closure | Low-stake real buy/sell proof is saved or hard-blocked with cause. |

## Mandatory Claim Verification Gate

Before completion, re-open the audit finding text, Pump PRD/TDD sections,
accepted Pump prompt-pack artifacts, changed code, and saved live-proof
artifacts. State separately:

- what changed for direct Pump launches;
- what changed for Pump API/attention alerts or updates;
- what changed for manual Pump buy/sell;
- how Bags baseline behavior was preserved;
- why no external reference repo became a runtime dependency.
