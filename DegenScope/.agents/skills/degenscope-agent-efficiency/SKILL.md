---
name: degenscope-agent-efficiency
description: Use for DegenScope work where context, tool output, or implementation scope can be reduced without reducing production-contract coverage, evidence quality, or safety.
---

# DegenScope Agent Efficiency

This skill is an execution-efficiency layer for `DegenScope-V2-Production`. It is subordinate to the current user instruction, `AGENTS.md` / `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`, the active task or prompt-pack contract, and `.agents/skills/degenscope-policy/SKILL.md`. It exists to remove wasted context and unnecessary work, not to make requirements smaller.

## Core invariant

**Minimalism governs implementation size, not requirement coverage.**

A smaller diff is better only when it leaves the full owned contract intact. Never trade away producer/consumer closure, lifecycle ownership, persistence or transaction boundaries, restart/recovery/replay, retries and idempotency, queue boundedness/backpressure, configuration and kill switches, observability, redaction/security, typed downstream contracts, rollback, or no-capital/no-broadcast boundaries merely to save tokens or lines of code.

For prompt authoring, apply the same distinction: remove duplicated inherited policy, not task-specific production-contract flesh.

## 1. Understand before optimizing

Do not begin by compressing the problem. First establish enough of the live contract to know what can safely be reduced.

1. Read the active task/prompt and identify its explicit acceptance criteria, safety boundary, deliverables, and named evidence.
2. Trace the owned producer-to-consumer path in live code/config/schema rather than relying on filenames or a prompt summary.
3. Identify lifecycle, persistence, replay/recovery, disablement, telemetry, and downstream seams touched by the work.
4. Separate settled facts from material unknowns. Use existing accepted artifacts before creating new probes.
5. Only then choose the smallest retrieval, implementation, and verification path that still closes the contract.

If a boundary is not understood, reduce breadth by targeting the unknown; do not reduce depth by assuming it away.

## 2. Retrieval ladder

Use progressively broader reads instead of dumping the repository into context:

1. search for the exact symbol, config key, schema, event, finding id, or error;
2. read the containing function/class/section plus immediate callers and consumers;
3. trace lifecycle and persistence ownership when the change crosses them;
4. expand to the whole hot-path module when ordering or early returns matter;
5. broaden repository-wide only when reference completeness, absence, or cross-cutting consistency is material.

The default pattern is:

`search -> identify target -> bounded read -> follow producer/consumer -> expand only when necessary`

Do not repeatedly reread already-settled large files. Record precise anchors and return to them.

## 3. Minimal implementation ladder

Use this ladder only after the complete owned behavior is understood:

1. Confirm whether the requested behavior already exists but is unreachable, disabled, stale, or misconfigured.
2. Reuse an existing DegenScope helper, type, service, store method, lifecycle owner, or pattern.
3. Prefer the Python standard library or native platform capability where it fully satisfies the contract.
4. Prefer an already-approved dependency over adding another one.
5. Avoid speculative abstractions, duplicated wrappers, scaffolding, unrelated refactors, and configuration for values that do not vary.
6. Touch the fewest files consistent with producer/consumer/lifecycle closure.
7. Delete or simplify redundant code when doing so preserves all required behavior and evidence.
8. Implement the smallest change that fully satisfies the task, then verify the whole owned path rather than only the edited lines.

A one-line change is not automatically efficient if it leaves an unreachable consumer or an unowned failure path. A larger change is not automatically wasteful if the lifecycle or persistence boundary genuinely requires it.

## 4. Evidence tiers

### Tier A — discovery / orientation

Lossy or summarized output may be used to find where to look next when correctness does not depend on completeness or exact representation. Examples include:

- directory orientation and broad file discovery;
- preliminary symbol searches;
- noisy log orientation before isolating a time window or event id;
- git-history orientation before opening the exact commit/diff;
- high-volume build/test output when only locating the first relevant failure.

RTK may assist here when it is explicitly invoked and its transformation is understood.

### Tier B — authoritative closure evidence

Use raw/native output whenever correctness depends on completeness, absence, exactness, ordering, or untransformed payload shape. Tier B includes:

