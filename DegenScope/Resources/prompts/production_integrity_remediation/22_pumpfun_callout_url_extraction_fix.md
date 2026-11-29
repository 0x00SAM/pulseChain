# Pump.fun Callout URL Token Extraction Fix

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_22`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Target Branch/Range:** `main`
- **Depends on:** None (standalone bugfix)
- **Parallel track:** None
- **Finding coverage:** Social intelligence alert CA mismatch incident (2094329629708284003)
- **Owner Intent / Done-when:** TwitterFetcher adapter correctly extracts token addresses from all pump.fun URL patterns including `/callouts/` URLs, preventing wrong-token alerts when users share callout links
- **Allowed production change:** `src/degenscope_v2/social/twitterfetcher_adapter.py`, focused tests

## 2) Objective and Business Context

On August 31, 2026, an intelligence alert fired for tweet 2094329629708284003 showing the wrong token address. The tweet author shared a pump.fun callout URL (`https://pump.fun/callouts/8KAPV5bS26u6kvQ4S8o6Fef8Wh7u5iqJWXWyTgzPpump/...`) with cashtag `$COT`, but the system selected a different token with the same symbol (`HSMR1Uj5GSgKMFdJgtbLoFhzBqpZPmuXg79ZKJRdpump`) because the callout URL pattern was not recognized by the extraction regex.

Twitter's syndication API provides expanded URLs in the entities object. A comparison tweet (2094326021592125587) with a standard `/coin/` URL was correctly extracted, proving that the extraction logic works for standard patterns but fails for callout URLs.

The current regex pattern `_LAUNCHPAD_PATH_MINT_RE` in `src/degenscope_v2/social/twitterfetcher_adapter.py` only matches `/coin/` and `/token/` paths. Pump.fun also generates `/callouts/{token_address}/{callout_id}` URLs that need to be supported to prevent token address mismatches when users share these links.

This is a P0 fix because wrong token addresses in alerts erode user trust and can lead to incorrect trading decisions when operators act on alerts.

## 3) Investigation Findings Matrix

| Finding                        | Evidence                                                                                            | Status        | Impact                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------ |
| Callout URL not extracted      | Tweet 2094329629708284003 had `/callouts/` URL, `cas_json` was empty in `intelligence_observations` | repo-verified | Wrong token selected via cashtag fallback  |
| Standard coin URL works        | Tweet 2094326021592125587 had `/coin/` URL, correct CA extracted to `cas_json`                      | repo-verified | Existing pattern is correct but incomplete |
| Regex pattern incomplete       | `_LAUNCHPAD_PATH_MINT_RE` at line 777-782 only matches `/coin/` and `/token/`                       | repo-verified | Missing `/callouts/` pattern support       |
| Twitter provides expanded URLs | Syndication API entities.urls contains expanded_url with full path                                  | repo-verified | Data is available for extraction           |

## 4) Codebase Anchors

**Required first-pass:**

- `AGENTS.md` — Python baseline, spike-first workflow, verification gates
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — Lines 777-806, `_LAUNCHPAD_PATH_MINT_RE` and `_extract_launchpad_url_addresses` function
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — Line 216-289, `extract_deterministic_social_signal` function that calls URL extraction
- `src/degenscope_v2/intelligence/observations.py` — `SocialObservation` model with `cas` field
- `src/degenscope_v2/intelligence/observation_ingest.py` — Lines 390-414, where parsed addresses become observation `cas` field

**Database evidence:**

- **Table:** `intelligence_observations` columns `observation_id`, `cas_json`, `cashtags_json`, `entities_json`
- **Query verification:** `SELECT observation_id, cas_json, cashtags_json FROM intelligence_observations WHERE observation_id IN ('2094329629708284003', '2094326021592125587')`

**Pattern references:**

