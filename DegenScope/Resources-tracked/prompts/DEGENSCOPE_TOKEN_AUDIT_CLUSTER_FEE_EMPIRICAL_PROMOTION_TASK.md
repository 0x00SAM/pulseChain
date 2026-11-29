# FUTURE TASK — DegenScope Token Audit, Holder-Cluster & Fee-Integrity Empirical Promotion

## Status

**Blocked until** the Solana token-audit runtime-closure remediation and downstream soak/integrity verification have non-failing verdicts and a sufficient clean prospective corpus exists.

This task exists because the implementation phase intentionally introduced new holder/distribution/cluster/fee dimensions as observe/shadow evidence rather than inventing profitable live thresholds from one historical slice.

## Objective

Use the clean prospective CALLGRAPH and baseline DegenScope outcome corpus to determine whether any of the newly collected audit dimensions deserve promotion from observational/shadow context into live alert filtering, prioritization or strategy segmentation.

Do not modify provider acquisition semantics in this task unless a verified measurement defect makes the data invalid. Do not promote a rule merely because it looks intuitive or because it reduces alert volume.

## Required evidence families

Analyze at minimum:

- holder count and holder growth;
- Pump provider Top-10;
- GMGN provider Top-10;
- ScopeDex wallet-adjusted Top-10 where semantically applicable;
- dev/creator holding rate;
- sniper holding rate/count;
- bundler holding rate/count;
- insider/bot/fresh-wallet/private-vault context where available;
- private clustered supply observed;
- largest private cluster;
- top-3/top-5 cluster supply;
- cluster-adjusted Top-10;
- holder-independence compression;
- creator/dev/sniper/bundler/caller-linked cluster supply;
- shared private-funder/private-intermediary context;
- longitudinal cluster growth/decline/merge/split state;
- cluster-level PnL/flow/fee economics where covered;
- priority fee, builder/tip and separable base-network fee components;
- compatible-window fee/trade, fee/trader, fee/volume, trades/trader and volume/trader metrics;
- `fee_activity_consistency_v1` state;
- provider/coverage/missingness/sampling state.

## Cohort and leakage rules

- Use only evidence available at each decision cutoff for live-policy analysis.
- Historical Atlas catch-up fetched later may be used for retrospective structural research only and must remain separately identified.
- Keep CALLGRAPH effective episode as the prospective CALLGRAPH denominator.
- Keep baseline policy/candidate denominator complete, including shadow would-reject candidates.
- Respect Atlas Expansion sampling probability/strata; do not compare enriched suspicious tokens against an unrepresentative denominator.
- Exclude provider-unavailable observations from metric-specific denominators rather than treating missing as zero.
- Do not combine provider Top-10 or fee definitions that have different semantics.

## Required stratification

At minimum stratify/adjust by:

- alert family;
- token age;
- call/decision MCap regime;
- Pump bonding-curve vs PumpSwap/post-graduation/other venue phase;
- liquidity/volume band;
- CALLGRAPH caller-rank/confirmation regime where applicable;
- calendar/time split;
- provider coverage state.

## Outcome measures

Use the existing lane-specific outcome authorities. Evaluate as applicable:

- 1.25x / 1.5x / 2x / 3x hit rates;
- peak multiple / MFE;
- MAE / drawdown;
- forward return by fixed horizon;
- peak retention;
- time to threshold;
- simulated/shadow entry/exit expectancy;
- missed-winner cost for candidate filters;
- alert volume reduction;
- precision/recall-like tradeoff for profitable opportunities.

## Statistical discipline

For every candidate rule or feature:

1. state hypothesis before using the confirmatory slice;
2. report sample size and coverage;
3. use prior-only features/cutoffs;
4. separate exploratory and confirmatory periods;
5. correct/track multiple testing across families;
6. report effect size and uncertainty, not p-value alone;
7. test stability across time and relevant MCap/age/venue strata;
8. retain an untouched later replication period where sample permits;
9. evaluate missed-winner/false-rejection cost;
10. refuse promotion when the effect is coverage-driven, provider-specific without explanation, unstable or underpowered.

Do not fit a threshold and validate it on the same observations.

## Fee-specific requirement

Do not test an unqualified `total_fee < Y` rule.

Fee analysis must use semantically compatible windows and portable components. Provider aggregate totals remain auxiliary. A fee-activity anomaly may be promoted only after showing that its residual adds information beyond age, MCap, venue, volume, trades and trader count.

## Cluster-specific requirement

Do not use raw cluster count as the primary adverse variable without supply/economic context.

Prioritize:

- total private clustered supply;
- largest/top-3 cluster supply;
- creator/dev/sniper/bundler-linked cluster supply;
- cluster-adjusted concentration;
- independence compression;
- longitudinal concentration/cluster change;
- recurring cross-token private structures.

Keep common infrastructure mediation separate from private-cluster evidence.

## Promotion outcomes

For each evaluated dimension classify:

- `retain_observational`;
- `retain_shadow`;
- `promote_priority_modifier`;
- `promote_live_filter`;
- `promote_strategy_segment`;
- `retire_no_signal`;
- `insufficient_evidence`.

A promotion must specify:

- exact semantic metric/provider/version;
- threshold or model form;
- applicable alert families/strategy regimes;
- minimum coverage required;
- missing-data behavior;
- versioned policy/config change;
- rollback condition;
- monitoring/replication requirement.

## Safety

- No capital activation in the empirical-analysis task itself.
- No retroactive rewriting of historical policy decisions.
- No silent mutation of Strategy V3; any CALLGRAPH hard-policy change requires a new explicit strategy composition version.
- Preserve the old policy/version for auditability.

## Done-when

The task produces a decision-complete promotion report and, only for rules that pass the statistical/replication/cost gates, a separate implementation contract describing the exact versioned policy change. Negative/insufficient results are valid outcomes.
