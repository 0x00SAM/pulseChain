Yes. The two HARs materially change the holder-data problem for DegenScope.

The strongest finding is that **we do have viable internal data sources for all six audit metrics you named**, plus substantially richer wallet-cluster and fee information. The earlier `Holders: unknown | Concentration: unknown` state is not primarily because Pump.fun lacks the data. In fact, the current DegenScope implementation is already calling one of Pump.fun's correct holder endpoints, but its normalization model does not match the response that Pump.fun is actually returning.

I also found two useful live WebSocket surfaces: **GMGN's token stream** for continuously updated audit/fee/holder state and the **InsightX Atlas Socket.IO stream** for continuously updated holder/cluster state.

I have intentionally redacted the browser/session identifiers and authenticated GMGN channels from what follows. They aren't needed for the token-data subscriptions.

## 1. The strongest endpoint: Pump.fun already exposes the entire Audit card

From your Pump.fun HAR:

```text
GET https://advanced-indexer.pump.fun/in-memory-coin/{mint}
```

This is the first endpoint I would integrate.

It required **no Authorization header and no cookie in the captured request**. The request was just made from the Pump.fun frontend origin.

For the token in your capture, one response contained:

```text
numHolders
top10HoldersPercent
devHoldingsPercent
snipersOwnedPercent
bundlerOwnedPercentageV2
sniperCount

txCount
buyCount
sellCount
volumeSol
volumeUsd

priorityFeeSol
priorityFeeUsd

builderTipSolV2
builderTipUsdV2

tradingAppFeeSolV2
tradingAppFeeUsdV2

txFeeSolV2
txFeeUsdV2

totalFees
totalFeesUSD
```

The actual snapshot in your HAR had approximately:

| Metric              | Captured value |
| ------------------- | -------------: |
| Holders             |          3,892 |
| Top 10              |       16.1842% |
| Dev holdings        |             0% |
| Sniper holdings     |             0% |
| Bundler holdings V2 |             0% |
| Transactions        |         31,397 |
| Buys                |         15,596 |
| Sells               |         15,801 |
| Volume              |  29,243.51 SOL |
| Volume              |        $2.993M |
| Priority fees       |     21.629 SOL |
| Builder tips V2     |     34.632 SOL |
| Trading-app fees V2 |     40.325 SOL |
| **Total fees**      | **96.781 SOL** |
| Total fees USD      |        ~$9,805 |

So Pump.fun itself has effectively handed us the backend for:

> **Holders · Top 10 · Dev · Snipers · Bundlers · Total Fees**

This is almost exactly the GMGN Audit card in your screenshots.

And importantly, the HAR shows this endpoint being refreshed: it isn't merely some static page bootstrap response.

### Why this should be DegenScope's primary Pump audit source

It is one JSON GET, low payload, no holder-page reconstruction, and the semantics are already those Pump.fun itself chooses to display.

I would therefore make it the **P0 primary audit snapshot** for Pump/PumpSwap tokens, rather than trying to calculate these six headline values ourselves from raw holder rows.

---

# 2. I found the reason DegenScope's current holder integration is failing

This is an important repo-level finding.

DegenScope already has:

```text
GET /coins/top-holders/{mint}
```

wired through the shared `PumpApiClient`. The current CALLGRAPH acquisition service calls `self._client.top_holders(...)`.  And the shared Pump client really does target:

```text
advanced-api-v2.pump.fun/coins/top-holders/{mint}
```

with `limit <= 100`.

So the architectural instinct was correct.

**The normalization contract is wrong.**

The live response in your HAR looks like:

```json
{
  "topHolders": [
    {
      "address": "...",
      "amount": 99502487.562189,
      "isDev": false,
      "isSniper": false,
      "isBundler": false,
      "enteredAt": 1786731589,
      "fundingSource": null
    }
  ],
  "totalHolders": 3902
}
```

But DegenScope's current `HolderSnapshotRow` expects fields such as:

```text
rank
wallet
tokenAmount
nativeBalance
usdValue
percentage
```

and does not model Pump's:

```text
amount
isDev
isSniper
isBundler
enteredAt
fundingSource
```

at all.

Worse, `_holder_page_from_payload()` does recognize `topHolders` and remaps `address → wallet`, but it **does not remap `amount → tokenAmount` and does not assign rank from the ordered array**.

