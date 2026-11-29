# TASK TITLE: Post-Implementation Review and Closure — Prompt 23 SMI Groq Role A / B / C1 + Stage 0

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_24`
- **Task Type:** `verification` + bounded `gap_closure` (fix only gaps proven by audit — no redesign)
- **Priority:** P0 — confirm Prompt 23 structural landing; P0 — close doc/test/tooling gaps (GROQ-24-01..08); P1 — code hygiene (GROQ-24-10..14); P2 — staging spikes only (no production Groq enable)
- **Target:** branch with Prompt 23 implementation landed (`groq_role_gates.py`, Stage 0 bundle, F2 reorder, shadow module deleted)
- **Depends on:**
  - [`Resources/prompts/production_integrity_remediation/23_smi_groq_one_pass_role_abc_implementation.md`](23_smi_groq_one_pass_role_abc_implementation.md) — implementation contract and §13 blocking conditions
  - [`Resources/prompts/production_integrity_remediation/22_2026_social_market_intelligence_post_implementation_review_and_closure.md`](22_2026_social_market_intelligence_post_implementation_review_and_closure.md) — non-regression baseline (F1 v1 SMI, persistence, leading indicator)
  - [`.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md`](../../../.cursor/plans/smi_groq_one-pass_eafd2ed6.plan.md) — do not edit
  - Phase 2 spike artifacts: [`playground/out/groq_prompt_v2/`](../../../playground/out/groq_prompt_v2/)
  - `AGENTS.md` / `CLAUDE.md` — task-completion verification gate
- **Relationship to prompt 23:** Prompt 23 landed architecture. **This prompt verifies claims, closes proven gaps, and issues staging-ready / conditional-go verdict** — not production Groq enable.
- **Allowed production change:**
  - `tests/` — integration tests for movement hole, catalyst C1, prompt parity, webhook author skip
  - `docs/knowledge-base/` — `07-social-substrate.md`, `REVIEW_2026_social_market_intelligence_stack.md`, `08-alerting-catalyst.md` (sync only)
  - `Resources/audits/2026_social_market_intelligence_stack_architecture.md` — F2 sequence update
  - `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
  - Bounded fixes in `src/degenscope_v2/social/groq_role_gates.py`, `twitter_search_worker.py`, `catalyst/cluster_evaluator.py`, `catalyst/models.py`, `substrate_service.py` (header surfacing only)
  - `playground/tests/extract_tf_author_blacklist.py` (regeneration helper)
  - Optional sanitized JSON under `playground/out/groq_prompt_v2_closure/`
- **Forensic narrative:** task completion chat only — not markdown under `playground/out/`

## 2) Objective and Business Context

An implementing agent reported Prompt 23 complete with passing mypy, ruff, black, and ~48 focused pytest cases. **Treat that report as a hypothesis, not evidence.**

Prompt 23 corrected a **pipeline order bug** (F2 DexSearch before semantic gate) by landing Stage 0 TF author denylist, Role A pre-pair gate, Role B movement homonym, Role C1 catalyst corroboration, unconditional removal of post-pair F2 v1 SMI, and retirement of `f2_groq_shadow.py`.

**This prompt must:**

1. Re-verify every Prompt 23 workstream against live code, tests, and docs.
2. Close gaps identified in the independent Prompt 23 review (GROQ-24-01..14).
3. Confirm Prompt 22 behaviors were not regressed.
4. Produce **staging-ready conditional-go** with explicit spike gates before any `groq_role_*` or webhook author flag enable in production yaml.

**Do not sign off "production ready."** Sign off **"structural landing verified; staging enable pending spikes X, Y, Z."**

### Instruction to implementing agent (mandatory)

> Where Prompt 23 completion chat says "manual review," "grep pass," or "verified in code," replace with **executable proof**: ripgrep output, pytest name, or spike artifact path. If a claim is false, fix the gap or record explicit defer with owner — do not repeat the false claim in your traceability table.

### Rollout nuance (verify and document)

- `content_exclusion_enabled: true` + `content_exclusion_apply_to_webhook_ingest: false` in yaml: **webhook author denylist is off** until staging enable.
- **Search hydrate author filtering** may still run when `content_exclusion_enabled` is true (author check not gated on `webhook_ingest` lane). Confirm this matches intended rollout; document in discrepancy log.
- Do not report "author exclusion on all webhook events" as production posture until `content_exclusion_apply_to_webhook_ingest: true` in staging with evidence.

