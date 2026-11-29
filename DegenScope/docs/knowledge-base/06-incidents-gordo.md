# 06 — Incidents: Gordo Catalyst Cluster + ScopeDex Gate-Chain

Canonical refs: `Resources/audits/gordo.md` PART 3 (spike-verified public lanes),
`Resources/prompts/production_integrity_remediation/15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md`,
`.cursor/plans/gordo_catalyst_detection_ebc44a52.plan.md`.

## Sequencing contract (Gordo lessons)

- **Evidence-first, then spike if needed:** prefer logs, SQLite, live modules, docs, refs, and existing `playground/out/` artifacts. New read-only spike under `playground/out/<incident>/` only when the miss still hinges on an open question. Owner review gate mandatory when **new** spikes change the implementation contract. Spikes are not a ritual before every edit.
- Spikes ≠ tests: spikes probe/pick defaults for unknowns (`playground/tests/` → `playground/out/`); `tests/` asserts shipped code afterward.
- No guesswork: if an assumption is still unanswered (lookback minutes, buy-metrics availability, syndication field contract), do not encode it in `src/` or config — label `unknown-needs-spike` and spike **or** claim-verify settled docs/logs/existing artifacts.
- Forensic narrative in chat not markdown under `playground/out/`. Machine-readable JSON fixtures only when automation needs.
- Task prompts are contracts: Investigation Findings Matrix (finding→evidence→artifact→implication), Spike Reference Matrix (deliverable→module→artifact), Mandatory Claim Verification Gate (module names/config keys/gate order/artifact paths live-verified), traceability map finding→test/proof.

## ScopeDex gate-chain pitfalls (critical to not reintroduce)

- **Trace full enrich pipeline, not one gate.** Origin skip `missing_pair_details_launchpad_origin` returns **before** lineage, venue, `_record_enrichment`. Fixing origin alone insufficient if `launchpad_member` lineage gate still NO_OPs Raydium/graduated OG `non_launchpad_lineage`.
- **`_maybe_queue_og_pump` already exists but only after enrich completes when `primary_alert_gate` fails with `primary_gate_stale_pair`. Origin-missing candidates never reach it. Must handle in origin proof path before return.
- **Separate drop buckets:** `missing_pair_details_launchpad_origin` (2,077 incident day) and `blocked_dex_label` (2,784) are different gates — do not conflate fixes. One config change rarely fixes multiple buckets.
- **Auxiliary feeds are not alerts:** GeckoTerminal `geckoterminal_observed` writes traces only unless explicitly wired to a consumer. Do not add more write-only producers.
- **Origin routed sentinel:** `origin_routed_to_og_lane` → `_maybe_queue_og_pump()` direct must account for `_origin_routed_candidate_keys` + lineage bypass metric.

## Bucket taxonomy (do not conflate)

| Reason code | Layer | Meaning |
|-------------|-------|---------|
| `missing_pair_details_launchpad_origin` | Origin pair-details | Catch-all preset lacks launchpad IDs and io pair-details missing |
| `origin_routed_to_og_lane` | Origin routing | Routed to OG pump attempt, not dropped (sentinel) |
| `non_launchpad_lineage` | Lineage `passes_launchpad_member_gate` | Not `verified_on_curve/graduated/origin_lineage` |
| `blocked_dex_id` | Venue set | Exact dex id blocked |
| `blocked_dex_label` | Venue label rule | Dex + label intersection (e.g. meteora dyn/dyn2/dbc/dlmm) |
| `meteora_missing_launchpad_proof` | Venue meteora special | Meteora without `proof_backed_launchpad_ids` |
| `primary_gate_missing_m5 / flat_m5 / missing_pair_age / stale_pair` | Materiality primary | m5 absent/low, pairCreatedAt absent, age >168h |
| `graduated_discovery_missing_pair_age / stale_pool` | Graduated lane | Pair age absent / >15m post-grad |
| `og_gate_*` missing_m5/insane/flat/missing_age/too_young/low_liq/low_vol/low_buys/cooldown | OG pump lane | Stricter floors for OG re-activation |
| `wildcard_chain, pool_key_not_mint, unsupported_chain, invalid_address, liquidity_or_quote_token, mint_suffix_mismatch|unrecognized` | Pre-enrich | Canonical parse + liquidity + suffix |
| `rate_limited|cooldown|budget_exhausted` | Budget admission | Provider registry + Argus budget |

## Data-lane assumptions — verified via spikes

| Assumption (pre-Gordo) | Reality (Gordo spike) |
|------------------------|-----------------------|
| DexScreener REST OHLC works | **403** — use WS `priceChange` (`scopedex/client.py`) + GeckoTerminal OHLCV |
| Oldest same-ticker token = OG | **False positive** — OG = oldest among tokens **moving now** (age + m5/h1 via `select_og_member`) |
| ≥100%/5m gain gate catches winners | Top winner only **+48.9%** first 5m — **cluster count** is primary trigger |
| Catalyst corroboration requires outbound search | **Superseded:** the fresh baseline uses local working-set evidence plus an optional known syndication anchor |

