---
trigger: always_on
---

# Project Rules & Memories (DegenScope V2)

## Purpose & authority

This file is the **always-on workspace memory** for Cursor / Claude / Codex agents.
It sits between the Python style baseline and the live codebase:

- `AGENTS.md` is also an always-on repository instruction. Agents must load and apply
  it for every task, including documentation, prompt authoring, spikes, reviews, and
  verification; this file does not replace or weaken it.

- **Skill governance:** Load `.agents/skills/degenscope-policy/SKILL.md` and its
  `skill-policy.json` registry when available. User instructions and the repository's
  bounded task/prompt contracts take precedence over generic workflow skills. Do not
  invoke a generic skill merely because its description matches when its workflow
  conflicts with this repository's contract. Production implementation and remediation
  are runtime-closure-first: do not run, create, or modify tests, or use test results as
  baseline completion evidence, until the owned producer, consumer, lifecycle,
  persistence, restart/recovery/replay, disable, health/telemetry, safety, and typed
  downstream path has been implemented and independently re-inspected. Only then inspect
  and minimally extend existing tests and run them as the final verification layer.
  Red-first regression reproduction, test scaffolding, and generic test-first/TDD are
  disabled for production work.

- **Agent efficiency:** Load `degenscope-agent-efficiency` when either (a) shell/log/build
  output is large enough that bounded retrieval or selective compression materially reduces
  noise, or (b) the implementation/prompt contract is settled enough that duplicate reads,
  speculative abstractions, unnecessary files/dependencies, or repeated inherited prose can
  be removed safely. First understand the complete producer/consumer/lifecycle boundary;
  only then optimize. **Minimalism governs implementation size, not requirement coverage.**
  Use `search -> identify target -> bounded read -> follow producer/consumer -> expand only
  when necessary`; read the whole hot-path module when ordering/early returns matter.
  Tier-A lossy/compressed output is discovery only. Tier-B raw/native evidence is required
  for exhaustive reference/absence claims, exact diffs, security/secrets, schemas/migrations,
  provider/config contracts, replay/recovery, final gates, and completion claims. Material
  Tier-A discoveries must be reopened in their native source before changing code, config,
  safety, acceptance, prompts, or discrepancy decisions. RTK/Ponytail are optional and
  subordinate; no transparent RTK rewrite, Ponytail defaults off, and neither may reduce
  prompt-pack depth or any runtime/evidence/no-broadcast boundary. See
  `Resources-tracked/agent-tooling.md`.

- **Verifier remediation loop:** `call_graph/prompts/post_task_review_and_verification.md`
  is an implementation repair loop. `FAIL` keeps the current task/agent active; fix
  code-verifiable current-slice and shared-contract gaps and rerun the checks until
  `PASS` or an allowed `CONDITIONAL_PASS`. Never assign a current-task residual to the
  current prompt as if a third agent should finish it. Downstream ownership is valid
  only after the current producer/consumer/lifecycle/persistence contract is closed;
  only a genuine unresolved external/product decision may pause work, with fallback,
  impact, and named owner.

- **Style, typing, secrets, logging, ownership, workflow gates** — authoritative in
  `AGENTS.md` / `CLAUDE.md` (identical)
- **Supplementary architecture, gate order, config reference, incident invariants** —
  `docs/knowledge-base/` (14 tracked modular files, index `README.md`, quickstart `00-overview.md`)
- **Chain model (live config, not a single-chain project):** the code supports
  multi-chain ScopeDex discovery, but active chains and presets are determined only by
  `config/scopedex/presets.yaml` and startup registration. The current
  production-integrity runtime is Solana-only for active ScopeDex/manual trading; BSC,
  TON, Base, and Ethereum must not ingest, schedule, consume budgets, or start disabled
  workers. Preserve the multi-chain launchpad/suffix architecture for later enablement;
  Bags and Pump lanes remain Solana-only and ScopeDex remains multi-chain in design.
  The separate Pons Robinhood lane is not implied by this ScopeDex operating scope.
- **Operational-state and ScopeDex tuning:** configured `Auto: live | Manual: live` is
  intentional, not an incident. ScopeDex HTTP budgets, worker counts, queues, and
  admission limits are capacity/rate controls allocated to enabled chains/presets and
  provider headroom, not arbitrary materiality gates. Reallocate capacity from disabled
  chains or broad disabled presets to active Solana routes only with bounded provider
  backoff/429/circuit safety, runtime evidence, and a discrepancy-log rollback path.
  External direct DEX trades are outside DegenScope’s local SQLite authority; do not
  infer a local bot sell or close a bot position from an external wallet action.
- **Tracked runbooks** — `Resources-tracked/` (deploy manual, prompt template, agent-tooling policy)
- **This file** — sequencing, Gordo invariants, bucket taxonomy, public endpoints, prompt authoring — distilled from `Resources/audits/gordo.md` + remediation pack

When they conflict: **live code/config wins for behavior**, `AGENTS.md/CLAUDE.md` wins for style/workflow — record discrepancy in chat and update the relevant KB file.