## 3) Post-Implementation Findings Matrix

Verified against live branch Jul 11, 2026 (independent review of Prompt 23 landing). Re-verify before edit (§15).

| ID | Finding | Evidence (Jul 11 review) | Closure action |
|----|---------|--------------------------|----------------|
| **GROQ-24-01** | No `03_discrepancy_log.md` Prompt 23 entry | Grep: no `production_integrity_remediation_23` in discrepancy log | WS C: add enable order, rollback, webhook defer |
| **GROQ-24-02** | `REVIEW_2026_social_market_intelligence_stack.md` §2.8 missing | No Stage 0 / Role A/B/C1 section in REVIEW doc | WS C: add §2.8 |
| **GROQ-24-03** | `07-social-substrate.md` stale shadow docs | References `f2_groq_shadow.py`, `_run_f2_groq_shadow` | WS C: replace with Role A/B + retired shadow note |
| **GROQ-24-04** | Architecture audit F2 sequence stale | No Role A / pre_pair in architecture audit | WS C: update F2 forward sequence |
| **GROQ-24-05** | Movement-hole integration test missing | No test: author-excluded tweet absent from stem lookup | WS B: add substrate integration test |
| **GROQ-24-06** | `test_catalyst_cluster_evaluator.py` no Role C1 | C1 only in `test_groq_role_gates.py` fake-gate contract | WS B: evaluator integration test |
| **GROQ-24-07** | C1 `reason_codes` not in cluster view | `_build_view` → `CatalystClusterAlertViewModel` lacks field | WS D: wire field or document defer + sync KB |
| **GROQ-24-08** | `extract_tf_author_blacklist.py` missing | No regen script under `playground/tests/` | WS C/D: add script |
| **GROQ-24-09** | "48 focused tests ✅" unverified | Agent chat claim only | WS A: re-run pytest; record exact command + count |
| **GROQ-24-10** | `GROQ_CHAT_COMPLETIONS_URL` duplicated | Both `groq_key_pool.py` and `groq_role_gates.py` | WS D: import from key_pool |
| **GROQ-24-11** | Search worker `or True` dead branch | `twitter_search_worker.py` author skip block | WS D: clean control flow |
| **GROQ-24-12** | No prompt verbatim parity test | No test vs `role_contracts.json` | WS B: add parity test |
| **GROQ-24-13** | Leading Role B not in alert header | Header from v1 intel only; Role B logged only | WS D: surface homonym signal in header or defer in discrepancy log |
| **GROQ-24-14** | Shadow config keys remain | `forward_f2_groq_shadow_*` in config | WS C: document defer (enable order step 6) in discrepancy log |

### Prompt 23 finding re-verification (SMI-GROQ-01..16)

| ID | Expected post-Prompt-23 state | Verification command / read |
|----|------------------------------|----------------------------|
| **SMI-GROQ-01** | Role A before `rank_stem_candidates`; zero Dex on block | Read `forward_paths.resolve_f2_cashtag_alert`; pytest Role A Dex zero-call |
| **SMI-GROQ-02** | No post-pair F2 intel in `maybe_enqueue_f2` | `rg f2_cashtag_live_pair src/degenscope_v2/social/substrate_service.py` |
| **SMI-GROQ-03** | `groq_role_gates.py` exists with three roles | `rg evaluate_role_a_pre_pair\|evaluate_role_b_movement\|evaluate_role_c1_cluster src/` |
| **SMI-GROQ-04..06** | Author engine + migration 032 + bundle | Read `content_exclusion.py`, migration 032, bundle counts |
| **SMI-GROQ-07** | Escalation helper called | `rg leading_indicator_should_escalate_groq src/` |
| **SMI-GROQ-08** | C1 on `CatalystClusterEvaluator` | Read `cluster_evaluator.py`, `web/main.py` injection |
| **SMI-GROQ-09..10** | Shadow deleted; URL in key_pool | `rg f2_groq_shadow src/` (no module import); read `groq_key_pool.py` |
| **SMI-GROQ-11** | No v2 post-pair on F2 | `rg f2_cashtag_live_pair src/` |
| **SMI-GROQ-13** | F1 unchanged on v1 SMI | Read `_maybe_enqueue_f1`, `_should_block_on_intel` |
| **SMI-GROQ-14** | Per-role flags in config | `grep groq_role_ config/config.yaml` |
| **SMI-GROQ-16** | Author skip = no working-set row | Integration test WS B |

