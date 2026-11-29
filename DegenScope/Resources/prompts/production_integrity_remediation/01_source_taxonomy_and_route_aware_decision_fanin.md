# Source Taxonomy and Route-Aware Decision Fan-In

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_01`
- **Finding coverage:** `F-01`, `F-10`, `REM-01`, `REM-09`
- **Depends on:** `00_remediation_series_overview.md`
- **Primary output:** runtime-enforced source-family taxonomy plus
  route-aware decision traces
- **Allowed production change:** Python source, migrations/tests if needed,
  bounded prompt/runbook/discrepancy sync

## Objective and Business Context

Implement the missing route-aware decision fan-in identified by
`Resources/audits/audit_report.md`. The goal is not to replace the accepted
Bags baseline. The goal is to make every post-baseline source family declare
what kind of decision it may produce and to prove, at runtime, that evidence is
not silently scored through the wrong Bags-shaped assumptions.

The decision layer must support these source families as distinct runtime
contracts:

- Bags new tokens;
- Pump.fun direct RPC/WSS new launches and migrations;
- Pump.fun platform API, livestream, creator, attention, and flow context;
- ScopeDex fresh candidates;
- ScopeDex gainers, pumps, boosts, profile/trending requalification, and
  existing-token follow-up;
- TwitterFetcher inbound and outbound corroboration;
- ScopeWallet internal evidence;
- GeckoTerminal auxiliary evidence;
- ScopeForge/ScopeLab follow-through.

Allowed output types are: `primary_alert`, `material_update`, `review_only`,
`external_action`, `tradeability_decision`, and `no_op`.

## Codebase Anchors

- `Resources/audits/audit_report.md:150-208` - `F-01` route-specific fan-in.
- `Resources/audits/audit_report.md:616-655` - `F-10` taxonomy enforcement.
- `Resources/audits/audit_report.md:758-774` - `REM-01`.
- `Resources/audits/audit_report.md:879-891` - `REM-09`.
- `Tracked_Resources/modern_degenscope_prd.md:2394-2395` - Tier 1 Pump/Bags
  and Tier 2 ScopeDex separation.
- `Tracked_Resources/modern_degenscope_prd.md:2431-2438` - ScopeTrade route
  checks and independent Bags/Pump strategy enablement.
- `Tracked_Resources/modern_degenscope_prd.md:2557-2560` - direct Bags/Pump
  latency target and slow-enrichment non-blocking rule.
- `Tracked_Resources/modern_degenscope_technical_design.md:194-203` - Bags and
  Pump direct fast lane plus async ScopeDex/Gecko updates.
- `Tracked_Resources/modern_degenscope_technical_design.md:226-235` -
  requalification is evidence/update, not default auto-buy.
- `Tracked_Resources/modern_degenscope_technical_design.md:651-663` - alert and
  action surfaces by route.
- `Resources/prompts/modern_degenscope_prompt_pack/01_prompt_series_overview.md`
  - accepted product contracts and prompt order.
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` -
  latest accepted drift rows.
- `AGENTS.md`, `pyproject.toml`, and
  `.cursor/rules/project-rules-and-memories.md` - local style and evidence
  rules.

## Scope Contract

### In Scope

- A typed, code-level source-family taxonomy. Documentation-only taxonomy does
  not satisfy this prompt.
- Runtime enforcement at source ingestion, enrichment, scoring/policy fan-in,
  alert/review delivery, and tradeability/capital policy boundaries.
- Durable or replayable decision traces that record source family, source route,
  input evidence identifiers, output type, score/policy reason, unknown/stale
  fields, and terminal action/no-op outcome.
- Bags baseline preservation. Bags may continue through the accepted social/tier
  scoring path unless a later explicit Bags policy prompt changes it.
- Route-aware handling for Pump direct, Pump attention/context, ScopeDex fresh
  candidates, ScopeDex requalification/gainers, Twitter corroboration,
  ScopeWallet, Gecko auxiliary evidence, and ScopeForge/ScopeLab follow-through.
- Tests and sanitized artifacts under
  `playground/out/source_taxonomy_decision_fanin/`.

### Out of Scope

- Pump-specific manual trade proof; prompt 02 owns it.
- TwitterFetcher outbound-search implementation; prompt 03 owns it, though this
  prompt must define how searched evidence is consumed.
- Lifecycle/deploy script changes; prompt 04 owns them.
- Python import cleanup unrelated to the taxonomy/fan-in implementation; prompt
  05 owns it.
- Remote production deployment or pushing a branch.

### Non-Goals

- Do not create a generic "everything is scored the same" abstraction.
- Do not turn GeckoTerminal into a primary candidate source.
- Do not make ScopeDex requalification a default buy signal.
- Do not let ScopeWallet, Twitter, Gecko, or ScopeForge bypass native launch
  detection and normal gates.

## Behavior Contract

1. A runtime source-family value is mandatory for every candidate or evidence
   item entering score/policy fan-in.
2. Unknown or stale evidence remains visible as unknown/stale. It must not be
   collapsed into false, zero, safe, or eligible.
