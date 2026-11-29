## PART 1

Here is what I found across `data/degenscope.db`, `logs/`, and DexScreener.

## Your DexScreener link — **seen, but rejected**

The URL points to a **pair address**, not the token mint:

| Field | Value |
|---|---|
| **Pair** (URL) | `2gmeRjs5tUKruuU13ys2NcGWYeEY88S7RQRaVwtj1E2J` |
| **Token mint** | `GCHR3KpJKhRx2SFPn5PmhRf8Lc4G67L1DwMZQZqEbonk` |
| **Symbol / name** | **Gordo** |
| **Pool** | Gordo / USD1 on Raydium CPMM |
| **DexScreener** | ~$19K mcap, +251% 1H, pair ~9 months old |

### System touchpoint

**Yes — it surfaced briefly in ScopeDex**, then was filtered out.

- **When:** `2026-07-07T20:04:56Z` (~23:05 local, UTC+3)
- **Path:** `solana_launchpad_gainers_m5` preset (DexScreener m5 gainers WebSocket)
- **Logs:** `scopedex.log` / `degenscope.log`
  - `scopedex_candidate_skipped` — reason: `missing_pair_details_launchpad_origin`
  - `scopedex_pair_details_launchpad_origin_missing` — `holders_status=holders_observed`
- **DB:** one row in `source_decision_traces` with `terminal_action=no_op`

### Not persisted further

- **Not** in `tokens`
- **Not** in `token_events`, `pump_candidate_states`, `scopedex_gainer_exit_tracking`
- **No** `alerts_sent` row for this mint/pair

### Why it was skipped

Config has `block_when_pair_details_launchpad_missing: true`. The catch-all launchpad gainers preset requires **launchpad origin proof** from DexScreener pair-details enrichment. This pair is an older **Raydium CPMM** pool (Gordo/USD1), not a verifiable launchpad-origin gainer, so it was dropped at pre-enrich validation.

---

## "Gordo" ticker search — **no persisted token**

There are **zero** rows in `tokens` with symbol or name `Gordo` / `GORDO`.

Related names **were observed** today via the GeckoTerminal auxiliary feed (`geckoterminal_observed` decision traces only — not promoted to `tokens`, no alerts):

| Mint | Pool name | Observed (UTC) |
|---|---|---|
| `HTwTqT9nnwLWepE1YqY1vApHcFerSBtRtRRXTZ7pump` | GORDON / SOL | 19:48 |
| `aVJQ3SStJip1srxHhnZVqnjG8PCAyG5WYHwiuYGTJYz` | GORDON / SOL | 20:01 |
| `4pBEFuwQexXpYCyVFoWs8VHdiwoJuYFqQp2xBVqGbonk` | Gordo / SOL | 20:06 |
| `Gq14f6yteRxogYYDWD7KoPmaHd3ZNdMCMzsMn8j1bonk` | Gordo / SOL | 20:06 |

These look like **separate copycat launches** around the same time, not your linked Raydium Gordo/USD1 pair.

---

## Bottom line

| Question | Answer |
|---|---|
| Did `2gmerjs5...` surface? | **Yes** — once, via ScopeDex gainers feed at ~23:05 local |
| Was it stored / alerted? | **No** — skipped for missing launchpad origin |
| Any `Gordo` in `tokens`? | **No** |
| Any `Gordo` in logs/data at all? | **Yes** — skip trace for your pair + several GeckoTerminal observations of other Gordo/GORDON mints |

If you want this specific Gordo (the Bonk mascot Raydium pair) to pass the pipeline, the blocker is the `missing_pair_details_launchpad_origin` gate on unscoped launchpad gainers — not a detection failure. I can dig into whether that gate should be relaxed for Bonk-origin tokens like this one if you want.

## PART 2

**`8BUfajjEqAJnyBTCDQSL4hb5rrAtbMgGLR49yaSbonk`** — seen twice today, but **not promoted** into the main token pipeline and **no alert sent**.

## Token identity (DexScreener)

| Field | Value |
|---|---|
| **Mint** | `8BUfajjEqAJnyBTCDQSL4hb5rrAtbMgGLR49yaSbonk` |
| **Symbol / name** | **Gordo** |
| **Raydium pair** | `BwTGyteK6F9aPiqG1gDKCAyTo9g4DCmKhzGqtuvqrShZ` (Gordo/SOL CPMM) |
| **Suffix** | `...bonk` (Bonk launchpad lineage) |