- **Working extraction:** Tweet 2094326021592125587 with expanded_url `https://pump.fun/coin/6Z5Sa23zqEmPv6qP4sh2Uw4ZhX9Xv4kRCwuKmjympump` correctly extracted
- **Failed extraction:** Tweet 2094329629708284003 with expanded_url `https://pump.fun/callouts/8KAPV5bS26u6kvQ4S8o6Fef8Wh7u5iqJWXWyTgzPpump/d301a17f-904a-4078-ad6f-3a1ecb7ea379` not extracted
- **Existing launchpad patterns:** `bags.fm`, `four.meme`, `pump.tires` URL patterns in same regex

## 5) Scope Contract

### In Scope

- Extend `_LAUNCHPAD_PATH_MINT_RE` regex pattern to match pump.fun `/callouts/{token_address}/{callout_id}` URL structure
- Verify extraction logic in `_extract_launchpad_url_addresses` correctly processes callout URLs through existing Solana address validation
- Add focused tests demonstrating both `/coin/` and `/callouts/` URL extraction
- Confirm database persistence flow from TwitterFetcher webhook through `extract_deterministic_social_signal` to `intelligence_observations.cas_json`

### Out of Scope

- Changes to other launchpad URL patterns (bags.fm, four.meme, pump.tires)
- TwitterFetcher webhook ingestion logic or syndication client
- Token linker candidate selection logic
- Intelligence decision-making or alert delivery logic
- Provider crypto meta.crypto.matches handling (separate TwitterFetcher upstream concern)

### Non-Goals

- Do not add support for other pump.fun URL patterns without evidence they exist and cause issues
- Do not change existing `/coin/` or `/token/` extraction behavior
- Do not modify the broader social signal extraction pipeline beyond the URL regex pattern

## 6) Behavior Contract

### Current Behavior

The regex pattern `_LAUNCHPAD_PATH_MINT_RE` at lines 777-782 of `src/degenscope_v2/social/twitterfetcher_adapter.py` matches:

```
(?:pump\.fun|pumpfun\.com|bags\.fm|four\.meme|pump\.tires)/(?:coin/|token/)?([1-9A-HJ-NP-Za-km-z]{32,44})\b
```

This pattern requires the path to start with `/coin/` or `/token/` (optional due to `?` quantifier), followed immediately by a 32-44 character base58 Solana address. The `/callouts/` path is not recognized because:

1. The pattern expects the token address immediately after the domain or after `/coin/` or `/token/`
2. `/callouts/` is not in the alternation group
3. The callout URL has the structure `/callouts/{token}/{uuid}` where the token comes before the UUID

When a callout URL is processed:

- `_extract_urls` extracts the expanded URL from Twitter entities
- `_extract_launchpad_url_addresses` iterates over URLs with `_LAUNCHPAD_PATH_MINT_RE.finditer(url)`
- The regex does not match, so no addresses are extracted
- The resulting `SocialAddressExtraction` list is empty
- `extract_deterministic_social_signal` returns parsed signal with empty `addresses` list
- Only cashtag extraction succeeds, populating `cashtags` field
- Intelligence observation is persisted with empty `cas_json` and only the cashtag in `cashtags_json`
- Token linker searches market pairs by cashtag symbol only
- A different token with matching symbol but wrong address is selected

### Required Behavior

The regex pattern must recognize pump.fun `/callouts/{token_address}/{callout_id}` URLs and extract the token address from the path. The token address segment appears immediately after `/callouts/` and before the callout UUID.

After the fix:

- Callout URLs like `https://pump.fun/callouts/8KAPV5bS26u6kvQ4S8o6Fef8Wh7u5iqJWXWyTgzPpump/d301a17f-904a-4078-ad6f-3a1ecb7ea379` are matched
- The token address `8KAPV5bS26u6kvQ4S8o6Fef8Wh7u5iqJWXWyTgzPpump` is extracted via capture group
- `_solana_address_extraction` validates and normalizes the address
- The validated address is included in the `addresses` list returned by `_extract_launchpad_url_addresses`
- The address flows through to `cas` field in `SocialObservation`
- Database record has correct address in `cas_json`
- Intelligence decision associates the tweet with the correct token from the URL
- Cashtag symbol matching still occurs but is supplemented by explicit CA from URL

