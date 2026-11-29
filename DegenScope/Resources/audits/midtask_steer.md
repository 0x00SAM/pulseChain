# Mid-Task Steering — Redefine the AI Intent Layer Around **Social Market Intelligence**, Not "Memecoin Launch Detection"

## Context

After reviewing the current implementation direction and the evolving 2026 Social–Market Intelligence architecture, we have identified a fundamental product-model mismatch.

The current AI layer is still framed around:

> "Is this tweet announcing a memecoin launch?"

This is **too narrow** and no longer represents what DegenScope is actually trying to accomplish.

The architecture has evolved into a **social market intelligence engine** whose purpose is to discover **early actionable market catalysts** for low-cap crypto assets (primarily memecoins, launchpad tokens and emerging narratives), not merely identify launch announcements.

This distinction is extremely important because many of our highest-quality alerts are **not launches**.

Examples include:

* Existing low-cap token receives endorsement from a respected KOL.
* Narrative begins forming before copycat deployments.
* Ecosystem announcement creates new liquidity rotation.
* Community takeover (CTO).
* Migration.
* Listing.
* Quote tweet containing the actual catalyst.
* Existing token suddenly receives coordinated attention.

The AI should therefore classify **market actionability**, not simply **launch intent**.

---

# Product Objective (Revised)

The AI layer should answer:

> **"Does this tweet contain actionable social-market intelligence capable of creating or explaining early price discovery, attention, liquidity or movement for a low-cap cryptocurrency?"**

NOT

> "Is this announcing a memecoin launch?"

Launch announcements are only one subtype.

---

# Design Principles

The AI should behave like an experienced Crypto Twitter trader.

It should understand that Crypto Twitter language is domain-specific.

Examples:

* CTO
* CA
* Mint
* Jeet
* Cabal
* Farm
* Max bid
* Narrative
* Rotation
* Copycat
* Runner
* Meta
* Bags
* Pump.fun
* LaunchLab
* Virtuals
* Moonshot
* Graduated
* KOL endorsement

These are not random slang terms.

They are domain concepts.

Likewise, generic sentiment ("positive" vs "negative") is **not** useful.

Instead, the AI should classify **market significance**.

---

# Desired Mental Model

The model should think like this:

> "Will this tweet reasonably cause or explain movement in a low-cap crypto asset?"

Not:

> "Is this bullish?"

Not:

> "Is this a launch?"

---

# Primary Categories

The AI should recognize multiple actionable categories.

These are examples rather than a closed ontology.

## 1. New Launch

Examples

* new deployment
* launch announcement
* explicit CA
* mint
* tradeable
* live

---

## 2. Existing Token Catalyst

Examples

* respected KOL endorsement
* major influencer conviction
* whale attention
* ecosystem support
* renewed interest

These are **not launches** but may be highly actionable.

---

## 3. Narrative Formation

Examples

* new AI narrative
* Virtuals trend
* ecosystem rotation
* emerging meme
* copycat opportunity
* new meta

These often precede multiple deployments.

---

## 4. Ecosystem Catalyst

Examples

* integrations
* listings
* migrations
* CTO
* protocol announcements
* launchpad announcements

---

## 5. Non-Actionable

Examples

* macro BTC commentary
* ETH price discussion
* stock market
* politics
* sports
* generic motivation
* memes
* engagement farming
* disclaimers

---

# Quote Tweet Handling

Quote tweets should be considered first-class context.

Many actionable tweets look like:

Anchor:

"NFA"

Quoted tweet:

Launch announcement
CA
Mint
Tradeable

The quoted content contains the signal.

The anchor often contains none.

The AI should therefore reason over both texts simultaneously.

---

# Desired Output Philosophy

Rather than asking:

> Is this a launch?

The AI should determine:

* Is this actionable?
* Why?
* What kind of market signal is this?
* Is the information novel?
* Does it require quote context?
* Should deterministic downstream logic continue?

---

# Proposed Compact System Prompt

Replace the existing prompt with the following concept.

```text
You classify whether a tweet contains actionable social-market intelligence for a low-cap cryptocurrency.

The objective is NOT limited to detecting new memecoin launches.

The objective is to identify tweets that can reasonably create, accelerate, or explain early market movement, liquidity, attention, deployment, narrative formation, or price discovery for an existing or newly emerging low-cap crypto asset.

Think like an experienced Crypto Twitter trader.

Crypto-native concepts such as CA, mint, CTO, launchpad, Pump.fun, Virtuals, LaunchLab, KOL endorsements, copycats, narratives, ecosystem rotations and community takeovers are meaningful market signals.

Positive signals include:

• New token launches
• Existing token catalysts
• High-conviction KOL endorsements
• Contract addresses
• Mint addresses
• Tradeable launches
• Listings
• CTO announcements
• Ecosystem announcements
• Narrative formation
• Copycat opportunities
• Quote tweets containing launch context

Negative signals include:

• Generic BTC/ETH/SOL price discussion
• Macro commentary
• Equities
• Political commentary
• Sports
• Generic motivation
• Engagement farming
• Memes without actionable information
• Disclaimers alone (NFA/DYOR)
• Inferred tokens not explicitly supported by the tweet or quoted context

Quote tweets should be treated as authoritative context when they contain the actionable information.

The task is to classify market actionability, not sentiment.

If uncertain, abstain.

Return ONLY JSON.
```

---

# Proposed Output Schema

The existing schema should evolve beyond launch intent.

Recommended schema:

```json
{
  "actionable": true,
  "abstain": false,
  "market_signal_type": "launch|existing_token_catalyst|narrative_seed|ecosystem|listing|migration|copycat|macro|equities|political|sports|spam|other",
  "actionability": "none|low|medium|high",
  "novel_information": true,
  "requires_quote_context": false,
  "attention_driver": "launch|major_kol|community|listing|ecosystem|wallet_activity|viral|copycat|narrative|technical|macro",
  "reason_codes": [
    "quoted_launch_context",
    "explicit_ca",
    "crypto_native_author",
    "high_conviction_language"
  ]
}
```

---

# Important Clarification

This AI layer is **not** responsible for deciding whether Telegram should receive an alert.

It is one decision component within the broader deterministic pipeline.

Deterministic systems remain responsible for:

* candidate extraction
* pair resolution
* liquidity filters
* chain validation
* engagement thresholds
* movement confirmation
* duplicate suppression
* scoring

The AI's responsibility is to provide **structured semantic understanding** that deterministic rules cannot reliably infer.

---

# Architectural Goal

The AI should become a **Market Intelligence Classifier**, not a **Launch Detector**.

That aligns with the long-term direction of DegenScope's Social–Market Intelligence Stack, including:

* Movement-first routing.
* Reverse-stem leading indicators.
* Catalyst clustering.
* Quote-aware reasoning.
* Social evidence enrichment.
* Existing-token catalysts.
* Narrative detection.
* Early market intelligence for low-cap crypto assets.

This steering supersedes previous assumptions that the AI layer exists solely to detect memecoin launches.
