# TASK TITLE: Pump Creator History Enrich and Calibrated Gates

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11i`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `11h_legacy_pending_fade_and_docs_errata.md` (and delivery unblock `11a`–`11d` / verifier `42` accepted)
- **Finding coverage:** creator/history gap after `11c` direct unblock; PRD profitability §7 Launch Entity Graph (shadow → calibrated gate)
- **Owner Intent / Done-when:** (1) After a successful `PUMP_DIRECT_LAUNCH` enqueue, creator/profile and launch-history are fetched and persisted asynchronously and surfaced as a non-blocking material update / operator context; (2) calibrated creator gates (past launches, non-migrated rate, serial patterns) exist behind DegenScope config with soak-backed defaults — **not** copied from PumpTires
- **Allowed production change:** primary anchors — `src/degenscope_v2/pumpfun/worker.py`, `live_sampler.py`, `api_client.py`, `quality.py`, `alert_payload.py`, `signals.py`, `repository.py`, `alerting/message_formatter.py`, `config/config.yaml`, focused tests. **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

`11c` correctly allows complete material direct windows to alert without waiting on Pump API creator richness (prompt `02` non-goal). Operators still need deployer/creator context and, after evidence, calibrated gates for serial launchers and chronic non-migrators.

Upstream:

- `11d` **requires** emitting `quality_completed_launches` on the attention sampler path.
- `11e` **requires** operator-facing creator/history lines when facts are present on payloads.

This prompt **requires** the missing direct-path enrich and the calibrated gate contract.

Authority: owner rules in `11_alert_decoupling_and_true_copycat_overview.md`; PRD profitability amendment §7 (features start as shadow/ranking; hard blocks only after calibration); prompt `02` (PumpTires vocabulary only — no copied thresholds); prompt `14b`/`20` (missing creator history stays `unknown`, not invent-safe).

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Direct path has no creator fetch | `process_flow_window` uses `features=[]` | verified |
| Attention path incomplete features | `quality_completed_launches` owned by `11d` | required in `11d` |
| No post-direct material update for creator | no async enrich after `PUMP_DIRECT_LAUNCH` | verified |
| No calibrated creator delivery gate | `quality_confirmed` does not hard-stop Telegram; trading has separate `max_launches_per_day` | verified |
| PumpTires | reference vocabulary only; not in-repo thresholds | reference-only |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md`
- `02_pumpfun_launch_attention_and_manual_trade_closure.md` (creator/history enrich; no block of direct primary on API wait)
- `Tracked_Resources/modern_degenscope_prd_profitability_and_runner_capture_amendment.md` §7
- `src/degenscope_v2/pumpfun/live_sampler.py`, `api_client.py`, `quality.py`, `worker.py`, `signals.py`, `alert_payload.py`, `repository.py`
- `config/config.yaml` (`pumpfun.intelligence`)
- Focused tests under `tests/`

## 5) Scope Contract

### In Scope

- **Required Change A — Async creator enrich after direct alert:** after primary `PUMP_DIRECT_LAUNCH` (and analyzer if queued) is enqueued, schedule non-blocking fetch of creator profile + launch history for the mint’s creator (reuse `PumpApiClient.creator_profile` / `creator_launch_history`). Persist via existing repository methods. Attach facts to a **material update** / follow-up alert payload or operator context fields without delaying or failing the primary enqueue.
- **Required Change B — Operator-visible creator context:** ensure enriched facts (launch count, completed/migrated count or rate, capability/unknown state) are available to formatters; coordinate with `11e` display contract (do not invent Deprioritized copy).
- **Required Change C — Calibrated creator gates:** implement config-backed gates for delivery and/or ranking using evidence-backed features (at least: launch count, completed/non-completed prior launches, explicit `unknown` when history missing/stale). Defaults must be DegenScope-owned (config + soak), fail-closed only when configured and evidence is complete — never treat missing history as “safe” or as automatic suppress unless an explicit owner-approved policy says so.
- Preserve: primary direct enqueue must not wait on API; incomplete-flow suppress; budgets; no trading enablement from alerts.

### Out of Scope

- Re-opening `11c` primary materiality (complete + positive `net_sol_flow`)
- Full Launch Entity Graph (funder clusters, cohort overlap) beyond creator launch-history features needed for gates
- Copying PumpTires thresholds, intervals, or scoring cutoffs
- True copycat runner ledger (`11f`)

