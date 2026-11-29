**# Grok Crypto-Twitter Author-Alpha Research: Measuring Credibility for Low-Cap Alerts**

**DegenScope Context**: This document informs real-time intelligence filtering for low-cap tokens (≤$50M MC at event time) across Solana, BSC, TON, Base, ETH. Focus is on *independent alpha* from original/quote/reply tweets, not reposts or post-movement noise. Credibility scoring prioritizes verifiable early discovery over follower count or hype.

**Research Sources** (live X retrieval, web research, model synthesis):
- Web searches on KOL performance, track records (Ansem, Murad, etc.).
- X searches for caller patterns and examples.
- Studies on influencer impact, memecoin failure rates (~97% fail, low graduation), KOL economy.
- Aggregate findings anonymized where naming risks unsupported accusations; verifiable tweet examples preserved with IDs where accessible.
- Sample period emphasis: last ~90 days to 2+ years for durability. Sparse data common for new/unknown accounts.

**Key Challenges Observed**:
- High noise: Many "calls" are post-pump, coordinated, or paid promotions.
- Survivorship bias: Viral successes (e.g., WIF, BONK) dominate narratives; most low-caps go to zero quickly.
- Platform limits: Deleted posts, API pagination, inaccessible data mean "not found ≠ non-existent."
- Coordination evidence studied only as propagation (not causation without on-chain/wallet links).

## Diverse Author Archetypes and Credibility Metrics

Credibility is **multi-dimensional** and **context-specific**. Separate reputations recommended for:
- **Token identity precision**: Correct CA/ticker resolution (avoids false associations).
- **Pre-launch/early discovery**: Lead time to launch or material move (e.g., <1h ideal for degens).
- **Narrative leadership**: Seeding durable stories before consensus.
- **Catalyst interpretation**: Accurate read on news/events driving moves.
- **Movement follow-through**: Post-call price action attribution vs. market.
- **Scam/risk warnings**: Negative alpha (avoids rugs, high drawdowns).

**Core Metrics per Author** (where evidence permits; conservative intervals due to sparse samples):
- Evaluable low-cap calls (≤$50M MC at tweet).
- Correct resolution rate (% where token matches intent and moves materially).
- Lead time: Median/distribution (tweet → launch/move).
- MC/liquidity at tweet.
- Upside/drawdown windows: 5m/15m/60m/4h/24h peaks (median + distribution).
- Red flags: False associations, deletions, repeats, post-move calls, coordination.
- Tweet breakdown: Original/quote/reply %.
- Sample size & uncertainty: Bayesian credible intervals; min. 10-20 calls for stable estimates.

**Aggregate Patterns** (anonymized; n~hundreds of calls across samples):
- Top callers (e.g., established degens): ~40-60% "win" rate on material moves, but median upside skewed by rares (10-100x); most calls flat/negative. Lead times often minutes for early ones.
- New/unknown accounts: High variance; many 1-2 viral hits then noise. False positive rate high.
- Paid promoters/aggregators: Lower independence; repeated promotions common.
- Builders/founders: Better on narrative/catalyst but potential conflicts.
- Reply researchers: Strong on verification but slower lead times.
- Overall: 80%+ of promoted low-caps lose >70% quickly. KOL impact strongest on micro-caps but decays fast.

### Example Archetypes (Verifiable, Non-Exhaustive)

**Established KOL/Degen Caller** (e.g., @blknoiz06 - Ansem):
- Track record: Early on WIF (~520x reported), BONK (~80x), SOL low. Recent $ANSEM token influence.
- Strengths: Narrative timing, Solana ecosystem read. Many original calls.
- Caveats: Influence moves markets (self-fulfilling); admits most go to zero. Not every post is a "call."
- Metrics sketch (public reports): High lead on select hits; drawdowns common. Sample: Dozens of evaluable over years.

**Narrative Theorist** (e.g., @MustStopMurad):
- Focus: "Memecoin supercycle," cult communities. Early trend calls (e.g., lists with SPX6900, etc.).
- Strengths: Macro narrative leadership; portfolio performance evidence.
- Caveats: Broader predictions; personal holdings potential bias. Less micro-cap sniper.
- Metrics: Strong on longer-term upside for select; sample across cycles.

**Reply/Research Focused or New Accounts**:
- Often higher precision on verification but lower volume/lead. Unknowns show bursts (e.g., single 10-20x) then regression. Track via tools like on-chain attribution.
- Red flags common: Post-move, deletions, copy-paste campaigns.

**Launchpads/Traders/News**: Vary widely; builders stronger on project-specific but conflict risk. Aggregators flood with low-quality.

**Canonical Older Examples** (durable language/behavior):
- Early 2023-2024 Solana memecoin waves: Patterns of "degen" slang, rapid Pump.fun launches, KOL amplification. Many mirrored current coordination tactics.

**Omissions/Uncertainty**: No comprehensive public database of all calls (privacy, deletions). Studies show limited predictive edge for many influencers; event studies mixed. Sample sizes small per author; survivorship heavy. Retrieval time varies (~3s webhooks ideal).

## Recommendations for DegenScope Scoring & Monitoring

**Bayesian/Hierarchical Priors for Sparse/New Authors**:
- Start with population prior (e.g., base ~20-30% success on low-caps from aggregates).
- Update with author-specific evidence: Posterior = weighted by sample size.
- Hierarchical: Shrink toward archetype mean (e.g., new unknown → conservative prior).
- Formula sketch: Beta-Binomial or similar for win rates; time-decayed likelihood.

**Time Decay & Minimum Sample Sizes**:
- Exponential decay: Recent calls (last 30-90d) weighted highest; older fade.
- Min. 10-15 evaluable low-cap calls for promotion; 5+ for monitoring.
- Adaptive: New accounts get exploration weight but lower signal priority.

**Promotion/Demotion Rules for Monitors**:
- **Promote**: Consistent >40% resolution + positive lead-time median + low post-move % + independence (low quote/repost from same cluster). Risk warnings boost score.
- **Demote**: High false associations, deletions >10%, repeated promotions without results, evidence of paid/coordinated (wallet links, copy campaigns).
- Dynamic: Re-score periodically; threshold based on MC at call.

**Exploration Rules (Discover New Alpha Without Flood)**:
- Seed with diverse signals: Reply depth, on-chain first-mover correlation, narrative originality.
- Cluster detection: Favor outliers from known groups.
- Limit volume: Top-N per archetype + random exploration (e.g., 10-20% budget for unknowns with strong micro-signals like early replies + on-chain).
- Features as soft signals: Follower growth velocity, engagement quality (thoughtful vs. bot), cross-platform consistency. Never hard gates (e.g., no follower minimum).

**Signals as Features (Not Gates)**:
- On-chain buy timing relative to tweet.
- Tweet kind + quoted/parent context.
- Community response velocity (independent propagation).
- Risk language presence.
- Precision: Exact CA vs. vague ticker.
- Always pair with live on-chain/market evidence for DegenScope output.

**Implementation Notes**:
- Log per-alert: Tweet ID, author, timestamp (UTC), kind, URLs, retrieval time, sources.
- Preserve original text/slang.
- Separate: "Tweet observed X at MC Y" vs. "Interpreted as alpha because Z (evidence)."
- Report sample sizes, uncertainties, credible intervals (e.g., "Win rate 45% [30-60% 95% CI]").
- Tools: Leverage trackers like Cookie3/DexCheck for attribution; on-chain for verification.

**Filename**: grok_ct_author_alpha.md  
**Version Note**: Based on available 2024-2026 data; revisit quarterly. Not financial advice. DYOR.