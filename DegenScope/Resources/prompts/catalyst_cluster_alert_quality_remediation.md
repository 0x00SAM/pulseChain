Now I'll create a comprehensive implementation task prompt following the canonical structure:

# Implementation Task Prompt: Catalyst Cluster Alert Quality Remediation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `catalyst_cluster_quality_remediation_01`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Target Branch/Range:** `main` (current active branch)
- **Depends on:** Investigation findings from production alert analysis; volume spike (inline spike during implementation)
- **Parallel track:** none
- **Finding coverage:** Production catalyst cluster alerts showing irrelevant stem-tweet matches, weak corroboration gates, zero-volume copycats, poor formatting
- **Owner Intent / Done-when:** Catalyst cluster alerts fire only when stems match tweet content, copycats have minimum buy pressure, corroboration requires genuine multi-tweet or stem relevance, and Telegram formatting enables operator action
- **Allowed production change:** `src/degenscope_v2/catalyst/`, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/core/config.py`

## 2) Objective and Business Context

Production catalyst cluster alerts currently fire with low signal quality, creating operator noise and missed genuine opportunities. Four critical quality bugs were identified from live alert analysis:

**Root Cause Issues:**

1. **Weak corroboration gate** - Single tweet with five engagement fires alerts via early-exit path in corroboration gate
2. **No stem-tweet relevance validation** - Working-set join by stem or contract address does not verify tweet text mentions the stem (FOMO stem fires from CASHCAT tweet, bull stem from ANSEM tweet, ANSEM stem from Black Bull clone marketing)
3. **Volume is aggregate, not buy pressure** - DexScreener volume.m5 field maps to total USD volume including sells; no buy-only filter
4. **Short-stem substring pollution** - Stems like "bull", "ant", "fomo" pull $ANT, $ANTR, case variants as separate copycat entries
5. **Zero-volume copycats** - Tokens with vol5m equal to zero appear in alerts with no value to operators
6. **Launches vs Copycats mismatch** - Alert shows "Launches (5m): 2" (durable observation count) but lists six DexScreener search results including old/zero-volume pairs
7. **Poor Telegram formatting** - Plain text handles instead of profile links, symbols without mint addresses, raw volume numbers, tweet text duplication
8. **OG context incomplete** - OG selected via h1 movement but alert only shows m5 percent change which may be zero; mint, age, DexScreener URL unused
9. **Self-reply duplication** - Same author counted twice for quote/self-reply with text truncation mid-word

**Business Impact:**
Operators receive alerts for irrelevant narrative clusters, cannot quickly verify or act on copycat tokens, and lose trust in catalyst signal quality. Genuine narrative waves are buried in noise.

**User Requirements (validated):**

- Twitter handles must link to profiles for quick context
- Mint addresses must be copyable for trading
- Volume must be human-readable and represent buy pressure
- Zero-volume tokens must not appear
- Tweets must prove stem relevance
- Empty-copycat alerts must suppress entirely

## 3) Investigation Findings Matrix

| Finding                 | Evidence                                                                     | Severity | Status        | Module                                                                  |
| ----------------------- | ---------------------------------------------------------------------------- | -------- | ------------- | ----------------------------------------------------------------------- |
| Single weak tweet fires | `social_evidence_consumer.py` lines 59-60 early exit                         | P0       | repo-verified | `catalyst/social_evidence_consumer.py`                                  |
| No stem-tweet match     | Working-set join does not validate text contains stem                        | P0       | repo-verified | `catalyst/social_evidence_consumer.py`, `catalyst/cluster_evaluator.py` |
| Volume is total not buy | `cluster_enumerator.py` line 79 maps `vol.get("m5")` to `volume_m5_usd`      | P0       | repo-verified | `catalyst/cluster_enumerator.py`, `catalyst/og_scorer.py`               |
| Short-stem pollution    | `_parse_dex_pairs` uses `stem in sym.casefold()` substring match             | P1       | repo-verified | `catalyst/cluster_enumerator.py`                                        |
| Zero-volume copycats    | `rank_copycats_by_buy_metrics` has no volume floor                           | P0       | repo-verified | `catalyst/og_scorer.py`                                                 |
| Poor formatting         | Formatter shows symbols without mints, plain handles, raw numbers            | P1       | repo-verified | `alerting/message_formatter.py`                                         |
| OG incomplete context   | Formatter ignores `og_mint`, `og_age_hours`, `og_dexscreener_url` from model | P2       | repo-verified | `alerting/message_formatter.py`                                         |
| Tweet duplication       | Quotes/self-replies counted separately with text truncation                  | P2       | repo-verified | `catalyst/cluster_evaluator.py`                                         |

## 4) Codebase Anchors

**Required first-pass verification:**

- `AGENTS.md` — Python baseline, spike-first contract, verification gate
- `pyproject.toml` — Poetry tool versions
- `.cursor/rules/project-rules-and-memories.md` — Poetry execution, spike paths

**Core implementation modules:**

- `src/degenscope_v2/catalyst/social_evidence_consumer.py` — `passes_corroboration_gate`, `load_working_set_tweets`
- `src/degenscope_v2/catalyst/cluster_evaluator.py` — `_collect_tweets`, `_finalize_cluster_alert`, `_build_view`, `_on_cluster_fire`
- `src/degenscope_v2/catalyst/cluster_enumerator.py` — `enumerate_cluster`, `_parse_dex_pairs`, `_parse_gecko_pools`, `normalize_stem`
- `src/degenscope_v2/catalyst/og_scorer.py` — `rank_copycats_by_buy_metrics`, `select_og_member`
- `src/degenscope_v2/alerting/message_formatter.py` — `format_catalyst_cluster_message`, `escape_markdown_v2`, `escape_markdown_v2_inline_code`, `escape_markdown_v2_link_url`
- `src/degenscope_v2/core/config.py` — `CatalystClusterConfig` class

**Domain models:**

- `src/degenscope_v2/catalyst/models.py` — `CatalystClusterAlertViewModel`, `CatalystClusterTweetBullet`, `CatalystClusterCopycatLine`, `ClusterMember`, `TweetEvidence`

**Configuration:**

- **Config key:** `catalyst_cluster.min_copycat_volume_m5_usd` (new)
- **Config key:** `catalyst_cluster.min_stem_tweet_relevance_score` (new)
- **Config key:** `catalyst_cluster.suppress_alerts_without_copycats` (new)
- **Config key:** `catalyst_cluster.dedupe_tweet_authors` (new)

**Pattern references:**

- `src/degenscope_v2/social/tweet_embed.py` — `resolve_fxtwitter_status_url` for profile/status links
- `src/degenscope_v2/social/substrate_service.py` — working-set tweet evidence loading patterns
- `src/degenscope_v2/alerting/message_formatter.py` — existing alert formatters for inline code, link embedding patterns
- `src/degenscope_v2/intelligence/interpretation/entity_extractor.py` — stem extraction and normalization patterns

**Spike artifacts (inline during implementation):**

- `playground/tests/catalyst_volume_field_verification_spike.py` — verify DexScreener volume.m5 semantics (total vs buy-only)
- `playground/out/catalyst_volume_verification/spike_report.json` — verdict on buy pressure proxy

## 5) Scope Contract

### In Scope

**Corroboration Quality (P0):**

- Remove single-tweet early exit from corroboration gate
- Add stem-tweet text relevance validation before accepting working-set evidence
- Require either strong anchor tweet or multiple relevant tweets mentioning stem
- Deduplicate tweets by author when quotes/self-replies create duplicate bullets

**Volume and Copycat Filtering (P0):**

- Spike DexScreener volume.m5 field semantics (total vs buy USD)
- Add minimum volume threshold filter in copycat ranking
- Use transaction buy count as secondary sort when volume is aggregate
- Suppress alerts entirely when zero copycats remain after filtering

**Stem Matching Quality (P1):**

- Tighten DexScreener search result filtering to reduce short-stem pollution
- Validate stem appears as word boundary or significant token in symbol/name

**Telegram Formatting (P1):**

- Embed fxtwitter profile links in tweet author handles
- Display full mint addresses in inline code for copyability
- Format volume with K/M human-readable suffixes
- Show OG mint, age, and DexScreener link when available
- Remove tweet text from alert body (links with engagement only)
- Remove internal jargon like "Fast-path catalyst cluster surfacing"

**Configuration:**

- Add min_copycat_volume_m5_usd with default one thousand USD
- Add suppress_alerts_without_copycats with default true
- Add dedupe_tweet_authors with default true
- Add min_corroboration_tweet_stem_match_required with default true

### Out of Scope

- Groq semantic relevance validation (future enhancement)
- Multi-chain stem normalization differences
- Catalyst cluster OG selection algorithm changes beyond displaying full context
- GeckoTerminal volume field analysis (DexScreener is primary)
- Redis caching of enumerated clusters
- Historical alert re-evaluation or backfill

### Non-Goals

- Change cluster member registration or durable state logic
- Modify window thresholds or tier firing counts
- Add new alert triggers or analyzer lanes
- Change Argus budget rules for catalyst clusters

## 6) Behavior Contract

### Change 1: Strengthen Corroboration Gate (P0)

**Current behavior:**

- `passes_corroboration_gate` in `social_evidence_consumer.py` lines 59-60 returns True with reason "single_search_tweet" when any one tweet has engagement greater than or equal to min_corroboration_tweet_engagement (default five)
- This bypasses min_tweets_in_window requirement entirely
- Working-set tweets are loaded by stem or contract address with no validation that tweet text mentions the stem

**Required behavior:**

- Remove single-tweet early exit path from corroboration gate
- Require either anchor tweet with min_anchor_engagement OR at least min_tweets_in_window tweets with min_corroboration_tweet_engagement
- Add stem relevance validation: tweets from working set must contain stem as case-insensitive substring in text or quoted_text fields
- When stem relevance validation enabled, only count tweets toward corroboration if they mention the stem
- Preserve anchor tweet bypass when explicit anchor_tweet_id provided with sufficient engagement

**Pattern reference:**

- `src/degenscope_v2/social/stem_extract.py` — `normalize_stem` and cashtag patterns for text matching
- `src/degenscope_v2/intelligence/interpretation/entity_extractor.py` — stem extraction validation patterns
- Existing anchor engagement logic in `passes_corroboration_gate` lines 45-50 is correct pattern to preserve

**Integration:**

- Add config field `min_corroboration_tweet_stem_match_required` to `CatalystClusterConfig` with default true
- Pass config flag through `passes_corroboration_gate` signature
- Add `stem` parameter to `passes_corroboration_gate` for relevance validation
- Update call sites in `cluster_evaluator.py` `_on_cluster_fire` and `_recheck_pending_corroboration` to pass stem and config

**Risks:**

- May reduce alert volume significantly if most tweets do not mention stems
- Short stems may still have false positives (addressed separately in Change 4)
- Quoted text relevance may need additional validation if quotes are indirect

### Change 2: Add Volume Spike and Copycat Filtering (P0)

**Current behavior:**

- `cluster_enumerator.py` `_parse_dex_pairs` line 79 maps DexScreener response `volume.m5` field directly to `ClusterMember.volume_m5_usd`
- `rank_copycats_by_buy_metrics` in `og_scorer.py` has no minimum volume filter
- Docstring claims "rank by m5 buy volume" but implementation sorts by `volume_m5_usd` which may be total
- Tokens with zero volume appear in ranked list up to configured limit (default six)
- Alerts always fire even if ranked copycats list is empty after filtering

**Required behavior:**

- **Spike first:** Create `playground/tests/catalyst_volume_field_verification_spike.py` to verify DexScreener search API volume.m5 field semantics
- Spike must determine: Is volume.m5 buy-only USD, total USD (buys plus sells), or net USD (buys minus sells)
- Spike must examine whether txns.m5.buys count correlates with volume.m5 to validate buy pressure proxy
- Based on spike verdict, either use volume.m5 with confidence it represents buy pressure, OR implement buy-pressure proxy using txns.m5.buys as primary sort with volume.m5 as tiebreaker
- Add `min_volume_usd` parameter to `rank_copycats_by_buy_metrics` with default value from config
- Filter candidates where `volume_m5_usd` is None or less than threshold before sorting
- Update docstring to accurately reflect sort key (total volume or buy proxy)
- In `cluster_evaluator.py` `_finalize_cluster_alert`, check if ranked copycats list is empty after filtering
- When empty and `suppress_alerts_without_copycats` config is true, log suppression reason and return early without enqueuing alert

**Pattern reference:**

- Spike structure from `playground/tests/scopedex_ws_candidate_extraction_audit_spike.py` — live API probe with JSON artifact output
- Volume formatting in other alert formatters for human-readable K/M suffixes
- Alert suppression pattern in `cluster_evaluator.py` `_enqueue_alert` lines 499-511 for budget exhaustion

**Integration:**

- Add `min_copycat_volume_m5_usd` to `CatalystClusterConfig` with default one thousand float
- Add `suppress_alerts_without_copycats` to `CatalystClusterConfig` with default true boolean
- Update `cluster_evaluator.py` call to `rank_copycats_by_buy_metrics` to pass min_volume_usd from config
- Add structured log event `catalyst_alert_suppressed_empty_copycats` with cluster_key, stem, launches_count context
- Store spike verdict in `playground/out/catalyst_volume_verification/spike_report.json`

**Risks:**

- If volume.m5 is total and no buy-pressure proxy is viable, may need to defer buy-only filtering to future enhancement
- Suppressing alerts may hide genuine social catalyst signals when market data is weak
- Threshold of one thousand USD may be too high or low for different chains (config allows operator tuning)

### Change 3: Deduplicate Tweet Authors (P1)

**Current behavior:**

- `_collect_tweets` in `cluster_evaluator.py` loads tweets from anchor syndication and working-set substrate
- Deduplication happens by tweet_id only (lines 383-385)
- Self-replies and quote tweets from same author create separate bullets with partial text truncation

**Required behavior:**

- After collecting tweets and before ranking, deduplicate by author handle when config enabled
- Keep only highest-engagement tweet per author
- Apply deduplication before ranking by engagement and before view model bullet creation

**Pattern reference:**

- Existing tweet_id deduplication in `_collect_tweets` lines 383-385 shows set-based pattern
- Tweet ranking by engagement in `social_evidence_consumer.py` `rank_tweet_evidence` shows sort pattern

**Integration:**

- Add `dedupe_tweet_authors` boolean to `CatalystClusterConfig` with default true
- In `cluster_evaluator.py` `_collect_tweets`, after loading all tweets and before returning, apply author deduplication when config enabled
- Use author field from TweetEvidence as deduplication key
- Preserve original tweet_id deduplication to avoid different tweets with same id

**Risks:**

- May lose context if author posts multiple distinct relevant tweets
- Operator preference may vary; config allows disabling if multiple tweets per author are valuable

### Change 4: Tighten Short-Stem Filtering (P1)

**Current behavior:**

- `_parse_dex_pairs` in `cluster_enumerator.py` lines 52-53 accepts pair when `stem in sym.casefold()` or `stem in name.casefold()`
- This is pure substring match: "ant" matches $ANT, $ANTR, $ANTHROPIC, $elephant
- Short stems create high false positive rate

**Required behavior:**

- For stems of length three or fewer characters, require exact match after normalization OR match as word boundary
- Use word boundary regex pattern: stem must be surrounded by non-alphanumeric characters or start/end of string
- For stems longer than three characters, preserve existing substring match for partial ticker discovery
- Apply same logic to GeckoTerminal `_parse_gecko_pools` function for consistency

**Pattern reference:**

- `src/degenscope_v2/social/stem_tokens.py` — CASHTAG_RE and word boundary patterns
- `normalize_stem` in `cluster_enumerator.py` line 36 shows casefold and strip logic

**Integration:**

- Add helper function `_stem_matches_token` in `cluster_enumerator.py` module taking stem, target, min_exact_length parameters
- Apply in both `_parse_dex_pairs` and `_parse_gecko_pools` instead of simple substring check
- No config change needed; this is correctness fix not operator preference

**Risks:**

- May reduce discovery of legitimate variants for short stems
- Exact match may miss case-insensitive variations if normalization incomplete (test thoroughly)

### Change 5: Improve Telegram Formatting (P1)

**Current behavior:**

- `format_catalyst_cluster_message` in `alerting/message_formatter.py` shows plain text `@handle` in tweet bullets (lines 3328-3332)
- Copycat lines show symbol only without mint address (lines 3362-3369)
- Volume displayed as raw integer like "vol5m=10821"
- Tweet text included in alert body with separate URL section creating duplication
- OG model fields `og_mint`, `og_age_hours`, `og_dexscreener_url` exist but formatter ignores them
- Internal jargon "Fast-path catalyst cluster surfacing" included at alert end

**Required behavior:**

- **Tweet bullets:** Embed fxtwitter profile links in author handles using MarkdownV2 link syntax with proper escaping; format as `[handle](profile_url)` followed by link to tweet status
- **Consolidate tweet sections:** Remove tweet text entirely, show only fxtwitter status links with engagement metrics in parentheses
- **Copycat mint addresses:** Display full mint address in inline code using backticks for copyability; format as symbol followed by mint in code span
- **Volume formatting:** Create helper function to format volume with K suffix for thousands, M suffix for millions; show "vol5m=" followed by formatted value
- **OG context expansion:** When OG selected, show mint address in inline code, age in hours with one decimal, and embedded DexScreener chart link on symbol
- **Remove jargon:** Delete "Fast-path catalyst cluster surfacing" line from alert body; operators do not need internal lane metadata

**Pattern reference:**

- `resolve_fxtwitter_status_url` in `social/tweet_embed.py` for status URL construction
- Profile URL pattern is `https://fxtwitter.com/{handle}` where handle has leading at-sign stripped
- Existing inline code escaping in `escape_markdown_v2_inline_code` function
- Existing link URL escaping in `escape_markdown_v2_link_url` function
- Social substrate alert formatting may have similar patterns for tweet link display

