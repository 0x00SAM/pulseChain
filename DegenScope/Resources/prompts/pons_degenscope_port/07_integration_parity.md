# TASK TITLE: Pons Lane Integration Parity — Machine-Checkable Replay vs Spike Oracle

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` — every spike fact and expected shape you need is inlined
> below. **Fail closed:** if any Codebase Anchor, field name, or metric contract does not match
> live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. No MVP, "placeholder until capable", "stub for future", or
> "defer to later prompt" language — wire **complete** behavior.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_07`
- **Task Type:** `implementation` (proven spike semantics already exist; assert parity to them)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding; inlined expected shapes are authoritative)
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (typing, structured logging, PersistenceStore authority, task
    completion verification gate)
- **Depends on:** `pons_degenscope_port_13` (full lane including alert/ledger/operator integration).
  This prompt adds a **machine-checkable parity harness** that replays a launch through the
  ported lane and asserts the produced metrics match the proven spike oracle. It does not add
  new trading behavior.
- **Parallel track:** none that edits the Pons metrics schema, parity harness, or invariant
  assertions in the same files without coordination.
- **Finding coverage:** `PONS-PAR-01` … `PONS-PAR-10` (Investigation Findings Matrix).
- **Owner Intent / Done-when:** A deterministic parity harness replays a launch (from a
  sanitized fixture built from author-provided landing metrics) through the ported Pons lane and
  asserts, machine-checkably, that: (a) required metric fields are emitted with correct
  semantics; (b) the **contested success contract** holds; (c) the **10 hot-path invariants**
  are structurally guaranteed by the code paths; (d) **alert enqueue** (`PONS_*` +
  `alert_queued`) and **ledger round-trip** (creator launch + trade outcome rows via
  `PonsLedgerRepository`) match the oracle fixture; (e) operator **hold** suppresses automated
  dump in a controlled replay case. Quiet rank #1 is explicitly rejected as a contested-success
  signal. **After Done-when, run `09_post_task_verification_general.md` before starting `08`.**
- **Allowed production change:**
  - `src/degenscope_v2/trading/pons_metrics.py` (typed metric contract for the hot path, if not already
    finalized by `04`) — extend, do not fork
  - `src/degenscope_v2/trading/pons_vault_trader.py` — only to ensure required metric fields are emitted
    (no change to fire/unlock timing)
  - `tests/test_pons_parity.py` + `tests/test_pons_invariants.py` + `tests/test_pons_alert_ledger_parity.py`
    (the parity/invariant/alert-ledger suites)
  - `playground/tests/pons_parity_spike.py` → `playground/out/pons_parity_spike/` (replay
    fixture + oracle comparison; machine-readable JSON only)
  - Discrepancy log entry in `03_discrepancy_log.md`
- **Out of scope:** changing buy/fire/unlock timing (`04`), strategy/exit math (`05`), or
  lifecycle wiring (`06`); introducing a new provider; live Contabo soak (`08`); redeploying the
  vault.

## 2) Objective and Business Context

Prompts `02`–`06` port the Pons lane. This prompt proves the port **behaves like the spike** on
a replayable launch — not by eyeballing logs, but with **machine-checkable assertions** against
a spike oracle. The single most important correctness statement for this lane is the **contested
success contract**: on a *contested* launch (multiple snipers racing the same unlock), our fill
must land within a tiny block window of the gate opening **and** we must rank at/near the front.

The synthesis proved this is achievable with the ported semantics. The canonical benchmark is
the **C8E2** case (inlined below): the winner landed at gate `+5` L2 blocks (block `16866620`),
the theoretical gate was `16866618`, and the software ceiling of the ported approach is a `0–2`
block edge over the theoretical gate. A **quiet rank #1** (winning uncontested) is **not** an
acceptance signal — the lane must be validated against a *contested* bar.

## 3) Investigation Findings Matrix

Treat as **hypotheses already evidenced**. Re-open cited modules before coding.

