# DegenScope-V2-Production Python Style Baseline

This is the repo-local baseline for Python source changes, Python-oriented task prompts,
and post-task verification. It records the production conventions already visible in this
repository; it is not a generic Python style guide or a substitute for a task-specific
contract.

This file is an always-on repository instruction. Apply it to source, configuration,
documentation, prompt authoring, spikes, reviews, and verification work. A subsystem
TDD or task prompt may add bounded requirements, but it does not override this baseline
or authorize skipping its evidence, safety, ownership, and completion gates.

## Agent skill governance

The tracked policy at `.agents/skills/degenscope-policy/SKILL.md` and its
`skill-policy.json` registry govern skill selection for this repository. Load them when
available; the rules in this section remain authoritative if a local skill installation
is absent. User instructions and this repository's task/prompt contracts take precedence
over generic workflow skills. A generic skill must not be invoked merely because its
description matches the task when its workflow conflicts with this repository contract.

For production implementation and remediation work, runtime closure precedes all test
activity. Do not run, create, or modify tests, and do not use test outcomes as baseline
completion evidence, until the owned production path has been implemented and then
independently re-inspected in live source and configuration. Runtime closure means the
actual producer, consumer, lifecycle registration and shutdown, durable persistence and
transaction boundary, restart/recovery/replay behavior, configuration and independent
disable semantics, health/telemetry, safety boundary, and typed downstream seam are
reachable and complete wherever the task owns them. Before that gate, use code, config,
schema, history, logs, and accepted artifact inspection; a failing runtime path remains
an implementation gap, never a test or measurement gap. After closure, inspect and reuse
the nearest existing tests, add only the smallest assertions needed for changed behavior,
run focused tests, and then run broader and source-quality gates. Generic test-first/TDD,
red-first regression reproduction, test scaffolding, and tests written merely to satisfy
a skill or checklist are disabled for DegenScope production work.

### Agent efficiency: understand first, reduce second

The repo-owned `.agents/skills/degenscope-agent-efficiency/SKILL.md` and
`Resources-tracked/agent-tooling.md` define selective context and implementation
efficiency. The trigger is broader than "large shell output": use the skill both for
high-output discovery and for settled implementation/prompt-authoring work where duplicate
reads, speculative abstractions, unnecessary files/dependencies, or repeated inherited
prose can be removed safely.

Efficiency is subordinate to the same authority and runtime-closure contract as every
other skill. First trace the owned producer-to-consumer path, including lifecycle,
persistence/transaction, replay/recovery, disablement, health/telemetry, safety, and typed
downstream seams. Only then choose the smallest retrieval and implementation path.
**Minimalism governs implementation size, not requirement coverage.** A smaller diff is not
an improvement when it leaves a producer, consumer, durable fact, failure path, recovery
path, or safety boundary incomplete.

Use targeted retrieval by default:
`search -> identify target -> bounded read -> follow producer/consumer -> expand only when necessary`.
Read the whole hot-path module when ordering or early returns matter; broaden repository-wide
when completeness or absence is material.

Treat optional RTK/Ponytail tooling as subordinate aids, never evidence authorities. Tier-A
lossy/compressed output may orient discovery when omitted detail cannot affect correctness.
Tier-B raw/native evidence is mandatory for exhaustive reference/absence claims,
security/secrets/permissions, exact diffs and changed-path boundaries, schemas/migrations,
provider/config contracts, lifecycle/replay/recovery, final tests/source gates, and
completion claims. **Compressed observation may open a question; raw evidence closes it.**
If a Tier-A observation will materially change code, config, safety, acceptance, a prompt,
or a discrepancy decision, reopen the native source first.

RTK must not be installed as a transparent/global DegenScope command rewrite and a
project-local lossy filter is not authority. Ponytail defaults off; `lite` is optional for
a bounded compatible task and `full`/`ultra` are not DegenScope defaults. Neither tool may
weaken runtime closure, no-capital/no-broadcast boundaries, prompt-pack depth, or final
verification.

The reusable post-task verifier at `call_graph/prompts/post_task_review_and_verification.md`
is a repair loop, not a handoff gate: `FAIL` keeps the current task and agent active.
Fix code-verifiable current-slice and shared-contract gaps, rerun the checks, and repeat
until `PASS` or an allowed `CONDITIONAL_PASS`. Do not name the current prompt as a
residual owner to imply that a third agent should finish it. A downstream owner is valid
only after the current producer/consumer/lifecycle/persistence contract is closed; only
a genuinely unresolved external/product decision may pause work, with safe fallback,
impact, and named owner recorded.

## Authority and evidence

Read this file together with `pyproject.toml`,
`.cursor/rules/project-rules-and-memories.md`, and the live module being changed.
When they conflict, live configuration and the existing bounded contract win; record the
discrepancy rather than silently applying an aspirational convention.

## Mandatory capability and credential discovery before declaring a blocker

- Before stating that a credential, provider route, transport, or capability is missing
  or blocking, search `.env`, `.env.*`, config YAML, `load_config`, environment
  interpolation/fallback code, existing sanitized artifacts, HAR/browser captures,
  logs, and the live module/resource owner. A configured field being empty is not proof
  that no supported fallback credential exists.
- Never print, persist, or expose credential values, cookies, authorization material,
  session tokens, or private keys. Record presence, source category, status code, and
  sanitized shape only.
- When a credential is present, run a bounded read-only live probe from
  `playground/tests/` and write sanitized machine-readable evidence under
  `playground/out/<probe>/` only when the current task's materiality test shows that
  the result can change an owned production contract. If accepted evidence already
  settles the behavior, consume it without rerunning the probe. Do not defer a
  material read-only probe to a future agent, and do not probe merely because a plan
  or TDD lists a capability as open.
- Classify the result precisely (`implemented`, `live-verified`, `observed-unsupported`,
  `auth/captcha-gated`, `not-yet-exercised`, `not-yet-subject-verified`, or
  `disabled-by-policy`). For a known optional capability that is intentionally inactive
  because it is not material to the current slice, use `experiment-gated` and record
  `not-material-to-current-slice`; that state is not a blocker for API polling, fallback
  ingestion, telemetry, or alerting.
