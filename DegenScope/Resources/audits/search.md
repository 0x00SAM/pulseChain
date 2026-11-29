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