## Capability and credential discovery before blockers

Before declaring a credential, provider route, transport, or capability unavailable or
blocking, search the actual `.env` / `.env.*` files, config YAML, `load_config`,
environment interpolation and fallback code, existing sanitized probe artifacts,
HAR/browser captures, logs, and the live lifecycle owner. Never print or persist a
secret value; report presence and source category only. If a credential exists, run a
bounded read-only probe under `playground/tests/` and persist sanitized JSON/CSV
evidence under `playground/out/` only when the current task's materiality test shows
that the result can change an owned production contract. If accepted evidence already
settles the behavior, consume it without rerunning the probe. Do not probe merely
because a plan or TDD lists a capability as open.

Use precise states such as `implemented`, `live-verified`, `observed-unsupported`,
`auth/captcha-gated`, `not-yet-exercised`, `not-yet-subject-verified`, and
`disabled-by-policy`. For a known optional capability that is intentionally inactive
because it is not material to the current slice, use `experiment-gated` and record
`not-material-to-current-slice`; that state is not a blocker for polling, fallback
ingestion, telemetry, or alerting. A static/documented-host 404 is not sufficient to
write off a route until current frontend traffic and supplied HAR evidence are
inspected. Do not defer read-only route discovery, WSS handshake capture, polling
fallback, telemetry, or alerting merely because an optional realtime subject or account
mutation is not proven. Isolate operator authorization/captcha gates to the mutation
itself. HAR inspection may record only sanitized route/status/protocol/shape metadata;
never copy headers, cookies, query secrets, session identifiers, or raw frames.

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

## Knowledge base (tracked orientation)

Full deep orientation from live reads (2026-07-10) lives in `docs/knowledge-base/` — tracked, committed to `main`, survives deploys:

- `00-overview.md` — identity, layout, runtime single-process model, HTTP/event surface, gates
- `01-style-and-workflow.md` — style summary + spikes-first + completion gate pointers
- `02-contracts.md` — `TokenIdentity` + liquidity denylist, provider capability/budget, source taxonomy, entity graph, launchpad mint shape (suffix filtering)
- `03-persistence.md` — SQLite WAL authority, migrations, `PersistenceStore` API 5k LOC, Redis `claim_once()` fail-open, keys `ds2:*`
- `04-config-and-lifecycle.md` — loading `${VAR:default}`, overlay merge, Argus budgets 14+ rules `bucket_key`, all ScopeDex/social/trading keys, `LifecycleManager` LIFO SIGINT/SIGTERM
- `05-scopedex-pipeline.md` — **Gordo-critical** — presets, queue hot/cold dedupe TTL, worker startup/prefetch, discovery admission + suffix ingress, pre-enrich + cache + budget paths, gate order origin→lineage→venue→suffix→materiality→budget, buckets `missing_pair_details_launchpad_origin` (2,077) vs `blocked_dex_label` (2,784) vs `non_launchpad_lineage`
- `06-incidents-gordo.md` — buckets, public endpoints no-CF-prefetch, query discipline `"<CA>"` exact + `$Ticker min_faves:N`, latency split `source_received_at → alert_delivered_at`, do-not-reintroduce checklist
- `07-social-substrate.md` — inbound working set, ephemeral syndication, F1
  CA-exact, F2 + Role A, F3 armed watch, reverse-only Role B, local catalyst
  corroboration, social alert enqueue; operator-owned TwitterFetcher ingress
  (no intelligence monitor mutation); 16b author alpha + 17b operator curation
  export; Bags Social Lead profile enrichment is a separate preserved Twitter
  surface; no outbound search
- `08-alerting-catalyst.md` — router idempotency SHA256, product labels closed taxonomy `true_copycat_eligible` not age, Argus budget most-specific wins, catalyst early 2 confirm 5, copycat runner linkage, Bags `SOCIAL_LEAD_SIGNAL`
- `09-bags-pumpfun-geckoterminal.md` — WSS listeners `dbcij3...`, bridge bounded queue 0.25s, RPC rotation, Bags Social Lead Twitter profile path, PumpFun shadow flow never-invented, Gecko `geckoterminal_observed` traces-only unless consumer
- `10-trading-and-wallet.md` — coordinator `BLPOP` bypass, router Bags primary + Jupiter fallback, capital/tradeability/slippage adaptive, fortress/scalping/manual, wallet intel fresh-launch EVM 8 facts
- `11-web-and-observability.md` — FastAPI factory lifespan, thin routes, Telegram handlers, monitoring, risk metrics dual windowing
- `12-config-ref-and-spikes.md` — `config.yaml` ~1050-line map, bot overlays fortress/scalping/local, WARP sidecar, spike taxonomy ~120 files + wrapper `catalyst_search_lib.py`

Root pointer: `docs/README.md`. Tracked runbooks index: `Resources-tracked/README.md`.

## Local workspace layout

**Gitignored (local-only, not pushed to production repo):**

