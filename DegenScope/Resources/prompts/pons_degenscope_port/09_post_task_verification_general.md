# TASK TITLE: Reusable Post-Task Verification and Prompt-Chain Alignment for the Pons Port (per completed prompt 01–08)

## 1) Task Metadata

- **Prompt id**: `pons_degenscope_port_09`
- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only the diff produced by the single completed prompt `N` under verification (`N` ∈ `01`–`13`)
- **Stack Surface**: `python_backend` (Pons lane) + `config` + `docs`
- **Depends on**: the completed prompt `N` (`01_config_and_env` … `13_operator_overrides_and_webhook`) whose work is being verified
- **Owner Intent / Done-when**: the just-completed prompt `N` is proven against its own Done-when / Behavior Contract / Requirement Traceability using the **actual git diff** (not chat memory); confirmed defects **inside `N`'s scope** are fixed; later pack files and `03_discrepancy_log.md` are realigned where reality changed a shared contract; the verifier emits `PASS`, `CONDITIONAL_PASS`, or `FAIL` with explicit residual owners.
- **Allowed production change**: bounded fixes for defects **confirmed inside the just-completed prompt scope** only. No redesign, no new feature, no expansion into a later prompt's scope.

## 2) Objective and Business Context

This is the **reusable** verifier for the Pons → DegenScope port. It runs **once after each**
implementation prompt `01`–`13` and again whenever a later prompt changes a shared contract that
an earlier prompt owned. It is the gate that keeps the port **production-grade** (not MVP) prompt
by prompt, so that prompt `10` (final series verification) has a clean, already-aligned chain to
close against.

**Intended workflow trigger (paste verbatim, substituting the number):**

> Now run the verification in `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md` for the completed prompt `N` (substitute 01–13) and update any later prompt-pack files or `03_discrepancy_log.md` where needed to align with the changes and decisions made so far. Do not start prompt `N+1` until this verifier emits PASS or CONDITIONAL_PASS with explicit residual owners.

Primary goals:

1. Verify completed prompt `N` against **its own** Done-when, Behavior Contract, and Requirement
   Traceability — read from the actual diff, not from a prior chat summary.
2. Prove the mandatory Poetry gates and the focused test slice for `N` pass.
3. Prove no runtime dependency on `External_Projects_to_Reference/` was introduced (patterns are
   **ported**, never imported).
4. When `N` touched the buy / fire / unlock / dump hot path, re-prove the **10 hot-path
   invariants** still hold.
5. Realign later prompt-pack files and `03_discrepancy_log.md` **in place** when the verified
   implementation changed a shared contract.

Prompt-chain alignment rule:

- Keep continuity updates **inside** existing prompt-pack files and `03_discrepancy_log.md`.
- Do **not** create separate handoff artifact files.
- Forensic narrative belongs in the task completion chat, **not** as new `.md` under
  `playground/out/`.

## 3) Executor weakness header

You are a **context-free executor** with zero memory of how prompt `N` was implemented. Trust
**only** the live diff, live modules, live config, spike JSON under
`External_Projects_to_Reference/Pump-Tires-Monitor/data/`, and command output. **Fail closed** on
any verification miss: if a claim cannot be proven against live evidence, it is `FAIL` for that
row, never an assumed `PASS`.

## 4) Codebase Anchors