- exhaustive reference searches and absence claims;
- security, secret, credential, permission, and redaction review;
- exact git diffs, changed-path boundaries, commit/ref verification;
- schemas, migrations, SQL, durable-state contracts, and transaction boundaries;
- provider/API payloads, protocol contracts, config values, and environment interpolation;
- lifecycle, restart, recovery, replay, retry, idempotency, queue/backpressure, and kill-switch verification;
- final focused tests, mypy/Black/Ruff gates, and completion claims;
- any evidence promoted into a prompt, TDD, discrepancy decision, runbook, or production default.

**Compressed observation may open a question; raw evidence closes it.**

### Promotion rule

If Tier-A output reveals something that will materially change implementation, configuration, safety, acceptance, or a recorded claim, reopen the relevant native source before acting on it. Never cite a lossy summary as the sole authority for a material decision.

## 5. RTK contract

RTK is an optional shell-output compressor, not a repository authority.

Use it selectively for high-volume discovery where losing non-matching detail is acceptable. Keep the native command available and rerun it without RTK for Tier-B evidence. Do not:

- install transparent/global command rewriting for DegenScope;
- trust a project-local RTK filter merely because it exists;
- use compressed output as sole proof that a reference, secret, migration, config key, failure, or changed path is absent;
- use transformed test/lint output as the sole final gate when exact failures/warnings matter;
- let token savings change the requested scope or evidence standard.

Security-sensitive RTK upgrades require renewed source/release review; a previously reviewed version does not automatically bless the next version.

## 6. Ponytail contract

Ponytail is an optional subordinate Codex workflow aid. Repository rules remain authoritative.

- Default mode for DegenScope is `off`.
- `lite` may be enabled deliberately for a bounded task when its guidance does not conflict with DegenScope.
- Do not make `full` or `ultra` the repository default.
- Ignore or override generic Ponytail guidance that would impose red-first/TDD before DegenScope runtime closure, create speculative abstractions, broaden scope, reduce required prompt detail, or weaken verification.
- Ponytail does not authorize shell commands, file mutations, dependency additions, credentials access, capital execution, broadcasting, or external side effects beyond the permissions already granted to the agent.

Treat every Ponytail update as a new supply-chain review event.

## 7. High-risk / no-compression gates

Default directly to Tier-B raw evidence for:

- trading/capital/broadcast paths and no-broadcast controls;
- migrations, schema changes, SQLite authority, Redis coordination, and replay/recovery;
- secrets, authentication, provider credentials, permissions, and redaction;
- provider contract changes and live payload shape claims;
- destructive operations, rollback, deploy, incident remediation, and production state;
- final verification and any statement that work is complete, clean, exhaustive, or absent.

Efficiency is subordinate to safety and reproducibility at these boundaries.

## 8. Prompt-authoring efficiency without flesh loss

Prompt efficiency means eliminating repetition that the child can retrieve from an authoritative path. It does **not** mean shrinking the production contract.

For every material prompt-pack change, retain the task-specific producer, consumer, lifecycle, persistence/transaction, failure/retry/idempotency, boundedness/backpressure, configuration/disablement, observability, security, replay/restart, verification, rollback, and residual-ownership details that make the child decision-complete.

Prefer exact path + symbol/schema/event/config anchors over pasted source. Inherited repository rules may be cited once; task-specific deltas must remain explicit. If removing text makes the child depend on an agent guessing a behavior, owner, failure mode, or verification requirement, the edit is not an efficiency improvement.

## 9. Completion check

Before declaring an efficiency-assisted task complete:

- re-read the original task and confirm no requirement was optimized away;
- inspect the exact diff/path boundary with native Git output;
- verify that every material Tier-A discovery used for a decision was promoted to Tier-B evidence;
- verify lifecycle, persistence, recovery/replay, disablement, safety, and downstream closure when relevant;
- run the task-required native verification gates and report anything not run;
- confirm RTK/Ponytail affected only observation/workflow efficiency, not the production or evidence contract.

The desired outcome is **less duplicated context, fewer unnecessary changes, and the same or stronger verified closure**.