- `Resources/prompts/` — task prompts (Investigation Findings Matrix, Spike Reference Matrix, Mandatory Claim Verification Gate, traceability map) — canonical template `Resources-tracked/prompts/prompt_structure.md`
- `playground/tests/` — spike code for **remaining** open questions (provider shape, thresholds, query contracts, latency) when evidence-first review is insufficient — not a ritual before every `src/`/`config/` change (gitignored; do not treat “untracked spike” as a completeness failure)
- `playground/out/<spike_name>/` — machine-readable JSON/CSV artifacts only (forensic narrative in chat, not `.md` under `playground/out/`; gitignored)
- `tests/` — final contract assertions **after** `src/` implementation (local-only by policy, gitignored — not versioned with production deploy)
- `External_Projects_to_Reference/` — reference repos (`pumpfun-bonkfun-bot`, `Twitter-Fetcher`) — patterns only, not architecture authority
- `data/` `logs/` `.venv/` `.mypy_cache/` `__pycache__/` etc — see `.gitignore`

**Tracked (committed to `main`, survives deploys):**

- `src/degenscope_v2/` — production package (see `docs/knowledge-base/00-overview.md` layout)
- `config/` — runtime + deploy templates (`systemd/`, `nginx/`, `scopedex/`, `f2_market_context/`, `launchpads/`, `social/`, `content_exclusion/`, `intelligence/`)
- `bots/` — strategy overlays `fortress.yaml`, `scalping.yaml`, `local_product_gates.yaml` (wallet keys via `${*_PRIVATE_KEY}` interpolation)
- `docs/knowledge-base/` — modular KB, 14 files tracked (this directory)
- `Resources-tracked/` — deploy runbooks, `agent-tooling.md`, `prompts/prompt_structure.md`, `README.md` index + `docs/knowledge-base/` pointer
- `scripts/` — `deploy_development.sh`, `deploy_production.sh`, `setup_warp_sidecar.sh`, webhook setup scripts
- `supabase/` — optional schema migrations
- Root baselines — `AGENTS.md`, `CLAUDE.md` (identical Python style baseline), `.cursor/rules/` whitelisted via `.gitignore` exception `!.cursor/rules/**`, `.vscode/settings.json` / `mcp.json`

**Naming:** GitHub repo `DegenScope-V2-Production`, package namespace `degenscope_v2`, source layout `src/`. Never `src.degenscope_v2` imports. Use `DegenScope-V2-Production` for workspace/prompt pack/verification target.

## Workflow rules

- **Checkout/branch default:** Work directly on the repository's `main` checkout. Do not
  create or ask about a separate git worktree unless the user explicitly instructs
  otherwise.
- **Atomic changes**: one logical unit per commit/PR.
- **Spikes-before-production (authoritative)** — per `AGENTS.md` § Tests, spikes, and sign-off:
  - Spikes answer **material open questions**; they are **not** a ritual before every
    `src/`/`config/` edit, and an open question is not itself a probe instruction.
  - **Evidence-first:** live modules + soak/serve logs + discrepancy log + existing `playground/out/` artifacts + official docs / `External_Projects_to_Reference/` — if those already identify the issue and fix contract, proceed (still Mandatory Claim Verification Gate). Do **not** invent a new spike to re-prove settled evidence.
  - New spike only when a material assumption remains `unknown-needs-spike`, cannot be
    handled by an accepted safe fallback, and the result will change the owned contract
    or operation (provider shape, threshold, query contract, latency, outage semantics,
    account sets, etc.).
  - Spike location `playground/tests/` → artifact `playground/out/<name>/` JSON/CSV.
  - `tests/` proves the final production contract only **after** the complete owned
    runtime path lands and passes an independent source/config/schema wiring re-inspection.
  - Do **not** change `src/` or production `config/` for behavior that still depends on an unresolved assumption. If a spike contradicts plan, **update from artifact**.
  - Label unresolved `unknown-needs-spike` until answered (new spike **or** claim-verified docs/logs/existing artifacts).
  - If the materiality test fails, record `experiment-gated` /
    `not-material-to-current-slice` and proceed with the settled fallback. Do not create
    a worker, subscription, account mutation, or exploratory probe solely to close an
    open-question list.
  - Full contract `AGENTS.md` § Tests, spikes, and sign-off + `docs/knowledge-base/01-style-and-workflow.md`.
- **Efficiency inside that workflow:** use targeted retrieval before broad reads, then the
  smallest complete implementation after the contract is understood. Do not let RTK or any
  summary supply sole evidence for a material claim; reopen native evidence before changing
  behavior/config and use raw/native final diff, security, schema/provider, replay/recovery,
  and completion evidence. Ponytail guidance that conflicts with runtime closure is ignored.
- **Terminal integrity**: wait for commands to finish; do not assume background tasks succeeded.
- **Runtime-closure and final-gate order (always after code change):** first implement
  and independently re-inspect the complete owned runtime path. Do not run, create, or
  modify tests before that gate. Then inspect/minimally extend existing tests, run focused
  tests, and finish with the mandatory source gates:
  ```bash
  poetry run pytest tests/ -q        # relevant existing/required tests after closure
  poetry run mypy src/              # zero errors required before sign-off
  poetry run black src/ --check
  poetry run ruff check src/
  ```
  Record every skipped/pre-existing failure with cause — never call clean by omission.