- User-supplied HAR/browser captures must be inspected before trusting static endpoint
  references. Extract structural route, status, handshake, protocol, and field-shape
  evidence only; never copy headers, cookies, query secrets, or raw frames into output.
  Do not write off an active provider route from a stale documented-host 404 until the
  browser capture and current frontend routes have been checked.
- If only an account mutation needs operator authorization, isolate that gate. Continue
  all authorized read-only acquisition and report the mutation state separately.

## Experimental capability and probe materiality

- An open question, `unknown-needs-spike` label, experimental route, or unverified
  optional transport is not automatically a work item, implementation prerequisite, or
  blocker.
- Before scheduling a new spike or probe, record: the current task or production
  behavior that depends on the result; the exact contract that changes for success,
  failure, or unsupported behavior; the evidence already consumed; the bounded probe,
  credential/session boundary, timeout, artifact, and redaction rules; and the safe
  production fallback plus configuration/kill-switch state.
- If that materiality record cannot be made, classify the capability as
  `experiment-gated` / `not-material-to-current-slice`, consume the settled evidence,
  and continue with the safe fallback. Do not create a worker, subscription, account
  mutation, or exploratory probe solely to close an open-question list.
- Follow-up experiments, optional realtime subscriptions, account mutations, and
  threshold explorations must remain independently disabled unless their result is
  material to the current owned slice. Their inactive state must not disable core
  ingestion, persistence, telemetry, alerting, or other settled fallback behavior.

## Checkout and branch workflow

- Work directly on the repository's `main` checkout by default. Do not create or request
  a separate git worktree unless the user explicitly instructs otherwise.

## Ownership, discrepancy, and handoff discipline

- Prompt, plan, and task ownership is a planned boundary, not permission to leave a
  production capability partially wired. Follow the actual dependency and lifecycle
  boundary in the repository.
- An agent may complete inseparable adjacent work or take over work assigned to another
  task when doing so is required for a safe, production-complete slice. It must not add
  placeholders solely because another task was named as the nominal owner.
- For every ownership transfer, early completion, scope correction, or residual handoff,
  record an append-only entry in the task or series discrepancy/decision ledger. Include
  the decision ID, planned and actual owners, observation and evidence, resolution,
  changed paths, downstream impact, verification, rollback or disable behavior, status,
  and residual owner.
- Update affected prompts, crosswalks, interfaces, and handoff notes before handing work
  downstream. A later task must not silently redo, override, or ignore the recorded
  decision.

Supplementary orientation lives in `docs/knowledge-base/` (tracked, modular).
This baseline remains authoritative for Python style, typing, secrets, logging,
persistence ownership, and workflow gates; the knowledge base provides
architecture, gate order, config reference, and incident invariants. When they
conflict, this file wins for style/workflow — live code/config wins for
behavior — record the discrepancy. See `docs/knowledge-base/README.md` for the
index and `00-overview.md` for the quickstart.

## Repository identity and naming

- The GitHub repository name is `DegenScope-V2-Production`.
- The Python package namespace is `degenscope_v2`.
- The source layout is `src/`.
- Use `DegenScope-V2-Production` when naming the repository, workspace, prompt pack, or
  verification target in docs and prompts. Use `degenscope_v2` only for imports, module
  paths, and package references.
- Do not treat a local checkout folder name as canonical repository identity, and do not
  use `src.degenscope_v2` as an import namespace.
- **Portable paths (production deploy):** Production checkout root is
  `/var/www/degenscope` (`Resources-tracked/deploy/Degenscope_Deploy_Manual.md`,
  `WorkingDirectory=` in `config/systemd/degenscope-api.service`). Config defaults and
  tracked data paths must be **repo-relative** (e.g. `config/config.yaml`,
  `config/intelligence/author_dossiers_sanitized.json`) — never a developer laptop
  absolute (`/home/<user>/...`). Relative paths resolve against the process
  working directory (systemd `WorkingDirectory` / CLI checkout root). Persist
  provenance fields (`source_path`, `source_ref`) as repo-relative strings.
  Deploy/systemd OS paths (`/var/www/degenscope`, `/home/degenscope/.ssh`) stay in
  runbooks and unit files only.
- **Multi-chain architecture, config-driven activation:** Solana, BSC, and TON are
  supported; Base and Ethereum are gated where the live configuration says so. Never
  infer the active runtime from this guide or a stale matrix: verify
  `config/scopedex/presets.yaml` and the startup/scheduler registry. The current
  production-integrity operating scope is Solana-only for active ScopeDex/manual
  trading, while the multi-chain implementation must remain intact for later
  re-enablement. The separate Pons Robinhood lane remains its own configured capability.
  - When a chain or preset is disabled, it must not ingest, schedule, consume provider
    budget, or start workers/metrics for that lane.
  - Bags lane (`project.chain: solana`) and Pump lane (`6EF8..F6P`) are Solana-only
    by protocol; ScopeDex is the multi-chain discovery lane.
  - BSC four.meme suffix `0x..4444$` via
    `contracts/launchpad_mint_shape.py` `infer_launchpad_from_mint_suffix()`,
    GeckoTerminal 5 networks `solana,base,bsc,eth,ton`, wallet intel
    `eligible_chain_ids: base,bsc,ethereum` deferred `ton`.
  - **Pons lane (`config/pons/`, `bots/pons-sniper.yaml`) trades on Robinhood chain
    (`chain_id: robinhood`, EVM).** RH uses **sequencer ordering**, not a public
    L1-style mempool. Do not assume pending-tx visibility, mempool front-running,
    or “raise gas priority to beat the creator” as production fixes or incident
    explanations — live dump-watch and buys react to **confirmed** RPC/WSS logs
    and sealed blocks. Frame latency and miss analysis around block inclusion,
    `l1_tick_gate`, and post-confirmation subscription delay instead.

