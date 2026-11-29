# Crypto-Twitter Semantic & Lingua Taxonomy — DegenScope

**Suggested path:** `Resources/prompts/external/grok_ct_lingua_semantics.md`
**Purpose:** Evidence-backed taxonomy of crypto-Twitter language for low-cap tokens/memecoins (≤$50M mcap), to inform a compact semantic classifier feeding structured Groq output.

---

## 0. Methodology & Sourcing (read this first)

**This document was produced by Claude, not Grok.** The suggested filename implies this brief was originally scoped for Grok, which has native, live X/Twitter retrieval built into the model. Claude does not have that capability — no X API, no live tweet search. This changes what could actually be delivered against the original brief, in three concrete ways:

1. **No live-X retrieval.** Every requirement asking for tweet IDs, author IDs, exact UTC timestamps, and retrieval times is unfulfillable by Claude directly. Nothing in this document should be read as scraped or verified X data. Where the word "example" appears below, it means *an illustrative, hand-written pattern description*, not a captured post.
2. **No verbatim tweet reproduction, even for real posts found via web search.** Claude's copyright rules treat a full short-form post the way they treat a haiku — a small complete work, not a fair-use-sized fragment of a larger one — and require paraphrase rather than verbatim quotation, especially at any scale. So even in the (rare) cases below where a real, findable post is referenced, it's described rather than quoted, with a source link.
3. **No fabricated evaluation data.** The brief asks for a 100-tweet labeled bank with real tweet IDs. Claude will not invent plausible-looking tweet IDs, handles, or timestamps to satisfy that shape — doing so would hand your classifier pipeline silently-fake ground truth, which is worse than an honest gap. Section 8 explains what's provided instead and how to close the gap.

**Sourcing legend used throughout:**
- **[WEB]** — grounded in a live web search performed for this document, paraphrased, with source noted. Dates are as of **July 12, 2026**.
- **[MEM]** — Claude's trained-in domain knowledge, not independently re-verified against a live source for this document. Treated as lower-confidence than [WEB] for anything that changes quickly (platform mechanics, fee structures, current meta).
- **[GAP]** — explicitly not available from Claude; flagged rather than guessed.

No claim below is tagged **[X-LIVE]** — that sourcing category is unreachable in this environment, full stop, not "limited." Per your own rule 4, absence of a tweet in a Claude-run search is not evidence about what exists on X; it just reflects Claude not having a search surface into X at all.

---

## 1. Scope recap

- Tokens/narratives at or below **~$50M market cap** at the time of the tweet; BTC, ETH, SOL, BNB and anything demonstrably above that threshold are out of scope.
- Chains: Solana, BSC, TON, Base, Ethereum, where evidence exists. **[WEB]** Solana remains the dominant venue for this segment — the memecoin sector's total market cap was roughly $33.7B as of April 2026, down from a $150.6B peak in December 2024, and Pump.fun remains the dominant launchpad by volume even after a sharp 2025 decline in its own activity (theblock.co; coingecko.com/learn/crypto-narratives; web3.bitget.com).
- Originals, quote-tweets, and replies count as primary evidence; reposts are propagation/coordination evidence only, never independent alpha — this maps directly onto the "raid" entry in Section 4 and the coordination-signal caveats in Section 5.
- **[WEB] Base-rate context that should sit behind every bullish-leaning classification in this segment:** a Solidus Labs study found that over 98% of Pump.fun tokens showed characteristics of rug pulls, wash trading, or other manipulative behavior (web3.bitget.com). That's not a reason to suppress the classifier's bullish class — it's the reason Section 5 (high-risk standalone words) and Section 6 (coordination/sarcasm patterns) matter as much as the positive-term glossary.

---

## 2. Broad semantic categories

### 2.1 Bullish / positive intent
Launch discovery ("just found this"), explicit shill, endorsement, accumulation/conviction statements, catalyst expectation (CEX listing, partnership, unlock), CTO framing, migration/graduation announcements, listing news, airdrop news, partnership claims, lore/meta propagation, revival narratives, "runner" claims, early-call/alpha framing.

### 2.2 Bearish / negative intent
Scam/rug warnings, exploit reports, "dev is selling" callouts, liquidity-pull reports, honeypot warnings, fake-CA warnings, impersonation callouts, general criticism, mockery, dump expectations.

### 2.3 Neutral / non-actionable
Protocol/product documentation, educational threads, portfolio-mechanics talk (gas, bridging, staking with no token call), general market commentary, unrelated acronym collisions (see Section 6.3), news reporting without a stance, genuine questions, disclaimers ("NFA," "DYOR"), and quoted text the author is visibly not endorsing.

### 2.4 Ambiguous styles
Irony/sarcasm, brainrot/meme-speak, satire, coded language and euphemism, deliberate misspelling, emoji-only posts, image-dependent posts (chart screenshots with no caption text), quote-tweet commentary that inverts the quoted stance, reply-chain-dependent meaning, and negation.

---

## 3. How to read the glossary in Section 4

Each entry uses this shape:

- **Definition** — the crypto-native meaning.
- **Reversal / neutralizing context** — what flips or voids the apparent sentiment.
- **Stance patterns** — how `endorse` / `criticize` / `report` / `question` / `joke_satire` / `unclear` typically show up for this term.
- **Semantic target** — which of `specific_low_cap_token` / `low_cap_narrative` / `protocol_product` / `major_asset` / `generic_crypto` / `non_crypto` it usually points at.
- **Directional claim** — default `bullish` / `bearish` / `neutral` / `ambiguous`, with the conditions that change it.
- **Text sufficiency** — whether the word alone is classifiable, or needs image/quote/reply/on-chain context.
- **Sourcing** — [WEB]/[MEM]/[GAP] per the legend above.

---

## 4. Context-dependent term glossary

### 4.1 `send` / `sending` / `sendor`
- **Definition:** "Send it" = go all-in / push the price up; "sending" = a token is currently pumping. **[WEB]** `sendor` is a derivative meme noun for "an asset going up rapidly at max degen energy," from "send it" (docs.basedbobr.com).
- **Reversal context:** **This is the single most important collision in the whole list.** **[WEB]** `Sendor`/`$SENDOR` is *also* the ticker of an actual, currently-traded Solana memecoin (an AI/Matt-Furie-themed token, contract address findable via CoinGecko/CoinMarketCap listings, market cap in the tens of thousands of dollars as of mid-2026 — solidly inside your ≤$50M scope) (coingecko.com/en/coins/sendor; coinmarketcap.com/currencies/sendor; bitget.com/price/sendor). A tweet reading "sendor 🚀" could be (a) generic hype about *any* pumping asset, using the slang noun, or (b) a specific mention of the `$SENDOR` token. These route to completely different `semantic_target` values and must not be collapsed. Treat any bare "send/sendor" mention as ambiguous until a ticker, CA, or "$SENDOR" cashtag disambiguates it.
- **Stance patterns:** `endorse` dominates; `joke_satire` common in self-deprecating "sent it into the ground" post-mortems.
- **Semantic target:** ambiguous by default (see above) — generic_crypto or specific_low_cap_token.
- **Directional claim:** bullish, but low standalone confidence — see Section 5.
- **Text sufficiency:** insufficient alone; needs a ticker/CA or profile context to disambiguate the homonym.
- **Sourcing:** [WEB]

### 4.2 `cook` / `cooking` / `cooked`
- **Definition:** "Cooking" = actively building/executing well, momentum is real, often said of a dev or a chart. "Cooked" is bimodal: (1) "this dev is cooked" = impressive execution (positive), or (2) "I'm cooked" / "this position is cooked" = ruined, a loss (negative — same root as "rekt").
- **Reversal context:** Tense and reflexive pronoun matter more than the verb itself. First person + past tense ("I'm cooked") skews bearish/self-deprecating; third person + present progressive ("dev is cooking") skews bullish.
- **Stance patterns:** `endorse` for "cooking"; `joke_satire`/self-report for "I'm cooked."
- **Semantic target:** specific_low_cap_token or the dev/team behind one.
- **Directional claim:** ambiguous without subject/tense parsing.
- **Text sufficiency:** text alone is sufficient *if* subject and tense are captured; a keyword-only extraction will misfire on this one badly.
- **Sourcing:** [MEM]

### 4.3 `runner`
- **Definition:** A token in a strong, sustained upward move, or a claim that a token *will* be one.
- **Reversal context:** Almost always forward-looking speculation ("this is gonna be a runner") rather than a report of realized price action — treat as a prediction/opinion, not an observation, unless paired with a chart or % figure.
- **Stance patterns:** `endorse`; occasionally `criticize` in "not a runner, don't fall for it" framing.
- **Semantic target:** specific_low_cap_token or low_cap_narrative ("AI runners this week").
- **Directional claim:** bullish.
- **Text sufficiency:** sufficient alone for stance; confidence in the *prediction* itself should stay low without price/volume corroboration.
- **Sourcing:** [MEM]

