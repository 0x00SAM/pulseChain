---
name: degenscope-agent-policy
description: Governing skill-selection, runtime-closure, evidence, and agent-efficiency policy for DegenScope-V2-Production.
---

# DegenScope Agent Policy

This is the repository's detailed skill-selection policy. The short, always-on rules are duplicated in `AGENTS.md`, `CLAUDE.md`, and `.cursor/rules/project-rules-and-memories.md`; the machine-readable classifications live in `skill-policy.json`. This file resolves how optional/generic skills fit DegenScope's own production contract.

## Authority and selection

Apply instructions in this order:

1. User instructions for the current task.
2. `AGENTS.md`, `CLAUDE.md`, and `.cursor/rules/project-rules-and-memories.md`.
3. The applicable task, prompt pack, TDD, accepted evidence, and live-code/config/schema contract.
4. This policy and the selected skill's instructions.
5. Generic workflow defaults from unrelated skills or optional tooling.

Use the smallest skill set that completely covers the task. A skill is not enabled merely because it is installed or because its description broadly matches. Before invoking a conditional skill, identify its registry trigger and the concrete reason that trigger exists in the current task. If a generic skill conflicts with repository authority, skip the conflicting behavior rather than weakening DegenScope to accommodate the skill.

The registry governs agent selection; it does not remove platform-level skills from the available inventory. Always-on safety, lifecycle, persistence, evidence, no-broadcast, and completion rules stay authoritative even if the matching repository skill is unavailable locally.

## Runtime-closure-first production policy

Production implementation and remediation are runtime-closure-first. Inspect live code, configuration, schemas, history, logs, and accepted artifacts; implement the complete owned producer-to-consumer path; then independently re-inspect its lifecycle, persistence, restart/recovery/replay, disablement, observability, safety, and typed downstream contract.

Do not run, create, modify, or use tests as baseline completion evidence before that runtime-closure gate. There is no red-first regression-reproduction exception for production work. Existing tests may be inspected or run diagnostically only after closure when they are being used to verify the implemented contract, not to manufacture a prerequisite failure.

After runtime closure, inspect the nearest existing tests, add or extend only the smallest assertions required for genuinely changed behavior, run focused tests, and then run the required broader/source-quality gates. Placeholder tests, speculative test scaffolding, and tests written merely to satisfy a generic skill or expected-file list are prohibited.

## Efficiency policy: reduce waste, not contract coverage

`degenscope-agent-efficiency` is required when either of these trigger classes is materially present:

- **high-output discovery:** shell-heavy exploration, broad repository searches, large logs, history, or noisy test/build output where bounded retrieval or selective compression can reduce irrelevant context; or
- **settled implementation / authoring:** the behavior is sufficiently understood that the agent should minimize duplicate reads, speculative abstractions, unnecessary files/dependencies, or repeated inherited prompt prose while preserving the complete owned contract.

Efficiency is not synonymous with compression. First understand the task and its producer/consumer/lifecycle boundary, then choose the smallest safe retrieval and implementation path. Minimalism governs implementation size, not requirement coverage.

RTK and Ponytail are optional subordinate tools described in `Resources-tracked/agent-tooling.md`. They cannot override repository authority. Lossy/compressed output is Tier-A discovery only. Raw/native evidence is Tier-B authority for completeness/absence, exact diffs, security/secrets, schemas/migrations, provider contracts, configuration, replay/recovery, final verification, and completion claims. Any material observation discovered through Tier A must be promoted to the relevant native source before it changes code, configuration, safety, acceptance, or a recorded claim.

For prompt authoring, efficiency removes duplicated inherited policy; it does not remove task-specific producer/consumer, lifecycle, persistence, failure/retry/idempotency, boundedness/backpressure, configuration/disablement, observability, security, replay/restart, verification, rollback, or traceability detail. A shorter child prompt that makes the implementer guess is a regression, not an optimization.

## Completion and remediation policy

The post-task verifier is a repair loop, not a downstream triage report. `FAIL` keeps the current task and current agent active: fix every code-verifiable current-slice or shared-contract gap, rerun the relevant checks, and repeat until `PASS` or an allowed `CONDITIONAL_PASS`. A residual cannot be assigned back to the current prompt as though a third agent should complete it. A downstream owner is valid only for a later stage whose producer/consumer contract is already closed. Only a genuinely unresolved external/product decision may pause implementation, and it must have a safe fallback, impact, and named owner.

Spikes answer unresolved material evidence questions and are not tests. Do not create a spike or probe to rediscover settled behavior or to manufacture a failure. If accepted evidence already settles the contract, consume it and proceed; if a material unknown remains, probe it within the repository's bounded evidence rules.

## Repository-specific restrictions

- Work in the main checkout by default; use a worktree only after explicit user authorization.
- Do not use a skill or optimizer to bypass evidence, ownership, credential, persistence, lifecycle, no-capital/no-broadcast, or completion gates.
- For docs-only or policy-only changes, do not create production tests. Verify the policy artifacts, semantic invariants, authoritative wording, and exact diff boundary instead.
- Keep `AGENTS.md` and `CLAUDE.md` byte-identical.
- Do not install transparent/global RTK command rewriting or trust project-local lossy filters as authority.
- Ponytail's default DegenScope mode remains `off`; `lite` may be used deliberately when compatible, while `full`/`ultra` are never repository defaults.

## Evidence and final verification

Compressed observation may open a question; raw evidence closes it. Before claiming completion, use raw/native commands for the final diff/path boundary and every material evidence category where exactness or completeness matters. If a command or gate cannot be run, report that fact and its reason rather than treating omission as success.

Policy-only changes should verify at minimum:

- registry JSON validity and exact expected skill inventory;
- TDD and worktree invariants;
- both efficiency trigger classes;
- Tier-A to Tier-B promotion wording and raw/native final evidence;
- RTK/Ponytail subordination and default boundaries;
- `AGENTS.md` / `CLAUDE.md` byte identity;
- runbook/prompt-standard integration; and
- exact changed-path scope.

## Registry maintenance

When adding or changing a skill classification, update `skill-policy.json` and run `scripts/check_agent_skill_policy.sh`. Do not silently add a new status or broaden/narrow a trigger without updating both the human and machine-readable policy. The validator is a semantic guardrail, not a substitute for reviewing the actual wording and diff.