- **Operational-state and capacity boundaries:** An explicitly configured
  `Auto: live | Manual: live` state is intentional and is not itself an incident or
  remediation target. ScopeDex HTTP budgets, worker counts, queue limits, and admission
  limits are tunable capacity/rate controls, not unexplained materiality gates. Allocate
  them against the enabled chain/preset set and provider headroom; when inactive chains or
  broad presets are disabled, capacity may be reallocated to active Solana routes. Keep
  provider rate limits, backoff, circuit breakers, and safety gates intact, and record
  behavioral changes with rollback in the discrepancy log.
- **External trading boundary:** A direct DEX sale or other externally originated wallet
  action is not a DegenScope trade fact and must not be fabricated into local SQLite.
  A bot-created position remaining open after an external sale is expected unless an
  explicitly owned DegenScope reconciliation flow observes and records that action.

## Tooling (from pyproject.toml and .cursor)

| Rule or boundary | Evidence status | DegenScope evidence |
| --- | --- | --- |
| Python 3.12, 88-column Ruff formatting, double quotes, Ruff import ordering | `repo-verified` | `pyproject.toml` (`tool.ruff`, target `py312`, line length `88`, `I` lint rule, formatter quote style) |
| Strict mypy is the primary type gate | `repo-verified` | `pyproject.toml` (`tool.mypy`, including `strict = true`) and `.vscode/settings.json` |
| Poetry is the execution environment for tests, scripts, quality gates, and spikes | `repo-verified` | `.cursor/rules/project-rules-and-memories.md` |
| Module logging is structured with `structlog` | `repo-verified` | `shared/logging_config.py`, `core/config.py`, `persistence/sqlite.py`, `persistence/store.py`, and web routes |
| Pydantic v2 validates settings and holds sensitive values | `repo-verified` | `core/config.py` imports `SecretStr`, `field_validator`, and `model_validator` |
| SQLite is durable authority; Redis is optional cache, dedupe, queue, and coordination support | `repo-verified` | `persistence/store.py` and `persistence/sqlite.py` |
| One `PersistenceStore` owns the long-lived SQLite connection, applies schema/pragmas, and closes it; in-process multi-statement transactions use a lock and `BEGIN IMMEDIATE` | `repo-verified` | `persistence/store.py` (`start`, `close`, `transactional`) and `persistence/sqlite.py` (`open_sqlite`, `apply_schema`) |
| Bounded SQLite lock retry is centralized in `PersistenceStore`; the configured SQLite busy timeout remains 5 seconds | `repo-verified` | `persistence/store.py` (`_execute_with_retry`) and `persistence/sqlite.py` (`PRAGMA busy_timeout=5000`) |
| Cross-process shared/exclusive lease for startup migrations or offline maintenance | `reference pattern` | TwitterFetcher’s `sqlite_startup_lock.py`; not yet a DegenScope runtime dependency or mandatory mechanism |
| Versioned/TTL Redis mirrors and atomic multi-key Redis primitives for future compound coordination | `reference pattern` | TwitterFetcher’s `customer_runtime_store.py`; relevant only after a DegenScope-owned design and spike prove a need |
| Thin boundary routes and explicit services | `inferred design` | existing FastAPI routes and service/store seams support this direction, but some legacy routes still contain orchestration; do not use that legacy density as a pattern |
| `playground/tests/` for spike code and `playground/out/` for sanitized spike evidence; `tests/` for post-implementation contract checks — **local-only / gitignored by policy** (not pushed with production `src/` + `config/`) | `repo-verified` | `.gitignore` (`tests/`, `playground/`), `.cursor/rules/project-rules-and-memories.md` § Local workspace layout, `pyproject.toml` |

## Imports and formatting

- Use absolute **package** imports rooted at `degenscope_v2`, for example:

  ```python
  from degenscope_v2.persistence.store import PersistenceStore
  ```

  Do **not** use relative imports. Do **not** write `src.degenscope_v2...`: `src/` is
the source layout, not the installed package namespace. The existing source consistently
uses `degenscope_v2.*` imports.
- Target Python 3.12. Use built-in generics and `X | Y` unions rather than legacy
  `typing.List`, `typing.Dict`, or `Optional[X]` in new code.
- Prefer `collections.abc` imports for container protocols such as `AsyncIterator`,
  `Awaitable`, `Callable`, and `Mapping`.
- Keep source Black-compatible at 88 columns. Let Black own wrapping; do not manually
  preserve overlong lines merely because Ruff ignores `E501`.
- Follow Ruff import grouping: standard library, third party, then `degenscope_v2`.
  Keep imports ordered by the configured `I` rule. Put local imports inside a function
  only when they deliberately prevent a startup cycle, defer an optional dependency, or
  isolate an expensive lifecycle dependency; leave a concise reason when it is not
  self-evident.
- Use double quotes for new source. Avoid hand-maintained formatting exceptions.

## Typing and public contracts

- Give every public function, method, async entry point, route dependency, protocol,
  and configuration factory complete parameter and return annotations. This is mandatory
  under the repository's strict mypy configuration.
- Prefer concrete domain types, dataclasses, Pydantic models, `Path`, `Decimal`,
  `datetime`, typed collections, and explicit `TypedDict`/protocols over `Any`.
- `Any` is a boundary escape hatch, not an internal default. At untyped third-party or
  framework boundaries, confine it to the narrowest possible point, validate/convert it
  immediately, and do not propagate it through services or persistence.
- Existing `Any` in legacy route and logging seams is not permission to widen new code.
  Narrow it as part of the bounded change only when doing so does not expand scope.
- Use immutable, explicit value contracts where the domain benefits from them. The
  canonical `TokenIdentity` pattern (`@dataclass(frozen=True, slots=True)`) is the local
  reference for normalized identity values.
- Use `TYPE_CHECKING` guards for imports needed only by type checkers when they avoid a
  runtime cycle or expensive import; do not hide ordinary dependencies behind them.

## Configuration, secrets, and validation

- Use Pydantic v2 models for validated configuration. Use `Field` constraints for
  simple ranges/default factories, `field_validator` for field-local normalization or
  validation, and `model_validator(mode="after")` for cross-field invariants.
