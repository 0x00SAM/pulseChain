# volumeBuy path — spike artifact reference (locked)

**Status:** PROCEED for production soak and EI legacy cleanup  
**Date locked:** 2026-07-14  
**Do not re-open:** provider docs hunt, HTML/`__SERVER_DATA` scrape, public-API “no buy USD” as capability blocker, v5 screener identity decode for metrics.

This handoff is the machine-checkable contract for downstream soak / Event Intelligence
cleanup agents. Implement and observe from these artifacts; do not re-measure the origin of
buy USD.

---

## Locked verdict rows

| Claim | Verdict | Evidence |
| --- | --- | --- |
| Public `api.dexscreener.com` has `volumeBuy` | **False** (aggregate `volume` + txn counts only) | `playground/out/catalyst_buy_volume_verification/buy_vol_source_conclusion.json` (`deprecated: true`) |
| `pair-details/v4` has `volumeBuy` | **False** | same + `pair_details_v4_*` dumps |
| Production buy/sell USD source | **v8 pairs-search** `wss://io.dexscreener.com/dex/screener/v8/pairs-search` | `ws_v8_pairs_search_volumeBuy.json`, `ws_volumeBuy_conclusion.json` |
| Transport | curl_cffi chrome + browser-root cookies + optional `io_proxy_url` (ScopeDex holders family) | `src/degenscope_v2/scopedex/pairs_search.py` |
| Protocol | bare protobuf subscribe → `PairsSearchChannelMessage.pairs` | vendored FDS below |
| Schema fields | `volume`=18, `volumeBuy`=19, `volumeSell`=20; windows m5/h1/h6/h24; also buyers/sellers | `ws_volumeBuy_conclusion.json` |
| HTML scrape for production | **Forbidden** | conclusion `html_scrape_for_production: false` |
| WARP required for local proof | **False** | `warp_used: false` on live proof |
| Fail-open on transport/decode | **Required** — leave buy fields `None`; use labeled aggregate/txn fallback | ScopeDex holders pattern; OG/catalyst/EI code |
| Blocks implementation | **false** | — |
| Blocks cutover / soak | **false** | soak validates the wired path; does not rediscover it |

---

## Canonical artifacts (consume these)

| Role | Path |
| --- | --- |
| Live proof | `playground/out/catalyst_buy_volume_verification/ws_v8_pairs_search_volumeBuy.json` |
| Conclusion | `playground/out/catalyst_buy_volume_verification/ws_volumeBuy_conclusion.json` |
| Probe | `playground/tests/catalyst_ws_volumeBuy_probe.py` |
| Vendored FDS | `src/degenscope_v2/scopedex/data/dex_screener_pairs_search_fds.bin` |
| Production module | `src/degenscope_v2/scopedex/pairs_search.py` |
| Decode fixture | `tests/fixtures/dex_screener_pairs_search_volumeBuy.bin` |
| Unit coverage | `tests/test_scopedex_pairs_search.py`, OG branch in `tests/test_argus_og_pump_delivery.py` |

## Superseded (do not cite as production truth)

| Artifact | Note |
| --- | --- |
| `buy_vol_source_conclusion.json` | `deprecated: true`, `superseded_by: ws_volumeBuy_conclusion.json` — “estimate until CF-safe feed” is **false** for production |
| `buy_vol_ui_source.json` | superseded |
| `server_data_endpoint_hunt.json` + other HTML hunts | spike-only oracle |
| `catalyst_buy_volume_verification.py` | public-API shape only |
| `catalyst_buy_metrics_probe.py` / `catalyst_volume_field_verification_spike.py` | do **not** prove buy USD absence |

---

## Production wiring already landed (do not re-implement)

| Surface | Behavior |
| --- | --- |
| ScopeDex HTTP enrich | `_enrich_pairs_search_volume` merges buy/sell + makers into `MarketSnapshot`; status in `raw_json` |
| Persistence | migration `045_market_snapshot_volume_buy_sell.sql`; `PersistenceStore` upsert |
| OG gate | When `volume_buy_m5` present: buy floor + optional `min_buy_share`; else legacy aggregate + buys-count. Reasons: `og_gate_low_volume_buy_m5`, `og_gate_low_buy_share` |
| Catalyst | Shared `enrich_pair_volume_metrics`; rank/format prefer true buy USD |
| EI | `LinkablePair` buy/sell windows; `buy_skew_usd` when both sides present; cold `enumerate_cluster` enrich **all** pair-addressed link candidates; cache hydrate prefers snapshot buy/sell |

---

## Residuals (impact-classified)

| Residual | Class | Known for production | `blocks_implementation` | `blocks_cutover` | Downstream proof |
| --- | --- | --- | --- | --- | --- |
| No soak census of pairs-search latency on EI cold path | Measurement / observability gap | Path is fully wired; log `market_lookup_pairs_search_enriched` emits `latency_ms` | false | false | Soak must record latency histogram from those events — not redesign buy USD source |
| Optional live probe timestamp refresh | Measurement gap | Fixture + prior live proof + FDS sufficient | false | false | Optional re-run `catalyst_ws_volumeBuy_probe.py` (no WARP) |
| Unique buyers/sellers ranking productization | Narrow / deferred product feature | Fields decoded + persisted; volume correctness does not require maker ranking | false | false | Separate product prompt if desired |
| v5 screener binary metrics decode | Explicitly out of scope | pairs-search owns buy USD | false | false | Do not expand identity WS decoder |

---

## Downstream instructions

**Soak agents**

1. Treat pairs-search enrich statuses (`ok`, `pairs_search_*`) like holders statuses.
2. Validate OG/catalyst/EI prefer buy USD when present; degraded path must stay fail-open.
3. Do **not** open HOLD/NO_GO because public search lacks `volumeBuy`.

**Event Intelligence cleanup / cutover (post-soak)**

1. Consume `buy_skew_usd` + snapshot-hydrated buy/sell; do not reintroduce txn-share as primary.
2. Do not invent a second buy-volume client or HTML scrape.
3. Legacy F2 cleanup must not regress onto aggregate-only volume semantics for buy pressure.

**Forbidden language in new docs/prompts**

- “Buy USD unavailable on DexScreener”
- “Must scrape HTML / `__SERVER_DATA`”
- “Placeholder until we can get volumeBuy”
