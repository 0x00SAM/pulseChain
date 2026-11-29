# CALLGRAPH AI Prompt Depth Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the CALLGRAPH AI prompts 13a–13e into decision-complete implementation contracts whose required-change sections independently provide Pons-level depth and concrete production ownership.

**Architecture:** Preserve the settled five-prompt split and acyclic dependency graph. Prompt 13a owns shared runtime infrastructure; 13b, 13c and 13d own domain intelligence modules; 13e owns research quality and promotion. Each prompt will describe its complete producer, consumer, persistence, lifecycle, failure, verification, security and rollback boundary without duplicating another prompt’s authority.

**Tech Stack:** Markdown prompt contracts, Python 3.12, Pydantic v2, structlog, SQLite through `PersistenceStore`, existing CALLGRAPH migrations/repository seams, Poetry verification commands, and local `rg`/diff structural checks.

**Spec:** `call_graph/external_research/chatgpt_web_prompt_13_implementation_plan.md`, `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md`, `call_graph/CALLGRAPH_RESEARCH_SPEC.md`, `AGENTS.md`, and the existing CALLGRAPH prompt pack.

## Global Constraints

- Use `DegenScope-V2-Production` and `degenscope_v2` naming exactly; paths remain repo-relative in production contracts.
- Reuse one `PersistenceStore`, one existing Groq pool/client, one lifecycle owner, one canonical `holder_context.py`, one signal registry and one Telegram delivery family.
- AI is evidence-only until the four-stage promotion lifecycle completes; no claim may reach a signer, broadcaster, live capital path or hidden policy.
- Deterministic facts, provider facts, reconstructed facts, inferred annotations, unknown, unavailable, stale, contradictory and unsupported states remain distinct.
- Every prompt must name exact files, symbols, signatures, tables, events, config keys, tests, artifacts, disable behavior, rollback behavior and residual owners.
- Every `Required Changes and Pattern References` section must be at least 100 substantive lines and contain a separate pattern reference for every material change.
- Do not use unnamed future agents, vague “appropriate” handling, placeholder TODO/TBD text, fictional baseline paths, or unsupported provider claims.
- Prompt specifications must not imply that AI runtime, TwitterFetcher hydration, Telegram rendering or promotion is already implemented merely because a downstream prompt owns it.

---

### Task 1: Reconcile the depth baseline and ownership matrix

**Files:**
- Read: `call_graph/prompts/callgraph_prompt_pack/01_capability_registry.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/05_event_evidence_persistence.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/08_identity_inventory.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/12_outcomes_statistics.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/17_runtime_operations.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/19_final_integrity_closure.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/authoring_findings_matrix.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/required_change_ownership_matrix.md`
- Read: `call_graph/prompts/callgraph_prompt_pack/requirement_crosswalk.md`
- Read: `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md`

**Interfaces:**
- Consumes: Existing prompt section order, `CG-F*` findings, `CG-OWN-*` ownership rows, TDD §I/J.1 and the landed 005 schema/domain/config seams.
- Produces: A rewrite checklist mapping every 13a–13e requirement to one prompt section, one implementation owner, one consumer and one verification gate.

- [ ] **Step 1: Inventory established prompt sections and depth.**

  Run `wc -l` and inspect each existing prompt’s sections 1–14. Record the recurring contract sequence: metadata, execution directive, evidence matrix, exact anchors, scope, behavior/data, lifecycle, experimental decision, per-change implementation contracts, verification, acceptance, deliverables, traceability, rollback and claim-verification gate.

- [ ] **Step 2: Build the AI requirement-to-owner map.**

  Map `CG-OWN-160` to 13a, `CG-OWN-161` to 13e plus 14/18 consumers, `CG-OWN-162` to 05b plus 08 C6, and `CG-OWN-163/164` to their current preparation/runtime owners. Retain the explicit no-runtime boundary for 05b.