**Integration:**

- Add `_format_human_volume` helper function in `message_formatter.py` module taking float, returning string with K/M suffix
- Update tweet bullet loop to use embedded profile and status links with engagement only
- Remove separate "Matching Known Tweets" section as redundant
- Update copycat loop to include full mint in backticks and formatted volume
- Add OG section conditional block displaying mint, age, and chart link when og_mint is not None
- Remove speed_context line from final message assembly

**Risks:**

- Telegram MarkdownV2 escaping is fragile; test thoroughly with production-like alert payloads
- Long mint addresses may wrap awkwardly in mobile Telegram clients
- Removing tweet text may lose context for operators who skim alerts without clicking links

### Change 6: Configuration Additions (P0)

**Required config fields in CatalystClusterConfig:**

- `min_copycat_volume_m5_usd`: float, default one thousand, ge zero, description "Minimum 5m volume USD for copycat inclusion"
- `suppress_alerts_without_copycats`: bool, default true, description "Suppress alerts when no copycats meet volume threshold"
- `dedupe_tweet_authors`: bool, default true, description "Keep only highest-engagement tweet per author"
- `min_corroboration_tweet_stem_match_required`: bool, default true, description "Require working-set tweets mention stem in text"

**Pattern reference:**

- Existing `CatalystClusterConfig` in `core/config.py` lines 1408-1428 shows Pydantic Field pattern with constraints and descriptions