- Store credentials, tokens, passwords, and private keys as `SecretStr` whenever they
  enter the typed configuration model. Access `get_secret_value()` only at the narrow
  runtime call site that must consume the secret.
- Keep secrets in `.env` and non-secret configuration in `config/config.yaml` or the
  applicable `bots/*.yaml` overlay. Prefer supported `${ENV_VAR}` interpolation.
- Never hardcode secrets, log them, or put them into spike output. Use the existing
  redaction path and structured logging context.

## Logging, errors, and observability

- At module scope, use the local default:

  ```python
  import structlog

  logger = structlog.get_logger(__name__)
  ```

  `shared.logging_config.setup_logging()` owns process-wide processor configuration and
  secret redaction. The helper `shared.logging_config.get_logger()` is valid when its
  setup-on-first-use behavior is specifically needed, but do not create another logging
  wrapper.
- Emit stable event names with structured fields, for example
  `logger.warning("sqlite_concurrency_retry", attempt=attempt, wait=wait)`.
  Do not construct operational logs with f-strings or serialize unbounded payloads into
  the event name.
- Never put private keys, tokens, passwords, raw authorization headers, full sensitive
  provider payloads, or raw secret-bearing connection URLs in log context. Use
  low-cardinality reason/status fields for metrics and logs; avoid address-level labels as
  aggregate metric dimensions.
- Do not swallow boundary failures. Catch an exception only to add context, preserve a
  documented safe response, roll back/clean up, retry under a bounded policy, or convert
  it at the boundary. Log the event where it becomes operationally meaningful and
  re-raise unless the caller has an explicit, tested recovery contract.
- A deliberate safe acknowledgement is allowed only when it is documented and observed
  (for example, a webhook response chosen to suppress retry storms). It must not erase
  the failure state or make invalid input appear valid internally.
- External I/O, persistence, migration, parser, webhook, and trade boundaries need
  explicit failure behavior plus focused tests or a bounded spike. `unknown`, stale,
  unsupported, unavailable, and failed are distinct states; never silently coerce them
  into a safe or eligible result.

## Web, services, and resource-session ownership

- Keep FastAPI routes focused on transport concerns: request/response models,
  authentication/authorization, dependency retrieval, input validation, and deliberate
  HTTP error mapping. Put business decisions, provider work, and durable mutations in
  explicit services, workers, adapters, or store methods.
- A long-lived SQLite connection, Redis client, `httpx.AsyncClient`, Telegram request,
  WebSocket client, or background worker has one declared owner. Construct it at a
  lifecycle boundary, inject/reuse it within its scope, and pair it with an awaited
  close/stop/cleanup path. Do not create a new client/session per request, event, poll,
  or retry attempt.
- Register started clients/workers with the lifecycle manager. On partial startup failure,
  close already-created resources best-effort, log the cleanup result, then propagate the
  startup failure. Preserve `asyncio.CancelledError` rather than converting cancellation
  into a normal degraded result.
- Configure transport timeouts and concurrency/connection limits deliberately when a
  client is shared on a hot path. A provider-specific limit must come from DegenScope
  configuration or evidence, not copied from an external project.
- Preserve safety boundaries: configuration defaults keep trading disabled unless an
  explicit task and configuration enable it; intelligence, eligibility, or capital policy
  must not create a hidden execution path.

## SQLite contention, maintenance, and database sessions

- Use `PersistenceStore` and `open_sqlite` as the ordinary SQLite boundary. Do not open
  ad hoc `aiosqlite` connections from routes, workers, or feature services. A bounded
  maintenance/recovery tool or spike may own a separate connection only when it documents
  its lifecycle, isolation, and non-production impact.
- `open_sqlite`/`apply_schema` own connection-local setup: row factory, WAL,
  `synchronous=NORMAL`, foreign keys, `busy_timeout=5000`, checkpoint policy, migrations,
  and schema-integrity verification. Do not change a pragma, especially `busy_timeout`,
  locally or copy TwitterFetcher’s longer timeout without a DegenScope soak result.
- Keep the normal runtime connection long-lived and lifecycle-owned by `PersistenceStore`.
  Do not create per-operation SQLite sessions to evade locks; that increases writer
  contention and obscures ownership.
- Use `PersistenceStore.transactional()` for multi-statement durable mutations that need
  atomicity. It serializes local transaction ownership and uses `BEGIN IMMEDIATE`; keep
  the transaction short and do not await network/provider work while the write lock is
  held.
- Keep lock/busy retry centralized in `PersistenceStore`. Retry only classified transient
  SQLite contention, with a bounded budget and structured attempt/wait/category context.
  After exhaustion, propagate an explicit failure or a documented degraded outcome; do
  not return empty/default data or report a write as successful.
- Migrations, schema repair, WAL checkpointing, `VACUUM`, recovery, and database-file
  replacement are exclusive maintenance operations. WAL enables concurrent readers and a
  writer; it does **not** make concurrent schema/maintenance work safe. Stop or isolate
  runtime access and take a DegenScope-owned, explicit cross-process exclusion mechanism
  only when a DegenScope-specific deployment/maintenance spike proves it is required.
  TwitterFetcher’s file-lease implementation is a `reference pattern`, not a dependency.
- Do not use a raw copy of a live WAL-mode SQLite database as production proof or a
  backup/recovery test. Use a controlled online backup, an approved read-only query, or a
  deliberately quiesced/checkpointed maintenance procedure with WAL/SHM artifacts and
  integrity evidence.
- Database contention tests must cover: successful bounded retry, retry exhaustion,
  rollback after a transactional failure, restart/replay without duplicate durable facts,
  and maintenance refusal/isolation while a live runtime owns the DB.

## Redis semantics and runtime coordination

- `RedisCache` is optional acceleration for the existing dedupe, cache, ETag, list-queue,
  and coordination seams. SQLite remains durable authority. Do not create a second source
  of truth in Redis.
- Use namespaced key helpers and TTL-backed `SET NX EX` claim-once primitives rather than
  hand-built raw keys or non-atomic check-then-set flows. Treat a TTL and idempotency key
  as part of a feature contract, not an implementation detail.
