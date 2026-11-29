# DegenScope Prompt Structure — Canonical Template

This document is the **codebase-wide authoring standard** for DegenScope-V2-Production
prompts, prompt packs, task handoffs, verification prompts and remediation series. It applies
to prompts under `Resources-tracked/prompts/`, `Resources/prompts/`,
`call_graph/prompts/`, and any other tracked prompt directory. A localized example or legacy
pack may provide a pattern, but it does not narrow this standard or override live repository,
`AGENTS.md`, TDD, evidence, ownership or safety contracts.

This standard adapts the proven Twitter-Fetcher and TwitGram prompt structures to DegenScope’s
spike-first, SQLite-authoritative, Poetry-executed Python runtime. It also defines a separate
depth and completeness contract for prompt-pack exercises, where a shallow child prompt can
leave an entire production slice ambiguous even when the overview looks complete.

**Do not copy reference projects blindly.** External repos under
`External_Projects_to_Reference/` are `reference pattern` material unless a DegenScope spike
or implementation prompt explicitly elevates a bounded seam.

---

## 0) How to use this document

| Audience | Action |
| --- | --- |
| Prompt author | Pick a **prompt type** (§2), copy the matching **skeleton** (§12), fill every applicable section once, delete inapplicable sections, run the **Pre-Send Checklist** (§13), and run the prompt-pack gate (§2.1) when applicable. |
| Coding agent | Read **Mandatory Claim Verification** (§11) before any edit; close with **Acceptance Evidence Contract** (§8) and **Requirement Traceability** (§9). |
| Series owner | Author an **overview prompt** first; build the ownership/crosswalk matrix before child prompts; maintain `discrepancy_log.md` when claims drift. |

**Inherited contracts (cite by path; do not restate wholesale):**

- `AGENTS.md` / `CLAUDE.md` — Python style baseline and task-completion verification gate
- `.agents/skills/degenscope-policy/SKILL.md` — skill selection, runtime-closure, evidence and efficiency precedence
- `.agents/skills/degenscope-agent-efficiency/SKILL.md` — targeted retrieval, minimal-complete implementation and Tier-A/Tier-B evidence promotion
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` — evidence labels, universal assertions, behavior-specific evidence matrix
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — blocking discrepancies and resolution precedence
- `Resources/Production_Verification_Guide.md` — spike-first module workflow
- `.cursor/rules/project-rules-and-memories.md` — Poetry execution, spike locations, local-only paths

**Product and architecture authorities (overview + cross-cutting tasks):**

- `Tracked_Resources/modern_degenscope_prd.md` (as amended)
- `Tracked_Resources/modern_degenscope_technical_design.md` (as amended)
- `Resources/PROJECT_DESCRIPTION.md` — mission and domain context (not normative over PRD)

---

## 1) Prompt types

### 1.1 Series overview prompt

**Purpose:** Govern a multi-prompt feature or remediation bundle. **No production code**
unless the overview explicitly authorizes doc-only sync.

**Examples:** `production_integrity_remediation/00_remediation_series_overview.md`,
`production_integrity_remediation/07_local_soak_remediation_overview.md`,
`modern_degenscope_prompt_pack/01_*` style overviews.

**Must include:** file list, strict or parallel execution order, authority order, findings
matrix (when audit/soak-driven), crosswalk to sibling series, blocking conditions.

### 1.2 Bounded task prompt

**Purpose:** One implementable unit — typically one PR or one bounded seam.

**Examples:** `08a_scopedex_candidate_validation_and_pre_enrich_gating.md`,
`10a_scopedex_identity_mint_pair_pool_earliest_ingest.md` (planned).

**Must include:** scope contract, behavior contract, verification plan, acceptance criteria,
out-of-scope guardrails.

### 1.3 Spike-only prompt

**Purpose:** Prove unknown provider/protocol/concurrency behavior **before** `src/` changes.

**Trigger:** DexScreener WS transport, Pump API surfaces, four.meme lineage, Redis outage
semantics, SQLite maintenance boundary, new parser layout.

**Must include:** spike contract (§7), PROCEED/RESOLVE/HOLD/STOP decision criteria, artifact paths
under `playground/out/<spike_name>/`, success-oriented hypothesis matrix for downstream
implementation prompts.

### 1.4 Implementation prompt (post-spike)

**Purpose:** Land production code using **spike-verified** contracts only.

**Examples:** `identity_gating_multi_identifier_coderabbit_fixes_implementation.md` (concise),
`08a` (rich soak-driven).

**Must cite:** spike artifact paths, verdict, and which rows in the hypothesis matrix are
`proceed` vs `DEFER`/`no_go`.

### 1.5 Documentation alignment prompt

**Purpose:** Sync PRD/TDD cross-refs, discrepancy log, runbook, taxonomy glossary — **no
runtime claims without implementation reality**.

**Examples:** `10h_documentation_taxonomy_and_discrepancy_log_sync.md`,
`06_documentation_updates.md` (Twitter-Fetcher pattern).

**Must not:** silently edit PRD bot matrices; write forensic markdown under `playground/out/`.

### 1.6 Prompt-pack exercise

**Purpose:** Govern a feature, remediation, subsystem, or architecture change that is
intentionally decomposed into multiple prompts. This is a distinct authoring mode, not a
larger series overview. The pack must be executable child-by-child: each child owns a
complete production slice, names its producer/consumer/lifecycle boundary, and can be
verified without relying on an unnamed follow-up prompt.

**Examples:** CALLGRAPH AI evidence preparation and runtime (`00`, `05b`, `13a`–`13e`),
production-integrity remediation, and any future pack with multiple implementation prompts,
shared contracts, staged rollout, or cross-prompt persistence/events.

**Required pack artifacts:** overview, authority/evidence matrix, requirement crosswalk,
item-level ownership matrix, discrepancy/decision ledger, child prompts, and a final
verification/closure prompt or an explicit existing owner for that closure. The pack is not
complete because the expected filenames exist; every requirement must resolve to an actual
Prompt + Change, implementation seam, consumer, lifecycle owner and verification gate.

**Required child standard:** every implementation child in a pack uses the full task skeleton
plus the pack-depth rules in §2.1 and §12.5. A child may be concise only when the overview
explicitly proves that it owns no production behavior; implementation children may not use
the concise one-off skeleton merely to avoid writing their boundary.

---

## 2) Token budget and density rules

Adapted from TwitGram; applies to every DegenScope prompt.

| Task type | Max prompt lines | Target |
| --- | --- | --- |
| Ordinary implementation / bugfix / refactor (non-pack) | 150 | ~3,000 tokens |
| Spike-only | 100 | ~2,000 tokens |
| Verification / code review | 80 | ~1,500 tokens |
| Series overview | 200 | ~4,000 tokens (tables encouraged) |
| Documentation alignment | 120 | ~2,500 tokens |

### 2.1 Prompt-pack depth and completeness gate

The table above is a guidance budget for ordinary prompts. It is **not** a ceiling for a
prompt-pack child. A prompt-pack exercise has a separate budget because the cost of omitting
a producer, consumer, persistence rule or rollback path is higher than the cost of a longer
contract. The author must declare `Task Type: prompt_pack_child` or `Task Type:
series_overview` when this mode applies; do not disguise a pack child as a concise one-off.

For every prompt-pack child that implements, changes, verifies or hands off production
behavior, the following are mandatory:

- The `Required Changes and Pattern References` section must contain **at least 100
  substantive lines**. This is a minimum for the section itself, not a count of the whole
  prompt and not a target satisfied by blank lines, repeated warnings or boilerplate.
- The section must contain separately numbered changes for each material producer,
  consumer, persistence object, event/trigger, configuration gate, lifecycle resource,
  failure/retry path, observability surface, security boundary, replay path and rollback
  behavior owned by the child.
- Each material change must state the required behavior, the implementation seam or symbol,
  the integration consumer, the failure/unknown behavior, the persistence/transaction rule
  when applicable, the boundedness/backpressure rule, the verification evidence and the
  disable/rollback consequence.
- Each material change must include a concrete `**Pattern reference:**` naming an existing
  DegenScope file and symbol/schema/config/event. A directory name or a future file is not
  baseline proof. If no direct production precedent exists, say so and name the closest
  proven seam whose guarantees must be inherited.
- Pattern references are a **normative production floor**: lifecycle ownership, typing,
  idempotency, retry classification, cancellation, transaction authority, bounded output,
  telemetry, redaction, restart behavior and rollback guarantees are inherited unless the
  prompt explicitly replaces them with an evidence-backed stronger contract.
- The child must name the exact upstream contract it consumes and the exact downstream
  contract it produces. “The next prompt handles this” is insufficient unless the current
  runtime remains complete and the ownership matrix records a concrete residual owner.
- Every row in the item-level ownership matrix naming the child must resolve to a landed or
  explicitly planned Prompt + Change, implementation seam, producer/consumer closure and
  verification selector. A test filename alone is not closure evidence.
- The child must describe the safe behavior when its feature is disabled, unavailable,
  unauthorized, stale, contradictory, over budget, queue-rejected or provider-failed.
  Unknown must remain unknown; it must not become zero, false, empty-success or eligible.
- The child must include restart, duplicate, replay, retention and migration implications
  whenever it owns durable state, event processing, claims, leases, cursors or projections.
- The child must include an explicit no-capital/no-broadcast boundary for intelligence,
  alert, research, shadow or policy-adjacent work unless an independently authorized task
  owns a different boundary.

**Minimum structural test:** count the lines between the required-change heading and the
next major heading; fail the prompt review when the count is below 100 substantive lines.
Then manually inspect whether each line carries a distinct obligation or verified anchor.
Line count is a floor, never a substitute for technical depth.

**No padding rule:** repeating the same safety sentence, copying §8 wholesale, listing
future filenames, or adding generic “write tests” bullets does not satisfy this gate. Split
the section into real changes and make every change operationally actionable.

**Pack-level rule:** the overview owns sequencing and authority; child prompts own behavior.
Do not put all implementation detail in the overview and leave children as summaries. The
final closure prompt audits the matrix against the actual diff, but it does not excuse a
shallow child contract or transfer an unimplemented capability to verification.

**Stay within budget:**

- Reference files by **path and symbol** only — never inline large schemas or code blocks the agent can read. Prompt-pack children are exempt from the ordinary line ceiling when the additional detail is required by §2.1.
- State each requirement **once** (scope OR behavior OR acceptance — not all three verbatim).
- Omit sections that add no task-specific information (e.g. Review Contract for bugfixes).
- Do not restate full `AGENTS.md`; cite it and add only **stricter task-local** rules.
- Forensic narrative belongs in the **agent completion chat**, not in the prompt body.

**When soak/audit context is large:** put inventory in the overview or audit handoff
(`Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P); child prompts
reference **REM-*** / **SOAK-F*** ids and artifact paths only.

