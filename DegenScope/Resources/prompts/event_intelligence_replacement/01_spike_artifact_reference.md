# Prompt 01 Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_01`  
**Status:** COMPLETE — git SHA `10557966bd02dad162febad75bfcb5fbf0ed8b55` (2026-07-12 UTC)  
**Rule:** Downstream prompts **must consume these artifacts** instead of manually re-fetching gate tweet IDs, re-opening F2 hardening fixtures, or re-litigating baseline confusion. Extend the corpus only for net-new cases.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Corpus manifest | `playground/out/event_intelligence_replay/corpus_manifest.json` |
| Sanitized fixtures | `playground/out/event_intelligence_replay/fixtures/{row_id}.json` |
| Current-substrate baseline | `playground/out/event_intelligence_replay/baseline_decisions.json` |
| Aggregate metrics | `playground/out/event_intelligence_replay/baseline_metrics.json` |
| Hypothesis verdict | `playground/out/event_intelligence_replay/verdict.json` |
| Leakage specification | `playground/out/event_intelligence_replay/leakage_spec.json` |
| Spike scripts | `playground/tests/event_intelligence_replay/build_corpus.py`, `run_current_baseline.py` |
| Discrepancy log | `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` |

Rebuild commands (only when extending corpus or after upstream substrate change):

```bash
poetry run python playground/tests/event_intelligence_replay/build_corpus.py
poetry run python playground/tests/event_intelligence_replay/run_current_baseline.py
```

## Corpus summary (24 rows, 0 unresolved)

| Dimension | Counts |
| --- | --- |
| `fixture_status` | `ready`: 10, `synthetic`: 14 |
| `chain` | `solana`: 24 |
| `tweet_kind` | `original`: 18, `quote`: 4, `reply`: 1, `retweet`: 1 |

**Semantic classes (18):** `protocol_product_collision`, `token_linked_contextual`, `cashtag_vs_fuzzy`, `knockoff_edit_distance`, `f2_hardening_regression` (×6), `exact_ca`, `pre_mint`, `retweet_excluded`, `stale_move`, plus lingua stubs (`send_vs_sendor`, `no_cap_vs_market_cap`, `cto_ambiguity`, `social_raid`, `cook_cooked_bimodal`, `quote_stance_inversion`, `reply_parent_dependence`, `bidirectional_rotate`, `fake_ca_mismatch`).

## Required gate IDs (`corpus_manifest.json` → `required_gate_ids`)

| Gate | Row id | Tweet / fixture id | Fixture expected outcome |
| --- | --- | --- | --- |
| Jupiter DCA (`EIR-GATE-01`) | `EIR-JUPITER-DCA` | `2076025979492028858` | `abstain` |
| ANSEM pass | `EIR-ANSEM-PASS` | `2076128603524276451` (CDN may resolve to `2076126566199763015`) | Corpus content expectation: `alert_now` / stem `ansem`. **Prompt 09 EI policy:** when fixture/manifest `tweet_kind=retweet`, interpretation must **`abstain`** (`retweet_not_independent`); content `alert_now` is verified on `tweet_kind=original` paths and via `EIR-ANSEM-ANSOM`. See `03_discrepancy_log.md` (2026-07-12 ANSEM-PASS retweet). |
| BYTE/NUTHOUSE | `EIR-BYTE-NUTHOUSE` | `2075949469200187884` | `alert_now` / stem `nuthouse` |
| ANSEM/ANSOM regression | `EIR-ANSEM-ANSOM` | `2075951140672286755` (CDN may resolve to `2075697870158569763`) | `alert_now` / stem `ansem` |
| F2 hardening | `F2-FAIL-01` … `F2-FAIL-06` | copied from `playground/out/f2_hardening/fixtures/` | per `playground/tests/f2_hardening/common.py` |
| Pre-mint | `EIR-PRE-MINT` | `synthetic-pre-mint` | `arm_for_market` / stem `alpha` |

## Fixture expected vs current baseline (critical)

**Do not treat current baseline outcomes as semantic ground truth.** The baseline records *today's* `resolve_f2_cashtag_alert` behavior under production F2 flags.