Consequently, the call succeeds and rows get persisted, but precisely the useful economic fields disappear during normalization.

That explains the post-soak condition we previously saw: thousands of holder rows, but rank/percentage/amount unavailable.

The later epistemic fix in `features.py` is doing the right thing now: `holder.top10_concentration` returns `None` if the needed percentages are missing rather than fabricating `0.0`.  But because acquisition is dropping the underlying fields, the user-facing result becomes:

> `Holders: unknown | Concentration: unknown`

So this is now a **producer/parser closure problem**, not an inability to find a holder source.

---

# 3. The detailed Pump.fun holder endpoint is much richer than we thought

The existing endpoint should absolutely remain:

```text
GET https://advanced-api-v2.pump.fun/coins/top-holders/{mint}
```

It returned 50 top holders in the capture, including:

```text
address
amount
isDev
isSniper
isBundler
enteredAt
fundingSource
```

`fundingSource` is especially interesting. For some holders it included data along the lines of:

```text
funder
funderName
funderType
amount
signature
timestamp
```

with recognized entities such as centralized-exchange hot wallets.

That means Pump already gives us some of the primitive graph evidence needed to distinguish:

* wallets funded from the same source;
* wallets funded by CEXs;
* dev wallets;
* snipers;
* bundlers;
* holder entry time.

### Do not calculate Pump Top-10 naively from the first ten rows

This is another important discovery.

For the captured token, blindly adding the first ten `amount` fields gives a vastly larger concentration than Pump's own `top10HoldersPercent`.

That means Pump's headline Top-10 metric is doing exclusions/classification—almost certainly involving LP/pool/system addresses and/or other provider rules.

So DegenScope should persist:

```text
pump.top10HoldersPercent
```

as a **provider-defined aggregate**, and separately persist the raw top-holder rows.

Do not silently say:

```python
top_10 = sum(first_10_balances) / supply
```

and call it equivalent.

This also applies across providers. InsightX explicitly documents its top-10 metric as excluding known liquidity pools. ([InsightX Documentation][1]) Provider semantics therefore need versioned provenance.

---

# 4. GMGN gives us an even richer aggregate snapshot

The best single GMGN endpoint in your HAR was:

```text
POST https://gmgn.ai/mrwapi/v1/multi_token_full_info
```

Body:

```json
{
  "chain": "sol",
  "addresses": ["{mint}"]
}
```

The browser request contained GMGN browser/device query parameters, but the captured token request itself had **no Authorization header and no cookie**.

This endpoint is extremely valuable because its response includes:

```text
holder_count

priority_fee
tip_fee
trade_fee
total_fee

top_10_holder_rate
dev_team_hold_rate
creator_hold_rate
creator_token_balance
private_vault_hold_rate
top70_sniper_hold_rate
top_bundler_trader_percentage
top_bot_degen_percentage
fresh_wallet_rate

bot_degen_count
rug_ratio
```

and a `trade_stat` object including category counts such as:

```text
smart_wallets
fresh_wallets
renowned_wallets
creator_wallets
sniper_wallets
rat_trader_wallets
whale_wallets
top_wallets
bundler_wallets
```

For the same captured token:

```text
holder_count              3911
top_10_holder_rate        0.1679
dev_team_hold_rate        0
top70_sniper_hold_rate    0
bundler percentage        0

priority_fee              141.185244 SOL
tip_fee                    79.481606 SOL
trade_fee                 467.379378 SOL
total_fee                 688.046227 SOL
```

And:

```text
141.185244
+ 79.481606
+ 467.379378
= 688.046228 SOL
```

which essentially exactly reproduces GMGN's `total_fee`.

This is very likely the backend behind the type of **Audit card shown in your screenshot**.

---

# 5. There are lighter GMGN endpoints too

I found several useful specialized endpoints.

| Endpoint                                             | Best use                               |
| ---------------------------------------------------- | -------------------------------------- |
| `GET /api/v1/token_stat/sol/{mint}`                  | Lightweight Audit snapshot             |
| `GET /vas/api/v1/token_holder_stat/sol/{mint}`       | Wallet-category counts                 |
| `GET /vas/api/v1/token_holders/sol/{mint}`           | Detailed 100-holder table              |
| `GET /api/v1/tokens/top_buyers/sol/{mint}`           | Sniper/top-buyer lifecycle             |
| `GET /vas/api/mul-region/token_trades_v2/sol/{mint}` | Individual trades + fees               |
| `POST /api/v1/mutil_window_token_info`               | Frequently refreshed token/audit state |

