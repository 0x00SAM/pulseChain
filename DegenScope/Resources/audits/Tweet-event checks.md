## PART A

Good catch — this is a two-stage design, and the names are easy to conflate.

## Two different “tweet” paths

| Path | Event | What triggers it | Primary purpose today |
|---|---|---|---|
| **Inbound webhook** | `new_launchpad_tweet` | TwitterFetcher’s pump.fun monitor sees a tweet | Record the tweet + token as auxiliary evidence |
| **Outbound search** | spawned *after* the webhook | DegenScope asks TwitterFetcher’s search API | Find *other* tweets about the same token/narrative |

They are related but not the same thing. The webhook gives you **one** tweet; the search tries to find **more**.

---

## Why a tweet spawns searches

When `scopesocial_search_enabled: true` (it is in your config), every supported webhook — including `new_launchpad_tweet` — goes through this in `twitterfetcher.py`:

1. Normalize the payload (`normalize_twitterfetcher_webhook`)
2. Optionally persist as ScopeSocial evidence (`scopesocial_enabled`)
3. **Always enqueue outbound search** if search is enabled

```242:249:src/degenscope_v2/web/routes/twitterfetcher.py
        if config.scopesocial_search_enabled and searchable_event and bundle:
            await _enqueue_search_from_bundle(
                bundle=bundle,
                config=config,
                search_worker=search_worker,
                webhook_log=webhook_log,
                priority="normal",
            )
```

The design intent (from prompt 03 / PRD): TwitterFetcher is **auxiliary corroboration**, not the primary launch detector. ScopeDex and Pump.fun discovery still own “something launched / is moving.” The tweet path answers: *“What else is being said about this token, and is the narrative OG or copycat?”*

---

## What gets searched

`build_twitter_search_request_from_bundle` extracts a **search subject** from the inbound tweet:

- **Token address** (from provider crypto metadata / parsed CA)
- **Cashtags, tickers, @mentions**
- **URLs** (e.g. `pump.fun/coin/...`)
- **Author handle**, reply/quote IDs
- **Monitor type**, domains, etc.

Then `build_twitter_search_query_plans` fans that into multiple **query families**, each becoming its own durable `social_search_requests` row:

| Query family | Example search |
|---|---|
| `exact_address` | `"8Rs3taDv9693YkA3cw3K8zaSnVZZ2UnKmV6upPYLpump"` |
| `ticker_cashtag` | `$TICKER OR TICKER` |
| `alias_bundle` | quoted aliases combined with OR |
| `url_context` | pump.fun URL variants |
| `narrative_meta` | `from:author OR $alias ...` |
| `related_meta` | monitor type, domains, chain terms |

That’s why 4 pump tweets became ~17–22 search requests — **one inbound tweet fans out into several query families**, each stored separately.

Your DB confirms this for the 4 tweet events:

```
exact_address: 1    ticker_cashtag: 3    alias_bundle: 3
narrative_meta: 5   related_meta: 5      url_context: 5
```

---

## How results are used (today vs end-game)

### Today (what actually happens)

The `TwitterSearchWorker` calls TwitterFetcher’s `/twitter/search`, then:

1. Stores each result as `evidence_records` with type `social_search_result`
2. Records `social_search_runs` with relation class, ambiguity, freshness
3. Writes `source_decision_trace` for provenance

**Important:** outbound search does **not** directly fire a Telegram alert. Search outages are explicitly **non-blocking** for direct launch/gainer alerts.

For your 4 pump tweets specifically:
- Searches were enqueued and many runs executed
- **664 successful runs returned 0 tweets** (`terminal_action: no_op`, `relation_class: no_match`)
- **0 `social_search_result` evidence rows** — nothing extra was found on Twitter beyond the original webhook tweet

So right now: the corroboration layer ran, but found silence.

### End-game (Argus/RAVN product loop — prompt 03a)

The same search primitive is also enqueued from **ScopeDex** and **Pump.fun** workers when Argus plans a market response:

```1217:1218:src/degenscope_v2/scopedex/worker.py
        for search_request in response.search_requests:
            await self.store.upsert_social_search_request(search_request)
```

The intended closed loop:

```mermaid
flowchart LR
    A[Market signal<br/>ScopeDex / Pump / webhook] --> B[Argus/RAVN planner]
    B --> C[Light alert now<br/>market data]
    B --> D[Outbound Twitter search<br/>async corroboration]
    D --> E[OG vs copycat scoring<br/>narrative cluster]
    E --> F[Heavy update / material update<br/>or deprioritize copycat]
```

Concrete goals from the PRD/prompts:
- **Reverse correlation**: launch → who tweeted about it, when, with what aliases
- **OG vs copycat**: old runner + related cluster vs fresh impersonator
- **Narrative/meta expansion**: cross-chain tickers, reply/quote context
- **ScopeWallet enrichment**: social evidence feeds wallet risk/profile (internal sources only)
- **Material updates**: if search later finds corroborating tweets, upgrade or revise the alert

`TWEET_ALERT` in the formatter/router is a **separate, older trading path** — it’s for `new_tweet` on **monitored user accounts** when you have **active trades** and the tweet mentions a mint (`trading/webhook_handler.py`). It is **not** what launchpad webhooks use, and you have **0 `TWEET_ALERT` alerts** in the DB.

