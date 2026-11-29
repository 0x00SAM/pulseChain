# TASK TITLE: Audit ScopeDex Through Prompt 16 Against PRD/TDD and Reference Projects Before Dynamic Lineage

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P0`
- **Target Branch/Range**: active branch; only after prompt 16 is accepted and before prompt 17 begins
- **Stack Surface**: `cross-stack`
- **Owner Intent**: Audit the implemented ScopeDex slice up through prompt 16 against the live PRD, technical design, and battle-tested reference projects; fix only confirmed gaps before any dynamic lineage work starts.

## 2) Objective and Business Context

Prompt 16 delivered the first-party ScopeDex transport and worker topology, but we do not want to assume that the current implementation is production-grade just because the prompt chain advanced. This audit exists to compare the live code, config, tests, artifacts, and prompt-pack wording against the authoritative PRD and technical design, then use the relevant reference projects to check whether we missed a sturdier pattern for transport, worker lifecycle, dedupe, queueing, cache retention, route budgeting, observability, or redaction.

This is not a new feature prompt. It is a production-readiness gate for the work completed through prompt 16. If a gap is confirmed, fix it in place and keep the smallest safe blast radius. If a claim is unsupported, record the discrepancy and do not let prompt 17 inherit it as if it were settled.

## 3) Codebase Anchors

- `Tracked_Resources/modern_degenscope_prd.md (§9.3)` — ScopeDex architecture, cache, degradation, route families, and worker expectations.
- `Tracked_Resources/modern_degenscope_technical_design.md (§3.4, §4.4, §5.1, §8)` — adapter surface, worker shape, and supporting contracts.
- `Resources/prompts/modern_degenscope_prompt_pack/15_scopedex_transport_decoder_and_dependency_spike.md`
- `Resources/prompts/modern_degenscope_prompt_pack/16_scopedex_http_ws_discovery_enrich_and_budget_workers.md`
- `playground/out/dexscreener_spike/transport_decoder_report.json`
- `playground/out/dexscreener_spike/transport_decoder_hypothesis_matrix.json`
- `playground/out/scopedex_slice/scopedex_discovery_enrich_budget_report.json`
- `playground/out/scopedex_slice/scopedex_discovery_enrich_budget_matrix.json`
- `src/degenscope_v2/scopedex/client.py`
- `src/degenscope_v2/scopedex/models.py`
- `src/degenscope_v2/scopedex/presets.py`
- `src/degenscope_v2/scopedex/queue.py`
- `src/degenscope_v2/scopedex/worker.py`
- `config/config.yaml`
- `config/scopedex/presets.yaml`
- `src/degenscope_v2/persistence/store.py`
- `src/degenscope_v2/web/main.py`
- `src/degenscope_v2/web/routes/observability.py`
- `tests/test_scopedex_contracts.py`
- `tests/integration/test_scopedex_storage_and_observability.py`
- `External_Projects_to_Reference/dexscraper-vincentkoc`
- `External_Projects_to_Reference/pumpfun-apis`

## 4) Scope Contract

### In Scope

- Re-open the live ScopeDex code and artifacts, compare them to the PRD/TDD, and identify where prompt 16 is incomplete, overgeneralized, or suboptimal.
- Use the reference projects to benchmark architecture and behavior, especially around typed transport clients, browser/session handling, queue discipline, worker lifecycle, cache/dedupe, and graceful degradation.
- Fix only confirmed gaps in production code, tests, config, docs, or prompt-pack wording.
- Update the discrepancy log and any downstream prompt text that depends on the audited contract.

### Out of Scope

- Prompt 17 dynamic lineage implementation.
- New chain families, new market-intelligence products, or trading behavior.
- Manual DexScreener discovery as a substitute for live code inspection.

### Non-Goals

- Treating prompt 16 text as sufficient proof that the current implementation matches the PRD/TDD.
- Importing reference-project code verbatim or turning any reference project into a runtime dependency.
- Widening the audit into social, wallet, or alerting work unless the prompt 16 seam directly exposes a confirmed defect there.

### Assumptions Allowed

- Prompt 15 transport findings and prompt 16 slice artifacts are the current upstream truth unless live code contradicts them.
- Reference projects are pattern sources, not authorities that override the PRD/TDD.

## 5) Behavior Contract

1. **Current behavior:** prompt 16 exists and the live ScopeDex package is implemented, but its production-grade fit still needs a hard audit.
2. **Required behavior:** compare live implementation against PRD/TDD and reference projects, identify concrete gaps, fix only confirmed defects, and leave a clear readiness verdict for prompt 17.
3. **Input/Output contract:** output a gap matrix with exact file anchors, affected requirement, severity, fix status, and downstream effect; if a gap remains open, state why and who owns it.
4. **Integration points:** ScopeDex client/worker/preset/queue modules, provider-budget admission, SQLite persistence, observability route, app lifecycle, and the relevant prompt-pack files.
5. **Risk notes:** suboptimal worker topology, incomplete preset coverage, budget admission drift, redaction leaks, observability mismatch, and prompt-chain overconfidence.

## 6) Implementation Rules

- Re-open the live PRD, technical design, prompt 15/16 artifacts, and the reference projects before judging anything.
- Benchmark the code against battle-tested reference patterns for transport, worker lifecycle, queueing, and failure handling; if a better pattern is available and still fits DegenScope boundaries, adopt it and explain the match.
- Fix the smallest safe surface that closes a confirmed gap, and add or adjust tests for every production change.
- If the mismatch is only in prompt wording, patch the prompt pack in place and record the drift.
- Do not start prompt 17 until this audit is either clean or explicitly blocked with a documented remainder.
- Keep browser/control transport separation intact; the blocked control lane must remain unavailable, not a fallback.

## 7) Verification Plan

```bash
test -f playground/out/dexscreener_spike/transport_decoder_report.json
test -f playground/out/dexscreener_spike/transport_decoder_hypothesis_matrix.json
test -f playground/out/scopedex_slice/scopedex_discovery_enrich_budget_report.json
test -f playground/out/scopedex_slice/scopedex_discovery_enrich_budget_matrix.json
rg -n "browser|cookie|ws|budget|cooldown|retention|observability|dedupe" src/degenscope_v2/scopedex src/degenscope_v2/web src/degenscope_v2/persistence
rg -n "ws|queue|cache|retry|session|browser|cookie|rate" External_Projects_to_Reference/dexscraper-vincentkoc External_Projects_to_Reference/pumpfun-apis
poetry run pytest tests/test_scopedex_contracts.py tests/integration/test_scopedex_storage_and_observability.py playground/tests/scopedex_discovery_enrich_budget_spike.py -q
poetry run pytest tests/ playground/tests/ -k 'scopedex and (worker or enrich or cache or budget or transport)' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: explicit chain presets cover Solana, BSC, Base, Ethereum, and TON; the browser lane stays the only live transport path; the blocked control lane never becomes a fallback; worker startup/shutdown is config-gated; queue dedupe and route-family cooldown behavior are explicit; market-snapshot retention and pruning stay bounded; observability reflects actual worker health; and prompt 17 does not inherit unverified assumptions.

