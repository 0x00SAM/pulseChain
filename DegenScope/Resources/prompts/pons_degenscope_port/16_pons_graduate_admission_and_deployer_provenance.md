# TASK TITLE: Pons Graduate-Admission Filters — Buy Floor Alignment, Deployer Provenance Gates, Funder Denylist, and Post-Fill Microstructure Observability

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** re-run the
> graduate-vs-rest investigation or recompute lifts unless Mandatory Claim Verification finds an
> artifact missing or contradicted by live modules. Consume the machine-readable artifacts in
> Section 4. **Fail closed on architecture:** if any Codebase Anchor, module name, config key, or
> relationship does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of inventing one. Follow `AGENTS.md` / `CLAUDE.md` for Python style, typing,
> structlog, PersistenceStore authority, lifecycle ownership, and the task completion verification
> gate.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** treat an arbitrary measurement gap as a capability blocker. Do **not** loosen the
> hard-reject min-dev-buy floor because some graduates had `initialBuy < 0.05` (Outcome A ≠
> Outcome B). Do **not** reject deployers solely because wallet age is under one hour (majority of
> graduates share that shape). Do **not** put Blockscout or any new HTTP provenance call on the
> presign critical path or make it block unlock wait start. Do **not** use first-15 trader
> microstructure as a pre-buy admission gate.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_16`
- **Task Type:** `implementation` (admission quality + deployer provenance + post-fill observability from 2026-07-28 graduate contrast investigation)
- **Priority:** P0 (raise sniper win rate / ROI / PnL by allocating capital to graduate-enriched admissions and cutting farm/noise — not by increasing tip or contested RTT tactics)
- **Authoritative inputs:**
  - This prompt (binding)
  - Machine-readable investigation artifacts (Section 4 — **consume**; do not re-derive)
  - Live modules in Codebase Anchors
  - `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` §§4.1–4.2 (tier/filter lock + dump/bundle research) — **reference pattern / strategy authority**, not a runtime import
  - `AGENTS.md` / `CLAUDE.md`
  - `Resources-tracked/prompts/prompt_structure.md` acceptance evidence contract
- **Depends on:** `pons_degenscope_port_04` (presign / unlock / fire moat),
  `pons_degenscope_port_05` (tier classifier + exits + bundle profiler),
  `pons_degenscope_port_11` (creator summary / prior launches ledger),
  `pons_degenscope_port_14` (soak remediation — do not regress gas reserve / exit feed),
  `pons_degenscope_port_15` (centralized `PonsLaunchFilterEngine`, fingerprints, serial creator, Telegram `alert_allowed` contract)
- **Parallel track:** none that edits vault unlock/presign ordering or Telegram reject-alert policy without coordinating with `15`
- **Finding coverage:** `PONS-GRAD-01` … `PONS-GRAD-12` (Investigation Findings Matrix)
- **Owner Intent / Done-when:**
  - Capital buys concentrate on graduate-enriched admissions: configurable **buy minimum tier** aligned with the live T1 separator, while keeping existing hard-reject / serial / recycled / supply gates.
  - Deployer **wallet age** and **funding source** are resolved on the same parallel-to-unlock filter path as today’s rich quality work; age ≥7 days demotes/rejects per config; fresh &lt;1h alone never rejects; provenance unavailable fails open for these new gates only.
  - Operator-curated **funder denylist** (config JSON, startup-loaded) rejects buy+alert when the resolved funder matches — mirror content-exclusion denylist loading patterns, Pons-scoped.
  - Post-fill bundle profiler records unique-buyer / sell-pressure features for soak observability and may bias **existing** bundled/organic exit selection only when claim verification shows a clean seam — never blocks buy.
  - Presign-first + `l1_tick` unlock moat from `04`/`15` is unchanged.
  - After Done-when, run `09_post_task_verification_general.md`.
- **Allowed production change:**
  - `src/degenscope_v2/pons/launch_filter.py` — extend `PonsLaunchFilterEngine.evaluate_launch` with buy-min-tier, provenance, funder denylist gates
  - `src/degenscope_v2/pons/models.py` — extend `LaunchFilterDecision` / `LaunchEnrichment` / `BundleProfile` only as needed for typed provenance and post-fill features
  - New bounded module under `src/degenscope_v2/pons/` for deployer provenance resolution (HTTP Blockscout or RPC-equivalent — claim-verify before choosing)
  - `src/degenscope_v2/core/config.py` — extend `PonsLaunchQualityConfig` (and related) with typed keys below
  - `config/pons/pons.yaml`, `bots/pons-sniper.yaml` — non-secret defaults/overlays
  - New tracked config JSON under `config/pons/` for funder denylist (repo-relative path)
  - `src/degenscope_v2/trading/pons_vault_trader.py` — only if wiring a lifecycle-owned provenance client into the existing parallel filter task; must not change unlock/presign order
  - `src/degenscope_v2/pons/runtime.py` — only if filter decision fields need to flow to alert eligibility without changing Section 2.1 of prompt `15` (no Telegram for rejects)
  - `src/degenscope_v2/trading/pons_bundle_profiler.py`, `pons_post_fill.py` — post-fill feature fields + optional exit bias via existing `is_bundled` / exit engine seams
  - Focused tests under `tests/`
  - Append behavioral entries to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
  - Optional one-line index update in `00_series_overview.md` Generated File List for this prompt id
- **Out of scope:**
  - Recomputing graduate/rest lifts or re-parsing the ponsfamily HAR
  - Loosening `MIN_DEV_BUY_WEI` / hard reject; rejecting wallets solely for age &lt;1h
  - Pre-buy first-15 admission gates; tip / FCFS / mempool changes; Contabo colocation work
  - Telegram messages for rejected launches (structlog + optional ledger events only — prompt `15` §2.1)
  - Blocking presign on provenance HTTP; adding `getLaunchedToken` / logo waits before fire
  - Auto-promoting spike funder addresses into production denylist without writing them into the tracked JSON as operator-curated entries
  - Intelligence / Twitter monitor mutation; Solana fortress/scalping unique-buyer entry filters as a Pons buy gate
  - Changing vault immutable caps or equalizing stake sizes for competitive reasons unrelated to admission

## 2) Objective and Business Context

After a Pons soak that wiped vault capital and EOA gas, operators needed **evidence-backed admission
filters** that favor tokens that bond/graduate and cut farm noise — improving win rate, ROI, and
PnL by **selecting better entries**, not by racing tip or inventing router shortcuts.

A bounded investigation (2026-07-28) built a clean graduated catalog from the ponsfamily HAR,
contrasted **today’s graduates vs 1000+ non-graduates**, then deep-enriched a balanced sample with
deployer wallet age, funding source, and first-15 traders on **both** classes. Artifacts live under
`playground/out/pons_winner_analysis/` (Section 4). Synthesis §4.1 tier lock and §4.2 dump/bundle
research remain authoritative for exits; this prompt only extends **admission** and **post-fill
observability** where the contrast produced spike-verified separators.

**Product goal (binding):** raise the fraction of snipes that look like graduate-enriched
admissions (especially T1 ∧ ¬serial ∧ ¬recycled), demote farmer-aged deployers and denylisted
funders, and instrument post-fill microstructure — without regressing the unlock moat or treating
graduation as sniper PnL proof (Outcome A ≠ Outcome B).

## 3) Investigation Findings Matrix

Treat as **evidence already collected**. Re-open cited modules and artifacts before coding. Do not
recompute unless an artifact is missing or claim verification fails.

| ID | Finding | Evidence summary | Artifact / live signal | Production implication | Evidence status |
| --- | --- | --- | --- | --- | --- |
| `PONS-GRAD-01` | Dev buy ≥0.5 ETH is the strongest non-circular separator | Today grads vs rest: T1 rate ~73% vs ~3.4% (~21× lift); median buy 1.0 vs 0.0 ETH | `compare_summary.json` `t1_dev_rate`, `initial_buy_eth` | Prefer allocating **buy** capital to T1; alerts already use `pons.alerts.launch_min_tier: t1` in `config/pons/pons.yaml` while buys still admit T2/T3 via `tier_from_enrichment` | spike-verified |
| `PONS-GRAD-02` | Hard reject &lt;0.05 remains a correct noise cut | Rest ~77% hard-reject vs grads ~11%; still some Outcome A leakage | `compare_summary.json` `hard_reject_min_dev_rate` | Keep `MIN_DEV_BUY_WEI` / `tier_from_enrichment` hard reject; **do not loosen** | spike-verified |
| `PONS-GRAD-03` | Logo presence does not separate | Logo near-universal both sides | `compare_summary.json` `logo_present_rate` | Do not add logo-only admission; keep logo as T2/T3 ingredient only | spike-verified |
| `PONS-GRAD-04` | Frontend progress/mcap at scrape time is circular for sniping | Grads already at 100% progress | `compare_summary.json` progress lifts; prompt notes in compare | Never gate buy on `graduationProgressPct` | spike-verified |
| `PONS-GRAD-05` | Serial creator ≥2 priors enriched in non-grads | Micro: 18% grads vs 44% rest | `microcompare_actionable.json`; live `max_creator_prior_launches: 2` in `PonsLaunchQualityConfig` / `launch_filter.py` | Keep serial reject; do not raise threshold without new evidence | spike-verified + repo-verified |
| `PONS-GRAD-06` | Recycled logo catalog reuse mildly rest-enriched | Micro: 17% grads vs 24% rest | `microcompare_actionable.json`; live Redis fingerprint store from prompt `15` | Keep `reject_recycled_logo` / social recycle; do not remove | spike-verified + repo-verified |
| `PONS-GRAD-07` | Strongest stacked snipe-time combo: T1 ∧ ¬serial ∧ ¬recycled logo | Micro coverage ~47% grads vs ~14% rest (~3.2×) | `microcompare_actionable.json` `combo_t1_and_not_serial_and_not_recycled_logo` | Encode as **buy_min_tier=t1** (config) stacked on existing serial/fingerprint rejects — not a new parallel engine | spike-verified |
| `PONS-GRAD-08` | Wallet age ≥7d enriched in **non-grads** (farmer-aged EOAs) | Micro: 3% grads vs 30% rest (~0.11×); median ages similar but ge_7d mass differs | `microcompare_actionable.json` `demote_wallet_age_ge_7d`; funding via Blockscout txlist/internal in spike lib | New gate: when age resolved and ≥ configured seconds, reject buy+alert (default 7d); fail-open if unresolved | spike-verified |
| `PONS-GRAD-09` | Fresh wallet &lt;1h is **not** a reject | ~55% grads and ~48% rest | `microcompare_actionable.json` `do_not_reject_fresh_lt_1h_alone` | Forbidden anti-pattern: no `lt_1h` reject | spike-verified |
| `PONS-GRAD-10` | Soft prefer age 1h–7d with T1 | High lift, ~30% grad coverage only | `microcompare_actionable.json` | Optional quality flag / stake annotation only; **not** sole admit gate | spike-verified |
| `PONS-GRAD-11` | Rest-only funders repeat under non-grads | ≥3 hits, 0 winners in micro sample (listed addresses in artifact) | `microcompare_actionable.json` `funding_source.rest_only_funders_ge_3` | Operator-curated denylist JSON checked when funder resolved; seed from artifact addresses only after writing them into tracked config (explicit curation, not silent hardcode in Python) | spike-verified |
| `PONS-GRAD-12` | First-15 external-buy / weth-in lifts were fetch-bias; unique buyers mild | Conditional on ok: external≥3 and weth_in≥0.2 ≈ universal; unique_buy_senders≥3 ~1.5×; ≥5 rare | `microcompare_actionable.json` `first15_*`; live `PonsBundleProfiler` already post-fill only | Extend post-fill profiler metrics + logs; **never** pre-buy gate; optional exit bias only via existing bundled path | spike-verified + repo-verified |

**Investigation method (context only — do not redo):** HAR extract → clean graduated JSON → live compare grads vs rest → `microcompare` deployer funding + first-15 on both arms. Drivers: `playground/tests/pons_winner_analysis.py`, `pons_winner_analysis_lib.py`.

## 4) Codebase Anchors

**Required first-pass:**

- `AGENTS.md` / `CLAUDE.md`
- `src/degenscope_v2/pons/launch_filter.py` — `PonsLaunchFilterEngine.evaluate_launch`, `effective_prior_launch_count`, `_reject_decision`
- `src/degenscope_v2/trading/pons_strategy.py` — `tier_from_enrichment`, `launch_tier_allowed`
- `src/degenscope_v2/pons/constants.py` — `MIN_DEV_BUY_WEI`, `TIER_T1_DEV_BUY_WEI` (and T2/T3 constants)
- `src/degenscope_v2/pons/models.py` — `LaunchFilterDecision`, `LaunchEnrichment`, `BundleProfile`, `CreatorSummary`
- `src/degenscope_v2/pons/enums.py` — `PonsTier`
- `src/degenscope_v2/core/config.py` — `PonsLaunchQualityConfig`, `PonsAlertsConfig.launch_min_tier`, `PonsStrategyConfig`, `PonsBundleProfilerConfig`
- `config/pons/pons.yaml` — `launch_quality`, `strategy`, `alerts.launch_min_tier`, `bundle_profiler`, `exits`
- `bots/pons-sniper.yaml` — overlay stake / trading flags
- `src/degenscope_v2/trading/pons_vault_trader.py` — parallel `evaluate_launch` task during unlock wait; fire gated on `buy_allowed`
- `src/degenscope_v2/pons/runtime.py` — alert enqueue gated on filter `alert_allowed` + `launch_min_tier`
- `src/degenscope_v2/pons/launch_fingerprint.py` — Redis fingerprint fail-closed pattern when `require_redis`
- `src/degenscope_v2/pons/creator_supply_gate.py` — supply ceiling (keep)
- `src/degenscope_v2/trading/pons_bundle_profiler.py` — post-fill first-N unique value&gt;0 senders
- `src/degenscope_v2/trading/pons_post_fill.py` — profiler → `is_bundled` → exit monitor
- `src/degenscope_v2/social/content_exclusion.py` — **Pattern reference** for startup JSON denylist load + frozenset O(1) lookup (adapt for Pons funders; do not import social lane into Pons hot path)
- `src/degenscope_v2/pons/rpc_client.py` — existing long-lived HTTP/RPC ownership patterns
- `src/degenscope_v2/pons/protocol.py` — `LaunchedTokenEvent` fields available at filter time

**Spike artifacts (consume):**

- `playground/out/pons_winner_analysis/compare_summary.json` — full contrast lifts
- `playground/out/pons_winner_analysis/compare_dataset.json` — labeled rows
- `playground/out/pons_winner_analysis/microcompare_summary.json` — raw micro run
- `playground/out/pons_winner_analysis/microcompare_actionable.json` — corrected conditional lifts + recommended stack
- `playground/out/pons_winner_analysis/microcompare_features.jsonl` — per-token provenance/first-15 features
- `playground/out/pons_winner_analysis/graduated_tokens.json` — clean catalog (do not re-extract HAR)
- Spike drivers (read-only reference): `playground/tests/pons_winner_analysis.py`, `pons_winner_analysis_lib.py` — `fetch_deployer_funding`, `micro_comparative_summary`

**Strategy reference (no runtime import):**

- `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` §4.1 filters/tiers; §4.2 dump/bundle; bundle profiler post-fill only

**Sibling prompt contracts:**

- `15_pons_launch_filter_and_social_quality.md` — unified filter, Telegram no-reject-alert, parallel unlock enrich
- `04_vault_trader.md` — presign-first / `l1_tick` invariants
- `03_discrepancy_log.md` — append-only drift

## 5) Scope Contract

### In Scope

- Configurable **buy minimum tier** (default `t1`) applied inside the unified launch filter after `tier_from_enrichment`, so `buy_allowed` requires tier ≥ buy floor while `alert_allowed` continues to respect `pons.alerts.launch_min_tier` (already default `t1`).
- Deployer provenance enrichment (wallet first-seen / age relative to launch time; first inbound funder) on the **existing parallel filter task** path.
- Configured reject when resolved wallet age ≥ threshold (default seven days in seconds).
- Configured funder denylist JSON + reject when funder matches.
- Structured low-cardinality reject reasons and quality flags for the new gates.
- Post-fill profiler extensions for unique buy senders / sell-side pressure metrics already observable from collected swaps; wire into logs/events; optional use of **existing** bundled exit path only.
- Typed config, yaml defaults, focused tests, discrepancy log behavioral entries.

### Out of Scope

- Listed in Task Metadata Out of scope.

### Non-Goals

- Maximizing number of buys; improving contested `fill_minus_gate` via tip or mempool.
- Treating graduation or DexScreener “still hot” as sniper edge.
- Replacing serial/fingerprint/supply gates with provenance-only logic.

## 6) Behavior Contract

### Change 1: Buy minimum tier aligned to graduate T1 separator (P0)

- **Current:** `tier_from_enrichment` admits T1/T2/T3 for buys; `PonsLaunchFilterEngine` sets `buy_allowed` from that admission (subject to serial/fingerprint/supply). `pons.alerts.launch_min_tier` (default `t1`) only floors **Telegram** `PONS_LAUNCH` via `launch_tier_allowed` in runtime — T2/T3 can still buy when quality passes.
- **Required:** Add typed config on `PonsLaunchQualityConfig` (name claim-verify; suggested semantic: buy minimum tier, default `t1`, same allowed values as `launch_min_tier`). After tier classification, if tier is below buy minimum, reject with `buy_allowed=false` and `alert_allowed=false`, low-cardinality reason such as `below_buy_min_tier`. Keep hard-reject and existing quality rejects unchanged. Default must implement `PONS-GRAD-07` stack with live serial/fingerprint gates.
- **Pattern reference:** `degenscope_v2.trading.pons_strategy.launch_tier_allowed` — reuse the same tier-rank comparison already used for alert flooring; do not invent a second ranking table.
- **Integration:** `config/pons/pons.yaml` + `bots/pons-sniper.yaml` overlay; `LaunchFilterDecision.reject_reason`; structlog `pons_buy_rejected` / `pons_launch_filtered` paths already in vault trader / runtime.
- **Risk:** Fewer buys (intentional). Confirm stake yaml currently sets T1/T2/T3 stakes equal — admission floor, not stake resize, is the lever.

### Change 2: Deployer wallet-age gate (P0)

- **Current:** Filter has no deployer first-seen / age notion. Spike resolved age via Robinhood Blockscout account txlist + txlistinternal earliest inbound value.
- **Required:** During `evaluate_launch` (parallel to unlock wait), resolve deployer provenance for `LaunchedTokenEvent.creator`. Compute age as launch reference time minus first inbound funding / first-seen timestamp. If age is **resolved** and ≥ `deployer_min_age_reject_s` (default 604800), reject buy+alert with reason such as `deployer_wallet_age_ge_max`. If provenance is unavailable, timed out, or malformed: **fail open** for this gate only (do not reject). Must **not** reject on age below one hour. Optional: attach quality flag when age in soft-prefer band (1h–7d) for logs only.
- **Launch time reference:** claim-verify best available clock already on the notification/event path (block timestamp via existing RPC helpers, or notification received time). Document chosen reference in discrepancy log if it differs from spike’s `launchedAt` ISO.
- **Pattern reference:** `PonsLaunchFilterEngine.evaluate_launch` parallel task started in `PonsVaultTrader` before unlock wait — provenance must live inside that task (or a sub-await with explicit timeout budget), never before presign and never delaying unlock wait start.
- **HTTP ownership:** If Blockscout HTTP is required, add a lifecycle-owned client (construct once, inject into filter engine, close on shutdown) following `PonsRpcClient` / fingerprint store ownership — no per-launch client. Bound timeout; on timeout fail open for age/funder gates.
- **Risk:** Blockscout 429s — bounded retry/backoff; never fail-closed Redis-style for provenance.

### Change 3: Funder denylist (P0)

- **Current:** No Pons funder denylist. Spike listed rest-only funders in `microcompare_actionable.json`.
- **Required:** Tracked repo-relative JSON (under `config/pons/`) listing checksummed/lowercase funder addresses. Load at process start into an immutable set. Config key on `PonsLaunchQualityConfig` points at that path (portable relative path — never developer laptop absolute). When provenance resolves a funder present in the set, reject buy+alert with reason such as `deployer_funder_denied`. Missing file or empty list = gate inactive (log once). Seed the JSON with the spike’s rest-only funders (≥3 rest, 0 winners) as **operator-curated** entries; do not leave addresses only in Python source.
- **Pattern reference:** `degenscope_v2.social.content_exclusion` blocked-author bundle load — adapt the load/normalize/frozenset pattern into a Pons-local helper; do not couple Pons runtime to Twitter content exclusion.
- **Integration:** Same fail-open if funder unresolved; reject only on positive match.
- **Risk:** False positives if a funder later sponsors graduates — denylist is operator-edited; document in discrepancy log.

### Change 4: Preserve existing quality stack; explicit non-changes (P0)

- **Required:** Keep creator supply gate, serial creator (`max_creator_prior_launches`), recycled logo/social fingerprints, Redis fail-closed when `require_redis`, hardened social counting from prompt `15`, and `MIN_DEV_BUY_WEI` hard reject. Do not add progress/mcap gates. Do not add tip.
- **Pattern reference:** Existing ordered checks inside `evaluate_launch` and `evaluate_initial_buy_supply_gate` / `evaluate_creator_supply_gate` at fire — preserve order unless claim verification shows a safer insertion point for provenance (prefer after tier classify, alongside other quality rejects).

### Change 5: Post-fill microstructure observability (P1)

- **Current:** `PonsBundleProfiler` collects first-N unique value&gt;0 swap senders post-fill, clusters tip+gasLimit, sets `BundleProfile.is_bundled`; `pons_post_fill` starts exit monitor with that flag. Spike first-15 unique-buyer signal is only mildly separating and is not pre-buy-safe.
- **Required:** Extend profiler outputs (typed fields on `BundleProfile` or adjacent event payload) with counts already derivable from collected rows: unique buy senders, sell-side fraction or sell count if side is knowable from existing log decode, competitor-prefix hits if already tagged. Emit structlog `pons_bundle_profiled` with low-cardinality fields. Optionally, when unique buy senders are below a configured soft threshold **and** other bundled signals fire, prefer existing bundled exit path — do **not** invent a new exit reason family unless `PonsExitReason` already has a matching variant and claim verification confirms consumers.
- **Pattern reference:** `PonsBundleProfiler.profile` + `pons_post_fill` bundled branch — extend, do not create a second swap-scan worker.
- **Risk:** Overfitting exit aggression; default soft thresholds off or equal to current bundled behavior unless tests prove safety.

### Change 6: Observability and operator contract (P1)

- **Required:** New reject reasons appear only in structlog / optional ledger events — never on Telegram. Quality flags may flow into internal enrichment for soak forensics. Document config knobs in discrepancy log with rollback (disable buy_min_tier back to `t3`, disable age gate, empty denylist).
- **Pattern reference:** Prompt `15` Telegram Delivery Contract — filtered launches produce no message.

## 7) Spike Contract

- **New spike:** not required for admission defaults — `PROCEED` from existing artifacts in Section 4.
- **Consume matrix rows as PROCEED:** `PONS-GRAD-01`, `02`, `05`, `06`, `07`, `08`, `09`, `11`, `12` (observability only).
- **Soft / non-blocking:** `PONS-GRAD-10` (1h–7d prefer) — flag-only unless owner enables stake coupling later.
- **BLOCKED / do not encode:** progress buckets; fresh-wallet reject; first-15 pre-buy reject; loosening min-dev solely due to Outcome A leakage.
- If Blockscout proves unusable from the Contabo/production host during claim verification, stop provenance reject gates, append discrepancy (`unknown-needs-spike` or host allowlist), and still ship Change 1 (buy_min_tier) + denylist structure (inactive until provenance works).

## 8) Implementation Rules

- Bounded atomic changes; no opportunistic refactors outside Allowed production change.
- Absolute imports `degenscope_v2.*`; strict mypy; structlog event names stable and low-cardinality.
- Secrets stay in `.env`; non-secrets in `config/pons/pons.yaml` / `bots/pons-sniper.yaml` / tracked JSON.
- One lifecycle owner per HTTP/RPC client; register with lifecycle manager; preserve `CancelledError`.
- SQLite remains durable authority; Redis fingerprints remain acceleration/coordination for recycle only — funder denylist is file-backed config, not Redis-only truth.
- Cite `AGENTS.md` for full Python baseline and completion gate.
- Do not promote `playground/tests/pons_winner_analysis*` into `src/` verbatim — adapt contracts only.

## 9) Verification Plan

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q -k "pons_launch_filter or pons_bundle or launch_quality or deployer"
```