| ID | Finding | Evidence (inlined spike fact) | Production implication |
| --- | --- | --- | --- |
| `PONS-PAR-01` | Parity must be machine-checkable, not narrative | Meta-prompt Phase 1 "Verification Plan — exact commands + expected"; synthesis I2 | Assertions over replay metrics, not log inspection |
| `PONS-PAR-02` | Required metric fields exist and are semantically distinct | V8 spike: `unlock_ready_reason`, `gate_open_l2`, `fill_minus_gate_open_l2`, `our_rank_1based` | Assert presence + semantics of each field |
| `PONS-PAR-03` | `unlock_ready_reason == l1_tick_gate` when unlock mode is `l1_tick` | V8 `l1_tick` proof: `l1_tick ≡ eth_call at gate`, 0 unsafe ticks | Assert reason equals `l1_tick_gate` in `l1_tick` mode |
| `PONS-PAR-04` | Contested success = `fill_minus_gate_open_l2 ≤ 2` AND `our_rank_1based ≤ 2` | Synthesis §16 invariant 10; software ceiling 0–2 over theoretical gate | Both conditions required; quiet rank #1 rejected |
| `PONS-PAR-05` | C8E2 benchmark decomposition | winner `+5` L2 at block `16866620`; gate theoretical `16866618`; software ceiling `0–2` | Oracle fixture encodes this decomposition |
| `PONS-PAR-06` | Fixture may use sanitized replay from author landing metrics | Meta-prompt: fixture may use sanitized replay; inline expected shapes | Build sanitized fixture; expected shapes inlined here |
| `PONS-PAR-07` | 10 hot-path invariants must be structurally asserted | Synthesis §16 invariants | Invariant test suite asserts each |
| `PONS-PAR-08` | Alert enqueue must round-trip to formatter path | Prompt `12` `enqueue_pons_alert` + `alert_queued` | Parity harness asserts `PONS_*` event rows + trigger routing |
| `PONS-PAR-09` | Ledger rows must survive replay | Prompt `11` `PonsLedgerRepository` | Fixture launch → creator launch + trade outcome rows present |
| `PONS-PAR-10` | Operator hold suppresses automated exit in replay | `pons_operator_holds` + `13` consumer | Hold active → dump-watch skip asserted in integration test |

## 4) Spike Reference Matrix

| Change area | Proven semantics / expected shape to port (inlined — do not open External_Projects) | What to reuse from live code |
| --- | --- | --- |
| Required metric fields | `unlock_ready_reason` (str, e.g. `l1_tick_gate`), `gate_open_l2` (int L2 block at gate), `fill_minus_gate_open_l2` (int, fill L2 − gate_open_l2), `our_rank_1based` (int, 1-based landing rank) | metric emit seam in `trading/pons_vault_trader.py` (`04`) |
| Contested success | `fill_minus_gate_open_l2 ≤ 2` AND `our_rank_1based ≤ 2`; quiet rank #1 not acceptance | parity assertions in `tests/` |
| C8E2 oracle | winner `+5` L2 (block `16866620`); gate theoretical `16866618`; software ceiling `0–2` | fixture in `playground/out/pons_parity_spike/` |
| 10 invariants | verbatim list (§10) — structural assertions | `pons/*` modules from `02`–`06` |

Spike rules: machine-readable JSON only under `playground/out/pons_parity_spike/`; forensic
narrative in the completion chat; no runtime import from `External_Projects_to_Reference/`; do
not re-derive the spike conclusions — assert parity to them.

### Inlined expected fixture shape (sanitized replay oracle)

The replay fixture is a sanitized JSON record (no secrets, no live private keys) shaped like:

```json
{
  "case_id": "C8E2",
  "unlock_mode": "l1_tick",
  "unlock_arg_l1": 16866618,
  "gate_open_l2": 16866618,
  "winner_fill_l2": 16866620,
  "winner_edge_l2": 5,
  "software_ceiling_edge_l2": [0, 2],
  "expected": {
    "unlock_ready_reason": "l1_tick_gate",
    "fill_minus_gate_open_l2_max": 2,
    "our_rank_1based_max": 2,
    "contested": true
  }
}
```

Note `winner_edge_l2` (5) is the *observed competitor* edge; the *ported software ceiling* target
is `fill_minus_gate_open_l2 ∈ [0, 2]`. Do not confuse the two: parity asserts **our** software
result, not the historical winner's edge. The `unlock_arg_l1` is an **L1** value and must never
be compared to an L2 block number (invariant 1) — `gate_open_l2` is the L2 anchor for the edge.

## 5) Codebase Anchors

Re-open before editing. Names are the anchors.

**Pons hot path / metrics (from `04`–`06`)**

- `src/degenscope_v2/trading/pons_vault_trader.py` — fire/unlock/presign path; **emits the
  hot-path metrics** (`04` Change 9 / hot-path invariants) — this is the authoritative metric
  source (`gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`)