**Pattern reference:** `src/degenscope_v2/social/twitterfetcher_adapter.py` lines 777-806 — existing launchpad URL extraction pattern using regex matching, address validation through `_solana_address_extraction`, deduplication via `seen` set, and return of validated `SocialAddressExtraction` list with `reason_code="launchpad_url_mint_extracted"`.

### Regex Pattern Design

The updated pattern must:

- Preserve existing `/coin/` and `/token/` matching behavior
- Add `/callouts/` as a new recognized path pattern
- Extract the token address from the first path segment after `/callouts/`
- Use the same base58 Solana address character class and length constraints
- Maintain word boundary anchoring to prevent partial matches
- Support case-insensitive domain matching (existing `re.IGNORECASE` flag)

The pattern structure should expand the path alternation to include `callouts/` alongside `coin/` and `token/`, with appropriate capture group placement to extract the address segment regardless of which path pattern matches.

**Pattern reference:** `src/degenscope_v2/social/twitterfetcher_adapter.py` lines 786-806 `_extract_launchpad_url_addresses` — the function iterates over all URLs, applies regex matching, validates each captured address through `_solana_address_extraction`, deduplicates by normalized address, and returns the extraction list. The callout pattern must integrate into this existing flow without requiring structural changes to the function.

### Validation and Integration

After regex extraction, the existing validation flow must process callout-extracted addresses identically to coin-extracted addresses:

- Captured raw address string is passed to `_solana_address_extraction(raw, None, None)`
- Solana pubkey validation via `Pubkey.from_string` ensures address validity
- `TokenIdentity.from_address("solana", normalized)` creates canonical identity
- `SocialAddressExtraction` object is created with `reason_code="launchpad_url_mint_extracted"`
- Deduplication via `seen` set prevents duplicate addresses from same tweet
- Extraction is appended to return list and flows to `extract_deterministic_social_signal`

**Pattern reference:** `src/degenscope_v2/social/twitterfetcher_adapter.py` lines 577-607 `_solana_address_extraction` — validates Solana address format, creates `TokenIdentity`, returns `SocialAddressExtraction` with normalized address and identity key. This validation layer provides the type safety and normalization that allows callout-extracted addresses to integrate seamlessly.

### Downstream Consumption

The extracted addresses from callout URLs must flow through the same pipeline as coin URL addresses:

- `extract_deterministic_social_signal` receives the extraction list as `addresses` parameter
- Addresses are added to `ParsedSocialSignal.addresses` list
- Reason code `"launchpad_url_mint_extracted"` is appended to `reason_codes`
- Signal confidence and fast-lane priority are set based on address presence
- In `normalize_twitterfetcher_webhook`, parsed signal becomes part of adapter result
- Intelligence observation ingest reads `parsed.addresses` and populates `cas` list
- `SocialObservation` model stores normalized addresses in `cas` field
- Persistence layer serializes to `cas_json` column in `intelligence_observations` table
- Intelligence interpretation reads `observation.cas` for exact CA matching
- Token linker uses exact CA as `AssociationBasis.EXACT_CA` with highest priority

**Pattern reference:** `src/degenscope_v2/intelligence/observation_ingest.py` lines 390-414 — addresses from parsed signal become observation `cas` list, which flows to intelligence decision-making with `AssociationBasis.EXACT_CA` priority when available.

## 7) Implementation Rules

- Read the current `_LAUNCHPAD_PATH_MINT_RE` pattern and `_extract_launchpad_url_addresses` function before making changes
- Verify that test URLs from both working (2094326021592125587) and failing (2094329629708284003) tweets are available for test fixtures
- Use the existing address validation flow through `_solana_address_extraction` without modification
- Preserve all existing launchpad domain patterns (bags.fm, four.meme, pump.tires)
- Maintain the existing `reason_code="launchpad_url_mint_extracted"` for all launchpad URL extractions
- Keep deduplication logic via `seen` set unchanged
- Follow `AGENTS.md` Python baseline: absolute imports rooted at `degenscope_v2`, type annotations, 88-column formatting, double quotes
- No changes to TwitterFetcher webhook adapter entry points, observation models, or intelligence interpretation logic
- No changes to broader social signal extraction beyond the single regex pattern fix

