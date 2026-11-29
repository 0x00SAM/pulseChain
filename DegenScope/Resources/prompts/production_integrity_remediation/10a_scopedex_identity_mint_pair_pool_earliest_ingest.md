# TASK TITLE: ScopeDex Identity at Earliest Ingest: Mint vs Pair vs Pool

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10a`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `08a_scopedex_candidate_validation_and_pre_enrich_gating.md`; coordinate with `10b`
- **Parallel track:** `A`
- **Finding coverage:** `REM-005`, `REM-024`
- **Owner Intent / Done-when:** pool/pair keys no longer enter mint-facing persistence or Argus planning as token mints; identity is typed at the earliest ingest boundary
- **Allowed production change:** `src/degenscope_v2/scopedex/client.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/contracts/identity.py`, tests, sanitized artifacts

## 2) Objective and Business Context

The Telegram audit found that DLMM/CLMM pool pubkeys and pair addresses were being treated like token mints in downstream planning. That is an ingest/data-model problem, not a formatter problem. This prompt fixes the identity seam at earliest ingest so later Telegram, alert, and planner layers receive typed mint/pair/pool facts instead of ambiguous strings. Do not assume `10b` or any formatter prompt can repair this after the fact.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Pool-key contamination | `REM-005`; §D.2 and §O.5 show pool-prefixed keys in analyzer/alert paths | verified |
| Earliest ingest boundary | §H.0 / §P.3 say this is a mint-vs-pair-vs-pool problem, not a Telegram gate | verified |
| Existing root-cause spike | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` root cause confirmed | spike-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/scopedex/client.py` - `_extract_candidates`, WS decode path, candidate identity entry point
- `src/degenscope_v2/scopedex/worker.py` - enrich, snapshot write, pre-enrich identity resolution
- `src/degenscope_v2/social/argus_ravn_response.py` - planner fallback at `mint or candidate_key`
- `src/degenscope_v2/contracts/identity.py` - canonical identity typing and validation
- `src/degenscope_v2/persistence/store.py`, `src/degenscope_v2/persistence/models.py` - market snapshot / identity persistence seams
- `config/scopedex/presets.yaml`, `config/scopedex/chain_profiles.yaml` - Solana/BSC preset families
- `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` - root cause evidence
- `playground/out/dexscreener_spike/transport_decoder_report.json` - transport PROCEED, not the bug

## 5) Scope Contract

### In Scope

- Distinguish mint vs pair vs pool at ingest and persist the typed identity explicitly
- Remove planner fallback paths that turn pool/pair keys into mint CAs
- Keep valid mint ingestion intact while rejecting or separately typing non-mint identities
- Add regression coverage for pool-prefixed, pair, and mint fixtures

### Out of Scope

- Telegram formatting cleanup
- Broad regex rewrites unrelated to identity typing
- Disabling valid Solana/BSC candidate ingest
- Changing auto-trading or alert family budgets

### Non-Goals

- Do not fix this only in `message_formatter.py`
- Do not invent new address formats or accept untyped keys as mints
- Do not import external repo parsers as runtime dependencies

## 6) Behavior Contract

### Change 1: Typed ingest identity

- **Current:** pool/pair strings can reach persistence and planner code as if they were mints
- **Required:** `candidate_key` resolution must preserve typed identity (`mint`, `pair`, `pool`) before snapshot write
- **Pattern reference:** `src/degenscope_v2/contracts/identity.py` - immutable typed identity
- **Integration:** `scopedex/client.py` decode path, `scopedex/worker.py` enrich path, snapshot persistence

### Change 2: Planner fallback guard

- **Current:** planner fallback can turn `mint or candidate_key` into a Telegram-visible CA
- **Required:** planner never emits pool/pair keys as token CA; it must fail closed or use the typed mint only
- **Pattern reference:** `src/degenscope_v2/social/argus_ravn_response.py` - `_build_light_alert` mint resolution seam
- **Integration:** Argus plans, Telegram-facing analyzer cards, token existence checks

### Change 3: Regression proof

- **Current:** pool-key contamination appears in landed analyzer alerts
- **Required:** fixture coverage proves the 5/43 pool-key contamination class no longer survives the ingest/planner seam
- **Pattern reference:** §O.5 contamination counts and §J verification table
- **Integration:** pytest fixtures, snapshot assertions, log-count comparison

## 7) Spike Contract

- **Existing PROCEED evidence:** `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` confirms the root cause is identity selection, not transport (recreate locally if absent from checkout)
- **Existing PROCEED evidence:** `playground/out/dexscreener_spike/transport_decoder_report.json` confirms transport is healthy (recreate locally if absent)
- **Coordinate with `10b`:** regex WS harvest and structured field-path discovery are owned by `10b` — this prompt does not STOP on extraction gaps; it lands identity typing at enqueue/planner regardless
- **RESOLVE (this prompt):** if a new identity class appears at ingest, extend `contracts/identity.py` and gate helpers with spike-backed fixtures — do not exit with documentation only

## 8) Implementation Rules

- Keep the diff narrow and production-safe
- Use absolute `degenscope_v2.*` imports only
- Preserve SQLite authority through `PersistenceStore`
- Keep secrets out of fixtures, logs, and artifacts
- Reuse the existing identity contract; do not widen `Any`

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'scopedex and (identity or candidate or pool or pair)' -q
poetry run pytest playground/tests/ -k 'scopedex and identity' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md`.

