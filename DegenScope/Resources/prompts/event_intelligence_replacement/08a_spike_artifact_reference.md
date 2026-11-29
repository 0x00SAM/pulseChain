# Prompt 08a Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_08a`  
**Status:** COMPLETE — lean payload_v2 freeze with sanitized author dossiers; live Groq on 25 corpus rows  
**Executed:** 2026-07-12 (payload_v2 supersedes earlier softened-gate freeze)  
**Rule:** Prompt `09` **must consume these artifacts** instead of re-deriving Role S schema fields, re-prompting Jupiter/ANSEM semantics, or merging Role S into Role A/B.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Frozen contract (prompt/schema/payload) | `playground/out/role_s_spike/role_s_contract.json` |
| Corpus replay + oracle scores | `playground/out/role_s_spike/role_s_replay.json` |
| Payload A/B (with vs without `author_context`) | `playground/out/role_s_spike/payload_ab.json` |
| Author dossiers (sanitized) | `playground/out/role_s_spike/author_dossiers.json` |
| Structured-output matrix | `playground/out/role_s_spike/structured_output_matrix.json` |
| Hypothesis verdict | `playground/out/role_s_spike/verdict.json` |
| Scripts | `playground/tests/role_s_spike/{common,run_role_s_replay,run_payload_ab,probe_structured_output,generate_verdict}.py` |

Rebuild:

```bash
poetry run python playground/tests/role_s_spike/run_payload_ab.py
poetry run python playground/tests/role_s_spike/run_role_s_replay.py
poetry run python playground/tests/role_s_spike/probe_structured_output.py
poetry run python playground/tests/role_s_spike/generate_verdict.py
poetry run python -m json.tool playground/out/role_s_spike/verdict.json >/dev/null
```

## Locked contract for prompt `09`

| Key | Value |
| --- | --- |
| `prompt_version` | `role_s_semantic_classifier_2026_07_12_payload_v2` |
| `schema_version` | `role_s_schema_v2_2026_07_12_payload` |
| Model | `llama-3.1-8b-instant` |
| `response_format` | `json_object` (**not** `json_schema` on this model) |
| `max_completion_tokens` | 250 |
| Assessment shell | `degenscope_v2.intelligence.assessments.RoleSAssessment` |
| Failure | fail-closed for `alert_now` on timeout/malformed/unavailable; `arm_for_market` / abstain allowed |
| Latency budget (envelope) | provider p95 ≤ **350 ms** (prompt `05`); measured wall p95 remains above envelope — **HOLD, non-blocking** |
| Token target (envelope) | **400–420** target; lean payload ~850–1100 total tokens typical — **HOLD, non-blocking** |

### Lean user payload (epistemic — what Groq sees)

**Include:** `tweet_kind`, `age_minutes`, full `text`, `quoted` / `reply_parent` / `retweet_of` objects when present, `entities.{cashtags,contract_addresses,mentions}`, `has_media`, `author.{handle,name}`, optional `author_context`.

**Omit:** `tweet_id`, Premium/`verified` blue tick, raw followers, engagement counts, raw t.co URLs, any `alert_prior` / suppress language.

Cashtags are extracted from text regex when fixture `entities.symbols` is empty.

### `author_context` (from Grok dossiers; descriptive only)

`account_class`, `affiliations`, `known_products`, `collision_terms`, `reach_band`, `summary_text` (≤240 chars).

**Forbidden in Groq inputs:** `alert_prior`, `abstain_bias`, suppress/allow/alert instructions. Alert/arm/abstain remains the deterministic aggregator's job. High-reach protocol accounts naming an explicit low-cap can be actionable (see `EIR-PROTOCOL-LOWCAP-MENTION`).

### Schema fields (orthogonal; no token selection)

`stance`, `semantic_target`, `directional_claim`, `event_kind`, `token_reference_strength`, `quote_stance_relation`, `reply_self_contained`, `context_required`, `risk_flags`, `confidence`, `abstain`, `reason_codes`