- **Environment management**: always `poetry run` for tests, scripts, spikes (`poetry run python playground/tests/<spike>.py`). Ensures correct env/deps.
- **Task prompts**: use the accepted task or subsystem destination (the general default
  is `Resources/prompts/<descriptive>.md`; a subsystem may define a different tracked
  prompt-pack directory). Use `Resources-tracked/prompts/prompt_structure.md` where the
  prompt series adopts that template. Remediation prompts must include an Investigation
  Findings Matrix, Spike Reference Matrix, Mandatory Claim Verification Gate, and
  traceability map. A prompt pack is not complete merely because its expected files
  exist: every child must be self-contained, cover its owned behavior/configuration,
  persistence, lifecycle, telemetry, tests, evidence, rollback, and traceability, and
  include an exact per-change `**Pattern reference:**` to a path and symbol/schema/
  configuration/event/commit. Efficiency may remove duplicated inherited prose, but never
  task-specific producer/consumer/lifecycle/persistence/failure/replay/verification/rollback
  detail needed to make the child decision-complete.
- **Forensic artifact bundles** (failure taxonomy, policy decisions, redaction checks, backlog-health contracts, operator messaging samples) — in task completion **chat response**, **not** markdown under `playground/out/`. Only optional machine-readable JSON/CSV fixtures on disk when automation/tests require a file.
- **Resource/session ownership**: one owner for SQLite conn, Redis client, `httpx.AsyncClient`, WS, workers; construct at lifecycle boundary, inject, awaited `close/stop`; LIFO via `core/lifecycle.py LifecycleManager`; preserve `CancelledError`.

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

## Task completion verification

Before declaring a task complete, re-read its original prompt or prompt-pack contract,
inspect the actual diff, and verify the production capability through its real consumers.
Use the designated post-task review contract when one exists; otherwise perform an
independent requirement-to-implementation-to-evidence review. Tests, created files, or
an expected-file list alone do not prove end-to-end completion. Record newly discovered
gaps, ownership transfers, residual risk, skipped checks, and pre-existing failures
explicitly before handoff.

For efficiency-assisted work, inspect the exact changed-path/diff boundary with native Git
output and promote every material compressed/Tier-A discovery to the relevant native source
before sign-off. "Complete", "absent", "clean", "no other references", and equivalent
exhaustive claims require raw/native evidence.

## Configuration rules

- **No hardcoded secrets or values**: secrets `.env` via `python-dotenv`, non-secrets `config/config.yaml` + `bots/*.yaml` overlay deep merge, `${ENV_VAR}` / `${VAR:default}` interpolation via regex + tracked env-resolved paths for `redact_secrets()`.
- **No developer host absolute paths**: never commit `/home/<user>/...` or other laptop-local absolutes into `src/`, tracked `config/`, or JSON provenance. Production checkout is `/var/www/degenscope` (`Resources-tracked/deploy/Degenscope_Deploy_Manual.md`, `config/systemd/degenscope-api.service` `WorkingDirectory=`). Keep config/data defaults **repo-relative**; relative paths resolve via process working directory. Persist `source_path` / `source_ref` as repo-relative strings.
- Prefer `${ENV_VAR}` interpolation in YAML for endpoints/tokens.
- `SecretStr` + `get_secret_value()` at narrowest call site only — see `shared/constants.py SECRET_KEYS`.
- Config examples: `.env.development.example` includes WARP `SCOPEDEX_PREFETCH_PROXY_URL=` + `SCOPEDEX_IO_PROXY_URL=socks5://127.0.0.1:40000`, `.env.production.example` uniform `SCOPEDEX_PROXY_URL=socks5://127.0.0.1:40000`.
- Argus budgets in `config.yaml` `scopedex.argus_delivery.budgets` — wildcard `*` + per platform/chain/route_family/trigger — most-specific rule wins. See `docs/knowledge-base/04-config-and-lifecycle.md`.
- Tracked operator data under `config/` (examples: `config/content_exclusion/`, `config/intelligence/author_dossiers_sanitized.json`, `config/f2_market_context/`) deploys with the checkout; `Resources/audits/` remains local/gitignored audit scratch.

## Safety rules