- [ ] **Step 3: Verify every referenced baseline symbol.**

  Reopen `PersistenceStore.transactional`, `CallGraphRepository`, `ai_models.py`, `CallGraphAIConfig`, `GroqKeyPool`, `LifecycleManager`, `signal_outcomes.py`, `pumpfun/signals.py`, `web/main.py`, existing Telegram worker/ACK seams and the current migration loader. Mark planned CALLGRAPH files as implementation seams, never as baseline proof.

- [ ] **Step 4: Define the depth acceptance checklist.**

  Require each prompt to specify input/output contracts, version identity, source provenance, cutoff rules, queue behavior, ownership, transaction boundaries, retry classes, terminal states, metrics, redaction, focused tests, restart/replay behavior, disabled behavior and explicit stop conditions.

- [ ] **Step 5: Run a pre-edit contradiction scan.**

  Run `rg -n` for old `13_groq_language`, `CALLGRAPH_LANGUAGE_CONTEXT_V1`, `LanguageEvidence`, duplicate context owners, unqualified Twitter monitoring, FOMO, signer/broadcaster and unnamed future ownership. Resolve active contradictions in the prompts and ledger before rewriting.

### Task 2: Rewrite Prompt 13a as the shared AI runtime contract

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/13a_ai_event_intelligence_runtime.md`
- Read: `src/degenscope_v2/call_graph/ai_models.py`
- Read: `src/degenscope_v2/call_graph/repository.py`
- Read: `src/degenscope_v2/core/config.py`
- Read: `src/degenscope_v2/persistence/store.py`
- Read: `src/degenscope_v2/social/groq_key_pool.py`
- Read: `src/degenscope_v2/core/lifecycle.py`
- Read: `src/degenscope_v2/intelligence/signal_outcomes.py`

**Interfaces:**
- Consumes: `AIContextSlice`, `CallGraphAIClaim`, all ten `CallGraphAIJobType` values, four trigger values, `EffectiveConfig.callgraph.ai`, `PersistenceStore`, the existing Groq owner and lifecycle manager.
- Produces: Exact `AIJobRegistry`, `AIJobRequest`, `AIJobResult`, six context-builder methods, grounding result, dispatcher, worker, claim persistence, budget reservation/settlement and replay contracts for 13b–13e, 14, 16a and 18.

- [ ] **Step 1: Replace the compact runtime outline with a complete metadata/evidence/anchor contract.**

  Include task identity, dependencies, owned rows, downstream consumers, current code facts, accepted evidence, planned seams, implementation-first directive and explicit distinction between landed preparation and runtime code to be created.

- [ ] **Step 2: Specify the registry contract.**

  Define handler registration, duplicate detection, unknown-job rejection, priority tier, module gate, trigger set, required context, queue class, timeout, retry class, output schema, version identity and stable error outcomes for every one of the ten jobs.

- [ ] **Step 3: Specify request admission and event conversion.**

  Define how `TOKEN_MOVEMENT_DETECTED`, `CALLER_EXIT_DETECTED`, `CONVERGENCE_EVENT` and `MILESTONE_CROSSED` become bounded job requests, how idempotency keys are built, how duplicate triggers coalesce, and how unsupported/unauthorized inputs remain visible.

- [ ] **Step 4: Specify all six context assemblers.**

  For call, token, movement, caller, conversation and relationship contexts, name source tables, joins, `available_at <= cutoff_at`, limits, ordering, source IDs, missingness, contradictions, availability, schema versions, snapshot hash inputs and future-row exclusion tests.

- [ ] **Step 5: Specify grounding.**

  Define numeric equality checks, evidence-reference existence, timestamp cutoff validation, inventory/relationship/exit prerequisites, provider versus reconstructed facts, contradiction handling, invalid structured output, and the exact unavailable/non-grounded claim result.

- [ ] **Step 6: Specify shared Groq dispatch and budgets.**

  Define injection of the existing client/pool, global hourly/daily ceilings, 50/35/15 tiers, job overrides, module gates, zero-budget behavior, reservation/settlement, timeout, 429, key exhaustion, queue saturation and no provider work inside SQLite transactions.

- [ ] **Step 7: Specify worker lifecycle and recovery.**

  Define bounded queue ownership, startup prerequisites, cleanup registration, cancellation propagation, retry classification, claim-once behavior, restart recovery, lease expiry, overlap replay, terminal persistence, backpressure and health state.

- [ ] **Step 8: Write the 100+ line Required Changes and Pattern References section.**

  Use separate changes for registry, request admission, context assembly, snapshot hashing, grounding, claim writer, Groq pool integration, budget accounting, queue/worker, replay, lifecycle wiring, metrics, redaction and no-capital verification. Each change must include exact anchors, obligations, failure behavior, tests, rollback and a concrete DegenScope pattern reference.

- [ ] **Step 9: Specify tests and artifacts.**

  Require registry coverage, context future leakage, grounding mismatch, zero-budget no-call, per-tier isolation, queue/retry/cancel persistence, duplicate replay, changed version identity, redaction and no policy/Telegram/trader reachability tests.

- [ ] **Step 10: Run prompt self-review.**

  Confirm no 13b–13e domain logic is absorbed, no second Groq client/queue/context authority is introduced, all outputs are bounded and every downstream contract has a named consumer.

### Task 3: Rewrite Prompt 13b as semantic and claim-reality intelligence

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/13b_call_caller_semantic_intelligence.md`
- Read: `src/degenscope_v2/call_graph/ai_models.py`
- Read: `src/degenscope_v2/call_graph/repository.py`
- Read: `src/degenscope_v2/call_graph/acquisition.py`
- Read: `src/degenscope_v2/call_graph/holder_context.py` when landed, otherwise the Prompt-09 contract
- Read: `src/degenscope_v2/pumpfun/signals.py`
- Read: `src/degenscope_v2/intelligence/signal_outcomes.py`