## 4) Spike Reference Matrix

| Workstream | Spike / artifact | Path | Reuse instruction |
|------------|------------------|------|-------------------|
| Role A staging counterfactual | Phase 2 replay + production payload mapping | `playground/out/groq_prompt_v2/role_a_counterfactual_metrics.json`, `role_contracts.json` | Re-measure abstain with `build_role_a_user_payload` mapping before prod enable — **indicative bank metrics are not production SLA** |
| Role contracts | Frozen prompts | `playground/out/groq_prompt_v2/role_contracts.json` | Parity test in WS B |
| Insertion map | Call order | `playground/out/groq_prompt_v2/insertion_points_map.json` | Cross-check vs live `forward_paths.py` |
| Stage 0 policy | TF denylist spec | `playground/out/groq_prompt_v2/stage0_author_policy.json` | Bundle must be TF launchpad union, not 6h news-wire heuristic |
| Role B reverse | No dedicated replay | — | `unknown-needs-spike` before `reverse_stem_groq_homonym_block_enabled: true` |
| Role C1 soak | S2 baseline if present | `playground/out/catalyst_intent/pending_cases.json` | Staging soak before `groq_role_c1_catalyst_enabled: true` |

New closure artifacts (optional): `playground/out/groq_prompt_v2_closure/role_a_production_payload_replay.json`

## 5) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, [`Resources/prompts/prompt_structure.md`](../prompt_structure.md)
- [`Resources/prompts/production_integrity_remediation/23_smi_groq_one_pass_role_abc_implementation.md`](23_smi_groq_one_pass_role_abc_implementation.md) — §7.8 guards, §13 blocking conditions, §15 verification gate
- [`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`](../modern_degenscope_prompt_pack/03_discrepancy_log.md)
- `config/content_exclusion/blocked_authors.json`
- `config/config.yaml` — `twitterfetcher.social_substrate.*`, `scopedex.catalyst_cluster.groq_role_c1_catalyst_enabled`
- `src/degenscope_v2/social/groq_role_gates.py` — Role A/B/C1 prompts and evaluators
- `src/degenscope_v2/social/content_exclusion.py` — Stage 0 author denylist
- `src/degenscope_v2/social/substrate_service.py` — `merge_upsert_from_webhook`, `handle_leading_indicator`, `maybe_enqueue_f2`
- `src/degenscope_v2/social/forward_paths.py` — Role A insertion
- `src/degenscope_v2/social/twitter_search_worker.py` — search hydrate author skip
- `src/degenscope_v2/catalyst/cluster_evaluator.py` — Role C1 fire + recheck
- `src/degenscope_v2/catalyst/models.py` — `CatalystClusterAlertViewModel`
- `src/degenscope_v2/web/main.py` — `GroqRoleGates` lifecycle
- `src/degenscope_v2/persistence/migrations/032_social_working_set_author_id.sql`
- `tests/test_groq_role_gates.py`, `tests/test_catalyst_cluster_evaluator.py`, `tests/test_content_exclusion.py`
- `docs/knowledge-base/07-social-substrate.md`, `REVIEW_2026_social_market_intelligence_stack.md`, `08-alerting-catalyst.md`
- [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](../../audits/2026_social_market_intelligence_stack_architecture.md)

## 6) Scope Contract

### In scope — six workstreams

**A — Audit + traceability**

- Run Mandatory Claim Verification Gate (§15) **before** any code edit; record ripgrep + pytest output in completion chat.
- Produce requirement traceability table mapping Prompt 23 §12 workstreams and GROQ-24-01..14 to **Verified** column = command/test/file — not "manual review."

**B — Test gap closure (P0)**