- Trading disabled unless explicitly enabled: `trading.enabled` global + per-strategy `private_key` non-empty (`${FORTRESS_PRIVATE_KEY}` etc). Matrix `trading.coordinator.dry_run` (auto) vs `telegram.manual_trading.dry_run` (manual) independent — see README matrix + `docs/knowledge-base/12-config-ref-and-spikes.md`.
- No hidden execution path via intelligence/eligibility/capital policy — see `core/config.py` safety boundary.
- Never log secrets, private keys, auth headers, raw provider payloads, secret URLs — use `shared/logging_config.py` redaction + stable event names + low-cardinality `reason` codes.
- Module logging `structlog.get_logger(__name__)` only; `setup_logging()` owns processors; no new logging wrapper.
- `TOKEN_DECIMALS=9` not PumpFun 6 — see `shared/constants.py` + `SYSTEMIC_ADDRESSES` frozenset excluded from creator.
- `busy_timeout=5000` must stay — never copy TwitterFetcher longer timeout without soak.
- No raw copy live WAL DB as proof/backup — use online backup or quiesced checkpoint with WAL/SHM + integrity evidence.

## Recent production features (cross-ref to KB)

| Feature | Commit | Key files | KB |
| --- | --- | --- | --- |
| Social substrate fresh baseline | 2026-07-11 cleanup | Thin `substrate_service.py`; extracted `working_set_ingest.py`, `movement_reactions.py`, `social_alert_enqueue.py`; `stem_tokens.py` syntax owner; outbound search/leading/C1/v1/shadow/correlation retired | `07` |
| Mint suffix filtering | `3eacedc` `9be2d80` | `contracts/launchpad_mint_shape.py` `pump$ bags$ brrr$ bonk$ / 0x..4444$` + `evaluate_mint_suffix_ingress()` + cluster filter `filter_cluster_members_by_mint_suffix()` + 4 ingress lanes `scopedex_enqueue / enrich / snapshot / alert_enqueue / geckoterminal` | `05` + `02` + `12` |
| ScopeDex proxy WARP sidecar | `0310819` | `core/config.py` `resolved_prefetch_proxy_url()/io_proxy_url()` stripping `${...:}` placeholders, fallback uniform, `scripts/setup_warp_sidecar.sh`, `config/systemd/degenscope-warp.service` | `05` + `12` + `00` |
| Token symbol handling worker | `04e737e` | `scopedex/worker.py` | `05` |
| Author alpha snapshots (16b) | 2026-07-13 | `intelligence/author_alpha/` migration `043`; `author_alpha_enabled: true`; hot reads + recalc worker; `HIGH_ALPHA_AUTHOR_SIGNAL` still disabled until cutover | `07` + `04` |
| Author ingress rescope (17a/17b) | 2026-07-13 operator consensus | **No** intelligence TF monitor CRUD; ingress upstream curated + launchpad; denylist `blocked_authors.json`; 17b = audit export + Grok dossier ingest only | `07` + series `03_discrepancy_log` |

## Incident investigation & catalyst-wave lessons (Gordo 2026-07-07)

Canonical endpoint reference: `Resources/audits/gordo.md` PART 3 (spike-verified public lanes).
Implementation handoff: `Resources/prompts/production_integrity_remediation/15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md`.
Investigation plan: `.cursor/plans/gordo_catalyst_detection_ebc44a52.plan.md`.

### Sequencing

- **Evidence-first, then spike if needed**: prefer logs, SQLite, live modules, docs, refs, and **existing** `playground/out/` artifacts. Author a new read-only spike under `playground/out/<incident>/` only when the miss still hinges on an open question. Owner review gate mandatory when **new** spikes change the implementation contract.
- **Spikes ≠ tests**: spikes probe/pick defaults for unknowns (`playground/tests/` → `playground/out/`); `tests/` assert shipped code afterward. Never treat pytest as substitute for a missing evidence gate — and never treat “write a new spike” as a substitute for reading logs/docs that already settled the issue.
- **No guesswork in production**: if an assumption is still unanswered (lookback minutes, buy-metrics availability, syndication field contract, etc.), do not encode it in `src/` or config — label `unknown-needs-spike` and spike **or** claim-verify against settled docs/logs/existing artifacts.
- **Forensic narrative in chat**, not markdown under `playground/out/` (per `AGENTS.md`). Machine-readable JSON fixtures only when automation needs.
- **Task prompts are contracts**: include Investigation Findings Matrix (finding→evidence→artifact→implication), Spike Reference Matrix, Mandatory Claim Verification Gate, traceability map. Implementer must verify every architectural claim against live code (module names, config keys, gate order, artifact paths) before coding.

### ScopeDex gate-chain pitfalls (must not reintroduce)

- **Trace the full enrich pipeline**, not one gate. Origin skip (`missing_pair_details_launchpad_origin`) returns **before** lineage, venue, and `_record_enrichment`. Fixing origin alone is insufficient if `launchpad_member` lineage gate still NO_OPs Raydium/graduated OG (`non_launchpad_lineage`).
- **`_maybe_queue_og_pump` already exists** but only after enrich completes when `primary_alert_gate` fails with `primary_gate_stale_pair`. Origin-missing candidates never reach it — must handle in origin proof path before return.
- **Separate drop buckets**: `missing_pair_details_launchpad_origin` (2,077 incident day) and `blocked_dex_label` (2,784) are different gates — do not conflate fixes. One config change rarely fixes multiple buckets.
- **Auxiliary feeds are not alerts**: GeckoTerminal
  `geckoterminal_observed` and other aux traces need an explicit consumer.
  **Do not add write-only producers.** The write-only social search and
  launchpad-correlation paths were deleted in the fresh baseline.
