# TASK TITLE: P0 Venue and Chain Gating — Blocked Dex, Preset Disable, BSC Four.meme Only

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12a`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `12_telegram_feedback_and_pump_taxonomy_overview.md`; `10d` accepted (lineage seam exists); `11a` accepted (no copycat suppress regression)
- **Parallel track:** `A`
- **Finding coverage:** `TG-F01`, `TG-F02`, `TG-F03`
- **Owner Intent / Done-when:** ScopeDex→Argus Primary skips blocked dex IDs and non-launchpad direct venues; ETH/Base/TON young-launchpad and generic gainer presets are disabled; BSC uses four.meme presets only (`bsc_fourmeme_gainers_m5` enabled, generic BSC disabled)
- **Allowed production change:** `config/scopedex/presets.yaml`, `config/launchpads/*.yaml`, `src/degenscope_v2/scopedex/worker.py`, `lineage.py`, `social/argus_ravn_response.py`, `core/config.py`, focused tests

## 2) Objective and Business Context

Telegram feedback shows rugs from Meteora DBC/DYN2, PancakeSwap direct BSC launches, and Young Launchpad alerts on ETH/Base without trusted bonding-curve protocols. `blocked_dex_ids` today gates **meta cluster** only (`copycat_meta_cluster.py`), not the ScopeDex enrich → Argus Primary path. Owner decision: **disable_presets** for ETH/Base/TON; **fourmeme_only** for BSC.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Meteora DBC reaches Primary | `Telegram_chat_feedbacks.txt` §9:26–9:34; dex `meteoradbc` | repo-verified |
| ETH/Base Young Launchpad noise | feedback §9:21; presets `ethereum_launchpad_gainers_m5`, `base_launchpad_gainers_m5` | repo-verified |
| BSC PancakeSwap direct | feedback §9:39–9:40; preset `bsc_gainers_h24` / `bsc_launchpad_gainers_m5` | repo-verified |
| Blocked dex not on Argus path | `grep blocked_dex` — only `copycat_meta_*` | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `Resources/audits/Telegram_chat_feedbacks.txt`
- `config/scopedex/presets.yaml` — `ethereum_*`, `base_*`, `ton_*`, `bsc_*`, `bsc_fourmeme_gainers_m5`
- `config/config.yaml` — `scopedex.copycat_meta.blocked_dex_ids`
- `src/degenscope_v2/scopedex/worker.py` — `_apply_lineage_gate`, enrich → Argus enqueue
- `src/degenscope_v2/scopedex/lineage.py` — `passes_launchpad_member_gate`, BSC four.meme matching
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py` — `DEFAULT_BLOCKED_DEX_IDS` (reuse list, do not duplicate config source)
- `src/degenscope_v2/social/argus_ravn_response.py` — primary plan construction
- `config/launchpads/bsc.yaml` — fourmeme registry

## 5) Scope Contract

### In Scope

- Apply shared `blocked_dex_ids` (normalized dex id from snapshot/enrichment) **before** Argus Primary/light enqueue on ScopeDex path — same ids as `scopedex.copycat_meta.blocked_dex_ids` unless config introduces a scopedex-specific alias list with documented merge
- Extend blocked list if spike-verified identifiers missing for Meteora DBC/DYN2 direct launches (e.g. `meteora`, `meteora-dyn2` — **verify live dexId**, do not invent)
- Disable (`enabled: false` or remove from active worker set) presets: `ethereum_launchpad_gainers_m5`, `ethereum_gainers_m5`, `ethereum_gainers_h24`, `base_launchpad_gainers_m5`, `base_gainers_m5`, `base_gainers_h24`, `ton_launchpad_gainers_m5`, `ton_gainers_m5`, `ton_gainers_h24`
- BSC: enable `bsc_fourmeme_gainers_m5`; disable generic `bsc_gainers_h24`, `bsc_launchpad_gainers_m5`; enforce four.meme lineage on any remaining BSC preset via `lineage_gate` / registry
- Structured skip logs: `scopedex_blocked_dex_skipped`, `scopedex_preset_disabled` (low-cardinality)

### Out of Scope

- Gainer pagination (`12e` spike)
- Holder/concentration fixes (`12d`)
- Disabling Solana launchpad presets
- Trading policy changes

### Non-Goals

- Do not weaken meta cluster blocked dex gate
- Do not re-enable ETH/Base/TON without owner amendment
- Do not treat missing dex id as safe pass

## 6) Behavior Contract

### Change 1: Blocked dex on ScopeDex→Argus

- **Current:** blocked dex checked in meta cluster registration only
- **Required:** candidate with normalized dex id in blocked set skips enrich→Argus Primary with reason `blocked_dex_id` and decision trace
- **Pattern reference:** `copycat_meta_cluster.py` dex check; centralize helper if duplicated
- **Integration:** `_enrich_loop` / pre-Argus gate; preserve `11a` non-suppress for eligible candidates

### Change 2: Disable ETH/Base/TON presets

- **Current:** young-launchpad and generic gainer presets active
- **Required:** presets disabled in config; worker does not subscribe; document in acceptance which preset ids changed
- **Integration:** `presets.yaml`, ScopeDex worker preset loader

### Change 3: BSC four.meme only

- **Current:** generic BSC gainers admit PancakeSwap direct launches
- **Required:** only four.meme lineage presets active; non-fourmeme BSC skipped with `non_launchpad_lineage` or BSC-specific reason
- **Pattern reference:** `10d` four.meme gate — owner `fourmeme_only` supersedes `10d` §14 “any launchpad” note for BSC
- **Integration:** `bsc_fourmeme_gainers_m5`, `lineage.py`, `bsc.yaml`

## 7) Implementation Rules

- Follow `AGENTS.md`: absolute `degenscope_v2.*` imports, structured logging, config via Pydantic
- Single source for blocked dex ids from config; normalize dex id casing consistently
- No ad hoc per-preset hardcoded dex lists without config backing

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'scopedex and (blocked or lineage or preset or bsc)' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "blocked_dex|scopedex_blocked_dex|non_launchpad_lineage" src/degenscope_v2/scopedex/
```

**Task-specific assertions:**

- fixture with `dexId=meteoradbc` does not enqueue `ARGUS_RAVN_PRIMARY_ALERT`
- disabled presets not loaded at worker start
- BSC PancakeSwap-only candidate skipped; four.meme candidate passes when eligible

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` task-completion gate.

1. Blocked dex enforced on ScopeDex→Argus path
2. ETH/Base/TON listed presets disabled
3. BSC four.meme-only preset posture documented with config diff
4. Mandatory Python gates pass

## 10) Deliverables

- Config + worker/lineage changes
- Focused tests
- Forensic bundle in **chat**: before/after preset table, sample skip log lines

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Blocked dex on Primary path | worker/lineage | pytest + rg | unknown dex ids: expand list after live probe |
| ETH/Base/TON disable | presets.yaml | config diff | — |
| BSC fourmeme only | presets + lineage | BSC fixtures | — |

## 12) Mandatory Claim Verification Gate

Re-open `presets.yaml`, `worker.py` enrich gate, and `copycat_meta.blocked_dex_ids` before editing. Confirm blocked dex is absent from ScopeDex→Argus today. If Meteora DYN2 dex id differs from config list, probe DexScreener labels before adding — record in discrepancy log, do not guess.
