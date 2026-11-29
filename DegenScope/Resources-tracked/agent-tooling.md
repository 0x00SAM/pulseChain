# DegenScope Agent Tooling

This runbook records the reviewed **local agent-efficiency layer** for `DegenScope-V2-Production`. It is deliberately separate from production runtime policy: none of these tools changes application code, trading behavior, persistence authority, provider contracts, capital controls, or the repository's evidence/completion requirements.

Repository authority remains, in order: current user instruction; `AGENTS.md` / `CLAUDE.md`; `.cursor/rules/project-rules-and-memories.md`; the active task/TDD/prompt-pack and live code/config/schema; `.agents/skills/degenscope-policy/SKILL.md`; then optional tooling guidance here.

## Reviewed baseline and provenance

| Component | Reviewed state | Provenance / verification |
| --- | --- | --- |
| Codex CLI | `0.144.0` at the time of the original tooling review | Local executable; verify the current session with `codex --version` before diagnosing integration behavior |
| Node | `22.21.1` at the time of review | Local executable; verify with `node --version` |
| RTK | `0.46.0` | `rtk-ai/rtk` tag `v0.46.0`; reviewed release asset SHA-256 `79aa5b89c69566bbfeceb66c8a27cfbe52237fc7ee3e683115f43745a3262d21` |
| Ponytail | `4.9.0` | `DietrichGebert/ponytail` commit `0a4dd63ad4541f4f655c4108a295916f3c1d8fda`; local marketplace should remain pinned to that commit until renewed review |
| ChatGPT Linux desktop | Official public preview exists | OpenAI release notes dated 2026-08-14 list Linux public preview for Ubuntu 24.04/26.04 LTS, Debian 13, Fedora 43/44. Installation is optional and must use a current official OpenAI download/support route; do not substitute an unofficial package merely to satisfy this runbook. |

Version rows document the reviewed baseline, not an instruction to downgrade a newer trusted local version. When provenance changes, repeat the review below before making the new version the DegenScope baseline.

## Evidence model: what optimization may and may not touch

The canonical rule lives in `.agents/skills/degenscope-agent-efficiency/SKILL.md`:

- **Tier A — discovery/orientation:** lossy summaries can help find the exact source, log window, symbol, commit, or failure that needs inspection.
- **Tier B — authoritative closure:** raw/native output is required wherever correctness depends on completeness, absence, exact representation, ordering, or untransformed payload shape.

Tier B includes exhaustive reference/absence searches; security/secrets/permissions; exact diffs and changed-path boundaries; schemas/migrations/SQL; provider payloads and configuration; lifecycle/restart/replay/retry/idempotency; final tests/source gates; and completion claims.

**Compressed observation may open a question; raw evidence closes it.** If a Tier-A discovery will materially affect code, config, safety, acceptance, a prompt/TDD, or a discrepancy decision, reopen the native source before acting.

## RTK operating contract

RTK is installed at `~/.local/bin/rtk` in the reviewed local setup and remains an **explicit, selective shell-output compressor**.

Good uses include broad file/search orientation, noisy history/log exploration, or locating the first relevant failure in high-volume command output when omitted detail cannot affect the immediate decision.

Do **not**:

- run `rtk init --codex` or install transparent/global command rewriting for DegenScope;
- trust a project-local `.rtk/filters.toml` merely because it is present;
- use RTK as the sole evidence for an exhaustive search, absence claim, exact diff, schema/migration review, secrets/security review, provider contract, config value, replay/recovery behavior, or final verification;
- infer that a command succeeded cleanly because a compressor did not surface a warning/failure;
- let RTK transform the only retained copy of a payload/log needed for incident or forensic evidence.

Telemetry should remain disabled through RTK's consent state; `RTK_TELEMETRY_DISABLED=1` is the hard-stop override when a shell/session needs an explicit guard. Verify current telemetry behavior after upgrades instead of assuming the prior version's implementation.

Useful baseline checks:

```bash
command -v rtk
rtk --version
rtk gain
```

When a result becomes material, rerun the underlying native command and retain/inspect that output.

## Ponytail operating contract

Ponytail is installed through the reviewed local Codex marketplace `~/.codex/marketplaces/ponytail-v4-9-0`, whose manifest pins the source to the reviewed commit. The local default is `off`.

- Use `/ponytail lite` only when its guidance is useful for a bounded task and compatible with DegenScope.
- Return to `off` when the task does not benefit from it.
- Never make `full` or `ultra` the DegenScope default.
- Do not accept generic guidance that conflicts with runtime-closure-first implementation, main-checkout policy, prompt-pack depth, evidence promotion, lifecycle/persistence ownership, or no-capital/no-broadcast controls.
- Ponytail cannot approve shell commands, dependencies, destructive changes, credentials, external side effects, capital signing/broadcast, or scope expansion that the user/repository has not already authorized.

