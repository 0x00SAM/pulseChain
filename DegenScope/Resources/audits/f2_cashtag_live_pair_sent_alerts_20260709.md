# F2 Cashtag Live Pair — Sent Alerts Audit

**Generated:** 2026-07-09 13:08:48 UTC  
**Database:** `/home/sam-g/CODING/2025/DegenScope/data/degenscope.db`  
**Trigger:** `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT`  
**Header:** Cashtag live pair — social early entry  
**Sent alerts:** 5  

## Executive summary

| # | Sent at (UTC) | Primary stem | Selected mint (suffix) | Groq persisted | Agreement |
|---|---|---|---|---|---|
| 1 | 2026-07-09T12:36:53.419Z | `ansom` | `…REeGpump` | yes | yes |
| 2 | 2026-07-09T12:38:36.504Z | `portugal` | `…rBFUpump` | missing | — |
| 3 | 2026-07-09T12:56:44.426Z | `trump international` | `…DBNypump` | yes | no |
| 4 | 2026-07-09T12:57:01.389Z | `facebook` | `…NyERpump` | missing | — |
| 5 | 2026-07-09T12:58:35.768Z | `and the` | `…SozYpump` | yes | yes |

### Notes

- Groq shadow is **non-blocking**; alerts may fire before or without a persisted Groq row when Groq returns 429.
- Duplicate `alert_queued` rows for the same mint within 5 minutes are deduped at delivery (`already_sent_within_5m` / `already_sent_hash_match`).
- Review stem quality on alerts 3–5: several primary stems look like phrase-fragment extractions rather than ticker symbols.

---

## Alert 1: `ansom` → `…REeGpump`

### Delivery record

- **Alert ID:** `01kx3e321bf96r94zgy7fntxjc`
- **Mint:** `8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump`
- **Sent at:** `2026-07-09T12:36:53.419Z`
- **Message hash:** `c7d29c750e0885284114f4a86c01d4c00ea5a469ab1f176b0ae65b372749dadf`
- **Destinations:** `{"succeeded": ["global_default", "ops"], "failed": []}`
- **Status:** `sent`

### Latency

- **Source received → delivered:** 2.97s
- **Enqueued → delivered:** 2.93s
- **source_received_at:** `None`
- **alert_enqueued_at:** `2026-07-09T12:36:50.487Z`
- **alert_delivered_at:** `2026-07-09T12:36:53.419Z`
- **alert_queued event_id:** `01kx3e2z5qntxjm762nttr748a`

### Social substrate alert payload

```json
{
  "anchor_text": "make the trenches great again\n\nwonderful cook of the month on $ansem\n\nthank you legend @blknoiz06 https://t.co/vynSroYxsN",
  "chain_id": "solana",
  "header": "Cashtag live pair \u2014 social early entry",
  "matching_tweets": [
    {
      "author_handle": "ProsperityDAO_",
      "match_kind": "cashtag_live_pair",
      "tweet_id": "2075197449895833859",
      "url": "https://x.com/ProsperityDAO_/status/2075197449895833859"
    }
  ],
  "pair_candidates": [
    {
      "mint": "8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump",
      "name": "ansom",
      "pair_score": 157.17,
      "rank": 1,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "meta_knockoff_narrative",
        "meta_mint_membership",
        "live_liquidity"
      ],
      "stem": "ansom",
      "symbol": "ANSOM"
    },
    {
      "mint": "J9mkVvHCjBDC7MNHGBLZBd2LhVrJvHSP6NWBbLvUpump",
      "name": "ansom",
      "pair_score": 156.52,
      "rank": 2,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "meta_knockoff_narrative",
        "meta_mint_membership",
        "live_liquidity"
      ],
      "stem": "ansom",
      "symbol": "ANSOM"
    },
    {
      "mint": "HGGBJQpERkzjF38LNfE7FFdpLit4zpyWszoyyu3jpump",
      "name": "Book of Ansom",
      "pair_score": 111.53,
      "rank": 3,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "meta_knockoff_narrative",
        "live_liquidity"
      ],
      "stem": "ansom",
      "symbol": "ANSOM"
    }
  ],
  "primary_stem": "ansom",
  "stem": "ansom",
  "token_address": "8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

### Matching tweet (working set)

```json
{
  "author_handle": "blknoiz06",
  "author_history_json": null,
  "cas_json": [],
  "cashtags_json": [
    "ANSEM"
  ],
  "conversation_count": 0,
  "created_at": "2026-07-09T12:36:42.343000+00:00",
  "expires_at": "2026-07-09T13:36:43.968399+00:00",
  "favorite_count": 0,
  "is_blue_verified": 0,
  "last_source_event": "new_tweet",
  "name_stems_json": [
    "ansem"
  ],
  "quote_count": 0,
  "quoted_tweet_id": null,
  "reply_count": 0,
  "retweet_count": 0,
  "source_monitor_type": "user_tweets",
  "text_complete": 0,
  "text_trunc": "RT @ProsperityDAO_: make the trenches great again\n\nwonderful cook of the month on $ansem\n\nthank you legend @blknoiz06 https://t.co/vynSroYxsN",
  "tweet_id": "2075197449895833859",
  "updated_at": "2026-07-09T12:36:43.968+00:00"
}
```

### Groq shadow evaluation

- **Evaluation ID:** `01kx3e30mhjwz164k7j1q272d2`
- **Model:** `llama-3.1-8b-instant`
- **Observed at:** `2026-07-09T12:36:51.985Z`
- **Agreement:** `1`
- **Deterministic primary:** `ansom`
- **Groq primary:** `ansom`
- **Groq abstain:** `0`
- **Groq noise class:** `launch`

#### Groq system prompt (production default)

```text
You analyze Twitter/X posts that mention cashtags or ticker-like words but no contract address (CA).
Your task: pick the best normalized **stem** (search token) for a live Solana memecoin the operator should research,
or abstain when the post is macro/news/disclaimer noise.

You receive one JSON user message with tweet text, a deterministic ranker output, and offline market hints.
Do not browse the web. Do not invent mints or URLs. Use only fields in the user JSON.

## Domain vocabulary (read this — do not assume prior knowledge)

**Stem**
: A normalized lowercase search key from the tweet: cashtag without `$`, ALL-CAPS ticker,
  compact phrase (`Meme Rush` → `memerush`), or token name fragment. Examples: `pepe`, `memerush`, `gpt`.

**DexScreener**
: A public website that lists crypto trading pairs, prices, and liquidity. Operators use it to find tokens.

**DexScreener "metas" (meta-narratives)** — IMPORTANT
: On DexScreener, a **meta** is NOT HTML metadata and NOT a blockchain standard.
  It is DexScreener's label for a **curated thematic bucket of trending meme tokens** that share a narrative
  (like a Netflix genre, but for memecoins). Examples: `tiktok` = TikTok viral trend coins,
  `knockoff-legends` = parody clones of famous assets, `meme-hall-of-fame` = iconic meme coins.
  DexScreener publishes ~19 such themes; our offline bundle indexes which token names/symbols belong to each.

**Knockoff Legends pattern**
: When a meme token runs (e.g. `$ANSEM` / "The Black Bull"), clones launch with intentional misspellings
  (`ANSUM`, "the bleck bull", possessive variants like `Ansem's`). These are deliberate knockoffs, not typos.
  Our offline index stores variant stems under `knockoff-legends`. Trust the cashtag stem in the tweet when present;
  use `meta_vocabulary_hints` when the tweet uses a canonical spelling but hints show known knockoff variants.