- Choose outage semantics explicitly per operation. Redis fail-open is acceptable only
  for optional acceleration when durable SQLite/replay logic can still preserve the source
  event or re-establish truth. It is not acceptable for an operation that requires Redis
  as the sole authority for a trade, migration, durable decision, or safety constraint.
- Never translate Redis unavailable, absent, or malformed state into a successful
  authoritative decision. Preserve a distinct unavailable/degraded/unknown result where
  downstream safety or operator action depends on it.
- When a future DegenScope feature needs multi-key atomic Redis state, define one bounded
  primitive in `RedisCache` rather than racing multiple raw calls. A pipeline/Lua approach
  is a `reference pattern` that must be justified by a DegenScope design; require
  idempotency, TTL/expiry, replay, outage, stale-mirror, and duplicate tests first.
- If Redis mirrors SQLite state in future, include a version and UTC update timestamp,
  reject a stale/malformed mirror from overriding durable state, and provide explicit
  hydration/invalidation/repair behavior. This is an `inferred design` based on the
  current optional-Redis authority boundary and a TwitterFetcher `reference pattern`.
- Redis client creation, ping, timeout, close, and reconnect/degradation behavior belongs
  in the wrapper/lifecycle owner. Callers use typed wrapper operations and handle their
  documented result rather than reaching through to a raw client.

## Documentation and comments

- Add concise, current docstrings to public contracts, lifecycle entry points,
  configuration validators, complex persistence operations, and non-obvious safety
  boundaries. Existing source generally uses short summaries, with `Args`, `Returns`,
  and `Raises` when that materially improves a callable contract.
- Use comments to explain current rationale, invariants, ordering, and failure handling.
  Remove stale roadmap comments, speculative design notes, and commented-out code.
- Do not claim a provider behavior, architecture, or runtime capability that the active
  branch and task evidence cannot verify. Label unresolved claims `unknown-needs-spike`
  in task output rather than encoding them as source truth.

## Tests, spikes, and sign-off

### Spikes-first implementation contract (mandatory for production work)

**Spikes answer open questions.** They are not a ritual before every `src/` or
`config/` change. Prefer docs, live modules, soak logs, discrepancy-log entries,
`External_Projects_to_Reference/` patterns, and **existing** spike artifacts when
those already identify the failure mode and the fix contract. Spikes and tests
serve different purposes; do not substitute one for the other.

| Activity | Location | Purpose | When |
| --- | --- | --- | --- |
| **Spike** | `playground/tests/` → `playground/out/<spike_name>/` (**gitignored**, local-only) | Validation and probing: answer **remaining** open questions with live or replay evidence; pick config defaults and gate production design | **Only when** an assumption is still unresolved after evidence review (below) |
| **Test** | `tests/` (**gitignored**, local-only) | Assert the **final** production contract after implementation on the developer machine / CI workspace; not a tracked deploy artifact | **After** production code for that slice |

**Evidence-first before a new spike (no ritual):**

1. Read the live hot-path module(s) and config keys implicated by the failure.
2. Consume soak/serve logs, SQLite rows, discrepancy-log entries, and prior
   `playground/out/<spike_name>/` artifacts that already cover the seam.
3. Consult official docs and `External_Projects_to_Reference/` when they bind the
   contract (for example Solana tx size limits, Helius Sender tip rules,
   pump-public-docs instruction sets, bags-sdk confirm semantics).
4. **New spike only if** a material assumption remains `unknown-needs-spike`
   (provider shape, threshold, account set, latency budget, outage semantics,
   etc.). Do not create a spike to re-prove what logs + docs + existing artifacts
   already show.
5. Cite the evidence set used (paths, finding ids, log windows) in the task
   prompt or completion chat so the next agent does not re-derive it.

Apply the efficiency evidence model inside this sequence: bounded/Tier-A discovery may
help locate the decisive module, log window, or artifact, but any material claim promoted
into implementation or configuration must be reopened in Tier-B raw/native evidence.
Never let a compressor's omission become proof that a reference, warning, secret,
migration, config key, or failure does not exist.

**Hard rules (no guesswork):**

- Do not promote spike logic into `src/degenscope_v2/` or change production config for
  behavior that depends on an **unresolved** assumption (provider shape, threshold, query
  contract, latency budget, etc.). Settled evidence from steps 1–3 counts as the gate;
  inventing a fresh spike is not required to rubber-stamp that evidence.
- Record machine-readable spike artifacts under `playground/out/<spike_name>/` (for
  example `playground/out/gordo_incident/twitter_probe_v2.json`). Forensic narrative
  belongs in task completion chat, not markdown under `playground/out/`.
- If a spike result contradicts a plan, prompt, or prior artifact, **update the plan or
  config default from the spike** — do not encode the contradiction as production truth.
- Label unresolved claims `unknown-needs-spike` in task output until answered (by a
  new spike **or** by claim-verified docs/logs/existing artifacts).
- Do not import `playground/tests` from production code; adapt spike findings to
  `degenscope_v2.*` lifecycle, typing, and `PersistenceStore` boundaries after review.

**When production may proceed without a new spike:** the behavior is repo-verified
or already evidenced (existing gate/histogram/config contract, discrepancy-log
promotion, prior spike artifact still valid against live code, or docs+logs that
unambiguously identify the bug and the reuse pattern). The implementer must still
run the Mandatory Claim Verification Gate against live modules before editing.

Run commands through Poetry. Only after the production slice passes the runtime-closure
re-inspection may you inspect or modify tests, run the relevant existing or newly required
focused tests, and then run the mandatory source gates for any Python source change. No
pre-closure test or regression-reproduction exception applies to production implementation
or remediation work:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

`mypy` must pass with no errors before sign-off. Record every skipped or pre-existing
failure with its cause; do not call a change clean by omitting a gate. Use
`poetry run pytest ...` for relevant tests. Use `poetry run python ...` for spikes.