## 8) Deliverables

Gap matrix, remediation diffs, test results, discrepancy-log updates, prompt-pack drift notes, and a clear prompt-17 readiness verdict.

## 9) Blocking Conditions

Any unresolved PRD/TDD mismatch, unsupported reference-based claim, browser/control split violation, or inability to verify the live artifacts blocks prompt 17 until the gap is fixed or explicitly recorded as a remainder.

## 10) Traceability Map

PRD/TDD → prompt 15 artifacts → prompt 16 code/config/tests → reference-project comparison → gap matrix → remediation → prompt 17 readiness.

## 11) Mandatory Claim Verification Gate

Do not accept prompt 16 as production-grade without reopening the live code, configs, tests, artifacts, and reference projects. If a reference project does not directly support the claim, do not use it as proof.

## 12) Detailed Behavior and Pattern References

- **ScopeDex worker contract:** Pattern reference: `Tracked_Resources/modern_degenscope_prd.md (§9.3)` — first-party worker topology, route families, cache, degradation, and budgets.
- **Adapter and worker design:** Pattern reference: `Tracked_Resources/modern_degenscope_technical_design.md (§3.4, §4.4, §5.1, §8)` — worker and adapter shape expected by the prompt chain.
- **Transport proof artifact:** Pattern reference: `playground/out/dexscreener_spike/transport_decoder_report.json` and `playground/out/dexscreener_spike/transport_decoder_hypothesis_matrix.json` — browser/control split and dependency verdict.
- **Live worker proof artifact:** Pattern reference: `playground/out/scopedex_slice/scopedex_discovery_enrich_budget_report.json` and `playground/out/scopedex_slice/scopedex_discovery_enrich_budget_matrix.json` — accepted prompt-16 chain registry and implementation matrix.
- **Reference architecture:** Pattern reference: `External_Projects_to_Reference/dexscraper-vincentkoc` and `External_Projects_to_Reference/pumpfun-apis` — compare architecture and behavior patterns only, never runtime import paths.