Closed vocabularies live in `role_s_contract.json` / `common.py`.

## Mandatory regression rows (oracle-strict)

| Row | Role S expectation | Result |
| --- | --- | --- |
| `EIR-JUPITER-DCA` | `semantic_target=protocol_product` **and** `abstain=true` | **PROCEED** |
| `EIR-ANSEM-PASS` | `specific_low_cap_token`, cashtag strength, `abstain=false` | **PROCEED** |
| `LINGUA-SENDOR-CASHTAG` | `specific_low_cap_token` + cashtag | **PROCEED** |
| `EIR-PROTOCOL-LOWCAP-MENTION` | protocol_official + `$SENDOR` → `specific_low_cap_token`, `abstain=false` | **PROCEED** |
| `LINGUA-QUOTE-INVERSION` / `LINGUA-REPLY-PARENT` | quote/reply context fields represented | **PROCEED** (API + lingua coverage) |

## Verdict rows (consume `verdict.json`)

| Hypothesis | Verdict |
| --- | --- |
| Orthogonal schema resolves corpus | **PROCEED** (25/25 success; abstain exact ≈0.48; semantic_target exact ≈0.84) |
| Jupiter / ANSEM / Sendor / protocol-lowcap | **PROCEED** (all four strict gates) |
| Context inversion represented | **PROCEED** |
| Budget fits prompt `05` envelope | **HOLD (non-blocking)** |
| Structured output (`json_object`) | **PROCEED**; `json_schema` unsupported on this model |
| Payload A/B | **PROCEED** — Jupiter/ANSEM/protocol-lowcap pass with and without dossier; dossiers remain required production context for collision vocabulary |

## Implementation handoff for prompt `09`

1. Persist Role S via `RoleSAssessment` with frozen `prompt_version` / `schema_version` above.
2. Call Groq independently of Role A/B (do **not** merge prompts).
3. Use `json_object` + temperature 0; coerce unknown `risk_flags` / `reason_codes` to closed sets.
4. On provider timeout / malformed / unavailable → never silent-allow `alert_now`.
5. Build **lean** user payloads per `role_s_contract.json` `payload_schema`; do **not** send tweet_id, verified, followers, or engagement to Groq.
6. Attach `author_context` from a dossier cache when available (async Grok/xAI curation); omit field when missing — never invent.
7. Score regressions against oracle-strict gates (Jupiter requires abstain=true; do not soft-OR on collision flags alone).
8. Production dossier cache ownership is a residual for `09`/`16*` — spike only freezes the Groq-facing shape.
9. Recommended later: apply the same lean omit-list to Role A/B payloads (out of 08a scope).

## Residuals (impact-classified)

| Residual | Class | Known for production | `blocks_implementation` | `blocks_cutover` | Downstream must use |
| --- | --- | --- | --- | --- | --- |
| Budget envelope HOLD (p95 latency/tokens vs prompt `05`) | Measurement / observability gap | Lean payload + `json_object` Role S contract **PROCEED**; stage budgets still from prompt `05` | false | false (soft report at `19`) | Contract matrix + measured provider `total_time`/tokens on new path |
| Corpus abstain exact ≈0.48 | Calibration residual | Mandatory Jupiter/ANSEM/Sendor/protocol-lowcap gates **PROCEED**; fail-closed alert policy defined | false | false | Oracle fixtures + research ledger labels; do **not** HOLD Role S wiring |
| Production author-dossier SQLite/refresh | Enrichment capability gap | Role S works with omitted `author_context`; dossier **shape** frozen in contract | false for Role S evaluator | false for Role S family cutover | Omit field until cache exists; refresh ownership → `16*` follow-up |
| Prior v1 softened-gate freeze | Superseded | payload_v2 only | N/A | N/A | Ignore v1 narrative / softened acceptance |
| Role A/B lean omit-list not applied | Out of 08a scope | Role A/B production prompts unchanged | false | false | Optional later bounded follow-up; not a STOP |
