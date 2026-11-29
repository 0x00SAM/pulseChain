# TASK TITLE: Direct-Launch Alert-Time Curve Observability

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_13f`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `13a` (config), `13b` (direct-lane gate + baseline join)
- **Parallel track:** `E`
- **Finding coverage:** `E6` (curve-observability gap), `SOAK-JUL5-001`, `SOAK-JUL5-011`
- **Owner Intent / Done-when:** Every admitted `PUMP_DIRECT` alert persists (or attempts + logs) a bonding-curve snapshot at `sent_at`; failures emit `pump_alert_curve_fetch_unavailable`; the mechanism is actually reachable at runtime (API client wired) so the shadowed direct lane becomes measurable next soak.
- **Allowed production change:** `src/degenscope_v2/pumpfun/worker.py`, wiring/lifecycle for the Pump API client on the direct path, focused tests. Other files only when required.

## 2) Objective and Business Context

The direct lane could not be measured during the soak: only 6/141 direct mints had any `pump_curve_snapshots`, and logs showed **0** `pump_alert_curve_fetch_unavailable` — i.e. alert-time curve persistence was not active for direct launches (E6). Dex/Gecko **cannot** cover the pre-pool on-curve phase and **must not** be added here (Contabo Dex internal scraping blocked; see overview). Persistence uses the **Pump.fun API** (`frontend-api-v3` / `advanced-api-v2`), which is reachable from Contabo (HTTP 200 probe, Jul 2026) — distinct from DexScreener/ScopeDex scraping.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| 6/141 direct mints had curve rows | soak subset DB query | repo-verified |
| 0 curve-unavailable events in soak | `logs/pumpfun.log` scan | repo-verified |
| Dex/Gecko cannot cover on-curve phase | E5/E6; spikes analysis-only | spike-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `src/degenscope_v2/pumpfun/worker.py` — `_persist_alert_time_curve_snapshot` (~L725; uses `self.api_client`, `record_curve`); direct-branch call when curve is None (~L357–361)
- **API client:** `self.api_client` (Pump API) — verify it is constructed/injected at the worker lifecycle boundary for the direct path (not `None`)
- **Table:** `pump_curve_snapshots` (via `repository.record_curve`)
- **Log event:** `pump_alert_curve_fetch_unavailable` (truncated mint; low-cardinality)
- `tests/test_pumpfun_bounded_delivery_triggers.py`

## 5) Scope Contract

### In Scope

- Confirm the direct branch calls `_persist_alert_time_curve_snapshot(mint, observed_at=sent_at)` when no curve is present and flow is available
- Ensure `self.api_client` is wired at the worker lifecycle so the persist path is reachable in the deployed build (register/close with the lifecycle manager per `AGENTS.md`)
- On fetch failure, emit `pump_alert_curve_fetch_unavailable` and continue (do not block delivery); persisted snapshot stamped at `observed_at`/`received_at = sent_at`
- Focused test: admitted direct alert with a stub API client records a curve snapshot; route error path logs unavailable and returns `None`

### Out of Scope

- Direct-lane delivery-mode gate (`13b`); baseline join fallback (`13b`)
- Attention curve sampling (already via live sampler)
- Backfilling historical soak gaps (spike-only; not production)
- **DexScreener/ScopeDex/GeckoTerminal** market fetch or CF-cookie transport in **this task** (Contabo blocked; residential proxy + `08a` / infra) — **do not delete** existing Dex/Scope pipelines in other modules

### Non-Goals

- Do not create a new per-alert API client per event (reuse the lifecycle-owned client)
- Do not block or fail direct delivery when the curve fetch is unavailable
- Do not treat a missing curve as a $0/flat outcome downstream
- Do not remove `scopedex/` or `ScopeDexClient` call paths because datacenter IP is blocked

## 6) Behavior Contract

### Change 1: Reachable persistence

- **Current:** method present; may be a no-op if `api_client is None` at runtime (soak evidence)
- **Required:** client wired and owned by the worker lifecycle; direct-alert path invokes persistence; snapshot stamped at `sent_at`

### Change 2: Observability

- **Required:** `pump_alert_curve_fetch_unavailable` emitted on `PumpApiRouteError`; a stable success/attempt signal is observable so a future soak can confirm the lane is measured

## 7) Implementation Rules

- Follow `AGENTS.md`: single lifecycle-owned `httpx`/API client; awaited close; `PersistenceStore` via `repository.record_curve`
- Preserve `CancelledError`; best-effort cleanup on partial startup failure
- Low-cardinality log fields; truncate mint

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or curve or direct' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "_persist_alert_time_curve_snapshot|pump_alert_curve_fetch_unavailable|record_curve|api_client" src/degenscope_v2/pumpfun/worker.py
```

**Task-specific assertions:**

- admitted direct alert + stub client → `record_curve` called; snapshot stamped at `sent_at`
- `PumpApiRouteError` → `pump_alert_curve_fetch_unavailable` logged; delivery not blocked; returns `None`
- `api_client is None` is not the silent runtime state on the direct path in the wired build

## 9) Acceptance Evidence Contract

Follow `05_general_verification_and_evidence_contract.md` and `AGENTS.md` gate.

1. Direct-alert path persists curve at `sent_at` when reachable
2. Failure observable via `pump_alert_curve_fetch_unavailable`; delivery unblocked
3. API client lifecycle-owned (no per-event client)
4. Mandatory Python gates pass

## 10) Deliverables

- Worker wiring + tests
- Chat: before/after reachability note; sample success + unavailable log lines; how next soak will measure the direct lane

## 11) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Alert-time curve persistence | `worker.py` | pytest + rg | live soak confirmation post-deploy |
| Unavailable observability | `worker.py` | pytest | — |
| Lifecycle-owned client | `worker.py` | code read + rg | — |

## 12) Mandatory Claim Verification Gate

Re-open `_persist_alert_time_curve_snapshot`, its direct-branch call site, and the `api_client` construction/lifecycle before editing. Confirm whether the client is `None` on the deployed direct path (the soak root cause). If persistence is only reachable via the live sampler and not the direct-alert path, that is the gap to close. Record findings in `03_discrepancy_log.md`.