### 2.2 Context, implementation, and evidence efficiency

Efficiency is an authoring/execution discipline, not a mandate to make prompts short.
The repository-owned `.agents/skills/degenscope-agent-efficiency/SKILL.md` applies when
high-output discovery can be bounded **or** when the implementation/specification is
settled enough to remove duplicate reads, speculative abstractions, unnecessary files or
repeated inherited prose.

#### Targeted retrieval

Use:

`search -> identify target -> bounded read -> follow producer/consumer -> expand only when necessary`

Start with the exact symbol, config key, schema, event, finding id or error. Read the
containing seam plus its actual producer/consumer. Read the whole hot-path module when
ordering or early returns can change reachability. Broaden repository-wide only when a
claim genuinely depends on completeness, absence or cross-cutting consistency.

#### Minimal implementation vs minimal specification

**Minimal implementation** means the smallest implementation that closes the complete
owned runtime contract. Prefer already-existing reachable behavior, then existing
DegenScope helpers/types/services/stores/lifecycle patterns, then standard-library/native
capabilities, then existing approved dependencies, and add new abstractions/dependencies
only when the contract requires them.

**Minimal specification** means avoiding duplicated inherited policy while leaving the
child decision-complete. It is not permission to replace production obligations with
“follow existing patterns”, “handle appropriately”, “add tests”, or presumed agent judgment.

**Minimalism governs implementation size, not requirement coverage.**

#### No flesh loss rule

Efficiency may remove copied `AGENTS.md`, repeated evidence boilerplate, repeated audit
inventory already owned by an overview, or source code that can be read at an exact path +
symbol. It must **not** remove task-specific obligations for:

- producer and downstream consumer;
- lifecycle/resource ownership and startup/shutdown/cancellation;
- persistence authority, transactions, migration, retention and provenance;
- failure, retry, idempotency, duplicate and unknown-state behavior;
- queue capacity, concurrency, boundedness and backpressure;
- configuration, validation, activation, independent disablement and kill switches;
- observability, health, latency, logging and redaction/security;
- restart, recovery, replay, revision/cutoff semantics and side-effect isolation;
- no-capital/no-broadcast boundaries where applicable;
- focused verification, exact acceptance evidence and rollback;
- ownership/requirement traceability and named residual owner.

If removing text makes the implementation agent guess one of those when it is material,
the prompt has lost flesh and fails review even if it is shorter.

#### Evidence tiers and promotion

- **Tier A — discovery/orientation:** bounded or lossy summaries may locate the decisive
  file, symbol, log window, commit or failure when omitted detail cannot affect correctness.
- **Tier B — authoritative closure:** raw/native evidence is required whenever the claim
  depends on completeness, absence, exactness, ordering or untransformed shape. This
  includes exhaustive searches, security/secrets/permissions, exact diffs, schemas and
  migrations, provider payloads/configuration, replay/recovery, final test/source gates,
  and completion claims.

**Compressed observation may open a question; raw evidence closes it.** Any material Tier-A
observation promoted into a prompt/TDD/decision or used to change implementation, config,
safety or acceptance must be reopened in the relevant native source first. RTK/Ponytail
are optional subordinate tools and cannot change this evidence contract or prompt depth.

---

## 3) Section ordering (canonical)

Use numbered headings for task prompts; overview prompts may use descriptive `##` headings
but must preserve this **logical order**.

| # | Section | Required when |
| --- | --- | --- |
| 1 | Task Metadata | Always |
| 2 | Objective and Business Context | Always |
| 3 | Investigation Findings Matrix | Audit/soak/remediation tasks; optional elsewhere |
| 4 | Codebase Anchors | Always |
| 5 | Scope Contract | Always |
| 6 | Behavior Contract | Implementation, bugfix, refactor, spike with pass/fail behaviors |
| 7 | Spike Contract | Spike-only; implementation prompts that depend on spikes |
| 8 | Implementation Rules | When touching `src/` |
| 9 | Verification Plan | Always (task-specific commands) |
| 10 | Acceptance Evidence Contract | Always (can be short pointer to §8 of this doc) |
| 11 | Deliverables | Implementation and spike prompts |
| 12 | Requirement Traceability | Implementation prompts; closure/audit prompts |
| 13 | Mandatory Claim Verification Gate | **Final operational block** before agent acts |
| — | Pre-Send Checklist | Author-only; delete before sending |

