# DegenScope-V2 Knowledge Base

Tracked, modular reference for DegenScope-V2-Production. Built from live
reads of `AGENTS.md`, `.cursor/rules/project-rules-and-memories.md`,
`pyproject.toml`, `config/config.yaml`, and parallel deep exploration of all
`src/degenscope_v2/` modules (2026-07-10).

**Audience:** developers and coding agents working on this repository. The
knowledge base supplements the style baseline — it does not replace it.

## How to use

1. **Starting work?** Read `00-overview.md` first, then the file(s) relevant
   to your task area.
2. **Style, typing, logging, persistence rules** remain authoritative in
   [`AGENTS.md`](../../AGENTS.md) / [`CLAUDE.md`](../../CLAUDE.md) (identical).
   This KB expands on architecture, not style.
3. **Incident context and sequencing** lives in
   [`.cursor/rules/project-rules-and-memories.md`](../../.cursor/rules/project-rules-and-memories.md)
   and summarizes here in `06-incidents-gordo.md`.
4. **Keep current:** if you add a new module, pipeline, or product invariant,
   add or extend the appropriate KB file and cross-link it.

## Files

| File | Purpose |
|------|---------|
| `00-overview.md` | Repo identity, toolchain, layout, runtime model, HTTP surface, quality gates |
| `01-style-and-workflow.md` | Style baseline summary + spikes-first workflow + completion gate pointers |
| `02-contracts.md` | Canonical contracts: `TokenIdentity`, provider capability/budget, source taxonomy, entity graph, launchpad mint shape |
| `03-persistence.md` | SQLite authority, schema, `PersistenceStore`, Redis cache semantics, key conventions |
| `04-config-and-lifecycle.md` | Config loading, overlay merge, Argus budgets, social/scopeDex/wallet/trading config keys, `LifecycleManager` |
| `05-scopedex-pipeline.md` | ScopeDex presets, queue, worker, pre-enrich/enrich gate order (Gordo-critical), origin/lineage/venue, mint suffix filtering |
| `06-incidents-gordo.md` | Gordo incident findings, bucket taxonomy, latency, query discipline, public endpoints, do-not-reintroduce invariants |
| `07-social-substrate.md` | Inbound working-set evidence plane (not product alerts); EI sole-owner Telegram social families; Role A/B for InterpretationPipeline; catalyst corroboration; operator-owned TwitterFetcher ingress; 16b/17b author surfaces; Bags Social Lead (separate) |
| `08-alerting-catalyst.md` | Alert router, Argus delivery, product labels, catalyst clusters, copycat meta clustering, requalification, Bags `SOCIAL_LEAD_SIGNAL` |
| `09-bags-pumpfun-geckoterminal.md` | Bags scanner + Social Lead Twitter profile path, PumpFun shadow pipeline, GeckoTerminal fallback, fees |
| `10-trading-and-wallet.md` | Trading coordinator, capital/tradeability/slippage, fortress/scalping/manual strategies, wallet intelligence |
| `11-web-and-observability.md` | FastAPI factory, thin routes, webhook dispatch, auth, Telegram, monitoring, measurement telemetry |
| `12-config-ref-and-spikes.md` | `config.yaml` ~1050-line map, bot overlays, `playground/tests/` spike taxonomy, runbook links |
| `13-pons-operator-runbook.md` | Pons force sell + epoch-scoped EOA gas forensics (`scripts/pons_force_sell.py`, `scripts/pons_eoa_tx_forensics.py`) |
| `14-pons-syndicate-forensics.md` | Pons serial rug syndicate detection, Robinhood Chain on-chain funding graph traversal, `funder_denylist.json` registry |

## Conventions

- All paths are repo-relative unless noted.
- `py` snippets are illustrative signatures, not full source — read the linked
  source file for the precise API.
- When a KB note conflicts with live code or with `AGENTS.md`, live code and
  `AGENTS.md` win — record the discrepancy and update the KB.
- Never hardcode secrets, full provider payloads, or raw auth headers in KB
  examples.

## Tracking

This directory is **tracked** (not in `.gitignore`), so it survives deploys
and branch history. Unlike `Resources/prompts/` or `playground/`, it is
committed to `main` for production recovery and agent orientation.
