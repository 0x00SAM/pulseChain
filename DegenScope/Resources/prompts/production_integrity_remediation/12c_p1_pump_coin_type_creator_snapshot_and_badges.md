# TASK TITLE: P1 Pump Coin Type, Creator Snapshot, and Non-Default Badges

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_12c`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `12b` (analyzer dedupe seam); `11i` accepted (async creator material update pattern)
- **Parallel track:** `B`
- **Finding coverage:** `TG-F05`, `TG-F06`
- **Owner Intent / Done-when:** Alerts surface composed coin-type line, explicit non-default badges, and creator info via material update; `PumpCoinTypeSnapshot` typed contract persisted and formatter-ready
- **Allowed production change:** `src/degenscope_v2/pumpfun/parser.py`, `signals.py`, `alert_payload.py`, `worker.py`, `api_client.py`, `repository.py`, `alerting/message_formatter.py`, `config/config.yaml`, focused tests; optional `playground/tests/pump_coin_type_fixture_spike.py`

## 2) Objective and Business Context

Parser already decodes `is_mayhem_mode` and `is_cashback_enabled` on create; Telegram does not show them. Operator wants **Mayhem · Cashback** composed line and **Creator info:** (not “Creator history:”) with profile totals when available. Taxonomy dimensions: mayhem, cashback, fee-sharing, quote pair, charity, lifecycle. Owner: **`always_all`** badges for non-default dimensions; creator enrich on **`material_update`** only (aligns with `11i`, does not block primary).

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Mayhem/cashback in parser | `parser.py` create decode | repo-verified |
| Not in alerts | feedback §9:01 | repo-verified |
| Creator profile rich on pump.fun | feedback ramoona example | unknown-needs-spike for API fields |
| Fee-sharing/charity/quote pair | PRD/taxonomy notes | partial — verify field paths |

## 4) Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`
- `Resources/audits/Telegram_chat_feedbacks.txt`
- `src/degenscope_v2/pumpfun/parser.py` — mayhem/cashback decode
- `src/degenscope_v2/pumpfun/lifecycle.py` — lifecycle projection
- `src/degenscope_v2/pumpfun/api_client.py` — `creator_profile`, mint metadata
- `src/degenscope_v2/pumpfun/worker.py`, `alert_payload.py`, `signals.py`
- `11i_pump_creator_history_enrich_and_calibrated_gates.md` — material update timing
- `playground/tests/pump_coin_type_fixture_spike.py` — create if repo references insufficient

## 5) Scope Contract

### In Scope

- Introduce **`PumpCoinTypeSnapshot`** (frozen dataclass or Pydantic model): fields for mayhem, cashback, fee_sharing, quote_pair, charity, lifecycle_state, capability/unknown per dimension
- **`coin_type_display`:** single composed operator line from non-default dimensions — e.g. `Mayhem · Cashback`; when all default, explicit `Standard` or omit per formatter policy (document choice)
- **`always_all` badges:** list every dimension with explicit value or `default` / `unknown` — operator scan line or bullet block per formatter budget
- Wire parser + lifecycle + API metadata into snapshot at direct/attention enqueue; persist on candidate/alert payload JSON
- **Creator info:** rename operator label; enrich via profile API on material update (`11i`); show launches count, top coin, wallet link, social when present; `unknown` when API fails — not blank
- Optional bounded spike: `poetry run python playground/tests/pump_coin_type_fixture_spike.py` → `playground/out/pump_coin_type/` JSON only

### Out of Scope

- Calibrated creator hard gates (`11i` Change C defaults)
- Trading enablement
- Full Launch Entity Graph

### Non-Goals

- Do not block primary on creator API
- Do not invent fee-sharing/charity without decoded or API evidence
- Do not copy PumpTires thresholds

## 6) Behavior Contract

### Change 1: PumpCoinTypeSnapshot contract

- **Current:** type flags in parse hints only
- **Required:** normalized snapshot on alert payload; version field for replay
- **Integration:** listener/parser → worker → `alert_payload` → formatter

### Change 2: Composed display line

- **Required:** `coin_type_display` string built from snapshot; formatter renders one line under lineage status
- **Owner format:** `Dimension · Dimension` with middle dot separator

### Change 3: always_all badge block

- **Required:** render all six dimensions explicitly even when default/unknown
- **Integration:** `message_formatter.py` Pump families

### Change 4: Creator info material update

- **Required:** primary may show `Creator info: unknown`; material update replaces with facts when enrich succeeds
- **Timing:** `material_update` follow-up only — never delay `PUMP_DIRECT_LAUNCH`
- **Integration:** reuse `11i` async enrich hooks; coordinate label rename with `12d` if shared formatter helper

### Change 5: Creator info embedded deeplinks (completed in formatter pass)

- **Required:** `_format_creator_info_line()` embeds X profile, Solscan wallet, and top-coin pump.fun (or copyable `$TICKER` fallback)
- **Fields:** `creator_x_username`, `creator_wallet_address`, `creator_top_coin_mint`, `creator_top_coin_symbol` on Pump alert view models
- **Integration:** `pumpfun/coin_type.py` `CreatorInfoSnapshot` → `alert_payload.py` → `message_formatter.py`
- **Note:** Shared ticker deeplink via `_format_ticker_line()` / `_format_scope_identity_block(market_link=...)` landed in the same formatter pass; see `12e` for Pump attention redundant `Open` line removal

## 7) Spike Contract (optional)

Run when parser/API field paths for fee-sharing, charity, or quote pair are unverified:

- **Script:** `playground/tests/pump_coin_type_fixture_spike.py`
- **Artifacts:** `playground/out/pump_coin_type/spike_report.json`
- **Decision:** PROCEED rows may land in `src/`; unknown rows stay `unknown` in snapshot, not invented labels

## 8) Implementation Rules

- Follow `AGENTS.md`; `TokenIdentity`-style immutability for snapshot
- Secrets redacted; profile URLs public only
- Spike stays in `playground/tests/` until contract accepted

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'pump and (coin_type or mayhem or cashback or creator or alert_payload)' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
# Optional:
poetry run python playground/tests/pump_coin_type_fixture_spike.py
```

## 10) Acceptance Evidence Contract

1. `PumpCoinTypeSnapshot` typed and persisted on payloads
2. Mayhem/cashback fixtures show composed line + always_all block
3. Creator info material update with profile totals when API returns data
4. Primary never blocked on enrich
5. Python gates pass

## 11) Deliverables

- Snapshot model, worker wiring, formatter lines
- Tests + optional spike JSON
- Chat forensic: operator message samples (redacted), dimension matrix

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| composed_single_line | formatter | snapshot tests | — |
| always_all badges | formatter | fixture | — |
| material_update creator | worker + API | pytest | profile API spike if fields missing |
| fee-sharing/charity/quote | parser/API | spike or tests | defer unknown dims explicitly |
| creator info deeplinks | formatter + snapshot | pytest | — |
| shared ticker deeplink | `_format_scope_identity_block` | `test_deeplink_formatter` | extend to legacy formatters — done |

## 13) Mandatory Claim Verification Gate

Re-open `parser.py` create decode and live Pump alert payloads. Confirm which taxonomy dimensions already exist vs need spike. If `pump_coin_type_fixture_spike.py` absent, create spike before claiming fee-sharing/charity/quote pair paths.