## Public endpoints (no Cloudflare prefetch — per audit PART 3)

- DexScreener search: `GET https://api.dexscreener.com/latest/dex/search/?q=<query>`
- GeckoTerminal search: `GET https://api.geckoterminal.com/api/v2/search/pools?query=<query>&network=<net>`
- Tweet syndication: `GET https://cdn.syndication.twimg.com/tweet-result?id=<id>&token=0` (auth-free; different JSON shape than TwitterFetcher)
- Spike wrappers local-only: `playground/tests/catalyst_search_lib.py`
- Probe: DexScreener pair-details `io.dexscreener.com` origin proof; Gecko OHLCV fallback.

## Twitter / social architecture (Gordo-hardened)

- **Fresh baseline:** outbound Twitter search, leading indicator, Role C1, v1
  market intelligence, shadow evaluation, and launchpad correlation are
  retired and deleted.
- **Corroboration gate:** market cluster materiality first, then local evidence
  through `load_working_set_evidence()`; a known tweet ID may be hydrated
  ephemerally through syndication.
- **Content exclusion:** applies at inbound ingest and working-set evidence
  loading to prevent hype/vote/scam pollution.
- **Monitor ingress is upstream:** user-tweet monitors are operator-curated on
  TwitterFetcher (`Resources/audits/accounts.txt` mirror). DegenScope must not add
  intelligence-side monitor mutation or subscription reconciliation — duplicate of
  Bags/trade ops and operator audit (2026-07-13). Denylist via
  `blocked_authors.json`; 16b snapshots for credibility; 17b for export/ingest only.

## Latency & product metrics

- **Enqueue→Telegram** can be fast (p50 ~6s) while **discovery→delivery** is slow (41% under 60s incident day; `PUMP_ATTENTION` p50 210s). Bottleneck upstream of `alert_router`.
- **No discovery-anchored `latency_samples` today** — add `source_received_at → alert_delivered_at` for catalyst/OG workflows per prompt 15.
- **Returns decay** is first-class metric: model upside lost per minute of delay when calibrating fast-path vs heavy analyzer blocking. Fast-path organic (viewer count ≥10) must measure decay.
- Prefer discovery-anchored `latency_samples` over enqueue-only proxies.

## Prompt authoring & review practices (project-rules)

- **Finding coverage must match matrix** — list all finding ids, not subset.
- **Artifact paths must be exact** — e.g. `cluster.windows` in `incident_replay.json`, not assumed keys; note when JSON exports are partial (`db_wave_traces` empty) vs audit doc.
- **Flag stale spike JSON** when script output diverges from behavior contract (e.g. `threshold_calibration.json` `recommendation.gain_filter` ≥100% superseded by `member_early_gains`).
- **Discrepancy log destination:** `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` for behavioral config changes with rollback path.
- **Read whole files** on hot paths (`scopedex/worker.py` enrich cache-hit and HTTP paths) before writing prompts — line-number anchors go stale quickly.
- **Distinguish sibling alert classes** from superseded patterns (`11*` decoupling series vs `08d` meta-cluster vs new catalyst-cluster).

## Threshold calibration discipline (Gordo)

- Primary early trigger: **≥2** similar-ticker launchpad tokens in rolling **5 min** (~1.2 min after catalyst tweet for Gordo).
- Optional gain corroboration: **~+40%** intra-5m or OG **≥20%** m5 — not ≥100%/5m as sole gate.
- CONFIRM tier: **≥5** tokens and/or stronger longer-horizon gain (sibling to `08d`, not replacement).
- Copycat meta: runner linkage **not age alone** — `evaluate_true_copycat_eligibility` must have `true_copycat_eligible` + runner key persisted; reasons closed set `related_below_min|runner_missing|true_copycat_eligible`.

## Do-not-reintroduce checklist

- [ ] Origin skip returning before lineage/venue/record fixed without also fixing `launchpad_member` gate for OG.
- [ ] Conflating `missing_pair_details_launchpad_origin` with `blocked_dex_label` or `non_launchpad_lineage`.
- [ ] Adding GeckoTerminal aux traces without consumer wiring.
- [ ] Assuming DexScreener REST OHLC works internally.
- [ ] Using oldest same-ticker as OG without movement filter.
- [ ] Gate on ≥100%/5m only.
- [ ] Reintroducing any retired outbound-search queue, worker, or table.
- [ ] Building intelligence-side TwitterFetcher monitor `POST`/`PATCH`/`DELETE` or SQLite subscription reconciliation (ingress is operator-curated upstream; see `07-social-substrate.md`).
- [ ] Measuring only enqueue→Telegram latency ignoring discovery→delivery.
- [ ] Treating `systemic` address as creator (from `shared/constants.py SYSTEMIC_ADDRESSES`).