- `Resources/prompts/pons_degenscope_port/00_series_overview.md` (locked decisions, env boundary, invariants, spike oracle index)
- `Resources/prompts/pons_degenscope_port/0N_*.md` — the prompt under verification
- `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- `Resources/prompts/prompt_structure.md`, `AGENTS.md`, `CLAUDE.md`
- Live Pons lane source (locked layout): `src/degenscope_v2/pons/` (protocol/constants/models/runtime), `src/degenscope_v2/monitoring/pons_listener.py`, `src/degenscope_v2/trading/pons_vault_trader.py` + `pons_strategy.py` / dump-watch / bundle profiler — as created by prompts `01`–`08`
- `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/pons/`, `bots/pons-sniper.yaml`
- `src/degenscope_v2/persistence/store.py` (PersistenceStore boundary)
- Spike oracle: `External_Projects_to_Reference/Pump-Tires-Monitor/spikes/spike_pons_tx_landing.py` and `.../data/pons_*.json` (port semantics only — never imported)

## 5) Scope Contract

### In Scope

- Re-read `N`'s Done-when / Behavior Contract / Requirement Traceability and diff each requirement.
- Run the mandatory source gates and the focused pytest slice for `N`.
- Confirm Pattern-reference compliance (each Behavior Contract bullet maps to a live module and/or a ported spike symbol).
- Prove no runtime import from `External_Projects_to_Reference/`.
- Re-prove the 10 hot-path invariants when `N` touched buy/fire/unlock/dump.
- Update later pack files and `03_discrepancy_log.md` in place for changed shared contracts.
- Fix defects confirmed **inside `N`'s scope**.

### Out of Scope

- Implementing anything a later prompt (`N+1`…`08`) still owns.
- Broad refactors not required to correct a confirmed gap in `N`.
- Re-litigating settled spike conclusions (C8E2, V6 mempool-lead retire, V8 l1_tick).
- Enabling live trading; `dry_run` stays true by default.
- Treating automated code-review findings (CodeRabbit, Bugbot, generic LLM review) as authoritative
  when they conflict with accepted spike JSON, `Pons_Strategy_Synthesis_Report.md`, or the spike
  reference implementation `spike_pons_tx_landing.py` — verify against those sources first.

### Non-Goals

- Signing off from memory or from partial implementation notes.
- Hiding a gap by claiming the verifier ran on work it did not inspect.

## 6) HARD RULE (include verbatim)

> Do **not** write ill-informed documentation or placeholder code that wrongly signals a **capability blocker** when the finding is only an **arbitrary measurement gap** (missing log fields, incomplete account census, thin live sample, absent raw payload dump, etc.). **Everything needed to build a production-grade Pons lane is already evidenced** in synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven spike semantics**; do not re-litigate spike conclusions.

Corollary for this verifier: a **measurement gap** (e.g., a thin live sample or a not-yet-populated
metric column) is a documented residual owner under `CONDITIONAL_PASS`, **never** grounds to accept
a stubbed, placeholder, or deferred core hot path as done.

**Automated review precedence (locked):** When CodeRabbit, Bugbot, or similar tools flag Pons RPC
or hot-path behavior, the verification order is:

1. Live spike JSON under `Pump-Tires-Monitor/data/` (especially `pons_provider_docs_review.json`).
2. `Pons_Strategy_Synthesis_Report.md` + inlined spike facts in the child prompt.
3. `spike_pons_tx_landing.py` reference symbols (for example `_rpc()`, `broadcast_parallel`,
   `race_send_sync`, `_l1_head_block`).
4. Live DegenScope modules (`PonsRpcClient`, trader/listener under port).

Generic EVM assumptions or Solana-only patterns do **not** override spike-verified RH chain
behavior. Record any adopted review fix in `03_discrepancy_log.md` with evidence status
(`spike-verified` vs `repo-verified`).

## 7) Explicit acceptance-honesty rules

- Do **NOT** treat a **quiet-launch rank #1** as competitive proof. Rank #1 in an uncontested
  window proves nothing about contested performance.
- Do **NOT** greenlight MVP stubs, placeholder code, `TODO`/`pass`-body core logic, or a deferred
  core hot path. If prompt `N`'s scope includes buy/fire/unlock/dump wiring and it is stubbed, that
  is `FAIL`.
- `unknown-needs-spike` is valid **only** for a genuine provider/chain unknown, never for "the
  module was not written yet."

## 8) 10 hot-path invariants (re-prove when `N` touched buy/fire/unlock/dump)

Read the live hot-path module end to end and prove each still holds (cite file:symbol):

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on the buy hot path — fixed gas `350000`.
3. Never parallel multi-nonce buys.
4. Never gate buy on logo / socials / `getTransaction` — hard reject only when pool WETH `< 0.05`.
5. Never tip-auction — `tip = 0`.
6. Never use the `SwapRouter` buy path when the vault is set.
7. Always dump-watch `Approval(any)` + `Transfer` → `vault.dump`.
8. Always presign before the unlock wait; fire on the `l1_tick` gate.
9. Always emit metrics `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`.
10. Competitive success = contested `fill_minus_gate_open_l2 ≤ 2` — **not** quiet rank #1.

If `N` did **not** touch buy/fire/unlock/dump, mark this section `N/A (prompt N did not touch the
hot path)` and record why in the report.

## 9) Verification Plan

Run these against the diff for prompt `N`. Expect **exit 0** on every gate.

```bash
# 1) Establish the actual diff for prompt N (never trust chat memory)
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check

# 2) Mandatory Python source gates (must all exit 0)
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/

# 3) Focused test slice for prompt N (substitute the -k filter for N's surface)
#    e.g. config/env -> 'pons and (config or env)'; protocol -> 'pons and (create2 or encode or selector)';
#    listener -> 'pons and (listener or launch or ws)'; vault trader -> 'pons and (vault or fire or unlock or nonce)';
#    strategy/exits -> 'pons and (strategy or dump or exit or tier)'; lifecycle -> 'pons and (lifecycle or process or dry_run)';
#    parity -> 'pons and parity'; deploy -> 'pons and (deploy or rpc or env_boundary)'
poetry run pytest tests/ playground/tests/ -k 'pons and <N-surface>' -q

