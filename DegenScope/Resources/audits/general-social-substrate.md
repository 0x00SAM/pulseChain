## PART A

Thanks — that reframing is important, and it corrects my lens. Let me own the correction and give you the revised holistic read, now grounded in the API doc and prompt 15.

## What I got wrong, and what the docs confirm

My spike measured **catalyst corroboration** (does an inbound tweet's CA match a cluster's mint? → 0). That's the right metric for Part B, but it's the *wrong* metric for what you're describing. Your intent is a **general social substrate** feeding two things my spike didn't test. The docs back you up:

- **pump_fun-only is settled**, not a gap to fix. Prompt 15 GORDO-TW-06 states DegenScope uses only `pump_fun` and that cross-venue discovery must come from **public DexScreener/Gecko search, not new monitors**. So I retract "register more monitors."
- **The launchpad webhook is already rich**: it carries `full_text` plus `meta.crypto.author_history` — `hits_12h/24h/7d/30d`, `historical_tokens` (all CAs this author touched in 30d), `historical_urls`. **Per-author reputation is handed to us for free** — we should consume it, not rebuild it.
- **Prompt 15 already mandates your direction**: GORDO-TW-02 says the feature must "close the loop as a **consumer**, not add more write-only plumbing," and GORDO-TW-01 accepts a **syndication-only anchor from inbound evidence** (no monitored-author coverage required). Storing + reading inbound tweets is in-contract.

## The reframed value — two consumers, honest on each

**(A) Local-first social lookup for outbound search** — solid, low-risk. Outbound search returns 0 hits 3,139 of 3,146 runs; checking our own store first is cheaper and sometimes better, and lets syndication reuse tweet IDs we already hold.

**(B) NEW account→movement leading-indicator alert** (reverse correlation) — the prize you're describing. Token moves → which monitored account tweeted its ticker/CA in the last N minutes → relay the tweet + token to Telegram, potentially **before the 5m gainer lane**. The store's `user_tweets` set is exactly the substrate: 70 tweets from KOL accounts (`ASvanevik`, `0xDeployer`, `adamscochran`, `owocki`, `ponzibaron`…) alongside 24 `search_pump_fun` launchpad tweets.

The data *hints* this works but can't prove it in a 1-hour soak: of the cashtag↔cluster matches, some were genuinely **TWEET_FIRST** (`ansem`, `cupsey`, `cz`), but most clusters stayed `forming` and common tickers (`btc`) are noise. So (B) is plausible and worth building **toward**, but it needs a longer-replay + token-resolution validation spike before we commit the alert.

## Storage shape (your specific question), refined for both consumers + retention

This is where your 1h-TTL instinct fits, but split by purpose:

- **Short-TTL working set** (Redis 1h + minimal SQLite mirror as authority): recent tweets indexed by `ca`, `cashtag/ticker`, and `author`; minimal fields only — `tweet_id, author, created_at, text(trunc), fav/reply/rt/quote, cashtags, cas`. Serves (A) local-first search and (B)'s **real-time** reverse join. 1h TTL is exactly right for the real-time window.
- **Durable, tiny account-reputation aggregates** (no TTL, low cardinality): per-account "tweeted → token moved" hit stats — this is where predictive-account learning accrues. Seed it from TwitterFetcher's `author_history`; don't rebuild that.
- **Retention cleanup rolled in**: replace today's heavy shape (3–4 evidence rows per tweet, kept forever) with the minimal TTL'd row, and prune the write-only monsters (`source_decision_traces` 73 MB, `social_search_runs` 23 MB) that dominate the 321 MB DB.

## The honest caveats to design around

1. **Token resolution is the hard part**: 78/94 stored tweets have no CA and no cashtag. The tractable subset is cashtag/CA-bearing tweets; pure-narrative KOL tweets need ticker→mint resolution — scope that carefully, start with the easy subset.
2. **Don't recreate the anti-pattern** prompt 15 warns against: every stored field must have a **named consumer + a retention rule**, or it becomes more write-only plumbing.
3. **Leading-indicator alert (B) is unproven** on this soak — gate it behind a replay spike.