**Task-specific assertions:**

- Buy rejected when tier is T2/T3 and buy_min_tier is `t1`, even if logo/socials would pass T2/T3.
- Serial / recycled / supply / hard-reject behavior unchanged in focused tests.
- Wallet age ≥ threshold with resolved provenance → reject; unresolved provenance → allow (other gates permitting).
- Age &lt;1h alone never rejects.
- Funder in denylist → reject; empty denylist → no funder rejects.
- Provenance HTTP timeout does not raise into unlock wait cancellation incorrectly; filter task still completes with fail-open provenance.
- Presign still starts before filter completion; filter awaited only after unlock ready (claim-verify against live `pons_vault_trader.py`).
- Bundle profiler still never runs on buy hot path; new fields appear in post-fill logs/events.
- No Telegram enqueue when new gates reject.

**If verification fails:** record exact failure; separate pre-existing vs new; do not sign off by omission.

## 10) Acceptance Evidence Contract

Follow `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`
and §8 of `Resources-tracked/prompts/prompt_structure.md`.

**Acceptance criteria:**

1. `buy_min_tier` default `t1` live in typed config + yaml; buys below floor rejected with shared filter decision.
2. Deployer age ≥7d reject implemented with fail-open on unresolved provenance; &lt;1h reject absent.
3. Funder denylist JSON tracked, seeded from spike rest-only funders, wired into filter.
4. Post-fill profiler exposes unique-buyer (and related) metrics in logs/events without buy-path use.
5. Prompt `15` Telegram reject silence preserved.
6. Unlock/presign moat preserved (claim-verified against trader).
7. Discrepancy log updated for behavioral defaults and rollback.
8. Mandatory Python gates pass; requirement traceability table completed in the agent report.