**Interfaces:**
- Consumes: 13a registry/context/grounding/claim APIs, Prompt-08 identity and inventory facts, Prompt-09 holder context, Prompt-10 relationships, Prompt-11 deterministic features and Prompt-12 outcomes.
- Produces: `CallSemanticAnalyzer`, `CallerBehaviorInterpreter`, `ClaimRealityEngine`, typed semantic payloads, deterministic comparison records and observation-only claims for 13c/13d/13e/14/16a.

- [ ] **Step 1: Define semantic ontology and evidence boundaries.**

  Specify thesis category, catalyst, time horizon, stance, self-position, entry/exit language, confidence, unknown and contradiction values. Prohibit motive, legal, scammer, liar, insider and ownership assertions.

- [ ] **Step 2: Define deterministic-first inputs.**

  Name the exact context facts used for call text, caller cadence, outcomes, rewards, inventory, exits, convergence and coverage. Numeric values must come from durable deterministic sources and retain source IDs.

- [ ] **Step 3: Define each service contract.**

  Provide method signatures, request limits, cutoff behavior, output models, prompt/schema versions, job types, trigger mappings, evidence requirements and unavailable behavior for all three services.

- [ ] **Step 4: Define claim-versus-reality comparison.**

  Specify claim decomposition, comparison windows, matched fields, missing fields, conflicting fields, source chronology, consistency rate calculation, minimum coverage and explicit abstention. A semantic interpretation may coexist with a contradictory deterministic fact but cannot overwrite it.

- [ ] **Step 5: Define persistence/read models.**

  Specify `CallGraphAIClaim` fields, job identity, context hash, grounding state, provenance, bounded summary, no raw model output, supersession and read consumers.

- [ ] **Step 6: Write the 100+ line Required Changes and Pattern References section.**

  Separate changes for semantic value objects, deterministic adapters, call analyzer, behavior interpreter, claim decomposition, reality comparison, consistency metrics, grounding integration, claim persistence, replay, unavailable states, structured telemetry, safety language, tests and downstream read models. Every change needs an exact live pattern reference and expected failure behavior.