For example:

### `token_stat`

Returned:

```text
holder_count
top_10_holder_rate
dev_team_hold_rate
creator_hold_rate
creator_token_balance
private_vault_hold_rate
top70_sniper_hold_rate
top_bundler_trader_percentage
top_rat_trader_percentage
top_entrapment_trader_percentage
top_bot_degen_percentage
fresh_wallet_rate
bot_degen_count
```

### `token_holder_stat`

Returned category counts including:

```text
smart_degen_count
renowned_count
fresh_wallet_count
dex_bot_count
insider_count
following_count
dev_count
bluechip_owner_count
bundler_count
sniper_count
```

### `token_holders`

This is richer than Pump's detailed list. Individual holders carry things like:

```text
balance
usd_value
amount_percentage

cost
profit
realized_profit
unrealized_profit

buy/sell history
transfer history
history_bought_fee
history_sold_fee
history_transfer_out_fee

native_balance
wallet tags
token-specific tags
stream/lock information
```

That is potentially extremely powerful for a later **holder-quality/risk** layer.

---

# 6. GMGN's WebSocket is probably the best live audit feed

This was one of the best findings in the entire investigation:

```text
wss://ws.gmgn.ai/v2/ws
```

The browser connection has a number of client/device parameters. Those need to be treated as adapter/session metadata, **not copied from your HAR**.

More importantly, the token-oriented subscriptions I inspected **did not contain the user's GMGN access token**. Authentication tokens occurred on personal channels such as following wallets/orders, which we do not need.

The public token subscriptions included:

```json
{
  "action": "subscribe",
  "channel": "token_general_stat_num",
  "data": [{
    "chain": "sol",
    "addresses": "{mint}"
  }]
}
```

```json
{
  "action": "subscribe",
  "channel": "token_page",
  "data": [{
    "chain": "sol",
    "token_address": "{mint}"
  }]
}
```

plus:

```text
token_stat
token_activity_info_all
token_trade_stat
token_holding
token_tag_holding
token_transfer
```

### Holder count live

`token_general_stat_num` emitted:

```json
{
  "t": "holder_count",
  "v": "3910"
}
```

and then:

```text
3911
```

as the count changed.

### Total fees live

`token_page` emitted:

```json
{
  "t": "total_fee",
  "pf": "141.182...",
  "tf": "79.481...",
  "trf": "467.377...",
  "tof": "688.041..."
}
```

The capture lets us map these numerically:

```text
pf  = priority_fee
tf  = tip_fee
trf = trade_fee
tof = total_fee
```

and they update live.

### Audit percentages live

The same `token_page` channel emitted compact `token_stats` messages containing:

```text
r_t10
r_i
r_s
r_d
r_e
r_b
r_bd
r_c
r_fw
pvhr
...
```

The site's JS maps these to metrics including:

```text
r_t10 → top_10_rate
r_i   → insider_rate
r_s   → sniper holding rate
r_d   → dev-team holding rate
r_b   → bundler rate
r_bd  → bot/degen rate
r_c   → creator holding rate
r_fw  → fresh-wallet rate
pvhr  → private-vault holding rate
```

### Tagged wallet deltas live

`token_tag_holding` is even more interesting.

I observed holder updates containing:

```text
ttgs: ["bundler"]
```

alongside wallet balance, trading/PnL and fee information.

So after a one-time REST bootstrap, GMGN WSS could maintain:

* holder count;
* Top-10;
* dev/insider;
* bundler;
* sniper;
* fresh-wallet/bot state;
* total fee;
* individual tagged-holder changes;

without polling everything constantly.

That is a very strong fit for DegenScope.

---

# 7. InsightX Atlas solves a different and harder problem: **connections and clusters**

Pump and GMGN solve the Audit-card problem.

InsightX solves the **“ten wallets that look independent are actually one actor”** problem.

Both your Pump.fun and GMGN HARs show the embedded InsightX Atlas application.

The internal embed calls:

```text
POST https://atlas.insightx.network/tokens/holders
POST https://atlas.insightx.network/tokens/links
POST https://atlas.insightx.network/proxies/intermediaries
POST https://atlas.insightx.network/proxies/behavioral
POST https://atlas.insightx.network/prices
POST https://atlas.insightx.network/token
POST https://atlas.insightx.network/token/batch
```

The responses are:

```text
application/x-protobuf
```

rather than JSON.

The captured requests had:

```text
Content-Type: application/json
Accept: application/x-protobuf
Origin: https://embed.insightx.network
```

and I did not see an Authorization header/cookie on the Atlas calls.

Some requests contain an `embedId`. That looks partner/tenant-specific; **we should not hardcode the one from your session.**

The embed's own JS is particularly revealing. It maps:

```text
/tokens/holders        → TopHoldersResponse
/tokens/links          → LinksResponse
/proxies/intermediaries → IntermediariesResponse
/proxies/behavioral    → BehavioralResponse
```

and normalizes holder objects containing:

```text
address
balance
amountUsd
percentage
label
tags
annotations
entity
```

Links contain:

```text
fromAddress
toAddress
amountSum
network
tokenAddress
```

Intermediary objects extend holder information while adding graph edges.

That is essentially the raw material for a local DegenScope BubbleMap.

Public InsightX documentation independently corroborates the underlying semantics: its clusters are based on funding patterns, intermediary wallets and transfer behavior, and aggregate wallets that may appear independent into related clusters. ([InsightX Documentation][2])

InsightX's definition of a bundler also matches exactly the risk we're interested in: coordinated multi-wallet swaps that appear like separate buyers. ([InsightX Documentation][3])

---

# 8. InsightX has an internal live WSS too

Captured:

```text
wss://ws-eu.insightx.network/socket.io/?EIO=4&transport=websocket
```

It is Socket.IO/Engine.IO.

The initial Atlas subscription was:

```text
subscribe:atlas
{
  "network": "sol",
  "token_address": "{mint}",
  "count": 125
}
```

The server ACKed it.

Then I observed:

```text
holder:updated
```

followed by binary protobuf payloads.

The client also issued:

```text
request:behavioral
```

for the current holder addresses, with protobuf results.

So an internal InsightX adapter can use:

### REST/bootstrap

```text
holders
    ↓
links
    ↓
intermediaries
    ↓
behavioral tags
```

### WSS/live

```text
subscribe:atlas
    ↓
holder:updated
    ↓
transfer / label / behavioral changes
    ↓
update local graph
```

That is exactly the architecture I would want rather than refetching a whole graph every few seconds.

For context—not as the integration target—their documented product now officially offers live streams for `clusters`, `bundlers`, `insiders`, `snipers`, and `distribution`, which validates that these are stable concepts in the underlying analytics system. ([InsightX Documentation][4])

---

# 9. The cluster layer is more useful than plain Top-10

This is worth emphasizing.

A token can look like:

```text
Top 10 = 18%
Dev = 0%
Bundlers = 1%
```

yet still have:

```text
Wallet A ─┐
Wallet B ─┤
Wallet C ─┤
Wallet D ─┴─ funded/controlled by X
```

with the effective economic concentration being much higher.

InsightX explicitly describes this as the reason for cluster analysis, including tagging `team`, `volume_bot`, exchange, liquidity-pool and related addresses. ([InsightX Documentation][5])

So I would eventually expose both:

```text
Wallet concentration
Top 10: 13.4%
```

and:

```text
Entity/cluster concentration
Largest cluster: 9.8%
Clustered supply: 21.7%
Team-linked cluster: 4.1%
```

They answer different questions.

We can also derive better decentralization metrics than Top-10 alone:

```text
Gini
HHI
Nakamoto coefficient
largest non-LP holder
largest cluster
top-3 clusters
```

InsightX itself uses Gini, HHI, Nakamoto and LP-excluded Top-10 for this purpose. ([InsightX Documentation][1])

---

# 10. Your **Total Fees** hypothesis is particularly interesting

I agree with the underlying idea, but I would not implement:

> `total_fees < Y → bad`

as a raw filter.

I would implement **fee/activity consistency**.

There are several separate costs involved in a Solana meme-token trade:

```text
network base fee
priority fee
builder/private-node/Jito-style tip
protocol/DEX fee
creator fee
LP fee
trading-app/UI fee
```

Solana itself defines network fees as a base fee plus optional prioritization fee; the current base is 5,000 lamports per signature. ([Solana][6])

