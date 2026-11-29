# TASK TITLE: P1 Holder Concentration Quality and Operator Message Cleanup

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12d`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `12a` (venue gating reduces bad holder samples); `10g` accepted (formatter foundation); `12c` (creator label coordination)
- **Parallel track:** `C`
- **Finding coverage:** `TG-F07`, `TG-F08`
- **Owner Intent / Done-when:** Holder/concentration metrics exclude LP pools and contracts where identifiable; Action Surface uses DexScreener market-scan copy; evidence hashes and internal refs stripped from Telegram bodies
- **Allowed production change:** `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/alerting/alert_router.py`, holder enrichment seams (verify live module), `config/config.yaml`, focused tests

## 2) Objective and Business Context

Feedback: concentration skewed because Uniswap V2 LP and contracts count as holders (Ethereum Zagentic example); many alerts show `holders=None`; evidence lines leak `v1|evidence|…` hashes and `Action Surface: Argus/RAVN social response` misleads operators. Owner: rename Action Surface to **DexScreener market scan** style; penalize heavy concentration per Argus Omniscanner guidance (reference pattern, not copied thresholds).

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| LP/contract in holder set | feedback §8:50–8:51, DexScreener link | repo-verified |
| holders=None on Primary | multiple samples in audit file | repo-verified |
| Action Surface wording | feedback §9:21 | owner-locked rename |
| Evidence hash in body | feedback §9:51 (`v1\|evidence\|`) | repo-verified |
| REM-* overlap | `10g` REM-002, REM-010–014 | partial fix may exist |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `Resources/audits/Telegram_chat_feedbacks.txt`
- `playground/out/spike_12d_pair_details/` — Phase 0 pair-details spike (`findings.json`, redacted fixtures, `README.md`)
- `playground/tests/spike_12d_dexscreener_pair_details_holders.py` — re-run probes (`--catalog`, `--run-catalog`)
- `src/degenscope_v2/scopedex/holders.py` — `parse_pair_details_holders`, `normalize_wallet_holders`
- `src/degenscope_v2/scopedex/client.py` — `_enrich_holders`, `exclude_lp_and_contracts` from config
- `src/degenscope_v2/alerting/message_formatter.py` — Action Surface, evidence blocks
- `src/degenscope_v2/social/argus_ravn_response.py` — evidence assembly, concentration fields
- `src/degenscope_v2/alerting/alert_router.py`
- `config/config.yaml` — `scopedex.holder_concentration`
- `Resources/prompts/production_integrity_remediation/10g_telegram_formatting_quick_wins_and_alert_view_model.md`
- `https://guide.argus.bot/solana/modules/the-omniscanner/filters` — reference pattern only

## 4a) Phase 0 Spike Evidence (blocking — completed 2026-07-04)

**Artifact:** `playground/out/spike_12d_pair_details/findings.json`

| Chain | Verdict | Holder source | Notes |
| --- | --- | --- | --- |
| ethereum | GO-full | `gp` | Zagentic: ~83% raw → ~10% wallet-adjusted |
| bsc | GO-full / GO-partial | `gp` | Young PancakeV2 strong exclusion; mature CAKE minimal delta |
| base | GO-full / raw_fallback | `gp` | Aerodrome strong; Uniswap EOA-heavy pairs may skip exclusion |
| solana | GO-partial / raw_fallback | `holders` | Pair-address match only; no `isContract` on block |
| ton | **NO-GO** | — | `gp`/`holders` null — show `unknown`, never invent zeros |

**Exclusion taxonomy (EVM `gp`):** `pair_address_match`, `is_contract`, `lp_tag` (incl. PancakeV2), `lp_holder_address` (`lpHolders`, `deployerAddr`).

**Follow-up:** TON holder provider spike (`unknown-needs-spike`); Solana bonding-curve row tagging.

## 5) Scope Contract

### In Scope