- [ ] **Step 7: Define adversarial verification.**

  Require numeric equality, future leakage, missing source, contradictory evidence, low coverage, no-accusation output, duplicate replay, disabled dispatch and absence of policy/intent/trader calls.

- [ ] **Step 8: Define rollback and residual ownership.**

  Disable the module gate and preserve deterministic features/outcomes/signals; 13e owns promotion; 14 owns policy consumption; 16a owns rendering.

### Task 4: Rewrite Prompt 13c as token lore and delta intelligence

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/13c_token_lore_movement_intelligence.md`
- Read: `src/degenscope_v2/call_graph/ai_models.py`
- Read: `src/degenscope_v2/call_graph/repository.py`
- Read: `src/degenscope_v2/call_graph/acquisition.py`
- Read: Prompt-07 market/correlation contract
- Read: Prompt-09 holder-context contract
- Read: Prompt-10 relationship contract
- Read: Prompt-11 deterministic-feature contract
- Read: `src/degenscope_v2/pumpfun/attention_exit_worker.py`

**Interfaces:**
- Consumes: 13a context/grounding/claim runtime and 13b semantic evidence, plus deterministic market, lifecycle, holder, inventory, relationship and call facts.
- Produces: `TokenLoreEngine`, `DeltaIntelligenceEngine`, movement calculators, comparison records, bounded lore/delta card read models and observation-only claims.

- [ ] **Step 1: Define token-lore evidence product.**

  Specify token identity, call origin, pre/post movement callers, holder/economic thesis, family relationships, catalysts, contradictions, coverage and source-qualified labels.

- [ ] **Step 2: Define movement intelligence.**

  Specify caller exits, holder rotation, reward/fee changes, market/lifecycle transitions, relationship changes and availability changes. Explicitly prohibit unknown-to-zero coercion and unsupported causal explanations.

- [ ] **Step 3: Define deterministic delta calculation.**

  Define two immutable contexts, cutoff ordering, previous/current values, numeric delta calculation, change type, source IDs, coverage, contradiction and unavailable states. Current-time reads cannot replace comparison cutoffs.

- [ ] **Step 4: Define rendering read model.**

  Specify the bounded fields consumed by 16a, provenance, stage labels, snapshot hashes, omitted fields, stale markers and no-fetch rendering boundary.

- [ ] **Step 5: Write the 100+ line Required Changes and Pattern References section.**

  Separate changes for lore inputs, movement facts, numeric calculators, two-snapshot comparison, identity/family relationships, holder/inventory evidence, semantic labeling, claim persistence, versioning, replay, card read model, bounded output, telemetry, tests and no-capital safety. Each change must cite a concrete landed DegenScope pattern.

- [ ] **Step 6: Define verification and rollback.**

  Require deterministic numeric deltas, provider/reconstructed separation, future observations excluded, unknown/contradiction retention, duplicate replay, disabled no-call behavior, no rendering fetch and no signal/intent/capital reachability. Disable token-lore/delta gates without stopping canonical market ingestion.

### Task 5: Rewrite Prompt 13d as narrative propagation and conversation intelligence

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/13d_narrative_propagation_conversation.md`
- Read: `src/degenscope_v2/call_graph/ai_models.py`
- Read: `src/degenscope_v2/call_graph/repository.py`
- Read: Prompt-06 conversation ingestion contract
- Read: Prompt-08 TwitterFetcher profile hydration amendment
- Read: Prompt-10 relationship contract
- Read: Prompt-11 deterministic-feature contract
- Read: `src/degenscope_v2/pons/creator_graph.py`

