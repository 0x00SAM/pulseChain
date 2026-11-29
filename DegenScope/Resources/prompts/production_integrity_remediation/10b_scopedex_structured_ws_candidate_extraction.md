# TASK TITLE: Structured ScopeDex WS Candidate Extraction

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10b`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `08a_scopedex_candidate_validation_and_pre_enrich_gating.md`; extends the root-cause spike evidence used by `10a`
- **Parallel track:** `B`
- **Finding coverage:** `REM-024`
- **Owner Intent / Done-when:** `_extract_candidates` no longer regex-harvests arbitrary payload text; Solana invalid-address skips drop materially and valid structured candidates still proceed
- **Allowed production change:** `src/degenscope_v2/scopedex/client.py`, `src/degenscope_v2/scopedex/worker.py`, candidate gate helpers, tests, sanitized artifacts

## 2) Objective and Business Context

Solana soak data showed tens of thousands of `invalid_address` skips because the candidate extractor was scanning raw payload text instead of using structured fields. This prompt fixes the candidate-selection layer, not transport, not Telegram, and not the downstream budget system. Use the existing transport spike as proof that the WS/HTTP lane is not the failure.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Solana invalid-address flood | §D.2 and §K show ~17,356 Solana `invalid_address` skips | verified |
| Regex over-extraction | §D.2 states `_extract_candidates` recursively scans payload text | verified |
| Transport is not the bug | `playground/out/dexscreener_spike/transport_decoder_report.json` is PROCEED | spike-verified |
| Root cause confirmed | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` says `root_cause_confirmed` | spike-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/scopedex/client.py` - `_extract_candidates`
- `src/degenscope_v2/scopedex/worker.py` - enrich loop and skip logging
- `src/degenscope_v2/scopedex/models.py` - candidate family models
- `src/degenscope_v2/scopedex/validation.py` or equivalent live gate helper
- `tests/test_scopedex_contracts.py`, `playground/tests/test_scopedex_candidate_gating.py`
- `config/scopedex/presets.yaml` - `solana_trending_h6`, `solana_gainers_h24`, `solana_pumpfun_on_curve`, `all_chains_gainers_h24`
- `playground/out/dexscreener_spike/transport_decoder_report.json`
- `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json`

## 5) Scope Contract

### In Scope

- Replace regex harvesting with structured `baseToken.address` / pair-field extraction
- Emit structured skip reasons for wildcard chain, unsupported chain, and invalid address
- Preserve valid structured candidates and keep decision traces low-cardinality
- Keep `10a` identity typing separate from the candidate-selection fix

### Out of Scope

- Transport or TLS changes
- BSC lineage gating (`10d`)
- Argus budget rebalancing (`10e`)
- Telegram formatting or delivery path changes

### Non-Goals

- Do not disable all ScopeDex presets
- Do not turn parse failures into silent success
- Do not add a broad fallback regex from an external repo

## 6) Behavior Contract

### Change 1: Structured extraction

- **Current:** `_extract_candidates` scans raw WS payloads and harvests truncated hex/Base58 fragments
- **Required:** only structured candidate fields (`baseToken.address`, pair fields, or verified equivalent live keys) may produce a candidate
- **Pattern reference:** `src/degenscope_v2/scopedex/client.py` current extractor seam
- **Integration:** Solana and all-chains preset families, downstream gate helper

### Change 2: Stable skip reasons

- **Current:** the same bad payload can create repeated error storms
- **Required:** skip reasons remain explicit and low-cardinality (`invalid_address`, `wildcard_chain`, `unsupported_chain`)
- **Pattern reference:** `08a` handoff skip taxonomy
- **Integration:** `scopedex_candidate_skipped`, logs, soak comparison

### Change 3: Candidate survival

- **Current:** valid fixtures should not regress while bad rows are filtered earlier
- **Required:** valid transport fixtures from the spike continue to proceed, and skip counts drop on Solana presets
- **Pattern reference:** §K transport PROCEED + root-cause confirmation
- **Integration:** `worker.py` enrich entry and alert-queue handoff

## 7) Spike Contract

- **PROCEED rows:** `playground/out/dexscreener_spike/transport_decoder_report.json` for transport, `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` for root cause, `extraction_replay_report.json` for before/after acceptance
- **RESOLVE (not STOP):** if structured fields are absent at assumed keys or the first extractor design fails replay, **iterate** — expand live probe, fix decode (`_parse_message`), run schema path discovery, implement against verified paths, re-run replay until acceptance. Do **not** exit with a discrepancy memo; deliver a working structured approach.
- **Hard reject only:** broad regex harvest over arbitrary payload text — never a fallback
- **Reuse then extend:** start from audit artifacts when present; on this checkout recreate spikes and fixtures locally before `src/` edits

## 8) Implementation Rules

- Keep the fix narrow and in the ingest/gate seam
- Preserve existing valid Solana/BSC identity handling
- Use `degenscope_v2` absolute imports only
- Keep secrets, tokens, and raw payloads out of artifacts
- Do not duplicate `08a`'s already-landed liquidity-token gate
- **Resolution-first:** spikes prove the approach; iterate decode + field-path discovery until replay passes — task completes with landed code, not with STOP documentation

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'scopedex and (candidate or extraction or gating)' -q
poetry run pytest playground/tests/ -k 'scopedex and (transport or candidate)' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md`.