**Integration:**

- Add fields to `CatalystClusterConfig` class with Field descriptors
- All defaults must align with desired production behavior (strict quality filtering)
- Operator can relax constraints in `config/config.yaml` if needed for specific discovery scenarios

**Risks:**

- Config changes require deployment coordination if defaults differ from current implicit behavior
- Overly strict defaults may suppress legitimate alerts initially until operators tune thresholds

## 7) Spike Contract

**Required spike:** Volume field semantics verification

**Script location:** `playground/tests/catalyst_volume_field_verification_spike.py`

**Hypothesis to test:**
DexScreener search API response field `volume.m5` represents buy-only USD volume, enabling direct use as buy pressure filter.

**Alternative hypothesis:**
If `volume.m5` is total or net volume, determine whether `txns.m5.buys` count provides sufficient buy pressure proxy when combined with total volume as tiebreaker.

**Spike execution:**

- Query DexScreener search API for several known active stems with mixed buy/sell pressure
- Parse response pairs and extract `volume.m5`, `volume.h24`, `txns.m5.buys`, `txns.m5.sells` fields
- Compare volume values with transaction counts to infer volume semantics
- Check if buy transaction count correlates with volume magnitude for buy-pressure validation
- Examine whether pairs with high sells have high volume.m5 to confirm total vs buy-only