The point is to reduce speculative code and repeated effort after the contract is understood, not to let a generic optimizer redefine the contract.

## Codex / editor integration

The repository may point the editor at `${userHome}/.local/bin/codex` rather than a developer-specific absolute path. That setting is portability only; it does not install Codex, RTK, or Ponytail and does not guarantee a fresh host process has loaded newly installed plugins/hooks.

After changing host-level Codex plugins or hooks, start a fresh Codex session before evaluating whether the integration is active. Diagnose in this order:

1. `codex --version` and the executable resolved by the host/editor;
2. plugin marketplace registration and the pinned Ponytail source;
3. Ponytail default mode/config;
4. a fresh isolated session showing expected off → lite → off behavior;
5. only then repository-specific policy behavior.

Do not edit shell profiles or global command aliases merely to make the tooling appear integrated.

## ChatGPT Linux desktop

The previous statement that OpenAI offered no Linux desktop client is stale. OpenAI's 2026-08-14 release notes describe an official Linux public preview on Ubuntu 24.04/26.04 LTS, Debian 13, and Fedora 43/44.

This runbook does not require the desktop app. If installing it later, use the current official OpenAI download/support route, verify distro compatibility and package provenance at that time, and keep installation independent from the DegenScope repository. Do not add desktop binaries, credentials, user state, or installation artifacts to this repo.

## Supply-chain review before upgrades

A trusted version does not automatically trust the next version.

### RTK

Review the tagged installer, release asset/checksum, Cargo metadata/lockfile, release workflow, hooks, command discovery/rewriting, filters, telemetry implementation/documentation, filesystem/archive handling, dependencies, shell parsing, network access, and permission semantics. Flag any new project-local trust, transparent rewriting, credential/environment discovery, remote filter retrieval, or behavior that could hide authoritative evidence.

### Ponytail

Review `.codex-plugin/plugin.json`, registered hook manifest(s), every registered hook implementation, `skills/ponytail/SKILL.md`, package metadata, install/removal scripts, and dependency changes. Flag new network access, telemetry, lifecycle events, filesystem traversal, environment/credential discovery, child-process execution, shell interpolation, auto-approval, postinstall behavior, or broader host permissions.

Update this runbook's reviewed baseline only after the new provenance and changed behavior have been inspected.

## Low-cost evaluation contract

Optimization is successful only if it reaches the **same or stronger verified closure** with less unnecessary work. When comparing setups, record enough to make the comparison meaningful:

- Codex, RTK, and Ponytail versions;
- RTK telemetry state and Ponytail default/mode used;
- `rtk gain` or raw-versus-compressed output where relevant;
- wall-clock time and shell/tool-call count;
- files/LOC/dependencies changed;
- rework caused by missed references or over-compression;
- whether every material discovery was reopened in native evidence;
- focused verification correctness and any skipped gates;
- prompt/implementation completeness, not merely token consumption.

The winning setup is the lowest resource use that preserves DegenScope's full contract and evidence quality. A cheaper run that misses a producer, consumer, migration, failure path, or verification requirement is not a win.

## Troubleshooting

If RTK output looks suspiciously sparse, bypass it and run the native command. If a local filter exists, treat it as untrusted until reviewed. If final verification differs between compressed and native output, native evidence wins and the discrepancy should be investigated before sign-off.

If Ponytail behavior conflicts with repository rules, turn it `off`, continue under DegenScope policy, and record the conflict only when it materially affected the task. If hooks appear not to load, verify pin/registration and start a fresh Codex session rather than broadening permissions or changing repository policy.

## Rollback

RTK: leave shell profiles unchanged, then remove only the installed binary and task-owned state:

```bash
rm -f ~/.local/bin/rtk
```

Ponytail: use the current Codex removal commands, then remove only the task-owned local marketplace/config after confirming those paths are still dedicated to this installation:

```bash
codex plugin remove ponytail@ponytail-v4-9-0
codex plugin marketplace remove ponytail-v4-9-0
find ~/.codex/marketplaces/ponytail-v4-9-0 -mindepth 1 -delete
rmdir ~/.codex/marketplaces/ponytail-v4-9-0
rm -f ~/.config/ponytail/config.json
```

Repository policy changes are ordinary Git history and should be rolled back with `git revert <commit-sha>`. Do not use reset or force-push to undo them.
