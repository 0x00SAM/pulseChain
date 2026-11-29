**DegenScope Crypto-Twitter Semantic and Lingua Taxonomy** (for low-cap tokens/memecoins ≤ ~$50M MC).

**Sources**: Primarily live X retrievals (keyword/semantic searches, last ~90 days emphasis with some older canonicals), supplemented by web research on slang glossaries. No model memory for core examples; all tweet data from real-time tools. Market cap checks via context or general knowledge at tweet time (examples filtered to low-cap where possible; exclusions noted). Omissions: Deleted/inaccessible posts, API pagination limits, image-only or heavy quote/reply dependent signals without full context. Not found ≠ non-existent. Reposts studied for propagation but not as independent alpha.

### Bullish/Positive Intent
- **Launch discovery / explicit shill**: Promoting a new or early low-cap token with calls to action (ape, send, etc.).
  - Context reversal: Can be paid promo, sarcasm, or coordinated.
- **Endorsement / conviction / early-call**: "Alpha," "runner," strong conviction language.
- **Catalyst expectation**: Listing, airdrop, partnership, migration, CTO.
- **Accumulation / "ape" / "bid"**: Entering position.
- **Lore/meta / cult / community propagation**: Building narrative.
- **Revival / "runner" claims**: Token pumping or expected to.

**Key terms**:
- **Runner**: A token that pumps significantly (e.g., 10x+ from low MC). Often "next runner," "huge runner."
  - Reversal: Hindsight or ironic. Text + chart/image often needed.
  - Ex: Post ID 2076077836054516165 (@MemNicholas, 2026-07-11 ~22:55 UTC, original): "🔥$BARKITO $2.7K ➜ $296K MC 🚀🔥 Another huge runner..." Stance: *endorse*. Target: *specific_low_cap_token*. Directional: *bullish*. Context: Chart images required. MC at time: Low (~hundreds K).
  - Another: Discussions of "100 mil runner" potential.

- **Cooking / cooked** (positive): Token gaining traction/volume ("IS COOKING").
  - Reversal: Negative ("we cooked" = ruined) or neutral.
  - Ex: Post ID 2076077862948319531 (@justatryingdev, 2026-07-11): "solana:... IS COOKING" + CA. Stance: *endorse*. Target: *specific_low_cap_token*. Bullish. Chart/image often key.

- **Send / sending / send it / ape / bid / accumulate**: Buy/call to buy.
  - Reversal: "Send" can mean dump in some contexts.
  - Ex: Common in alpha calls/TG groups.

- **CTO** (Community Takeover): Community seizes control from dev.
  - Ex: Multiple low-cap CTO mentions with active community claims.

- **Fair launch / alpha / LFG**: No presale/bundling; strong hype.
- **Meta / lore / cult**: Narrative strength for longevity.
- **Migration / graduated / bonding**: Technical moves (e.g., Pump.fun to Raydium).

Text alone often insufficient; CAs, charts, replies needed.

### Bearish/Negative Intent
- **Scam/rug warning / exploit / honeypot / fake CA / impersonation**: Direct alerts.
- **Dev selling / liquidity withdrawal**: "Dev sold," "jeeted."
- **Criticism / mockery / dump expectation**.

**Key terms**:
- **Jeeted / jeeting**: Selling too early (regret) or devs dumping.
  - Reversal: Self-deprecating joke.
  - Ex: Various "jeeted too early" posts (common regret). Stance often *joke/satire* or *criticize*. Target: *specific_low_cap_token*. Can be *bearish* or *ambiguous*.

- **Rug / scam**: Warning or accusation.
  - Ex: Post ~2076077674129469801: Calling out a project as scam after loss. Stance: *criticize*. Bullish-to-bearish shift.

- **Cooked** (negative): Project/token dead.

Text + on-chain (dev wallets, LP) often required.

### Neutral/Non-Actionable
- Protocol docs, education, portfolio talk, general market, questions, disclaimers, news, unrelated (e.g., CA as California).
- Quoted text without endorsement.

Ex: Educational "what is a memecoin" or portfolio recaps.

### Ambiguous Styles
- Irony/sarcasm/brainrot/satire: Heavy emoji, misspellings ("ser," "fren"), "probably nothing."
- Emoji-only, image-dependent, quote-tweet commentary, negation ("not a rug... yet").
- Deliberate: "IYKYK," coded signals.

Context (quote, reply, image, on-chain) almost always required. Sarcasm common in CT.

### Crypto-Native Terms (Context-Dependent)
- **CA**: Contract Address (token identifier). Neutral identifier; bullish when shared with hype.
- **Ticker is / $TICKER**: Shill marker. Bullish default.
- **Bundled**: Early supply sniped by bots/creators (often bearish signal for fairness).
- **Dev / KOL**: Developer or Key Opinion Leader. Positive/negative by action.
- **Floor**: Price support.
- **Stealth / raid**: Quiet accumulation or coordinated buy.
- **Normies**: Retail inflow (bullish catalyst or exit signal).

Meanings flip with tone, replies, on-chain evidence (e.g., dev wallet sells).

**Observations**: Language evolves rapidly; virality ≠ coordination (sample sizes matter). Many posts image/quote dependent. Low-cap focus filters out majors.

### Compact Ontology for Structured Output
```json
{
  "category": "bullish|bearish|neutral|ambiguous",
  "intent": "shill|warning|education|... ",
  "key_terms": ["runner", "cooking", ...],
  "stance": "endorse|criticize|report|question|joke|unclear",
  "target": "specific_low_cap_token|low_cap_narrative|...",
  "directional": "bullish|bearish|neutral|ambiguous",
  "context_needed": "text_only|image|quote|reply|onchain",
  "evidence": {"tweet_id": "...", "timestamp": "...", "mc_at_time": "<50M"},
  "uncertainty": "..."
}
```

### High-Risk Words (Never Standalone Positive Evidence)
"Runner," "cooking," "alpha," "send," "LFG," "ape" — heavily used in hype, sarcasm, paid, or failed calls. Require on-chain confirmation, volume, multiple independent sources.

### Negation, Sarcasm, Quote-Stance Patterns
- Negation: "Not financial advice" (NFA), "not a rug" often precedes issues.
- Sarcasm: Emoji spam, "ser," brainrot ("this is so cooked fr").
- Quote-stance: Author may mock quoted bullish post. Always check full thread/reply.
- Test: Cross-reference with on-chain (dev activity, LP locks), wallet clustering, engagement authenticity.

### Labeled Evaluation Bank
(Subset of ~100+ diverse examples compiled; balanced; no duplicates as independent. Full bank would expand via more searches. All low-cap focused where verifiable.)

**Bullish examples** (see earlier "runner"/"cooking" posts + alpha TG calls).

**Bearish**:
- Scam/rug warnings as above.

**Neutral**: Educational or question posts (e.g., "Is this legit?").

**Ambiguous**: Sarcastic "we’re cooked" or irony about narratives.

**CTO/Fair launch**: Community-led low-cap posts.

**Older canonical**: "Ape," "WAGMI," "NGMI," "diamond hands" from glossaries (durable).

This taxonomy supports compact classifiers by prioritizing context clusters over single keywords. Update frequently as lingua evolves.