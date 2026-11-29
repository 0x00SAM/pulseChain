# DegenScope Prompt Structure — Canonical Template

This document is the **single authoring standard** for all DegenScope-V2-Production task
prompts under `Resources/prompts/`. It adapts the proven Twitter-Fetcher and TwitGram prompt
structures to DegenScope’s spike-first, SQLite-authoritative, Poetry-executed Python runtime.

**Do not copy reference projects blindly.** External repos under
`External_Projects_to_Reference/` are `reference pattern` material unless a DegenScope spike
or implementation prompt explicitly elevates a bounded seam.

---

## 0) How to use this document

| Audience | Action |
| --- | --- |
| Prompt author | Pick a **prompt type** (§2), copy the matching **skeleton** (§12), fill every applicable section once, delete inapplicable sections, run the **Pre-Send Checklist** (§13). |
| Coding agent | Read **Mandatory Claim Verification** (§11) before any edit; close with **Acceptance Evidence Contract** (§8) and **Requirement Traceability** (§9). |
| Series owner | Author an **overview prompt** first; maintain `discrepancy_log.md` (or pack `03_discrepancy_log.md`) when claims drift. |

**Inherited contracts (cite by path; do not restate wholesale):**

- `AGENTS.md` / `CLAUDE.md` — Python style baseline and task-completion verification gate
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

---

## 2) Token budget and density rules

Adapted from TwitGram; applies to every DegenScope prompt.

| Task type | Max prompt lines | Target |
| --- | --- | --- |
| Implementation / bugfix / refactor | 150 | ~3,000 tokens |
| Spike-only | 100 | ~2,000 tokens |
| Verification / code review | 80 | ~1,500 tokens |
| Series overview | 200 | ~4,000 tokens (tables encouraged) |
| Documentation alignment | 120 | ~2,500 tokens |

**Stay within budget:**

- Reference files by **path and symbol** only — never inline large schemas or code blocks the agent can read.
- State each requirement **once** (scope OR behavior OR acceptance — not all three verbatim).
- Omit sections that add no task-specific information (e.g. Review Contract for bugfixes).
- Do not restate full `AGENTS.md`; cite it and add only **stricter task-local** rules.
- Forensic narrative belongs in the **agent completion chat**, not in the prompt body.

**When soak/audit context is large:** put inventory in the overview or audit handoff
(`Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §P); child prompts
reference **REM-*** / **SOAK-F*** ids and artifact paths only.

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
- **Task Type:** `implementation | bugfix | refactor | spike | verification | code_review | documentation | series_overview`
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
```

### 8.2 Evidence labels

Use in prompts and reports: `PRD-locked`, `amendment-locked`, `repo-verified`,
`spike-verified`, `reference pattern`, `inferred design`, `unknown-needs-spike`.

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

---

## 10) Anti-drift rules

Lessons from `production_integrity_remediation/` vs Twitter-Fetcher/TwitGram references.

| Drift observed | Rule |
| --- | --- |
| Prompts exceeded 200+ lines with repeated soak counts | Put inventory in overview/audit §P; child prompts reference **ids + paths** only |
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
> implemented. If any claim disagrees with live code, **stop**, record:
>
> - **Prompt claim**
> - **Observed code reality**
> - **Proposed adjustment or blocking question**
>
> Add or update `03_discrepancy_log.md` when the mismatch affects downstream prompts.
> Ignore unrelated dirty-worktree changes unless they directly conflict with this task.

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
- **Pattern reference:** `degenscope_v2.<module>` — <symbol>
- **Integration:** config keys, callers, DB tables, alert triggers
- **Risk:** …

## 7) Spike Contract (when upstream spike required)

- **Artifacts:** `playground/out/…`
- **Matrix rows PROCEED:** …
- **BLOCKED / DEFER:** …

## 8) Implementation Rules

- Bounded atomic changes; no opportunistic refactors
- Secrets in `.env`; non-secrets in `config/config.yaml` / `bots/*.yaml`
- `PersistenceStore` for SQLite; explicit Redis outage semantics
- Cite `AGENTS.md` for full Python baseline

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
and §8 of `Resources/prompts/prompt_structure.md`.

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
- Minimal atomic diff; preserve public APIs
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
multi-module behavior contracts apply.

---

## 13) Pre-Send Checklist (author — delete before sending)

- [ ] Prompt type matches content (overview vs task vs spike)
- [ ] Every referenced path/symbol exists on the active branch
- [ ] Requirements are concrete, testable, and stated once
- [ ] In-scope / out-of-scope / non-goals are explicit
- [ ] Spike prompts block `src/` changes until RESOLVE/PROCEED; implementation prompts cite spike artifacts and re-run replay after landing code
- [ ] Verification commands use **Poetry** and task-specific pytest `-k` filters
- [ ] Forensic deliverables assigned to **chat**, not `playground/out/*.md`
- [ ] Taxonomy uses canonical names (`meta_mcap_cluster`, launchpad lineage terms)
- [ ] Parallel tracks and REM-/SOAK-ids mapped when remediation-related
- [ ] Line count within budget (§2)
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

---

*Canonical path:* `Resources/prompts/prompt_structure.md`  
*Repository:* DegenScope-V2-Production  
*Last structured for:* spike-first Python runtime, production-integrity remediation, and modern prompt pack alignment.