---

## Why so many are still pending

Two reasons:

1. **Fan-out**: 4 tweets × ~4–5 query families ≈ 17+ requests
2. **Rate limits / 5xx**: worker defers failed pages (`run_status: deferred` / `failed`), leaves requests in `pending`/`processing` for retry

Search is deliberately **async and best-effort** — it must not block the hot market alert path.

---

## One-sentence summary

**Launchpad tweet webhooks record “someone tweeted about this token”; outbound searches then ask “who else is talking about it and does the narrative look OG or copycat?” — that corroboration feeds Argus/RAVN scoring and future heavy updates, but does not itself send alerts today, and your current run found no additional tweets beyond the 4 pump.fun webhook hits.**


## PART B

## Short answer

The **product intent** is sound. The **current wiring** is mostly infrastructure without a closed loop, and **this soak has not produced anything actionable** from the tweet → search path.

---

## Does the business logic make sense?

**Yes, at the architecture level — with caveats.**

The split is reasonable:

1. **Hot path** (ScopeDex / Pump): market signal → alert now  
2. **Cold path** (ScopeSocial): async Twitter corroboration → OG/copycat, narrative cluster, material updates later  

That matches how you'd actually trade: you don't want to block a gainer alert because Twitter search is rate-limited. Prompt 03 explicitly says search silence must not block direct alerts — that's the right safety boundary.

The *idea* behind outbound search also makes sense:

- A launchpad webhook tells you **one** tweet exists  
- Search asks **who else** is talking, with what aliases, in what thread context  
- That feeds OG vs copycat, deprioritization, and heavy updates  

**Where it gets shakier:**

| Design choice | Verdict |
|---|---|
| Search on every market signal *and* every webhook | Understandable, but expensive; you're at **659 requests** with a small worker and heavy rate limiting |
| Fan-out into 5–7 query families per subject | Good for coverage, bad under rate limits — most of your queue is backlog, not insight |
| Auto-search immediately after a launchpad webhook | **Redundant in principle** — you already have the tweet; search should find *additional* corroboration, not re-discover the trigger |
| `social_search_result` / `launchpad_social_observation` only written, never read | The loop is **open**, not closed |

I grep'd the codebase: those evidence types are **produced** but **not consumed** anywhere downstream. Argus plans searches and alerts in parallel, but nothing currently reads search results back into scoring, gating, or follow-up alerts.

So: good **foundation**, incomplete **product**.

---

## Has it surfaced anything actionable?

**No — not from this pipeline.**

Current DB state (since redeploy):

| Signal | Count |
|---|---|
| Inbound pump.fun tweet webhooks | 12 |
| `launchpad_social_observation` evidence | 12 |
| Outbound search runs (success) | 1,220 |
| Search runs with `result_count > 0` | **0** |
| `social_search_result` evidence | **0** |
| Tweet-driven alerts (`TWEET_ALERT`, etc.) | **0** |
| Queue backlog | **561 pending**, 51 processing, 47 failed |

Every successful run ended `no_match` → `no_op`. The worker is busy; it's not learning anything.

What *has* been actionable in the same window came from **other lanes**:

- `PUMP_GRADUATION`, `PUMP_ATTENTION`, `SCOPE_ALERT` — market discovery  
- `SOCIAL_LEAD_SIGNAL` (3) — **Bags** social scoring (`motionbynick` / creator followers), not TwitterFetcher search  

So social *can* matter in this stack — just not through the tweet webhook → outbound search loop yet.

---

## My honest read

**The business logic is directionally right but prematurely broad.**

What's working as designed:

- Webhooks arrive and get normalized  
- Evidence is durably stored  
- Search is async and non-blocking  
- Market alerts still fire without waiting on Twitter  

What's not paying off yet:

1. **No consumer** — you're paying API/queue cost to write evidence nothing reads  
2. **Zero hits** — 1,220 successful searches with 0 results is a red flag. Could be indexing lag, query shape, API tier, or time-window mismatch — but right now the corroboration layer is **operationally blind**, not "confirming low social activity"  
3. **Double work on webhooks** — launchpad monitor already found the tweet; immediate multi-family search mostly adds load unless coalesced or deferred  
4. **Single launchpad monitor** — only `pump_fun` registered, so even the inbound social lane is narrow  

---

## What I'd do before trusting this path

Not asking you to change anything — just what I'd want to see:

1. **Prove search works** — one manual spike: given a known viral pump tweet CA, does TwitterFetcher search return it? If no, fix queries/credentials/index before scaling fan-out  
2. **Close the loop or stop fan-out** — either wire `social_search_result` into Argus copycat/OG scoring, or don't enqueue 5–7 families per webhook until a consumer exists  
3. **Tier the triggers** — search on primary alerts / OG candidates first; skip or defer on raw launchpad webhooks (you already have the tweet)  
4. **Register more monitors** if non-pump social leads matter (`fourdotmeme`, `bags_app`, etc.)  

---

**Bottom line:** The logic makes sense as a *moat-building auxiliary layer*, but today it's **write-only plumbing burning rate limit**. It hasn't changed a single alert, gate, or trade decision. The actionable signals in your soak are coming from ScopeDex/Pump/Bags — not from tweet search corroboration.