- Put experimental spike code under `playground/tests/`.
- Put sanitized, reproducible spike outputs under `playground/out/<spike_name>/`.
- Deliver **forensic artifact bundles** (failure taxonomy, policy decisions, redaction
  checks, backlog-health contracts, operator messaging samples) in the task completion
  chat response. Do **not** write these as markdown files under `playground/out/`.
  Remediation and prompt-pack task prompts must align with this rule: narrative forensic
  sections belong in chat; only optional machine-readable JSON/CSV fixtures may live on
  disk when automation or tests require a file.
  Machine-readable replay fixtures (for example redacted JSON used by tests or spikes)
  may still live under `playground/out/<spike_name>/` when a file is required for
  automation.
- Keep spike experiments out of `src/` until the evidence and the production contract
  are accepted. Do not source production secrets into spikes; use redacted fixtures or
  explicit owner-provided ephemeral credentials only for bounded live probes.
- A SQLite/Redis/session spike must record runtime process count, connection/session
  owners, concurrency, pragma/config values, retry/timeout budget, Redis state, and the
  exact failure/recovery result. Never test lock recovery by copying a live production DB.

## Incident investigation and pipeline-debugging discipline

These rules distill incident work (see `.cursor/rules/project-rules-and-memories.md` for
worked examples and endpoint references). They apply to production debugging, remediation
prompts, and bounded fixes on hot paths such as ScopeDex enrich, social search, and alerting.

### Spike and review sequencing

This section implements the spikes-first contract above for incident and remediation work.

- Prefer an **evidence-first** investigation (logs, SQLite, live modules, docs,
  `External_Projects_to_Reference/`, existing `playground/out/` artifacts) before
  authoring a new spike. Quantify with a **new** read-only spike under
  `playground/tests/` → `playground/out/<incident>/` only when the miss still hinges
  on an open provider/threshold/contract question. One-line hotfixes and
  docs+logs-settled remediations do not require a ritual spike.
- Spikes **validate and probe** unknowns; `tests/` **verify the final code**. Never
  ship production modules ahead of the evidence that gates them — that evidence may
  be a prior spike artifact, a discrepancy-log promotion, or claim-verified
  docs/logs, not only a freshly written spike.
- Treat an owner review gate as mandatory when new spikes change the implementation contract.
- Do not import `playground/tests` from production code; promote spike logic into
  `src/degenscope_v2/` only after adapting to config, lifecycle ownership, typing, and
  `PersistenceStore` boundaries.

### Pons soak and competitor forensics

When analyzing Pons sniper entry timing, competitor fills, or soak bottlenecks:

| Rule | Detail |
| --- | --- |
| Authority | On-chain explorer/RPC receipts — Blockscout `(block_number, transaction_index, timestamp)` in a narrow window anchored on `launch_block` / `gate_open_l2` / our fill tx |
| Do not use | SQLite `pons_first_buyers.observed_at`, incomplete ledger rows, or post-fill ingestion timestamps for **fill ordering** or competitor Δt |
| RH execution model | Robinhood chain: **sequencer-ordered L2**, no public mempool. Do not cite mempool surveillance, pending-tx gas wars, or Ethereum-L1 priority-fee tactics when diagnosing Pons misses; `pons_dump_watch` subscribes to **confirmed** `Approval`/`Transfer` logs, so approve+sell in the same sealed block can legitimately land before our reactive dump |
| Metric | First **external** buyer after deploy/creator buy (exclude creator, our EOA, vault); overlay competitor block onto **our process stage** (`l1_tick_unlock_wait`, post-gate fire/inclusion, etc.) |
| Wrong metric | “Rank #1 in our fill block” or quiet-launch rank alone — not competitive proof |
| Execution facts | `PonsSniperVault` direct `pool.swap` + `l1_tick_gate` is canonical; do not speculate about compliant “direct router shortcuts” — see `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` §C8E2 / §3 |
| Artifacts | Forensic narrative in task chat; machine-readable JSON under `playground/out/<soak>/` only (replay pattern: `playground/tests/pons_soak_forensics.py`) |

### Trace the full pipeline, not the first gate

- Read the **whole** hot-path module (for example `scopedex/worker.py` enrich cache-hit and
  HTTP paths) before proposing or implementing a fix. Line-number anchors in prompts go
  stale quickly.
- A downstream path may already exist but be **unreachable** because an earlier gate returns
  terminal skip — verify call order, not only whether a helper function exists.
- Separate incident histogram reason codes (`missing_pair_details_launchpad_origin`,
  `blocked_dex_label`, `non_launchpad_lineage`, and others) — one config change rarely
  fixes multiple buckets.
- Auxiliary provider observations (for example GeckoTerminal aux traces, persisted social
  evidence) are not operator alerts until an explicit **consumer** wires them into scoring
  or enqueue. Do not add more write-only producers.

### Verify provider and threshold assumptions live

- Do not encode unspiked provider behavior as source truth. Label unresolved claims
  `unknown-needs-spike` in task output.
- Common assumptions that required live re-checks: DexScreener internal REST chart/OHLC
  (often blocked — prefer WS `priceChange` and GeckoTerminal OHLCV); TwitterFetcher
  inbound webhook + profile-lookup health (not outbound search); OG identity from
  local working-set/CDN evidence (oldest token ≠ reactivated OG without current
  movement); gain-only gates vs cluster-count triggers.
- Record behavioral config changes in
  `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` with rollback
  path.

### Latency and product evidence

- Measure **discovery → delivery** separately from **enqueue → Telegram**; the latter can
  be fast while upstream discovery, enrich, or analyzer scheduling dominates.
- When calibrating fast-path vs heavy analyzer work, use returns-decay or upside-lost
  models from spike replay where available — latency is a product metric, not only infra.
- Prefer discovery-anchored `latency_samples` (`source_received_at` through
  `alert_delivered_at`) over enqueue-only proxies when instrumenting new alert workflows.

### Social and cross-source features

- The live social substrate is inbound-only: TwitterFetcher webhooks → working set,
  ephemeral syndication hydration, F1/F2(+Role A)/F3/reverse(+Role B), local catalyst
  corroboration, and social m5 → Argus → `alert_queued`. Outbound Twitter search,
  leading-indicator, Role C1, v1 market-intel, shadow Groq, and launchpad-correlation
  paths are deleted — do not reintroduce them as “paused” scaffolding.