# 4) No runtime import from the reference project (must print NOTHING under src/)
rg -n "External_Projects_to_Reference" src/degenscope_v2 || echo "OK: no runtime reference import"

# 5) Hot-path invariant guards (only when N touched buy/fire/unlock/dump)
rg -n "estimate_gas|SwapRouter|tip\s*=|nonce" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py src/degenscope_v2/monitoring/pons_*.py
rg -n "gate_open_l2|fill_minus_gate_open_l2|unlock_ready_reason|rank" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py
```

Record exact exit codes and the pass/fail count of the focused slice. Separate any **pre-existing**
failure (outside `N`'s diff) from a **newly introduced** failure, and name the cause of each skipped
or pre-existing failure — do not call the change clean by omission.

## 10) Parameterized change checklist (fill for the completed prompt `N`)

Enumerate every **Change N** listed in the completed prompt's Requirement Traceability / Done-when
and prove each with a path or command. Do not paraphrase from memory.

| Change (from prompt `N`) | Verified (Y/N) | Evidence (file:symbol / command / spike JSON path) |
| --- | --- | --- |
| Change 1 — <copy the requirement text> | | |
| Change 2 — <copy the requirement text> | | |
| Change 3 — <copy the requirement text> | | |
| … (one row per Change in prompt `N`) | | |
| Pattern reference present on every Behavior Contract bullet | | `rg -n "Pattern reference" Resources/prompts/pons_degenscope_port/0N_*.md` + live module map |
| No runtime import from `External_Projects_to_Reference/` | | `rg -n "External_Projects_to_Reference" src/degenscope_v2` |
| Hot-path invariants 1–10 (if buy/fire/unlock/dump touched) | | §8 per-invariant file:symbol |
| `mypy` / `black` / `ruff` exit 0 | | §9 step 2 output |
| Focused pytest slice for `N` green | | §9 step 3 output |
| Later pack files / `03_discrepancy_log.md` realigned for changed contracts | | diff of the updated pack files |

## 11) Prompt-chain alignment actions

When the verified implementation of `N` changed a shared contract (a config key name, a selector, a
metric field, a persistence column, an env-boundary rule, a lifecycle registration order, etc.):

1. Update every **later** pack file (`N+1`…`08`, `10`) that referenced the old contract, in place.
2. Add or update a `03_discrepancy_log.md` entry: prompt claim, observed reality, resolution, and
   rollback path.
3. If the change invalidates an earlier prompt's stated Done-when, record it as a residual owner
   with the exact prompt id that must re-verify.

Do not silently expand scope: only later prompts whose written contract actually referenced the
changed surface get edited.

## 12) Mandatory Claim Verification Gate

Before emitting a verdict, re-open prompt `N`, the live modules it edited, the live config keys, and
the spike JSON it cited. Confirm module names, symbols, config keys, selectors, and artifact paths
against **live** code. Structural success (files exist, tests are named) is **not** semantic proof.
If any claim disagrees with live code, stop, record the prompt claim, the observed reality, and the
proposed adjustment or blocker in `03_discrepancy_log.md` before proceeding.

## 13) Verdict and Deliverables

Emit exactly one verdict for prompt `N`:

- **PASS** — every Change verified, all gates exit 0, invariants hold (or `N/A`), no residual
  blocking `N`.
- **CONDITIONAL_PASS** — `N`'s core contract is fully wired and proven, but a **measurement-gap**
  residual (thin live sample, metric column not yet populated by a downstream soak) remains, listed
  with an explicit owner prompt id. Never use `CONDITIONAL_PASS` to excuse a stub or deferred core
  path.
- **FAIL** — a Change is unverified, a gate is red, an invariant is broken, a stub/placeholder is in
  core hot-path scope, or a runtime reference-project import exists.

Completion chat (per `AGENTS.md`) must include:

1. The filled §10 checklist table.
2. Exact commands and their exit codes / pass-fail counts.
3. Fixes made inside `N`'s scope during this pass.
4. Prompt-chain alignment edits made (files + `03_discrepancy_log.md` entries).
5. Residual risks/owners with the prompt id that owns each.
6. Final `PASS | CONDITIONAL_PASS | FAIL` and the explicit statement that prompt `N+1` may or may
   not proceed.

## 14) Blocking Conditions

A stubbed/placeholder/deferred core hot path within `N`'s scope, a broken hot-path invariant, a
runtime import from `External_Projects_to_Reference/`, a skipped mandatory source gate without a
recorded cause, quiet rank #1 presented as competitive proof, or missing prompt-chain updates for a
changed shared contract each block completion (`FAIL`).
