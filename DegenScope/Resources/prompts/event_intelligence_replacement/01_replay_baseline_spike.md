# Replay Corpus and Current-Substrate Baseline Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_01`
- **Task Type:** `spike`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_00`
- **Parallel track:** A
- **Finding coverage:** `EIR-GATE-01`, plan todo `replay-baseline`
- **Owner Intent / Done-when:** a progressive point-in-time corpus reproduces required passes/failures and records the current substrate baseline
- **Allowed production change:** none; only `playground/tests/event_intelligence_replay/` and `playground/out/event_intelligence_replay/`

## 2) Objective and Business Context

Create the denominator and baseline needed by every later design. Jupiter DCA is a required semantic abstention despite lexical pair matches; the ANSEM anchor/quoted context is a required token-linked pass. Preserve existing F2 hardening regressions rather than relearning them.

## 4) Codebase Anchors

- `AGENTS.md`; `Resources/prompts/prompt_structure.md` §§7–11
- `.cursor/plans/event_intelligence_core_b73753b0.plan.md` replay/research decisions
- `playground/out/f2_hardening/`; `playground/tests/f2_hardening/`
- `src/degenscope_v2/social/substrate_service.py` — `merge_upsert_from_webhook`, `_evaluate_forward_paths`
- `src/degenscope_v2/social/forward_paths.py` — Role A and pair cascade
- `Resources/prompts/external/claude_ct_lingua_semantics.md`, `grok_ct_token_resolution_corpus.md`
- `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md`

## 5) Scope Contract

**In:** sanitized fixtures and manifests for Jupiter, ANSEM, BYTE/NUTHOUSE, ANSEM/ANSOM, `F2-FAIL-01..06`, exact CA, pre-mint, quote inversion, reply-parent dependence, retweets, stale moves, and listed lingua ambiguities; current decision/pair/reason/latency/Groq-token capture.

**Out:** `src/`, config/default changes, blanket event-time market reconstruction, fabricated tweets, or a fixed corpus-size completion threshold.

## 6) Behavior Contract

| Hypothesis | Required evidence | Pass decision |
| --- | --- | --- |
| Required incidents replay | Exact text/context/provenance and expected semantic/token outcome | PROCEED when Jupiter abstains and ANSEM resolves correctly in fixture expectations |
| Current baseline is reproducible | Same runner emits decisions, chosen pairs, reason codes, and missingness | PROCEED with machine-readable rows; do not require current baseline to be correct |
| Corpus is leakage-aware | `observed_at`, `available_at`, context source, and optional market cutoff per row | PROCEED when future facts are excluded from decision inputs |
| Full denominator can grow | Alerts, arms, abstains, unresolved/provider-failure rows represented | PROCEED with progressive manifest; no arbitrary 100-row gate |

## 7) Spike Contract

- Implement `playground/tests/event_intelligence_replay/build_corpus.py` and `run_current_baseline.py`.
- Write:
  - `playground/out/event_intelligence_replay/corpus_manifest.json`
  - `fixtures/*.json`
  - `baseline_decisions.json`
  - `baseline_metrics.json`
  - `verdict.json`
- `verdict.json` rows use `PROCEED|RESOLVE|HOLD|STOP`, include command, git SHA, UTC timestamp, sanitized source provenance, and downstream impact.
- Use CDN only for known tweet IDs/context. Fetch event-time market data only where expected outcome depends on market state.
- RESOLVE missing but obtainable context; mark genuinely unavailable rows explicit, never silently drop them.

## 9) Verification Plan

```bash
poetry run python playground/tests/event_intelligence_replay/build_corpus.py
poetry run python playground/tests/event_intelligence_replay/run_current_baseline.py
poetry run python -m json.tool playground/out/event_intelligence_replay/verdict.json >/dev/null
poetry run pytest -q tests/test_f2_narrow_forward.py tests/test_social_forward_paths.py
```

Expected: all required files parse; manifests contain Jupiter and ANSEM IDs plus each regression family; no secret/auth fields; current tests remain unchanged.

## 10) Acceptance Evidence Contract

Follow `AGENTS.md` and `Resources/prompts/prompt_structure.md` §8. Completion chat reports corpus counts by semantic class/tweet kind/chain, unresolved rows, baseline confusion cases, exact commands, and artifact paths. Forensic interpretation stays in chat.

## 11) Deliverables

- Spike scripts and sanitized JSON artifacts above.
- Hypothesis matrix and downstream PROCEED/HOLD rows in `verdict.json`.
- Consumer handoff: `01_spike_artifact_reference.md` (downstream prompts cite §14; do not re-fetch gate fixtures manually).

## 13) Mandatory Claim Verification Gate

Before writing spikes, re-open every anchor and verify existing F2 artifact keys, tweet IDs, current callable signatures, and whether equivalent corpus tooling already exists. If an expected fixture or path differs, record it in `03_discrepancy_log.md`; do not invent replacement evidence.