- Bags **Social Lead** is a separate Twitter surface from the substrate tweet lanes:
  `ScoringResolver` + `SocialEnrichmentResolver` use `TwitterFetcherClient`
  username/profile lookup (`GET /twitter/user/{username}`), persist
  `twitter_profiles`, and may enqueue `SOCIAL_LEAD_SIGNAL`. Preserve that profile
  enrichment client, store upserts, and scoring/gating contract when editing
  `social/` or TwitterFetcher config; do not conflate it with retired outbound search.
- Market materiality must pass before Twitter corroboration gates catalyst alert
  enqueue; known-tweet syndication hydration plus `load_working_set_evidence` is the
  corroboration path when inbound author monitoring does not cover the catalyst.
- Wire or delete dormant helpers with no live reader — do not leave parallel unread
  evidence paths.
- **Twitter monitor ingress (operator-owned):** User-tweet monitoring lives
  upstream on TwitterFetcher via an operator-curated account list
  (`Resources/audits/accounts.txt` audit mirror) plus shared launchpad/search
  monitors. DegenScope is a passive webhook consumer — if a user-tweet webhook
  arrives, that author is already monitored upstream. Do **not** add
  intelligence-side `POST`/`PATCH`/`DELETE` monitor mutation, SQLite desired-state
  subscription reconciliation workers, or budget/max-monitor policy from Event
  Intelligence; those duplicate Bags/trade monitor ops and operator audit
  workflow. Record conflicts in the discrepancy log before revisiting.
- **Author credibility (16b):** Versioned `intelligence_author_alpha_snapshots`
  and `AuthorAlphaService` bounded hot reads supply conservative lower-bound
  ranking for `CandidatePolicy`, provenance, and future
  `HIGH_ALPHA_AUTHOR_SIGNAL`. `author_alpha_enabled` defaults true when Event
  Intelligence is enabled; alert-family activation remains ordered cutover
  (`20`), not subscription mutation.
- **Operator curation integration (17b):** Production scope is curated-list
  cross-reference, Grok dossier ingest into `intelligence_author_dossiers`, and
  machine-readable audit exports (`candidate_for_curation`,
  `denylist_candidate` export-only). Operator adds handles on TwitterFetcher or
  edits `config/content_exclusion/blocked_authors.json` — not runtime provider
  demotion from intelligence.
- **Trade-scoped monitors:** Bags Social Lead → `TwitterMonitorManager` /
  `twitter_monitors` remains the only trade lifecycle monitor owner; preserve
  separation from intelligence author policy.

## Task completion verification gate

Before declaring a bounded task complete, re-read the original task prompt (or prompt
pack contract) and verify scope, constraints, and success criteria against the actual
diff. Do not sign off from memory or from partial implementation notes.
Run the task's designated post-task review and verification contract when one exists;
otherwise perform the same independent review in the completion checklist. Completion
requires verification of the production capability and its actual consumers, not merely
passing tests, creating files, or satisfying the prompt's expected-file list.

Before a completion claim, also inspect the exact changed-path/diff boundary with native
Git output and promote every material Tier-A/compressed discovery to the relevant native
source. A compressed summary is never the sole final evidence for "complete", "absent",
"clean", "no other references", or equivalent exhaustive claims.

### Requirement traceability checklist

Produce a concise checklist that maps, for each original requirement or acceptance
criterion:

1. **Requirement** — what the prompt asked for;
2. **Implemented** — what changed, with file/module references;
3. **Verified** — tests, spikes, logs, artifacts, or gates that prove it;
4. **Gaps / follow-up** — anything still blocking full functionality, or explicitly
   deferred with the downstream prompt id that owns it.

Use a table when there are multiple requirements. Mark items outside the current prompt
scope as follow-up for the named sibling or downstream prompt rather than silently
expanding scope.

### Cross-cutting verification pass

During the checklist review, explicitly confirm all of the following when relevant to the
task:

- The implementation matches the original objective and does not drift beyond scope.
- SQLite and Redis access follow the battle-tested patterns in this guide and in
  `External_Projects_to_Reference/Twitter-Fetcher` where applicable: one
  `PersistenceStore` owner, `transactional()` for multi-statement writes, centralized
  lock retry, optional Redis fail-open only for acceleration, and no second source of
  truth.
- No existing business logic was unintentionally changed.
- No duplicate logic, duplicate configuration handling, or parallel code paths were
  introduced where an existing pattern, helper, or shared module should have been
  reused.
- Redundant configuration or dead code created during the task was cleaned up safely.
- No important code blocks were accidentally removed or partially broken.
- All edited files still support their intended functionality end to end.
- No hardcoded values were introduced where centralized config, constants, settings,
  enums, or shared helpers should be used.
- No new bugs, regressions, type errors, or broken imports were introduced.
- Any queue, callback, worker, cache, template, or notification contract touched by the
  task remains consistent across producers and consumers.
- For pipeline or gate changes: confirm no earlier skip still blocks a downstream path
  that the task assumes is reachable, and that auxiliary evidence has a consumer when the
  task claims end-to-end surfacing.

### Fix, gate, and test

After the checklist review:

1. Fix every owned production-path issue and re-inspect producer, consumer, lifecycle,
   persistence, recovery/replay, disable, health, safety, and downstream wiring. Do not
   run, create, or modify tests until this runtime-closure gate is complete.
2. Inspect the nearest existing tests and add only the smallest missing assertions for
   genuinely changed behavior.
3. Run the most relevant targeted test suites for the changed behavior. Do not require
   the full test suite when it is disproportionately slow; do require focused coverage
   for new or changed paths.
4. Run mandatory source gates for Python changes, with highest priority on mypy:

   ```bash
   poetry run mypy src/
   poetry run black src/ --check
   poetry run ruff check src/
   ```

5. Separate newly introduced failures from unrelated pre-existing failures. Record every
   skipped or pre-existing failure with cause; do not call a change clean by omission.