**Artifacts:**

- `playground/out/catalyst_volume_verification/spike_report.json` — hypothesis verdict, field semantics conclusion, recommended sort key
- `playground/out/catalyst_volume_verification/sample_pairs.json` — redacted sample responses showing volume and transaction fields

**Decision criteria:**

- **PROCEED with volume.m5 as buy filter:** If spike proves volume.m5 is buy-only or strongly correlates with buy transactions
- **PROCEED with buy proxy:** If volume.m5 is total but txns.m5.buys count provides reliable buy pressure ranking
- **HOLD:** If neither volume.m5 nor transaction count provides buy pressure signal; request operator guidance on threshold semantics

**Integration:**
After spike verdict, update `rank_copycats_by_buy_metrics` sort key to match proved semantics. If buy-only confirmed, sort by volume descending. If total volume confirmed, sort by buy transaction count descending with volume as secondary key.

## 8) Implementation Rules

**Bounded atomic changes:**

- Implement corroboration gate changes, volume spike, filtering, and formatting as separate commits when practical
- Do not refactor unrelated cluster registry or enumeration logic
- Preserve existing public function signatures where possible; add optional parameters with defaults for backward compatibility

**Secrets and configuration:**

- All thresholds and behavior flags must be configurable in `CatalystClusterConfig`
- No hardcoded magic numbers in filtering or ranking logic
- Config defaults must produce strict quality behavior matching requirements

