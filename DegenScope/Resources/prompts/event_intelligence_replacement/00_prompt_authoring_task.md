# Task Prompt: Author Event-Centric Social Intelligence Replacement Prompt Pack

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_00_authoring`
- **Task Type:** `prompt_authoring`
- **Priority:** P0
- **Target Branch:** main
- **Depends on:** `.cursor/plans/event_intelligence_core_b73753b0.plan.md` (complete)
- **Parallel track:** none
- **Owner Intent:** Create a complete, verification-driven, sequenced prompt pack that enables a downstream implementing agent (weakest plausible executor) to spike, build, test, and deploy the full Event-Centric Social Intelligence Replacement system through independent context windows
- **Allowed production change:** none (authoring only; no implementation in this task)

## 2) Objective and Business Context

The plan `.cursor/plans/event_intelligence_core_b73753b0.plan.md` defines a complete architectural replacement of the tweet-centric F1/F2/F3/reverse substrate with a typed, event-centric intelligence core that:

- Fuses Twitter and market observations before alerting decisions
- Exploits early `tweet_detected` signals and monotonically enriches with `new_tweet` payloads
- Preserves specialized Groq roles (A, B, S, N) with lane-specific failure semantics
- Targets ≤2 second p95 DegenScope-owned processing latency
- Persists scored alerts AND abstentions for counterfactual calibration
- Maintains SQLite authority throughout

**The challenge:** This extensive system change requires a weakest-plausible-executor model (possibly much smaller than you, who created the plan) to implement it across multiple independent context windows, each building on prior work it cannot see.

**Your mission:** Author a complete series of task prompts that pack everything needed to execute the full plan. Each prompt must be self-contained (all context inlined), verification-gated (machine-checkable done criteria), and hard-bounded (explicit in/out scope), following the spike-first, SQLite-authoritative, Poetry-executed DegenScope patterns.

## 3) Codebase Anchors

**Mandatory style and structure contracts:**

- `AGENTS.md` / `CLAUDE.md` — Python style baseline, spikes-first contract, task completion verification gate
- `.cursor/rules/project-rules-and-memories.md` — Poetry execution, spike locations (`playground/tests/` → `playground/out/`), local-only paths, multi-chain scope
- `Resources/prompts/prompt_structure.md` — canonical template (this is your AUTHORITATIVE guide)
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` — evidence labels, universal assertions
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — drift resolution protocol

**Plan to decompose:**

- `.cursor/plans/event_intelligence_core_b73753b0.plan.md` — complete architecture, todos, contracts, verification gates

**Current substrate to replace (read for contract preservation):**

- `src/degenscope_v2/social/substrate_service.py` — current F1/F2/F3/reverse orchestration
- `src/degenscope_v2/social/groq_role_gates.py` — Role A/B contracts to preserve
- `src/degenscope_v2/social/forward_paths.py` — current token association logic
- `src/degenscope_v2/web/routes/twitterfetcher.py` — `tweet_detected` / `new_tweet` webhook ingress
- `src/degenscope_v2/alerting/alert_router.py` — alert contracts, Argus budget integration
- `src/degenscope_v2/persistence/store.py` — SQLite authority patterns to follow

**Knowledge base (architectural context):**

- `docs/knowledge-base/00-overview.md` — runtime model, multi-chain scope
- `docs/knowledge-base/01-style-and-workflow.md` — spike-first workflow
- `docs/knowledge-base/03-persistence.md` — SQLite/Redis authority boundaries
- `docs/knowledge-base/07-social-substrate.md` — current substrate architecture

## 4) Scope Contract

### In Scope

**Primary deliverable:** A numbered series of task prompts under `Resources/prompts/event_intelligence_replacement/` that collectively enable implementation of the full plan:

1. **Series overview prompt** (`00_event_intelligence_series_overview.md`) — governance, sequencing, authority order, blocking conditions
2. **Spike prompts** (as needed) — prove unknown provider/Groq/latency behaviors BEFORE production changes
3. **Implementation prompts** (major slices) — land production code using spike-verified contracts
4. **Verification prompts** (as needed) — integration verification, regression gates, cutover validation
5. **Documentation alignment prompt** (final) — sync PRD/TDD/discrepancy log