3. Bags direct launches retain accepted baseline behavior.
4. Pump direct launches may produce `primary_alert` and a later
   `tradeability_decision` only through Pump-specific route facts and normal
   ScopeTrade/capital gates.
5. Pump platform API/livestream/attention may produce `primary_alert` only when
   a verified mint and fresh API/attention evidence meet a route-specific
   product policy; otherwise it produces `material_update`, `review_only`, or
   `no_op`. Attention alone must not create trade intent.
6. ScopeDex fresh candidates may produce `primary_alert` or `external_action`.
   Non-Solana Tier 2 routes must never produce internal execution.
7. ScopeDex requalification/gainers may produce `material_update`,
   `review_only`, or `external_action`; default internal buy remains blocked.
8. TwitterFetcher evidence may corroborate, requalify, or add social relation
   classes; it may not replace Bags/Pump direct detection or ScopeDex lineage.
9. ScopeWallet evidence may adjust risk/profile/review/tradeability decisions
   only through internal source-owned facts and unknown-safe fallback.
10. GeckoTerminal remains auxiliary enrichment/fallback.
11. ScopeForge/ScopeLab remains read-only recommendation/replay follow-through
    unless a future prompt explicitly adds a new delivery surface.

## Implementation Rules

- Re-open live scoring, policy, alert, ScopeDex, Pump, TwitterFetcher,
  ScopeWallet, GeckoTerminal, ScopeForge/ScopeLab, and persistence modules
  before editing. Treat prompt text as a contract, not as proof of live code.
- Prefer existing contracts and persistence primitives. Add a small shared type
  module only if no existing contract can carry source family and output type
  cleanly.
- If a migration is required for durable decision traces, make it append-only and
  replay-safe. Use `PersistenceStore` and existing migration conventions.
- Each source family must have at least one positive fixture and one blocked or
  no-op fixture, except families that are explicitly unavailable in local
  artifacts; those must record `unknown-needs-spike`.
- Fan-in code must be deterministic and testable without provider secrets.
- Do not widen trade execution. Decision fan-in may produce a
  `tradeability_decision`; it must not submit trades directly.
- Keep logs structured, low-cardinality, and redacted.
- Update `03_discrepancy_log.md`, `post_task_verification_runbook.md`, or
  downstream prompt wording only when the implemented reality changes a prior
  assumption.

## Verification Plan

Run focused checks first, then full source gates:

```bash
poetry run pytest tests/ -k "source_taxonomy or route_aware or decision_trace or scoring or scopedex or pumpfun or scopewallet or twitterfetcher" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "SourceFamily|source_family|DecisionOutputType|decision_trace|primary_alert|material_update|external_action|tradeability_decision" src tests playground
rg -n "Cielo|PulseChads" src/degenscope_v2 Resources/prompts/production_integrity_remediation/01_source_taxonomy_and_route_aware_decision_fanin.md
```

Save a sanitized decision matrix under:

```text
playground/out/source_taxonomy_decision_fanin/decision_matrix.md
playground/out/source_taxonomy_decision_fanin/trace_samples.json
```

The matrix must include every source family, one input example, the output type,
the reason, and whether the route is alertable, update-only, review-only,
external-action-only, tradeability-only, or no-op.

## Deliverables

- Runtime taxonomy and route-aware fan-in implementation.
- Tests proving accepted Bags behavior is preserved.
- Tests proving Pump direct, Pump attention, ScopeDex fresh, ScopeDex
  requalification, Twitter, ScopeWallet, Gecko auxiliary, and ScopeForge/ScopeLab
  decisions route to the correct output type.
- Saved sanitized artifacts.
- Discrepancy/runbook/prompt-pack sync if implementation reality changes.
- Sibling scan covering scoring, enrichment worker, alert router, tradeability
  policy, ScopeDex review path, Pump worker/lifecycle, TwitterFetcher adapter,
  ScopeWallet provider, and Gecko runtime.

## Blocking Conditions

- Runtime taxonomy cannot be enforced without changing accepted Bags behavior.
- A source family would need provider secrets or live network access to test even
  the deterministic fan-in contract.
- A proposed path would allow non-Solana internal execution.
- A proposed path would treat Gecko as primary discovery.
- A proposed path would call Cielo/PulseChads infrastructure.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Audit item | Implementation owner | Stop condition |
|---|---|---|
| `F-01` | route-aware scoring/policy fan-in | Every source family has a runtime output decision and trace. |
| `F-10` | source taxonomy enforcement | Taxonomy is enforced in code, not only docs. |
| `REM-01` | decision fan-in closure | Bags baseline preserved; post-baseline lanes no longer use one Bags/social gate. |
| `REM-09` | taxonomy closure | Source-family matrix and tests prove route separation. |

## Mandatory Claim Verification Gate

Before completion, re-open `Resources/audits/audit_report.md`, this prompt,
the changed files, and the generated decision matrix. State the exact evidence
that proves each source family maps to an allowed output type and that Bags
baseline behavior was not regressed.