- **Origin routed sentinel**: `origin_routed_to_og_lane` → `_maybe_queue_og_pump()` direct must account for `_origin_routed_candidate_keys` + lineage bypass metric `lineage_bypassed_for_og_route`.

### Data-lane assumptions to verify live

| Assumption | Reality (Gordo spike-proven) | KB |
|---|---|---|
| DexScreener REST OHLC works | **403** — use WS `priceChange` (`scopedex/client.py`) + GeckoTerminal OHLCV `geckoterminal/models.py` | `05` + `09` |
| Oldest same-ticker token = OG | **False positive** — OG = oldest among tokens **moving now** (age + m5/h1) via `catalyst/cluster_evaluator.py select_og_member()` | `08` + `06` |
| ≥100%/5m gain gate catches winners | Top winner only **+48.9%** in first 5m — **cluster count** is primary trigger (≥2 similar-ticker in 5m) | `08` + `06` |
| Catalyst social evidence requires outbound search | **False in the fresh baseline** — corroboration uses local working-set evidence plus optional syndication anchor | `07` + `08` |
| Systemic address is creator | Check `shared/constants.py SYSTEMIC_ADDRESSES` frozenset — System Program 111.., Token programs, SysvarRent, ComputeBudget, BAGS authority, DBC program — exclude from creator | `09` + `03` |

### Bucket taxonomy (closed sets — distinct fixes)

| Reason code | Layer | Meaning | Action |
|---|---|---|---|
| `missing_pair_details_launchpad_origin` | Origin pair-details | Catch-all preset lacks launchpad IDs and `io.dexscreener.com` pair-details missing | Fetch pair-details, else route to OG or skip |
| `origin_routed_to_og_lane` | Origin routing sentinel | Routed to OG pump attempt, not dropped | Triggers `_maybe_queue_og_pump()` |
| `non_launchpad_lineage` | Lineage gate `passes_launchpad_member_gate()` | Not `verified_on_curve / graduated / origin_lineage` | Check registry + discovery context + http proof |
| `blocked_dex_id` | Venue set | Exact dex id in `blocked_dex_ids` frozenset | Remove or add proof |
| `blocked_dex_label` | Venue label rule `dex + labels set` | Dex + label intersection (e.g. meteora `dyn/dyn2/dbc/dlmm`) `blocked_dex_label_rules` | Add `proof_backed_launchpad_ids` bypass or adjust rule |
| `meteora_missing_launchpad_proof` | Venue meteora special | Meteora without `proof_backed_launchpad_ids` | Require launchpad proof suffix-venue aligned |
| `primary_gate_missing_m5 / flat_m5 / missing_pair_age / stale_pair` | Materiality primary | m5 absent/low, `pairCreatedAt` absent, age >168h (7 days) | Stale → OG attempt |
| `graduated_discovery_missing_pair_age / stale_pool` | Graduated lane | Pair age absent / >15m post-grad | Missing proof gate |
| `wildcard_chain / pool_key_not_mint / unsupported_chain / invalid_address / liquidity_or_quote_token / mint_suffix_mismatch / unrecognized` | Pre-enrich | Canonical parse + liquidity denylist + suffix filtering `contracts/launchpad_mint_shape.py` | Fix ingress + `TokenIdentity` |
| `rate_limited / cooldown / budget_exhausted` | Budget admission + Argus | Provider registry + `argus_delivery` `count_alert_queued_since()` per `bucket_key` | Adjust budget `cap_per_window` or backoff |

See `docs/knowledge-base/05-scopedex-pipeline.md` § Skip reasons + `06-incidents-gordo.md` do-not-reintroduce.

### Public endpoints (no Cloudflare prefetch — PART 3 proven)

| Endpoint | Wraps | Notes |
|---|---|---|
| DexScreener search `GET https://api.dexscreener.com/latest/dex/search/?q=<query>` | `catalyst/cluster_enumerator.py` + spike wrapper `playground/tests/catalyst_search_lib.py` | Internal `dexscreener.com` prefetch + `io.dexscreener.com` WS + pair-details may need WARP sidecar — public `api.dexscreener.com` stays direct |
| GeckoTerminal search `GET https://api.geckoterminal.com/api/v2/search/pools?query=<query>&network=<net>` | `geckoterminal/client.py` rate 30 RPM | OHLCV fallback for DexScreener 403 |
| Tweet syndication `GET https://cdn.syndication.twimg.com/tweet-result?id=<id>&token=0` | `social/tweet_syndication_client.py` UA Chrome 130, cooldown | Auth-free, different JSON shape than TwitterFetcher — re-fetches full text when `text_complete=False` |
| Bags API `GET https://api2.bags.fm/api/v1/token-launch/creator/v3?tokenMint={mint}` | `bags/api_client.py` Bearer-first + indexing budget 60s 404/400 retryable | Jupiter backfill `datapi.jup.ag/v1/assets/search` |
| Solana RPC Helius multi-account rotation | `monitoring/rpc_client.py` `SolanaRPCClient` concurrency 10 | `get_transaction` base64 `maxSupportedTransactionVersion 0`, commitment fallback processed→confirmed |
| Jupiter quote/swap | `trading/jupiter_client.py` + `bags_dbc_trader.py` `/api/v1/trade/quote` + `/swap` | LUT-aware reconstruction, priority fees, `TransactionOptimizer` |