## 11) Deliverables

- Implementation in cited modules + config JSON/yaml
- Focused tests for new gates and fail-open provenance
- Discrepancy log entries (buy floor, age gate, denylist seed, rollback)
- Completion chat: findings remapped to shipped behavior; no forensic markdown under `playground/out/`
- Optional: index row for this prompt in `00_series_overview.md`

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Buy floor T1 (`PONS-GRAD-01/07`) | | | |
| Keep hard reject (`PONS-GRAD-02`) | | | |
| Keep serial + recycled (`PONS-GRAD-05/06`) | | | |
| Age ≥7d reject; no &lt;1h reject (`PONS-GRAD-08/09`) | | | |
| Funder denylist (`PONS-GRAD-11`) | | | |
| Post-fill unique-buyer observability (`PONS-GRAD-12`) | | | |
| Presign/unlock moat unchanged | | | |
| No Telegram on rejects (`15`) | | | |

## 13) Mandatory Claim Verification Gate

Before writing or changing a single line of production code, re-open every path and symbol named
in this prompt. Line numbers may have shifted. Confirm:

1. `PonsLaunchFilterEngine.evaluate_launch`, `tier_from_enrichment`, and `launch_tier_allowed`
   signatures and call sites match the live branch.
2. Vault trader still starts the filter task in parallel with unlock wait and only awaits it after
   unlock ready — do not “simplify” into a blocking pre-presign enrich.
3. `PonsLaunchQualityConfig` / `PonsAlertsConfig` / `PonsBundleProfilerConfig` field names match
   live `core/config.py` and `config/pons/pons.yaml`.
4. Required behavior is not already implemented (search for wallet age, funder denylist, buy_min_tier).
5. Artifact paths under `playground/out/pons_winner_analysis/` exist and still support the finding
   ids cited; if missing, stop and ask the owner — do not re-run a multi-hour microcompare unless
   instructed.
6. RH execution model remains sequencer-ordered L2: do not introduce mempool/tip “fixes.”

If any claim disagrees with live code, **stop**, record in
`Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`:

- **Prompt claim**
- **Observed code reality**
- **Proposed adjustment or blocking question**

Ignore unrelated dirty-worktree changes unless they directly conflict with this task.
