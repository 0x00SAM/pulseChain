# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Telegram Feedback and Pump Taxonomy (12a–12e)

## 1) Task Metadata

- **Task Type:** `verification_only`
- **Prompt id:** `production_integrity_remediation_12f`
- **Priority:** `P1`
- **Target Branch/Range:** active branch; only after completed `12a` through `12e` task work is accepted for the subset being verified
- **Stack Surface:** `cross_stack`
- **Owner Intent:** Verify the Telegram feedback + Pump taxonomy bundle, fix only confirmed regressions, and keep the prompt chain aligned with locked owner decisions in `12_telegram_feedback_and_pump_taxonomy_overview.md`

## 2) Objective and Business Context

This is the verification pass for:

- `12a_p0_venue_chain_gating_blocked_dex_and_presets.md`
- `12b_p0_analyzer_enrich_only_dedupe.md`
- `12c_p1_pump_coin_type_creator_snapshot_and_badges.md`
- `12d_p1_holder_concentration_and_operator_message_cleanup.md`
- `12e_p1_curve_progress_pump_link_ux_gainer_pagination_spike.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/production_integrity_remediation/12f_post_task_verification_12a_12e_telegram_pump_gate.md` for the completed 12a through 12e task subset and update any later prompt-pack files or the discrepancy log where needed.

Primary goals:

1. Verify completed work against locked owner decisions, `Telegram_chat_feedbacks.txt`, `prompt_structure.md`, `AGENTS.md` task-completion verification gate, and child prompts.
2. Confirm P0 gates (blocked dex on ScopeDex→Argus, preset disable, BSC fourmeme, analyzer enrich-only) and P1 Pump/operator fixes.
3. Fix only confirmed defects inside the bundle; update `03_discrepancy_log.md` and sibling prompts in place when implementation reality changed.

Prompt-chain alignment rule:

- Continuity updates inside existing prompt-pack files, discrepancy log, and runbook — no separate handoff markdown files.
- Forensic narrative in **chat** only; not `playground/out/*.md`.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `AGENTS.md`, `CLAUDE.md`
- `Resources/prompts/production_integrity_remediation/12_telegram_feedback_and_pump_taxonomy_overview.md`
- `12a` through `12e` prompt paths (this directory)
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`
- `Resources/audits/Telegram_chat_feedbacks.txt`
- `config/scopedex/presets.yaml`, `config/config.yaml`
- `src/degenscope_v2/scopedex/worker.py`, `lineage.py`
- `src/degenscope_v2/pumpfun/parser.py`, `worker.py`, `alert_payload.py`
- `src/degenscope_v2/alerting/message_formatter.py`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `playground/out/pump_coin_type/`, `playground/out/scopedex_gainer_pagination/` (if spikes ran)
- `playground/out/spike_12d_pair_details/` — holder extraction spike (`findings.json`, fixtures); required when verifying `12d`

## 4) Scope Contract

### In Scope

- **AGENTS.md task-completion verification gate:** requirement traceability table (Requirement | Implemented | Verified | Gaps) for every acceptance criterion in verified prompts
- Cross-cutting pass: no scope drift; SQLite/Redis patterns preserved; no duplicate parallel helpers; queue/alert contracts consistent
- Verify task docs, dependencies, anchors, and locked decisions for `12a`–`12e` subset
- Validate blocked dex on Primary path, ETH/Base/TON presets disabled, BSC fourmeme-only, analyzer material-section gate, `PumpCoinTypeSnapshot`, composed coin line + always_all badges, creator material update, holder exclusion, Action Surface rename, hash stripping, curve progress UX, Pump link UX, pagination spike decision
- Python gates: `poetry run mypy src/`, `black --check`, `ruff check`; focused pytest
- Update discrepancy log when `10d` BSC wording or other siblings conflict with `12a` owner rules

### Out of Scope

- Re-opening `11a`–`11i` except regression check (copycat suppress, direct unblock, product_label)
- Production pagination URL changes if spike was HOLD/DEFER
- Enabling trading from alerts

### Non-Goals

- Claiming live soak PASS without post-deploy counters when environment blocked
- Forensic markdown under `playground/out/`

## 5) Behavior Contract

The verification must enforce all of these for the verified subset:

1. **12a:** Meteora DBC/DYN2 and blocked dex ids skip ScopeDex→Argus Primary; ETH/Base/TON listed presets disabled; BSC generic gainers disabled; `bsc_fourmeme_gainers_m5` enabled; four.meme lineage enforced.
2. **12b:** Analyzer enqueues only when material sections added beyond primary (Scope + Pump); `analyzer_skipped_no_material_sections` observable; no duplicate clone pair from feedback fixtures.
3. **12c:** `PumpCoinTypeSnapshot` on payloads; composed `coin_type_display`; always_all dimension block; Creator info via material update; primary never blocked on creator API.
4. **12d:** Holder concentration excludes LP/contracts when identifiable (config `scopedex.holder_concentration.exclude_lp_and_contracts`); spike evidence in `playground/out/spike_12d_pair_details/findings.json` (TON NO-GO = holders unknown); Action Surface uses DexScreener market-scan copy; no `v1|evidence|` hashes in Telegram body; mcap in summary when available.
5. **12e:** Curve progress ≤100% or renamed metric with documented semantics; Pump ticker deeplink to pump.fun (no redundant `Open` line in body); pagination spike artifact with explicit PROCEED/HOLD/DEFER — no silent WS URL change on HOLD.
6. **11* non-regression:** `11a` suppress removal, `11c` direct path, `11e` product_label intact.
7. Python changes follow `AGENTS.md` / `CLAUDE.md`; mandatory gates run or skipped with documented cause.
8. Discrepancy log updated for confirmed drift.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
poetry run pytest tests/ playground/tests/ -k 'scopedex or blocked or lineage or analyzer or pump or coin_type or mayhem or cashback or creator or formatter or holder or concentration or curve_progress or pagination' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "blocked_dex|analyzer_skipped_no_material|PumpCoinTypeSnapshot|coin_type_display|Action Surface|v1\\|evidence\\|" src/degenscope_v2 Resources/prompts/production_integrity_remediation
```

