# 01 — Style Baseline and Workflow (Pointers to Authority)

This file summarizes — it does not replace — the authoritative baseline in
[`AGENTS.md`](../../AGENTS.md) / [`CLAUDE.md`](../../CLAUDE.md) (identical
files) and [`.cursor/rules/project-rules-and-memories.md`](../../.cursor/rules/project-rules-and-memories.md).

## Canonical file roles

- **Style, typing, secrets, logging, persistence ownership, web/session ownership:**
  authoritative in `AGENTS.md` / `CLAUDE.md`.
- **Workspace layout, workflow sequencing, Gordo incident lessons, sequencing
  details:** authoritative in `.cursor/rules/project-rules-and-memories.md`
  and summarized with canonical endpoint refs in `06-incidents-gordo.md`.
- **Agent skill selection and efficiency:** `.agents/skills/degenscope-policy/SKILL.md`
  governs selection; `.agents/skills/degenscope-agent-efficiency/SKILL.md` defines the
  DegenScope retrieval/minimal-implementation/evidence contract; local RTK/Ponytail
  provenance and operations live in `Resources-tracked/agent-tooling.md`.
- **This KB:** architecture, gate order, module map, config reference, spike
  taxonomy, product invariants — operational orientation, not a duplicate style guide.

## Style snapshot (do not use as sole authority)

- Absolute imports rooted at `degenscope_v2.*`. No relative, no `src.degenscope_v2`.
- Built-in generics `list[X]`, `X | Y`, `collections.abc` for `AsyncIterator`,
  `Callable`, `Mapping`.
- Config/data path defaults are **repo-relative**; never commit developer-host
  absolute paths (`/home/<user>/...`) into tracked config/JSON — production
  checkout is `/var/www/degenscope` (see deploy manual). Relative paths resolve
  via process working directory (`WorkingDirectory`).
- Public API fully typed; `Any` confined to narrowest boundary point, immediate
  validation/conversion, never propagated.
- `TokenIdentity` `@dataclass(frozen=True, slots=True)` canonical value-object
  pattern.
- Pydantic v2: `Field` ranges, `field_validator` local norm, `model_validator(mode="after")` cross-field.
- `SecretStr` for creds, `get_secret_value()` at narrowest call site.
- Module logging `logger = structlog.get_logger(__name__)`. `setup_logging()` owns
  processor config, secret redaction via `SECRET_KEYS`, component fanout per
  `shared/logging_config.py`.
- Stable event names `logger.warning("sqlite_concurrency_retry", attempt=..., wait=...)`. No f-string events, never log keys/tokens/auth/raw payloads/secret URLs.
- Routes thin: transport/auth/validation/HTTP mapping; business in services/workers/adapters/stores.
- Resource ownership: one lifecycle owner for SQLite conn, Redis client, `httpx.AsyncClient`, WS, workers. Construct at lifecycle boundary, inject, awaited `close/stop`. LIFO via `LifecycleManager`. Preserve `CancelledError`.
- Safety: config defaults keep trading disabled; intelligence/eligibility/capital must not create hidden execution path.
- Social: inbound substrate tweet lanes are separate from Bags Social Lead
  Twitter **profile** enrichment (`SOCIAL_LEAD_SIGNAL`); TwitterFetcher user-tweet
  monitor ingress is operator-curated upstream — intelligence must not mutate
  monitors (16b snapshots + 17b export/ingest only). See `AGENTS.md`
  § Social and cross-source features and `07` / `09`.

## SQLite & Redis baseline (pointers)

- `PersistenceStore` sole SQLite owner, `open_sqlite`/`apply_schema` owns pragmas
  (WAL, NORMAL, FK ON, `busy_timeout=5000` **must stay 5000**, `autocheckpoint=1000`, `MEMORY`).
- `transactional()` `BEGIN IMMEDIATE` inside `asyncio.Lock`; keep short, no net I/O.
- Bounded retry only in `PersistenceStore._execute_with_retry`.
- Redis optional accel (dedupe/cache/ETag/queue/coordination) — never sole truth.
  Namespaced keys `ds2:*`, atomic `SET NX EX` `claim_once()`, fail-open **only**
  for optional acceleration.
- When multi-key atomic Redis needed: define one bounded primitive in `RedisCache`, not racing raw calls.

## Workflow — Spikes-first and runtime-closure-first

This implements `AGENTS.md` § Tests, spikes, and sign-off plus Cursor rules § Workflow.

**Spikes answer open questions — not a ritual.** Prefer live modules, soak logs,
discrepancy log, existing `playground/out/` artifacts, official docs, and
`External_Projects_to_Reference/` when those already identify the issue and fix
contract. Create a new spike only for remaining `unknown-needs-spike` assumptions.

**Activity split:**

