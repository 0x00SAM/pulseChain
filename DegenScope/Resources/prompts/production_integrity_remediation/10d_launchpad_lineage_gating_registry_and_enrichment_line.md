# TASK TITLE: Launchpad Lineage Gating, Registry, and Status Line

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10d`
- **Task Type:** `implementation`
- **Priority:** `P0/P1`
- **Depends on:** `10b_scopedex_structured_ws_candidate_extraction.md`; use `launchpad_fields_probe` spike evidence before writing registry code
- **Parallel track:** `D`
- **Finding coverage:** `REM-018`
- **Owner Intent / Done-when:** BSC discovery/alerts are gated to four.meme lineage membership, Solana registry includes `launchlab` and `printr` only after label verification, and every alert family renders the lineage status line
- **Allowed production change:** `config/launchpads/*.yaml`, `config/scopedex/presets.yaml`, `src/degenscope_v2/scopedex/lineage.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/alerting/message_formatter.py`, tests, sanitized artifacts

## 2) Objective and Business Context

The audit corrected the product intent: BSC must be gated by four.meme lineage, not on-curve-only, and Solana must recognize the specific launchpads used by the live DexScreener labels. This prompt makes lineage explicit in discovery and in operator copy. It is not allowed to pretend the old generic BSC gainer preset is sufficient, and it is not allowed to emit a lineage label that was never spike-verified.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| BSC lineage intent corrected | §G.1 says four.meme lineage only; graduated remains eligible | verified |
| Solana launchpad registry gap | §G.2 says `launchlab` and `printr` are missing | verified |
| Required status line | §C.2 mandates `{status_emoji} {launchpad_label} — {status_label}` on every alert family | verified |
| Exact dexId labels unknown | §N says launchlab/printr dexId labels are not yet closed | unknown-needs-spike |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `config/launchpads/bsc.yaml`
- `config/launchpads/solana.yaml`
- `config/scopedex/presets.yaml`
- `src/degenscope_v2/scopedex/lineage.py`
- `src/degenscope_v2/scopedex/worker.py`
- `src/degenscope_v2/alerting/message_formatter.py`
- `playground/out/dexscreener_spike/launchpad_fields_probe.json`
- `External_Projects_to_Reference/onchain-twitter-pipeline/src/onchain_twitter_pipeline/services/webhook_dispatcher.py:64-98` - adapt only, do not import

## 5) Scope Contract

### In Scope

- Gate BSC discovery/alerts to four.meme lineage membership, including graduated/migrated pairs
- Extend Solana launchpad registry with `launchlab` and `printr` only when spike-verified dexId labels exist
- Render the lineage status line and emoji spec on every alert family
- Keep canonical taxonomy names in operator-facing copy

### Out of Scope

- On-curve-only BSC filtering
- Importing the onchain-twitter-pipeline service
- Changing launchpad economics or trading policy
- Treating a missing dexId label as proof of absence

### Non-Goals

- Do not gate graduated four.meme tokens out of discovery
- Do not invent a default emoji or launchpad label for unknown rows
- Do not use legacy `copycat` wording in operator text

## 6) Behavior Contract

### Change 1: BSC lineage gate

- **Current:** generic BSC gainers can reach discovery/alerts
- **Required:** non-fourmeme BSC candidates are skipped; graduated four.meme tokens remain eligible
- **Pattern reference:** `src/degenscope_v2/scopedex/lineage.py` matched-launchpad logic
- **Integration:** BSC presets, pre-enrich gate, alert routing

### Change 2: Solana registry extension

- **Current:** only `pumpfun` and `bags` are present
- **Required:** `launchlab` and `printr` enter the registry only after a live label probe confirms the exact DexScreener `dexId`
- **Pattern reference:** `config/launchpads/solana.yaml` registry shape
- **Integration:** Solana presets, message renderer, operator status line

### Change 3: Status line everywhere

- **Current:** lineage/status enrichment is partial or missing
- **Required:** every Tier-1/2 Telegram body renders `{status_emoji} {launchpad_label} — {status_label}` through a shared helper
- **Pattern reference:** §C.2 and `format_lineage_status_line(view_model)`
- **Integration:** `message_formatter.py`, `AlertViewModel` consumers, all alert families

## 7) Spike Contract

- **PROCEED:** `playground/out/dexscreener_spike/launchpad_fields_probe.json` for the already-verified four.meme/pumpfun label rows (recreate via bounded probe if absent from checkout)
- **RESOLVE (not STOP):** if `launchlab` or `printr` labels are unknown, **expand the live probe** (more presets/chains/samples), re-run `launchpad_fields_probe`, and land registry entries only from verified `dexId` values — do not guess and do not exit with documentation only
- **Hard reject:** if the probe shows a label that **conflicts** with the PRD lineage contract, do not land that registry entry (find an evidence-backed mapping or defer that label only)

## 8) Implementation Rules

- Keep lineage policy and renderer logic centralized
- Use the live registry and typed formatter helpers, not ad hoc string assembly
- Preserve graduated four.meme eligibility
- Use `degenscope_v2` absolute imports only
- Keep secrets and probe outputs redacted

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'lineage or launchpad or formatter' -q
poetry run pytest playground/tests/ -k 'launchpad or lineage' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md`.

**Task-specific assertions:**

- non-fourmeme BSC candidates are skipped with a structured reason
- graduated four.meme candidates still pass when eligible
- every alert family renders the status line

## 10) Acceptance Evidence Contract

1. BSC discovery no longer admits non-fourmeme lineage
2. Four.meme graduated pairs remain eligible
3. Launchlab/printr registry entries are added only if the dexId probe proves them
4. Every Tier-1/2 Telegram body contains the lineage status line
5. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Lineage gate and registry update
- Shared status-line renderer
- Focused tests and sanitized artifact under `playground/out/launchpad_lineage_gating/` if machine-readable evidence is needed

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| BSC four.meme lineage gate | `lineage.py`, `worker.py`, BSC preset | replay/soak counters | none |
| Solana launchpad registry extension | `solana.yaml` | dexId probe + tests | unknown labels: expand probe per §7 RESOLVE before registry entry |
| Status line on every alert | `message_formatter.py` | snapshot tests | none |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `config/launchpads/bsc.yaml`, `config/launchpads/solana.yaml`, `config/scopedex/presets.yaml`, `src/degenscope_v2/scopedex/lineage.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/alerting/message_formatter.py`, and `launchpad_fields_probe.json` (or re-spike if absent). Confirm the live branch still needs the BSC gate and any missing Solana labels. If `dexId` labels are unknown, run an expanded probe per §7 — do not invent registry entries and do not stop at a discrepancy memo without attempting resolution.

## 14) Downstream alignment (verifier 39, 2026-07-03)

- **Accepted** on 2026-07-03 (post launchpad-gainer consolidation): `passes_launchpad_member_gate` + per-chain `*_launchpad_gainers_m5` (`lineage_gate: launchpad_member`); `format_lineage_status_line` on Tier-1/2 bodies; spike-backed `launchlab`/`printr`; policy is any launchpad token (not BSC four.meme-only).
- Depends on **`10b` accepted**: structured WS extraction landed with replay acceptance (`extraction_replay_report.json`); `10a` pool-key blocking alone does not replace lineage gating.
- Evidence: `playground/out/scopedex_launchpad_gainers_filter_probe/`, `playground/out/launchpad_lineage_gating/`, `playground/out/dexscreener_spike/launchpad_fields_probe.json`.