**Persistence and authority:**

- No changes to SQLite catalyst cluster tables or durable state
- No Redis caching additions (optional acceleration deferred)
- Preserve existing cluster member registration and tier firing logic

**Structured logging:**

- Add low-cardinality log events for new suppression and filtering paths
- Include cluster_key, stem, chain_id, reason codes in context
- Do not log full mint addresses or sensitive tweet content

**Type safety:**

- Maintain strict mypy compliance
- Add complete parameter and return annotations for new functions
- Use explicit None checks before accessing optional model fields

**Testing:**

- Add focused tests for corroboration gate with stem relevance scenarios
- Add tests for volume filtering edge cases (None, zero, threshold boundary)
- Add tests for author deduplication preserving highest engagement
- Add tests for short-stem exact match vs substring behavior
- Add tests for Telegram formatter with embedded links and inline code
- Add test for alert suppression when copycats list empty after filtering

**Cite full Python baseline from AGENTS.md** for imports, formatting, typing, secrets, logging, resource ownership, and verification gates.

## 9) Verification Plan

**Mandatory source gates:**

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

**Focused unit tests:**

```bash
poetry run pytest -q tests/test_catalyst_cluster_formatter.py
poetry run pytest -q tests/test_catalyst_og_scorer.py
poetry run pytest -q -k "catalyst" tests/
```