- `src/degenscope_v2/trading/pons_metrics.py` — optional additive typed record if the trader does
  not already expose a structured value contract (live `rank` ↔ oracle `our_rank_1based`)
- `src/degenscope_v2/pons/runtime.py` — isolated runtime (replay entry into the lane; from `06`)
- `src/degenscope_v2/pons/protocol.py` — CREATE2 / selectors (parity of encoded calldata)

**Alerting / ledger (from `11`–`13`)**

- `src/degenscope_v2/pons/repository.py` — `PonsLedgerRepository` round-trip assertions
- `src/degenscope_v2/pons/alert_enqueue.py` (or `alerting/pons_enqueue.py`) — producer seam
- `src/degenscope_v2/alerting/alert_router.py` — `PONS_ALERT_TRIGGERS` routing
- `src/degenscope_v2/persistence/store.py` — `append_event` `alert_queued` rows for replay

**Persistence / config**

- `src/degenscope_v2/persistence/store.py` — durable metric/decision rows for replay assertion
- `src/degenscope_v2/core/config.py` — `pons.vault.unlock_mode` (`l1_tick`) and related typed knobs

**Test / spike patterns (reuse)**

- existing `tests/` intelligence/trading parity-style suites for structure
- `AGENTS.md` / `CLAUDE.md` (spikes-first; tests assert final contract)

## 6) Scope Contract

### In scope

1. A typed, machine-checkable metric contract on the fill event exposing at minimum:
   `unlock_ready_reason`, `gate_open_l2`, `fill_minus_gate_open_l2`, and `our_rank_1based`
   (alias `rank`). If `04` already emits these, assert/extend; do not duplicate.
2. A deterministic replay harness (`playground/tests/pons_parity_spike.py`) that feeds the
   sanitized C8E2 fixture through the ported lane (or through the trader's metric-computation
   seam) and compares produced metrics to the oracle, writing results to
   `playground/out/pons_parity_spike/`.
3. `tests/test_pons_parity.py` asserting: `unlock_ready_reason == "l1_tick_gate"` in `l1_tick`
   mode; `gate_open_l2` and `fill_minus_gate_open_l2` computed from L2 anchors only; contested
   success contract (`fill_minus_gate_open_l2 ≤ 2` AND `our_rank_1based ≤ 2`); quiet rank #1 is
   **not** counted as contested success.
4. `tests/test_pons_invariants.py` structurally asserting all 10 hot-path invariants against the
   ported code paths (see §10).
5. `tests/test_pons_alert_ledger_parity.py` asserting: replay produces `alert_queued` with
   `trigger` in `PONS_*` family; `pons_creator_launches` + `pons_trade_outcomes` rows for fixture
   token; hold row suppresses automated dump in controlled case.
6. Discrepancy log; source gates.

### Out of scope / Non-goals

- Changing fire/unlock/presign timing or strategy/exit math.
- Live Contabo soak (that is `08`'s final validation, not this parity gate).
- Treating quiet rank #1 as success.
- Any L1-vs-L2 block comparison.

## 7) Behavior Contract

Every Change cites a **Pattern reference**. Implement exactly.

### Change 1: Finalize the typed hot-path metric contract

- **Current:** `04` emits hot-path timing; the exact typed field set consumed by parity may not
  be finalized.
- **Required:** Ensure the trader's emitted metric record (from `04`; if a standalone typed
  record is warranted, add `trading/pons_metrics.py`) exposes `unlock_ready_reason: str`,
  `gate_open_l2: int`, `fill_minus_gate_open_l2: int`, and the 1-based landing rank. The **live**
  field name is `rank` (per `04` / the `00` invariant list); the parity oracle names it
  `our_rank_1based` — alias/reconcile the two, do not introduce a second divergent field.
  `gate_open_l2` is the **L2** block at which the gate opened;
  `fill_minus_gate_open_l2 = fill_l2 − gate_open_l2`. `unlock_ready_reason` records why the fire
  unlocked (e.g. `l1_tick_gate`). Persist the record so replay can assert it. Do **not** compute
  the edge from any L1 value (invariant 1).
- **Pattern reference:** metric emit seam in `trading/pons_vault_trader.py` (`04`);
  `@dataclass(frozen=True, slots=True)` value contract per `AGENTS.md`.

### Change 2: Deterministic replay harness against the C8E2 oracle