- `merge_upsert_from_webhook`: spam author → `return None`, no row in repository.
- Movement hole: after author-excluded ingest attempt, `lookup_by_stem_redis_first` / repository stem query does not return excluded tweet.
- `CatalystClusterEvaluator`: engagement fail + `groq_role_c1_catalyst_enabled` + mocked gate → cluster fires when `corroborates_cluster=true`.
- Prompt verbatim parity: `ROLE_*_SYSTEM_PROMPT` == spike `role_contracts.json` system_prompt fields.

**C — Docs + discrepancy (P0)**

- `03_discrepancy_log.md`: Prompt 23 entry — flags default false, enable order (Stage 0 staging webhook → Role A staging → Role B → C1), rollback, webhook defer, shadow key defer (GROQ-24-14).
- `REVIEW_2026_social_market_intelligence_stack.md` §2.8: Stage 0 + Role A/B/C1 utilization row.
- `07-social-substrate.md`: remove active shadow hot-path; document Role A pre-pair, Role B, retired shadow.
- Architecture audit: F2 forward sequence with Role A before DexSearch.

**D — Code hygiene (P1)**

- `groq_role_gates.py`: import `GROQ_CHAT_COMPLETIONS_URL` from `groq_key_pool` (single owner).
- `twitter_search_worker.py`: remove `or True` dead branch; clear author-skip control flow.
- C1 `reason_codes`: add optional field on `CatalystClusterAlertViewModel` and populate from Role C1 result on fire path **or** document P2 defer and align `08-alerting-catalyst.md` to logs-only.
- Leading header (GROQ-24-13): optional `[homonym]` or reason snippet from Role B when v1 intel absent — or explicit defer in discrepancy log.

**E — Staging readiness (P2 — spikes only)**

- Document spike gates for Role A production payload re-measure, Role B reverse block, C1 soak.
- **Do not** set `groq_role_a_pre_pair_enabled`, `groq_role_b_movement_enabled`, `groq_role_c1_catalyst_enabled`, or `content_exclusion_apply_to_webhook_ingest: true` in production yaml.

**F — Prompt 22 non-regression**

- F1 `_should_block_on_intel` unchanged.
- `record_groq_evaluation` on v1 paths still wired.
- Leading indicator config (`leading_indicator_enabled`, `leading_indicator_min_engagement`) unchanged by Prompt 23 scope.
- `groq_social_market_intel_enabled` not documented as F2 master switch.

### Out of scope

- Role A prompt rewording or new Groq model selection.
- Re-enabling post-pair F2 v1 SMI or `f2_groq_shadow` hot path.
- Production Groq enable or live provider soak without owner approval.
- Forensic markdown under `playground/out/`.

### Non-goals

- Do not mark Prompt 23 PASS because files exist — require semantic tests and doc sync.
- Do not import `playground/tests` from `src/`.
- Do not delete `f2_groq_shadow_evaluations` table or `record_f2_groq_shadow_evaluation` (historical retention OK).

## 7) Behavior Contract

### Workstream A — Independent audit

- **Current:** Prompt 23 agent claimed full completion.
- **Required:** Every §12 row and GROQ-24 row has Verified evidence or explicit open gap.
- **Pattern reference:** Prompt 22 §14 Mandatory Claim Verification Gate.

### Workstream B — Integration tests

- **Required:** Tests fail on movement hole regression (excluded author row reachable by stem lookup).
- **Required:** Catalyst evaluator C1 path fires alert when engagement fails but C1 passes.
- **Pattern reference:** `tests/test_groq_role_gates.py` unit patterns; `tests/test_catalyst_cluster_evaluator.py` mock store patterns.

### Workstream C — Documentation truth

- **Required:** No doc claims active `f2_groq_shadow.py` hot path.
- **Required:** Discrepancy log documents Prompt 23 enable order and deferred flags.

### Workstream D — Hygiene and operator surfacing

- **Required:** Single URL constant owner; search worker readable author skip.
- **Required:** C1 reason_codes contract matches KB (view field or documented logs-only defer).

### Workstream E — Staging gates

- **Required:** Chat forensic enable checklist: Stage 0 webhook staging → Role A staging abstain re-measure → Role B → C1.
- **Required:** Label unspiked items `unknown-needs-spike`.

### Workstream F — Prompt 22 non-regression

