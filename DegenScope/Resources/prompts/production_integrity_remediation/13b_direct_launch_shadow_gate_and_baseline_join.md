# TASK TITLE: Direct-Launch Shadow Delivery Gate and Curve Baseline Join

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13b`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `13a` (config keys); `11c` (direct path no-op semantics — non-regression)
- **Parallel track:** `B`
- **Finding coverage:** `F7`, `E3`, `SOAK-JUL5-001`
- **Owner Intent / Done-when:** `PUMP_DIRECT` light delivery is suppressed with a structured shadow log when `direct_launch_delivery_mode` is `shadow`/`off`; when a direct alert is admitted, a curve baseline is resolved/persisted at alert time so replay has an honest anchor.
- **Allowed production change:** `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, focused tests. Other files only when required for a correct fix.

## 2) Objective and Business Context

Direct-launch is 80% of pump alerts with no proven edge (F7); honest **analysis-host** backfill (E3 spikes under `playground/out/`) lifted replayable direct mints to only 31/141 with +15m median ≈ −4.74% and no sub-segment edge. Decision: **shadow the whole direct lane** until it demonstrates edge, while still recording a **local** baseline so future soaks can measure it. Production baseline join uses **SQLite `pump_curve_snapshots` only** — not DexScreener/ScopeDex/GeckoTerminal (Contabo internal Dex scraping blocked; see overview transport boundary). A candidate implementation exists in the working tree — verify against this contract.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Direct lane no edge | `pnl_strategy/`, `direct_launch_cohort.json` | repo-verified |
| Honest backfill still no edge | `dex_historical_backfill/` (**analysis-host spike only**) | spike-verified |
| Baseline join sparse (data gap) | E6; `13f` owns persistence | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `src/degenscope_v2/pumpfun/worker.py` — `_queue_argus_ravn_response` (~L264); direct `off` short-circuit (~L340), `should_enqueue_pump_direct_lane` call (~L348), alert-time curve resolve (~L357), shadow suppress branch (~L487–498), `_direct_launch_delivery_blocked` (~L723)
- `src/degenscope_v2/pumpfun/alert_payload.py` — `should_enqueue_pump_direct_lane`, curve baseline mcap join at `alerts_sent.sent_at`
- **Config key:** `pumpfun.intelligence.direct_launch_delivery_mode` (`off|shadow|live`)
- **Log events:** `direct_launch_delivery_off`, `direct_launch_delivery_shadow`, `pump_alert_enqueue_suppressed` (low-cardinality; mint truncated)
- `tests/test_pumpfun_bounded_delivery_triggers.py`

## 5) Scope Contract

### In Scope

- `mode == "off"` → no direct enqueue, log `direct_launch_delivery_off`, return without delivery
- `mode == "shadow"` → build plan as normal but suppress the light enqueue via `_direct_launch_delivery_blocked()`, log `direct_launch_delivery_shadow` with `mode`/`route_family`/truncated mint/`trigger_kind`
- `mode == "live"` → unchanged delivery
- Curve baseline join: when curve is missing at alert time, resolve the nearest snapshot (nearest → last-before → first-after `sent_at`); if none, mark the replay baseline explicitly rather than substituting a live spot price
- Preserve `should_enqueue_pump_direct_lane` incomplete-flow suppression

### Out of Scope

- Persisting a new curve snapshot when none exists (owned by `13f`)
- Attention (`PUMP_PLATFORM_API`) gate/fast-path (owned by `13d`)
- Exit guidance copy (owned by `13c`)
- **Any live DexScreener/ScopeDex/GeckoTerminal fetch** for baseline join (Contabo Dex internal scraping blocked; spikes are analysis-only)

### Non-Goals

- Do not delete the direct lane; shadow only
- Do not treat a missing baseline as a $0/flat success
- Do not regress `11c` direct no-op path
- Do not delete or stub DexScreener/ScopeDex client wiring elsewhere because Contabo blocks internal endpoints (residential proxy planned; local dev E2E must work)

## 6) Behavior Contract

### Change 1: Delivery-mode gate

- **Current:** direct delivery live by default
- **Required:** `off`/`shadow` suppress enqueue with distinct structured events; `live` unchanged; default remains `live` (posture set to `shadow` in `config.yaml` via `13a`)
- **Integration:** `_queue_argus_ravn_response` direct branch; `_direct_launch_delivery_blocked` returns true for `off|shadow`

### Change 2: Honest baseline join

- **Current:** baseline can be absent → replay unmeasurable
- **Required:** deterministic nearest-snapshot fallback at `sent_at`; explicit "no baseline" marker (never a live-spot proxy) when no historical snapshot exists
- **Integration:** `alert_payload` join + worker alert-time resolve

## 7) Implementation Rules

- Follow `AGENTS.md`; `PersistenceStore` for reads; no ad hoc `aiosqlite`
- Low-cardinality log fields; truncate mint; no address-level metric labels

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or direct or shadow' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "direct_launch_delivery_shadow|direct_launch_delivery_off|should_enqueue_pump_direct_lane" src/degenscope_v2/pumpfun/
```

**Task-specific assertions:**

- `mode=shadow` → no `PUMP_DIRECT` light enqueue; `direct_launch_delivery_shadow` emitted
- `mode=off` → `direct_launch_delivery_off`, early return
- `mode=live` → direct enqueues (fixture with complete flow)
- Missing curve at `sent_at` → explicit no-baseline marker, not a spot substitute

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. Shadow/off suppress with distinct events; live unchanged
2. Baseline join deterministic; no spot-price substitution
3. `11c` non-regression
4. Mandatory Python gates pass

## 10) Deliverables

- Worker/alert_payload changes; focused tests
- Chat: shadow vs live decision trace samples; baseline-source breakdown

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Direct delivery-mode gate | `worker.py` | pytest + rg | measurable sample → `13f` |
| Honest baseline join | `alert_payload.py`/`worker.py` | pytest | pre-pool coverage → `13f`/E6 |

## 12) Mandatory Claim Verification Gate

Re-open `_queue_argus_ravn_response`, `_direct_launch_delivery_blocked`, and `should_enqueue_pump_direct_lane` before editing; confirm the shadow branch and log events already present in the working tree match this contract. If the baseline fallback substitutes a live spot price anywhere, treat as a defect and fix. Record drift in `03_discrepancy_log.md`.
