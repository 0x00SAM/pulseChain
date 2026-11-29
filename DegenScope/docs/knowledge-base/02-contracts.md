# 02 — Canonical Contracts

## TokenIdentity (`contracts/identity.py`)

```python
@dataclass(frozen=True, slots=True)
class TokenIdentity:
    chain_id: str                     # normalized
    normalized_address: str
    original_address: str
    display_address: str | None
    @property identity_key: str       # v1|{chain}|{addr}
    @classmethod from_address(chain, addr, display?) -> TokenIdentity
    @classmethod legacy_solana(mint) -> TokenIdentity
```

- **Chain aliases:** `eth → ethereum`, `bnb → bsc`.
- **Validation:** EVM regex `0x[a-fA-F0-9]{40}` + zero-address deny + `eth_utils.is_address` checksum path; Solana via `solders.Pubkey`; TON `^(EQ|UQ)[A-Za-z0-9_-]{45,55}$`.
- **System program guard:** `11111111111111111111111111111111` invalid mint.
- **Liquidity denylist** per chain (not valid Scope alert candidates, but allowed for ingestion):
  - `solana`: WSOL, USDC `EPjF...`, USDT `Es9v...`.
  - `ethereum`: WETH `0xC02a...`, USDC/DAI/WBTC zero.
  - `bsc`/`base`: WBNB/WETH, USDT, USDC, DAI.
- Helpers:
  - `is_raydium_pool_address(addr)` → starts `DLMM`/`CLMM`.
  - `classify_scopedex_candidate_key(chain, key, preset_enrich_kind) → ScopeDexIdentityKind mint|pair|pool`.
  - `resolve_scopedex_alert_mint(chain, mint, candidate_key, candidate_kind) -> str | None` — fail-closed on pool + denylist.
  - `is_liquidity_token(chain, addr)`.

## Provider capability & budget (`contracts/provider.py`)

Types: `ProviderSharedScope process|deployment|egress_ip|account`, `ProviderPriority fast_alert|interactive|enrichment|replay`, `ProviderAdmissionResult allow|queue|reject|cooldown`, `ProviderCircuitState closed|open|half_open`, `CapabilityState available_authoritative|available_observed|available_derived|unknown_pending_enrichment|unavailable_for_source|stale|contradictory|rate_limited`, legacy alias `unavailable → unavailable_for_source`.

```python
class ProviderCapabilityRule(BaseModel):  # extra=forbid
    provider_key, route_family, field_or_fact_name: str
    chain_scope: str | None
    capability_state: CapabilityState  # legacy normalized
    authority_class, precedence: str
    freshness_ttl_seconds: float >0
    cache_policy: cache_first|cache_only|skip_cache
    display_behavior, execution_eligibility, ...

class ProviderCapabilityRegistry:
    def route_policy(self, provider, route_family, shared_scope) ...
    def resolve_capability(...) -> ProviderCapabilityRule  # safe unknown when missing
    def admit(self, req: ProviderBudgetRequest, redis_cache, now) -> ProviderBudgetDecision
```

`RedisCacheLike` Protocol subset `claim_once/hgetall/hset/delete`. Decision `to_evidence_record(source_event_id, source_pointer_or_hash)`.

Decision literals:
`OpportunityDecisionKind`: `observed, eligibility_evaluated, strategy_selected, strategy_skipped, risk_rejected, route_unavailable, execution_attempted, execution_failed, execution_confirmed, manual_action_received, manual_unconfirmed, position_exited_by_policy, position_exited_by_emergency, coverage_state, outcome_measured, outcome_unmeasurable, tradeability_blocked, capital_reserved_or_position_cap`
`OpportunityDecisionStatus`: `observed, eligible, blocked, downsized, confirmed, failed, unconfirmed, measured, unmeasurable, unknown`.

## Source taxonomy (`contracts/source_taxonomy.py`)

```python
SourceFamily: bags_new_tokens, pump_direct, pump_platform_api, scopedex_fresh_candidates, twitterfetcher_inbound, geckoterminal_auxiliary, ...
DecisionOutputType: PRIMARY_ALERT | MATERIAL_UPDATE | NO_OP | TRADEABILITY_DECISION | REVIEW_ONLY
DecisionTerminalAction: ALERT | HOLD | BUY | SELL | TRADE_EXECUTION_ATTEMPT | ...
```

Matrix: allowed output per family, alias normalization `bags → bags_new_tokens`, `pumpfun_direct → pump_direct`. `SourceDecisionTrace` append-only with stable `trace_id`, builder `build_source_decision_trace()`.

## Launchpad mint shape (`contracts/launchpad_mint_shape.py`) — recent

- Patterns:
  - Solana base58 32-44 `pump$` pumpfun, `bags$` bags, `brrr$` printr, `bonk$` launchlab, BSC `0x[a-f0-9]{36}4444$` fourmeme.
- Pure functions:
  - `infer_launchpad_from_mint_suffix(chain, mint) -> str | None`
  - `expected_launchpad_id_from_preset_ws(ws_url) -> str | None` — when WS has `launchpadIds` filter, first entry.
  - `evaluate_mint_suffix_ingress(chain, mint, ingress_lane, config: MintSuffixFilterConfig, preset_launchpad_id) -> SuffixIngressDecision` with `admit | admit_inferred | reject_mismatch | reject_unrecognized`
  - `mint_suffix_reject_reason(...) -> str | None` — reason code `mint_suffix_mismatch | _unrecognized | _rejected`
  - Cluster helpers: `filter_cluster_members_by_mint_suffix()`, `enumerate_cluster()`, `rank_pairs_for_stems()`.
- Config `MintSuffixFilterConfig`: `enabled`, `strict_for_scoped_presets`, `infer_for_catchall`, `launchlab_strict_bonk`, `require_recognized_suffix_for_auxiliary`, exempt lanes `pumpfun_rpc, pumpfun_platform_api, bags_onchain`.

## Entity graph (`contracts/entity_graph.py`)

- Node kinds: `wallet, token_lifecycle, candidate, launch, cohort, route, outcome, entity_relation`.
- Edge kinds: `creator_of, early_buyer_of, appears_in_cohort, bought_in_slot, appears_in_same_early_window, migrated_to, observed_funding_relation, associated_with_outcome`.
- IDs deterministic SHA256 stable JSON: `v1|entity_node|sha256`.
- Validation `validate_relationship_claim()` enforces `Observed relationship:` prefix, bans `same cabal` language.
- `EntityGraphMaterialization` composes nodes/edges/evidence/features/cohorts.

## Profitability / tradeability (`contracts/profitability.py`)

- `TradeabilityRequest/Decision`: route_state `available/blocked/unavailable`, quote freshness deadline, impact/slippage vs thresholds, permitted_amount, blocked safe_max downsize.
- `CapitalAllocationRequest/Decision`: caps by tradeability, reserve, strategy/ platform caps, correlation, statuses `eligible/blocked/downsized`, reasons `position_cap_reached/reserve_exhausted/tradeability_permitted_zero/downsized_by_policy` (automated Fortress/Scalping; not applied to manual buys).
- Opportunity ledger projection via `build_source_decision_trace`. Historical `manual_policy_overrides` table may exist in SQLite but has no runtime writer.

## Cross-cut conventions

- All contract models Pydantic `extra="forbid"` where validation boundary.
- Stable IDs: `_stable_json()` sorted separators, SHA256 `_stable_hash()`.
- Decimals exact persistence `format(f)`, ISO `strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3]+"Z"`.
- Unknown-safe: return `unknown_pending_enrichment`, `contradictory`, `stale` distinct — never coerce to safe/eligible.