- **Required:** Ripgrep confirms F1/F2 intel split; persistence lanes distinct (`pre_pair_tweet_gate` vs `f1_exact_ca`).

## 8) Implementation Rules

- **Verify first:** §15 gate before edits; record discrepancies in chat + discrepancy log.
- **Bounded fixes only:** No redesign of Role A placement or C1 cluster API shape.
- **Strict mypy** on `src/`; absolute `degenscope_v2.*` imports; structlog stable event names.
- **Tests:** meaningful integration coverage for GROQ-24-05/06/12 — no trivial asserts.
- **Config:** do not enable role flags in production yaml.
- **Forensic bundle:** staging enable checklist in **chat only**.

## 9) Verification Plan

Run from repo root via Poetry. **Record exact commands and exit codes in completion chat.**

```bash
# Structural audits (must pass — paste output)
rg -n "f2_groq_shadow|_schedule_f2_groq_shadow" src/
rg -n "f2_cashtag_live_pair" src/degenscope_v2/social/substrate_service.py
rg -n "evaluate_role_c1_cluster|evaluate_batch" src/degenscope_v2/catalyst/
rg -n "groq_role_c1_catalyst_enabled" src/degenscope_v2/core/config.py config/config.yaml
rg -n "rank_stem_candidates|evaluate_role_a_pre_pair|enumerate_cluster" src/degenscope_v2/social/forward_paths.py
rg -n "leading_indicator_should_escalate_groq" src/
rg -n "role_a_pre_pair_blocked|role_a_groq_unavailable" src/ tests/

# Docs / config audits
rg -n "f2_groq_shadow" docs/
rg -n "Prompt 23|production_integrity_remediation_23" Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md
grep -E "groq_role_|content_exclusion_apply_to_webhook" config/config.yaml
python3 -c "import json;d=json.load(open('config/content_exclusion/blocked_authors.json'));print('ids',len(d['blocked_author_ids']),'handles',len(d['blocked_author_handles']))"

# Quality gates
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_groq_role_gates.py tests/test_content_exclusion.py tests/test_social_forward_paths.py tests/test_catalyst_cluster_evaluator.py tests/test_catalyst_corroboration_regression.py tests/test_groq_intel_persistence.py -q
```

**Post-fix audits (after WS B/D):**

```bash
rg -n "or True" src/degenscope_v2/social/twitter_search_worker.py
rg -n "GROQ_CHAT_COMPLETIONS_URL" src/degenscope_v2/social/
poetry run pytest tests/ -k "author_exclusion or role_c1 or movement_hole or prompt_parity" -q
```

## 10) Acceptance Evidence Contract

Deliver **requirement traceability table** in task completion chat:

| Requirement | Implemented (Prompt 23) | Verified (Prompt 24) | Gaps / follow-up |
|-------------|-------------------------|----------------------|------------------|
| WS1..WS7 + GROQ-24-01..14 | file refs | command/test/spike | owner or closed |

**Verdict options (pick one):**

- **STRUCTURAL_PASS_STAGING_READY** — Prompt 23 landing verified; GROQ-24 P0 closed; staging enable checklist documented; spikes listed.
- **CONDITIONAL_PASS** — structural code OK; specific P1/P2 items deferred with discrepancy log entries.
- **NO_GO** — Prompt 23 §13 blocking condition still true or GROQ-24 P0 open.

**Success criteria summary:**

- All Prompt 23 §13 blocking conditions remain false (re-verified).
- GROQ-24-01..08 closed or explicitly deferred with owner.
- Integration tests for movement hole and catalyst C1 present and green.
- Docs and discrepancy log synced; no stale shadow hot-path claims.
- Python gates pass.
- Production yaml: all `groq_role_*` false; `content_exclusion_apply_to_webhook_ingest: false`.
- Prompt 22 non-regression confirmed.

## 11) Deliverables

- Gap fixes in `tests/`, bounded `src/` hygiene, docs, discrepancy log
- `playground/tests/extract_tf_author_blacklist.py` (if GROQ-24-08 closed)
- Optional: `playground/out/groq_prompt_v2_closure/*.json`
- Forensic staging enable checklist in **chat**
- Final verdict: STRUCTURAL_PASS_STAGING_READY / CONDITIONAL_PASS / NO_GO

## 12) Requirement Traceability Map