## 8) Verification Plan

### Pre-Implementation Verification

Before implementing changes, verify current behavior with these commands:

```bash
# Confirm current regex pattern
rg "_LAUNCHPAD_PATH_MINT_RE\s*=\s*re\.compile" src/degenscope_v2/social/

# Confirm extraction function signature and location
rg "def _extract_launchpad_url_addresses" src/degenscope_v2/social/

# Verify database evidence still exists
sqlite3 data/degenscope.db "SELECT observation_id, cas_json, cashtags_json FROM intelligence_observations WHERE observation_id IN ('2094329629708284003', '2094326021592125587');"

# Check for existing tests of URL extraction
rg "test.*launchpad.*url|test.*pump.*fun.*url" tests/ -i
```

### Post-Implementation Verification

After implementing the fix, run these verification steps in order:

```bash
# Run focused tests for social signal extraction and TwitterFetcher adapter
poetry run pytest tests/ -k "twitterfetcher or social_signal or launchpad_url" -v

# Run mypy type checking on changed module
poetry run mypy src/degenscope_v2/social/twitterfetcher_adapter.py

# Run formatting checks
poetry run black src/degenscope_v2/social/twitterfetcher_adapter.py --check
poetry run ruff check src/degenscope_v2/social/twitterfetcher_adapter.py

# Verify regex pattern matches both coin and callout URLs
poetry run python -c "
import re
pattern = re.compile(r'<updated_pattern_here>', re.IGNORECASE)
coin_url = 'https://pump.fun/coin/6Z5Sa23zqEmPv6qP4sh2Uw4ZhX9Xv4kRCwuKmjympump'
callout_url = 'https://pump.fun/callouts/8KAPV5bS26u6kvQ4S8o6Fef8Wh7u5iqJWXWyTgzPpump/d301a17f-904a-4078-ad6f-3a1ecb7ea379'
print('Coin match:', pattern.search(coin_url) is not None)
print('Callout match:', pattern.search(callout_url) is not None)
"

# Check that extraction function is called correctly
rg "_extract_launchpad_url_addresses" src/degenscope_v2/social/ --context 3

# Run full social module type checking if time permits
poetry run mypy src/degenscope_v2/social/
```

### Test Requirements

Create focused tests that verify:

1. Coin URL extraction continues to work (regression test with working tweet URL)
2. Callout URL extraction now works (fix validation with failing tweet URL)
3. Both URL types in same tweet are deduplicated correctly
4. Invalid callout URLs (malformed address) are rejected by Solana validation
5. Other launchpad domains (bags.fm, four.meme) are unaffected

Tests should use deterministic fixtures without requiring network access or production secrets. Test the extraction function directly with known URLs, then verify integration through the full `extract_deterministic_social_signal` flow.

**Pattern reference:** Existing TwitterFetcher adapter tests in `tests/` directory use deterministic webhook payload fixtures to verify extraction behavior without external dependencies. Follow this pattern for callout URL tests.

## 9) Acceptance Evidence Contract

The implementation is complete when all of the following are verified:

1. **Regex pattern updated:** `_LAUNCHPAD_PATH_MINT_RE` recognizes pump.fun `/callouts/` URLs and captures token address
2. **Extraction verified:** `_extract_launchpad_url_addresses` successfully extracts addresses from both `/coin/` and `/callouts/` URLs
3. **Integration confirmed:** Extracted callout addresses flow through to `cas_json` in `intelligence_observations` table
4. **Tests pass:** Focused tests demonstrate both URL patterns extract correctly and integrate with social observation pipeline
5. **Type checking passes:** `poetry run mypy src/degenscope_v2/social/twitterfetcher_adapter.py` reports no errors
6. **Formatting passes:** Black and Ruff checks pass on changed file
7. **No regressions:** Existing coin URL extraction still works as verified by test
8. **Database evidence:** Manual verification that callout URL tweet would now extract correct CA (can use test fixture, not production replay)