**Task-specific assertions:**

- Solana `invalid_address` skips drop materially in a bounded soak or replay
- valid structured fixtures still proceed through the gate
- wildcard chain and unsupported chain outcomes remain explicit

## 10) Acceptance Evidence Contract

1. `_extract_candidates` no longer harvests arbitrary payload text
2. Solana skip volume for `invalid_address` falls on the same preset family
3. Valid structured candidates still enrich successfully
4. No new stack traces are emitted per rejected row
5. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Structured WS candidate extraction fix
- Focused tests and sanitized artifact under `playground/out/scopedex_ws_candidate_extraction_audit/` if machine-readable replay evidence is needed
- Completion note citing `REM-024`

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Structured extraction replaces regex harvest | `scopedex/client.py` | focused candidate tests | none |
| Solana invalid-address volume drops | `worker.py` / gate helper | bounded replay or soak comparison | if not material, record why and defer to `10a` / `10d` |
| Valid candidates still proceed | ingest/gate seam | valid-fixture tests | none |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `src/degenscope_v2/scopedex/client.py`, `src/degenscope_v2/scopedex/worker.py`, `tests/test_scopedex_contracts.py`, and spike artifacts under `playground/out/`. Confirm the live candidate extractor still uses the raw-payload scan described in this prompt. If the payload shape differs from assumed `baseToken.address` / `pairAddress` keys, **run the resolution ladder in spikes** (decode fix, schema path discovery, verified field map) and implement against proven paths — do not revert to regex and do not stop at documentation. Do not treat transport spikes as proof that candidate selection is healthy.

## 14) Downstream alignment (verifier 39, 2026-07-03)

**Accepted (verifier 39 §11).** Structured `_extract_candidates` landed; regex harvest removed; spike replay `PROCEED` under `playground/out/scopedex_ws_candidate_extraction_audit/` and `playground/out/dexscreener_spike/transport_decoder_report.json`.

- `10a` accepted: pool keys classified at enqueue, skipped with `pool_key_not_mint`; no `candidate_key`→`mint` coercion in enrich or Argus planning.
- Downstream `10c`/`10d`/`10e` may assume `10a`+`10b`; live WS soak optional follow-up before claiming preset-family skip reduction.

## 15) Resolution ladder (when assumed WS shape differs)

Execute in order inside `playground/tests/` before broadening production logic:

1. Expand transport probe (more presets/messages; live + fixture).
2. Fix WS decode/normalization if JSON is wrapped, fragmented, or non-UTF8.
3. Emit sanitized field-path catalog from decoded payloads; extract only from verified paths.
4. Preset-specific field map when paths differ by enrich_kind or chain family.
5. Replay until structured extractor meets acceptance (valid candidates proceed; `invalid_address` volume drops materially vs regex).

**Done-when:** regex harvest removed from `src/` and replay acceptance met — not when a payload-shape gap is logged.

## 16) Sibling prompt alignment (2026-07-03)

- **`10a`/`10b`:** accepted (verifier 39 §11); pool/mint identity and structured extraction are landed.
- **`10d`:** depends on `10b` replay acceptance (**satisfied**); launchpad probe uses same RESOLVE-not-STOP pattern (§7).
- **`10e`/`10c`:** run delivery/Pump activation next; `10b` prerequisite no longer blocks `10e` budget work.
- **`10h` §15:** series-wide resolution contract for the 10a–10d cluster.
- **`06` closure:** cites `extraction_replay_report.json` as `10b` acceptance evidence.
- **`08a`:** pre-enrich gate remains; this prompt removes invalid keys at extraction source.