| Workstream | Finding IDs | Primary modules | Verification |
|------------|-------------|-----------------|--------------|
| A Audit | SMI-GROQ-01..16, GROQ-24-09 | ripgrep, pytest | §15 output in chat |
| B Tests | GROQ-24-05, 06, 12 | `tests/` | pytest names |
| C Docs | GROQ-24-01..04, 14 | KB, audit, discrepancy log | rg + diff review |
| D Hygiene | GROQ-24-07, 10, 11, 13 | groq_role_gates, search worker, catalyst | rg + pytest |
| E Staging | P2 spikes | chat checklist | unknown-needs-spike labels |
| F Non-regression | Prompt 22 | F1, persistence, leading | rg + targeted pytest |

## 13) Blocking Conditions

Block Prompt 24 completion if any of:

- Any Prompt 23 §13 blocking condition true on re-audit (post-pair F2 block, Role A after Dex, double v1+Role B on leading, per-tweet C1, C1 flag on wrong config, author rows reachable by movement paths, etc.)
- GROQ-24-01, 02, 03, 04, 05, 06, 08 still open without documented defer
- Stale docs still describe `f2_groq_shadow.py` as active hot path
- No integration test for SMI-GROQ-16 movement hole
- No catalyst evaluator Role C1 integration test
- Mandatory Python gates fail without documented cause
- Production yaml enables any `groq_role_*` or webhook author gate without discrepancy log + staging evidence
- Missing AGENTS.md traceability table in completion chat
- Verdict claims "production ready" or enables Groq roles in prod yaml

## 14) Relationship to Prompt 23 — Do Not Regress

- **Do not** move Role A after `rank_stem_candidates` or re-add post-pair F2 v1 block.
- **Do not** paraphrase Role A prompt (`role_a_pre_pair_tweet_gate_2026_07_11`).
- **Do not** wire `groq_social_market_intel_enabled` as master switch for Roles A/B/C1.
- **Preserve** F1 on v1 SMI; Prompt 22 persistence and leading-indicator wiring.

## 15) Mandatory Claim Verification Gate

**Before writing production code**, verify every anchor below. Stop and record mismatches in chat + `03_discrepancy_log.md`.

1. **F2 call order:** Read `forward_paths.resolve_f2_cashtag_alert` — Role A between `build_f2_ranking_payload` and `rank_stem_candidates`.
2. **F2 post-pair Groq:** Read `maybe_enqueue_f2` — no `_evaluate_market_intel_for_row` lane `f2_cashtag_live_pair`.
3. **Shadow retired:** `rg f2_groq_shadow src/` — no module imports; historical store OK.
4. **Role module:** Read `groq_role_gates.py` — three evaluate entry points; prompt versions match `role_contracts.json`.
5. **Stage 0 bundle:** Count ids/handles in `blocked_authors.json`; confirm TF source note in JSON.
6. **Webhook defer:** Read yaml `content_exclusion_apply_to_webhook_ingest: false`.
7. **Author skip:** Read `merge_upsert_from_webhook` early return on author match.
8. **Search author skip:** Read `twitter_search_worker.py` hydrate loop.
9. **Movement hole test:** Confirm test exists and passes (WS B).
10. **Catalyst C1:** Read `cluster_evaluator._on_cluster_fire` and recheck; confirm `evaluate_role_c1_cluster` not `evaluate_batch`.
11. **C1 config owner:** `groq_role_c1_catalyst_enabled` on `CatalystClusterConfig` only.
12. **Leading matrix:** Read `handle_leading_indicator` — Role B vs v1 `elif`; escalation helper called.
13. **Discrepancy log:** Prompt 23 entry present after WS C.
14. **REVIEW §2.8:** Present after WS C.
15. **Prompt 22 F1:** `_maybe_enqueue_f1` uses `_should_block_on_intel`.
16. **Test count:** Run §9 pytest command; record pass count — do not cite Prompt 23 agent number without re-run.

Label unspiked provider behavior `unknown-needs-spike`. Structural completion (files exist) is not semantic proof.

**Caveat (mandatory):** If any claim in this prompt or Prompt 23 does not match live code on implementation day, stop, document mismatch, update discrepancy log, then proceed with corrected approach only.