**Spike execution:**

```bash
poetry run python playground/tests/catalyst_volume_field_verification_spike.py
```

**Task-specific assertions:**

**Corroboration gate:**

- Single tweet with five engagement does NOT pass when min_tweets_in_window is two and stem_match_required is true
- Anchor tweet with seventy-seven engagement DOES pass regardless of other tweets
- Two tweets each with five engagement and both mentioning stem DOES pass
- Two tweets each with five engagement but neither mentioning stem does NOT pass when stem_match_required is true

**Volume filtering:**

- Copycat with None volume_m5_usd excluded from ranked list
- Copycat with zero volume_m5_usd excluded from ranked list
- Copycat with nine hundred ninety-nine volume_m5_usd excluded when threshold is one thousand
- Copycat with one thousand volume_m5_usd included when threshold is one thousand
- Alert suppressed when ranked list becomes empty after filtering and config is true

**Short-stem matching:**

- Stem "ant" (three chars) matches $ANT exactly but NOT $ANTR or $ANTHROPIC
- Stem "bull" (four chars) matches $BULL and $BULLISH via substring
- Stem "fomo" matches $FOMO exactly and $FOMONOMICS via substring

**Author deduplication:**

- Two tweets from same author, one with ten engagement and one with fifty, keeps only fifty-engagement tweet
- Tweets from different authors both preserved

**Telegram formatting:**

- Handle rendered as MarkdownV2 link to fxtwitter profile
- Mint address appears in backticks with full address
- Volume one thousand two hundred fifty shows as "1.2K"
- Volume two million three hundred forty-five thousand shows as "2.3M"
- OG section includes mint in code, age in hours, and DexScreener link when og_mint exists
- No "Fast-path catalyst cluster surfacing" text in final message

**If verification fails:**
Record exact failure command, output, and whether failure is pre-existing or introduced by this change. Do not call change clean by omitting failed gate.

## 10) Acceptance Evidence Contract

Follow `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` and section eight of `Resources-tracked/prompts/prompt_structure.md`.

**Minimum final report format:**

1. Implemented changes — file paths and intent per change
2. Behavior delta — before/after for each finding with negative guarantees
3. Evidence — gate commands, test output, spike artifact paths (no secrets)
4. Source claims re-verified — confirm all referenced paths, symbols, line numbers match live code
5. Discrepancies — none expected; record if any prompt claims disagree with code reality
6. Risks and follow-ups — concrete next work only (no speculation)
7. Python baseline results — mypy, black, ruff output for changed files; annotate pre-existing failures