**Pack completeness criteria:**

- Every todo in the plan maps to a prompt (or explicit DEFER with rationale)
- Every `unknown-needs-spike` claim triggers a spike prompt BEFORE the implementation prompt that depends on it
- Sequencing is explicit: strict order where dependencies exist, parallel tracks where work is independent
- No prompt assumes context from another prompt beyond explicit artifact paths
- Each prompt is executable by a model that has never seen the planning session

### Out of Scope

- **Implementation work** in this authoring task (no changes to `src/`, `config/`, `tests/`)
- **Spike execution** (prompts will direct that work, but you don't run spikes now)
- **Scope changes** to the plan (if you discover ambiguities, flag them for the owner; don't expand/contract the plan)
- **Alternative architectures** (the plan's event-centric, typed, deterministic-first design is locked)

### Non-Goals

- Prompts for unrelated DegenScope work (Bags, PumpFun direct paths unless the plan explicitly requires coordination)
- Comprehensive testing prompts for every module (focused regression and integration tests only)
- Perfect prompt length uniformity (some overviews may be 200 lines; some spikes may be 80 lines)

## 5) Behavior Contract

### Change 1: Create complete prompt series directory structure (P0)

**Current:** No `Resources/prompts/event_intelligence_replacement/` directory exists

**Required:**

- Create directory `Resources/prompts/event_intelligence_replacement/`
- Proposed Series structure:
  ```
  00_event_intelligence_series_overview.md          # Governance
  01_replay_baseline_spike.md                        # todo: replay-baseline
  02_reference_pattern_review.md                     # todo: reference-pattern-review
  03_event_contracts_design.md                       # todo: event-contracts
  04_research_ledger_implementation.md               # todo: research-ledger
  05a_groq_role_s_spike.md                           # Role S semantic interpretation spike
  05b_entity_extraction_spike.md                     # Local entity extraction spike
  05c_interpretation_pipeline_implementation.md      # todo: interpretation-pipeline
  06_unified_lifecycle_implementation.md             # todo: unified-lifecycle
  07_narrative_alerts_implementation.md              # todo: narrative-alerts
  08_alpha_subscriptions_implementation.md           # todo: alpha-subscriptions
  09_cutover_verification.md                         # todo: cutover-cleanup (verify first)
  10_cutover_cleanup.md                              # todo: cutover-cleanup (remove old code)
  11_documentation_alignment.md                      # Final doc sync
  ```
  (Adjust numbering as you decompose; this is illustrative)

**Pattern reference:** `Resources/prompts/production_integrity_remediation/` series structure; `Resources/prompts/prompt_structure.md` §12 skeletons

**Integration:** Each prompt must cite its dependencies (`Depends on:` in Task Metadata), reference spike artifacts explicitly (`playground/out/<spike_name>/<file>.json`), and include the Mandatory Claim Verification Gate

**Risk:** If prompts are not self-contained, the downstream executor will guess at missing context and diverge from the plan

### Change 2: Author series overview as governance document (P0)

**Current:** No overview exists

**Required:** `00_event_intelligence_series_overview.md` must include:

- **Task Metadata** with series scope and authority order
- **Investigation Findings Matrix** mapping plan todos to prompt assignments
- **Generated File List** with prompt number, type (spike/implementation/verification), and brief purpose
- **Sequencing Rationale** explaining which prompts must run in strict order vs parallel tracks
- **Authority Order** (live code > plan > spike artifacts > prompts > reference patterns)
- **Strict Execution Order table** with dependencies and stop conditions
- **Codebase Anchors** (global for series: `AGENTS.md`, plan, knowledge base)
- **Scope Contract** (series level: what the full pack achieves)
- **Required Evidence Format** reminding downstream implementers to put forensic narrative in chat, JSON under `playground/out/`
- **Blocking Conditions** (when to halt the series: e.g., spike verdict STOP, mypy regression, replay acceptance failure)
- **Mandatory Claim Verification Gate**

**Pattern reference:** `Resources/prompts/production_integrity_remediation/00_remediation_series_overview.md`

### Change 3: Decompose plan todos into sequenced implementation units (P0)

**Current:** Plan has 9 high-level todos

**Required:** Break each todo into spike-first implementation slices:

| Plan todo                  | Spike prompt(s)                                              | Implementation prompt(s)                                 | Notes                                     |
| -------------------------- | ------------------------------------------------------------ | -------------------------------------------------------- | ----------------------------------------- |
| `replay-baseline`          | `01_replay_baseline_spike.md`                                | Inline in spike (corpus building + baseline measurement) | Jupiter/ANSEM required cases              |
| `reference-pattern-review` | `02_reference_pattern_review.md`                             | Inline (clone, inspect, record patterns)                 | Bounded; no imports                       |
| `event-contracts`          | None (design)                                                | `03_event_contracts_design.md`                           | Typed models under `intelligence/`        |
| `research-ledger`          | None (if SQLite schema spike needed, add)                    | `04_research_ledger_implementation.md`                   | Point-in-time ledger tables               |
| `interpretation-pipeline`  | `05a_groq_role_s_spike.md`, `05b_entity_extraction_spike.md` | `05c_interpretation_pipeline_implementation.md`          | Roles A/B preserved, S/N added            |
| `unified-lifecycle`        | None (uses prior spike artifacts)                            | `06_unified_lifecycle_implementation.md`                 | Coordinator with 4 outcomes               |
| `narrative-alerts`         | Spike if clustering needs proof                              | `07_narrative_alerts_implementation.md`                  | Replay-gated Role N                       |
| `alpha-subscriptions`      | Outcome taxonomy spike if needed                             | `08_alpha_subscriptions_implementation.md`               | Dynamic monitoring policy                 |
| `cutover-cleanup`          | None                                                         | `09_cutover_verification.md` + `10_cutover_cleanup.md`   | Verify parity first, then delete old code |

For each prompt, apply the spike-first contract from `AGENTS.md`: if behavior depends on unspiked assumptions (Groq token budget, Role S contract shape, latency under load, TwitterFetcher `tweet_detected` field availability), **spike MUST come first**.

### Change 4: Make every prompt self-contained for weakest executor (P0)

**Current:** Plan assumes continuous advisor context

**Required:** Each prompt must inline:

- **Exact file paths** with current-state code excerpts (small, illustrative) or symbol names
- **Repo conventions** with exemplar (e.g., `PersistenceStore.transactional()` pattern from `persistence/store.py`)
- **Verified commands** (`poetry run mypy src/`, `poetry run python playground/tests/<spike>.py`)
- **No "as discussed above"** — the agent has no prior context
- **Concrete acceptance criteria** (e.g., "mypy passes with no new errors; `playground/out/role_s_spike/verdict.json` exists with `decision: PROCEED` for token-reference-strength contract")

**Pattern reference:** `Resources/prompts/prompt_structure.md` §2 (token budget), §11 (Mandatory Claim Verification Gate requires re-reading all paths)

### Change 5: Embed verification gates at every step (P0)

**Current:** Plan has acceptance criteria at the end

**Required:** Every prompt must end with:

- **Verification Plan** section with exact commands and expected outputs
- **Acceptance Evidence Contract** section citing `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` and adding task-specific criteria
- **Requirement Traceability** table (implementation prompts only)
- **Mandatory Claim Verification Gate** (final operational block)

Machine-checkable examples:

- Spike: "Artifact `playground/out/role_s_spike/verdict.json` exists; contains `decision: PROCEED` for all required rows; no secrets in output"
- Implementation: "`poetry run mypy src/` exits 0; `poetry run pytest -q -k test_event_coordinator` passes; `src/degenscope_v2/intelligence/coordinator.py` exists with `EventCoordinator.decide()` signature"

### Change 6: Handle unknown/spike-dependent claims explicitly (P0)

**Current:** Plan contains claims like "2-second p95 target," "Role S compact contract," "FlashRank latency on production hardware"

**Required:** For every claim that depends on measurement:

- **Before the implementation prompt:** author a spike prompt that proves/disproves it
- **In the spike prompt:** define pass/fail criteria, artifact paths, hypothesis matrix with `PROCEED/RESOLVE/HOLD/STOP` verdicts
- **In the implementation prompt:** cite the spike artifact path and state which matrix rows are `PROCEED`

Example:

- Spike `05a_groq_role_s_spike.md`: "Prove Role S contract (stance, semantic_target, event_kind, token_reference_strength, confidence, abstain) fits within per-role token budget (~400-420 tokens) and returns structured output within 500ms p95"
- Implementation `05c_interpretation_pipeline_implementation.md`: "Depends on: `event_intelligence_replacement_05a` (spike artifact `playground/out/role_s_spike/verdict.json` with token budget and latency rows `PROCEED`)"

## 6) Implementation Rules

**Prompt authoring standards (this task):**

- Follow `Resources/prompts/prompt_structure.md` canonical template exactly
- Use numbered section headings for task prompts (§3 ordering)
- Keep within token budget: implementation ≤150 lines (~3k tokens), spike ≤100 lines (~2k tokens), overview ≤200 lines (~4k tokens)
- State each requirement **once** (don't repeat verbatim across Scope/Behavior/Acceptance)
- Reference files by path and symbol; don't inline large code blocks the agent can read
- Assign forensic narrative to **agent completion chat**, not `playground/out/*.md`
- Use canonical DegenScope taxonomy: `meta_mcap_cluster` (not "copycat"), launchpad lineage terms, multi-chain scope

**Sequencing and dependency clarity:**

- Series overview must list every prompt in execution order with explicit dependencies
- Mark parallel tracks with letters (A, B, C) when work is independent
- Spike prompts block `src/` changes until verdict is `PROCEED` or `RESOLVE` (not `STOP` or `DEFER`)
- Implementation prompts cite spike artifacts and include replay commands when applicable

**Verification rigor:**

- Every prompt ends with Mandatory Claim Verification Gate (§11 of `Resources/prompts/prompt_structure.md`)
- Python baseline gates (`mypy`, `black`, `ruff`) required for any `src/` change
- Spike artifacts under `playground/out/<spike_name>/` must be machine-readable JSON/CSV
- Acceptance Evidence Contract must be checkable by the downstream implementer without subjective judgment

**Authority and evidence:**

- Plan `.cursor/plans/event_intelligence_core_b73753b0.plan.md` is architecture authority
- Live code (`src/`, `config/`) is behavior authority when contracts conflict
- `AGENTS.md` is style/workflow authority
- Reference repos (`External_Projects_to_Reference/`) are patterns to adapt, not dependencies to import
- Cite evidence status: `repo-verified`, `spike-verified`, `reference pattern`, `inferred design`, `unknown-needs-spike`

## 7) Verification Plan

### Authoring verification (during this task)

1. **Completeness check:**

   ```bash
   # List authored prompts
   ls -1 Resources/prompts/event_intelligence_replacement/

   # Verify every plan todo has a prompt assignment
   # (Manual review: grep plan todos and cross-reference overview matrix)
   ```

2. **Template compliance check:**
   - Every prompt has Task Metadata with all fields from §5 of `Resources/prompts/prompt_structure.md`
   - Every prompt has Mandatory Claim Verification Gate as final operational section
   - Spike prompts have Spike Contract section (§7 structure)
   - Implementation prompts have Behavior Contract, Implementation Rules, Verification Plan, Acceptance Evidence Contract, Requirement Traceability

3. **Self-containment check:**
   - Read each prompt as if you have no context from other prompts
   - Verify all file paths are explicit (no "the file we discussed")
   - Verify all acceptance criteria are machine-checkable (no "ensure quality is good")
   - Verify all dependencies are named with prompt ids in Task Metadata

4. **Token budget check:**

   ```bash
   # Rough token estimate (4 chars ≈ 1 token)
   for f in Resources/prompts/event_intelligence_replacement/*.md; do
     echo "$f: $(wc -c < "$f" | awk '{print int($1/4)}') tokens (approx)"
   done
   ```

   - Implementation prompts ≤3000 tokens (≤12,000 chars)
   - Spike prompts ≤2000 tokens (≤8,000 chars)
   - Overview ≤4000 tokens (≤16,000 chars)

5. **Spike-first verification:**
   - For every implementation prompt touching `src/`, verify either:
     - No unspiked assumptions (behavior is `repo-verified`)
     - OR an upstream spike prompt exists with artifact path cited

6. **Python baseline gates (not applicable to authoring; listed for downstream implementers):**
   ```bash
   poetry run mypy src/
   poetry run black src/ --check
   poetry run ruff check src/
   ```

### Done criteria (machine-checkable)

- [ ] Directory `Resources/prompts/event_intelligence_replacement/` exists
- [ ] Series overview `00_event_intelligence_series_overview.md` exists with all required sections
- [ ] Every plan todo has a row in overview Investigation Findings Matrix mapping to a prompt
- [ ] Every prompt file exists as listed in overview Generated File List
- [ ] Every prompt has Task Metadata, Codebase Anchors, Scope Contract, Verification Plan, Mandatory Claim Verification Gate
- [ ] Every spike prompt has Spike Contract section with hypothesis matrix structure
- [ ] Every implementation prompt cites dependencies (none or prompt ids) in Task Metadata
- [ ] No prompt exceeds token budget (checked via wc -c)
- [ ] Series overview Strict Execution Order table shows dependencies and stop conditions
- [ ] Forensic artifacts assigned to chat, not `playground/out/*.md` (stated in prompts)

## 8) Acceptance Evidence Contract

Follow `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` and `AGENTS.md` task completion verification gate.

### Final completion report format

```text
1. Authored prompts:
   - List each file under Resources/prompts/event_intelligence_replacement/
   - One-line purpose for each

2. Completeness verification:
   - Plan todo coverage table (every todo → prompt assignment)
   - Spike-first coverage (every unspiked claim → spike prompt)
   - Dependency chain validation (no circular deps, no dangling refs)

3. Template compliance:
   - Spot-check 3 prompts (overview, 1 spike, 1 implementation) for required sections
   - Token budget violations (if any, with mitigation)

4. Self-containment verification:
   - Read 2 implementation prompts as if no context: are file paths explicit? acceptance criteria checkable?

5. Risks and follow-ups:
   - Ambiguities in plan that prompts flag for owner review
   - Deferred todos with rationale
   - Downstream execution blockers (if any)

6. Discrepancy log:
   - New/updated rows in Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md (if plan claims drifted during decomposition)
```

### Acceptance criteria

1. **Completeness:** Every plan todo mapped to a prompt or explicit DEFER
2. **Spike-first:** Every unspiked assumption has a spike prompt BEFORE the implementation prompt
3. **Self-contained:** Prompts are executable by weakest-plausible-executor model with no advisor context
4. **Verification-gated:** Every prompt has machine-checkable done criteria
5. **Template-compliant:** Required sections present per `Resources/prompts/prompt_structure.md`
6. **Token-budgeted:** No prompt exceeds 2x target tokens without strong justification
7. **Sequenced:** Series overview Strict Execution Order table is unambiguous and complete

## 9) Deliverables

**Primary:**

- `Resources/prompts/event_intelligence_replacement/00_event_intelligence_series_overview.md`
- `Resources/prompts/event_intelligence_replacement/01_*.md` through `Resources/prompts/event_intelligence_replacement/NN_*.md` (complete numbered series)
- Optional: `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` (if plan ambiguities discovered)

**Completion report in chat:**

- Authored file list with purposes
- Plan todo coverage verification
- Template compliance spot-check results
- Self-containment verification results
- Flagged ambiguities or blockers

## 10) Requirement Traceability

| Requirement                                   | Implemented                                                                            | Verified                                  | Gaps / follow-up            |
| --------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------- | --------------------------- |
| Create prompt series directory                | `Resources/prompts/event_intelligence_replacement/` directory + files                  | File listing                              | none                        |
| Author series overview governance             | `00_event_intelligence_series_overview.md` with all sections                           | Spot-check required sections present      | none                        |
| Decompose plan todos into spike-first prompts | Investigation Findings Matrix in overview + numbered prompt files                      | Cross-reference plan todos to matrix rows | Ambiguities flagged in chat |
| Make prompts self-contained                   | File paths explicit, acceptance criteria checkable in each prompt                      | Read 2 prompts without context            | none                        |
| Embed verification gates                      | Verification Plan + Acceptance Evidence + Mandatory Claim Verification in every prompt | Spot-check 3 prompts                      | none                        |
| Handle spike-dependent claims                 | Spike prompts BEFORE implementation prompts in sequencing                              | Verify dependencies in Task Metadata      | none                        |

## 11) Mandatory Claim Verification Gate

Before writing prompt files, re-read:

1. `.cursor/plans/event_intelligence_core_b73753b0.plan.md` — confirm todos, architecture decisions, verification gates; note any ambiguities to flag
2. `Resources/prompts/prompt_structure.md` — verify you have the current canonical template sections, token budgets, skeleton structures
3. `AGENTS.md` — verify spike-first contract, task completion verification gate, Python baseline requirements
4. `.cursor/rules/project-rules-and-memories.md` — verify Poetry execution, spike paths, multi-chain scope
5. `src/degenscope_v2/social/substrate_service.py`, `social/groq_role_gates.py`, `web/routes/twitterfetcher.py` — verify current F1/F2/F3/reverse contracts to preserve during replacement

Confirm:

- Every file path in your prompts exists on the active branch (use file tree or `listDirectory` if unsure)
- Every config key, table name, log event name is verified against live code
- No prompt assumes context from another prompt beyond explicit artifact paths
- Spike-first contract is enforced: implementation prompts cite spike artifacts with `PROCEED` verdicts

If any plan claim is ambiguous (e.g., "2-second p95" without workload definition, "Role S contract" without example), **flag it in your completion chat** as "owner clarification recommended: [claim] — affected prompts: [list]".

Do not invent missing details; prompts should direct the downstream implementer to spike unknowns.

---

## Notes for Success

**What makes this authoring task different from implementation:**

- You are not implementing the event intelligence system
- You are creating the instructions that will enable a downstream agent (with no advisor context) to implement it
- Success = downstream agent can execute your prompts in order and arrive at the plan's architecture

**Key mindset shifts:**

- **Explicitness over brevity:** Better to repeat a file path than assume the executor remembers it
- **Verification over trust:** Better to require artifact proof than assume the executor will "do it right"
- **Spike-first discipline:** Better to have 3 extra spike prompts than 1 implementation prompt that guesses at behavior

**Pattern libraries to reference:**

- `Resources/prompts/production_integrity_remediation/` — recent DegenScope prompt series with overview, parallel tracks, REM-id mapping
- `Resources/prompts/modern_degenscope_prompt_pack/` — feature build sequence (note: larger scope, may be denser than ideal)
- `External_Projects_to_Reference/Twitter-Fetcher/.cursor/prompts/` — reference pattern for section ordering
- `External_Projects_to_Reference/Twitgram-Bot-Production/.cursor/prompts/` — reference pattern for token budget discipline

**Common pitfalls to avoid:**

- Prompts that say "improve the token association logic" without defining acceptance criteria
- Spike prompts that don't define pass/fail before running the spike
- Implementation prompts that depend on a spike but don't cite the artifact path
- Forensic narrative requested as markdown under `playground/out/` (forbidden — chat only)
- Line-number anchors that will go stale (use symbol names + file paths instead)
- Circular dependencies (prompt A depends on B, B depends on A)

Execute thoughtfully. The downstream implementer is depending on your clarity.
