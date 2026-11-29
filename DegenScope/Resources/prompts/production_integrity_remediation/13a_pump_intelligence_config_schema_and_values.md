# TASK TITLE: Pump Intelligence Config Schema and Values (Tiered Gate, Exit, Direct-Lane, Materiality)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13a`
- **Task Type:** `implementation`
- **Priority:** `P0` (prerequisite for `13b`–`13f`)
- **Depends on:** `13_production_soak_pump_intelligence_implementation_overview.md`
- **Parallel track:** `A`
- **Finding coverage:** `T8`, enabling `F2/E1`, `F4`, `F6`, `F7/E3`, `F5`
- **Owner Intent / Done-when:** `PumpfunIntelligenceConfig` carries every tiered-gate/exit/direct-lane/materiality key with validator bounds and current-behavior defaults; `config/config.yaml` sets the soak-corrected posture; `poetry run python -c "from degenscope_v2.core.config import load_config; load_config()"` (or the project loader) parses cleanly.
- **Allowed production change:** `src/degenscope_v2/core/config.py`, `config/config.yaml`, focused tests. Other files only if the loader requires it.

## 2) Objective and Business Context

Every downstream `13*` change is config-gated. The schema keys must exist first, with **defaults equal to current behavior** (so a partial rollout is safe) and the **new posture expressed in `config.yaml`**. A candidate implementation already exists in the working tree — verify it against this contract; do not duplicate keys.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Tiered gate needed | plan F4; `deep_winrate/` | repo-verified |
| Exit rule keys | plan F2/E1; `survivorship_exit/` | spike-verified |
| Direct-lane shadow flag | plan F7/E3; `dex_historical_backfill/` | spike-verified |
| Materiality monitor-only | plan F5 | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `src/degenscope_v2/core/config.py` — `PumpfunIntelligenceConfig` (fields ~L519–586; validators `validate_creator_gate_bounds` ~L623)
- `config/config.yaml` — `pumpfun.intelligence.*` (~L871–880)
- **Keys (verify present, bounded, defaulted):** `min_viewers_default` (default 6), `min_viewers_quality_watch` (default 6), `organic_qualify_min_viewers` (default 0), `organic_fastpath_enabled` (default false), `organic_fastpath_min_viewers` (default 21), `direct_launch_delivery_mode` (`off|shadow|live`, default `live`), `attention_exit_strategy` (default `tp_30_sl_20_first`), `attention_exit_trailing_stop_pct` (default 20), `attention_exit_guidance_enabled` (default false), `materiality_suppress_log_threshold` (default 50)
- `tests/test_pumpfun_candidate_lifecycle.py` (config-bound coverage)

## 5) Scope Contract

### In Scope

- Confirm/define the keys above on `PumpfunIntelligenceConfig` with `Field` bounds (`ge`/`gt`/`le`) and `Literal` for `direct_launch_delivery_mode`
- Confirm the `model_validator(mode="after")` enforces `min_viewers_quality_watch <= min_viewers_default`
- Set `config/config.yaml` soak posture: `min_viewers_default: 21`, `min_viewers_quality_watch: 10`, `organic_fastpath_enabled: true`, `direct_launch_delivery_mode: shadow`, `attention_exit_guidance_enabled: true`, `attention_exit_strategy: tp_30_sl_20_first`, `materiality_suppress_log_threshold: 50`
- Focused config-parse test asserting defaults preserve behavior and the validator rejects `quality_watch > default`

### Out of Scope

- Any consumer wiring (owned by `13b`–`13f`)
- `argus_delivery.budgets` cap value (owned by `13e`)
- Enabling trading or flipping `shadow_mode`

### Non-Goals

- Do not add a second/duplicate threshold key where one exists
- Do not change unrelated `PumpfunIntelligenceConfig` fields

## 6) Behavior Contract

### Change 1: Schema keys + bounds

- **Current:** partial keys in working tree
- **Required:** all keys present, typed, bounded; schema defaults = pre-soak behavior (`min_viewers_default=6`, `direct_launch_delivery_mode="live"`, `attention_exit_guidance_enabled=False`, `organic_fastpath_enabled=False`)
- **Integration:** consumed by `13b`–`13f`

### Change 2: Cross-field validator

- **Required:** `min_viewers_quality_watch <= min_viewers_default` enforced in `validate_creator_gate_bounds` (or a dedicated validator); blank/negative rejected by field bounds

### Change 3: `config.yaml` posture

- **Required:** new posture values set under `pumpfun.intelligence`; leave `enabled`/`shadow_mode` unchanged

## 7) Implementation Rules

- Follow `AGENTS.md`: Pydantic v2 `Field`/validators, absolute `degenscope_v2.*` imports, double quotes, 88 cols
- Secrets stay `SecretStr`; no secret values in `config.yaml`

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'config or pumpfun_candidate' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "min_viewers_default|direct_launch_delivery_mode|attention_exit_guidance_enabled|materiality_suppress_log_threshold" src/degenscope_v2/core/config.py config/config.yaml
```

**Task-specific assertions:**

- Model instantiates with defaults (no config) and defaults equal pre-soak behavior
- `min_viewers_quality_watch=11, min_viewers_default=10` raises `ValidationError`
- `config.yaml` parses with the soak posture values

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. All keys present with bounds and safe defaults
2. Validator enforces tier ordering
3. `config.yaml` soak posture set; loader parses
4. Mandatory Python gates pass

## 10) Deliverables

- `config.py` + `config.yaml` diff; focused config test
- Chat: key table (name / default / config.yaml value / bound)

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Tiered/exit/direct/materiality keys | `config.py` | pytest + rg | consumers → `13b`–`13f` |
| Tier-order validator | `config.py` | pytest | — |
| `config.yaml` posture | `config.yaml` | loader parse | cap value → `13e` |

## 12) Mandatory Claim Verification Gate

Re-open `PumpfunIntelligenceConfig` and `config.yaml` `pumpfun.intelligence` before editing. Confirm which keys already exist in the working tree; only add missing ones. If a default in the tree does not equal pre-soak behavior, flag it (safety), record prompt claim vs reality, and update `03_discrepancy_log.md`.