**Assertions:**

- meteoradbc fixture skips Primary enqueue;
- identical primary/heavy does not enqueue analyzer;
- mayhem/cashback fixture shows composed line;
- formatted Telegram lacks evidence hash lines;
- `12d` spike: `findings.json` present; ethereum/bsc/base GO probes; ton NO-GO documented;
- curve progress field sane on attention fixture;
- spike JSON present if `12e` pagination task claimed complete;
- **deeplink pass:** linked `$TICKER` in identity block (Dexscreener for Scope/Bags, pump.fun for Pump/copycat-pump routes); no redundant `Pump.fun: [Open]` in attention body; trade-decision creator prefers X deeplink; known-entity `prior_launches` rows link when enriched; copycat member `launchpad_dex` links to Dexscreener when mint known.

## 7) Deliverables

- Findings-first verification report in **chat** with requirement traceability table per `AGENTS.md`
- Prompt-pack / discrepancy log updates for downstream assumptions
- Python style-baseline compliance note: changed paths, command results, exceptions
- Forensic bundle in chat: policy decisions, operator message samples, failure taxonomy — not disk markdown

## 8) Blocking Conditions

Blocked dex still reaches Primary; ETH/Base/TON young-launchpad presets active; duplicate analyzer clones; missing coin type on Pump alerts; evidence hashes in Telegram; wrong Action Surface copy; curve progress >100% without documented semantics; pagination production change without PROCEED spike; Python baseline violations; skipped mandatory gates without cause; missing AGENTS.md traceability table — any blocks completion.

## 9) Traceability Map

Locked owner decisions + TG-F01–F10 → `12a`–`12e` → tests/spikes/live code → AGENTS.md gates + traceability table → discrepancy log → handoff to future soak/closure prompts.

## 10) Mandatory Claim Verification Gate

Re-verify actual filenames, symbols, tests, spike artifacts, and preset enable flags before marking the bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code, stop, record prompt claim vs observed reality, update `03_discrepancy_log.md`, and list blockers.

## 11) Upstream dependency

Confirm `11*` verifiers `42`/`43` accepted or blockers recorded without invalidating `12*` gates. Do not claim full production Telegram quality PASS until this verifier accepts the completed `12a`–`12e` subset or documents explicit blockers per prompt.
