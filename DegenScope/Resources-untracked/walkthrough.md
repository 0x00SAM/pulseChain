# Event Intelligence Social-First Market Reliability & Reason-Code Honesty Walkthrough

## Summary of Changes (post-verification repair)

1. **Market Lookup Budgeting**
   - Split Dex roster vs enrich with independent timeouts; enrich timeout keeps Dex pairs.
   - Removed pipeline outer `wait_for` that discarded completed Dex work.
   - Generous soak budgets (complete I/O over abort): cold miss 8000 / Dex 6000 / enrich 2000; restored peer stages and `internal_slo_p95_ms=30000`.

2. **Reason-Code Honesty**
   - Distinct codes: not-attempted / timeout / failed / empty Dex universe.
   - Linker `no_pair_candidates` no longer stacked on timeout/fail/not-attempted.
   - `SocialMarketLookup.last_lookup_disposition` feeds pipeline skip reasons.

3. **Scoreboard**
   - Disagreements: `infra_miss` vs `policy_disagree`.
   - Legacy-only launchpad rows labeled `launchpad_only_ingress_no_ei`.

4. **CA-from-URL**
   - EntityExtractor scans text/quoted/entity surfaces.
   - Adapter extracts mint from webhook `expanded_url` launchpad links into addresses → dual-lane `cas`.

5. **Constraints preserved**
   - `new_launchpad_tweet` still does not call `_intelligence_dual_lane_ingest`.
   - No F2→EI pair handoff as authority.

## Verification

```bash
poetry run pytest -q tests/test_intelligence_interpretation.py \
  tests/test_intelligence_market_lookup.py \
  tests/test_intelligence_evaluation_mode.py \
  tests/test_event_coordinator.py
poetry run mypy src/degenscope_v2/intelligence/... # touched modules
poetry run black --check ...
poetry run ruff check ...
```
