# docs/

Versioned documentation that survives deploys and branch history.

## Knowledge Base (tracked, modular)

| File | What to read for |
|------|------------------|
| `knowledge-base/README.md` | Entry + authority chain + file map |
| `00-overview.md` | Quickstart: identity, toolchain, layout, single-process runtime, HTTP/event surface |
| `01-style-and-workflow.md` | Style baseline summary + spikes-first + completion gate |
| `02-contracts.md` | `TokenIdentity` + liquidity denylist, provider capability/budget, source taxonomy, entity graph, launchpad mint shape (suffix filtering) |
| `03-persistence.md` | SQLite WAL authority + migrations + store ~5k LOC single-owner transactional + Redis `claim_once()` fail-open + keys `ds2:*` |
| `04-config-and-lifecycle.md` | Loading `${VAR:default}`, overlay merge, Argus budgets 14+ rules, ScopeDex/social/trading keys, `event_intelligence` + author alpha (16b), `LifecycleManager` |
| `05-scopedex-pipeline.md` | **Gordo-critical** presets/queue/worker, gate order origin→lineage→venue→suffix→materiality→budget, bucket taxonomy `missing_pair_details_launchpad_origin` (2,077) vs `blocked_dex_label` (2,784) vs `non_launchpad_lineage`, mint suffix ingress, WARP proxy |
| `06-incidents-gordo.md` | Buckets, public endpoints no-CF-prefetch, query discipline `"<CA>"` + `$Ticker min_faves:N`, latency split `source_received_at → delivered`, do-not-reintroduce checklist |
| `07-social-substrate.md` | Fresh-baseline inbound working set, F1/F2/F3/reverse, Role A/B, local catalyst corroboration; operator-owned TF ingress; 16b/17b author surfaces |
| `08-alerting-catalyst.md` | Router + product labels closed `true_copycat_eligible` not age, Argus budget most-specific wins, catalyst clusters early 2 confirm 5, copycat runner linkage |
| `09-bags-pumpfun-geckoterminal.md` | WSS listeners canonical bridge bounded queue + RPC rotation + coverage window + fee-claim + insider cabal signer cache + hurdle checks, PumpFun shadow flow never-invented, Gecko traces-only unless consumer |
| `10-trading-and-wallet.md` | Coordinator `BLPOP` bypass, router Bags primary + Jupiter fallback, capital/tradeability/slippage adaptive, fortress/scalping/manual, wallet intel fresh-launch EVM 8 facts |
| `11-web-and-observability.md` | FastAPI `create_app()` lifespan, thin routes, Telegram handlers, monitoring (Bags/fee/insider listeners), analysis (risk dual windowing, marketcap StaleCache), shared logging component fanout 15 + constants |
| `12-config-ref-and-spikes.md` | `config.yaml` ~1050-line full map + bot overlays `fortress/scalping/local` + WARP sidecar, spike taxonomy ~120 files + wrapper `catalyst_search_lib.py` + prompt packs ~62 files |

## Authoritative baselines

- **Python style/type/secrets/logging/ownership/workflow** — `AGENTS.md` / `CLAUDE.md` (identical 513 lines, authoritative for Python changes + prompt authoring)
- **Workspace layout/workflow/Gordo invariants** — `.cursor/rules/project-rules-and-memories.md` (always-on, includes KB cross-ref + bucket taxonomy)
- **Tracked runbooks** — [`Resources-tracked/README.md`](../Resources-tracked/README.md) (deploy manual Contabo VPS `scope.twitgram.xyz` + prompt template + KB pointer)

## Cross-links

- Repo README `../README.md` — full runtime model, scoring tiers corrected
  `micro/small/medium/large/major/mega`, auxiliary lanes, persistence, config,
  WARP routing, fresh-baseline social substrate, webhook security, and quality
  gates.
- Knowledge base complements baseline — baseline wins for style/workflow, live code/config wins for behavior.
- Local-only artifacts: `tests/` final contract after `src/`, `playground/tests/` spikes before `src/`, `playground/out/` JSON only (forensic bundles in chat), `Resources/prompts/` task contracts, `External_Projects_to_Reference/` reference repos patterns only.
- Related plan: `.cursor/plans/gordo_catalyst_detection_ebc44a52.plan.md`, audit `Resources/audits/gordo.md` PART 3, handoff `Resources/prompts/production_integrity_remediation/15_*`.
