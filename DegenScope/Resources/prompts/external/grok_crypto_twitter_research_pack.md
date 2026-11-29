# Grok Live-X Research Pack for DegenScope

## Shared context and evidence rules

Run each request independently so one answer does not anchor the next. DegenScope is a
real-time intelligence system, not a trading bot. It receives Twitter/X webhooks in about
three seconds and combines tweets with live on-chain/market evidence to surface low-cap
tokens early on Telegram.

Scope:

- Low-cap cryptocurrencies and memecoins at or below USD 50 million market cap.
- Solana, BSC, TON, Base, and Ethereum where evidence exists.
- Exclude BTC, ETH, SOL, BNB, and any token demonstrably above USD 50 million at the
  event time.
- Focus on original tweets, quote tweets, and replies. Reposts may be studied as
  propagation/coordination evidence but are not independent alpha.
- Distinguish what a tweet means from whether the referenced token subsequently moved.

For every result:

1. State which claims came from live X retrieval, web research, GitHub research, or model
   memory.
2. Return tweet ID, author ID/handle, exact UTC timestamp, tweet kind, quoted/parent tweet
   IDs, URLs, query boundaries, and retrieval time whenever available.
3. Preserve exact tweet text where permitted. Do not paraphrase slang before recording
   the original text.
4. State omissions, pagination limits, inaccessible/deleted posts, API limitations, and
   uncertainty. “Not found” is not proof that a tweet did not exist.
5. Separate observation from interpretation. Do not infer coordination, payment, bot
   status, or causation without evidence.
6. Report sample sizes and avoid conclusions from a few viral anecdotes.
7. Prefer examples from the last 90 days, but include older canonical examples when they
   explain durable crypto-Twitter language or behavior.

Save each response as the suggested Markdown filename under
`Resources/prompts/external/`.

## Request 1: Crypto-Twitter semantic and lingua taxonomy

Suggested filename: `grok_ct_lingua_semantics.md`

Research the current language used on crypto Twitter/X for low-cap tokens and memecoins.
Build an evidence-backed taxonomy that can inform a compact semantic classifier without
turning individual keywords into deterministic alert gates.

Cover:

- Bullish/positive intent: launch discovery, explicit shill, endorsement, accumulation,
  conviction, catalyst expectation, CTO/community takeover, migration, listing, airdrop,
  partnership, lore/meta propagation, revival, “runner” claims, and early-call language.
- Bearish/negative intent: scam/rug warning, exploit, dev selling, liquidity withdrawal,
  honeypot, fake CA, impersonation, criticism, mockery, and expectations of a dump.
- Neutral/non-actionable: protocol/product documentation, educational discussion,
  portfolio mechanics, general market commentary, unrelated acronym use, news reporting,
  questions, disclaimers, and quoted text that the author does not endorse.
- Ambiguous styles: irony, sarcasm, brainrot, satire, coded language, euphemisms, memes,
  deliberate misspellings, emoji-only signals, image-dependent posts, quote-tweet
  commentary, reply context, and negation.
- Crypto-native terms whose meaning depends on context, including but not limited to:
  `send`, `sending`, `cook`, `cooking`, `cooked`, `runner`, `ticker is`, `CA`, `CTO`,
  `meta`, `lore`, `cult`, `community`, `bundled`, `jeeted`, `ape`, `bid`, `rotate`,
  `accumulate`, `raid`, `normies`, `ticker`, `floor`, `sendor`, `dev`, `KOL`, `alpha`,
  `stealth`, `fair launch`, `bonding`, `graduated`, and `migration`.

For each category and term:

- Give a concise crypto-native definition.
- Explain contexts that reverse or neutralize its apparent meaning.
- Provide multiple live-X examples with IDs and timestamps.
- Label author stance as `endorse`, `criticize`, `report`, `question`, `joke/satire`, or
  `unclear`.
- Label semantic target as `specific_low_cap_token`, `low_cap_narrative`,
  `protocol_product`, `major_asset`, `generic_crypto`, or `non_crypto`.
- Label expected directional claim as `bullish`, `bearish`, `neutral`, or `ambiguous`.
- State whether text alone was sufficient or image/quote/reply/on-chain context was
  required.
- Check the token’s approximate market cap at the tweet time and exclude examples above
  USD 50 million.

Conclude with:

- A compact ontology suitable for structured Groq output.
- High-risk words that must never be used as standalone positive evidence.
- Negation, sarcasm, and quote-stance patterns worth testing.
- A labeled evaluation bank of at least 100 diverse tweets, balanced across the semantic
  classes, with no duplicate/copied posts counted as independent examples.

## Request 2: Token resolution and ambiguity failure corpus

Suggested filename: `grok_ct_token_resolution_corpus.md`

Build a live-X failure corpus for mapping tweets to the correct low-cap token. The goal is
to prevent ordinary words, protocol features, reused tickers, knockoffs, and quoted text
from resolving to an unrelated live pair.

Include:

- Ordinary-word and acronym collisions such as DCA, SEND, BYTE, AI, USA, BASE, and other
  current examples.
