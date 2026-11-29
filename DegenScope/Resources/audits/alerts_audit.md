## Alert 1: What happened to `$ansem`?

Yes — your intuition about stem source priority is correct, but the mismatch is between the **Groq prompt contract** and the **deterministic ranker**, not a failure to see the cashtag.

### Step-by-step for tweet `2075197449895833859`

**1. Ingestion captured the cashtag correctly**

Working set shows:
- `cashtags_json: ["ANSEM"]`
- `name_stems_json: ["ansem"]`
- Anchor text: `wonderful cook of the month on $ansem`

**2. F2 path fired** because the tweet had no CA (`saved.cas` empty) but had name/cashtag stems (`forward_f2_enabled` + `name_stems` gate in `substrate_service.py`).

**3. Stem ranker extracted `$ansem` as `anchor_cashtag`**

From the Groq user payload in the audit:

| Stem | Source | Score | Reason codes |
|------|--------|-------|--------------|
| **`ansom`** | `fuzzy_meta_stem` | **132.0** | `fuzzy_from_ansem`, `fuzzy_edit_distance_1`, `meta_vocabulary_match`, `meta_knockoff_narrative` |
| **`ansem`** | `anchor_cashtag` | **100.0** | `anchor_cashtag` |

**4. `$ansem` did not win because fuzzy knockoff beat the cashtag on score**

Score math for `ansom`:
- Base `fuzzy_meta_stem`: 72.0  
- Fuzzy rarity boost: +10.0  
- Meta boost (`knockoff-legends`): +35 + 15 = +50.0  
- **Total: 132.0**

`ansem` as `anchor_cashtag` stays at **100.0** with no meta boost (the canonical cashtag stem isn’t in the knockoff index; the **fuzzy derivative** `ansom` is).

**5. Dex cascade + pair pick followed `ansom`**

All three top pairs are ANSOM knockoffs with `meta_knockoff_narrative` — the mint that fired is exactly the fuzzy hit in `meta_vocabulary_hints`.

### The priority contradiction