Net: your idea makes sense — more than my first spike implied — as a **social substrate** (local-first search now) that grows into a **leading-indicator alert** (the account→movement play). It also *helps* the retention problem instead of worsening it, if we adopt the minimal TTL'd shape.

This is now a sizable, multi-component, spikes-first design that must not disturb Part B — a good fit for Plan mode. I'd structure it as: (1) retention + minimal TTL'd tweet store + local-first search consumer [safe, immediate], then (2) account-reputation aggregates from `author_history`, then (3) leading-indicator alert gated behind a validation spike.

Want me to switch to Plan mode and draft that spikes-first plan? If so, one scoping call is yours: should the leading-indicator alert (B) be **in-scope for the plan (spike-gated)**, or **deferred** so we ship the substrate + retention + local-first search first and revisit (B) after a dedicated replay spike?

## PART B

Confirmed — and the current extraction has exactly the gap you're describing:

- `tickers` are extracted only as **all-caps words** (`_TICKER_RE`), so the quoted `@bonk_inu` "Gordo" (mixed case, no `$`) is **not** captured.
- The parser records the quoted tweet's **id only** (`quoted_status_id_str`), not its **text/entities** — so the "Gordo" name in the quote is dropped entirely today.
- In the [syndication payload](https://cdn.syndication.twimg.com/tweet-result?id=2074584901739761794&token=0), the anchor did carry `$Cupsey`/`$Gordo`, but the quoted `@bonk_inu` tweet is pure name ("…Featuring Gordo"), and no CA exists in either — the launch CAs only appeared later in replies/quotes.

So you're right: **matching must be name/stem-based, not cashtag/ticker/CA-only**, and it must follow quoted/reply context.

## The key design shift this forces (and it's a better architecture)

Match on a **normalized name-stem** — the same `normalize_stem` the catalyst registry already uses — derived from: `entities.symbols` (cashtags) + all-caps tickers + **salient name tokens from `text` and `quoted_status.text`** (+ reply/conversation context), plus any CA that shows up later in the thread.

More importantly, it flips the correlation to the **tractable direction**:

- **Forward** (tweet → predict which token): hard, needs NLP/resolution, and the CA doesn't exist yet. Avoid as the primary path.
- **Reverse, movement-anchored** (token moves → stem-match its symbol/name back to recent notable tweets): deterministic and **self-disambiguating**, because the moving token's symbol/name is known. This is exactly your "check our storage during correlation."

Gordo proves the reverse path works: token `Gordo` launches/moves → stem `gordo` → matches `@SpyuxJonefas`'s `$Gordo` tweet **and**, via the quoted text, `@bonk_inu`'s plain "Gordo" → engagement **85** (32 fav + 53 conv, right around prompt 15's `min_anchor_engagement: 77`) + blue-verified author → **leading-indicator alert**, potentially before the 5m gainer. CA-exact would have been 0; **stem-match lights up**.

## What folds into the design

- **Storage shape** gains a normalized `name_stems` set alongside `cashtags/tickers/cas`; index the working-set by **stem** (primary), CA (bonus), author. The catalyst cluster stem and this stem use the **same normalizer** so the reverse join is trivial.
- **Quoted/reply recovery via syndication**: since we drop quoted text today, fetch it via the syndication client (which returns the full quoted tweet, as your link shows) — this reuses the Part B syndication path and ties to your earlier point.
- **Precision levers** (because names are noisy): require a **subsequent market movement** to fire (the market side confirms), plus an **engagement floor** (~77), **verified/blue** author, and **author reputation** from TwitterFetcher `author_history.historical_tokens`. No alert on a bare KOL name-drop alone.

This also resolves my earlier "token resolution is hard" caveat: we no longer resolve the token from the tweet upfront — the movement anchors it, and we stem-match backward.

Net: the substrate now indexes tweets by **stem (name/ticker) + CA + author** with 1h TTL, serves local-first search, and powers a **movement-anchored reverse-stem leading-indicator alert** — with Gordo as the concrete acceptance fixture.

This is well-formed enough to draft as a spikes-first plan (retention + minimal stem-indexed store + local-first search first; reverse-stem alert gated behind a Gordo-replay validation spike), structured to not disturb Part B. Shall I switch to Plan mode and write it? And the one call that's yours: keep the **reverse-stem leading-indicator alert in-scope (spike-gated)**, or **defer** it so we ship substrate + retention + local-first search first?


## PART C

You were right — I had the wrong read earlier. The bakeoff **was** run; artifacts live in git (`dcb3faa`) under `playground/out/deterministic_analysis_bakeoff/`, and the **PRD was updated** in `536bf0c` with the library policy and the honest caveat that the 22-case run is a **feasibility harness**, not final production selection. The spike code and artifacts are not on disk locally (gitignored `playground/` paths were committed once then dropped from the working tree), but they're recoverable from git.

## Recorded bakeoff verdict (PRD + artifacts)

From `production_stack_decision.json` / `.md`:

| Capability | Selected tool | Cascade |
|---|---|---|
| **direct_identity** (CA, URL, exact alias) | `exact_rules` | exact only |
| **lexical_similarity** (name/ticker fuzzy) | **RapidFuzz** | exact → RapidFuzz |
| **sparse_similarity** (narrative retrieval) | TF-IDF | exact → RapidFuzz → TF-IDF |
| **semantic_similarity** | **defer / shadow** | — |
| **classifier_assistance** (KOL/shill) | **defer / shadow** | — |

PRD library policy (post-bakeoff, `536bf0c`) adds:

- **`pyahocorasick`** — preferred for **large canonical alias / stem registries** when it beats a simpler matcher on latency/memory without changing boundary results (P1 benchmark, not locked by the 22-case harness)
- **`spacy`** — feature-isolated; **not** a fast-lane import; ran OK on 22 cases but **won no capability slot**
- **`RapidFuzz`** — first non-exact ranking candidate for unresolved names; **not** an eligibility source
- PRD explicitly: *"the current 22-case bakeoff is a feasibility harness… cannot lock a winner"* → **corrected rerun required** before production promotion

---

## Map tools → our social-substrate needs

| Our need | Bakeoff / PRD tool | Production action | Gap |
|---|---|---|---|
| Parse CA, URLs, `$cashtags` on ingest | `exact_rules` | Keep `twitterfetcher_adapter` | Extend: `entities.symbols`, quoted text from syndication |
| **1h tweet store: "does any tweet mention stem X?"** | **`pyahocorasick`** (PRD lib policy) | Multi-pattern index on stems + CAs | **New spike**: realistic N (1h volume + cluster roster), vs dict scan |
| **Lexical match: "Gordo" in quote → candidate** | **RapidFuzz** (`lexical_similarity` winner) | Replace `difflib.SequenceMatcher` in `launchpad_correlation._lexical_score` | Wire + calibrate threshold on held-out fixtures |
| **Exact alias: stem == symbol/name** | `exact_rules` + `launchpad_correlation` tiers 1–2 | Already designed; wire `correlate_launchpad_social_signal` | Parser must feed quoted text into `normalized_text` |
| **Quoted/reply context extraction** | spaCy `PhraseMatcher` (ran, not winner) | Syndication merge first; spaCy only if merge insufficient | **New spike**: Gordo fixture — merge-only vs merge+spaCy |
| **Local-first search before TwitterFetcher API** | exact on store + RapidFuzz fallback | Query store by CA/stem before outbound | New consumer, not in original bakeoff |
| **Forward tweet→token (no CA yet)** | PRD cascade: extract → DexScreener/Gecko search → exact → RapidFuzz | `cluster_enumerator` + `correlate_launchpad_social_signal` | **Not** standalone NLP; needs candidate universe from search |
| **Reverse movement→tweet (leading indicator)** | exact + pyahocorasick index + movement anchor | Stem lookup in 1h store when token moves | **New spike**: replay Gordo + live soak tweets |
| **Narrative retrieval (many similar names)** | TF-IDF (sparse winner, 0% acc on harness) | Shadow only | Defer until v2 bakeoff shows lift |
| **KOL / account quality ranking** | classifier → defer/shadow | Use engagement + `author_history` from webhook | Defer sklearn classifier |
| **Retention / minimal storage** | N/A (engineering) | TTL'd compact rows; prune write-only audit tables | Separate from bakeoff |

---

## What the old bakeoff does **not** cover (needs new fixtures)

The 22-case corpus has `reverse-correlation-exact` (plain text "goblin") and `reply-quote-shill-burst` (duplicate spam), but **nothing like Gordo**:

- anchor tweet with `$Cupsey` / `$Gordo` in `entities.symbols`
- quoted `@bonk_inu` text with plain "Gordo" (no `$`)
- no CA until replies later
- monitored KOL (`user_tweets`) vs `search_pump_fun` paths

So the recorded verdict is valid for the **generic** capability slots, but we need a **v2 extension** before locking the tweet-store design.

---

## Recommended spike plan (recover + extend, not blind rerun)

**Phase A — Recover baseline** (from git `dcb3faa`):

```bash
# restore spike harness from git, then:
poetry install --with analysis-spike
poetry run python playground/tests/deterministic_analysis_bakeoff/build_corpus.py
poetry run python playground/tests/deterministic_analysis_bakeoff/run_bakeoff.py
```

Confirm reproducibility of the recorded `production_stack_decision.json`.

**Phase B — New fixtures** (`playground/out/social_substrate_bakeoff_v2/`):

| Case ID | What it tests |
|---|---|
| `gordo-anchor-quoted-name` | Syndication JSON for `2074584901739761794` → stem `gordo` without CA |
| `gordo-reverse-movement` | Movement on stem `gordo` → finds stored tweet(s) |
| `pump-launchpad-ca-exact` | `meta.crypto.matches[].token_address` → direct identity |
| `kol-tweet-no-cashtag` | Monitored account, narrative only → abstain or lexical only |
| `common-word-collision` | `btc`/`cz` noise → must not false-positive |

**Phase C — Per-need tool shootout** (only on v2 corpus):

1. **Stem index**: dict scan vs **pyahocorasick** (latency @ 500/5k stems)
2. **Lexical tier**: `SequenceMatcher` vs **RapidFuzz** (`token_sort_ratio` / `partial_ratio`) on name-in-quote cases
3. **Quote enrichment**: syndication-merge-only vs merge + **spaCy PhraseMatcher** on known stems
4. **Store lookup**: SQLite JSON scan vs Redis+pyahocorasick read-through (fail-open)

Output: `social_substrate_tool_matrix.json` — one row per need with selected tool, threshold, and abstention rule.

---

## Provisional production stack (pending v2 spike)

Based on recorded findings + our design discussion — **subject to v2 confirmation**:

```
ingest webhook/syndication
  → exact_rules parse (extend: symbols + quoted text)
  → compact TTL store (SQLite authority)
  → pyahocorasick stem/CA index (Redis read-through, 1h EX)
  
correlation / search
  → exact CA / exact alias (launchpad_correlation tiers 1–2)
  → RapidFuzz lexical (replace SequenceMatcher, tier 3)
  → local store hit BEFORE TwitterFetcher outbound
  → movement-anchored reverse lookup for leading-indicator alert
  
explicitly NOT in v1
  → TF-IDF, embeddings, sklearn classifier (shadow/defer per bakeoff)
  → spaCy in hot path unless quote-merge spike proves it beats merge-only
```

---

## Correction to my earlier message

I was wrong to say the bakeoff wasn't run and findings weren't recorded. They **were** — in `playground/out/deterministic_analysis_bakeoff/` (git) and folded into **PRD §9.6 + library policy** (`536bf0c`). The base TDD (`805d63e`) predates the bakeoff; the **authoritative post-bakeoff policy is in the PRD**, which the TDD should mirror for library choices.

**Next step:** I can restore the bakeoff harness from git, add the Gordo/social-substrate v2 fixtures, run the shootout, and produce `social_substrate_tool_matrix.json` with a definitive per-need tool pick. Want me to proceed with that spike work?