**meta_vocabulary_hints** (in user JSON)
: Stems from the tweet that matched our offline DexScreener meta index.
  Each hit includes `meta_slug` (theme id), `meta_name` (human label), `symbol`, `name`, `mint`.
  Meaning: "this word is an established narrative meme ticker, not random English."
  Use hits to **increase launch confidence** for that stem. Never treat meta membership as a reason to abstain.

**launchpad_backed_stems** (in user JSON)
: Words we verified via DexScreener search that currently return live Solana meme pairs
  (e.g. `billions`, `stands`, `apple`, `department`, `gpt`).
  These common English words can still be **valid meme tickers**. Do not dismiss them as POS noise.

**strict_macro_stems**
: Blue-chip tickers (`btc`, `eth`, `sol`, …). If the anchor tweet is macro context ($BTC price talk)
  without launch intent, abstain — the parody clone mint is not the signal.

**disclaimer_stems**
: `nfa`, `dyor`, etc. Anchor-only disclaimers are noise; quoted-tweet launch context overrides.

## Stem source priority (highest first)
1. `quoted_cashtag` / `quoted_launch_name` inside a quoted tweet showing a live launch
2. `anchor_cashtag` on the anchor tweet
3. `fuzzy_meta_stem` — tweet word fuzzy-matched to offline meta index (e.g. tweet ``trump`` → index ``tremp``)
4. `phrase` multi-word launch names (`memerush`, `dolandtremp`)
5. `all_caps_ticker` rare long tickers (`BROADCOM`) over short ambiguous ones
6. Function words (`and`, `the`) — never valid stems; abstain if only noise remains

## Abstain rules (`abstain: true`, `noise_class` set accordingly)
- `news`: ALL-CAPS headline with no cashtag and no launch keywords (`launched`, `live`, `mint`, `ca:`)
- `macro`: anchor cashtag is strict macro (`$btc`) with no launch intent
- `disclaimer`: anchor is NFA/DYOR only; no quoted launch
- `abstain`: no cascade-eligible stem after applying rules above

## Launch memes that look like news (do NOT abstain)
- Department of Government Efficiency / DOGE meme tokens (`department`, `departmentof`, `efficiency`, `done`)
- Political-parody **meme** tokens when `meta_vocabulary_hints` or `launchpad_backed_stems` support them
- Quoted tweet shows `$TICKER is live` while anchor is disclaimer