Pump.fun's protocol trading fees are yet another component and currently vary by phase/market-cap regime on canonical PumpSwap pools. Pump explicitly says these platform fees exclude third-party wallet and blockchain/network fees. ([Pump][7])

GMGN likewise documents priority and tip fees separately from its handling fees and the launch platform's fees. ([GMGN Docs][8])

### And the HAR gives us a crucial warning

**Pump and GMGN reported radically different “total fee” numbers for the exact same token at roughly the same period.**

Pump:

```text
totalFees ≈ 96.78 SOL
```

GMGN:

```text
total_fee ≈ 688.05 SOL
```

That's more than a 7× difference.

Therefore these fields **do not have identical definitions**.

We must persist:

```text
provider
fee_definition_version
components
window/accumulation semantics
observed_at
```

alongside every total.

Never normalize both into an unqualified:

```text
token.total_fees = X
```

---

# 11. The better fee features

For each provider definition, I would start collecting:

```text
total_fee_sol
total_fee_usd

priority_fee_sol
tip_fee_sol
trade/protocol_fee_sol
app/ui_fee_sol
network/base_fee where available

tx_count
buy_count
sell_count
unique_traders
volume_sol
volume_usd
token_age
market_cap
launch_phase / venue
```

Then derive features such as:

```text
fees_per_trade
= total_fees / tx_count
```

```text
fees_per_unique_trader
= total_fees / unique_traders
```

```text
fee_to_volume_ratio
= fee_usd / volume_usd
```

```text
trades_per_trader
= tx_count / unique_traders
```

```text
volume_per_trader
= volume_usd / unique_traders
```

```text
priority_fee_share
= priority_fee / total_fee
```

```text
tip_fee_share
= tip_fee / total_fee
```

and ultimately:

```text
fee_activity_residual
= observed_fee_footprint
  - expected_fee_footprint(
      volume,
      tx_count,
      traders,
      age,
      venue,
      mcap_regime
    )
```

### The red flag you are describing

Suppose two newly launched tokens both claim:

```text
$500k volume
2,000 trades
700 unique traders
```

but:

```text
Token A: 120 SOL total fee footprint
Token B:   4 SOL total fee footprint
```

Then Token B deserves investigation.

Not because “4 SOL is universally too low,” but because its **economic fee footprint is inconsistent with its apparent trading activity**.

Possible explanations could include:

* wash/generated activity;
* transfers being mistaken for trades;
* bot routing peculiarities;
* different DEX/fee schedule;
* aggregation error;
* provider data incompleteness;
* sponsored/atypical execution;
* fabricated/low-quality activity.

So initially this should be an **anomaly/observational feature**, not an automatic rug verdict.

---

# 12. We can make it significantly stronger with transaction-level evidence

Pump exposes:

```text
GET /v1/coins/{mint}/market-activity
```

with windows:

```text
5m
1h
6h
24h
```

containing:

```text
numTxs
volumeUSD
numUsers
numBuys
numSells
buyVolumeUSD
sellVolumeUSD
numBuyers
numSellers
priceChangePercent
```

This is almost tailor-made for fee normalization.

And GMGN has:

```text
GET /vas/api/mul-region/token_trades_v2/sol/{mint}
```

where individual trades include:

```text
priority_fee
tip_fee
gas_usd
gas_native
maker tags
amount_usd
buy/sell
```

We could therefore compute **our own independent fee footprint** over a fixed window and compare it to provider aggregate totals.

That gives us:

```text
Provider fee aggregate
            vs
DegenScope reconstructed on-chain/trade sample
```

which is considerably more robust.

---

# 13. Pump also has a powerful per-holder PnL/fee endpoint

Your Pump HAR contains:

```text
POST https://profile-api.pump.fun/pnl/coin/{mint}/holders
```

with a batch of wallet addresses.

For each holder, it returns:

```text
unrealized PnL
realized PnL
cost basis
average buy/sell
amount held
total buy spend
total buy amount
transfers / basis trust
```

and:

```text
fee.sol
fee.usd

fee_detail.base
fee_detail.priority
fee_detail.tip
fee_detail.ui
fee_detail.ata_rent
fee_detail.protocol
fee_detail.cashback
```

This means DegenScope can eventually answer far richer questions:

> Are the top holders organic profitable holders, or wallets that all entered at effectively the same time?

> Are the supposed independent holders all spending the same fee/tip profile?

> Did they receive funding from the same source?

> Are several top holders already deeply in profit with a large amount left to dump?

> Are the wallets transferring supply between themselves rather than acquiring naturally?

That's much closer to an InsightX-class risk model than simply displaying Top-10.

---

# 14. My recommended provider hierarchy

I would build it like this:

| Priority          | Source                                         | Role                                          |
| ----------------- | ---------------------------------------------- | --------------------------------------------- |
| **P0**            | Pump `advanced-indexer /in-memory-coin/{mint}` | Pump-token Audit snapshot                     |
| **P0**            | GMGN `multi_token_full_info`                   | Cross-provider Audit + fee snapshot           |
| **P0 live**       | GMGN WSS                                       | Holder/audit/fee/tagged-wallet live updates   |
| **P1**            | Pump `top-holders/{mint}`                      | Detailed holder balances/labels/funding       |
| **P1**            | GMGN `token_holders`                           | Rich holder economics/tags/transfers          |
| **P1**            | Pump `market-activity`                         | Fee/activity normalization                    |
| **P1**            | Pump holder PnL batch                          | Holder PnL + fee decomposition                |
| **P1**            | GMGN top buyers/holder stat/trades             | Sniper/category/trade cross-check             |
| **P2 graph**      | InsightX Atlas HTTP                            | Holder relationship graph                     |
| **P2 live graph** | InsightX Socket.IO                             | Incremental graph/holder updates              |
| **Fallback**      | DegenScope Solana/on-chain                     | Independently verifiable raw balances/tx fees |

The critical point is that **InsightX should not replace the simpler Pump/GMGN audit sources**.

It should augment them:

```text
Pump / GMGN
    ↓
fast scalar audit

InsightX
    ↓
deeper cluster/relationship explanation
```

That keeps alert latency and cost under control.

---

# 15. The data model should also change

I would stop forcing all of this into `callgraph_token_holder_snapshots`.

Introduce a durable provider/versioned **token audit snapshot**:

```text
token_audit_snapshot
├─ holder_count
├─ top10_pct
├─ dev_pct
├─ creator_pct
├─ insider_pct
├─ sniper_pct
├─ sniper_count
├─ bundler_pct
├─ bundler_count
├─ bot_pct/count
├─ fresh_wallet_pct/count
│
├─ total_fee_sol/usd
├─ priority_fee
├─ tip_fee
├─ trade_protocol_fee
├─ app_ui_fee
│
├─ tx_count
├─ buy_count
├─ sell_count
├─ unique_traders
├─ volume_sol/usd
│
├─ provider
├─ semantic_definition_version
├─ observed_at
├─ available_at
└─ schema/provenance
```

Then a separate detailed holder model:

```text
holder_snapshot
├─ rank
├─ wallet
├─ amount
├─ provider_percentage
├─ is_dev
├─ is_sniper
├─ is_bundler
├─ entered_at
├─ funding_source
├─ entity/tags
├─ PnL
├─ transfer state
└─ fee evidence
```

And a separate graph model:

```text
holder_graph_snapshot
├─ node
│   ├─ wallet
│   ├─ balance/pct
│   ├─ label/entity
│   └─ tags
├─ edge
│   ├─ from
│   ├─ to
│   ├─ token/native asset
│   └─ value
├─ cluster
│   ├─ cluster_id
│   ├─ member wallets
│   ├─ total_pct
│   └─ tags
└─ intermediary/funder evidence
```

That cleanly separates **distribution**, **wallet economics**, and **entity relationships**.

---

# 16. How I would evolve the Telegram alert

Instead of the present:

```text
Holders: unknown | Concentration: unknown
```

once the fast scalar source is available:

```text
🧩 Holder Audit
• Holders: 5,041
• Top 10: 13.4%
• Dev: 0.0%
• Snipers: 0.6%
• Bundlers: 0.9%
• Fees: 317 SOL
```

And when deeper enrichment exists:

```text
🔗 Holder Structure
• Largest related cluster: 7.8%
• Clustered supply: 18.6%
• Team-linked cluster: 0.0%
• Shared-funder clusters: 3
```

Potential fee anomaly:

```text
⚠️ Activity Integrity
• 24h volume: $620K
• Traders: 1,184
• Trades: 4,930
• Fee footprint: unusually low
• Fee/volume residual: -82nd pct
```

I would **not** put the whole graph into Telegram. The alert gets a compact risk summary and the existing context callback can surface the deeper evidence.

---

# 17. The right initial filters

I would make the scalar audit fields immediately filterable:

```text
holders >= X
top10_pct <= X
dev_pct <= X
sniper_pct <= X
bundler_pct <= X
```

plus combinations:

```text
dev_pct + insider_pct <= X
largest_cluster_pct <= X
clustered_supply_pct <= X
```

For fees, initially make these **research/filter dimensions**, not frozen alpha rules:

```text
min total fees
min fee/trade
min fee/trader
fee/volume range
max trades/trader
min volume/trader
fee_activity_anomaly != severe_low
```

We should collect prospective distributions first, then establish sensible thresholds by:

```text
token age
MCap regime
Pump bonding curve vs PumpSwap
volume band
trader count
trade count
```

This is especially important because Pump's canonical PumpSwap fee schedule itself changes with market-cap bands. ([Pump][7])

---

## Overall conclusion

The data-acquisition problem is much more solvable than the current CALLGRAPH alert suggests.

The architecture I would pursue is:

```text
                  ┌─ Pump in-memory audit ──────────┐
Fresh SOL token ──┼─ GMGN audit bootstrap ──────────┼→ Canonical Token Audit
                  └─ on-chain validation ───────────┘
                                │
              ┌─────────────────┴─────────────────┐
              ↓                                   ↓
      GMGN live WSS                       Detailed holders
 holders/audit/fees/tags         Pump + GMGN holder endpoints
              │                                   │
              └──────────────┬────────────────────┘
                             ↓
                 InsightX Atlas enrichment
              holders → links → intermediaries
                    → behavioral labels
                             │
                      InsightX WSS
                             ↓
                   Holder/Cluster Graph
                             │
              ┌──────────────┴─────────────┐
              ↓                            ↓
      DegenScope filters             Telegram/context
```

And the most immediate fix is surprisingly straightforward: **repair the Pump holder normalizer and add `advanced-indexer.pump.fun/in-memory-coin/{mint}` as the canonical fast Audit producer.** The existing code already owns the correct Pump HTTP client and holder lifecycle, so this should be an extension of that stack, not a new parallel provider system.

The GMGN WSS then gives us the best captured path for **live Holder/Top10/Bundler/Fee deltas**, while InsightX gives us the deep **“these ten holders are really one connected entity”** dimension that neither a holder count nor Top-10 can express. Public InsightX documentation strongly corroborates the analytical value of exactly those cluster, sniper, bundler and insider concepts. ([InsightX Documentation][2])

One operational note: the GMGN HAR contains authenticated personal-channel tokens in addition to the unauthenticated/public token subscriptions I analyzed. I have not reproduced any of those credentials here. If the HAR is ever shared outside your trusted environment, treat it as sensitive session material.

The next logical deliverable is a **closed technical design / implementation prompt specifically for the Solana Token Audit + Holder Intelligence subsystem**, grounded in these exact captured endpoints and in the existing DegenScope holder/Pump ownership, before we let another coding agent touch the runtime.

[1]: https://docs.insightx.network/reference/dex-metrics-distribution "https://docs.insightx.network/reference/dex-metrics-distribution"
[2]: https://docs.insightx.network/reference/websocket-clusters "https://docs.insightx.network/reference/websocket-clusters"
[3]: https://docs.insightx.network/reference/dex-metrics-bundlers "https://docs.insightx.network/reference/dex-metrics-bundlers"
[4]: https://docs.insightx.network/reference/websocket-overview "https://docs.insightx.network/reference/websocket-overview"
[5]: https://docs.insightx.network/reference/get_clusters_dex_metrics_v1__network___token_address__clusters_get "https://docs.insightx.network/reference/get_clusters_dex_metrics_v1__network___token_address__clusters_get"
[6]: https://solana.com/docs/core/fees "https://solana.com/docs/core/fees"
[7]: https://pump.fun/docs/fees?stream=top "https://pump.fun/docs/fees?stream=top"
[8]: https://docs.gmgn.ai/index/gmgn-fees-settings "https://docs.gmgn.ai/index/gmgn-fees-settings"