### 3.1 Additional structure for prompt-pack children

The canonical order above is the minimum. A production prompt-pack child must also contain
these logical blocks, either as named sections or as clearly labeled subsections:

1. **Authority and evidence:** authoritative documents, findings, accepted artifacts,
   evidence status, contradiction precedence and required revalidation.
2. **Ownership and dependency closure:** owned matrix rows, upstream inputs, downstream
   consumers, actual lifecycle owner and explicit residual owner for any transferred work.
3. **Current-versus-planned state:** what is already landed, what is only a planned seam,
   what remains disabled, and what the child must create or extend.
4. **Data and interface contract:** exact types, fields, events, method signatures, schema
   versions, source/as-of semantics, idempotency identity and bounded limits.
5. **Production changes:** the §2.1 `Required Changes and Pattern References` section,
   with one change per material responsibility and one concrete pattern reference per change.
6. **Lifecycle and operations:** startup ordering, resource ownership, cancellation,
   shutdown, retry, backpressure, health, metrics, logging, retention and maintenance.
7. **Safety and failure:** disabled, unsupported, unauthorized, stale, contradictory,
   unavailable, malformed, over-budget and provider-failure outcomes, including safe fallback.
8. **Verification and handoff:** focused tests, source gates, migration/replay checks,
   artifact requirements, traceability table, acceptance, rollback and final claim gate.

The author may combine headings for readability, but may not omit a block by relying on the
overview, `AGENTS.md`, a later prompt or the agent’s presumed judgment. Cross-references are
for inherited rules; the child still states the task-specific delta and evidence needed to
prove that the inherited rule was preserved.

**Optional sections (task-type specific):**

- **Review Contract** — `code_review` tasks only; findings-first (Twitter-Fetcher §6).
- **Authority Order** — series overviews and cross-cutting remediation.
- **Parallel Tracks** — when work must not be sequenced incorrectly (§P.8 pattern).
- **Taxonomy / Naming Contract** — alert, launchpad, strategy-lane tasks.

---

## 4) Naming conventions

### 4.1 File naming

```
<series_dir>/<NN><suffix>_<descriptive_slug>.md
```

| Pattern | Meaning | Example |
| --- | --- | --- |
| `00_*_overview.md` | Series control plane | `00_remediation_series_overview.md` |
| `01`–`99` | Ordered tasks in one series | `08a_scopedex_candidate_validation_and_pre_enrich_gating.md` |
| `NNx` | Parallel sub-track within same order band | `08a`, `08b`, `08c`, `08d` |
| `NNa` | Inserted task between `NN` and `NN+1` | `03a_argus_ravn_social_market_response_and_alert_latency.md` |
| `discrepancy_log.md` | Series or pack drift log | beside overview or in prompt pack |
| `descriptive_slug.md` | One-off implementation prompt | `identity_gating_multi_identifier_coderabbit_fixes_implementation.md` |

**Slug rules:** lowercase, underscores, no spaces; include subsystem prefix when helpful
(`scopedex_`, `pumpfun_`, `meta_mcap_cluster_`).

### 4.2 Series numbering across bundles

| Series | Directory | Numbering | Relationship |
| --- | --- | --- | --- |
| Modern prompt pack | `modern_degenscope_prompt_pack/` | `01`–`38+` | Canonical feature build sequence |
| Production integrity remediation | `production_integrity_remediation/` | `00`–`06` audit; `07`–`09` soak; `10a`–`10i` Telegram investigation extension | **Extends** pack; does not replace it |
| Ad hoc | `Resources/prompts/` root | descriptive filename | One-off fixes; cite relevant series |

**Adding `10*` to an existing `07`–`09` series:** use when audit handoff (§P) defines new
parallel tracks **after** soak context is loaded. Do not renumber landed prompts; add
suffix letters (`10a`) or new decade (`11*`) for the next major wave.

### 4.3 Prompt id metadata field

In Task Metadata, set **Prompt id** for traceability:

```text
<prefix>_<NN><suffix>   e.g. production_integrity_remediation_08a
```

### 4.4 Taxonomy naming (operator vs legacy)

Use **canonical operator terms** in new prompts; document legacy mapping when touching code.

| Canonical (operator / PRD) | Legacy code / config | Notes |
| --- | --- | --- |
| `meta_mcap_cluster` | `copycat_meta_*` | Scalping confirm/exit lane; config keys may stay legacy |
| `meta_mcap_cluster_confirm` / `_exit` | `copycat_meta_confirm` / `_exit` | Telegram display targets in §P.4 |
| `pump_attention` / `pump_direct_launch` | shadow policies, listener paths | Bounded delivery; not Bags-shaped |
| `scopedex_gainer` | preset gainers | Tier-2 market intelligence |
| `young_launchpad` / `narrative_vamp` | not fully implemented | `unknown-needs-spike`; never label "copycat" |

**Strategy context:** when tasks touch exits, thresholds, or hold duration, state whether
**scalping** (15m lane, `bots/scalping.yaml`, `copycat_meta.exit_*`) or **fortress**
(long-hold) applies. Do not apply scalping thresholds to fortress lanes without evidence.

---

## 5) Task Metadata block (template fields)

```markdown
## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `<series>_<NN><suffix>`
- **Task Type:** `implementation | prompt_pack_child | bugfix | refactor | spike | verification | code_review | documentation | series_overview`
- **Priority:** `P0 | P1 | P2 | P3`
- **Target Branch/Range:** `<branch or commit range>`
- **Depends on:** `<upstream prompt ids or spikes>`
- **Parallel track:** `<A–H letter or "none">` (remediation / audit parallel work)
- **Finding coverage:** `<REM-*, SOAK-F*, audit ids>` (when applicable)
- **Owner Intent / Done-when:** `<one sentence: what is true after completion>`
- **Allowed production change:** `<modules or "none">`
```

---

## 6) Codebase anchors format

List paths the agent must **open and verify** before acting. Categorize to prioritize context.

### 6.1 Required first-pass anchors (every task)

- `AGENTS.md` — when Python or verification gates apply
- `pyproject.toml` — tool versions when touching build/lint
- `.cursor/rules/project-rules-and-memories.md` — Poetry, spike paths

Add **only what this task touches** from:

| Category | Example paths |
| --- | --- |
| Config (non-secret) | `config/config.yaml`, `config/scopedex/presets.yaml`, `config/launchpads/*.yaml`, `bots/*.yaml` |
| Config keys | `` `pumpfun.intelligence.shadow_mode` ``, `` `copycat_meta.confirm_member_mcap_pct` `` |
| Persistence | `src/degenscope_v2/persistence/store.py`, `schema.sql`, relevant `migrations/*.sql` |
| SQLite tables | `` `market_snapshots` ``, `` `token_events` ``, `` `alerts_sent` ``, `` `scopedex_requalification_decisions` `` |
| Domain modules | `src/degenscope_v2/scopedex/`, `pumpfun/`, `alerting/`, `trading/coordinator.py` |
| Logs / metrics | `logs/degenscope.log`, `logs/errors.log`, `logs/components/<package>.log`; stable **event names** e.g. `scopedex_candidate_skipped`, `alert_queued` |
| PRD/TDD | `Tracked_Resources/modern_degenscope_prd.md`, `Tracked_Resources/modern_degenscope_technical_design.md` |
| Spikes | `playground/tests/<spike>.py` → `playground/out/<spike_name>/` |
| Audit handoff | `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P |

### 6.2 Anchor line format

```markdown
- `src/degenscope_v2/scopedex/client.py` — `_extract_candidates`, WS decode path; verify live signatures
- `config/scopedex/presets.yaml` — `solana_trending_h6`, `bsc_gainers_h24`
- **Config key:** `scopedex.argus_delivery.budgets`
- **Table:** `market_snapshots` (`mint`, `candidate_key`, `chain_id`)
- **Log event:** `scopedex_enrich_loop_failed` (low-cardinality fields only)
- **Pattern reference:** `src/degenscope_v2/persistence/store.py` — `PersistenceStore.transactional()`; adapt, do not duplicate retry logic
- **Reference pattern:** `External_Projects_to_Reference/pumpfun-bonkfun-bot/...` — **no runtime import**
```

**Rules:**

- Prefer **symbol names** over brittle line numbers; add line ranges only when verified during authoring.
- Label evidence status: `repo-verified`, `spike-verified`, `reference pattern`, `unknown-needs-spike`.
- For `PersistenceStore`: one long-lived connection owner; `transactional()` for multi-statement writes; no ad hoc `aiosqlite` from features.
- For `RedisCache`: optional acceleration only; never sole authority for trades, migrations, or safety constraints.
- Do not list large anchors merely to look comprehensive. Each required first-pass anchor should answer a concrete task question; follow its callers/consumers when the contract crosses files.

---

## 7) Spike contract

Include this section in spike-only prompts and in implementation prompts that **require**
prior spikes.

### 7.1 When a spike is mandatory

**Spikes answer open questions — not a ritual.** Per `AGENTS.md` § Tests, spikes,
and sign-off: prefer live modules, soak logs, discrepancy log, existing
`playground/out/` artifacts, official docs, and `External_Projects_to_Reference/`
when those already identify the issue and fix contract. Cite that evidence in the
Spike Reference Matrix as **consume** (not re-run) when still valid against live code.

A **new** spike is mandatory before `src/` changes or normative prompt claims when
the following remain unresolved (examples, not an automatic checklist):

- DexScreener / ScopeDex WS or HTTP transport, 403/429, cookie/browser lane
- Pump.fun API, livestream, attention, BuyV2/SellV2 parser layouts (when account
  sets / CU / Token-2022 behavior are not already settled by docs + prior artifacts)
- four.meme / launchpad `dexId` lineage and graduation semantics
- New Redis coordination primitives or outage semantics
- SQLite maintenance, WAL checkpoint, cross-process exclusion
- Provider payloads (Cielo, PulseChads, Twitter webhook matrix rows)

If docs + logs + prior spikes already settle the failure mode (for example Solana
tx size limits + existing tip-less RPC send branch), implement from that evidence
and Mandatory Claim Verification — do not invent a spike to rubber-stamp it.

### 7.2 Spike code and artifacts

| Artifact | Location |
| --- | --- |
| Spike scripts/tests | `playground/tests/` (e.g. `spike_*.py`, `test_*_spike.py`) |
| Sanitized machine-readable output | `playground/out/<spike_name>/` — `spike_report.json`, `capability_matrix.json`, fixtures |
| Forensic narrative (failure taxonomy, policy decisions, operator message samples) | **Task completion chat only** — not `playground/out/*.md` |
| Production code | `src/degenscope_v2/` — **only after** evidence gate allows (new spike verdict, or claim-verified docs/logs/existing artifacts) |

### 7.3 Spike execution rules

- Run via **Poetry:** `poetry run python playground/tests/<script>.py`
- Name the **hypothesis to disprove**; define pass/fail criteria before running.
- Use real code paths; no-op stub spikes only when the prompt declares `stub-protocol` spike.
- Do not source production secrets; use redacted fixtures or owner-provided ephemeral credentials for bounded live probes.
- Store command, git SHA, and timestamp in the artifact metadata when possible.

### 7.4 Success-oriented hypothesis matrix (required in spike report)

Columns (JSON or table in chat):

| Column | Content |
| --- | --- |
| Hypothesis / field / profile | What was tested |
| Required evidence | Fixture, live probe, or metric |
| Action taken | Script, config, duration |
| Artifact proof | Path under `playground/out/` |
| Measured result | Pass/fail/partial |
| Decision | `PROCEED` \| `RESOLVE` \| `HOLD` \| `STOP` \| `DEFER` \| `no_go` |
| Downstream impact | Which implementation prompt may start |

### 7.5 PROCEED / HOLD / STOP / RESOLVE gates

| Verdict | Meaning | Production prompt |
| --- | --- | --- |
| **PROCEED** | Bounded contract proved; artifacts sufficient | Implementation prompt may cite artifact and start |
| **RESOLVE** | Partial or assumed-shape mismatch; iterate spikes until replay acceptance | Expand probe, fix decode, discover verified field paths, replay before/after; then land `src/` — **do not** exit with STOP documentation when a structured path can be found |
| **HOLD** | Partial proof; fixed blockers listed | Fix spike or narrow scope; no broad `src/` refactor |
| **STOP** | Hypothesis falsified, safety boundary hit, or **hard reject** path only | Log discrepancy; redesign or descope — use for broad regex fallback, invented registry labels, or PRD-conflicting mappings |
| **DEFER** / **no_go** | External blocker exhausted bounded retries | Name exact blocker and affected surface |

**Resolution-first ladder (ingest/extraction tasks):**

1. Run spikes **before** `src/` when the prompt requires them (`playground/tests/` → `playground/out/<spike_name>/`).
2. If assumed provider keys differ from live payloads, **iterate** transport decode, field-path discovery, and replay spikes — do not treat payload-shape mismatch as task completion via discrepancy memo.
3. Land production code once replay acceptance is met; re-run replay with `--use-production-extractor` when the prompt provides that flag.
4. **Hard reject only:** broad regex harvest, invented `dexId`/registry labels, or lineage mappings that conflict with PRD/TDD.

**Canonical example:** `10b` — `playground/tests/scopedex_transport_decoder_spike.py`, `scopedex_ws_candidate_extraction_audit_spike.py`, `scopedex_structured_extraction_replay_spike.py` → artifacts under `playground/out/dexscreener_spike/` and `playground/out/scopedex_ws_candidate_extraction_audit/`; pytest wrapper `playground/tests/test_scopedex_extraction_spikes.py`.

**Implementation prompts must list** which matrix rows are `PROCEED` and attach artifact paths.

### 7.6 Spike-backed tests (playground)

| Location | Role |
| --- | --- |
| `playground/tests/<spike>_spike.py` | Runnable probe; writes JSON artifacts; may import production symbols for replay-only comparison |
| `playground/tests/test_*_spikes.py` | Pytest wrappers that assert artifact verdicts and guard regressions — run in CI/local gates alongside focused `tests/` |
| `playground/out/<spike_name>/` | Sanitized machine-readable evidence only — not forensic markdown |

Spike libraries may live beside spike scripts (e.g. `scopedex_extraction_spike_lib.py`) when shared by multiple probes. Prefer delegating replay to the production extractor after landing code rather than maintaining a parallel implementation.

---

## 8) Acceptance evidence contract

Integrated from `05_general_verification_and_evidence_contract.md`. Every task completion
report must include:

### 8.1 Minimum final report format

```text
1. Implemented changes — file + intent
2. Behavior delta — before/after and negative guarantees
3. Evidence — commands, test/spike output, fixture paths (no secrets)
4. Source claims re-verified — paths/symbols checked against live branch
5. Discrepancies — new/updated rows in 03_discrepancy_log.md (when claims drifted)
6. Risks/follow-ups — concrete, sequenced next work only
7. Python baseline (when src/ touched) — changed paths; results of:
     poetry run mypy src/
     poetry run black src/ --check
     poetry run ruff check src/
   plus every skipped/pre-existing failure with cause
8. Evidence promotion — any material Tier-A/compressed discoveries reopened in native
   sources; exact final diff/path boundary inspected natively
```

### 8.2 Evidence labels and evidence tier

Use semantic source labels in prompts/reports: `PRD-locked`, `amendment-locked`,
`repo-verified`, `spike-verified`, `reference pattern`, `inferred design`,
`unknown-needs-spike`.

Separately identify observation authority when useful:

- `Tier A / discovery` — bounded or lossy orientation only;
- `Tier B / raw-native` — authoritative closure evidence.

A semantic label such as `repo-verified` must not be granted solely from lossy/compressed
output when the claim depends on completeness or exactness. Promote the observation first.

### 8.3 Mandatory Python gates (any `src/` change)

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q -k "<task-relevant filter>"
```

- `mypy` must pass with **no new errors** before sign-off.
- Run **targeted** pytest; full suite only when cross-cutting.
- Record pre-existing failures separately; never call a change clean by omission.

### 8.4 Universal assertions (cite in prompts when relevant)

- SQLite is durable authority; Redis is optional acceleration with explicit outage semantics.
- Deduplication survives retry/replay and process restart.
- `unknown` must not become `safe`, `0`, `false`, or auto-trade eligibility.
- Fast Solana event detection does not wait for ScopeDex, social, or Pump API enrichment.
- No Pump policy code creates `TradeIntent`; ScopeTrade is the only approved Solana execution consumer.
- Metrics/logs use low-cardinality reason/status codes — not address-level labels.
- Use `DegenScope-V2-Production` for repo name; `degenscope_v2` for imports; `src/` for layout only.

### 8.5 Pump-, ScopeDex-, and alert-specific evidence

When touching those surfaces, require the behavior rows from
`05_general_verification_and_evidence_contract.md` §§Required test forms, Pump evidence
matrix, and Pattern references. Prompt authors add **task-specific** assertions only.

### 8.6 Forensic artifacts vs machine-readable fixtures

| Deliverable | Where |
| --- | --- |
| Operator message samples, failure taxonomy, policy narrative | Completion **chat** |
| `spike_report.json`, `capability_matrix.json`, redacted replay fixtures | `playground/out/<spike_name>/` |
| Markdown investigation writeups | `Resources/audits/` or `Resources/` — not `playground/out/` |

### 8.7 Prompt-pack acceptance contract

Before a prompt pack is handed to an implementation agent, the series owner must be able to
answer all of the following from the tracked pack and live repository. A “yes” based only on
the overview, a filename, a test name, an RTK/Ponytail summary, or an assumed future prompt
is not acceptance evidence.

| Gate | Required proof |
| --- | --- |
| Pack identity | Overview names repository, subsystem, objective, scope, authority order and exact child file list. |
| Child inventory | Every child has a declared type, owner, dependency, allowed production surface and done-when. |
| Authority | PRD/TDD, accepted findings, live code/config and evidence precedence are explicit. |
| Evidence | Every material external/provider claim has an evidence status and source path or is marked `unknown-needs-spike`; material compressed observations are promoted to native evidence. |
| Findings | Audit/remediation findings map to owner prompts and are not silently dropped. |
| Requirements | Each requirement maps to exactly one primary producer and all required consumers. |
| Ownership | Every `CG-OWN-*`, `REM-*`, `SOAK-F*` or equivalent binding row naming a child maps to Prompt + Change. |
| Transfer | Early completion, ownership transfer, scope correction and residual work have ledger entries. |
| Dependency | The DAG has no producer/consumer cycle and verification prompts are not mistaken for producers. |
| Current state | Landed code is distinguished from planned modules, reference patterns and future seams. |
| Interfaces | Types, functions, events, tables, config keys, versions and stable failure states are named. |
| Boundaries | Producer, consumer, lifecycle, persistence, provider, queue and client ownership is singular. |
| Time | Event time, ingestion time, as-of time, cutoff and comparison-window semantics are explicit. |
| Provenance | Provider, reconstructed, deterministic-derived, inferred, unknown and unavailable facts remain distinct. |
| Idempotency | Duplicate, retry, restart and revision identities are defined for every durable/event path. |
| Persistence | SQLite authority, transaction boundary, migration, retention, query limits and recovery are defined where relevant. |
| Redis | Cache/dedupe/coordination use is optional, namespaced, TTL-bounded and never authoritative without proof. |
| Queue | Capacity, concurrency, queue age, backpressure, retry, lease and cancellation behavior are defined. |
| Provider | Shared client/pool ownership, timeout, rate limit, authentication and raw-payload redaction are defined. |
| Configuration | Typed defaults, validation, overlay source, gates, budgets and effective disabled state are named. |
| Disabled mode | Disabling the feature stops its owned side effects without suppressing independent fallback lanes. |
| Unknown safety | Unknown, stale, unsupported, unauthorized, contradictory and failed states do not become eligible defaults. |
| Security | Secrets, cookies, tokens, private keys, tickets, sessions and unrestricted payloads are excluded from code, logs and artifacts. |
| Observability | Stable structured events, low-cardinality metrics, queue age, latency and health states are specified. |
| Replay | Historical inputs, cutoff/hash identity, revision behavior, side-effect isolation and mismatch reporting are specified. |
| Rollback | Kill switch, predecessor state, disable path, database recovery and downstream impact are explicit. |
| Capital safety | Intelligence, alert, research and shadow work cannot reach signing/broadcasting unless separately authorized. |
| Rendering | Presentation reads bounded durable evidence and does not fetch providers or invoke models. |
| Testing | Focused tests extend the nearest existing owner and add new tests only for genuinely new behavior. |
| Gates | Mypy, Black, Ruff, focused pytest, migration/replay and redaction checks are listed and run as applicable. |
| Handoff | Final report includes requirement table, owned-row table, changed paths, failures, residual owner and rollback state. |
| No flesh loss | Prompt reductions remove inherited duplication, not task-specific producer/consumer/lifecycle/persistence/failure/replay/verification/rollback obligations. |

#### Required-change depth audit

For every implementation child, count the lines in its `Required Changes and Pattern
References` section. The section must contain at least 100 substantive lines in a prompt-pack
exercise. Then perform a semantic audit:

1. Identify every material change heading.
2. Confirm each heading has a distinct production responsibility.
3. Confirm the change names its implementation path/symbol or the exact seam to create.
4. Confirm its producer and consumer are named.
5. Confirm config, gate, budget or activation behavior is named when applicable.
6. Confirm persistence, transaction and retention behavior is named when applicable.
7. Confirm retry, backpressure, cancellation and restart behavior is named when applicable.
8. Confirm provenance, cutoff, revision and idempotency behavior is named when applicable.
9. Confirm observability, redaction and bounded-output behavior is named when applicable.
10. Confirm focused tests and acceptance evidence are named.
11. Confirm rollback/disable behavior and downstream impact are named.
12. Confirm a concrete DegenScope pattern reference is present for the material change.
13. Reject blank-line padding, duplicated boilerplate, generic “add tests” bullets and future-file citations.
14. Reject a prompt whose only implementation evidence is a test name or expected filename.
15. Reject a prompt that moves code-verifiable behavior to “later” without a matrix/ledger transfer.
16. Reject a prompt whose “efficiency” edit removed task-specific contract flesh or converted an explicit obligation into agent guesswork.

The line-count check is necessary but not sufficient. A section can exceed 100 lines and still
fail if it does not close the implementation boundary.

---

## 9) Requirement traceability checklist

Required for implementation and closure prompts (from `AGENTS.md` task-completion gate).

Before sign-off, produce a table:

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| `<from prompt acceptance criteria>` | `<files/modules>` | `<commands, artifacts>` | `<owner prompt or deferred>` |

**Cross-cutting verification pass** — confirm when relevant:

- Matches original objective; no scope drift
- `PersistenceStore` / Redis patterns preserved
- No duplicate parallel code paths where a shared helper exists
- No hardcoded secrets or config that belongs in `config/config.yaml` / `.env`
- Queue/alert/template contracts consistent across producers and consumers
- Taxonomy uses canonical names (`meta_mcap_cluster`, not operator-facing "copycat")
- Material Tier-A/compressed discoveries were promoted before becoming implementation or acceptance claims

### 9.1 Prompt-pack ownership table

Prompt-pack children must carry or reference a task-scoped ownership table before
implementation begins and recompute it after the final fix:

| Binding row | Claimed Prompt + Change | Actual path/symbol/schema | Producer/consumer/lifecycle closure | Verification | Verdict |
| --- | --- | --- | --- | --- | --- |
| `<row id>` | `<exact child + Change N>` | `<landed implementation seam>` | `<complete dependency chain>` | `<selector/artifact/gate>` | `PASS | CONDITIONAL_PASS | FAIL` |

Rules for this table:

- Include every binding row naming the current child as primary or secondary owner.
- Recompute after remediation; a pre-fix table is not final evidence.
- Mark `FAIL` for `unowned`, `implicit`, “future agent”, stage-only ownership, nonexistent
  baseline evidence, or a row supported only by a test/file name.
- If another child completes work early, record the transfer, update the matrix/crosswalk,
  affected prompts and ledger, and state rollback/disable behavior.
- If a requirement is intentionally not material, record the safe fallback and named owner;
  do not erase the row or call a measurement gap a capability blocker.
- The final report must state the final unowned-row count. A nonzero count is not a clean pack.

---

## 10) Anti-drift rules

Lessons from `production_integrity_remediation/` vs Twitter-Fetcher/TwitGram references.

| Drift observed | Rule |
| --- | --- |
| Prompts exceeded 200+ lines with repeated soak counts | Put repeated inventory in overview/audit §P; retain substantive child contracts required by §2.1, and reference **ids + paths** instead of copying evidence prose |
| “Efficiency” used to collapse a child into a summary | Apply §2.2 no-flesh-loss: remove inherited duplication only; preserve task-specific behavior/ownership/failure/replay/verification/rollback obligations |
| Forensic markdown requested under `playground/out/` | **Forbidden** — chat narrative only; JSON/CSV fixtures allowed |
| Sequential framing ("fix meta cluster first") blocked parallel P0 tracks | Declare **parallel tracks** early (§P.8); state explicit "do not trade off A vs B" |
| `08d` 22k+ monolith | Split detection vs Telegram formatter vs outcome schema across `08d` + `10f` |
| Duplicated full verification contract in every prompt | Cite `05_general_verification_and_evidence_contract.md` + `AGENTS.md`; add task-specific assertions only |
| Line-number anchors stale after merges | Verify symbols at send time; Mandatory Claim Verification requires re-read |
| `shadow_mode: false` documented as Pump fix | Intelligence requires `shadow_mode: true`; delivery is separate bounded activation |
| Formatter-only fixes for ingest bugs (pool keys as mints) | Fix at **earliest ingest** boundary (decode/extract/enrich), not Telegram-only |
| Payload-shape mismatch treated as STOP memo | Use **RESOLVE** ladder (§7.5): iterate spikes → replay → land `src/`; STOP only for hard rejects (regex fallback, invented labels) |
| External reference repos as runtime deps | **Adapt-not-import**; dependency-graph proof for Pump/ScopeDex rollouts |
| New `10*` prompts without reading `08*` siblings | Cross-reference table required (audit §P.9 pattern) |
| Missing Prompt id / Finding coverage metadata | Always fill Task Metadata traceability fields |
| Legacy `copycat_meta` in operator copy | Use `meta_mcap_cluster` display terms; map legacy in Taxonomy section |
| One-off prompts without series context | Link to overview or pack prompt owner in Depends on |

**Out-of-sequence execution:** if an agent starts a prompt before upstream dependencies
are satisfied, add a **discrepancy row** before continuing (`03_discrepancy_log.md` protocol).

---

## 11) Mandatory claim verification gate

This section must be the **final operational block** of every task prompt (before the
author-only checklist).

> Before writing or changing code, re-open every path and symbol named in this prompt.
> Line numbers may have shifted. Confirm configs, table columns, log event names, and
> function signatures match the live branch. Confirm required behavior is not already
> implemented. Use targeted reads first, but expand to the actual producer/consumer and
> whole hot path when ordering or reachability matters. If a discovery came from lossy or
> compressed output and it will materially affect this task, reopen the raw/native source
> before acting. If any claim disagrees with live code, **stop**, record:
>
> - **Prompt claim**
> - **Observed code reality**
> - **Proposed adjustment or blocking question**
>
> Add or update `03_discrepancy_log.md` when the mismatch affects downstream prompts.
> Ignore unrelated dirty-worktree changes unless they directly conflict with this task.

### 11.1 Prompt-pack authoring gate

Before sending a prompt-pack overview or child prompt, the author must re-open the current
TDD/PRD sections, live implementation anchors, effective configuration, migrations, tests,
accepted artifacts, findings matrix, ownership matrix, crosswalk and discrepancy ledger.
For each planned change, verify that the cited symbol, table, event, config key, artifact
and pattern reference exists or is explicitly labeled as a planned implementation seam.
Use raw/native evidence for exhaustive/absence, schema, provider/config, security, diff and
final-authoring claims; do not promote an RTK/Ponytail summary into authority.

The author must not claim that a future CALLGRAPH module, a prompt filename, a unit test, a
directory, or an external reference project is already a production implementation. The
author must not leave “later”, “future agent”, “appropriate handling”, “add tests” or similar
language as the only contract for a required behavior. Replace vague language with a named
owner, exact change, safe fallback and verification condition, or record a genuine external
blocker with its residual owner.

For a pack, run the §8.7 gates and the §2.1 section-depth audit before handoff. If any child
fails the depth, ownership, evidence, dependency, safety, persistence, replay or verification
gate, stop the pack handoff and repair the child. Do not ask the coding agent to discover a
missing prompt contract during implementation.

---

## 12) Template blocks (copy-paste skeletons)

Delete inapplicable sections and all author-only blocks before sending.

### 12.1 Series overview skeleton

```markdown
# <Series Title> — Prompt Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `<series>_00`
- **Task Type:** `series_overview`
- **Priority:** `<P0 governance | P1>`
- **Authoritative inputs:** `<audit path, PRD section, handoff §>`
- **Depends on:** `<upstream series or spikes>`
- **Allowed production change:** none (unless doc-only sync stated)

## Objective and Business Context

<Why this series exists now; what must improve; what must not change.>

## Investigation Findings Matrix (when applicable)

| Finding id | Evidence summary | Severity | Evidence status | Owner prompt |
| --- | --- | --- | --- | --- |
| <SOAK-F01 / REM-001> | <one line> | P0 | repo-verified | `<NNa>` |

## Generated File List

| File | Type | Purpose |
| --- | --- | --- |
| `01_<slug>.md` | spike | … |
| `02_<slug>.md` | implementation | … |

## Sequencing Rationale

<Why this order; what each task unlocks.>

## Parallel Tracks (when applicable)

| Track | Prompts | Theme |
| --- | --- | --- |
| A | `10a` | ScopeDex identity |
| B | `10b` | WS extraction |

**Do not trade off:** <explicit parallel work that must not be sequenced incorrectly>.

## Authority Order

1. Live code, tests, config, saved artifacts
2. `<audit / soak logs>`
3. `Tracked_Resources/modern_degenscope_prd.md` (+ amendments)
4. `<this series>` child prompts
5. `reference pattern` external repos

## Strict Execution Order

| Order | Prompt | Priority | Depends on | Stop condition |
| --- | --- | --- | --- | --- |
| 1 | `01_…` | P0 | overview | … |

## Codebase Anchors

- `<paths for whole series>`

## Scope Contract

### In Scope
- Govern child prompts; discrepancy sync; …

### Out of Scope
- Runtime implementation in this overview; …

## Required Evidence Format (Child Prompts)

- changed files; behavior delta; command results; artifact paths
- forensic narrative in **chat**; JSON under `playground/out/<slug>/`
- mandatory claim-verification statement

## Blocking Conditions

- <when to halt series>

## Mandatory Claim Verification Gate

<§11 block>
```

### 12.2 Bounded task prompt skeleton

```markdown
# TASK TITLE: <Outcome-Oriented Title>

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `<series>_<NN><suffix>`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `<prompts, spikes>`
- **Parallel track:** `<letter or none>`
- **Finding coverage:** `<REM-*, SOAK-F*>`
- **Done-when:** <one sentence>

## 2) Objective and Business Context

<Why now; user/system behavior; what must not change.>

## 3) Investigation Findings Matrix (optional)

| Finding | Evidence | Status |
| --- | --- | --- |
| … | … | repo-verified |

## 4) Codebase Anchors

**Required:**
- `AGENTS.md`
- `<module paths, config keys, tables, log events>`

**Spike artifacts (if applicable):**
- `playground/out/<spike_name>/spike_report.json` — verdict: PROCEED

## 5) Scope Contract

### In Scope
- …

### Out of Scope
- …

### Non-Goals
- …

## 6) Behavior Contract

### Change 1: <label> (P0 first)

- **Current:** …
- **Required:** …
- **Producer / consumer:** …
- **Lifecycle / persistence / replay:** … (when applicable)
- **Failure / disable / rollback:** …
- **Pattern reference:** `degenscope_v2.<module>` — <symbol>
- **Integration:** config keys, callers, DB tables, alert triggers
- **Risk:** …

## 7) Spike Contract (when upstream spike required)

- **Artifacts:** `playground/out/…`
- **Matrix rows PROCEED:** …
- **BLOCKED / DEFER:** …

## 8) Implementation Rules

- Bounded atomic changes; no opportunistic refactors
- Minimal implementation means smallest **complete** owned contract, not fewest lines
- Secrets in `.env`; non-secrets in `config/config.yaml` / `bots/*.yaml`
- `PersistenceStore` for SQLite; explicit Redis outage semantics
- Cite `AGENTS.md` for full Python baseline; do not copy inherited policy blocks

## 9) Verification Plan

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q -k "<filter>"
# Optional spike replay:
poetry run python playground/tests/<spike>.py
```

**Task-specific assertions:**
- …

**If verification fails:** record exact failure; pre-existing vs new.

## 10) Acceptance Evidence Contract

Follow `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`
and §8 of `Resources-tracked/prompts/prompt_structure.md`.

**Acceptance criteria:**
1. …
2. …

## 11) Deliverables

- Implementation in cited modules
- Tests / metrics
- Artifacts: chat narrative + optional `playground/out/<prompt_slug>/*.json`

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |

## 13) Mandatory Claim Verification Gate

<§11 block>
```

### 12.3 Spike-only prompt skeleton

```markdown
# TASK TITLE: Spike — <Hypothesis>

## 1) Task Metadata

- **Task Type:** `spike`
- **Priority:** `P0`
- **Done-when:** Hypothesis matrix stored with PROCEED/RESOLVE/HOLD/STOP per row
- **Allowed production change:** none (`playground/tests/` + `playground/out/` only)

## 2) Objective and Business Context

<Unknown behavior to prove; why production prompt is blocked without this.>

## 4) Codebase Anchors

- `playground/tests/<new_spike>.py` (to create)
- `playground/out/<spike_name>/` (output)
- Reference patterns to read (not import): …

## 5) Scope Contract

### In Scope
- Bounded probe / fixture replay / live probe with redaction

### Out of Scope
- `src/degenscope_v2/` production changes

## 6) Behavior Contract

| # | Hypothesis | Pass | Fail |
| --- | --- | --- | --- |
| 1 | … | … | … |

## 7) Spike Contract

- **Script:** `poetry run python playground/tests/<spike>.py`
- **Artifacts:** `spike_report.json`, optional `capability_matrix.json`
- **Matrix columns:** hypothesis, evidence, action, artifact, result, decision, downstream impact
- **Secrets:** redacted fixtures only

## 9) Verification Plan

- Spike command succeeds and writes artifacts
- Redaction check: no tokens, keys, or private URLs in `playground/out/`

## 10) Acceptance Evidence Contract

- Full hypothesis matrix in artifact + chat summary
- Explicit recommendation: which implementation prompt may start

## 13) Mandatory Claim Verification Gate

<§11 block — verify reference paths exist before writing spike code>
```

### 12.4 Concise implementation prompt skeleton

For small, post-review fixes (identity gating pattern):

```markdown
# Implementation Task Prompt: <Title>

## Objective
<One paragraph>

## Scope
- `src/degenscope_v2/...` — <change>

## Constraints
- Minimal atomic diff; preserve public APIs and complete owned producer/consumer contract
- `AGENTS.md` Python baseline

## Validation
```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

## Done Criteria
- …
```

Use the **full task skeleton** (§12.2) when audit/soak findings, parallel tracks, or
multi-module behavior contracts apply. Do not use the concise skeleton merely to suppress
material lifecycle/persistence/failure/replay/rollback obligations.

### 12.5 Prompt-pack child skeleton

Use this skeleton for every child that owns production behavior in a prompt-pack exercise.
Do not replace it with §12.4 because the child appears small; use §2.1 to determine whether
the required-change section is complete.

```markdown
# <PACK> <NN> — <Outcome-Oriented Child Title>

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `<pack>_<NN><suffix>`
- **Task Type:** `prompt_pack_child`
- **Priority:** `P0 | P1 | P2 | P3`
- **Depends on:** `<exact prompts, accepted spikes, artifacts>`
- **Owned matrix rows:** `<every binding row naming this child>`
- **Allowed production change:** `<exact modules/config/schema/artifacts>`
- **Done-when:** `<observable producer/consumer/lifecycle result>`

## 2) Authority, Objective, and Business Context

<Why this child exists, authority order, what must improve, and what must not change.>

## 3) Evidence and Findings Matrix

| Finding / artifact | Status | Binding claim | Required use | Owner |
| --- | --- | --- | --- | --- |
| `<id/path>` | `repo-verified | spike-verified | unknown-needs-spike` | `<contract>` | `<prompt/change>` |

For material claims first found through compressed/Tier-A discovery, cite the reopened
raw/native source used for the final binding claim.

## 4) Current Codebase Anchors and Pattern References

- `<live path>` — `<exact symbol/schema/config/event>`; verify before editing
- `<live path>` — `<consumer/lifecycle/persistence seam>`
- **Pattern reference:** `<DegenScope path>` — `<symbol>`; guarantees inherited
- **Reference pattern:** `<external path>` — adapt only; never import blindly

## 5) Ownership and Dependency Closure

| Requirement / row | This child Change | Producer | Consumer | Lifecycle owner | Residual owner |
| --- | --- | --- | --- | --- | --- |
| `<row>` | `Change N` | `<path/symbol>` | `<path/symbol>` | `<owner>` | `<none or named prompt>` |

State which responsibilities are already landed, which are planned seams, and which are
explicitly disabled. Any transfer, early completion or discrepancy must be ledgered.

## 6) Scope and Behavior Contract

### In scope

- `<complete production behavior owned here>`

### Out of scope / non-goals

- `<specific adjacent behavior and its named owner>`

### Required states

- `<unknown, unavailable, stale, unauthorized, contradictory, failed, disabled>`

## 7) Interfaces, Data, and Lifecycle Contract

<Exact types, signatures, events, tables, config keys, versions, timestamps, cutoffs,
provenance, idempotency, bounds, queue/worker/client ownership, startup/shutdown,
retry/cancellation/backpressure, retention and maintenance rules.>

## 8) Required Changes and Pattern References

This section must contain at least 100 substantive lines for a production prompt-pack child.
Use a distinct change for every material responsibility. Every change must contain all
applicable fields below; a generic test bullet or future-file citation is not sufficient.
Do not shorten this section by moving task-specific behavior to inherited policy.

### Change 1 — <material responsibility>

- **Current seam:** `<live path/symbol and observed behavior>`
- **Required delta:** `<specific implementation result>`
- **Interface/data:** `<types, fields, event, table, config, version>`
- **Ownership:** `<producer, consumer, lifecycle/resource owner>`
- **Failure/safety:** `<unknown, unavailable, retry, disabled, security behavior>`
- **Persistence/replay:** `<transaction, idempotency, retention, restart, cutoff/hash>`
- **Boundedness/backpressure:** `<capacity, queue age, concurrency, timeout/cancellation>`
- **Verification:** `<focused selectors, migration/replay/redaction/artifact checks>`
- **Rollback:** `<kill switch, predecessor state, safe fallback, downstream impact>`
- **Pattern reference:** `<exact DegenScope path and symbol; inherited guarantees>`

### Change 2 — <material responsibility>

<Repeat the complete change contract.>

### Change N — <material responsibility>

<Repeat until every owned row and every material producer/consumer path is closed.>

## 9) Failure, Security, Retention, and Rollback

<Explicit safe behavior for disabled, unavailable, unauthorized, stale, contradictory,
malformed, over-budget, queue-rejected, provider-failed, restart and maintenance states.>

## 10) Verification Plan

<Focused tests first after implementation; Poetry source gates; migration/replay/pressure/
redaction/artifact checks when applicable; skipped/pre-existing failures recorded.>

## 11) Acceptance Evidence Contract

<Requirement-to-path-to-evidence table, final owned-row table, unowned count, changed paths,
actual-vs-planned ownership, raw/native evidence promotion, residuals, rollback state and verdict.>

## 12) Deliverables and Downstream Handoff

<Files, symbols, schema/config changes, consumer contract, ledger/matrix/crosswalk repairs.>

## 13) Mandatory Claim Verification Gate

<Re-open all anchors, effective config, migrations, tests, artifacts, downstream prompts,
ownership matrix, crosswalk and ledger. Recompute the final diff with native evidence before claiming completion.>
```

The placeholders are authoring instructions, not acceptable content in a sent prompt. Replace
each with concrete repository-relative paths, live symbols, exact states, named owners and
verification evidence before handoff.

---

## 13) Pre-Send Checklist (author — delete before sending)

- [ ] Prompt type matches content (overview vs task vs spike)
- [ ] Prompt location and scope follow the codebase-wide rule; localized examples are not treated as authority
- [ ] Prompt-pack children are marked `prompt_pack_child` and use §12.5, not the concise one-off skeleton
- [ ] Pack overview, findings matrix, crosswalk, ownership matrix, discrepancy ledger and closure owner exist when pack mode applies
- [ ] Every referenced path/symbol exists on the active branch
- [ ] Targeted retrieval was used where useful; whole hot-path/cross-cutting reads were expanded where reachability/completeness required them
- [ ] Material Tier-A/compressed observations were reopened in raw/native evidence before becoming binding claims
- [ ] Requirements are concrete, testable, and stated once
- [ ] In-scope / out-of-scope / non-goals are explicit
- [ ] Current landed behavior is separated from planned implementation seams and reference patterns
- [ ] Every material change names producer, consumer, lifecycle/resource owner, failure states, persistence/replay, verification and rollback when applicable
- [ ] Every material change has an exact DegenScope pattern reference and inherited production-floor guarantees
- [ ] Every owned matrix row maps to a concrete Prompt + Change and final unowned count is zero
- [ ] Prompt-pack `Required Changes and Pattern References` section has at least 100 substantive lines; padding and duplicated boilerplate are absent
- [ ] §2.2 no-flesh-loss rule passes: inherited duplication was reduced where useful, but no task-specific production obligation became implicit or guessed
- [ ] No required behavior is left to an unnamed future agent, later prompt or presumed agent judgment
- [ ] Producer/consumer DAG is acyclic and verification prompts are not used as implementation owners
- [ ] Spike prompts block `src/` changes until RESOLVE/PROCEED; implementation prompts cite spike artifacts and re-run replay after landing code
- [ ] Verification commands use **Poetry** and task-specific pytest `-k` filters
- [ ] Forensic deliverables assigned to **chat**, not `playground/out/*.md`
- [ ] Taxonomy uses canonical names (`meta_mcap_cluster`, launchpad lineage terms)
- [ ] Parallel tracks and REM-/SOAK-ids mapped when remediation-related
- [ ] Line count within budget (§2)
- [ ] Ordinary prompts respect §2 budget; prompt-pack children use the §2.1 minimum/depth rule instead of the ordinary maximum
- [ ] §8.7 prompt-pack acceptance gates pass when pack mode applies
- [ ] Mandatory Claim Verification is the last operational section
- [ ] Discrepancy log updated if claims changed since sibling prompts were written

---

## 14) Audit and remediation handoff pattern

When authoring from `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P:

1. Cite the report and **§P** in every new `10*` prompt header.
2. Map requirements to **REM-*** ids from §P.2.
3. Include **Out of scope / do not** bullets from §P.3 task blocks.
4. Use §P.4 taxonomy for operator-facing naming.
5. Use §P.6 spike index — do not reopen proved spikes.
6. Record §P.7 gaps as `unknown-needs-spike` or blocking — do not invent dexIds or performance claims.
7. Follow §P.8 ordering for parallel tracks; update `06_final_remediation_verification` when series draft completes.

---

## 15) Related reference documents (read, do not duplicate)

| Document | Role |
| --- | --- |
| `External_Projects_to_Reference/Twitter-Fetcher/.../prompt_structure.md` | Primary section-order reference |
| `External_Projects_to_Reference/Twitgram-Bot-Production/.../prompt_structure.md` | Token budget, lead prompt, terse checklists |
| `Resources/Production_Verification_Guide.md` | Spike-first module workflow |
| `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` | Evidence contract authority |
| `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` | Blocking drift log |
| `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P | Remediation handoff inventory |
| `.agents/skills/degenscope-agent-efficiency/SKILL.md` | Retrieval/minimal-complete implementation/Tier-A-to-Tier-B efficiency contract |
| `Resources-tracked/agent-tooling.md` | RTK/Ponytail provenance, operating boundaries, upgrade review and rollback |