**Interfaces:**
- Consumes: 13a context/grounding/claim runtime, 13b semantic evidence, persisted call/comment/reply/profile/social evidence and deterministic relationship edges.
- Produces: `NarrativeRelayDetector`, `NarrativeProvenanceTracker`, `ConversationThemeAnalyzer`, chronology/propagation records and bounded observation claims for 13e/14/16a.

- [ ] **Step 1: Define source and chronology contract.**

  Specify call, comment, reply and approved social evidence source classes, content hashes, source timestamps, available-at cutoffs, coverage windows and missing-origin behavior.

- [ ] **Step 2: Define relay detector states.**

  Specify candidate, supported, ambiguous, insufficient and unavailable states; normalized token/relationship IDs; bounded time windows; similarity evidence; and the prohibition on claiming copying or coordination from similarity alone.

- [ ] **Step 3: Define provenance tracker.**

  Specify origin candidate, relay sequence, source platform, timestamps, hashes, relationship edges, confidence, coverage and inability to select a unique origin when chronology is incomplete.

- [ ] **Step 4: Define conversation themes.**

  Specify bounded labels, reply/conversation context, deterministic token/caller facts kept separate, non-accusatory language and unknown/ambiguous outputs.

- [ ] **Step 5: Define cross-channel gate.**

  Separate Prompt-08 universal profile hydration from selective tweet monitoring. Specify `ai_cross_channel`, `ai_cross_channel_monitors_enabled`, provider authorization, rate limits, no-monitor state and polling fallback.

- [ ] **Step 6: Write the 100+ line Required Changes and Pattern References section.**

  Separate changes for source adapters, chronology, normalization, similarity evidence, relay state, provenance chain, conversation themes, cross-channel gate, profile consumption, claim persistence, replay, bounded content, telemetry, security, tests and no-accusation/no-capital verification. Every change must cite a real DegenScope pattern.

- [ ] **Step 7: Define outage and replay verification.**

  Require future-relay exclusion, missing-origin preservation, duplicate content-hash coalescing, provider outage/unavailable state, profile-disabled state, no hidden fetch, replay identity and no signal/intent/trader reachability.