**Internal lanes requiring WARP when on Contabo:**
- `dexscreener.com` browser prefetch, `io.dexscreener.com` WS discovery + pair-details
- Env vars `SCOPEDEX_PROXY_URL` uniform fallback, `SCOPEDEX_PREFETCH_PROXY_URL` browser prefetch only, `SCOPEDEX_IO_PROXY_URL` WS+pair-details — see `docs/knowledge-base/12-config-ref-and-spikes.md` WARP section + `.env.production.example`

### Twitter / social architecture

- **Fresh baseline:** TwitterFetcher is inbound-only for tweet content. The
  outbound search worker, query planners, queue tables, leading indicator,
  Role C1, v1 market-intelligence gate, shadow Groq, and launchpad correlation
  are deleted, not parked for later.
- **Forward paths:** F1 CA exact, F2 + Role A before pair resolution, F3 armed
  watch, and reverse-only Role B. `forward_f2_min_pair_score=0.0`; raising it to
  80 requires soak replay evidence.
- **Catalyst corroboration:** read local evidence through
  `load_working_set_evidence()` and optionally hydrate a known CDN anchor.
- **Armed watch F3**: pre-mint stem registry 1h TTL `ArmedWatchTerm` keyed normalized stem `ArmedWatchRegistry` engagement gate `min_anchor_engagement` blocklist `btc,eth,sol` — fires once per (stem, mint) aggregates source tweet IDs.
- **Content exclusion** (recent `0d51c89`): keywords `scam, rug, gmgn, vote`, emojis `🔥🚨⛔⚠️`, phrases `scam alert, buy now, just voted` from `DEFAULT_CONTENT_EXCLUSION_*` in `social/content_exclusion.py` LRU 256 word-boundary regex NFKC casefold `BotClass hype_template/vote_spam/scam_scanner/keyword/none` lane gating `launchpad_webhook` + `search_evidence` flags `content_exclusion_enabled / apply_to_* / skip_working_set_ingest` — prevents working set + dedupe pollution.
- **Corroboration gate:** market cluster materiality first, then local
  working-set evidence (high-engagement tweet or K tweets), with optional
  syndication hydration for a known anchor.
- **Syndication CDN**: auth-free `cdn.syndication.twimg.com/tweet-result?id={id}&token=0` — different shape than TwitterFetcher, used to re-fetch full text when truncated + for catalyst cluster tweet join.

### Twitter monitor ingress & author alpha (do not duplicate)

| Concern | Owner | DegenScope |
| --- | --- | --- |
| User-tweet monitors (~1.3k handles) | Operator-curated list on TwitterFetcher; audit mirror `Resources/audits/accounts.txt` | Passive webhook consumer only |
| Launchpad/search discovery | TwitterFetcher shared launchpad monitors | Webhook consumer; occasional finds → operator adds to curated list |
| Trade social-lead watch | Bags → `TwitterMonitorManager` / `twitter_monitors` | Create/delete on trade lifecycle only |
| Author block/deny | `config/content_exclusion/blocked_authors.json` → `ContentExclusionEngine` | Ingest/interpretation exclusion — **no** TF demotion API from intelligence |
| Author credibility on decisions | 16b `AuthorAlphaService` / `intelligence_author_alpha_snapshots` | Hot-path reads; `HIGH_ALPHA_AUTHOR_SIGNAL` cutover in prompt `20` only |
| Curation changes | Operator audit on TwitterFetcher side | 17b exports + Grok dossier ingest — **not** `POST`/`PATCH`/`DELETE` monitors |

**Forbidden duplicate work (2026-07-13):** SQLite desired-state subscription table, `IntelligenceSubscriptionReconciliationWorker`, intelligence-side monitor mutation, budget/max-monitor gates. Spike `17a` consolidates repo evidence; implement `17b` operator integration only. See `docs/knowledge-base/07-social-substrate.md` § Twitter monitor ingress + Event Intelligence author surfaces; series discrepancy `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` §2026-07-13.

### Latency & product metrics