### 4.4 `ticker`, `"ticker is"`, `CA`
- **Definition:** `ticker` = the token's trading symbol; `CA` = contract address, the canonical unique identifier since tickers are unowned and endlessly duplicated.
- **Reversal context:** **Fake-CA posting is a distinct, common attack**: a reply or quote-tweet posts a *different* CA than the one the original poster intended, hoping late readers copy the wrong address into a swap. A tweet that says "ticker is $X" is only trustworthy alpha-wise insofar as the CA in the *same post* resolves to a contract that actually matches; text-only extraction of the ticker string is not enough — the CA (when present) is the higher-trust field, and mismatches between stated ticker and linked/quoted CA are themselves a bearish/scam signal worth a dedicated flag.
- **Stance patterns:** mostly `report`; `criticize` when flagging a mismatched/fake CA.
- **Semantic target:** specific_low_cap_token by definition.
- **Directional claim:** neutral (it's an identifier, not a sentiment) unless bundled with hype language.
- **Text sufficiency:** insufficient alone for trust — needs on-chain cross-check of the CA against what the classifier's separate on-chain evidence layer sees.
- **Sourcing:** [MEM]

### 4.5 `dev`
- **Definition:** The token's creator/deployer wallet or the person behind it.
- **Reversal context:** "Dev" actions are load-bearing for sentiment regardless of what the *text* says: "dev bought more" / "dev locked LP" is bullish-coded; "dev sold" / "dev is dumping" / "dev wallet moved" is one of the strongest bearish signals in the whole taxonomy, because it's frequently the leading indicator of a rug in progress.
- **Stance patterns:** `report` dominates (someone watching wallet activity); `criticize` when accusing the dev of malicious intent.
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** depends entirely on the verb attached to "dev" — this is a case where the verb, not the noun, carries the sentiment.
- **Text sufficiency:** sufficient alone if the verb is captured ("dev sold" vs. "dev bought").
- **Sourcing:** [MEM]

### 4.6 `bundled`
- **Definition:** **[WEB]** Refers to a set of interconnected wallets that pre-acquire a large share of a token's supply at or immediately after launch — often by "bundling" the liquidity-add transaction together with the insiders' own buy transactions in one atomic block so their buys always land first — then distributing tokens across many wallets to disguise concentration on a top-holders view before dumping (x.com/martypartymusic, June 2024 post, paraphrased; joinedcrypto.com). Bundle-detection has become a standard due-diligence step; tools like Bubblemaps visualize wallet clusters specifically to expose this.
- **Reversal context:** Not all bundling is malicious — the underlying transaction-bundling *mechanism* is a normal blockchain feature used for many legitimate purposes; it's the *pattern* (pre-launch coordinated wallets + supply concentration + later synchronized selling) that's the red flag, not the word alone. A tweet that says "check for bundles" is a *protective/educational* action, not a bearish claim about a specific token.
- **Stance patterns:** `report`/`criticize` when flagging a specific token as bundled; `question` when asking "is this bundled?"; educational/neutral when explaining the concept generically.
- **Semantic target:** specific_low_cap_token (accusation) or generic_crypto/protocol_product (education about the pattern).
- **Directional claim:** bearish when applied to a specific token as an accusation; neutral when generic/educational.
- **Text sufficiency:** insufficient alone to confirm — genuinely requires on-chain wallet-cluster evidence; text only tells you someone is *making the claim*.
- **Sourcing:** [WEB]

### 4.7 `CTO` (community takeover)
- **Definition:** **[WEB]** A community takeover: the original dev/team abandons or is pushed out of a project (often after a rug or simple loss of interest), and the community organizes to continue running socials, marketing, and narrative without them (coinmarketcap.com/academy/glossary/community-takeover-cto; gate.com; coincodex.com). Framed within crypto culture as a redemptive, decentralization-affirming story — "the community heroically saves the token."
- **Reversal context:** This is the taxonomy's clearest case of a *narrative being weaponized*. **[WEB]** Multiple sources explicitly warn that a large share of CTOs are staged: the "abandoning" dev quietly buys back in through fresh wallets to simulate a takeover, or a *second* opportunist stages a fake rescue as a new pump-and-dump vehicle (gate.com — "disguised projects" using multi-wallet buybacks; crypto.news — "the romance of the CTO deserves scrutiny... deployed precisely because it is effective at drawing in new money"; bullcryptosignals.com). So "CTO" language should never be scored as straightforwardly bullish — it is closer to a *high-uncertainty event flag* that needs on-chain corroboration (has supply concentration actually changed? do the "new" community leader wallets have any history?) before any directional weight is assigned.
- **Stance patterns:** `endorse` (rallying-cry usage), `report` (announcing a CTO is happening), `question`/`criticize` (skepticism about whether it's real).
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** ambiguous by design — treat as a flagged event type, not a sentiment score, until corroborated.
- **Text sufficiency:** insufficient alone.
- **Sourcing:** [WEB]

### 4.8 `bonding`, `graduated`, `migration`
- **Definition:** **[WEB]** Pump.fun-style mechanics: a new token trades on a "bonding curve" (an algorithmic virtual AMM) from zero; once cumulative buy pressure crosses a threshold (historically ~$69K mcap on the original Pump.fun curve, though the exact figure has moved across protocol versions), the token "graduates" and "migrates" its accumulated liquidity into a real AMM pool (originally Raydium, now Pump.fun's own PumpSwap as of March 2025), after which it trades as a standard token pair (docs.bitquery.io; docs.chainstack.com; theblock.co; arxiv.org/html/2602.14860v1). **[WEB]** Only a small fraction of launched tokens ever graduate — one source cites roughly 0.37%–1.78% of tokens graduating in a given month (smithii.io) — so "graduated" is a genuine, meaningful milestone, not launch-day noise.
- **Reversal context:** **[WEB]** Migration is simultaneously the moment the mechanism is designed to make rugging the *migration liquidity itself* impossible (LP tokens are burned automatically on PumpSwap) and a newly vulnerable window for a *different* kind of manipulation — the first ~30 minutes post-graduation are described in trader guides as a critical, thin-liquidity period where "bump bots" (services that generate artificial swap activity to fake chart activity) and coordinated buy-ins are commonly used to simulate organic interest (medium.com/@jump_bit). So "just graduated 🎓" is a real, verifiable on-chain event, but the *social* activity immediately following it is exactly the kind of raid/bump-bot-adjacent noise Section 5 and 6 flag.
- **Stance patterns:** `report` (announcing graduation/migration) is dominant and usually genuine, since it's a verifiable on-chain fact, not an opinion.
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** bullish-coded but should carry only moderate confidence, precisely because it's a well-known trigger for coordinated post-graduation promotion.
- **Text sufficiency:** the *event* is verifiable on-chain (cross-check against bonding-curve completion state); the *tweet* alone only tells you someone is asserting it happened.
- **Sourcing:** [WEB]

### 4.9 `stealth launch` vs. `fair launch`
- **Definition:** **[WEB]** Fair launch = no presale, no team pre-allocation, everyone can buy at the same starting line (canonically Bitcoin). Stealth launch = a *subtype* of fair launch where the contract address itself isn't shared until after the token is already live, specifically to deny bots/snipers advance notice (coingecko.com/learn/what-is-a-fair-launch-in-crypto; hashtagweb3.com).
- **Reversal context:** **[WEB]** Both terms are self-declared marketing claims, not verifiable properties, and both are explicitly noted by industry sources as commonly undermined in practice — "fair launch" projects frequently still carry a small team allocation while using the label anyway, and stealth launches are routinely front-run within seconds by sniper bots regardless of the intent behind them (hashtagweb3.com — "the vast majority of modern Web3 projects do not have a fair launch"; thedragonslair.farm — "a stealth launch isn't 'stealthy' because of how easy it is to find the contract address"). Treat "fair launch" / "stealth launch" the same way as self-reported "CTO": a claim to verify against actual on-chain allocation data, not evidence in itself.
- **Stance patterns:** `endorse`/`report` (project or community asserting the label); rarely `criticize` (calling out a false "fair launch" claim).
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** bullish-coded, low standalone confidence.
- **Text sufficiency:** insufficient alone — needs on-chain allocation/holder data to actually confirm.
- **Sourcing:** [WEB]

### 4.10 `jeeted` / `jeet`
- **Definition:** **[WEB]** To panic-sell or sell far too early, missing a subsequent rally — "jeeted" is the past-tense/adjectival form applied both to oneself (self-deprecating: "I jeeted") and as an insult toward others (changehero.io; digitaloneagency.com.au).
- **A note on etymology, stated plainly and once:** **[WEB]** the term derives from "pajeet," which multiple sources describe as an ethnic slur/stereotype targeting South Asian traders (changehero.io explicitly: "a fringe term at best and an ethnic slur at worst"; urbandictionary.com entries confirm the same derivation). The current crypto-trading usage ("sold too early") has detached from that origin in practice, but the taxonomy should record this etymology once because it's relevant to any downstream moderation/brand-safety decisions about surfacing the term verbatim in a Telegram bot's output — that's a product decision for your team, not one this document is making, but it shouldn't be a surprise later.
- **Reversal context:** Self-referential usage ("I jeeted, ngmi me") is self-deprecating humor, not a claim about the token; third-person usage aimed at other holders is often needling/community-policing rather than a genuine price signal.
- **Stance patterns:** `joke_satire` (self-report) or `criticize` (aimed at others).
- **Semantic target:** usually about the *holder's behavior*, not directly the token — weak signal about the token itself unless aggregated across many posts.
- **Directional claim:** neutral-to-bearish about the poster's own position; says little about the token's forward trajectory on its own.
- **Text sufficiency:** sufficient for stance; low standalone value as a token-level trading signal.
- **Sourcing:** [WEB]

### 4.11 `ape` / `ape in`
- **Definition:** To buy quickly, typically with little or no due diligence, usually FOMO-driven.
- **Reversal context:** Almost always self-descriptive and past/present tense ("I aped in"), rarely a claim about token quality — apeing is a description of the *buyer's process*, not evidence the token is good. Should not be treated as an endorsement signal about token fundamentals, only as evidence of buy-side activity/attention.
- **Stance patterns:** `endorse`/self-report, frequently self-aware/joking about the recklessness ("aping is not a strategy but here we are").
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** bullish-leaning attention signal, but explicitly not a quality signal.
- **Text sufficiency:** sufficient for stance.
- **Sourcing:** [MEM]

### 4.12 `bid` / `rotate` / `accumulate`
- **Definition:** `bid` = stating intent to buy ("I'm bidding X"); `rotate` = moving capital out of one position into another; `accumulate` = building a position gradually rather than all at once.
- **Reversal context:** All three are forward-looking statements of intent or in-progress action, not confirmations of a completed, sizeable buy — "bidding" in particular is extremely cheap talk (a one-word tweet costs nothing; an actual on-chain buy is the real signal). "Rotate" implies a *sell* of whatever's being rotated out of, which is easy to miss if a classifier only scores the destination token as bullish and ignores the bearish half of the same sentence for the source token.
- **Stance patterns:** `endorse` throughout.
- **Semantic target:** specific_low_cap_token (or two tokens, for "rotate").
- **Directional claim:** bullish for the target, and — for "rotate" specifically — bearish for the named source asset in the same post; this is a two-sided sentence structure worth a dedicated parsing case.
- **Text sufficiency:** sufficient for stance; not for magnitude/conviction, which requires on-chain corroboration.
- **Sourcing:** [MEM]

### 4.13 `raid`
- **Definition:** **[WEB]** A coordinated engagement action where a community mass-likes, replies to, and quote-tweets a specific post (often using a dedicated Discord/Telegram raid bot) to push it into wider algorithmic visibility (mexc.com; smithii.io; showups.io). Distinct from a law-enforcement "raid" — near-certain disambiguation by co-occurring vocabulary (regulator/agency names vs. "let's raid this tweet").
- **Reversal context:** This is precisely why the source document is right to treat reposts/engagement as propagation evidence, not independent alpha — a raided tweet's engagement numbers are, by design, partly or wholly manufactured, sometimes via literal bots (RaidSharksBot and similar tools are commercially marketed for exactly this purpose per raidsharksbot.com). High reply/like counts on a token-related tweet should not be read as organic conviction without checking whether a raid was organized (visible via calls-to-action in Telegram/Discord, or via burst timing patterns in the replies themselves).
- **Stance patterns:** `report`/organizing language ("raid this ⬇️"); the replies generated by a raid are frequently low-content ("🚀🚀🚀", copy-pasted phrases) and should be down-weighted as evidence even when nominally `endorse`.
- **Semantic target:** specific_low_cap_token or the account being raided.
- **Directional claim:** the *call to raid* is a coordination-intent signal, not itself a market view; the *resulting replies* are propagation evidence only, per your own rule.
- **Text sufficiency:** the call-to-raid is detectable from text; the manufactured-vs-organic nature of the resulting engagement is not detectable from text alone and needs timing/burst analysis.
- **Sourcing:** [WEB]

### 4.14 `normies`
- **Definition:** Mainstream/non-crypto-native people, used to gauge how early or late a narrative is.
- **Reversal context:** "Normies aren't here yet" = bullish (framed as early-opportunity signal); "normies are aping in now" = often bearish/cycle-top signal (the classic "when your [non-crypto-native relative] is buying, it's the top" framing) — same word, opposite directional read depending on tense/framing around market cycle stage.
- **Stance patterns:** `endorse` (early-opportunity framing) or `criticize`/warning (cycle-top framing).
- **Semantic target:** low_cap_narrative or generic_crypto (rarely about one specific token).
- **Directional claim:** genuinely bidirectional — this is a term where the surrounding cycle-stage framing matters more than the word itself.
- **Text sufficiency:** insufficient alone; needs the surrounding clause.
- **Sourcing:** [MEM]

### 4.15 `floor`
- **Definition:** The lowest ask/price level a holder is willing to accept, most native to NFTs ("floor price") but sometimes applied loosely to token price support levels.
- **Reversal context:** **[WEB]** "Floor is lava" is an established idiom (originating in NFT communities) meaning the floor price is rising so fast that touching/selling at it feels like a mistake — a bullish momentum idiom, not a warning (bitcoinfoundation.org; crypto.news). Distinguish from technical-analysis "floor" (a support level that may be about to break, which is more neutral/analytical usage) and from literal ground-floor/access-tier usage in non-financial contexts.
- **Stance patterns:** `endorse` ("floor is lava") or neutral/analytical (TA usage).
- **Semantic target:** specific_low_cap_token, occasionally NFT collections (technically out of this taxonomy's token scope but worth flagging if your data source ingests NFT-adjacent accounts).
- **Directional claim:** bullish for the idiom; neutral for TA usage.
- **Text sufficiency:** sufficient with the full idiom captured; the bare word "floor" alone is not.
- **Sourcing:** [WEB]/[MEM]

### 4.16 `KOL` / `alpha`
- **Definition:** **[WEB]** KOL = "key opinion leader," a trader/influencer whose token mentions are treated as trading signals, distinguished from generic influencers by claimed access/credibility rather than reach (madeonsol.com; volity.io). "Alpha" = actionable, ideally-early information.
- **Reversal context — this is the load-bearing caveat for the whole taxonomy's high-risk-words logic:** **[WEB]**
  - KOL "calls" are frequently paid, and disclosure is inconsistently enforced: reported per-post rates range from roughly $200–500 for nano accounts up to $25,000–100,000+ for mega accounts, and one CoinDesk investigation quoted a marketing-firm executive saying most KOLs they vetted "just want their token to pump and sell as quickly as possible" (coindesk.com, 2024, paraphrased; findfi.org; surgence.io).
  - **[WEB]** Independent tracking of ~457 scored Solana KOL wallets found an average 30-day win rate of only 42%, with roughly a quarter maintaining a win rate above 50% (madeonsol.com, June 2026 data) — i.e., the median tracked KOL is not reliably profitable even though their posts move markets.
  - **[WEB]** The KOL's own trading is frequently front-running their own audience: buying before posting, then selling into the demand their post creates — described by one industry source as the "cleanest" and "most predatory" version of the KOL business model (madeonsol.com).
  - Multiple sources use the term "exit liquidity" specifically to describe what a KOL's retail followers become (findfi.org; madeonsol.com).
- **Stance patterns:** `endorse` (the call itself); the *disclosure status* of that endorsement is usually absent from the text and must be treated as unknown, not assumed-organic.
- **Semantic target:** specific_low_cap_token.
- **Directional claim:** bullish, but this is the single clearest case in the whole taxonomy for why "do not turn keywords into deterministic alert gates" matters — see Section 5.
- **Text sufficiency:** insufficient alone; paid-vs-organic status generally requires out-of-band knowledge (account's disclosure history, on-chain wallet-vs-post-timing correlation) that text alone won't reveal.
- **Sourcing:** [WEB]

### 4.17 `meta` / `lore`
- **Definition:** `meta` = the currently-dominant trading narrative/theme (borrowed from gaming's "metagame"); `lore` = the backstory/mythology attached to a token or narrative that the community builds and propagates.
- **Reversal context:** Both terms describe *category-level* momentum, not a specific token's fundamentals — a tweet calling something "the new meta" is a claim about narrative rotation, which your own scope note flags separately as `low_cap_narrative`, distinct from `specific_low_cap_token`. **[WEB]** As illustrative, non-endorsed context for what "meta" chatter currently looks like (not a recommendation or verified claim about any of these): mid-2026 crypto-Twitter narrative discussion has included things like celebrity-adjacent memecoins built around a well-known trader's own online persona pumping to hundreds of millions in market cap within days of launch, and continued attention on tokens whose narrative is explicitly self-aware/ironic about being "useless" — both illustrate how fast "meta" attention rotates and how little it correlates with any underlying product (cryptonarratives.substack.com, June 2026 recap, paraphrased). Do not treat "meta" mentions as claims about any single token's merit.
- **Stance patterns:** `report`/`endorse` (narrative-level).
- **Semantic target:** low_cap_narrative, primarily.
- **Directional claim:** bullish for the narrative category; says nothing directly about any individual token within it.
- **Text sufficiency:** sufficient for narrative-level classification; insufficient to route to a specific token without an explicit ticker/CA in the same post.
- **Sourcing:** [WEB]/[MEM]

### 4.18 `cult` / `community`
- **Definition:** `community` = neutral-to-positive descriptor for a token's holder base; `cult` = an intensified version signaling unusually strong, identity-level belonging/loyalty.
- **Reversal context:** "Cult" is used both as a genuine compliment (implying durability/conviction that survives drawdowns) and, less often, critically/warily (implying groupthink, an inability to tolerate criticism, or high-pressure social dynamics discouraging holders from selling even when they should). Tone and surrounding punctuation/emoji (celebratory vs. wary) disambiguate better than the word alone.
- **Stance patterns:** `endorse` (dominant) or `criticize`/`question` (concern-framing, less common but real).
- **Semantic target:** specific_low_cap_token or low_cap_narrative.
- **Directional claim:** bullish-coded by default, but this is a term where community *pressure not to sell* is itself a pattern worth a separate risk flag (see Section 5) rather than folding entirely into a positive score.
- **Text sufficiency:** sufficient for a default read; low confidence without surrounding tone.
- **Sourcing:** [MEM]

---

## 5. High-risk words: never sufficient as standalone positive evidence

These should require corroboration (a second independent term, an on-chain signal, or a quote/reply chain) before contributing positive weight, because each is either (a) used so ubiquitously — including ironically, in bot spam, and in raids — that it's saturated to the point of near-zero signal, or (b) specifically documented above as frequently paid/staged/coordinated rather than organic:

- Bare hype tokens with no target/reasoning attached: "moon"/"mooning," "100x"/"1000x," "gem," "next big thing," unqualified 🚀 strings.
- **KOL/influencer endorsement, alone** — per Section 4.16, paid promotion is common and frequently undisclosed; treat as attention evidence, not quality evidence.
- **"CTO" framing, alone** — per Section 4.7, this narrative is specifically documented as a common re-pump vehicle.
- **"Fair launch" / "stealth launch" claims, alone** — per Section 4.9, both are self-declared and commonly overstated.
- **Raid-generated replies** — per Section 4.13, low-content burst replies under a raided tweet are propagation, not conviction.
- **"Bidding" / stated buy intent without an on-chain buy** — per Section 4.12, cheap talk.
- **Engagement counts alone** (likes/replies/quote-tweet volume) — bot and raid-tool inflation is commercially available and common; use as a secondary weight, never a primary one.
- **"Sendor"/"send it" without a ticker or CA** — per Section 4.1, genuinely ambiguous between generic slang and one specific token.

---

## 6. Negation, sarcasm, and quote-stance patterns worth testing

### 6.1 Negation
- Direct: "not a rug," "this ain't it," "no cap this might dump" (see 6.3 for the `cap` collision).
- Hedged-into-negative: "not financial advice but I'd stay away."
- False-flag negation as a rhetorical device: "not saying it's a scam, but..." often precedes a scam accusation rather than disclaiming one — the surface negation doesn't cancel the stance.

### 6.2 Sarcasm / irony markers
- Skull emoji (💀) or crying-laughing emoji paired with ostensibly bullish text is a strong irony signal in this register.
- Exaggerated punctuation/caps ("SURE this is DEFINITELY not a rug!!") flips stated-positive into implied-negative.
- "Probably nothing" is a well-established crypto-Twitter idiom meaning the *opposite* — used sarcastically to flag something the poster thinks is actually significant. **[WEB]** confirmed as a recognized idiom across multiple slang glossaries (medium.com/@btcking51, among others).
- Deadpan third-person mockery: quoting absurd claims without comment, letting the claim itself read as self-evidently ridiculous.

### 6.3 Homograph / acronym collisions worth explicit disambiguation rules
- **`cap`**: "no cap" (slang for "no lie," i.e., genuine/sincere) vs. "market cap" (valuation). These are unrelated meanings that will collide constantly in this exact corpus, given how often market cap is discussed. Needs a dedicated disambiguation rule (context window: "no cap" as a fixed bigram vs. "cap" following a number/dollar sign or preceding "of $X").
- **`CTO`**: "community takeover" (Section 4.7) vs. "Chief Technology Officer" — disambiguate via surrounding context (a legitimate project announcing a CTO *hire* reads very differently from a memecoin CTO event).
- **`bid`**: stated buy intent (Section 4.12) vs. literal order-book bid price in a TA-style post.
- **`raid`**: coordinated engagement (Section 4.13) vs. law-enforcement action — disambiguate via co-occurring vocabulary (SEC/DOJ/FBI/exchange names vs. "let's raid," Telegram/Discord mentions).

### 6.4 Quote-tweet stance inversion
A quote-tweet's stance is the *quoting* author's framing, which can fully invert the *quoted* content's original stance (mocking a shill, screenshotting a scam warning to say "called it," etc.). Any pipeline that scores quote-tweets by re-running sentiment on the embedded original text alone — without weighting the quoting author's added commentary more heavily — will systematically mis-score this category. The added commentary should dominate the classification; the quoted text is context, not the primary signal.

### 6.5 Reply-chain dependency
A reply reading only "lol no" or "this you?" is unclassifiable without its parent tweet. Any evaluation-bank entry for a reply must carry the parent tweet's text (or a summary of it) as a required field, not an optional one — text-alone sufficiency should default to `false` for replies unless the reply is unusually self-contained.

---

## 7. Structured ontology for Groq output

A compact per-post schema, designed for fast structured extraction rather than long-form reasoning:

```json
{
  "tweet_id": "string",
  "author": {
    "handle": "string",
    "author_id": "string",
    "follower_tier": "nano | micro | macro | mega | unknown"
  },
  "tweet_kind": "original | quote | reply | repost",
  "quoted_or_parent_id": "string | null",
  "timestamp_utc": "ISO8601 string",
  "retrieval_time_utc": "ISO8601 string",
  "url": "string",
  "ticker_mentions": ["string"],
  "contract_addresses": ["string"],
  "chain_guess": "solana | bsc | ton | base | ethereum | unknown | multiple",
  "stance": "endorse | criticize | report | question | joke_satire | unclear",
  "semantic_target": "specific_low_cap_token | low_cap_narrative | protocol_product | major_asset | generic_crypto | non_crypto",
  "directional_claim": "bullish | bearish | neutral | ambiguous",
  "confidence": "float 0-1",
  "context_required": {
    "text_alone_sufficient": "boolean",
    "needed": ["image", "quote_chain", "reply_chain", "onchain_data", "none"]
  },
  "risk_flags": {
    "high_risk_standalone_terms": ["string"],
    "possible_sarcasm": "boolean",
    "possible_undisclosed_promotion": "boolean",
    "possible_coordinated_engagement_raid": "boolean",
    "cto_narrative_unverified": "boolean",
    "fake_ca_mismatch_suspected": "boolean"
  },
  "market_cap_at_event_usd": "number | null",
  "excluded_major_asset": "boolean",
  "sourcing": "live_x_retrieval | web_research | github_research | model_memory",
  "notes": "string"
}
```

Design notes:
- `sourcing` is included **per record**, not just per document, per your rule 1 — every row should carry its own provenance once this schema is populated by a system with actual X access.
- `risk_flags` exists specifically to operationalize Section 5 and 6 as machine-checkable booleans rather than leaving them as prose the model has to re-derive every time.
- `confidence` is deliberately separate from `directional_claim` — several entries above (CTO, fair-launch claims, KOL calls) should route to a real directional value *and* a low confidence, rather than being suppressed to `ambiguous`, so the downstream system can still see the claim while discounting it appropriately.

---

## 8. Evaluation bank: honest status and how to actually build it

**What's not here:** a 100-tweet labeled bank with real tweet IDs, handles, and timestamps. Building that requires one of:
1. Live X API access (what Grok has natively), or
2. Your own X API credentials pulling real posts, which Claude's current tool environment cannot reach — the sandboxed network Claude's code execution runs in does not include `x.com`/`twitter.com`/`api.x.com` in its allowed domains, so this can't be done from inside this conversation even with a key in hand.

**What Claude can do to actually close this gap, if useful:** write a working Python (or Node) script against the X API v2 recent-search and lookup endpoints that pulls posts matching the term list in Section 4, tagged by chain/cashtag, paginates correctly, records exact IDs/timestamps/retrieval time, and pre-populates the `sourcing: "live_x_retrieval"` field from Section 7's schema automatically — ready for your team to run with your own bearer token. That would give you a *real* evaluation bank instead of a simulated one. Say the word and it's a quick follow-up.

**In the meantime, the evaluation-bank schema is ready to receive real data:**
- Use the JSON shape in Section 7 as the row format.
- Balance across: the 4 broad categories (2.1–2.4) × the ~18 glossary entries (Section 4) × stance labels — aim for no single `directional_claim` value exceeding ~40% of the bank, per the source brief's "balanced across semantic classes" instruction.
- Explicitly over-sample the ambiguous/collision cases this document flagged as hardest: `sendor` (Section 4.1), `cap` (Section 6.3), CTO narratives (Section 4.7), quote-tweet inversions (Section 6.4), and reply-chain-dependent posts (Section 6.5) — these are where a keyword-gate approach will fail first, so they're the highest-value evaluation examples, not the easiest ones to skip.
- No duplicate/copied posts (retweets of identical text, or raid-generated copy-paste replies) should count as independent examples, per your own rule — flag and collapse these during collection rather than after.

---

## 9. Open questions for your team

1. **`jeeted`/`jeet` product decision (Section 4.10):** does DegenScope's Telegram output ever surface classifier *labels* verbatim to end users, or only aggregate scores? That determines whether the slur-adjacent etymology is a live concern or a documentation-only footnote.
2. **KOL disclosure detection (Section 4.16):** the highest-value risk flag in this whole taxonomy (`possible_undisclosed_promotion`) is also the hardest to populate from text alone — it likely needs a KOL-wallet-history side table (buy-before-post timing) rather than anything derivable from the tweet text itself. Worth scoping as a separate data source rather than folding into the semantic classifier.
3. **Confirm current Pump.fun/PumpSwap graduation threshold** before hard-coding the ~$69K figure anywhere — Section 4.8's sources show it has moved across protocol versions and could move again.

---

## Sources consulted (web research, paraphrased throughout — no verbatim reproduction)

- CoinGecko — "What Is a Fair Launch in Crypto?" / "Top 9 Crypto Narratives for 2026" — coingecko.com
- CoinMarketCap — "Community Takeover (CTO) Definition" — coinmarketcap.com
- Gate Learn — "What Is CTO (Community Take Over)?" — gate.com
- CoinCodex — "CTO Meaning in Crypto" — coincodex.com
- crypto.news — "What is a community takeover (CTO)?" and "Crypto slang explained" — crypto.news
- Bitquery Docs — "Pump.fun to PumpSwap API" — docs.bitquery.io
- Chainstack Docs — "Listening to pump.fun migrations to PumpSwap" — docs.chainstack.com
- The Block — "Pump.fun launches DEX called PumpSwap" — theblock.co
- arXiv — "Predicting the success of new crypto-tokens: the Pump.fun case" — arxiv.org/html/2602.14860v1
- Bitget Academy — "What Is Pump.fun and How Does It Work?" (incl. Solidus Labs rug-pull-rate citation) — web3.bitget.com
- Smithii — "Graduate Token on Pump.fun," "Raid" dictionary entry — smithii.io
- MartyParty (X post, paraphrased, not quoted) on transaction bundling — x.com/martypartymusic
- MadeOnSol — KOL wallet tracking and win-rate data — madeonsol.com
- CoinDesk — "Influencer-Investors Get Perks to Pitch Tokens" — coindesk.com
- FindFi Blog — "What is a KOL in Crypto?" — findfi.org
- Volity — "Crypto KOLs: How to Spot Paid Shills vs Actual Alpha" — volity.io
- Cryptonews — "What Is a Honeypot Crypto Scam?" — cryptonews.com
- ChangeHero — "Crash Course to Crypto Slang" (jeet/jeeted etymology) — changehero.io
- Urban Dictionary — "jeet," "sendor" entries (etymology cross-reference only, not endorsed as authoritative) — urbandictionary.com
- CoinGecko / CoinMarketCap / Bitget / FXEmpire — $SENDOR token listings — coingecko.com, coinmarketcap.com, bitget.com
- BOBR Docs — "Sendor" slang glossary entry — docs.basedbobr.com
- MEXC News / Kadima Digital / ShowUps — Twitter raid mechanics — mexc.com, kadimadigital.com, showups.io
- RaidSharksBot — raid-bot product page (evidence of commercial engagement-inflation tooling) — raidsharksbot.com
- CryptoNarratives (Substack) — June 2026 monthly recap (paraphrased, illustrative-only, not investment guidance) — cryptonarratives.substack.com
- Bitcoin Foundation — "The Encyclopedia of Crypto Slang 2026," "Top Crypto Trends... H2 2026" — bitcoinfoundation.org
- Margex, CryptoJobsList, BitDegree, Tap, CoinMarketCap Academy — general slang glossaries — margex.com, cryptojobslist.com, bitdegree.org, withtap.com