The Groq system prompt says (priority #2 vs #3):

> 2. `anchor_cashtag` on the anchor tweet  
> 3. `fuzzy_meta_stem` — tweet word fuzzy-matched to offline meta index  
> …Trust the cashtag stem in the tweet when present; use meta_vocabulary_hints when the tweet uses a canonical spelling but hints show known knockoff variants.

But `_SOURCE_SCORE` in `signal_ranking.py` sets `anchor_cashtag: 100` and `fuzzy_meta_stem: 72`, then **meta boosts (+50) on the fuzzy hit push it past the literal cashtag**. The ranker sorts by raw score, not by source-priority tier.

So for Alert 1: **`$ansem` was read, ranked second, and intentionally demoted to a knockoff stem** — which may be correct product behavior for the Ansem/ANSOM clone meta, but it **violates the documented priority** and even the Groq prompt’s “trust the cashtag when present” rule.

---

## Soak expansion — Jul 9 evening (N=38 unique F2 sends)

**Headline:** “Cashtag live pair — social early entry” is **skewed toward false positives**. After the initial N=5 review, the soak grew to **38 unique sent alerts** (same session). Almost every fire is a **mainstream news / media account** where phrase mining, ALL-CAPS ticker extraction, or fuzzy meta matching latches onto an unrelated live Dex pair. This is **structural**, not anecdotal.

**Precision (operator judgment, unlabeled):** ~**3–4/38 debatable/TP** (`ansom`, `gram`, `cupsey`, possibly `weare26`/Polymarket); **~34/38 questionable or clear FP**. Production Groq shadow: **6/38 sent-alert tweets** have a persisted row (**84% missing**). **Spike counterfactual** (compact market-intent, separate key): **97% FP block** on same cohort — see [Spike G2](#spike-g2--compact-market-intent-counterfactual-jul-9-evening--sync-complete).

### Alert 19 — Libs of TikTok → $MATCH (canonical FP example)

**Tweet:** [libsoftiktok/2075235276058706328](https://x.com/libsoftiktok/status/2075235276058706328) — police chase / attempted murder in Hudson, Ohio ([post copy](https://x.com/libsoftiktok/status/2075235276058706328)). Zero meme intent.

| Field | Value |
|-------|-------|
| Sent at | `2026-07-09T15:07:12Z` |
| Alert ID | `01kx3pp9ndvs824x33cnk07grc` |
| Mint | `CvPrreLgpZ9tjjoyk8qAwiAFvuEXooU7wL25hanApump` |
| Symbol / name | **$MATCH / MatchDay** (World Cup meta in bundle) |
| `primary_stem` | **`match`** |
| Pair score | **144.17** — `exact_symbol_match`, `meta_vocabulary_match`, `meta_mint_membership` |
| Groq shadow | **429** — no persisted eval |

**Working-set row:**

- `cashtags_json: []`, `cas_json: []`
- `name_stems_json: ["must", "numerous", "watch"]` — from ALL-CAPS emphasis (**MUST**, **WATCH**, **NUMEROUS**)
- `source_monitor_type: user_tweets`, `author_handle: libsoftiktok`

**Causal chain (repo-replayed with production meta index):**

| Step | What happened |
|------|----------------|
| 1. F2 entry gate | No CA, but `name_stems` non-empty → F2 runs (`substrate_service.py`: `not saved.cas and saved.name_stems`) |
| 2. ALL-CAPS ticker regex | `_TICKER_RE` extracts **must**, **watch**, **numerous** from headline emphasis |
| 3. Phrase miner | Also emits garbage: `careercriminal`, `policechase`, `murdercharges`, `juliusedwards`, … |
| 4. **Fuzzy meta** | **`watch` → `match`** (edit distance 1, ratio 80) against `meta_stem_index.json` → World Cup index entry |
| 5. Ranker | `match` scores **117** (`fuzzy_meta_stem` + meta boost) vs phrase stems at **75** — wins cascade |
| 6. Dex cascade | `careercriminal` → 0 pairs; `match` → 6 pairs → $MATCH wins |
| 7. Groq shadow | **429** — no veto |
| 8. Product label | Header still **“Cashtag live pair”** on a tweet with **no cashtag** |

Local replay:

```
fuzzy hits: FuzzyStemHit(index_stem='match', query_stem='watch', score_ratio=80.0, edit_distance=1)
match  fuzzy_meta_stem  score=117.0  eligible=True
```

**Gates that failed to abstain:**

- `_is_news_headline()` → **False** (not ≥55% ALL-CAPS words — mixed-case wire copy)
- No cashtag / CA / launch keyword requirement on F2 entry

**Verdict:** **Clear false positive.** The phrase **“MUST WATCH”** became a World Cup memecoin alert.

---

### Alert 20 — CGTN Africa → $IRAN (new since last review)

**Tweet:** [cgtnafrica/2075238246368280871](https://x.com/cgtnafrica/status/2075238246368280871)  
**Copy:** “Israel Defence Minister Israel Katz says the IDF is alert and prepared for the resumption of the campaign in Iran: report”

| Field | Value |
|-------|-------|
| Sent at | `2026-07-09T15:18:57Z` |
| Mint | `6gU6PMzreEuZjVnjVhWT1V6XHLaQWDi3NyXFedUXpump` |
| Symbol | **IRAN** |
| `primary_stem` | **`iran`** |
| Pair score | **143.85** |
| `name_stems` (ingest) | `["idf"]` — **IDF** via ALL-CAPS ticker |
| Groq shadow | **No row** (429 gap continues) |

**Ranker replay:** `iran` wins via **`fuzzy_meta_stem`** — `fuzzy_from_iniran` (bigram **“in Iran”** → `iniran` → fuzzy match to index `iran`, score 117). Same class of bug as WATCH→match: **prose geography / preposition phrase → meta stem → unrelated geopolitical meme coin**.

**Verdict:** **Clear false positive** — Middle East wire copy, no launch intent.

*(Logs also show an earlier `iran` rank on tweet `2075237362703962285` at 15:15 — same mint, likely duplicate wire; only one distinct alert_id sent for this mint in `alerts_sent`.)*

---

### Alerts 21–27 — batch review (2026-07-09 ~15:23–15:59 UTC)

Seven new sends since Alert 20. **All Groq shadow: missing** (no rows for these tweet IDs). Pattern holds: news/media → stem extraction → Dex pair latch.

| # | Stem | Author | Mint symbol | Score | Mechanism | Verdict |
|---|------|--------|-------------|-------|-----------|---------|
| 21 | **imf** | cgtnafrica | **BRIM** | **34.32** | `IMF` ALL-CAPS → stem `imf` → **partial_name_match** on unrelated token | **FP** — macro wire; **fires despite sub-35 pair_score** |
| 22 | **gram** | ton_blockchain | **GRAM** | 107.0 | **`$GRAM` cashtag** on official TON account; `anchor_cashtag` path | **Debatable** — only alert with real cashtag + on-chain-native author |
| 23 | **anime** | libsoftiktok | anime | 118.45 | ICE/breaking news → fuzzy **`anice`→`anime`** (ed=1) beats `breaking` | **FP** — political wire, same author class as Alert 19 |
| 24 | **peng** | PepInvestStocks | **PENGUIN** | 131.1 | Tweet has **`$PENG` + `$SHAZ`** (stock promo); fuzzy `peng`→`pengu`; pair pick **PENGUIN** over exact **PENG** mint | **FP** — equities account, wrong asset class + wrong mint |
| 25 | **usa** | DailyMail | USA | 162.48 | Soccer injury headline “USA's embarrassing loss” → `usa` + `meta_hof_boost` | **FP** — sports news |
| 26 | **muse** | alx | MUSE | 103.51 | Zuckerberg 𝕏 post; ingest stems `meta, model, muse, spark, today` | **FP** — tech/social news |
| 27 | **center** | crypto_banter | Murray's | 61.25 | “HYPERLIQUID POLICY **CENTER**” → stem `center` → partial_name_match | **FP** — regulatory/policy news |

#### Alert 21 — IMF wire at pair_score 34 (no floor gate)

**Tweet:** [cgtnafrica/2075239339953402121](https://x.com/cgtnafrica/status/2075239339953402121) — “IMF's Georgieva, Venezuelan acting president discuss use of SDRs for earthquake needs”

- Ingest: `name_stems: ["imf"]` from ALL-CAPS **IMF**
- Ranker top stem: `imf` (ticker, score 50) — no meta hit
- Pair pick: **BRIM / BrimFable** via `partial_name_match` only — **pair_score 34.32**
- **Still enqueued and sent** — confirms missing `forward_f2_min_pair_score` gate

#### Alert 23 — LibsOfTikTok again (anice→anime)

**Tweet:** [libsoftiktok/2075243058749149438](https://x.com/libsoftiktok/status/2075243058749149438) — BREAKING: Mexico / ICE shooting story

- Ingest stems: `breaking`, `ice`
- Replay: `anice` bigram from prose → **fuzzy → `anime`** (score 117) beats `breaking` (75)
- Second FP from same account in one soak session, different fuzzy path than WATCH→match

#### Alert 24 — Stock cashtags → wrong crypto mint

**Tweet:** [PepInvestStocks/2075243463948534201](https://x.com/PepInvestStocks/status/2075243463948534201) — “He called $PENG, next is $SHAZ!” (equities positioning copy)

- Has cashtags — F2 entry legitimate by current gate
- Ranker: `$peng` anchor_cashtag 100, but fuzzy `peng`→`pengu` 127
- **Pair resolution picked PENGUIN** (Nietzschean Penguin, `partial_name_match` + meta) over rank-2 **exact_symbol_match PENG** mints (score 107)
- New failure mode: **cashtag present but pair scorer prefers partial meta animal over exact ticker mint**; stock-intent tweet routed to internet-animals coin

#### Alert 22 — possible true positive (only cashtag-native fire in batch)

**Tweet:** [ton_blockchain/2075242394119712777](https://x.com/ton_blockchain/status/2075242394119712777) — “@Polymarket Damn, how much **$GRAM** did they cost?”

- `cashtags_json: ["GRAM"]`, `anchor_cashtag` score 100, exact GRAM match
- Author: official **ton_blockchain** — on-chain-native context
- Operator label needed: is TON `$GRAM` in product scope for F2?

#### Alert 28 — `$CUPSEY` cashtag (possible true positive)

**Tweet:** [readmystrafe/2075251329329414502](https://x.com/readmystrafe/status/2075251329329414502) — “my 5 yr daughter been shilling **$cupsey** to her teachers…”

| Field | Value |
|-------|-------|
| Sent at | `2026-07-09T16:11:01Z` |
| `primary_stem` | `cupsey` |
| Symbol | **Cupsey** |
| Pair score | **122.0** — `exact_symbol_match`, `high_trust_stem_source` |
| Cashtag | **`$CUPSEY`** present |

First post-batch alert that looks like **intentional cashtag meme/cult coin** discourse (not wire news). Operator label needed — if in scope, this is what F2 *should* look like vs Alerts 19–27.

---

### Alerts 29–37 — batch review (2026-07-09 ~16:12–17:25 UTC)

Nine additional sends. **All Groq shadow: missing.** Pattern unchanged: wire/news → stem → Dex pair.

| # | Stem | Author | Symbol | Score | Preview / mechanism | Verdict |
|---|------|--------|--------|-------|---------------------|---------|
| 29 | **army** | JenniferJJacobs | ARMY | 72.49 | “Army will brief Gold Star families…” — **ARMY** ALL-CAPS | **FP** — military news |
| 30 | **nato** | cgtnamerica | NATO | 67.5 | China FM: NATO should stop finding fault… | **FP** — geopolitical wire |
| 31 | **long** | CGTNEurope | long | 98.75 | Netanyahu: remain in southern Lebanon **long**… | **FP** — “long” from prose |
| 32 | **today** | BenjaminDEKR | TODAY | 103.51 | Tweet body essentially “🌞” — stem from metadata/ingest noise | **FP** |
| 33 | **bende** | CGTNEurope | AVATARAANG | 41.25 | Xi Jinping sci-tech award headline — obscure phrase stem | **FP** — weak pair still sent |
| 34 | **alex jones** | RealAlexJones | ALEX | 56.25 | “Alex Jones Show” promo / Islam debate stream | **FP** — media promo (not memecoin catalyst) |
| 35 | **against** | **libsoftiktok** | Odds | 41.59 | “WE STAND **AGAINST** COMMUNISTS” → partial **Odds** match | **FP** — **3rd libsoftiktok FP** in soak |
| 36 | **weare26** | PopPunkOnChain | WeAre26 | 98.75 | Cade Cup / France vs Morocco **Polymarket** market tweet | **Debatable** — crypto-native author + market context |
| 37 | **breaking** | FoxNews | isaac | 42.86 | Charlie Kirk assassin roommate story — **BREAKING** → `isaac` partial | **FP** — crime wire |

#### Alert 38 — Alexis Ohanian → $Glove (`love`→`glove` fuzzy)

**Tweet:** [alexisohanian/2075270157912698915](https://x.com/alexisohanian/status/2075270157912698915)  
**Copy:** Flag football / TGL league promo — “LOVE proving y'all wrong”

| Field | Value |
|-------|-------|
| Sent at | `2026-07-09T17:25:52Z` |
| Mint | `HXHWVuUf9LDJ7UfidZZ9gibUVBJtWh3SXoHAtaNgpump` |
| Symbol | **Glove / Golden Glove** (World Cup meta) |
| `primary_stem` | **`glove`** |
| Pair score | **143.88** — `exact_symbol_match`, `meta_vocabulary_match` |
| Groq shadow | **Missing** |

**Causal chain:**

| Step | What happened |
|------|----------------|
| 1. Ingest | `name_stems: ["first", "love", "much", "sports", "tgl"]` — **LOVE** ALL-CAPS |
| 2. **Fuzzy meta** | **`love` → `glove`** (edit distance 1) against World Cup `glove` index entry |
| 3. Ranker | `glove` scores **117** vs `love` ticker at **50** |
| 4. Pair pick | Golden Glove wins over CS:GO “Sport Gloves” partials |

Local replay: `fuzzy_from_love`, `fuzzy_edit_distance_1` → same class as Alert 19 **WATCH→match**.

**Verdict:** **Clear FP** — sports/business promo, not World Cup memecoin catalyst.

**Notable:** **libsoftiktok** now accounts for **3 sent FPs** (match, anime, against). CGTN family accounts: **4+** (iran, imf, nato, long, bende).

---

### Full soak inventory (deduped by mint, Jul 9 session)

| # | Stem | Author | Symbol | Pair score | Verdict |
|---|------|--------|--------|------------|---------|
| 1 | ansom | ProsperityDAO_ / blknoiz06 | ANSOM | 157.17 | Debatable — had `$ansem`, knockoff path |
| 2 | portugal | crypto_banter | PORTUGAL | 143.92 | FP — Mantle/CCIP infra news |
| 3 | trump international | alx | DJTRUMPAIR | 41.57 | FP — political phrase |
| 4 | facebook | DailyMail | Facebook | 66.25 | FP — crime headline |
| 5 | and the | imjameshall | GTAVI | 51.47 | FP — function-word phrase |
| 6 | at the | Genfinity | 我的刀盾 | 99.83 | FP — phrase partial match |
| 7 | tuly | zerohedge | tuly | 157.11 | FP — META stock headline |
| 8 | nvidia | wallet_tg | NVIDIA | 66.25 | FP — brand / listing promo |
| 9 | opinion | CoinDesk | KOL | 51.25 | FP — news op-ed |
| 10 | godzilla | DiscussingFilm | GZZ | 56.25 | FP — film promo |
| 11 | today | Jason | TM | 93.5 | FP — phrase |
| 12 | japan | crypto_banter | JAPAN | 132.62 | FP — crypto news |
| 13 | natural | FirstSquawk | NATURAL | 86.25 | FP — macro data wire |
| 14 | downald twump | NewYorker | Downald | 135.58 | Debatable satire |
| 15 | nana | kaitlancollins | Nana | 143.98 | FP — NASA recruitment headline |
| 16 | act | crypto_banter | ACT | 167.25 | FP — political/crypto news |
| 17 | worldcup | ABC | WORLDCUP | 152.74 | FP — sports news |
| 18 | little italy | DailyMail | LINYC | 61.25 | FP — NYC politics map |
| 19 | **match** | **libsoftiktok** | **MATCH** | **144.17** | **FP — WATCH→match fuzzy** |
| 20 | **iran** | **cgtnafrica** | **IRAN** | **143.85** | **FP — in Iran→iran fuzzy** |
| 21 | imf | cgtnafrica | BRIM | 34.32 | FP — IMF wire; **no pair_score floor** |
| 22 | gram | ton_blockchain | GRAM | 107.0 | **Debatable** — real `$GRAM` cashtag |
| 23 | anime | libsoftiktok | anime | 118.45 | FP — anice→anime fuzzy on ICE news |
| 24 | peng | PepInvestStocks | PENGUIN | 131.1 | FP — stock `$PENG`; wrong mint vs exact PENG |
| 25 | usa | DailyMail | USA | 162.48 | FP — soccer injury headline |
| 26 | muse | alx | MUSE | 103.51 | FP — Zuckerberg 𝕏 post |
| 27 | center | crypto_banter | Murray's | 61.25 | FP — Hyperliquid policy headline |
| 28 | cupsey | readmystrafe | Cupsey | 122.0 | **Debatable/TP?** — real `$CUPSEY` cashtag |
| 29 | army | JenniferJJacobs | ARMY | 72.49 | FP — military news |
| 30 | nato | cgtnamerica | NATO | 67.5 | FP — geopolitical wire |
| 31 | long | CGTNEurope | long | 98.75 | FP — prose “long” |
| 32 | today | BenjaminDEKR | TODAY | 103.51 | FP — empty/emoji tweet |
| 33 | bende | CGTNEurope | AVATARAANG | 41.25 | FP — Xi award wire |
| 34 | alex jones | RealAlexJones | ALEX | 56.25 | FP — show promo |
| 35 | against | libsoftiktok | Odds | 41.59 | FP — phrase “against” |
| 36 | weare26 | PopPunkOnChain | WeAre26 | 98.75 | Debatable — Polymarket sports |
| 37 | breaking | FoxNews | isaac | 42.86 | FP — BREAKING crime wire |
| 38 | **glove** | **alexisohanian** | **Glove** | **143.88** | **FP — love→glove fuzzy on flag-football promo** |

**Author mix:** DailyMail (3), crypto_banter (4), **libsoftiktok (3)**, CGTN variants (4+), wire/news dominant. **Cashtag-present fires:** ~4–5 (ansom, gram, peng, cupsey, maybe weare26).

### Systemic root causes (confirmed across N=38)

1. **F2 entry too loose** — `not saved.cas and saved.name_stems` lets any ALL-CAPS emphasis or tokenized word open the lane.
2. **Fuzzy meta on generic English** — `WATCH`→`match`, `iniran`→`iran`, `anice`→`anime`; same family as `$ansem`→`ansom`.
3. **Phrase miner on news prose** — crime, politics, sports, macro wires become Dex search stems.
4. **No intent gate** — Groq shadow non-blocking; 429s leave fires unaudited.
5. **Misleading alert header** — “Cashtag live pair” when **no cashtag** on ~33/38 alerts.
6. **No pair_score floor** — Alert 21 fired at **34.32** (Alert 3 trump intl was 41.57; both should abstain).
7. **Pair pick ≠ cashtag priority** — Alert 24: `$PENG` present but **PENGUIN** won over exact **PENG** via partial + meta membership.

**Spike candidates (not shipped):** Groq abstain counterfactual on labeled bank; F2 entry requires cashtag / CA / meta hit / launch keyword; fuzzy guard on common English query stems; pair_score floor. See [Evidence-backed next steps](#g-evidence-backed-next-steps-not-a-fix-roadmap).

---

## Full audit evaluation — improvement avenues

Grouped by severity and theme.

### P0 — False positives / operator trust

| # | Alert | Issue | Root cause | Improvement |
|---|-------|-------|------------|-------------|
| 1 | **2 — portugal** | Crypto infra news ($2.5B Mantle/Chainlink) fired a Portugal meme alert | `SUPER PORTAL` → phrase/name stem `portal` → fuzzy/meta → `portugal` in launchpad-backed index; no news-headline abstain (has `$2.5B` but not a cashtag) | Treat institutional headline patterns (migration, protocol, security audit) as `news` abstain unless explicit cashtag + launch intent; don’t stem-match geo/country names from unrelated capitalized phrases |
| 2 | **4 — facebook** | Murder headline → Facebook Coin meme | `FACEBOOK` in ALL-CAPS extracted as name stem; `launchpad_backed_stems` / Dex match fires | Block or heavily penalize stems that appear only as proper nouns in crime/news context; require cashtag or launch keyword for corporate-name stems |
| 3 | **5 — and the / GTAVI** | NFT platform tweet → GTA knockoff mint | Phrase miner emitted `and the` (function words); `partial_name_match` on “Grand Theft Auto VI” with weak pair_score 51 | Enforce `pos_noise` / function-word block on **phrase** sources containing `and`+`the`; minimum pair_score floor before alert enqueue; abstain when top stem is in `DEFAULT_POS_STEMS` |
| 4 | **3 — trump international** | Political travel tweet → DJTRUMPAIR meme | Multi-word phrase from “Trump International Airport”; no political-news context gate | Extend `_is_political_news_context` to airport/rename headlines; require cashtag or quoted launch for political proper-name phrases |

### P0 — Ranker / prompt contract drift

| Issue | Evidence | Fix |
|-------|----------|-----|
| **Anchor cashtag loses to fuzzy+meta** | Alert 1: `ansem` 100 < `ansom` 132 | When an `anchor_cashtag` exists, cap fuzzy stems at `min(anchor_score - ε)` unless edit distance is 0; or apply knockoff fuzzy only when cashtag stem has **no** live pairs |
| **Groq prompt ≠ Python ranker** | Prompt priority #2 > #3; code allows override | Align `_upsert` with tiered max: fuzzy cannot outrank same-tweet `anchor_cashtag` without explicit `knockoff_from_cashtag` reason |
| **Groq comparison uses wrong primary** | Alert 5: groq `deterministic_primary=bear`, alert `primary_stem=and the` | Compare Groq to `result.primary_stem` (pair winner), not `ranking.candidates[0]`; log both in audit |

### P1 — Groq shadow reliability

| Metric | Value | Issue |
|--------|-------|-------|
| Persisted evaluations | 26 | Good coverage |
| Sent alerts with Groq | 3/5 | **40% missing** (429 storms in logs) |
| Agreement when present | 2 agree, 1 disagree | Small N |

**Improvements:**
- Dedicated Groq rate-limit queue (semaphore + token bucket), decoupled from hot webhook path
- Persist failed shadow attempts (`groq_shadow_failed` reason) for audit completeness
- On 429, retry with backoff into a background worker instead of fire-and-forget drop
- Consider Groq **gating** (not just shadow) for disagreement cases like Alert 3

### P1 — Phrase / ngram pollution

Alert 1 Groq payload shows phrase noise ranked alongside real stems:
- `again wonderful`, `again wonderful cook`, `againwonderful` (score 75 each)

Alert 3 likely similar from airport text.

**Improvements:**
- Tighten `_extract_phrases` disclaimer/news gating (already partially fixed for F2-FAIL-06)
- Drop phrases containing only stopwords or news verbs
- Cap phrase candidates when a cashtag exists (cashtag-first mode)

### P1 — F2 entry gate too broad

Current gate: `not saved.cas and saved.name_stems` — almost any tweet with tokenized words qualifies.

**Improvements:**
- Require **cashtag OR quoted launch OR meta/fuzzy hit OR launchpad-backed stem with launch keyword**
- Reuse `content_exclusion` patterns for curated monitors (crime templates, vote spam) — currently only launchpad + search
- Add `favorite_count` / author tier minimum for F2 fire (tweet had `favorite_count: 0`)

### P2 — Latency / observability gaps

| Gap | Impact |
|-----|--------|
| `latency_samples.source_received_at` is `None` for all 5 | Discovery→delivery metric broken in DB |
| Duplicate `alert_queued` per mint (9 queued, 5 sent) | Dedup works but inflates backlog metrics |
| `substrate_merge_text_conflict` on fast lane | RT + full_text race; may affect stem extraction order |

**Fixes:** Populate `source_received_at` from webhook `received_at`; emit stem-ranking decision trace to `source_decision_traces` for F2 abstain/fire audit.

### P2 — Alert quality / product

| Issue | Suggestion |
|-------|------------|
| Alert 1 may be **intentionally correct** (ANSOM knockoff meta) | If so, surface in alert: “Cashtag `$ansem` → knockoff stem `ansom` (edit distance 1)” so operators understand the redirect |
| Weak pair scores still fire (Alert 3: 41.57, Alert 5: 51.47) | Add `forward_f2_min_pair_score` config gate before enqueue |
| Budget suppressions in logs (`argus_scope_enqueue_suppressed`) | Some F2 candidates blocked after 4/15min — good, but means tuning window matters |

### P2 — Groq shadow quality

| Finding | Action |
|---------|--------|
| Alert 3: Groq picks `trumpinternational`, det picks `palmbeach` | Groq may be **more right** for meme intent — worth spike on which stem yields better pairs |
| Alert 5: Groq agrees on `bear` but alert sent `and the`/GTAVI | Shadow agreement metric is **misleading** when pair pick diverges from stem rank #1 |
| 16/26 evaluations are abstains | Good noise filtering in shadow; check if production should abstain on same cases |

---

## Recommended fix sequence (highest ROI)

**Superseded** — see [Holistic framing](#holistic-framing--what-low-cap-social-alpha-actually-is), [Groq — shadow vs gate](#groq--shadow-vs-gate-operator-direction), and [Evidence-backed next steps](#evidence-backed-next-steps-not-a-fix-roadmap).  
The list below was drafted from N=5 sent alerts; **do not treat it as a system-wide priority order.**

<details>
<summary>Archived early recommendations (traceability only)</summary>

1. Cashtag supremacy rule  
2. News/headline abstain expansion  
3. Function-word phrase block  
4. Min pair_score gate  
5. Groq shadow hardening  
6. F2 entry gate tightening  
7. Operator transparency  

</details>

---

## Alert-by-alert verdict

| # | Stem | Verdict | Notes |
|---|------|---------|-------|
| 1 | ansom | Debatable | `$ansem` seen; knockoff fuzzy beat cashtag |
| 2 | portugal | FP | Infra news |
| 3 | trump international | FP | Political phrase |
| 4 | facebook | FP | Crime headline |
| 5 | and the | FP | Function-word phrase |
| 6–18 | (see inventory table) | Mostly FP | News/media phrase + meta pair latch |
| 19 | match | **FP** | LibsOfTikTok crime wire → WATCH→match |
| 20 | iran | **FP** | CGTN wire → in Iran→iran fuzzy |
| 21 | imf | **FP** | CGTN IMF wire; pair_score **34** still sent |
| 22 | gram | **Debatable** | `$GRAM` on ton_blockchain |
| 23 | anime | **FP** | LibsOfTikTok ICE news → anice→anime |
| 24 | peng | **FP** | Stock `$PENG` → PENGUIN not PENG |
| 25 | usa | **FP** | DailyMail soccer |
| 26 | muse | **FP** | Zuckerberg post |
| 27 | center | **FP** | Hyperliquid policy headline |
| 28 | cupsey | **Debatable/TP?** | `$CUPSEY` cashtag |
| 29–37 | (see batch table) | **Mostly FP** | army/nato/long/breaking wires; libsoftiktok ×3 |

**Precision (N=37, operator judgment): ~3–4 debatable/TP, ~33 FP/questionable.**

> **Epistemic warning:** Verdicts are **unlabeled operator judgment** from tweet copy + author class — not outcome-linked TP/FP ground truth. The sample is now large enough to characterize **lane skew** (news→pair matching) but still **not** sufficient to ship production gates without Groq counterfactual + stratified replay bank.

---

## Methodology — what this audit can and cannot claim

### What we actually have

| Evidence | N | What it can support |
|----------|---|---------------------|
| Sent F2 cashtag alerts (SQLite + export) | **37** | Lane skew; libsoftiktok ×3; CGTN ×4+ |
| Groq shadow rows (same session) | **115+ persisted** | **6/38 sent-alert tweets** with row (**84% missing**) |
| Operator viral-news tweet IDs (CDN replay) | **5** | One narrative arc (Pam the Bird); ranker behavior on wire vs degen quote |
| Prior F2 hardening replay suites | separate | Strategy B/C contract; not live soak distribution |

### What we do **not** have (yet)

- Labeled ground truth across **alert types** (F1 CA, F2 cashtag, armed watch, catalyst cluster, launchpad, search-led)
- **Precision/recall** on abstain vs fire over hundreds of webhooks
- Stratification by **narrative kind** (not just Dex meta slug): KOL shoutout, quote-tweet catalyst, search corroboration, reactivation, knockoff, animal viral, political parody, infra/macro, crime, etc.
- **Outcome-linked** labels (did the mint move, was it the right mint, operator action)
- Groq eval coverage under load (429 gaps) as a **reliable** comparator

### Anti-pattern this audit must avoid

Taking the **last piece of operator feedback** (knockoff weight, Pam birds, Daily Mail crime) and drafting **orthogonal rule layers** (lexicon tragedy, lexicon absurdity, meta boost tweaks, phrase blocks) as if each maps 1:1 to a production gate. That produces:

- **Blind spots** for narrative types not in the tiny sample
- **Overfitting** to Dex meta taxonomy (knockoff vs internet-animals) as if metas *are* the product
- **False confidence** from “R1–R8 roadmap” language before soak scale

**Correct posture:** soak → label → measure → spike **one** bounded change → re-soak. Groq’s role should be decided from **disagreement + FP cost** data, not assumed from 3 shadow rows.

---

## Holistic framing — what low-cap social alpha actually is

F2 cashtag live-pair is **one ingress lane** in a wider system. Low-cap Solana (and adjacent) social alpha is **not** reducible to:

- memes only  
- Dex meta categories only  
- “news bad / animal good” only  
- cashtag typo → knockoff only  

It is a mix of **signal shapes**, often overlapping:

| Signal shape | Examples | Typical ingress |
|--------------|----------|-----------------|
| Explicit CA / contract | `"VpRLw…pump"` in degen reply | F1, trading webhook |
| Cashtag without CA | `$ansem`, `$PUNCH` | F2, search worker |
| Name/stem from prose | “Trump International Airport”, “FACEBOOK” | F2 phrase/name stems |
| Quoted-tweet catalyst | Degen quotes WION wire, adds CA | F1/F2 + syndication |
| KOL / curated monitor | Armed watch terms | Substrate armed watch |
| Launchpad webhook | New pump.fun tweet with mint | Correlation, not F2 |
| Search corroboration | `$TICKER min_faves:N` hits | Twitter search ledger |
| Meta/narrative cluster | internet-animals, knockoff-legends, trump, world-cup | Meta index + Dex cascade |
| **Non-meme but tradable** | Political parody, brand joke, sports, AI agent names | Same ranker; different *intent* |
| Timing / liquidity | Pair exists but wrong phase | Pair score, materiality (downstream) |

**Implication for refinement:** Any “FP reduction” layer must reason about **whether this tweet class is even in the product scope for this lane**, not whether it matches one meta slug or one lexicon. That classification problem is **high-dimensional**; five alerts and five news tweets do not span it.

Dex metas ([internet-animals](https://dexscreener.com/metas/internet-animals), knockoff-legends, etc.) are **market descriptors**, not a complete ontology of social intent. Pam-the-Bird can exist **before** the meta index updates; crime-headline Facebook can exist **with** a live `facebook` pair; Mantle/CCIP news is **crypto-native** but not memecoin intent.

---

## Groq — shadow vs gate (operator direction)

Today: Groq is **non-blocking shadow** (`forward_f2_groq_shadow_enabled`); deterministic ranker + Dex cascade **always** own fire/abstain.

Operator signal: **avoiding false positives may require Groq (not hand-built sentiment/narrative lexicons)** as part of the decision, not only as post-hoc evaluation.

### Groq shadow reliability investigation (Jul 9)

**Docs reviewed:** `Resources/prompts/external/GROQ/groq_API_rate-limits.md`, `Groq_service-tiers.md`, `Groq_optimizing-latency.md`, `Groq_batch.md`, `Resources/prompts/external/chatgpt_chat_1.md`.

#### Groq quotas — per minute vs per day (operator question)

Groq enforces **multiple independent limits** at the **organization** level ([rate limits doc](Resources/prompts/external/GROQ/groq_API_rate-limits.md)). You hit 429 when **any** limit trips first.

For **`llama-3.1-8b-instant`** (our configured model):

| Limit | Window | Developer-plan value | What it means |
|-------|--------|----------------------|---------------|
| **TPM** | **Per minute** (rolling) | **6,000** | Input+output tokens per minute — **binding constraint for shadow** |
| **RPM** | **Per minute** | 30 | Max requests per minute |
| **RPD** | **Per day** | 14,400 | Max requests per calendar day |
| **TPD** | **Per day** | 500,000 | Max tokens per day |

**HTTP headers** (live probe Jul 9, minimal call):

| Header | Observed | Doc meaning |
|--------|----------|-------------|
| `x-ratelimit-limit-tokens` | `6000` | **TPM ceiling** |
| `x-ratelimit-remaining-tokens` | `5931` (after tiny call) | Tokens left **this minute** |
| `x-ratelimit-reset-tokens` | `~690ms` | When TPM window resets |
| `x-ratelimit-limit-requests` | `14400` | **RPD ceiling** |
| `x-ratelimit-remaining-requests` | `14399` | Requests left **today** |
| `x-ratelimit-reset-requests` | `6s` | When daily request window resets |
| `retry-after` | (on 429 only) | Seconds to wait before retry |

**What we are exhausting:** predominantly **TPM per minute**, not RPD/TPD. Soak bursts fire many shadow tasks at once; each production-sized call uses **~4,000+ input tokens** → sustainable rate **~1–2 successful shadow calls/minute** at 6K TPM. Daily request budget (14.4K) is **not** the bottleneck yet.

**Multiple API keys (Helius-style)?**

- Groq limits apply at the **organization** level, not per key.
- **Additional keys on the same Groq account/org share one quota** — rotating keys does **not** multiply TPM like separate Helius RPC keys can.
- To multiply quotas you need **separate Groq organizations/accounts** (each with its own billing), then round-robin in code — operational overhead, ToS/billing implications; **spike before adopting**.
- **Spike isolation (Jul 9 evening):** Operator added **`GROQ_API_KEY_2`** (second org). Playground spikes use **`GROQ_API_KEY_2` only** via `playground/tests/f2_groq_spike/spike_groq_keys.py` — **no fallback** to production `GROQ_API_KEY`, so soak spikes do not compete with live shadow TPM.
- **Cheaper fixes first:** token-budget queue, shrink system prompt, shadow only on `alert_eligible`, `service_tier: flex/auto` for backlog, Batch API for offline replay ([Groq_service-tiers.md](Resources/prompts/external/GROQ/Groq_service-tiers.md)).

#### Batch vs sync — latency (operator question)

| Mode | Latency | Use case |
|------|---------|----------|
| **Sync** (`/v1/chat/completions`) | Sub-second to a few seconds per call | Live shadow / advisory gate on `alert_eligible` |
| **Batch API** | **24h–7d processing window** ([Groq_batch.md](Resources/prompts/external/GROQ/Groq_batch.md)); does **not** consume sync TPM | Offline replay of labeled bank, prompt A/B, confusion matrices |

**Batch increases delay** — it is **not** for the alert hot path. Use compact **sync** (~300–500 tokens/call) + queue for production gating; use **Batch** only for counterfactual eval at scale.

#### Spike G2 — compact market-intent counterfactual (Jul 9 evening) ✅ sync complete

**Module:** `playground/tests/f2_groq_spike/compact_market_intent_prompt.py`  
**Artifacts:** `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` (38 alerts), `compact_market_intent_tuned.json` (full Groq responses)  
**Key:** `GROQ_API_KEY_2` (separate org; production shadow unchanged on `GROQ_API_KEY`)

**Prompt repositioning (v2 `compact_market_intent_v2`):**

| | Production shadow (today) | Compact tuned spike |
|--|-------------------------|---------------------|
| **Question** | “Pick best memecoin stem” | **“Should we enqueue a Solana meme alert?”** |
| **System prompt** | ~3,500 est. tokens + optional 14K digest | **~283 est. tokens** |
| **User payload** | ~2,600 tokens (full ranker + meta hints) | **~150–250 tokens** (author, text, cashtags, proposed stem/score) |
| **Total est./call** | **~6,100** | **~368** (~**94% smaller**) |
| **Sustainable @ 6K TPM** | ~1/min | **~16/min** |
| **Measured avg total tokens** | — | **~506** (38-call run) |

**Full soak cohort results (38/38 scored, operator labels from audit):**

| Metric | Result |
|--------|--------|
| **FP block rate** | **33/34 = 97.1%** |
| **FP leak** | **1** — Alert 24 `peng` (stock `$PENG` promo; Groq `explicit_cashtag_shill`) |
| **TP kept** | `ansom`, `cupsey` |
| **TP killed** | `gram` (`$GRAM` on ton_blockchain), `weare26` (Polymarket Cade Cup — debatable) |

**Notable fixes vs production stem-pick shadow:** `match`, `iran`, `against`, `glove`, `breaking`, `anime` all **`abstain: true`** under market-intent contract (production shadow had `groq_abstain: false` on news FPs when calls succeeded).

**Remaining prompt gaps (v3 tuning):**
1. **`gram`** — real `$GRAM` cashtag killed as `news_wire_no_cashtag`; needs “explicit cashtag on crypto-native author → allow” rule.
2. **`peng`** — equities `$PENG` leaked; needs stock/equities-account guard despite cashtag shape.
3. **`weare26`** — product call: Polymarket sports market from crypto-native author.

**Gate threshold check (spike G2 acceptance):** FP reduction **97%** (≥80% ✅); TP kill rate **50%** (2/4 labeled allow — **above** 20% target ❌). **Not ready** for production gate without prompt v3 + expanded labeled bank.

**Batch follow-up:** Sync counterfactual complete; optional Batch rerun for cost/limit isolation only — not required for initial gate decision.

#### Coverage (corrected — not just “alerts 21–28”)

| Metric | Value |
|--------|-------|
| Sent F2 alert tweets (unique) | **38** |
| Persisted `f2_groq_shadow_evaluations` | **115** (mostly **non-alert** F2 evals) |
| **Sent-alert tweets with Groq row** | **6 / 38 (16%)** |
| **Sent-alert tweets missing Groq row** | **32 / 38 (84%)** |
| Log `groq_shadow_failed` (session) | **~706** |
| Log `groq_shadow_agreement` + `disagreement` | **44 + 71 = 115** (matches DB) |
| Approx log failure rate | **~86%** of shadow attempts |

**Sent alerts that DO have shadow rows:**

| Alert stem | Author | Groq abstain? | Groq primary | Agreement | Would block FP? |
|------------|--------|---------------|--------------|-----------|-----------------|
| ansom | ProsperityDAO_ | **No** | ansom | Yes | No |
| trump international | alx | **No** | trumpinternational | No (det: palmbeach) | No — still `launch` |
| and the / GTAVI | imjameshall | **No** | bear | Yes* | No |
| nvidia | wallet_tg | **No** | nvidia | Yes | **No** — news FP would still fire |
| godzilla | DiscussingFilm | **No** | godzilla | Yes | **No** — news FP would still fire |

\*Groq agreed with `bear`; production alert used pair-pick stem `and the` — comparator drift.

**Implication:** Even when Groq shadow **works**, it has **`groq_abstain: false`** and `noise_class: launch` on every sent-alert eval we captured. Groq-as-gate would **not** have blocked nvidia/godzilla/trump-class FPs in this sample without **prompt / abstain-policy changes**.

#### Root cause: TPM exhaustion (not just “429 storms”)

**Configured model:** `llama-3.1-8b-instant` (`config/config.yaml`)

**Groq Developer-plan limits** ([rate limits doc](Resources/prompts/external/GROQ/groq_API_rate-limits.md)):

| Limit | `llama-3.1-8b-instant` |
|-------|------------------------|
| RPM | 30 |
| TPM | **6,000** |
| RPD | 14,400 |

**Live probe** (Jul 9, this org): `x-ratelimit-limit-tokens: 6000` confirmed on successful minimal call.

**Production shadow payload size** (measured from code + DB):

| Component | Size |
|-----------|------|
| `build_groq_system_prompt(include_global_digest=True)` | **~14,066 chars** |
| Avg `user_payload_json` (persisted) | **~2,589 chars** |
| Est input tokens per call | **~4,164** |
| **Max sustainable shadow calls at 6K TPM** | **~1.4 / minute** |

So TPM — not RPM — is the binding constraint. A single webhook burst can exhaust the minute’s token budget.

**Burst repro:** 9 parallel production-sized payloads → **all 429** (org already hot from soak).

#### Code/architecture gaps (`f2_groq_shadow.py`, `substrate_service.py`)

1. **Unbounded concurrency** — `asyncio.create_task` per F2 eval; no global semaphore/token bucket.
2. **Shadow on every F2 eval** — scheduled **before** `alert_eligible` check; abstained paths still call Groq.
3. **Duplicate webhooks** — same `tweet_id` can schedule multiple shadow tasks (e.g. Alert 19 logged twice).
4. **Failures not persisted** — `groq_shadow_failed` logs only; **no DB row** for 429/failure (audit blind spot).
5. **Retry policy weak** — 3 retries, `sleep(2**attempt)`; does **not** read Groq `retry-after` header ([docs](Resources/prompts/external/GROQ/groq_API_rate-limits.md)).
6. **Shared `httpx` client** — shadow competes with Dex/Gecko/syndication on same pool.

#### Timeline

- **12:36–12:39 UTC:** Early soak — some successes (Alert 1 `ansom` got shadow before TPM saturated).
- **~12:40+ UTC:** Failure rate dominates; **no sent-alert tweet after the first ~5** retained a Groq row.
- **15:07–16:20 UTC:** Continuous `groq_shadow_failed` / 429 on libsoftiktok, CGTN, DailyMail, etc.

#### Groq-doc-aligned remediation options (spike-only)

| Option | Source | Fits DegenScope? |
|--------|--------|------------------|
| **Global rate-limit queue** (≤1 req/s or token-budget aware) | Rate limits + production checklist | **Yes** — shadow path |
| **Honor `retry-after` + exponential backoff** | `groq_API_rate-limits.md` | **Yes** |
| **Persist failures** (`status=429`, `retry_after`) | Audit requirement | **Yes** |
| **Shrink system prompt** / drop `include_global_digest` in shadow | Token efficiency | **Yes** — could ~halve input |
| **Shadow only on `alert_eligible`** or sent-alert sample | Load reduction | **Yes** |
| **`service_tier: flex` or `auto`** | `Groq_optimizing-latency.md` | Spike — 10× limits, occasional fail |
| **Batch API** for offline replay | `Groq_batch.md` | For counterfactual bank, not hot path |
| **Developer plan upgrade** | Billing FAQs | If org still on Free tier limits |

**Do not** promote Groq to production gate until: (1) shadow delivery **>95%** on sent-alert cohort, and (2) counterfactual shows `abstain: true` on labeled FPs **without** killing labeled TPs — current prompt does not abstain on news FPs even when calls succeed.

### Why lexicon “sentiment / narrative class” is a weak primary gate

Section B’s tragedy/absurdity/CTA word lists were a **placeholder**, not a designed classifier:

- **Incomplete coverage** — low-cap narratives are adversarial; new templates weekly  
- **Symmetric errors** — tragedy words in meme context; absurd words in real news that *should* spawn a coin  
- **No calibration** — no precision/recall targets, no per-class cost asymmetry  
- **Duplicates Groq poorly** — we already ship rich JSON + system prompt to Groq; adding parallel lexicon rules increases drift (ranker vs Groq vs future lexicon)

Lexicons remain useful for **cheap pre-filters** (content exclusion spam, macro stems, function words) — not for “is this Daily Mail tweet meme-relevant.”

### Groq as FP gate — plausible architecture (spike-only)

| Mode | Role | When |
|------|------|------|
| **Shadow** (current) | Log agreement; build dataset | Always during soak |
| **Advisory delay** | Hold alert ≤X s for Groq; fire only if `abstain: false` + agreement or high launch_intent | After shadow shows FP reduction on labeled set |
| **Veto on disagreement** | Deterministic fires only if Groq agrees OR pair_score + cashtag high-confidence | Conservative; measure FN cost |
| **Abstain authority** | Groq `abstain: true` blocks enqueue | Aggressive FP control; requires latency + 429 hardening |

**Prerequisites before any gate mode (not optional):**

1. Reliable Groq delivery (queue, retry, persist failures)  
2. Labeled soak set with operator FP/FN judgments  
3. Explicit **cost model** (cost of spam alert vs missed Pam/Punch-class catalyst)  
4. Hot-path latency budget evidence  

Do **not** promote Groq from shadow to gate because Alert 4 (facebook) was bad. Promote it when **aggregate** shadow abstains would have blocked FPs without blocking labeled TPs across a **stratified** replay bank.

---

## Soak status log

| When (UTC) | Event |
|------------|-------|
| 2026-07-09 ~14:29 | **Crash recovery:** ngrok + degenscope restarted after outage. New tunnel `https://46c9-197-254-117-158.ngrok-free.app`; Telegram + TwitterFetcher webhooks re-registered. Health `200`. |
| 2026-07-09 ~15:07 | **Alert 19** — LibsOfTikTok police-chase wire → `$MATCH` via WATCH→match fuzzy. Groq 429. |
| 2026-07-09 ~15:19 | **Alert 20** — CGTN Africa Iran wire → `$IRAN` via iniran→iran fuzzy. Soak **N=20**. |
| 2026-07-09 ~15:59 | **Alerts 21–27** — +7 sends (imf/BRIM at score 34, gram `$GRAM`, libsoftiktok anime, stock peng→PENGUIN, usa, muse, center). |
| 2026-07-09 ~16:11 | **Alert 28** — readmystrafe `$CUPSEY` cashtag → Cupsey (possible TP). Soak **N=28**. |
| 2026-07-09 ~17:25 | **Alert 38** — alexisohanian flag-football promo → `$Glove` via **love→glove** fuzzy. Soak **N=38**. |
| 2026-07-09 ~17:30 | **Groq quota probe** — TPM **per minute** (6K) is binding; RPD 14.4K **per day** not exhausted. Multi-key same org does not multiply quota. |

| 2026-07-09 ~18:30 | **Spike G2 complete** — compact market-intent prompt on 38/38 alerts via `GROQ_API_KEY_2`. 97% FP block, 1 leak (`peng`), 2 TP kills (`gram`, `weare26`). Artifact: `playground/out/f2_intent_counterfactual/compact_market_intent_tuned.json`. |

**Policy:** Continue soaking; log operator TP/FP labels. No production gate changes until G1 delivery + G2 v3 prompt tuning. See [Spike plan](#spike-plan-jul-2026--groq--meta-clustering).

**Latest check:** `2026-07-09T18:30 UTC` — 38 sent F2 alerts; production Groq shadow 84% missing; **spike counterfactual 100% coverage** on separate key.

---

## Stack refinement research (Jul 2026 soak)

**Scope:** Observations and **hypotheses** from a thin live sample. Not a design spec. Operator feedback (knockoff emphasis, viral-news catalysts, FP cost) is incorporated **without** collapsing the whole low-cap niche into those threads.

### A. Knockoff-legends — one hypothesis, not the center of gravity

**Observation (Alert 1 + index):** Knockoff has extra fuzzy narrative in code/Groq prompt and +15 boost in `meta_boost_for_stem()`; `anchor_cashtag` can lose to `fuzzy_meta_stem` when meta stacks (e.g. `$ansem` → `ansom`).

**Index context (831 stems):** knockoff-legends 92 refs; internet-animals 67; world-cup 195. Knockoff is **not** the largest meta bucket. The risk is **product attention** on knockoff (prompt prose, fuzzy redirect story), not index size alone.

**Hypothesis (test, don’t ship):** When `anchor_cashtag` is present, knockoff fuzzy should not outrank without evidence the cashtag path has no viable pairs.

**What this does *not* explain:** Portugal, Facebook crime, GTAVI phrase noise, Pam-the-Bird (no meta hit), political parody, search-led flows, F1 CA paths, non-meme tradable names.

### B. News, “sentiment”, and false positives — Groq over lexicon rules

**Operator constraint (critical):** Wire/tabloid accounts (Reuters, BBC, CNN, Daily Mail, WION, etc.) are **not** uniformly noise. Viral news often **precedes** tradable narratives ([internet-animals](https://dexscreener.com/metas/internet-animals): Punch, Penguin, Moo Deng; Pam-the-Bird arc is a separate example). **Blocking “news” or “news authors” from thin evidence would create false negatives.**

**Retired approach:** The earlier “two-axis model” with tragedy/absurdity/CTA **lexicons** as F2 gates was **under-specified** and **redundant** with Groq. Low-cap copy is adversarial; word lists will not stably separate:

- crime headline → wrong `facebook` coin (Alert 4)  
- viral animal wire → later degen CA (Pam case)  
- crypto infra headline → wrong `portugal` (Alert 2)  
- KOL cashtag shoutout → intentional knockoff (Alert 1?)  

**Preferred direction for FP control (operator-aligned):**

1. **Keep deterministic ranker** for stem candidates + Dex cascade (fast, replayable).  
2. **Invest in Groq shadow reliability** (429 queue, persist failures, full payload).  
3. **Build labeled replay bank** stratified by signal shape (table in holistic section), not just meta slug.  
4. **Evaluate Groq as abstain gate** only when shadow metrics on that bank show FP reduction >> FN cost.  
5. **Reserve lexicons** for narrow, repo-verified cases (spam content exclusion, macro stems, function words) — not “is this meme-relevant news.”

See [Groq — shadow vs gate](#groq--shadow-vs-gate-operator-direction) for gate modes and prerequisites.

### C. Case study — Pam the Bird (single narrative arc; do not generalize)

CDN syndication replay of operator-provided tweet IDs (`playground/tests/f2_cashtag_audit/viral_news_replay.py` → `playground/out/f2_cashtag_audit/viral_news_replay.json`):

| Label | Tweet ID | Author | Role |
|-------|----------|--------|------|
| Wire | `2074333213632422183` | WIONews | Neutral wire: bridge climb, cartoon bird, peanut butter demand |
| Tabloid | `2074414063598424244` | ttindia (Telegraph) | Headline names **“Pam the Bird”** explicitly |
| Aggregator | `2074533903608721610` | MarioNawfal | Viral retell; absurd details (sandwich, taxes) |
| Commentary | `2074517119379628350` | grandpazibi | Infrastructure-security angle, not meme |
| **Degen catalyst** | `2074516692881825935` | justapearr | **Quotes WION** + title “Pam the Bird” + **Solana CA** |

**Market follow-on:** Degens launched/traded Pam tokens after the story trended (separate from Japanese macaque **Punch** / `$PUNCH` in [internet-animals](https://dexscreener.com/metas/internet-animals) — same meta family, different news event).

**Current F2 ranker replay (deterministic, no Dex cascade):**

| Tweet | Abstain? | Top stems | Meta index hits |
|-------|----------|-----------|-----------------|
| All wire/news variants | **No** | Phrase garbage (`and demanded`, `disrupt traffic`, …) | **None** — `pam`, `bird`, `pamthebird` **not in index** |
| Degen catalyst | **No** | `bolte`, `bridge`, `melbourne` (quoted_name) | **None** |

**Gaps exposed:**
1. **Entity extraction** — Proper name “Pam the Bird” never becomes a stem; phrase miner dominates.
2. **Meta index lag** — Viral animal names land in Dex metas faster than offline bundle refresh.
3. **Quoted-news + CA pattern** — High-value catalyst (`justapearr`) not recognized; F2 would not fire on animal narrative today.
4. **`_is_news_headline()`** — None of these triggered (threshold too narrow for mixed-case wire copy).

**Contrast with soak false positives:**

| Alert | Should abstain? | Pam/Punch class? |
|-------|-----------------|------------------|
| 4 facebook (DailyMail crime) | **Yes** — tragedy, no animal meme | No |
| 2 portugal (Mantle/CCIP) | **Yes** — crypto infra | No |
| Pam wire tweets | **No for degens** — narrative seed | **Yes** — internet-animals / viral animal |
| Degen + CA quote | **Fire** (F1 or dedicated catalyst path) | Yes |

**Lessons (local, not global rules):**
- Entity/proper-name extraction failed; phrase miner noise dominates.
- Meta index had no `pam`/`bird` at replay time — market leads bundle.
- Degen **quote + CA** is the actionable pattern; wire tweets alone are not F2-shaped today.
- **Do not** infer “boost internet-animals” or “allow all WION tweets” from N=1 arc.

### D. internet-animals — market context, not a complete classifier

[internet-animals](https://dexscreener.com/metas/internet-animals) describes **one** DexScreener cluster (Punch, Penguin, Moo Deng, etc.). It is relevant context for viral animal **outcomes**, not a substitute for intent detection. Pam-the-Bird may never appear in the bundle before volume exists; crime-headline `facebook` can still match a live pair.

**Soak task:** tag fired/abstained events with `meta_slug` when present — measure correlation with operator TP/FP labels, not assume meta = truth.

### E. Hypotheses to test (not a fix roadmap)

| ID | Hypothesis | Required evidence before any production change |
|----|------------|-----------------------------------------------|
| H1 | Groq `abstain: true` would block most soak FPs without blocking a **stratified** TP set | **Partial (Jul 9):** compact prompt 97% FP block on N=38; 50% kill on 4 labeled allows — needs v3 + scale |
| H2 | Knockoff fuzzy over-ranks vs cashtag when both exist | Replay soak + hardening JSON; operator preference on Alert 1 |
| H3 | Phrase-only top stems correlate with FP | Histogram on soak; independent of meta slug |
| H4 | Pair_score floor reduces noise without killing viral-news TPs | Outcome-labeled subset |
| H5 | Quoted-wire + CA should route F1 not F2 | Lane audit on catalyst tweets |
| H6 | Meta bundle lag misses early narrative (Pam) | Time-to-index vs time-to-first alert |

**Explicitly not proceeding without soak scale:**
- Author/outlet blocklists  
- Tragedy/absurdity lexicon as primary FP gate  
- Meta boost rebalancing driven only by Alert 1 + Pam case  

### F. Instrumentation during soak (measurement, not new gates)

Persist with each F2 eval / alert (shadow or prod):
- `deterministic_primary` vs `pair_pick_primary` vs `groq_primary` / `groq_abstain`
- `stem_source`, `meta_slugs`, `pair_score`, `has_ca`, `has_cashtag`, `quoted_tweet_present`
- `groq_shadow_status` (ok | 429 | skipped)
- Operator label field (TP / FP / defer) — manual spreadsheet OK initially

**Replay tooling:**
- `playground/tests/f2_cashtag_audit/export_sent_alerts_audit.py`
- `playground/tests/f2_cashtag_audit/viral_news_replay.py` (fixed fixtures; expand with **stratified** bank)

### G. Evidence-backed next steps (not a fix roadmap)

1. **Continue soak** — labeled F2 cohort at **N=38**; operator labels still needed.  
2. **G1 production shadow delivery** — queue + compact prompt + `alert_eligible`-only (spike proves token budget).  
3. **G2 v3 prompt tuning** — fix `gram`/`peng`/`weare26` edge cases; re-run on `GROQ_API_KEY_2`.  
4. **Stratified replay bank** — crime, infra, viral animal, degen cashtag, Polymarket, weak phrase FP.  
5. **One production change at a time** after G1 + G2 acceptance.

---

## Architecture synthesis — AI, meta clustering, F2 (Jul 9)

**Operator direction:** Stay on **Groq**; use AI for **market intent**, not generic sentiment ([chatgpt_chat_1.md](Resources/prompts/external/chatgpt_chat_1.md)).

### Three “meta” systems (not one pipeline)

| System | Input | Clusters? | Alerts? | Intent check? |
|--------|-------|-----------|---------|---------------|
| **F2 + `meta_stem_index`** | Single tweet | No (static Dex bundle) | Yes — immediate | Groq shadow (broken + wrong task) |
| **Catalyst clusters** | Dex gainer movement | Yes (≥2–5 mints) | Yes after corroboration | **Engagement only** (`min_faves`, tweet count) |
| **Copycat meta** | ScopeDex/Pumpfun | Yes (theme union-find) | Early/Confirm/Exit | None — market only |
| **Narrative clusters** | Verified launch seeds | Yes (relation graph) | **No writer wired** | N/A (shadow) |

**Soak implication:** ~33/37 FPs come from **F2 single-tweet → stem → pair**. Catalyst/copycat already embed **market structure** but do not consume F2 fires.

### Where AI helps most (aligned with ChatGPT + soak)

1. **Not** generic sentiment (positive/negative) on crypto Twitter.  
2. **Not** LLM-as-parser on every webhook (current Groq shadow shape).  
3. **Yes** — **market intent** JSON after cluster or `alert_eligible`: `tweet_type`, `market_intent`, `abstain`, `requires_quote_context`.  
4. **Best mount point:** **catalyst social corroboration** (`passes_corroboration_gate` is engagement-only today) — bounded calls when a stem cluster already has market movement.  
5. **Long-term:** wire **narrative clusterer** (shadow-only today) as narrative identity layer; not a quick FP fix.

### Groq repositioning (spike-informed)

- **Shadow:** `alert_eligible` only; persist failures; queue to TPM budget; **adopt compact market-intent prompt** (~94% token reduction vs today).  
- **Prompt:** ask **“should we enqueue alert?”** with `allow_alert` / `abstain` / `tweet_type` — **not** stem pick; ignore Dex meta buckets for abstain decisions.  
- **Keys:** production `GROQ_API_KEY`; spikes/eval `GROQ_API_KEY_2` (separate org).  
- **Gate evaluation:** G2 sync counterfactual shows **97% FP block** but **50% TP kill** on 4 labeled allows — needs prompt v3 (`gram`/`peng`/`weare26`) + larger labeled bank before advisory gate.

---

## Spike plan (Jul 2026) — Groq + meta clustering

**Location:** `playground/tests/` → artifacts in `playground/out/<spike_name>/`.  
**No production `src/` changes** until spike acceptance + operator review.

### Spike G1 — Groq shadow delivery (prerequisite)

**Goal:** ≥95% shadow completion on sent-alert tweets during a 2h soak window.

| Task | Acceptance |
|------|------------|
| Token-budget queue (global semaphore, ~1–2 prod calls/min at current prompt size) | 429 rate <5% on sent-alert tweets |
| Persist failures (`status`, `retry_after`, `error_class`) to SQLite | Audit can list failed vs ok per `tweet_id` |
| Honor `retry-after` header on 429 | Logs show waited seconds |
| Shadow only when `result.alert_eligible` | Call volume drops ≥50% vs today |
| Optional: `include_global_digest=False` shadow variant | Measure token reduction vs quality |

**Artifacts:** `playground/out/groq_shadow_delivery/` — hourly 429 rate, tokens/call, coverage %.

### Spike G2 — Market-intent prompt counterfactual — **sync complete, gate not met**

**Goal:** Would a **market-intent** Groq contract block soak FPs without killing TPs?

| Task | Status |
|------|--------|
| Export **38 sent-alert** tweets + anchor text | ✅ `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` |
| Compact prompt: `allow_alert`, `tweet_type`, `abstain` (not stem pick) | ✅ `compact_market_intent_v2` in `compact_market_intent_prompt.py` |
| Run sync on separate org (`GROQ_API_KEY_2`) | ✅ 38/38 — `compact_market_intent_tuned.json` |
| Operator label confusion matrix | ✅ 97% FP block, 50% TP kill (4 labeled allows) |
| Optional Batch rerun | ⏸ deferred — sync sufficient for initial decision |

**Gate:** Promote to advisory gate only if FP reduction ≥80% on labeled FPs **and** TP kill rate <20%. **Current: FP ✅, TP ❌** — prompt v3 before production wire.

### Spike G3 — Catalyst corroboration intent (shadow)

**Goal:** AI scores **semantic fit** of tweet set to stem vs engagement-only gate.

| Task | Acceptance |
|------|------------|
| Replay 5–10 historical catalyst pending-corroboration cases from logs/DB | Fixture with stem + tweet bullets |
| Groq shadow: “Do these tweets discuss this meme narrative?” | Output `corroboration_intent_score`, `abstain` |
| Compare to `passes_corroboration_gate` outcomes | Document cases where engagement passes but intent fails |

**No production wire** — shadow fields only.

### Spike G4 — Meta clustering inventory (read-only)

**Goal:** Document whether copycat/catalyst/narrative paths could subsume F2 direct-fire.

| Task | Acceptance |
|------|------------|
| Trace one ScopeDex gainer → catalyst → search → alert (function call order) | Markdown trace in spike output |
| Confirm `persist_narrative_cluster_materialization` still unwired | grep evidence |
| Map F2 alert stems to catalyst/copycat cluster keys (would they have clustered?) | Histogram: % FPs that never had ≥2 mints on stem |

**Informs product decision:** F2 as evidence producer vs direct alert lane.

### Sequencing

```
G1 (production delivery + compact prompt) → G2 v3 (gram/peng/weare26) → G3 (catalyst shadow) → G4 (routing study)
                      ↓
              operator review gate before any production gate
```

**Spike tooling:** `playground/tests/f2_groq_spike/` — `spike_groq_keys.py`, `export_sent_alert_cohort.py`, `compact_market_intent_prompt.py` (`--retry-failed` for 429 rows).

---

## Open questions for next soak review

1. **Groq gate policy:** If shadow abstains on Alert 4-class FP, does it abstain on Pam degen-catalyst or Punch-news TPs in the same bank?  
2. **Cost asymmetry:** Operator weight of spam alert vs missed early narrative (quantify informally if needed).  
3. **Lane routing:** CA-in-text (`justapearr`) — F1 vs F2 ownership.  
4. **Knockoff vs cashtag:** Product intent when both pairs exist (Alert 1).  
5. **Meta bundle refresh:** Cadence vs Dex metas — operational, not ranker logic.  
6. **What “success” means** beyond “meme” — political parody, brand jokes, sports, AI agents: in scope for F2 or not?

---

## EOD soak pulse — Jul 10 (~12h window, service stopped)

**Window:** `2026-07-09T12:36:53Z` → `2026-07-10T00:09:34Z` (last F2 before stop).  
**Artifact:** `playground/out/f2_soak_eod_jul10/soak_summary.json`  
**Cohort export refreshed:** `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` (**N=77** F2 sends, 77 unique mints).

| Trigger | Count |
|---------|------:|
| `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` (F2) | **77** |
| `PUMP_DIRECT_LAUNCH_ANALYZER` | 43 |
| `PUMP_ATTENTION` | 41 |
| `PUMP_ATTENTION_ANALYZER` | 28 |
| `SOCIAL_LEAD_SIGNAL` | 26 |
| `PUMP_ATTENTION_EXIT_SL` | 21 |
| `PUMP_ATTENTION_EXIT_TP` | 10 |
| `SCOPE_SOCIAL_CA_EXACT_ALERT` (F1) | 6 |
| `SCOPE_SOCIAL_ARMED_WATCH_ALERT` (F3) | 1 |

**Substrate:** `social_tweet_working_set` **168** rows; search queue **2187 pending**, **28 failed**, **2 processing** (backlog unchanged in character from evening review).

**Headline vs N=38 review:** F2 cadence held (~every 8–10 min). No new trigger types. Precision judgment unchanged — **structural FP skew** on mainstream/news accounts; operator TP estimate still **~3–4/77** pending full relabel. Spike G2 compact market-intent counterfactual (**97% FP block**) remains the leading remediation signal; production Groq shadow coverage still sparse on sent cohort.

**Ops:** DegenScope `--serve` stopped EOD; TwitterFetcher **default webhook** + **pump_fun launchpad** destinations cleared via API teardown (mirror of `scripts/setup_twitterfetcher_webhook.py`).