- Multiple live tokens sharing the same ticker or near-identical names.
- Cashtag present but referring to a major asset, protocol concept, or non-token topic.
- A quoted tweet containing the token while the anchor criticizes or discusses something
  else.
- Replies whose meaning is impossible without the parent.
- Fake/wrong contract addresses, copied CAs, and impersonation.
- A real narrative without a token yet, followed by later token launches.
- Explicit low-cap ecosystem discussion comparable to the ANSEM example.

For each case return:

- Full anchor, quoted, and parent context with IDs.
- Candidate tokens/pairs that a lexical search would return.
- Correct interpretation and why.
- Chain, mint/contract, launchpad/lineage, market cap at tweet time, pair age, liquidity,
  and available 5-minute movement.
- A recommended decision:
  `alert_now`, `arm_for_market`, `accumulate_narrative`, or `abstain`.
- Evidence strength and reason codes.
- Whether exact CA, cashtag, semantic context, author identity, or on-chain evidence was
  decisive.

Conclude with at least 75 labeled cases and a proposed train/replay split that avoids
placing copied campaigns or the same token episode on both sides.

## Request 3: KOL, caller, and author-alpha research

Suggested filename: `grok_ct_author_alpha.md`

Research how author credibility should be measured for low-cap crypto-Twitter alerts.
Do not rank authors by followers or verification alone.

Study a diverse sample of callers, builders/founders, launchpads, traders, news accounts,
community accounts, reply-focused researchers, paid promoters, aggregators, and unknown
new accounts.

For each author, where evidence permits:

- Number of evaluable low-cap calls and sample period.
- Correct token-resolution rate.
- Median and distribution of lead time from tweet to launch or material movement.
- Token market cap/liquidity at tweet time.
- 5m, 15m, 60m, 4h, and 24h peak upside and drawdown.
- False associations, deleted posts, repeated promotions, and calls made after the move.
- Original/quote/reply breakdown.
- Independence from coordinated copy campaigns.
- Uncertainty and a conservative credible interval, not only a point score.

Investigate whether separate reputations are needed for:

- token identity precision;
- pre-launch/early discovery;
- narrative leadership;
- catalyst interpretation;
- movement follow-through;
- scam/risk warnings.

Recommend:

- Bayesian/hierarchical priors for sparse and new authors.
- Time decay and minimum sample sizes.
- Promotion/demotion rules for dynamic TwitterFetcher monitors.
- Exploration rules that can discover new high-alpha authors without flooding Telegram.
- Signals that should be features but never hard gates.

Return anonymized aggregate findings if naming individuals would create unsupported
accusations, but preserve verifiable IDs for factual tweet/outcome examples.

## Request 4: Organic propagation versus coordinated shilling

Suggested filename: `grok_ct_coordination_research.md`

Research measurable differences among organic low-cap discovery, launch-team propagation,
community raids, copy-trading/repost farms, paid KOL campaigns, and automated spam.
Use neutral labels such as `coordination_risk` unless payment, bot status, or malicious
intent is directly evidenced.

Analyze:

- Near-duplicate text and image reuse.
- Same CA/URL posted within 10, 30, 60, and 120 seconds.
- Distinct-author count versus genuinely independent wording/evidence.
- Repeated author cohorts across launches.
- Quote/reply/repost topology.
- Account age, username changes, follower/following patterns, and engagement normalized
  by audience size.
- Whether the earliest source is a builder, launchpad, caller, scraper, or copy account.
- On-chain timing: launch, first buys, liquidity, and market movement relative to the
  social burst.

Build positive and negative examples so legitimate launch announcements and organic
memetic spread are not mislabeled as manipulation.

Return:

- Feature definitions that can be computed incrementally within two seconds.
- Features suitable only for asynchronous analysis.
- Suggested windows and thresholds with sample sizes and uncertainty.
- Cases where coordination is itself useful early market evidence even though it should
  reduce author-independence weight.
- At least 30 labeled event timelines with tweet IDs and on-chain timestamps.

## Request 5: Comparable systems and implementation references

Suggested filename: `grok_social_event_system_references.md`

Research open-source repositories, papers, and production engineering write-ups relevant
to a low-latency crypto-Twitter plus on-chain event-intelligence system.

Prioritize concrete implementations of:

- hybrid exact/FTS/dense retrieval and reciprocal-rank fusion;
- compact local rerankers or cross-encoders;
- incremental social-event clustering with temporal decay;
- semantic stance/quote/reply interpretation;
- author reliability with uncertainty and delayed outcomes;
- coordinated-behavior graphs;
- logged propensities and counterfactual evaluation;
- online probability calibration;
- low-latency structured LLM classification.

For each candidate repository:

- Give the exact GitHub URL, license, last meaningful activity, language, architecture,
  dependencies, model sizes, benchmark claims, and why it is or is not applicable.
- Identify the smallest files/modules worth reviewing.
- Distinguish reusable techniques from code that would conflict with DegenScope’s
  SQLite-authoritative, Redis-optional, Python 3.12, strict-mypy, two-second architecture.
- Do not recommend autonomous trading agents or generic chatbot frameworks.

Conclude with a prioritized shortlist of repositories worth cloning into
`External_Projects_to_Reference/`, plus a separate list of papers to use only as design
evidence.