6. For any efficiency-assisted task, verify that RTK/Ponytail affected only observation or
   workflow efficiency, not the requested behavior/evidence contract, and that final
   exhaustive claims use native evidence.

### Final verification summary

End the task with a short summary that states:

- what is fully complete;
- what was validated by linting and tests (name the commands and suites);
- what was fixed during the verification pass;
- remaining risks, assumptions, or follow-up items;
- any unfinished item outside the current prompt scope, slotted to the downstream prompt
  that owns it.

When the task is part of a remediation or prompt-pack series, also confirm that related
staged or sibling work leaves the next prompt a clean handoff (for example, no mixed
uncommitted changes in the same file that the next task will edit, and no unresolved
contract overlap).

## Prompt-authoring and post-task verification contract

Every prompt that can direct Python work must either cite this file directly in its
Codebase Anchors or Implementation Rules, or be unambiguously bound by a shared
prompt-pack contract that cites it. The shared contract must require the following in
acceptance evidence:

1. style-guide compliance was reviewed against the actual files changed;
2. package-root absolute imports, typing, Pydantic/secret handling, structured logging,
   resource/session ownership, SQLite/Redis authority, and failure boundaries were checked
   when relevant;
3. the Task completion verification gate above was followed, including requirement
   traceability and the final verification summary;
4. `poetry run mypy src/`, `poetry run black src/ --check`, and
   `poetry run ruff check src/` passed, or each non-run/skipped/pre-existing failure is
   reported with cause; and
5. spike code and artifacts, where applicable, remain in `playground/tests/` and
   `playground/out/` for machine-readable fixtures only; forensic artifact bundles are
   recorded in the task completion chat, not as markdown under `playground/out/`.
   Remediation prompt-pack files under `Resources/prompts/` must not require `.md`
   forensic deliverables on disk.

An individual prompt that sets a Python-specific implementation or verification rule must
cite this guide directly and may only add a stricter rule when it is supported by live task
evidence and does not conflict with the guide. A prompt must not impose a rule from an
external reference repository when it conflicts with this guide or the active DegenScope
codebase.

Prompt efficiency and implementation efficiency are separate. Authors may cite inherited
policy instead of repeating it, but they must not compact away task-specific production
requirements. For a material change, keep producer and consumer, lifecycle owner,
persistence/transaction, failure/retry/idempotency, boundedness/backpressure,
configuration/disablement, observability/security, replay/restart, verification, rollback,
and residual-ownership/traceability details explicit enough that the child is
decision-complete. **Remove duplicated inherited context, not production-contract flesh.**
See `Resources-tracked/prompts/prompt_structure.md` for the canonical no-flesh-loss rule.

Remediation and incident prompts that direct bounded production work should also include,
when scope warrants it:

- an **Investigation Findings Matrix** (finding id → evidence → artifact path → production
  implication) covering every finding id referenced in metadata;
- a **Spike Reference Matrix** mapping deliverables to spike modules and JSON artifacts;
- a **Mandatory Claim Verification Gate** requiring the implementer to confirm module
  names, config keys, gate order, and artifact paths against live code before editing
  `src/`;
- a **traceability map** from each finding id to tests or acceptance proof.

Prompt authors must grep-verify artifact keys and read hot-path modules same-day; stale
spike JSON does not override an updated behavior contract without re-running the spike.

### Prompt-pack quality gate

Do not accept a prompt pack because the expected files exist, the overview is detailed,
or each child contains a single pattern reference. Every child prompt must be
self-contained for its owned slice and explicitly cover metadata and dependencies,
objective and context, findings with evidence status, exact codebase anchors, scope and
non-goals, typed behavior and state contracts, errors/retries/idempotency/queues and
lifecycle ownership, configuration and disablement, persistence/provenance/retention,
telemetry/logging/health, focused and replay tests, machine-readable evidence,
acceptance/rollback/stop conditions, requirement traceability, and the final Mandatory
Claim Verification Gate. Every proposed change must have its own exact
`**Pattern reference:**` naming a repository path plus symbol, schema, configuration,
event, or commit and explaining the behavior being reused or deliberately not reused.

The author must run structural, anchor, placeholder, dependency, and consistency checks
over every child prompt and manually inspect the resulting diff. A child that merely
says to inspect the codebase, add tests, wire telemetry, or follow existing patterns is
incomplete. A pack remains incomplete while any owned capability, downstream consumer,
rollback path, kill switch, or evidence requirement is only implied or assigned to an
unnamed later agent.

Line/token efficiency never overrides this depth gate. A child may be shorter because it
references inherited repository policy once, but it may not be shorter because task-specific
behavior, ownership, failure/recovery, persistence, replay, verification, or rollback was
removed. Minimal specification means no duplicated boilerplate; it does **not** mean an
underspecified implementation contract.

## Reference-only material intentionally not adopted

`External_Projects_to_Reference/pumpfun-bonkfun-bot-main/.cursor/rules/` is a
`reference pattern`, not a DegenScope architecture authority. Its generic formatting,
typing, explicit error handling, configuration validation, and resource-cleanup ideas
are compatible where live evidence supports them. Its package tree, platform factory
layout, `uv` commands, logging wrapper, learning-example location, and aggressive
trading modes are not DegenScope rules.

`0x00SAM/Twitter-Fetcher:python-Data_layer/python-style.md` is now an inspected
`reference pattern`. Its strict typing, Pydantic v2, thin-route, explicit lifecycle,
structured logging, low-cardinality metrics, failure-audit, and SQLite/Redis discipline
informed only the matching DegenScope rules above. Its `src.*` import namespace, package
layout, test location, Redis-required production posture, billing/customer semantics,
exact connection/timeouts, and command variants are not DegenScope rules.

TwitterFetcher's `sqlite_startup_lock.py`, `customer_runtime_store.py`, and
`sqlite_maintenance.py` provide reference evidence for exclusive maintenance coordination,
versioned Redis mirrors, atomic coordination, and WAL-aware maintenance. They are not
DegenScope runtime dependencies. A DegenScope-specific spike and prompt acceptance gate
are required before any corresponding production mechanism is added.