### Task 6: Rewrite Prompt 13e as research quality and promotion lifecycle

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/13e_ai_research_promotion.md`
- Read: `src/degenscope_v2/call_graph/ai_models.py`
- Read: `src/degenscope_v2/call_graph/repository.py`
- Read: Prompt-12 outcomes/statistics/FilterPreset contract
- Read: Prompt-14 signal bridge contract
- Read: Prompt-15 10-second shadow cost gate
- Read: Prompt-18 replay verification contract
- Read: `src/degenscope_v2/intelligence/signal_outcomes.py`
- Read: `src/degenscope_v2/persistence/store.py`

**Interfaces:**
- Consumes: persisted observation claims from 13a–13d, deterministic feature/outcome evidence, exact `CALLGRAPH_AI_EVIDENCE_CONTEXT_V1` bridge and Prompt-12 research status.
- Produces: `AIQualityCorpus`, `AblationSuite`, `TemporalHoldout`, `PromotionStateAdapter`, durable transition/audit state and the only typed promotion handoff to Prompt 14.

- [ ] **Step 1: Define corpus identity and labels.**

  Specify claim ID, job/prompt/schema/model versions, snapshot hash, cutoff, source IDs, label provenance, coverage, split assignment, raw-text exclusion and reproducible corpus identity.

- [ ] **Step 2: Define ablation comparisons.**

  Specify deterministic-only, deterministic-plus-observation and promoted-input comparisons, denominator preservation, predeclared metrics, no same-period tuning and explicit insufficient/unknown labels.

- [ ] **Step 3: Define temporal holdout.**

  Specify train/validation/untouched-later split, minimum N, coverage, calibration, replication, cost-adjusted 10-second shadow criteria, leakage rejection and versioned methodology.

- [ ] **Step 4: Define four-stage promotion state machine.**

  Specify `observation_only`, `research_candidate`, `validated_advisory` and `promoted_policy_input`, allowed transitions, actor/reason/version, evidence gates, monotonicity, rollback predecessor and no automatic confidence shortcut.

- [ ] **Step 5: Define Prompt-14 bridge.**

  Specify that only `promoted_policy_input` reaches the named AI evidence context, exact fifteen policy IDs remain unchanged, rejected/abstain/unavailable decisions remain in the denominator and no hidden sixteenth policy is created.

- [ ] **Step 6: Write the 100+ line Required Changes and Pattern References section.**

  Separate changes for corpus construction, labels, ablation, split enforcement, holdout, replication, cost gate, transition model, rollback, durable audit, signal bridge, denominator retention, replay, config disable, telemetry, fixtures and no-capital checks. Each change must cite exact live patterns and state what it must not call.

- [ ] **Step 7: Define verification and stop conditions.**

  Require leakage rejection, denominator preservation, holdout and cost gates, transition idempotency, rollback evidence retention, bridge stage filtering, disabled-AI no-effect, no Telegram/provider/Groq side effects and no capital reachability.

### Task 7: Reconcile the prompt pack and perform depth self-review

**Files:**
- Modify: `call_graph/prompts/callgraph_prompt_pack/00_series_overview.md` only if dependency/ownership wording changes
- Modify: `call_graph/prompts/callgraph_prompt_pack/authoring_findings_matrix.md` only if a new finding is required
- Modify: `call_graph/prompts/callgraph_prompt_pack/required_change_ownership_matrix.md` only if ownership or Change mapping changes
- Modify: `call_graph/prompts/callgraph_prompt_pack/requirement_crosswalk.md` only if interfaces or downstream dependencies change
- Modify: `call_graph/prompts/callgraph_prompt_pack/discrepancy_log.md` with an append-only rewrite decision

**Interfaces:**
- Consumes: The five rewritten prompts and the final 164-row ownership matrix.
- Produces: A contradiction-free prompt pack with zero unnamed residual owners and exact downstream verification references.

- [ ] **Step 1: Check prompt section completeness.**

  Verify every prompt has metadata, execution directive, evidence matrix, exact anchors, scope/non-goals, behavior/data contract, lifecycle/resource ownership, experimental decision, 100+ line required changes/pattern references, verification, acceptance, deliverables, traceability, rollback and mandatory claim-verification gate.

- [ ] **Step 2: Check required-change depth mechanically.**

  Use `awk`/`sed` section boundaries to count each required-change section and manually confirm that the lines contain obligations and pattern references rather than repeated headings or filler.

- [ ] **Step 3: Check ownership closure.**

  Recompute all `CG-OWN-*` rows, verify 13a–13e mappings, verify `unowned=0`, verify no duplicate primary owner without rationale, and ensure all residual downstream work has a named Prompt + Change.

- [ ] **Step 4: Check stale anchors and forbidden scope.**

  Scan for deleted prompt names, old policy IDs, old `LanguageEvidence`, FOMO runtime references, raw credentials, developer absolute paths, duplicate context owners, signer/broadcaster imports and unnamed deferrals. Historical ledger references may remain only as explicitly superseded evidence.

- [ ] **Step 5: Validate Markdown and repository gates.**

  Run `git diff --check`, the prompt inventory/count script, ownership-row count, stale-reference scans, and the existing focused source tests/gates when source/config files are unchanged only as a regression check.

- [ ] **Step 6: Record the rewrite decision.**

  Append the decision ID, UTC time, planned/actual owner, evidence, changed prompts, downstream impact, verification, rollback/disable behavior, status and residual owner to `discrepancy_log.md`.

- [ ] **Step 7: Final claim-verification gate.**

  Reopen all five prompts, TDD §I/J.1, the implementation plan, findings matrix, ownership matrix, crosswalk and ledger. Verify every symbol, enum, table, policy, stage, dependency and named pattern against the current checkout before reporting completion.
