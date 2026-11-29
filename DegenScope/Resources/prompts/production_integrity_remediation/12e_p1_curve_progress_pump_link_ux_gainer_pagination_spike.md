# TASK TITLE: P1 Curve Progress, Pump Link UX, and Gainer Pagination Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12e`
- **Task Type:** `implementation` (+ bounded spike)
- **Priority:** `P1`
- **Depends on:** `12c` (Pump formatter lines); `12a` (gainer presets context)
- **Parallel track:** `C`
- **Finding coverage:** `TG-F09`, `TG-F10`
- **Owner Intent / Done-when:** Curve progress displays 0–100% bonding semantics; Pump.fun link is single embedded anchor; gainer pagination hypothesis spike completes with PROCEED/HOLD decision before any WS preset expansion
- **Allowed production change:** `src/degenscope_v2/analysis/curve_progress_service.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/scopedex/` (pagination only after spike PROCEED), `playground/tests/scopedex_gainer_pagination_spike.py`

## 2) Objective and Business Context

Feedback: `Curve progress: 9765.0%` is wrong (likely conflated with raw basis points or price change); Pump link shows redundant `Pump.fun` + `Open` lines; gainer alert arrived ~6 minutes late — suspected page-1-only WS ordering. Owner: **`spike_first`** for pagination; fix curve and link UX in production regardless.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Curve progress >100% | feedback §9:13 (9765.0%) | repo-verified |
| Pump link UX | feedback §9:13 | repo-verified |
| Gainer latency | feedback §9:47 | unknown-needs-spike |
| Curve service exists | `analysis/curve_progress_service.py` | repo-verified |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `Resources/audits/Telegram_chat_feedbacks.txt`
- `src/degenscope_v2/analysis/curve_progress_service.py`
- `src/degenscope_v2/pumpfun/alert_payload.py`, `message_formatter.py` — livestream / Pump links
- `src/degenscope_v2/scopedex/client.py`, `worker.py`, `config/scopedex/presets.yaml`
- `playground/tests/scopedex_gainer_pagination_spike.py` — create
- `playground/out/scopedex_gainer_pagination/` — spike artifacts

## 5) Scope Contract

### In Scope

**Production (required):**

- **Curve progress:** audit source of `9765.0%`; normalize to 0–100% bonding-curve completion for Pump alerts; if field is not curve progress, rename operator label (e.g. `Launch progress`) and document semantics — never show >100% without explicit alternate meaning
- **Pump link UX:** single `Pump.fun` markdown link to coin URL; livestream link separate labeled line (e.g. `Livestream`) — not duplicate generic Pump.fun + Open

**Spike (owner spike_first — bounded):**

- Hypothesis: DexScreener WS preset returns page-1 ordering only; deeper gainers appear after pagination/offset
- Script records: preset URL shape, page depth tested, candidate rank delta, timing vs page-1-only baseline
- **PROCEED:** implementation sub-task in same PR or follow-up prompt may add config flag for page depth
- **HOLD/DEFER:** document blocker; do not change production WS URLs without spike verdict

### Out of Scope

- Full ScopeDex transport rewrite
- Trading curve thresholds (`bots/scalping.yaml`)
- ETH/Base/TON preset re-enable

### Non-Goals

- Do not ship pagination URL changes on assumption alone
- Do not hide curve field when unknown — show explicit unknown

## 6) Behavior Contract

### Change 1: Curve progress normalization

- **Current:** attention alert shows implausible percentage
- **Required:** validated 0–100% or renamed metric with correct unit
- **Integration:** curve service → Pump payload → formatter `Market` block

### Change 2: Pump.fun link formatting

- **Current:** `Pump.fun: Open (url)` redundant pattern
- **Required:** single market anchor — linked `$TICKER` → `https://pump.fun/coin/{mint}` via `_format_ticker_line(..., market_link="pumpfun")`; livestream on its own line
- **Status (partial):** redundant `Pump.fun: [Open]` body line removed from `format_pump_attention_message`; identity block ticker is the primary Pump.fun anchor. Keyboard `create_scope_alert_keyboard(market_link="pumpfun")` unchanged. **Still open:** curve progress normalization (Change 1) and gainer pagination spike (Change 3).

### Change 3: Gainer pagination spike

- **Required:** hypothesis matrix in `playground/out/scopedex_gainer_pagination/spike_report.json`
- **Columns:** hypothesis, evidence, action, artifact, result, decision, downstream impact

## 7) Spike Contract

```bash
poetry run python playground/tests/scopedex_gainer_pagination_spike.py
```

- Redacted fixtures only; no production secrets
- Forensic narrative in chat; JSON under `playground/out/scopedex_gainer_pagination/`
- If PROCEED: optional config `scopedex.presets.<id>.ws_page_depth` — validate via Pydantic

## 8) Implementation Rules

- Follow `AGENTS.md`
- Pagination production change **blocked** until spike decision PROCEED

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'curve_progress or pump and (link or livestream or attention)' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run python playground/tests/scopedex_gainer_pagination_spike.py
```

## 10) Acceptance Evidence Contract

1. Curve progress fixtures show ≤100% or renamed metric
2. Pump link UX matches owner format
3. Spike report with decision row for pagination
4. Python gates pass for `src/` changes

## 11) Deliverables

- Curve + formatter fixes
- Spike script + JSON artifact
- Chat forensic: curve root-cause note, link before/after, spike matrix summary

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| curve 0–100% | curve service + formatter | pytest | — |
| Pump link UX | formatter ticker deeplink | `test_deeplink_formatter` + pump attention tests | curve progress still open |
| pagination spike | playground spike | JSON artifact | production WS change only if PROCEED |

## 13) Mandatory Claim Verification Gate

Trace `9765.0%` source in live branch (payload field name and transform). Confirm formatter link helpers before editing. Run pagination spike before adding any second WS subscription URL to presets.