- **Enqueue→Telegram** can be fast (p50 ~6s) while **discovery→delivery** is slow (41% under 60s incident day; `PUMP_ATTENTION` p50 210s). Bottleneck upstream of `alert_router` — see `06-incidents-gordo.md`.
- **No discovery-anchored `latency_samples` today** for catalyst/OG — need `source_received_at → alert_delivered_at` (prompt 15 requirement) + `measurement_telemetry.py` `MeasurementTelemetrySink`.
- **Returns decay** is first-class metric: model upside lost per minute of delay when calibrating fast-path (viewer count ≥10) vs heavy analyzer blocking. Fast-path organic `local_first_meets_threshold()` / tiered viewer gate `attention_ignition` bypass must measure decay.
- Prefer discovery-anchored samples over enqueue-only proxies. Metrics via `shared/runtime_metrics.py` `observe/increment`, `scopedex_enrich_queue_lag_ms`, `scopedex_discovery_drop_total reason=admission_cap`, `scopedex_snapshot_cache_hit_total`.

### Threshold calibration discipline

- Primary early trigger: **≥2** similar-ticker launchpad tokens in rolling **5 min** (~1.2 min after catalyst tweet for Gordo) — cluster count primary, not gain.
- Optional gain corroboration: **~+40%** intra-5m or OG **≥20%** m5 — not ≥100%/5m as sole gate (top winner only +48.9% first 5m).
- CONFIRM tier: **≥5** tokens and/or stronger longer-horizon gain (sibling to `08d` meta-cluster, not replacement).
- Copycat meta: **runner linkage not age alone** — `evaluate_true_copycat_eligibility()` closed reasons `related_below_min|runner_missing|true_copycat_eligible` + `runner_key` persisted durable ledger — see `08-alerting-catalyst.md`. Age alone never qualifies (`11b` fix).
- Graduated discovery: `max_post_graduation_age_minutes 15m`, missing `pairCreatedAt` fail-closed `graduated_discovery_missing_pair_age` / `stale_pool`.
- Primary: `min_price_change_m5 5.0` + `max_pair_age_hours 168` (7 days) — missing → `primary_gate_missing_m5|pair_age` / flat → `flat_m5` / stale → `stale_pair` → triggers OG attempt.
- OG pump: `min_pair_age 168h`, `min_price_change 20`, `min_liquidity 1000`, `min_volume_m5 500`, `min_txns_m5_buys 5`, `max_sane 500%`, cooldown 300s — stricter m5 + liq/vol/buys.

### Prompt authoring & review practices

- **Finding coverage must match matrix** — list all finding ids, not subset.
- **Artifact paths must be exact** — e.g. `cluster.windows` in `incident_replay.json`, not assumed keys; note when JSON exports partial (`db_wave_traces` empty) vs audit doc.
- **Flag stale spike JSON** when script output diverges from behavior contract (e.g. `threshold_calibration.json` `recommendation.gain_filter` ≥100% superseded by `member_early_gains`).
- **Discrepancy log destination**: `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` for behavioral config changes with rollback path — see `10b`, `10h`.
- **Read whole files** on hot paths (`scopedex/worker.py` enrich cache-hit + HTTP paths, `social/substrate_service.py` `merge_upsert` + forward paths, `alerting/alert_router.py` etc) before writing implementation prompts — line-number anchors go stale quickly.
- **Distinguish sibling alert classes** from superseded patterns (`11*` decoupling series vs `08d` meta-cluster vs new catalyst-cluster vs `true_copycat`).
- **Verify module names/config keys/gate order/artifact paths against live code** before editing `src/` — use `docs/knowledge-base/` files + greps, not memory. Spike wrappers local-only `catalyst_search_lib.py` no-CF-prefetch — do not add Cloudflare bypass in prod path without spike proving need + WARP sidecar in `docs/knowledge-base/12-config-ref-and-spikes.md`.
- **No flesh loss from efficiency:** cite inherited `AGENTS.md`/shared evidence rules instead of recopying them, but keep each task's actual producer, consumer, lifecycle, persistence/transaction, failure/retry/idempotency, boundedness/backpressure, configuration/disablement, observability/security, replay/restart, verification, rollback, and residual-owner/traceability obligations explicit. A shorter prompt that requires the implementer to guess any of those is incomplete.

### Configuration rules (recap)

- No hardcoded values — secrets `.env`, non-secrets `config/config.yaml` + `bots/*.yaml`, `${ENV_VAR}` interpolation.
- `config.yaml` full map `docs/knowledge-base/12-config-ref-and-spikes.md`:
  global + ScopeDex/Argus budgets + fresh-baseline social substrate +
  wallet-intelligence eligibility + provider budgets + Solana rotation and
  protocol identifiers.

### Safety rules (recap)

- Trading disabled unless explicitly enabled (`trading.enabled` global + per-strategy `private_key` non-empty). Matrix `coordinator.dry_run` vs `manual_trading.dry_run` independent — see README.
- Never log secrets/private keys — `shared/constants.py SECRET_KEYS` suffix `_key` + `SECRET_KEYS` frozenset exact + estimated SOL value path.
- Scoring tiers live in `core/models.py SocialTier NONE=0 MICRO 1k-4.9k SMALL 5k-9.9k MEDIUM 10k-99.9k LARGE 100k-999.9k MAJOR 1M-9.9M MEGA 10M+` — README previously listed stale `S/A/B/C`, now corrected to `micro/small/medium/large/major/mega`.
