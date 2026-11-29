# Market-First Event Bridges Across Active Sources

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_12`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_11`
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-05`, plan todo `unified-lifecycle`
- **Owner Intent / Done-when:** ScopeDex, Pump, Bags, and Gecko observations re-evaluate active events through one market-first contract
- **Allowed production change:** intelligence market adapters/coordinator, narrow existing producer hooks, lifecycle/config, focused tests

## 2) Objective and Business Context

Replace separate armed-watch/reverse semantics with movement/launch observations that query eligible events. Preserve each producer’s lifecycle and proven market gates; do not turn auxiliary evidence into an alert without an explicit consumer.

## 3) Investigation Findings Matrix

| Source | Current state | Required state |
| --- | --- | --- |
| ScopeDex | Existing movement bridge | Adapt typed observation |
| Pump | Existing movement bridge, Solana-only | Adapt without trading coupling |
| Bags | Launch/social surfaces separate | Add plan-required launch observation only |
| Gecko | Auxiliary observations; no substrate bridge | Add explicit typed consumer, not write-only producer |

## 4) Codebase Anchors

- `src/degenscope_v2/scopedex/worker.py` — movement callback
- `src/degenscope_v2/pumpfun/listener.py`
- `src/degenscope_v2/bags/` — verify launch lifecycle
- `src/degenscope_v2/geckoterminal/` — observed events/client ownership
- `src/degenscope_v2/social/movement_reactions.py`, `armed_watch.py`, `reverse_lookup.py`
- `src/degenscope_v2/contracts/launchpad_mint_shape.py`
- `config/scopedex/presets.yaml`, `chain_profiles.yaml`

## 5) Scope Contract

**In:** provider-neutral market observations; active-event lookup; eligible tweet candidate policy; Role B invocation after top-K; event re-evaluation; Solana/BSC/TON chain correctness; exactly-once decision revisions.

**Out:** provider client rewrites, Bags Social Lead replacement, Base/Ethereum activation, trading execution, alert cutover, or removal of old callbacks. **Out of this prompt:** social-first `InterpretationPipeline.market_lookup` (tweet → pairs) — that is **prompt `11` mandatory work**, not optional follow-up.

**Do not skip:** if prompt `11` left `_market_lookup` as `return []`, stop and finish that seam first (or record discrepancy + unblock). Market-first bridges select tweets and re-eval events; they do **not** replace the social-first pair injectable.

## 6) Behavior Contract

1. Market observations contain canonical token identity, chain, source/receive time, movement/launch facts, and capability/missingness.
2. Candidate tweets are latest-state originals/quotes/replies in alert/arm/narrative states; exclusions apply before Role B.
3. Exact CA/cashtag outranks semantic/stem; generic stem cannot use Role B outage to alert.
4. Market timing uses event-time facts; mature market state does not mask internal latency failure.
5. Each source has one lifecycle owner; callbacks enqueue bounded work and never await network I/O in SQLite transactions.
6. Auxiliary Gecko evidence gains a consumer but no independent eligibility bypass.

## 7) Spike Contract

Provider shapes already used live are repo-verified. If Bags/Gecko callback payload lacks a required field, add a bounded source-shape spike before encoding fallback semantics; unresolved unknown must not become zero/safe.

## 8) Implementation Rules

- Reuse `TokenIdentity`, source taxonomy, mint suffix/lineage gates, and producer clients.
- Preserve Pump/Bags protocol scope and existing callback ordering.
- Keep evaluation mode non-delivering.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_market_bridges.py tests/test_social_movement_single_fire.py tests/test_social_reverse_lookup.py tests/test_social_armed_watch.py tests/test_social_substrate_mint_suffix.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover all four sources, per-chain identity, Role B allow/block/outage guard, stale/unknown market state, duplicate/restart, and no trade intent.

## 10) Acceptance Evidence Contract

Report source hooks, ownership, per-chain tests, missing provider facts, exact commands, and confirmation that no source became an unbudgeted alert producer. Confirm prompt-`11` social-first `market_lookup` is live (or record discrepancy if deferred) before claiming full bridge wiring.

## 11) Deliverables

- Typed market adapters/bridges and tests.
- Explicit source capability/missingness contract.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Four market sources | adapters + `MarketBridgeService` hooks (ScopeDex/Pump/Bags/Gecko) | `test_intelligence_market_bridges` + producer suites | live cutover `20` |
| F3/reverse replacement semantics (EI path) | `evaluate_market_observation` + CandidatePolicy | movement/armed/reverse regression | delete parallel hooks in `21` |
| Exclusions before Role B | `ContentExclusionEngine` into market `CandidatePolicy` | exclusion unit test | — |
| Stem / Role B outage guard | aggregator `role_b_outage_stem_no_fail_open` | stem-guard unit test | — |
| Exactly-once revisions | SQLite claims + Redis deny-skip | claim + coordinator tests | optional Redis-mock soak `19` |
| Evaluation non-delivery | remap `alert_now` → `arm_for_market` | evaluation-mode unit test | product enqueue `14` |
| Multi-chain | identity/gates + Gecko normalize | Solana/BSC/TON adapter tests | gated Base/Eth unchanged |
| Mature market ≠ latency mask | orthogonal reason codes | mature-move + budget test | — |

## 13) Mandatory Claim Verification Gate

Read each producer’s full callback/lifecycle path and current config before editing. Confirm which sources already bridge, exact payload fields, active chain presets, and consumers. If a plan claim differs, record it in `03_discrepancy_log.md` and spike only the missing bounded fact.

## 14) Prompt 10 Candidate Policy Handoff (consume)

Market-first bridges must **reuse** `CandidatePolicy.rank_social_candidates` / online-eligibility from prompt `10`:

- Retrieval order: exact CA → cashtag → armed event id → narrative membership → exact stem; fuzzy expands only
- Online-eligible only when latest durable decision ∈ {`alert_now`, `arm_for_market`, `accumulate_narrative`}; prior `abstain` is offline-only
- Retweets online-ineligible after complete-lane kind; exclusions before Role B
- Do not reimplement dual-lane merge or material-hash claims — those are already on the webhook path

## 15) Prompt 11 Prerequisite — Social-first lookup vs market-first bridges

Two different gaps; do not collapse them:

| Path | Owner | Seam |
| --- | --- | --- |
| **Social-first** (tweet/interpret → need `LinkablePair`s for token linker) | Prompt **`11`** | Replace `web/main.py` `_market_lookup` stub (`return []`) with cache-first + ≤1 bounded Dex/pair lookup |
| **Market-first** (ScopeDex/Pump/Bags/Gecko observation → eligible tweets → Role B / re-eval) | Prompt **`12`** (this prompt) | Typed market adapters + `CandidatePolicy` + coordinator re-eval |

Before claiming prompt-12 done-when: confirm prompt `11` removed the empty social-first stub (or log an explicit discrepancy if intentionally deferred). Do not “fix” market-first by inventing a second social-first pair client inside producer callbacks.