## Output JSON schema (return ONLY this object, no markdown)
{
  "candidates": [{"stem": "string", "score": 0-100, "source": "anchor_cashtag|quoted_cashtag|phrase|all_caps_ticker|..."}],
  "launch_intent": 0.0-1.0,
  "noise_class": "launch|macro|disclaimer|news|abstain",
  "abstain": boolean,
  "reason_codes": ["short_snake_case_strings"]
}
Score higher when: quoted launch context, meta_vocabulary_hints match, launchpad_backed_stems match,
launch keywords present, exact cashtag on anchor. Score lower for macro/disclaimer/news patterns.
```

#### Groq user payload (full JSON input)

```json
{
  "anchor_text": "@ProsperityDAO_: make the trenches great again\n\nwonderful cook of the month on $ansem\n\nthank you legend @blknoiz06 x.com/ProsperityDAO_\u2026",
  "deterministic_f2_result": {
    "alert_eligible": true,
    "pair_candidates": [
      {
        "mint": "8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump",
        "name": "ansom",
        "pair_score": 157.17,
        "rank": 1,
        "stem": "ansom",
        "symbol": "ANSOM"
      },
      {
        "mint": "J9mkVvHCjBDC7MNHGBLZBd2LhVrJvHSP6NWBbLvUpump",
        "name": "ansom",
        "pair_score": 156.52,
        "rank": 2,
        "stem": "ansom",
        "symbol": "ANSOM"
      },
      {
        "mint": "HGGBJQpERkzjF38LNfE7FFdpLit4zpyWszoyyu3jpump",
        "name": "Book of Ansom",
        "pair_score": 111.53,
        "rank": 3,
        "stem": "ansom",
        "symbol": "ANSOM"
      }
    ],
    "primary_stem": "ansom",
    "selected_mint": "8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump"
  },
  "deterministic_ranking": {
    "abstain": false,
    "abstain_reason_codes": [],
    "primary_stem": "ansom",
    "top_candidates": [
      {
        "reason_codes": [
          "fuzzy_meta_stem",
          "fuzzy_meta_stem",
          "fuzzy_from_ansem",
          "fuzzy_edit_distance_1",
          "meta_vocabulary_match",
          "meta_knockoff_narrative"
        ],
        "score": 132.0,
        "source": "fuzzy_meta_stem",
        "stem": "ansom"
      },
      {
        "reason_codes": [
          "anchor_cashtag"
        ],
        "score": 100.0,
        "source": "anchor_cashtag",
        "stem": "ansem"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "again wonderful"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "again wonderful cook"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "againwonderful"
      }
    ]
  },
  "favorite_count": 0,
  "field_glossary": {
    "anchor_text": "Main tweet body",
    "deterministic_ranking": "Production Python ranker output \u2014 use as strong prior, you may disagree only with explicit reason_codes",
    "meta_vocabulary_hints": "Tweet stems matching DexScreener meta-narrative index (thematic meme buckets \u2014 boosts launch confidence)",
    "prior_hints.launchpad_backed_stems_sample": "Words verified as live Solana meme ticker names on DexScreener",
    "prior_hints.strict_macro_stems": "Blue-chip tickers; abstain on macro price talk without launch intent",
    "quoted_text": "Embedded quoted tweet (often holds the real launch signal)"
  },
  "meta_vocabulary_hints": [
    {
      "matched_stem": "cook",
      "meta_name": "Slang",
      "meta_slug": "slang",
      "mint": "G8Vy25NzjRmuQtnN35xF7j3X2Z1TrV39XijZu8Mg4w8n",
      "name": "Let Him Cook",
      "symbol": "COOK"
    },
    {
      "fuzzy_edit_distance": 1,
      "fuzzy_query_stem": "ansem",
      "fuzzy_score_ratio": 80.0,
      "matched_stem": "ansom",
      "meta_name": "Knockoff Legends",
      "meta_slug": "knockoff-legends",
      "mint": "8RzLtzrucoKMoYAFUtfu6Tcg7LZSAGar78VWREeGpump",
      "name": "ansom",
      "symbol": "ANSOM"
    },
    {
      "fuzzy_edit_distance": 1,
      "fuzzy_query_stem": "ansem",
      "fuzzy_score_ratio": 80.0,
      "matched_stem": "ansom",
      "meta_name": "Knockoff Legends",
      "meta_slug": "knockoff-legends",
      "mint": "J9mkVvHCjBDC7MNHGBLZBd2LhVrJvHSP6NWBbLvUpump",
      "name": "ansom",
      "symbol": "ANSOM"
    }
  ],
  "prior_hints": {
    "disclaimer_stems": [
      "dyor",
      "financialadvice",
      "imho",
      "imo",
      "nfa",
      "notfinancialadvice"
    ],
    "launchpad_backed_stems_sample": [
      "apple",
      "army",
      "bank",
      "base",
      "best",
      "billions",
      "bitcoin",
      "btc",
      "build",
      "ceo",
      "chips",
      "cia",
      "close",
      "commission",
      "community",
      "day",
      "department of gov",
      "department of government efficiency",
      "departmentof",
      "discover",
      "dna",
      "eu",
      "fast",
      "fbi",
      "fed",
      "fifa",
      "full",
      "gpt",
      "greenland",
      "high",
      "ice",
      "imf",
      "increase",
      "interesting",
      "long",
      "market",
      "meme rush",
      "moving",
      "nato",
      "one"
    ],
    "policy_note": "meta_vocabulary_hints and launchpad_backed_stems are BOOST-ONLY \u2014 never abstain solely because a word appears in these lists",
    "strict_macro_stems": [
      "btc",
      "eth",
      "sol",
      "bitcoin",
      "ethereum",
      "solana",
      "usdt",
      "usdc",
      "xrp",
      "bnb"
    ]
  },
  "quoted_text": null,
  "task": "Pick the best memecoin stem from tweet text for operator research, or abstain on macro/news/disclaimer noise.",
  "tweet_id": "2075197449895833859"
}
```

#### Groq raw response

```json
{
  "abstain": false,
  "candidates": [
    {
      "score": 132.0,
      "source": "fuzzy_meta_stem",
      "stem": "ansom"
    }
  ],
  "launch_intent": 1.0,
  "noise_class": "launch",
  "reason_codes": []
}
```

#### Deterministic vs Groq comparison

```json
{
  "agreement": true,
  "deterministic_abstain": false,
  "deterministic_primary": "ansom",
  "groq_abstain": false,
  "groq_noise_class": "launch",
  "groq_primary": "ansom"
}
```

### alert_sent event payload

```json
{
  "chain_id": "solana",
  "destinations": [
    "global_default",
    "ops"
  ],
  "message_hash": "c7d29c750e0885284114f4a86c01d4c00ea5a469ab1f176b0ae65b372749dadf",
  "route_family": "social_substrate",
  "route_platform": "scopedex",
  "sent_at": "2026-07-09T12:36:53.420091+00:00",
  "status": "sent",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

## Alert 2: `portugal` → `…rBFUpump`

### Delivery record

- **Alert ID:** `01kx3e66prmb07p1tgc7g9tr9b`
- **Mint:** `Se2HT3A2WTqdpAeBy6wwuYMtoqmodGC7eLxrBFUpump`
- **Sent at:** `2026-07-09T12:38:36.504Z`
- **Message hash:** `37d5346f19ff36baa3fd43c5eb7400e74b7c3af2cff0fbb656494f5513f92de8`
- **Destinations:** `{"succeeded": ["global_default", "ops"], "failed": []}`
- **Status:** `sent`

### Latency

- **Source received → delivered:** 4.21s
- **Enqueued → delivered:** 4.20s
- **source_received_at:** `None`
- **alert_enqueued_at:** `2026-07-09T12:38:32.307Z`
- **alert_delivered_at:** `2026-07-09T12:38:36.504Z`
- **alert_queued event_id:** `01kx3e62kkq846e6q7t1e2mkbv`

### Social substrate alert payload

```json
{
  "anchor_text": "\ud83d\udea8MANTLE SWITCHES $2.5B SUPER PORTAL FROM LAYERZERO TO CHAINLINK CCIP FOR BETTER SECURITY!\n\nMantle is migrating its massive Super Portal, co-built with Bybit, from LayerZero to Chainlink\u2019s Cross-Chain Interoperability Protocol, citing stronger security.\n\nThe move runs July 9-15 https://t.co/cwKlgjyo5J",
  "chain_id": "solana",
  "header": "Cashtag live pair \u2014 social early entry",
  "matching_tweets": [
    {
      "author_handle": "crypto_banter",
      "match_kind": "cashtag_live_pair",
      "tweet_id": "2075197891509981323",
      "url": "https://x.com/crypto_banter/status/2075197891509981323"
    }
  ],
  "pair_candidates": [
    {
      "mint": "Se2HT3A2WTqdpAeBy6wwuYMtoqmodGC7eLxrBFUpump",
      "name": "Portugal",
      "pair_score": 143.92,
      "rank": 1,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "meta_mint_membership",
        "live_liquidity"
      ],
      "stem": "portugal",
      "symbol": "PORTUGAL"
    },
    {
      "mint": "EvEoSjZjJZQUfvDAZbVA1HnWPQw3487UNSRCBbAepump",
      "name": "Portugal Sempre",
      "pair_score": 118.45,
      "rank": 2,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "fresh_pair_24h"
      ],
      "stem": "portugal",
      "symbol": "Portugal"
    },
    {
      "mint": "FEvPDmxm3M4jfButgfHS6ydcb14QCrWj7GKR9Gu8pump",
      "name": "Portugal Sempre",
      "pair_score": 118.45,
      "rank": 3,
      "reason_codes": [
        "exact_symbol_match",
        "meta_vocabulary_match",
        "fresh_pair_24h"
      ],
      "stem": "portugal",
      "symbol": "PORTUGAL"
    }
  ],
  "primary_stem": "portugal",
  "stem": "portugal",
  "token_address": "Se2HT3A2WTqdpAeBy6wwuYMtoqmodGC7eLxrBFUpump",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

### Matching tweet (working set)

```json
{
  "author_handle": "crypto_banter",
  "author_history_json": null,
  "cas_json": [],
  "cashtags_json": [],
  "conversation_count": 0,
  "created_at": "2026-07-09T12:38:27+00:00",
  "expires_at": "2026-07-09T13:38:32.781812+00:00",
  "favorite_count": 0,
  "is_blue_verified": 1,
  "last_source_event": "tweet_detected",
  "name_stems_json": [
    "better",
    "ccip",
    "chainlink",
    "for",
    "from",
    "layerzero",
    "mantle",
    "portal",
    "security",
    "super",
    "switches"
  ],
  "quote_count": 0,
  "quoted_tweet_id": null,
  "reply_count": 0,
  "retweet_count": 0,
  "source_monitor_type": "user_tweets",
  "text_complete": 1,
  "text_trunc": "\ud83d\udea8MANTLE SWITCHES $2.5B SUPER PORTAL FROM LAYERZERO TO CHAINLINK CCIP FOR BETTER SECURITY!\n\nMantle is migrating its massive Super Portal, co-built with Bybit, from LayerZero to Chainlink\u2019s Cross-Chain Interoperability Protocol, citing stronger security.\n\nThe move runs July 9-15 https://t.co/cwKlgjyo5J",
  "tweet_id": "2075197891509981323",
  "updated_at": "2026-07-09T12:38:32.782+00:00"
}
```

### Groq shadow evaluation

_No persisted Groq evaluation for this tweet (likely 429 rate-limit or shadow fired after alert path)._

### alert_sent event payload

```json
{
  "chain_id": "solana",
  "destinations": [
    "global_default",
    "ops"
  ],
  "message_hash": "37d5346f19ff36baa3fd43c5eb7400e74b7c3af2cff0fbb656494f5513f92de8",
  "route_family": "social_substrate",
  "route_platform": "scopedex",
  "sent_at": "2026-07-09T12:38:36.505175+00:00",
  "status": "sent",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

## Alert 3: `trump international` → `…DBNypump`

### Delivery record

- **Alert ID:** `01kx3f7d4ayt5m9xprzfrd93m1`
- **Mint:** `7mLBXkdoHNAozK9u8XjcsFzmR4DMX267dPLDDBNypump`
- **Sent at:** `2026-07-09T12:56:44.426Z`
- **Message hash:** `34bd239a97a4c22aac55e3e25522082a8b8574c77bf9b49cab359b111a6423a1`
- **Destinations:** `{"succeeded": ["global_default", "ops"], "failed": []}`
- **Status:** `sent`

### Latency

- **Source received → delivered:** 3.48s
- **Enqueued → delivered:** 2.86s
- **source_received_at:** `None`
- **alert_enqueued_at:** `2026-07-09T12:56:41.563Z`
- **alert_delivered_at:** `2026-07-09T12:56:44.426Z`
- **alert_queued event_id:** `01kx3f7aatnq11vxnmx8hnwv3k`

### Social substrate alert payload

```json
{
  "anchor_text": "Looking for an excuse to go to Palm Beach so I can fly into President Donald J. Trump International Airport",
  "chain_id": "solana",
  "header": "Cashtag live pair \u2014 social early entry",
  "matching_tweets": [
    {
      "author_handle": "alx",
      "match_kind": "cashtag_live_pair",
      "tweet_id": "2075202397983400260",
      "url": "https://x.com/alx/status/2075202397983400260"
    }
  ],
  "pair_candidates": [
    {
      "mint": "7mLBXkdoHNAozK9u8XjcsFzmR4DMX267dPLDDBNypump",
      "name": "Donald J Trump International Air",
      "pair_score": 41.57,
      "rank": 1,
      "reason_codes": [
        "partial_name_match",
        "live_liquidity"
      ],
      "stem": "trump international",
      "symbol": "DJTRUMPAIR"
    },
    {
      "mint": "7WbzvP5smPXkHuAmpKefsh6QX1H2oZGYz2QEaBfPpump",
      "name": "Trump International Airport",
      "pair_score": 41.26,
      "rank": 2,
      "reason_codes": [
        "partial_name_match"
      ],
      "stem": "trump international",
      "symbol": "DJT"
    },
    {
      "mint": "CE16KUuAYTCw7ZEkkUykkSsH25ycDprS9X1xh6YUpump",
      "name": "Trump International Airport",
      "pair_score": 41.26,
      "rank": 3,
      "reason_codes": [
        "partial_name_match"
      ],
      "stem": "trump international",
      "symbol": "TIA"
    }
  ],
  "primary_stem": "trump international",
  "stem": "trump international",
  "token_address": "7mLBXkdoHNAozK9u8XjcsFzmR4DMX267dPLDDBNypump",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

### Matching tweet (working set)

```json
{
  "author_handle": "alx",
  "author_history_json": null,
  "cas_json": [],
  "cashtags_json": [],
  "conversation_count": 0,
  "created_at": "2026-07-09T12:56:21+00:00",
  "expires_at": "2026-07-09T13:56:34.019736+00:00",
  "favorite_count": 0,
  "is_blue_verified": 1,
  "last_source_event": "new_tweet",
  "name_stems_json": [
    "airport",
    "donald",
    "eric",
    "international",
    "president",
    "trump"
  ],
  "quote_count": 0,
  "quoted_tweet_id": "2075187539720163388",
  "reply_count": 0,
  "retweet_count": 0,
  "source_monitor_type": "user_tweets",
  "text_complete": 1,
  "text_trunc": "Looking for an excuse to go to Palm Beach so I can fly into President Donald J. Trump International Airport",
  "tweet_id": "2075202397983400260",
  "updated_at": "2026-07-09T12:56:35.394+00:00"
}
```

### Groq shadow evaluation

- **Evaluation ID:** `01kx3f7bqb2kr8zx51e5nq02cx`
- **Model:** `llama-3.1-8b-instant`
- **Observed at:** `2026-07-09T12:56:42.987Z`
- **Agreement:** `0`
- **Deterministic primary:** `palmbeach`
- **Groq primary:** `trumpinternational`
- **Groq abstain:** `0`
- **Groq noise class:** `launch`

#### Groq system prompt (production default)

```text
You analyze Twitter/X posts that mention cashtags or ticker-like words but no contract address (CA).
Your task: pick the best normalized **stem** (search token) for a live Solana memecoin the operator should research,
or abstain when the post is macro/news/disclaimer noise.

You receive one JSON user message with tweet text, a deterministic ranker output, and offline market hints.
Do not browse the web. Do not invent mints or URLs. Use only fields in the user JSON.

## Domain vocabulary (read this — do not assume prior knowledge)

**Stem**
: A normalized lowercase search key from the tweet: cashtag without `$`, ALL-CAPS ticker,
  compact phrase (`Meme Rush` → `memerush`), or token name fragment. Examples: `pepe`, `memerush`, `gpt`.

**DexScreener**
: A public website that lists crypto trading pairs, prices, and liquidity. Operators use it to find tokens.

**DexScreener "metas" (meta-narratives)** — IMPORTANT
: On DexScreener, a **meta** is NOT HTML metadata and NOT a blockchain standard.
  It is DexScreener's label for a **curated thematic bucket of trending meme tokens** that share a narrative
  (like a Netflix genre, but for memecoins). Examples: `tiktok` = TikTok viral trend coins,
  `knockoff-legends` = parody clones of famous assets, `meme-hall-of-fame` = iconic meme coins.
  DexScreener publishes ~19 such themes; our offline bundle indexes which token names/symbols belong to each.

**Knockoff Legends pattern**
: When a meme token runs (e.g. `$ANSEM` / "The Black Bull"), clones launch with intentional misspellings
  (`ANSUM`, "the bleck bull", possessive variants like `Ansem's`). These are deliberate knockoffs, not typos.
  Our offline index stores variant stems under `knockoff-legends`. Trust the cashtag stem in the tweet when present;
  use `meta_vocabulary_hints` when the tweet uses a canonical spelling but hints show known knockoff variants.

**meta_vocabulary_hints** (in user JSON)
: Stems from the tweet that matched our offline DexScreener meta index.
  Each hit includes `meta_slug` (theme id), `meta_name` (human label), `symbol`, `name`, `mint`.
  Meaning: "this word is an established narrative meme ticker, not random English."
  Use hits to **increase launch confidence** for that stem. Never treat meta membership as a reason to abstain.

**launchpad_backed_stems** (in user JSON)
: Words we verified via DexScreener search that currently return live Solana meme pairs
  (e.g. `billions`, `stands`, `apple`, `department`, `gpt`).
  These common English words can still be **valid meme tickers**. Do not dismiss them as POS noise.

**strict_macro_stems**
: Blue-chip tickers (`btc`, `eth`, `sol`, …). If the anchor tweet is macro context ($BTC price talk)
  without launch intent, abstain — the parody clone mint is not the signal.

**disclaimer_stems**
: `nfa`, `dyor`, etc. Anchor-only disclaimers are noise; quoted-tweet launch context overrides.

## Stem source priority (highest first)
1. `quoted_cashtag` / `quoted_launch_name` inside a quoted tweet showing a live launch
2. `anchor_cashtag` on the anchor tweet
3. `fuzzy_meta_stem` — tweet word fuzzy-matched to offline meta index (e.g. tweet ``trump`` → index ``tremp``)
4. `phrase` multi-word launch names (`memerush`, `dolandtremp`)
5. `all_caps_ticker` rare long tickers (`BROADCOM`) over short ambiguous ones
6. Function words (`and`, `the`) — never valid stems; abstain if only noise remains

## Abstain rules (`abstain: true`, `noise_class` set accordingly)
- `news`: ALL-CAPS headline with no cashtag and no launch keywords (`launched`, `live`, `mint`, `ca:`)
- `macro`: anchor cashtag is strict macro (`$btc`) with no launch intent
- `disclaimer`: anchor is NFA/DYOR only; no quoted launch
- `abstain`: no cascade-eligible stem after applying rules above

## Launch memes that look like news (do NOT abstain)
- Department of Government Efficiency / DOGE meme tokens (`department`, `departmentof`, `efficiency`, `done`)
- Political-parody **meme** tokens when `meta_vocabulary_hints` or `launchpad_backed_stems` support them
- Quoted tweet shows `$TICKER is live` while anchor is disclaimer

## Output JSON schema (return ONLY this object, no markdown)
{
  "candidates": [{"stem": "string", "score": 0-100, "source": "anchor_cashtag|quoted_cashtag|phrase|all_caps_ticker|..."}],
  "launch_intent": 0.0-1.0,
  "noise_class": "launch|macro|disclaimer|news|abstain",
  "abstain": boolean,
  "reason_codes": ["short_snake_case_strings"]
}
Score higher when: quoted launch context, meta_vocabulary_hints match, launchpad_backed_stems match,
launch keywords present, exact cashtag on anchor. Score lower for macro/disclaimer/news patterns.
```

#### Groq user payload (full JSON input)

```json
{
  "anchor_text": "Looking for an excuse to go to Palm Beach so I can fly into President Donald J. Trump International Airport",
  "deterministic_f2_result": {
    "alert_eligible": true,
    "pair_candidates": [
      {
        "mint": "7mLBXkdoHNAozK9u8XjcsFzmR4DMX267dPLDDBNypump",
        "name": "Donald J Trump International Air",
        "pair_score": 41.57,
        "rank": 1,
        "stem": "trump international",
        "symbol": "DJTRUMPAIR"
      },
      {
        "mint": "7WbzvP5smPXkHuAmpKefsh6QX1H2oZGYz2QEaBfPpump",
        "name": "Trump International Airport",
        "pair_score": 41.26,
        "rank": 2,
        "stem": "trump international",
        "symbol": "DJT"
      },
      {
        "mint": "CE16KUuAYTCw7ZEkkUykkSsH25ycDprS9X1xh6YUpump",
        "name": "Trump International Airport",
        "pair_score": 41.26,
        "rank": 3,
        "stem": "trump international",
        "symbol": "TIA"
      }
    ],
    "primary_stem": "trump international",
    "selected_mint": "7mLBXkdoHNAozK9u8XjcsFzmR4DMX267dPLDDBNypump"
  },
  "deterministic_ranking": {
    "abstain": false,
    "abstain_reason_codes": [],
    "primary_stem": "palmbeach",
    "top_candidates": [
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "palmbeach"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "presidentdonald"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "trump international"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "trumpinternational"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "trumpinternationalairport"
      }
    ]
  },
  "favorite_count": 0,
  "field_glossary": {
    "anchor_text": "Main tweet body",
    "deterministic_ranking": "Production Python ranker output \u2014 use as strong prior, you may disagree only with explicit reason_codes",
    "meta_vocabulary_hints": "Tweet stems matching DexScreener meta-narrative index (thematic meme buckets \u2014 boosts launch confidence)",
    "prior_hints.launchpad_backed_stems_sample": "Words verified as live Solana meme ticker names on DexScreener",
    "prior_hints.strict_macro_stems": "Blue-chip tickers; abstain on macro price talk without launch intent",
    "quoted_text": "Embedded quoted tweet (often holds the real launch signal)"
  },
  "meta_vocabulary_hints": [
    {
      "matched_stem": "trump",
      "meta_name": "Celebrity",
      "meta_slug": "celebrity",
      "mint": "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
      "name": "OFFICIAL TRUMP",
      "symbol": "TRUMP"
    },
    {
      "matched_stem": "trump",
      "meta_name": "Trump",
      "meta_slug": "trump",
      "mint": "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN",
      "name": "OFFICIAL TRUMP",
      "symbol": "TRUMP"
    }
  ],
  "prior_hints": {
    "disclaimer_stems": [
      "dyor",
      "financialadvice",
      "imho",
      "imo",
      "nfa",
      "notfinancialadvice"
    ],
    "launchpad_backed_stems_sample": [
      "apple",
      "army",
      "bank",
      "base",
      "best",
      "billions",
      "bitcoin",
      "btc",
      "build",
      "ceo",
      "chips",
      "cia",
      "close",
      "commission",
      "community",
      "day",
      "department of gov",
      "department of government efficiency",
      "departmentof",
      "discover",
      "dna",
      "eu",
      "fast",
      "fbi",
      "fed",
      "fifa",
      "full",
      "gpt",
      "greenland",
      "high",
      "ice",
      "imf",
      "increase",
      "interesting",
      "long",
      "market",
      "meme rush",
      "moving",
      "nato",
      "one"
    ],
    "policy_note": "meta_vocabulary_hints and launchpad_backed_stems are BOOST-ONLY \u2014 never abstain solely because a word appears in these lists",
    "strict_macro_stems": [
      "btc",
      "eth",
      "sol",
      "bitcoin",
      "ethereum",
      "solana",
      "usdt",
      "usdc",
      "xrp",
      "bnb"
    ]
  },
  "quoted_text": null,
  "task": "Pick the best memecoin stem from tweet text for operator research, or abstain on macro/news/disclaimer noise.",
  "tweet_id": "2075202397983400260"
}
```

#### Groq raw response

```json
{
  "abstain": false,
  "candidates": [
    {
      "score": 100,
      "source": "quoted_cashtag",
      "stem": "trumpinternational"
    }
  ],
  "launch_intent": 1.0,
  "noise_class": "launch",
  "reason_codes": []
}
```

#### Deterministic vs Groq comparison

```json
{
  "agreement": false,
  "deterministic_abstain": false,
  "deterministic_primary": "palmbeach",
  "groq_abstain": false,
  "groq_noise_class": "launch",
  "groq_primary": "trumpinternational"
}
```

### alert_sent event payload

```json
{
  "chain_id": "solana",
  "destinations": [
    "global_default",
    "ops"
  ],
  "message_hash": "34bd239a97a4c22aac55e3e25522082a8b8574c77bf9b49cab359b111a6423a1",
  "route_family": "social_substrate",
  "route_platform": "scopedex",
  "sent_at": "2026-07-09T12:56:44.782149+00:00",
  "status": "sent",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

## Alert 4: `facebook` → `…NyERpump`

### Delivery record

- **Alert ID:** `01kx3f7xpd0924fc0kbg9a22pf`
- **Mint:** `2ACUzwZ7GjV2bg3x17WC8stxZ6henGWsc9KpNyERpump`
- **Sent at:** `2026-07-09T12:57:01.389Z`
- **Message hash:** `e36ec86bd0aebe0b449edaa9ccdf0468450dc9888a3b301f0d9fa1328688bf85`
- **Destinations:** `{"succeeded": ["global_default", "ops"], "failed": []}`
- **Status:** `sent`

### Latency

- **Source received → delivered:** 4.06s
- **Enqueued → delivered:** 4.06s
- **source_received_at:** `None`
- **alert_enqueued_at:** `2026-07-09T12:56:57.333Z`
- **alert_delivered_at:** `2026-07-09T12:57:01.389Z`
- **alert_queued event_id:** `01kx3f7sqnpjsa1d7hv0z33zxf`

### Social substrate alert payload

```json
{
  "anchor_text": "Boy, 17, argued with mother over FACEBOOK posts she made about him before he allegedly killed her and tried to kill his father, neighbor says https://t.co/rdthDl8FdR",
  "chain_id": "solana",
  "header": "Cashtag live pair \u2014 social early entry",
  "matching_tweets": [
    {
      "author_handle": "DailyMail",
      "match_kind": "cashtag_live_pair",
      "tweet_id": "2075202535065780389",
      "url": "https://x.com/DailyMail/status/2075202535065780389"
    }
  ],
  "pair_candidates": [
    {
      "mint": "2ACUzwZ7GjV2bg3x17WC8stxZ6henGWsc9KpNyERpump",
      "name": "Facebook Coin",
      "pair_score": 66.25,
      "rank": 1,
      "reason_codes": [
        "exact_symbol_match"
      ],
      "stem": "facebook",
      "symbol": "Facebook"
    },
    {
      "mint": "DgXGX43arDAdW3rTrPAvBHFHp78RRGkV8Pw2HkBapump",
      "name": "Facebook Coin",
      "pair_score": 61.25,
      "rank": 2,
      "reason_codes": [
        "partial_name_match",
        "fresh_pair_24h"
      ],
      "stem": "facebook",
      "symbol": "FB"
    },
    {
      "mint": "EmRbZZH2Fv2XAUA74ULyJQhPcirqUMUQPYyX6vU9pump",
      "name": "Facebook Coin",
      "pair_score": 61.25,
      "rank": 3,
      "reason_codes": [
        "partial_name_match",
        "fresh_pair_24h"
      ],
      "stem": "facebook",
      "symbol": "FB"
    }
  ],
  "primary_stem": "facebook",
  "stem": "facebook",
  "token_address": "2ACUzwZ7GjV2bg3x17WC8stxZ6henGWsc9KpNyERpump",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

### Matching tweet (working set)

```json
{
  "author_handle": "DailyMail",
  "author_history_json": null,
  "cas_json": [],
  "cashtags_json": [],
  "conversation_count": 0,
  "created_at": "2026-07-09T12:56:54+00:00",
  "expires_at": "2026-07-09T13:56:57.865325+00:00",
  "favorite_count": 0,
  "is_blue_verified": 1,
  "last_source_event": "tweet_detected",
  "name_stems_json": [
    "facebook"
  ],
  "quote_count": 0,
  "quoted_tweet_id": null,
  "reply_count": 0,
  "retweet_count": 0,
  "source_monitor_type": "user_tweets",
  "text_complete": 1,
  "text_trunc": "Boy, 17, argued with mother over FACEBOOK posts she made about him before he allegedly killed her and tried to kill his father, neighbor says https://t.co/rdthDl8FdR",
  "tweet_id": "2075202535065780389",
  "updated_at": "2026-07-09T12:56:57.866+00:00"
}
```

### Groq shadow evaluation

_No persisted Groq evaluation for this tweet (likely 429 rate-limit or shadow fired after alert path)._

### alert_sent event payload

```json
{
  "chain_id": "solana",
  "destinations": [
    "global_default",
    "ops"
  ],
  "message_hash": "e36ec86bd0aebe0b449edaa9ccdf0468450dc9888a3b301f0d9fa1328688bf85",
  "route_family": "social_substrate",
  "route_platform": "scopedex",
  "sent_at": "2026-07-09T12:57:01.390788+00:00",
  "status": "sent",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

## Alert 5: `and the` → `…SozYpump`

### Delivery record

- **Alert ID:** `01kx3fasvrjfhwy2y3qyrt9vx8`
- **Mint:** `EpVHyKK8oxcLmp2C2NhAos1oDxgBNriw3wSLSozYpump`
- **Sent at:** `2026-07-09T12:58:35.768Z`
- **Message hash:** `2932a52aae990122f4578f977e5545facd5b1d24a39109085e244b7f8c328709`
- **Destinations:** `{"succeeded": ["global_default", "ops"], "failed": []}`
- **Status:** `sent`

### Latency

- **Source received → delivered:** 2.03s
- **Enqueued → delivered:** 1.22s
- **source_received_at:** `None`
- **alert_enqueued_at:** `2026-07-09T12:58:34.544Z`
- **alert_delivered_at:** `2026-07-09T12:58:35.768Z`
- **alert_queued event_id:** `01kx3farngxp3cqt5p9rr0c2g2`

### Social substrate alert payload

```json
{
  "anchor_text": "&gt; On Otherside, we've been continuing to live-operate the platform while build long term goals like Otherdeeds and the Resource Game, formats that begin to roll out later this year.\n\nLATER THIS YEAR.\n\n\uff2c\uff21\uff34\uff25\uff32 \uff34\uff28\uff29\uff33 \uff39\uff25\uff21\uff32 https://t.co/AIQcF5QeSN",
  "chain_id": "solana",
  "header": "Cashtag live pair \u2014 social early entry",
  "matching_tweets": [
    {
      "author_handle": "imjameshall",
      "match_kind": "cashtag_live_pair",
      "tweet_id": "2075202880206770515",
      "url": "https://x.com/imjameshall/status/2075202880206770515"
    }
  ],
  "pair_candidates": [
    {
      "mint": "EpVHyKK8oxcLmp2C2NhAos1oDxgBNriw3wSLSozYpump",
      "name": "Grand Theft Auto VI",
      "pair_score": 51.47,
      "rank": 1,
      "reason_codes": [
        "partial_name_match",
        "live_liquidity"
      ],
      "stem": "and the",
      "symbol": "GTAVI"
    },
    {
      "mint": "6rq1xS3xV2ufM8Rw9TBJpYfMniCem3Hf8ViByBS2pump",
      "name": "GrandTheftJason",
      "pair_score": 42.64,
      "rank": 2,
      "reason_codes": [
        "partial_name_match",
        "live_liquidity"
      ],
      "stem": "andthe",
      "symbol": "Jason"
    }
  ],
  "primary_stem": "and the",
  "stem": "and the",
  "token_address": "EpVHyKK8oxcLmp2C2NhAos1oDxgBNriw3wSLSozYpump",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

### Matching tweet (working set)

```json
{
  "author_handle": "imjameshall",
  "author_history_json": null,
  "cas_json": [],
  "cashtags_json": [],
  "conversation_count": 0,
  "created_at": "2026-07-09T12:58:16.810000+00:00",
  "expires_at": "2026-07-09T13:58:28.109327+00:00",
  "favorite_count": 0,
  "is_blue_verified": 0,
  "last_source_event": "tweet_detected",
  "name_stems_json": [
    "later",
    "this",
    "year"
  ],
  "quote_count": 0,
  "quoted_tweet_id": null,
  "reply_count": 0,
  "retweet_count": 0,
  "source_monitor_type": "user_tweets",
  "text_complete": 0,
  "text_trunc": "@imjameshall: > On Otherside, we've been continuing to live-operate the platform while build long term goals like Otherdeeds and the Resource Game, formats that begin to roll out later this year.\n\nLATER THIS YEAR.\n\n\uff2c\uff21\uff34\uff25\uff32 \uff34\uff28\uff29\uff33 \uff39\uff25\uff21\uff32 x.com/imjameshall/st\u2026",
  "tweet_id": "2075202880206770515",
  "updated_at": "2026-07-09T12:58:28.109+00:00"
}
```

### Groq shadow evaluation

- **Evaluation ID:** `01kx3fasdwemy6p3cvng3mtcp4`
- **Model:** `llama-3.1-8b-instant`
- **Observed at:** `2026-07-09T12:58:35.324Z`
- **Agreement:** `1`
- **Deterministic primary:** `bear`
- **Groq primary:** `bear`
- **Groq abstain:** `0`
- **Groq noise class:** `launch`

#### Groq system prompt (production default)

```text
You analyze Twitter/X posts that mention cashtags or ticker-like words but no contract address (CA).
Your task: pick the best normalized **stem** (search token) for a live Solana memecoin the operator should research,
or abstain when the post is macro/news/disclaimer noise.

You receive one JSON user message with tweet text, a deterministic ranker output, and offline market hints.
Do not browse the web. Do not invent mints or URLs. Use only fields in the user JSON.

## Domain vocabulary (read this — do not assume prior knowledge)

**Stem**
: A normalized lowercase search key from the tweet: cashtag without `$`, ALL-CAPS ticker,
  compact phrase (`Meme Rush` → `memerush`), or token name fragment. Examples: `pepe`, `memerush`, `gpt`.

**DexScreener**
: A public website that lists crypto trading pairs, prices, and liquidity. Operators use it to find tokens.

**DexScreener "metas" (meta-narratives)** — IMPORTANT
: On DexScreener, a **meta** is NOT HTML metadata and NOT a blockchain standard.
  It is DexScreener's label for a **curated thematic bucket of trending meme tokens** that share a narrative
  (like a Netflix genre, but for memecoins). Examples: `tiktok` = TikTok viral trend coins,
  `knockoff-legends` = parody clones of famous assets, `meme-hall-of-fame` = iconic meme coins.
  DexScreener publishes ~19 such themes; our offline bundle indexes which token names/symbols belong to each.

**Knockoff Legends pattern**
: When a meme token runs (e.g. `$ANSEM` / "The Black Bull"), clones launch with intentional misspellings
  (`ANSUM`, "the bleck bull", possessive variants like `Ansem's`). These are deliberate knockoffs, not typos.
  Our offline index stores variant stems under `knockoff-legends`. Trust the cashtag stem in the tweet when present;
  use `meta_vocabulary_hints` when the tweet uses a canonical spelling but hints show known knockoff variants.

**meta_vocabulary_hints** (in user JSON)
: Stems from the tweet that matched our offline DexScreener meta index.
  Each hit includes `meta_slug` (theme id), `meta_name` (human label), `symbol`, `name`, `mint`.
  Meaning: "this word is an established narrative meme ticker, not random English."
  Use hits to **increase launch confidence** for that stem. Never treat meta membership as a reason to abstain.

**launchpad_backed_stems** (in user JSON)
: Words we verified via DexScreener search that currently return live Solana meme pairs
  (e.g. `billions`, `stands`, `apple`, `department`, `gpt`).
  These common English words can still be **valid meme tickers**. Do not dismiss them as POS noise.

**strict_macro_stems**
: Blue-chip tickers (`btc`, `eth`, `sol`, …). If the anchor tweet is macro context ($BTC price talk)
  without launch intent, abstain — the parody clone mint is not the signal.

**disclaimer_stems**
: `nfa`, `dyor`, etc. Anchor-only disclaimers are noise; quoted-tweet launch context overrides.

## Stem source priority (highest first)
1. `quoted_cashtag` / `quoted_launch_name` inside a quoted tweet showing a live launch
2. `anchor_cashtag` on the anchor tweet
3. `fuzzy_meta_stem` — tweet word fuzzy-matched to offline meta index (e.g. tweet ``trump`` → index ``tremp``)
4. `phrase` multi-word launch names (`memerush`, `dolandtremp`)
5. `all_caps_ticker` rare long tickers (`BROADCOM`) over short ambiguous ones
6. Function words (`and`, `the`) — never valid stems; abstain if only noise remains

## Abstain rules (`abstain: true`, `noise_class` set accordingly)
- `news`: ALL-CAPS headline with no cashtag and no launch keywords (`launched`, `live`, `mint`, `ca:`)
- `macro`: anchor cashtag is strict macro (`$btc`) with no launch intent
- `disclaimer`: anchor is NFA/DYOR only; no quoted launch
- `abstain`: no cascade-eligible stem after applying rules above

## Launch memes that look like news (do NOT abstain)
- Department of Government Efficiency / DOGE meme tokens (`department`, `departmentof`, `efficiency`, `done`)
- Political-parody **meme** tokens when `meta_vocabulary_hints` or `launchpad_backed_stems` support them
- Quoted tweet shows `$TICKER is live` while anchor is disclaimer

## Output JSON schema (return ONLY this object, no markdown)
{
  "candidates": [{"stem": "string", "score": 0-100, "source": "anchor_cashtag|quoted_cashtag|phrase|all_caps_ticker|..."}],
  "launch_intent": 0.0-1.0,
  "noise_class": "launch|macro|disclaimer|news|abstain",
  "abstain": boolean,
  "reason_codes": ["short_snake_case_strings"]
}
Score higher when: quoted launch context, meta_vocabulary_hints match, launchpad_backed_stems match,
launch keywords present, exact cashtag on anchor. Score lower for macro/disclaimer/news patterns.
```

#### Groq user payload (full JSON input)

```json
{
  "anchor_text": "@imjameshall: > On Otherside, we've been continuing to live-operate the platform while build long term goals like Otherdeeds and the Resource Game, formats that begin to roll out later this year.\n\nLATER THIS YEAR.\n\n\uff2c\uff21\uff34\uff25\uff32 \uff34\uff28\uff29\uff33 \uff39\uff25\uff21\uff32 x.com/imjameshall/st\u2026",
  "deterministic_f2_result": {
    "alert_eligible": true,
    "pair_candidates": [
      {
        "mint": "EpVHyKK8oxcLmp2C2NhAos1oDxgBNriw3wSLSozYpump",
        "name": "Grand Theft Auto VI",
        "pair_score": 51.47,
        "rank": 1,
        "stem": "and the",
        "symbol": "GTAVI"
      },
      {
        "mint": "6rq1xS3xV2ufM8Rw9TBJpYfMniCem3Hf8ViByBS2pump",
        "name": "GrandTheftJason",
        "pair_score": 42.64,
        "rank": 2,
        "stem": "andthe",
        "symbol": "Jason"
      }
    ],
    "primary_stem": "and the",
    "selected_mint": "EpVHyKK8oxcLmp2C2NhAos1oDxgBNriw3wSLSozYpump"
  },
  "deterministic_ranking": {
    "abstain": false,
    "abstain_reason_codes": [],
    "primary_stem": "bear",
    "top_candidates": [
      {
        "reason_codes": [
          "fuzzy_meta_stem",
          "fuzzy_meta_stem",
          "fuzzy_from_year",
          "fuzzy_edit_distance_1",
          "meta_vocabulary_match"
        ],
        "score": 117.0,
        "source": "fuzzy_meta_stem",
        "stem": "bear"
      },
      {
        "reason_codes": [
          "fuzzy_meta_stem",
          "fuzzy_meta_stem",
          "fuzzy_from_to roll",
          "fuzzy_edit_distance_2",
          "meta_vocabulary_match"
        ],
        "score": 117.0,
        "source": "fuzzy_meta_stem",
        "stem": "troll"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "and the"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "and the resource"
      },
      {
        "reason_codes": [
          "phrase"
        ],
        "score": 75.0,
        "source": "phrase",
        "stem": "andthe"
      }
    ]
  },
  "favorite_count": 0,
  "field_glossary": {
    "anchor_text": "Main tweet body",
    "deterministic_ranking": "Production Python ranker output \u2014 use as strong prior, you may disagree only with explicit reason_codes",
    "meta_vocabulary_hints": "Tweet stems matching DexScreener meta-narrative index (thematic meme buckets \u2014 boosts launch confidence)",
    "prior_hints.launchpad_backed_stems_sample": "Words verified as live Solana meme ticker names on DexScreener",
    "prior_hints.strict_macro_stems": "Blue-chip tickers; abstain on macro price talk without launch intent",
    "quoted_text": "Embedded quoted tweet (often holds the real launch signal)"
  },
  "meta_vocabulary_hints": [
    {
      "matched_stem": "long",
      "meta_name": "Cat",
      "meta_slug": "cat",
      "mint": "AYABiqKuTh9Va5Aqc6AujFevHwDGmECGQiFmKW5g3K4Z",
      "name": "Nobiko Coin",
      "symbol": "LONG"
    },
    {
      "fuzzy_edit_distance": 1,
      "fuzzy_query_stem": "year",
      "fuzzy_score_ratio": 75.0,
      "matched_stem": "bear",
      "meta_name": "Elon Musk",
      "meta_slug": "elon-musk",
      "mint": "0xC114cF69972e3c1b4B529e0418012C01fcf9E725",
      "name": "Bearly Legal",
      "symbol": "BEAR"
    },
    {
      "fuzzy_edit_distance": 2,
      "fuzzy_query_stem": "to roll",
      "fuzzy_score_ratio": 83.33333333333334,
      "matched_stem": "troll",
      "meta_name": "Character",
      "meta_slug": "character",
      "mint": "5UUH9RTDiSpq6HKS6bp4NdU9PNJpXRXuiw6ShBTBhgH2",
      "name": "TROLL",
      "symbol": "TROLL"
    }
  ],
  "prior_hints": {
    "disclaimer_stems": [
      "dyor",
      "financialadvice",
      "imho",
      "imo",
      "nfa",
      "notfinancialadvice"
    ],
    "launchpad_backed_stems_sample": [
      "apple",
      "army",
      "bank",
      "base",
      "best",
      "billions",
      "bitcoin",
      "btc",
      "build",
      "ceo",
      "chips",
      "cia",
      "close",
      "commission",
      "community",
      "day",
      "department of gov",
      "department of government efficiency",
      "departmentof",
      "discover",
      "dna",
      "eu",
      "fast",
      "fbi",
      "fed",
      "fifa",
      "full",
      "gpt",
      "greenland",
      "high",
      "ice",
      "imf",
      "increase",
      "interesting",
      "long",
      "market",
      "meme rush",
      "moving",
      "nato",
      "one"
    ],
    "policy_note": "meta_vocabulary_hints and launchpad_backed_stems are BOOST-ONLY \u2014 never abstain solely because a word appears in these lists",
    "strict_macro_stems": [
      "btc",
      "eth",
      "sol",
      "bitcoin",
      "ethereum",
      "solana",
      "usdt",
      "usdc",
      "xrp",
      "bnb"
    ]
  },
  "quoted_text": null,
  "task": "Pick the best memecoin stem from tweet text for operator research, or abstain on macro/news/disclaimer noise.",
  "tweet_id": "2075202880206770515"
}
```

#### Groq raw response

```json
{
  "abstain": false,
  "candidates": [
    {
      "score": 117.0,
      "source": "fuzzy_meta_stem",
      "stem": "bear"
    }
  ],
  "launch_intent": 0.8,
  "noise_class": "launch",
  "reason_codes": []
}
```

#### Deterministic vs Groq comparison

```json
{
  "agreement": true,
  "deterministic_abstain": false,
  "deterministic_primary": "bear",
  "groq_abstain": false,
  "groq_noise_class": "launch",
  "groq_primary": "bear"
}
```

### alert_sent event payload

```json
{
  "chain_id": "solana",
  "destinations": [
    "global_default",
    "ops"
  ],
  "message_hash": "2932a52aae990122f4578f977e5545facd5b1d24a39109085e244b7f8c328709",
  "route_family": "social_substrate",
  "route_platform": "scopedex",
  "sent_at": "2026-07-09T12:58:35.768825+00:00",
  "status": "sent",
  "trigger": "SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT"
}
```

## Appendix A — All F2 Groq shadow evaluations (session)

Total persisted evaluations: **29**

| Observed at | Tweet ID | Det. primary | Groq primary | Agree | Abstain | Noise |
|---|---|---|---|---|---|---|
| 2026-07-09T12:36:51.985Z | `2075197449895833859` | `ansom` | `ansom` | yes | no | `launch` |
| 2026-07-09T12:37:59.413Z | `2075197764351164829` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:39:13.443Z | `2075198066060128352` | `i4nfts` | `i4nfts` | yes | no | `abstain` |
| 2026-07-09T12:40:25.902Z | `2075197224913367450` | `mstr` | `strc` | no | no | `launch` |
| 2026-07-09T12:41:23.820Z | `2075198623311090011` | `—` | `iran` | no | yes | `abstain` |
| 2026-07-09T12:41:48.319Z | `2075198723605344492` | `—` | `memerush` | no | yes | `abstain` |
| 2026-07-09T12:43:01.985Z | `2075199034654937398` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:43:44.157Z | `2075199208261321194` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:44:59.952Z | `2075199438101106831` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:46:28.888Z | `2075199876829237647` | `worldcup` | `worldcup` | yes | no | `launch` |
| 2026-07-09T12:47:21.731Z | `2075200124620275768` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:48:03.424Z | `2075200295894704621` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:50:11.677Z | `2075200837077336443` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:51:00.297Z | `2075201040626954631` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:51:42.271Z | `2075201216984805785` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:52:39.202Z | `2075201453744926809` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:53:59.494Z | `2075201760088510498` | `alone shows` | `aloneshows` | no | yes | `abstain` |
| 2026-07-09T12:55:47.169Z | `2075201542911672463` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:56:42.987Z | `2075202397983400260` | `palmbeach` | `trumpinternational` | no | no | `launch` |
| 2026-07-09T12:57:41.544Z | `2075202670256873760` | `—` | `—` | yes | yes | `abstain` |
| 2026-07-09T12:58:35.324Z | `2075202880206770515` | `bear` | `bear` | yes | no | `launch` |
| 2026-07-09T13:00:13.344Z | `2075203322764812411` | `token` | `token` | yes | no | `launch` |
| 2026-07-09T13:01:04.805Z | `2075203574821474399` | `ai swarms` | `aiswarms` | no | yes | `abstain` |
| 2026-07-09T13:01:58.752Z | `2075203788995170521` | `across borders` | `acrossborders` | no | yes | `abstain` |
| 2026-07-09T13:02:45.393Z | `2075203688642064680` | `elonmusk` | `elonmusk` | yes | no | `launch` |
| 2026-07-09T13:04:06.021Z | `2075204314780365262` | `natural conversation` | `eliza` | no | yes | `abstain` |
| 2026-07-09T13:05:13.255Z | `2075204596025217510` | `aloo is turning` | `alooisturning` | no | yes | `abstain` |
| 2026-07-09T13:07:02.417Z | `2075204910916960461` | `london builders` | `londonbuilders` | no | no | `launch` |
| 2026-07-09T13:08:31.198Z | `2075205268925804892` | `ansom` | `ansom` | yes | no | `launch` |