This is a **different** Gordo from your earlier link (`GCHR3...` on Gordo/USD1).

---

## System touchpoints

### 1. ScopeDex — seen, then skipped
- **When:** `2026-07-07T20:17:28Z` (~23:17 local)
- **Via:** `solana_launchpad_gainers_m5` on pair `BwTGyteK6F9aPiqG1gDKCAyTo9g4DCmKhzGqtuvqrShZ`
- **Reason:** `missing_pair_details_launchpad_origin` (same gate as the other Gordo)
- **Logs:** `scopedex.log`, `degenscope.log`
- **DB:** `source_decision_traces` with `terminal_action=no_op`

### 2. GeckoTerminal — auxiliary observation only
- **When:** `2026-07-07T20:19:08Z` (~23:19 local)
- **Pool:** `Gordo / SOL` on **Meteora DAMM v2**, created `20:17:49Z`
- **DB:** `provider_events` + `source_decision_traces` with `geckoterminal_observed` / `material_update_recorded`
- GeckoTerminal is **auxiliary evidence only** — it records provider events and decision traces, but does **not** create `tokens` rows or fire alerts on its own.

---

## What did **not** happen

| Check | Result |
|---|---|
| `tokens` table | **Not present** |
| `token_events` | **0** |
| `pump_candidate_states` | **None** |
| `alerts_sent` | **None** |
| Application logs (by mint) | **No direct mint log lines** — only via pair key in ScopeDex |

---

## Bottom line

This mint **did surface** in the system today as part of the Gordo copycat wave:

1. ScopeDex picked up its Raydium pair as an m5 gainer candidate → **rejected** at launchpad-origin validation.
2. GeckoTerminal saw the new pool ~2 minutes later → **logged as auxiliary evidence only**.

It never became a tracked token or triggered an operator alert. Same structural blocker as the other Gordo: the unscoped launchpad gainers preset requires verifiable launchpad origin from pair-details, and these Raydium CPMM Gordo pairs don't pass that gate.

## PART 3 — Reusable data endpoints (spike-verified 2026-07)

These endpoints were verified live from a residential IP during the Gordo spike suite
(`playground/tests/catalyst_*.py`). All three are **public and require no Cloudflare
cookie prefetch**. Any pipeline that needs name/ticker discovery, cross-venue cluster
enumeration, OG identification, or low-cost tweet enrichment should use these rather than
re-deriving them.

| Purpose | Endpoint | Notes |
|---|---|---|
| Find tokens by name/ticker (DexScreener) | `GET https://api.dexscreener.com/latest/dex/search/?q=<query>` | Returns all same-ticker pairs with `baseToken.address`, `marketCap`, `dexId`, `pairCreatedAt`, `priceChange.m5/h1`. One call enumerates the whole cluster and (via oldest `pairCreatedAt`) the OG candidate. |
| Find pools by name (GeckoTerminal) | `GET https://api.geckoterminal.com/api/v2/search/pools?query=<query>&network=<net>` | Returns pools with `pool_created_at`, `fdv_usd`, `address`. Corroborates DexScreener; returns pool addr (not mint). |
| Enrich a known tweet id (no search rate limit) | `GET https://cdn.syndication.twimg.com/tweet-result?id=<tweet_id>&token=0` | Auth-free. Returns text, author + verified, `favorite_count`, `conversation_count`, and the **quoted/replied tweet**. Use whenever a tweet id is known to avoid TwitterFetcher `/twitter/search` rate limits. |

Reusable wrappers live in `playground/tests/catalyst_search_lib.py`
(`enumerate_cluster`, `dedupe_by_mint`, `fetch_tweet_syndication`). Historical minute
OHLCV: use GeckoTerminal pool OHLCV via `src/degenscope_v2/geckoterminal/client.py` or
replay helpers in `playground/tests/catalyst_incident_replay.py`. The DexScreener internal
REST chart endpoints stay CF-blocked (403), so live spikes are reconstructed from the WS
`priceChange` fields already decoded in `scopedex/client.py`.

OG identification caveat: the OG is the oldest same-ticker token that is **also moving
now** (age + live `m5`/`h1`), evaluated at catalyst time — not merely `age > 7d` and not
requiring a prior separate runner.