**Task-specific assertions:**

- pool-prefixed keys never appear as mint CAs in Argus plans
- typed mint ingest still succeeds for valid fixtures
- invalid identity classification is counted, not silently coerced

## 10) Acceptance Evidence Contract

1. Typed identity is present at ingest and persisted in the relevant snapshot/model path
2. No new `market_snapshots` rows expose pool/pair keys as mint identities
3. Argus plans no longer render pool keys as copyable token CAs
4. Focused regression tests cover mint, pair, and pool fixtures
5. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Ingest and planner identity fix
- Focused tests and sanitized evidence under `playground/out/scopedex_identity_mint_pair_pool/` if a machine-readable fixture is needed
- Short completion summary citing `REM-005` and `REM-024`

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Typed mint vs pair vs pool identity | `scopedex/client.py`, `scopedex/worker.py`, `contracts/identity.py` | pytest, snapshot assertions | none expected; if a new unknown identity appears, log it and defer to `10b` |
| Planner never emits pool keys as mint CAs | `argus_ravn_response.py` | focused Argus regression test | none |
| Pool contamination class eliminated | ingest + planner seam | count comparison vs §O.5 | if residual rows remain, record blocker in `03_discrepancy_log.md` |

## 13) Mandatory Claim Verification Gate

Before writing code, re-open `scopedex/client.py`, `scopedex/worker.py`, `argus_ravn_response.py`, `contracts/identity.py`, and spike artifacts under `playground/out/` when present. Confirm the live branch still routes identity through the same ingest seam. If the identity contract already changed, update evidence and adapt the bounded diff — do not treat a Telegram formatter patch as a substitute for this ingest fix. Extraction shape gaps belong to `10b` (resolution ladder), not a STOP here.

## 14) Verification status (verifier 39, 2026-07-03)

**Accepted.** Live planner module is `src/degenscope_v2/social/argus_ravn_response.py`. Identity helpers: `is_raydium_pool_address`, `classify_scopedex_candidate_key`, `resolve_scopedex_alert_mint` in `contracts/identity.py`. Tests: `tests/test_scopedex_identity.py`, Argus pool suppression, scopedex enqueue classification. Historical pool-key snapshot rows are not backfilled. **`10b` accepted (verifier 39, 2026-07-03):** structured extraction landed; see `playground/out/scopedex_ws_candidate_extraction_audit/`.

## 15) Downstream alignment (`10b`, verifier 39)

- `10b` owns structured WS candidate extraction; completion requires replay acceptance and regex removal from `src/` — not a payload-shape STOP memo.
- Do not reintroduce `candidate_key`→`mint` fallbacks while `10b` lands structured fields.