**Acceptance criteria:**

1. Corroboration gate no longer accepts single weak tweet without stem relevance
2. Volume spike completed with verdict on volume.m5 semantics
3. Copycats filtered by minimum volume threshold from config
4. Alerts suppressed when no copycats meet threshold
5. Short stems use exact or word-boundary match
6. Tweet authors deduplicated by engagement
7. Telegram formatting shows profile links, copyable mints, human-readable volume, full OG context
8. Configuration fields added with documented defaults
9. All mypy strict checks pass for changed modules
10. Focused tests pass for corroboration, filtering, formatting, deduplication

## 11) Deliverables

**Implementation modules:**

- `src/degenscope_v2/catalyst/social_evidence_consumer.py` — strengthened corroboration gate with stem relevance
- `src/degenscope_v2/catalyst/og_scorer.py` — volume filtering in copycat ranking
- `src/degenscope_v2/catalyst/cluster_evaluator.py` — author deduplication, alert suppression when copycats empty
- `src/degenscope_v2/catalyst/cluster_enumerator.py` — tightened short-stem matching
- `src/degenscope_v2/alerting/message_formatter.py` — improved Telegram formatting with links, mints, volume
- `src/degenscope_v2/core/config.py` — catalyst config field additions

**Tests:**

- Focused unit tests for corroboration gate scenarios
- Volume filtering edge case tests
- Author deduplication tests
- Short-stem matching tests
- Telegram formatter tests with link and inline code validation

**Spike artifacts:**

- `playground/tests/catalyst_volume_field_verification_spike.py` — volume semantics probe
- `playground/out/catalyst_volume_verification/spike_report.json` — hypothesis verdict
- `playground/out/catalyst_volume_verification/sample_pairs.json` — redacted DexScreener responses

**Chat deliverables:**

- Forensic narrative explaining spike findings and volume field semantics
- Before/after alert examples showing quality improvement
- Operator guidance on config threshold tuning

## 12) Requirement Traceability

| Requirement                              | Implemented                                 | Verified                    | Gaps / Follow-up |
| ---------------------------------------- | ------------------------------------------- | --------------------------- | ---------------- |
| Remove single-tweet corroboration bypass | `social_evidence_consumer.py` gate logic    | Unit tests, mypy            | None             |
| Add stem-tweet relevance validation      | `social_evidence_consumer.py` text matching | Unit tests with stems       | None             |
| Spike volume field semantics             | `catalyst_volume_verification_spike.py`     | Spike artifact verdict      | None             |
| Filter copycats by minimum volume        | `og_scorer.py` ranking function             | Unit tests, edge cases      | None             |
| Suppress empty-copycat alerts            | `cluster_evaluator.py` finalize logic       | Integration test            | None             |
| Tighten short-stem matching              | `cluster_enumerator.py` parse functions     | Unit tests with short stems | None             |
| Deduplicate tweet authors                | `cluster_evaluator.py` collect tweets       | Unit tests                  | None             |
| Embed Twitter profile links              | `message_formatter.py` bullet loop          | Formatter tests             | None             |
| Show copyable mint addresses             | `message_formatter.py` copycat loop         | Formatter tests             | None             |
| Format volume human-readable             | `message_formatter.py` helper function      | Formatter tests             | None             |
| Show full OG context                     | `message_formatter.py` OG section           | Formatter tests             | None             |
| Add configuration fields                 | `config.py` CatalystClusterConfig           | Config validation           | None             |

**Cross-cutting verification:**

- Matches investigation findings without scope drift
- No duplicate parallel logic where shared helper exists
- Taxonomy uses canonical catalyst terms
- Configuration allows operator tuning without code changes
- No secrets or unbounded data in logs
- Alert contract consistent with other ScopeDex lanes

## 13) Mandatory Claim Verification Gate

Before writing or changing code, re-open every path and symbol named in this prompt. Line numbers may have shifted since prompt authoring. Confirm the following against live branch:

**Module paths:**

- `src/degenscope_v2/catalyst/social_evidence_consumer.py` exists with `passes_corroboration_gate` function
- `src/degenscope_v2/catalyst/cluster_evaluator.py` exists with `_collect_tweets`, `_finalize_cluster_alert`, `_build_view` methods
- `src/degenscope_v2/catalyst/cluster_enumer