### Non-Goals

- Do not block `PUMP_DIRECT_LAUNCH` primary enqueue on creator API latency or failure
- Do not invent migration outcomes not present in source payloads
- Do not enable automated trading from creator gates

## 6) Behavior Contract

### Change A: Async enrich after direct

- **Current:** direct window → policies → enqueue; no creator API call
- **Required:** on successful primary direct enqueue (or immediately after, same task turn without holding the write lock across network I/O), resolve creator id (from curve/mint payload, prior profile row, or a single mint metadata fetch), then profile + history; persist; emit structured log `pump_direct_creator_enrich` with outcome `ok` / `unknown` / `failed` (low-cardinality)
- **Integration:** `PumpIntelligenceWorker` direct branch; `PumpApiClient`; repository profile/history tables
- **Failure:** API failure or missing creator → record unknown/degraded capability; do not roll back the primary alert

### Change B: Material update / operator context

- **Current:** no follow-up creator context on direct alerts
- **Required:** when enrich succeeds, enqueue a budgeted material update or attach creator fields on a follow-up `alert_queued` / analyzer path so operators see launch_count and completed/non-migrated prior-launch summary; when enrich is unknown, show explicit unknown — not blank-as-safe
- **Integration:** `alert_payload` / formatters; respect Argus budgets for any additional trigger

### Change C: Calibrated gates

- **Current:** `quality_confirmed` may suppress serial launchers in decision traces only; attention Telegram still uses viewer/qualify; direct has no creator gate
- **Required:**
  1. Define config keys under `pumpfun.intelligence` (or adjacent) for gate enablement, min samples, max prior launches, max non-completed prior-launch rate (names DegenScope-owned)
  2. Evaluate gates only when creator-history capability is complete; otherwise `unknown` (no silent pass-as-eligible for hard-block mode)
  3. When enabled and evidence supports block, suppress **further** individual Telegram for that mint/creator per documented policy (primary direct already sent may stand; gate applies to subsequent attention/direct windows and/or material updates — document exact timing in implementation)
  4. Soak/calibration: record promotion state; do not ship enabled hard-block defaults without soak evidence in acceptance notes (shadow/log-only default is acceptable if hard-block defaults are off)
- **Integration:** `signals.py` / `alert_payload` enqueue helpers; config validation via Pydantic

## 7) Implementation Rules

- Follow `AGENTS.md`; one lifecycle owner for any shared `httpx` client; no secrets in logs
- PumpTires is vocabulary/reference only
- Prefer reusing `creator_quality_context` and existing tables over parallel schemas

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or direct or creator or quality' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions:

1. Direct primary enqueue succeeds without creator API (mock API down) and still records enrich failure/unknown.
2. Direct primary enqueue + successful enrich persists profile/history and produces operator-visible creator context or material update.
3. With gate enabled and fixture serial/non-migrator history, subsequent delivery is suppressed per policy; with history missing, outcome is `unknown` not invent-suppress (unless config explicitly defines otherwise and tests document it).
4. No PumpTires constants vendored.

## 9) Acceptance Evidence Contract

1. Async enrich after direct is implemented and non-blocking for primary enqueue
2. Operator/material-update path carries creator history or explicit unknown
3. Calibrated gates exist, config-backed, soak posture documented
4. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Async creator enrich after direct | worker/api/repo | tests | full entity graph residual |
| Operator/material creator context | payload/formatter | tests | — |
| Calibrated creator gates | signals/config | tests + soak notes | budget rebase residual |

## 11) Mandatory Claim Verification Gate

Confirm no path blocks `PUMP_DIRECT_LAUNCH` primary solely because creator API is slow/unavailable, and no path treats missing creator history as a successful hard-block without explicit configured policy.

## 12) Post-task verifier

`43_post_task_verification_11e_11h_taxonomy_meta_gate.md` (extended to include `11i`) or runbook row for `11i` under verifier `43`.

## 13) Sibling alignment

- `11d` owns `quality_completed_launches` emission on attention sampler
- `11e` owns operator copy/formatting when creator fields are present
- This prompt owns direct-path enrich + calibrated gates
- Residual (overview): full direct-policy richness; budget rebase; broader Launch Entity Graph features beyond creator launch-history
