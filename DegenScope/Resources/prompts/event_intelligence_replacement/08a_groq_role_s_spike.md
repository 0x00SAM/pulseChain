# Groq Role S Semantic Contract Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_08a`
- **Task Type:** `spike`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_01`, `event_intelligence_replacement_05`, `event_intelligence_replacement_07`
- **Parallel track:** C
- **Finding coverage:** `EIR-ARCH-05`
- **Owner Intent / Done-when:** an independent Role S schema is accurate, bounded, parseable, and safe enough for production promotion
- **Allowed production change:** `playground/tests/role_s_spike/`, `playground/out/role_s_spike/` only

## 2) Objective and Business Context

Role S classifies event meaning beyond Role A relevance without selecting a token. It must separate identity, stance, direction, event type, quote/reply context, and abstention under the accepted latency/token budget.

## 4) Codebase Anchors

- `src/degenscope_v2/social/groq_role_gates.py` — preserve Role A/B prompts and failures
- `src/degenscope_v2/social/groq_key_pool.py`
- `Resources/prompts/external/claude_ct_lingua_semantics.md`
- Corpus and budgets: `playground/out/event_intelligence_replay/`, `01_spike_artifact_reference.md`, `playground/out/event_intelligence_latency/`, `05_spike_artifact_reference.md`
- `src/degenscope_v2/intelligence/` contracts from prompt `06`

## 5) Scope Contract

**In:** schema fields `stance`, `semantic_target`, `directional_claim`, `event_kind`, `token_reference_strength`, `quote_stance_relation`, `reply_self_contained`, `context_required`, bounded risk flags, confidence, abstain, closed reasons; prompt/model/version comparison; `max_completion_tokens` and supported structured-output probe.

**Out:** token selection, market truth, Role A/B prompt edits, merged A/B/S call, production config/source, chain-of-thought storage, or Groq Batch on hot path.

## 6) Behavior Contract

| Hypothesis | Required evidence | Gate |
| --- | --- | --- |
| Orthogonal schema resolves corpus | Per-field accuracy/confusion on untouched cases | PROCEED with pre-registered minima in artifact |
| Jupiter/ANSEM regressions pass | Jupiter neutral product/abstain; ANSEM token ecosystem semantics | Mandatory PROCEED |
| Context inversion is represented | Quote/reply/negation cases | Mandatory PROCEED |
| Budget fits | p50/p95 latency and actual prompt/completion tokens | PROCEED within prompt `05` budgets |
| Failure is safe | timeout/429/malformed output → fail-closed alert, arm/abstain allowed | Mandatory PROCEED |

## 7) Spike Contract

- Pre-register metric minima and model candidates before calls.
- Scripts: `run_role_s_replay.py`, `probe_structured_output.py`.
- Artifacts: `role_s_contract.json`, `role_s_replay.json`, `structured_output_matrix.json`, `verdict.json`.
- Compare validated JSON-object parsing with `json_schema` only where model support is observed.
- RESOLVE prompt/schema failures; STOP only if no bounded Role S contract meets safety/latency.

## 9) Verification Plan

```bash
poetry run python playground/tests/role_s_spike/run_role_s_replay.py
poetry run python playground/tests/role_s_spike/probe_structured_output.py
poetry run python -m json.tool playground/out/role_s_spike/verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Chat reports pre-registered metrics, per-class results, tokens/latency/errors, chosen model/schema, and non-PROCEED rows. Artifacts contain no keys, raw headers, or hidden reasoning.

## 11) Deliverables

- Four artifacts with frozen prompt/schema/version and implementation rows for prompt `09`.

## 13) Mandatory Claim Verification Gate

Verify live Role A/B contracts, healthy model ids, corpus splits, and prompt `05` budgets before calls. Do not alter Role A/B to make Role S pass. Record changed API support in `03_discrepancy_log.md`.

## 14) Prompt 01 Spike Consumer Contract

Replay corpus is **frozen** at prompt `01` — run `playground/tests/event_intelligence_replay/run_role_s_replay.py` against `fixtures/{row_id}.json`, not ad-hoc tweet fetches.

| Mandatory regression | Row id | Fixture expects | Current F2 baseline (wrong) |
| --- | --- | --- | --- |
| Jupiter DCA abstain | `EIR-JUPITER-DCA` | `abstain` | `alert_now` / stem `dca` |
| ANSEM token link | `EIR-ANSEM-PASS` | `alert_now` / `ansem` | passes today |
| Quote/reply/lingua | `EIR-LINGUA-*`, `F2-FAIL-05` | per manifest | see `baseline_decisions.json` |

Role S must classify Jupiter as protocol/product (neutral/abstain), not low-cap shill. Success = fixture `expected_outcome` alignment, not current baseline. Handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 05 Spike Consumer Contract

**Do not re-soak Groq TPM, re-derive stage budgets, or re-litigate five-org independence.** Consume `05_spike_artifact_reference.md` and:

| Locked input | Source | Value |
| --- | --- | --- |
| Role call latency budget | `stage_budget_verdict.json` | p95 ≤ **350 ms** |
| Token target | `groq_pool_budget.json` | ~**400–420** target to test (compact p50 ≈498 measured) |
| Deadline failure | `deadline_fallback_replay` | fail-closed for tweet-first alert; arm/abstain allowed — never silent allow |
| Workload | prompt-01 corpus via `workload_manifest.json` | 24 rows |

Budget PROCEED is an **envelope** only. Role S schema/accuracy PROCEED is owned by this spike’s own `verdict.json`. Missing live Role A token re-soak in prompt `05` is a **non-blocking measurement gap** — use compact + Role A log notes as floor evidence.