- **Holder extraction:** identify and exclude LP pools, bonding-curve vaults, and known contract accounts from top-holder concentration when chain/provider data allows; document exclusion rules and `unknown` when holder list unavailable
- **Concentration scoring:** apply penalty/warning in Argus evidence or formatter when adjusted concentration exceeds config threshold (DegenScope-owned defaults; shadow/log-only acceptable initially)
- **Action Surface rename:** replace `Argus/RAVN social response` with DexScreener market-scan style label — e.g. `DexScreener market scan` or chain-specific scan name from preset/route; no implication of Twitter correlation unless social evidence present
- **Strip internal refs:** remove evidence hash lines, Review Ref, raw reason codes from Telegram body (persist in store/report only)
- **Mcap in summary:** include market cap in Argus Primary summary when snapshot field present (feedback §9:48)
- Coordinate **Creator info:** label with `12c` (use shared formatter constant)

### Out of Scope

- Full wallet intelligence graph
- ScopeDex preset changes (`12a`)
- Pump coin type lines (`12c`)

### Non-Goals

- Do not hide concentration when holder data truly unknown — show explicit unknown
- Do not copy Argus Omniscanner thresholds verbatim
- Do not remove drill-down from persisted reports

## 6) Behavior Contract

### Change 1: Wallet-only holder concentration

- **Current:** raw holder addresses may include LP/contracts
- **Required:** normalized holder set with exclusion tags; recalculated concentration for evidence line
- **Integration:** enrich path before Argus response; EVM + Solana fixtures from feedback

### Change 2: Action Surface operator copy

- **Current:** `Action Surface: Argus/RAVN social response`
- **Required:** DexScreener market-scan style; optional secondary line only when Twitter/social evidence attached
- **Pattern reference:** `message_formatter.py` Action Surface helpers (~899, ~1576)

### Change 3: Evidence hash stripping

- **Current:** `v1|evidence|…` in Telegram body
- **Required:** hashes only in persisted payload / operator web view
- **Integration:** `10g` view-model seam

### Change 4: Summary mcap

- **Required:** Primary summary includes liquidity/mcap when available on snapshot

### Shared formatter helpers (landed with 12c deeplink pass — do not duplicate)

- **`CREATOR_INFO_LABEL`:** operator label `Creator info:` (not “Creator history:”)
- **`_format_scope_identity_block` / `_format_ticker_line`:** linked ticker + CA dexscreener/explorer block for Scope, Pump, copycat, legacy Bags formatters
- **`_format_known_entity_party_lines` / `_format_prior_launches_lines`:** known-entity sections with optional prior-launch deeplinks when `prior_launches` enriched upstream
- **Upstream enrichment:** `attach_creator_prior_launches()` in `alerting/known_entity_enrichment.py` (scoring resolver + fee-claim router)

## 7) Implementation Rules

- Follow `AGENTS.md`; low-cardinality log reasons for holder exclusion counts
- Config thresholds under `scopedex` or `argus_delivery` — not hardcoded magic numbers without config

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'formatter or argus or holder or concentration or action_surface' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "Action Surface|v1\\|evidence\\|" src/degenscope_v2/alerting/
```

## 9) Acceptance Evidence Contract

1. LP/contract exclusion rules documented with fixtures
2. No evidence hashes in formatted Telegram output
3. Action Surface uses market-scan copy
4. Python gates pass

## 10) Deliverables

- Holder normalization + formatter updates
- Tests with Ethereum LP fixture and Solana samples
- Chat forensic: before/after message samples, exclusion taxonomy

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Phase 0 pair-details spike | `playground/out/spike_12d_pair_details/` | spike script + fixtures | TON NO-GO → D77 |
| LP/contract exclusion | `scopedex/holders.py`, `client.py` | `tests/test_scopedex_holders.py` | Solana vault tagging unknown-needs-spike |
| `exclude_lp_and_contracts` config | `config.yaml`, `ScopeDexClient` | pytest disable-flag test | — |
| Action Surface rename | `message_formatter.py`, `argus_ravn_response.py` | `tests/alerting/test_holder_concentration_formatter.py` | — |
| Hash stripping | `message_formatter.py` | rg + formatter tests | — |
| Mcap in summary | `argus_ravn_response.py` | argus fixture tests | — |
| High-concentration warning | formatter + config thresholds | formatter tests | — |

**Status:** **accepted** (2026-07-04). Verifier `12f` must confirm bundle non-regression.

## 12) Mandatory Claim Verification Gate

Re-open `message_formatter.py` Action Surface paths and argus evidence builder. Confirm whether `10g` already stripped hashes partially. Do not duplicate formatter helpers — extend shared view model.