### Final Report Format

Provide a completion report with:

1. **Changed files:** List modified file path and intent of change
2. **Behavior delta:** Before and after description of callout URL handling
3. **Test evidence:** Output of focused test run showing both URL patterns work
4. **Regex pattern:** Document the updated pattern (in completion chat, not in code comment)
5. **Database verification:** Confirm CAs would be correctly populated for callout URLs
6. **Quality gates:** Results of mypy, black, ruff on changed file
7. **Risk assessment:** Any edge cases or limitations of the regex fix

## 10) Deliverables

1. Updated `_LAUNCHPAD_PATH_MINT_RE` regex pattern in `src/degenscope_v2/social/twitterfetcher_adapter.py`
2. Focused tests verifying coin and callout URL extraction in `tests/` directory (or within existing test file)
3. Completion report in chat with requirement traceability and evidence
4. No changes required to database schema, observation models, or intelligence logic (verify this in completion)

## 11) Requirement Traceability

| Requirement                          | Implemented                                    | Verified                                       | Gaps |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------- | ---- |
| Extract token from `/callouts/` URLs | Updated `_LAUNCHPAD_PATH_MINT_RE`              | Test with callout URL fixture + mypy           | None |
| Preserve `/coin/` extraction         | No changes to coin pattern                     | Regression test with coin URL fixture          | None |
| Validate extracted addresses         | Use existing `_solana_address_extraction`      | Test with invalid address in callout URL       | None |
| Flow to `cas_json` database field    | No changes to observation pipeline             | Manual trace through extraction to persistence | None |
| Prevent wrong-token alerts           | Callout CA available for intelligence decision | Integration test or manual verification        | None |

## 12) Mandatory Claim Verification Gate

**CRITICAL: Before writing or changing any code, you must perform the following verification steps:**

1. **Re-open and read:** `src/degenscope_v2/social/twitterfetcher_adapter.py` lines 777-806
   - Confirm `_LAUNCHPAD_PATH_MINT_RE` exists at approximately these lines (may have shifted)
   - Confirm it contains the patterns `coin/|token/?` as described
   - Confirm `_extract_launchpad_url_addresses` function signature matches description
   - Confirm it calls `_solana_address_extraction` for validation

2. **Verify extraction flow:** Trace from `_extract_launchpad_url_addresses` through `extract_deterministic_social_signal` to `SocialObservation.cas`
   - Confirm addresses list from extraction becomes `parsed.addresses`
   - Confirm `parsed.addresses` flows to observation model `cas` field
   - Confirm `cas` is serialized to `cas_json` in database

3. **Check database evidence:** Query `intelligence_observations` table
   - Confirm tweet 2094326021592125587 has non-empty `cas_json` (working case)
   - Confirm tweet 2094329629708284003 has empty `cas_json` (broken case)
   - Confirm both tweets exist and have the expected cashtag data

4. **Verify syndication URL format:** Fetch or check cached syndication data
   - Confirm Twitter syndication API provides `entities.urls[].expanded_url`
   - Confirm expanded_url contains full pump.fun path including `/callouts/` segment
   - Confirm token address is in the path segment after `/callouts/` and before UUID

5. **Identify any blockers:**
   - If regex pattern is in a different location or has been refactored, note the actual location
   - If extraction flow has changed, identify the current implementation
   - If database schema is different, identify the actual column names
   - If any claim in this prompt conflicts with current code, record the discrepancy before proceeding

**If any verification step fails or reveals a discrepancy, STOP and report:**

- **Prompt claim:** What this prompt assumed
- **Observed reality:** What the current code actually does
- **Required adjustment:** What needs to change in the prompt or approach

Only proceed with implementation after all verification steps pass and any discrepancies are resolved.