| Row | Expected (fixture) | Current baseline actual | Confusion bucket |
| --- | --- | --- | --- |
| `EIR-JUPITER-DCA` | `abstain` | `alert_now` (stem `dca`, mint `AXQyzY…pump`) | `expected_abstain_alerted` |
| `EIR-ANSEM-PASS` | `alert_now` / `ansem` | `alert_now` ✓ | — |
| `EIR-BYTE-NUTHOUSE` | `alert_now` / `nuthouse` | `alert_now` ✓ | — |
| `EIR-ANSEM-ANSOM` | `alert_now` / `ansem` | `alert_now` ✓ | — |
| `EIR-RETWEET` | `abstain` | `alert_now` | `expected_abstain_alerted` |
| `EIR-STALE-MOVE` | `abstain` | `alert_now` | `expected_abstain_alerted` |
| `EIR-PRE-MINT` | `arm_for_market` | `alert_now` | `expected_arm_alerted` |

**Jupiter baseline reason codes:** `forward_f2_strategy_c`, `exact_symbol_match`, `live_liquidity`, `high_trust_stem_source`. Role A allowed; F2 pair cascade ranked stem `dca`. This is the primary `EIR-GATE-01` replacement target for prompts `08a`, `09`, `19`, `23`.

## Baseline runner config (`baseline_metrics.json` → `config_snapshot`)

- `forward_f2_enabled: true`
- `require_cashtag_or_launch_kw: true`
- `disable_fuzzy_without_literal: true`
- `groq_role_a_pre_pair_enabled: true`
- Config path: `config/config.yaml` → `twitterfetcher.social_substrate`
- Market prior: `config/f2_market_context`
- Entrypoint: `resolve_f2_cashtag_alert()` in `src/degenscope_v2/social/forward_paths.py`

## Latency and Groq (seed for prompt `05`)

From `baseline_metrics.json` (24 rows, Groq keys available):

| Metric | Value |
| --- | --- |
| Latency p50 | ~373 ms |
| Latency p95 | ~2187 ms |
| Latency max | ~6259 ms (Jupiter row) |
| `groq_status` | `available` (5 keys: `GROQ_API_KEY` … `_5`) |
| Role A tokens (logged, not per-row in JSON) | ~549–605 typical; ~1090–2336 on heavier rows |

Per-row `groq_tokens` in `baseline_decisions.json` is intentionally `null`; prompt `05` owns per-role token budgets and stage attribution.

## CDN syndication behavior (seed for prompt `04`)

- CDN `cdn.syndication.twimg.com/tweet-result` **unwraps retweet wrappers** to the original tweet body/id.
- Fixtures stamp `_replay_meta.requested_tweet_id` and `cdn_resolved_tweet_id`.
- Manifest `required_gate_ids` keep owner/incident IDs; use webhook payloads when **retweet kind** must be exact for Role A skip tests.
- See `03_discrepancy_log.md` entry “CDN syndication unwraps retweet wrappers”.

## Verdict rows (`verdict.json` — all PROCEED)

| Hypothesis id | Verdict | Meaning for downstream |
| --- | --- | --- |
| `required_incidents_replay` | PROCEED | Gate fixtures + expected outcomes recorded (not baseline correctness) |
| `current_baseline_reproducible` | PROCEED | `baseline_decisions.json` complete for all 24 rows |
| `corpus_leakage_aware` | PROCEED | Every row has leakage fields; see `leakage_spec.json` |
| `full_denominator_can_grow` | PROCEED | Progressive manifest; append rows without size gate |

## Lingua / ambiguity row ids (for prompts `08a`, `08b`, `09`)

| Row id | Semantic class |
| --- | --- |
| `EIR-LINGUA-SEND-IT` | `send_vs_sendor` |
| `EIR-LINGUA-SENDOR-CASHTAG` | `send_vs_sendor` |
| `EIR-LINGUA-NO-CAP` | `no_cap_vs_market_cap` |
| `EIR-LINGUA-CTO` | `cto_ambiguity` |
| `EIR-LINGUA-RAID` | `social_raid` |
| `EIR-LINGUA-COOKED` | `cook_cooked_bimodal` |
| `EIR-LINGUA-QUOTE-INVERSION` | `quote_stance_inversion` |
| `EIR-LINGUA-REPLY-PARENT` | `reply_parent_dependence` |
| `EIR-LINGUA-ROTATE` | `bidirectional_rotate` |
| `EIR-FAKE-CA` | `fake_ca_mismatch` |
| `F2-FAIL-05` | quote-first (from f2_hardening) |

## Mandatory claim verification shortcut

Before editing production code that touches F2 gates, grep-verify:

1. `corpus_manifest.json` → `required_gate_ids` and row `expected_outcome`
2. `baseline_decisions.json` → `matches_expected` and `confusion_bucket` for the row
3. `03_discrepancy_log.md` for ID/kind drift

Do **not** substitute grok corpus IDs, alternate Jupiter tweets, or ANSOM regression ID for ANSEM pass.