| Activity | Location | Purpose | When |
|----------|----------|---------|------|
| **Spike** | `playground/tests/` → `playground/out/<name>/` | Probe **remaining** unknowns (provider shape, threshold, query contract, latency); pick defaults; gate design | When evidence-first review leaves a material open question |
| **Runtime implementation** | `src/degenscope_v2/` + owned config/schema | Close the complete producer/consumer/lifecycle/persistence/recovery/disable/health/safety/downstream path | After material unknowns are settled or a safe fallback is defined |
| **Test** | `tests/` | Assert the final shipped contract | **Only after** runtime closure is implemented and independently re-inspected |

**Hard rules:**

- Do not promote spike logic into `src/` or change production config for behavior depending on an **unresolved** assumption. Settled docs/logs/existing artifacts count as the gate.
- Machine-readable artifacts under `playground/out/<name>/` (e.g. `gordo_incident/twitter_probe_v2.json`); forensic narrative in task completion chat, not `.md` under `playground/out/`.
- If spike result contradicts plan/prompt/artifact, update plan from spike — never encode contradiction as production truth.
- Label unresolved claims `unknown-needs-spike` until answered (new spike **or** claim-verified docs/logs/existing artifacts).
- Do not import `playground/tests` from production; adapt findings to lifecycle/typing/store boundaries.
- Do not create or run red-first tests merely to make a settled implementation problem look like a TDD exercise. Runtime closure remains the production gate.

**When production may proceed without a new spike:** behavior is repo-verified or already evidenced (existing gate/histogram/config, discrepancy-log promotion, prior spike still valid vs live code, or docs+logs that unambiguously identify the bug and reuse pattern). Still run Mandatory Claim Verification against live modules before editing.

## Agent efficiency inside the workflow

Efficiency is a method for executing the workflow above with less duplicated context and less speculative work; it is **not an alternate workflow**.

### Retrieval

Use `search -> identify target -> bounded read -> follow producer/consumer -> expand only when necessary`. Start with the exact symbol/config/schema/event/finding and its immediate owners. Read the whole hot-path module when ordering, early returns, or hidden lifecycle dependencies can change the answer. Broaden repository-wide when completeness or absence is material.

### Minimal implementation

After the contract is understood, prefer in order: existing behavior that only needs reachability/config repair; existing DegenScope helper/type/service/store/lifecycle pattern; standard-library/native capability; already-approved dependency; only then a new abstraction/dependency. Touch the fewest files that still close the full producer/consumer/lifecycle boundary.

**Minimalism governs implementation size, not requirement coverage.** A small diff that leaves persistence, replay, failure, disablement, telemetry, or a consumer incomplete is not efficient.

### Evidence tiers and promotion

- **Tier A:** compressed/bounded discovery for orientation where omitted detail cannot affect correctness.
- **Tier B:** raw/native authority whenever the claim depends on completeness, absence, exactness, ordering, or untransformed shape — including exhaustive searches, security/secrets, exact diffs, schema/migrations, provider/config contracts, replay/recovery, final tests/source gates, and completion.

**Compressed observation may open a question; raw evidence closes it.** Any Tier-A discovery that will change implementation/config/safety/acceptance or be promoted into a prompt/TDD/decision must be reopened in the native source first.

RTK can assist Tier-A shell discovery only. Ponytail is optional, defaults off, and cannot override DegenScope's runtime-closure/test order or production contract. Installation, pinning, upgrade review, troubleshooting, and rollback are documented in [`Resources-tracked/agent-tooling.md`](../../Resources-tracked/agent-tooling.md).

### Prompt-authoring implication

Do not confuse context efficiency with prompt compaction. Inherited policy may be cited rather than recopied, but task-specific producer/consumer, lifecycle, persistence/transaction, failure/retry/idempotency, boundedness/backpressure, configuration/disablement, observability, security, replay/restart, verification, rollback, and ownership/traceability detail remains explicit. See `Resources-tracked/prompts/prompt_structure.md` for the no-flesh-loss rule.

## Task completion verification gate

Before sign-off per `AGENTS.md`:

- Re-read original prompt (or prompt-pack contract) vs actual diff.
- Requirement traceability: Requirement → Implemented (file refs) → Verified (tests/spikes/gates) → Gaps/follow-up.
- Cross-cut: scope drift, SQLite/Redis ownership patterns, business logic unintentional change, duplicate logic vs existing helper, redundant config/dead code cleanup, hardcoded vs centralized constants, queue/callback/worker/cache contracts consistent, pipeline early-skip blocking downstream reachable, auxiliary evidence has consumer.
- Runtime closure → independent source/config/schema re-inspection → inspect/minimally
  extend existing tests → targeted `pytest` → `mypy` zero errors, `black --check`,
  `ruff check`. Do not run, create, or modify tests before closure; record every
  skipped/pre-existing failure with cause.
- Reopen material compressed discoveries in raw/native evidence and inspect the exact final diff/path boundary natively before claiming completion.
- Final verification summary: complete, validated gates, fixed during verification, remaining risks/follow-up slotted to downstream prompt.
- Remediation/prompt-pack tasks: confirm staged/sibling work leaves clean handoff and that no task-specific contract flesh was lost merely to reduce prompt/context size.