- **Current:** No parity harness exists.
- **Required:** Build `playground/tests/pons_parity_spike.py` that loads the sanitized fixture
  (shape inlined in §4), drives the ported lane's metric computation deterministically (mock the
  chain transport at the WSS/HTTP boundary only — never mock the Pons metric logic under test),
  and writes `playground/out/pons_parity_spike/{parity_results,verdict}.json` comparing produced
  vs expected fields. Fixture may be a sanitized replay derived from author-provided landing
  metrics; keep it secret-free.
- **Pattern reference:** spikes-first harness convention in `AGENTS.md`; existing replay-style
  spikes under `playground/tests/` for structure.

### Change 3: Parity assertions (`tests/test_pons_parity.py`)

- **Current:** N/A (new).
- **Required:** Assert, over the replay:
  1. `unlock_ready_reason == "l1_tick_gate"` when `unlock_mode == l1_tick`;
  2. `gate_open_l2` equals the fixture's L2 gate anchor and `fill_minus_gate_open_l2` is derived
     from L2 blocks only;
  3. contested success = `fill_minus_gate_open_l2 ≤ 2` **AND** `our_rank_1based ≤ 2`;
  4. a control case with `contested=false` and `our_rank_1based == 1` is **not** reported as
     contested success (quiet rank #1 rejected).
- **Pattern reference:** existing `tests/` parity assertion style; contested-success contract
  from synthesis §16 invariant 10.

### Change 4: Structural invariant suite (`tests/test_pons_invariants.py`)

- **Current:** N/A (new).
- **Required:** Assert each of the 10 hot-path invariants structurally against the ported code:
  e.g. no `estimate_gas` call on the buy path (assert the trader uses fixed
  `PONS_LANDING_BUY_GAS=350000`); a single in-flight buy nonce (no parallel multi-nonce);
  `tip == 0`; buys route through the vault snipe selector (`0x2587596a`), never a SwapRouter;
  dump-watch subscribes `Approval`(any spender) + `Transfer`-from-creator; presign occurs before
  the unlock wait; the metric record carries all four required fields; and contested success is
  computed per invariant 10. Where an invariant cannot be asserted purely structurally, assert
  it via the replay metrics.
- **Pattern reference:** the ported modules `trading/pons_vault_trader.py`, `pons/protocol.py`,
  `trading/pons_dump_watch.py` (`04`/`05`); invariant list §10.

### Change 4b: Alert + ledger integration parity (`tests/test_pons_alert_ledger_parity.py`)

- **Current:** Parity suite covers hot-path metrics only; alert/ledger/operator paths untested.
- **Required:** Extend the replay harness (or dedicated integration test) to assert end-to-end:
  1. **Alert enqueue:** after fixture launch/fill/exit milestones, SQLite `events` (or equivalent)
     contains `event_type="alert_queued"` with `payload["trigger"]` matching a `PONS_*` family
     defined in prompt `12`; AlertRouter routes without falling through to `TRADE_DECISION`.
  2. **Ledger round-trip:** `PonsLedgerRepository` / store reads return expected
     `pons_creator_launches` row for fixture creator+token; fill produces `pons_trade_outcomes`
     entry row; dump-watch fixture produces `creator_exit_*` fields patched.
  3. **Hold gate:** with `pons_operator_holds.active=1` for fixture token, automated dump-watch
     exit path does **not** fire (operator consumer semantics from `13`).
- Tests may use in-memory/migrated SQLite + mocked chain — no live Telegram required.
- **Pattern reference:** `store.append_event`; prompt `11` ownership table; prompt `13` hold skip.

### Change 5: Discrepancy log + gates

- **Required:** Record any oracle-vs-live mismatch (e.g. a field named differently in live code)
  in `03_discrepancy_log.md` with the resolution, and reconcile names rather than shadowing
  them. Run source gates.
- **Pattern reference:** series `03_discrepancy_log.md` append template (Prompt claim /
  Observed reality / Evidence / Affected prompts / Resolution / Rollback); AGENTS.md
  `poetry run mypy/black/ruff` mandatory source gates; modern pack post-task verifiers
  (`09`/`10`) for PASS/CONDITIONAL_PASS/FAIL emission.

## 8) Input / Output Contracts

### Inputs (logical)

- Sanitized C8E2 replay fixture (shape in §4): `unlock_mode`, `unlock_arg_l1`, `gate_open_l2`,
  `winner_fill_l2`, `winner_edge_l2`, `software_ceiling_edge_l2`, `expected {...}`.
- Ported lane metric-computation seam (from `04`) driven with a mocked chain transport.

### Outputs (logical)

- `playground/out/pons_parity_spike/{parity_results,verdict}.json` (machine-readable).
- Passing parity + invariant test suites.
- Structured logs; no high-cardinality per-launch metric dimensions.

### External dependencies

- None live at test time (chain transport mocked at the boundary). No runtime import from
  `External_Projects_to_Reference/`.

## 9) Integration and Configuration Considerations

- Mock only the transport boundary (WSS/HTTP); never mock the Pons metric/timing logic under
  test — that would void parity.
- `PersistenceStore` remains durable authority for replayed metric rows; do not await network
  work inside `transactional()`.
- `unlock_mode` must be `l1_tick` for the primary parity case; a control case may vary it.
- Reconcile field names with live `trading/pons_metrics.py`; if live uses `rank` vs `our_rank_1based`,
  alias consistently and record it — do not silently diverge.

### Local live integration run (owner posture — prompt `07` dev)

Local deployment is **`scripts/deploy_development.sh`** — it starts both processes with the
**tracked config files** (no overlay band-aids):

| Process | Config | Role |
| --- | --- | --- |
| API (Telegram webhook + operator enqueue) | `config/config.yaml` | Non-Pons pipelines **disabled in config** (Solana, Bags/Pumpfun, ScopeDex/BSC/TON, DexScreener, EI, Twitter substrate, GeckoTerminal, wallet intel, trading/scalping/fortress) |
| Pons sniper (listener + trader + operator consumer) | `bots/pons-sniper.yaml` | `$2/tier stakes, live trading for local integration |

**Capital defaults (`config/pons/pons.yaml` + `bots/pons-sniper.yaml`, 2026-07-24):**

- `stake_weth_t1/t2/t3` and `max_weth_per_snipe`: `1100000000000000` wei (`0.0011 ETH` ≈ $2)
- `depth.eoa_gas_reserve_wei`: `550000000000000` wei (`0.00055 ETH` ≈ $1 signing-EOA reserve)
- Reserve enforcement: `PonsVaultTrader._ensure_eoa_gas_headroom()` skips buy/dump when
  `eth_getBalance(EOA) < reserve + gas * maxFeePerGas` (fail closed; structured log
  `pons_eoa_gas_reserve_insufficient`).
- Vault WETH spends come from the sniper vault balance (~$8 owner posture); native ETH on the
  signing EOA (~$4) pays transaction gas only.

**Deploy workflow (mandatory ngrok + webhook):**

1. Start ngrok **before** `./scripts/deploy_development.sh`:

   ```bash
   ngrok http 8000
   ```

2. Export the ngrok HTTPS origin (no path) in `.env` or shell:

   ```bash
   export WEBHOOK_BASE_URL=https://<NGROK_SUBDOMAIN>.ngrok-free.app
   ```

3. Run the deploy script (registers webhook, starts Pons sniper + API):

   ```bash
   ./scripts/deploy_development.sh
   ```

   The script calls `scripts/setup_telegram_webhook.py` using `WEBHOOK_BASE_URL` +
   `TELEGRAM_SECRET_TOKEN`. Required env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_SECRET_TOKEN`,
   `TRADING_PRIVATE_KEY`, `WEBHOOK_BASE_URL`.

4. If ngrok restarts and the URL changes, update `WEBHOOK_BASE_URL` and re-run:

   ```bash
   poetry run python scripts/setup_telegram_webhook.py
   ```

5. Both processes share SQLite at `data/degenscope.db` (repo default). Pons sniper logs to
   `logs/pons-sniper.log`.

**Re-enable full-stack pipelines** before Contabo prod soak: restore `enabled: true` flags in
`config/config.yaml` (see header comment) and set prod Pons trading posture in
`bots/pons-sniper.yaml` / `.env` per prompt `08`.

## 10) Implementation Rules

1. Parity is machine-checkable: assertions over produced metrics/fixtures, not log inspection.
2. Never compare an L1 value (`unlock_arg_l1`) to an L2 block — the edge is L2 anchored.
3. Quiet rank #1 is never contested-success; both `fill_minus_gate_open_l2 ≤ 2` and
   `our_rank_1based ≤ 2` are required.
4. Absolute package imports; strict typing; `structlog` event names; reuse existing test/spike
   patterns.
5. Follow the `AGENTS.md` task completion verification gate; forensic narrative in the
   completion chat; machine-readable JSON only under `playground/out/pons_parity_spike/`.

### Ten hot-path invariants (verbatim — assert each)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when vault env set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump`.
8. Always presign buy before unlock wait; fire immediately on `l1_tick_gate`.
9. Always structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` — not quiet
    rank #1.

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. Metric record exposes `unlock_ready_reason`, `gate_open_l2`, `fill_minus_gate_open_l2`,
   `our_rank_1based` with correct types and L2-anchored edge semantics.
2. Replay harness reproduces the C8E2 oracle comparison to
   `playground/out/pons_parity_spike/verdict.json` with a `proceed` verdict.
3. Parity tests assert `unlock_ready_reason == "l1_tick_gate"` in `l1_tick` mode and the
   contested success contract (`fill_minus_gate_open_l2 ≤ 2` AND `our_rank_1based ≤ 2`).
4. Control case: `contested=false` + `our_rank_1based == 1` is **not** contested success.
5. Invariant suite asserts all 10 hot-path invariants (structurally or via replay).
6. Alert/ledger parity suite passes (`test_pons_alert_ledger_parity.py`).
7. Discrepancy log updated with any field-name reconciliation; gates clean.

### Verification plan (run and paste output in completion chat)

**Machine parity harness (default prompt `07` contract):**

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_parity.py tests/test_pons_invariants.py tests/test_pons_alert_ledger_parity.py -q
poetry run python playground/tests/pons_parity_spike.py
```

**Optional local live integration soak (after parity green; requires ngrok):**

```bash
# Terminal 1 — ngrok (keep running)
ngrok http 8000

# Terminal 2 — export WEBHOOK_BASE_URL=https://<subdomain>.ngrok-free.app then:
./scripts/deploy_development.sh
```

- **Expected:** `mypy` — `Success: no issues found`; `black --check` — no reformat; `ruff
  check` — `All checks passed!`; `pytest` — listed tests pass, exit `0`; the spike prints/writes
  a `proceed` verdict to `playground/out/pons_parity_spike/verdict.json`.
- Record every skipped/pre-existing failure with cause.

## 12) Rollback and Deliverables

### Rollback

- The parity harness and tests are non-runtime (test/spike only) — rollback is removing the
  suites; no production behavior toggles are introduced here except any additive metric field,
  which is guarded by a config flag if it changes emission volume.

### Deliverables

1. Finalized typed metric contract in `trading/pons_metrics.py` (additive if needed).
2. Replay harness + `playground/out/pons_parity_spike/{parity_results,verdict}.json`.
3. `tests/test_pons_parity.py` + `tests/test_pons_invariants.py` +
   `tests/test_pons_alert_ledger_parity.py`.
4. `03_discrepancy_log.md` entry for prompt `07`.
5. Completion chat: investigation confirmation, `AGENTS.md` requirement-traceability table,
   verification summary (commands + results), residual risks. Then proceed to
   `09_post_task_verification_general.md` before `08`.

## 13) Mandatory Claim Verification Gate

Before writing a single line of production code, confirm against live code:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Open `trading/pons_metrics.py` and `trading/pons_vault_trader.py` and confirm which of
   `unlock_ready_reason`, `gate_open_l2`, `fill_minus_gate_open_l2`, `our_rank_1based`/`rank`
   already exist and their exact names/types; reconcile the parity harness to live names.
3. Confirm the trader computes the edge from **L2** anchors only and never compares to an L1
   `unlock_arg` (invariant 1).
4. Confirm the buy path uses fixed `PONS_LANDING_BUY_GAS=350000` (no `estimate_gas`), `tip=0`,
   single-nonce, and the vault snipe selector `0x2587596a` (not a SwapRouter).
5. Confirm the dump-watch subscription topics (`Approval` any-spender + `Transfer`-from-creator)
   from `05` for the invariant suite.
6. Confirm the runtime seam (`pons/runtime.py`) or trader seam that the replay harness drives,
   and the `PersistenceStore` rows to assert against.
7. Flag any discrepancy, stale claim, or missing field in `03_discrepancy_log.md` **before**
   implementing. Do not invent metric fields, oracle values, or invariants beyond those inlined.
   If a Pattern reference target does not exist or differs, stop that slice, record it, and
   choose the nearest proven seam.

Every statement here is verifiable against the current repository and the inlined C8E2 oracle.
Treat unverified assumptions as blockers, not implementation licenses.
