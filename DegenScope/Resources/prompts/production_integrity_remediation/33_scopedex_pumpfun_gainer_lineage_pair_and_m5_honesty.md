# TASK TITLE: ScopeDex Pumpfun Gainer Admission — Late-Binding Pump API Provenance, Canonical Pool, Stamp-Once

## 0) Hard constraints (read before anything else)

### Retracted / unsafe (do not implement)

An earlier draft proposed treating mint-suffix `*pump` + DexScreener `dexId=pumpswap` as bonding-curve **origin** via venue `_suffix_launchpad_proof_for_venue` alignment.

**Retracted.** Unsafe because:

- PumpSwap is permissionless; vanity `*pump` is not protocol provenance.
- Venue suffix↔aligned-dex proof is a **blocked-dex exemption** only (`scopedex/launchpad_proof.py`).
- Repo policy already rejects graduated registry dex match alone without live origin (`_launchpad_graduation_allowed`; `playground/out/dexscreener_spike/launchpad_origin_probe` documents `permissionless_pumpswap` with `expected_origin: null`).

### Owner amendments (2026-07-18) — binding product rules

1. **Pump API only on ScopeDex discovery→alert admission** (and canonical `pump_swap_pool` from that same call). Do **not** add Pump API re-probes on trade buy/sell / `trading/venue_resolution`, EI/social tweet admit, or keyboard UX.
2. **Late-binding:** Do not call `/coins/{mint}` for every WS candidate. Cheap Dex enrich + materiality filters first; Pump API only for candidates that still need graduated origin after those filters would otherwise allow enqueue.
3. **Stamp once** on enrich/lineage/`alert_queued` so buy/sell and EI reuse stamped launchpad/origin — no recompute in this prompt.
4. **Sequencing hazard (claim-verify against live worker):** Today enrich processing is approximately: Dex snapshot → optional pair-details helpers → **lineage classify** → mint-suffix reject → **venue gate** → **lineage member gate** → `_record_enrichment` (primary / mid / related materiality → Argus enqueue). Venue runs **before** lineage gate apply. Meteora DLMM/DYN enrich pairs often die at `blocked_dex_label` **before** any late origin call. Therefore pool retarget to Pump `pump_swap_pool` (when provenance succeeds) must occur **before** the venue gate that would discard the secondary pair — claim-verify the smallest reorder that satisfies late-binding + venue without admitting permissionless PumpSwap before provenance.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_33`
- **Task Type:** `implementation` (evidence-first; wire Pump API into ScopeDex admission only)
- **Priority:** P0
- **Evidence authorities (do not edit plan file):**
  - Certification: `.cursor/plans/scopedex_gainer_cert_spike_3e56a030.plan.md` + `playground/out/scopedex_gainer_pair_and_admission_cert/`
  - Admission dump: `playground/out/pumpfun_gainers_pipeline_admission_dump/admission_dump.json`
  - Dex pair-details empty launchpad fields: `playground/out/launchpad_origin_contract/spike_report.json`
  - Pump API probe: `playground/out/scopedex_gainer_origin_probe/pump_api_origin_probe.json`
- **Operator symptom:** Sparse Solana ScopeDex m5 gainer Telegram alerts while WS/enrich transport is alive; pumpfun lane mass-skipped at lineage / venue.
- **Depends on (consume, do not re-implement):**
  - `_launchpad_graduation_allowed` / `classify_lineage` / `passes_launchpad_member_gate`
  - `PumpApiClient.mint_payload` on **`PumpfunIntelligenceConfig.frontend_api_base_url`** (default `https://frontend-api-v3.pump.fun`) — **not** a field on top-level `PumpfunConfig`
  - Preset `solana_pumpfun_gainers_m5` (unscoped m5 WS; `expected_launchpad_id: pumpfun` is lane bind only)
  - Live YAML `scopedex.lineage_origin.require_pair_details_when_unscoped: false` (Pydantic model default differs; **config.yaml wins**)
  - 3-band Fresh/Mid/OG (do not retune defaults in this prompt)
- **Finding coverage:** `SDX-GAIN-01` … `SDX-GAIN-19`
- **Owner Intent / Done-when:**
  1. True pump.fun-originated graduated candidates (`program=pump` + bonding curve from Pump API) can pass ScopeDex lineage membership and reach Argus materiality/enqueue on `solana_pumpfun_gainers_m5` without using suffix+PumpSwap as origin.
  2. When the late Pump call returns `pump_swap_pool`, the snapshot used for venue/lineage/enqueue prefers that pool over a Meteora secondary when DexScreener can resolve it — **without a second Pump round-trip**.
  3. Pump API is not called for candidates that already fail cheap Dex materiality for the active band.
  4. Successful provenance is stamped onto the alert path; this prompt does not re-prove origin at trade or EI/social admit.
  5. Bags/LaunchLab scoped `launchpadIds` discovery origin and on-curve `dexId=pumpfun` paths keep working without Pump API.
  6. Permissionless / non-`program=pump` responses do not unlock pumpfun lineage.
- **Allowed production change:**
  - `src/degenscope_v2/scopedex/worker.py` (gate order / deferred origin / stamp on enqueue)
  - `src/degenscope_v2/scopedex/lineage.py` (consume Pump provenance as live origin proof for pumpfun graduation — smallest seam)
  - `src/degenscope_v2/scopedex/client.py` only if pair retarget/re-fetch needs a helper already owned there
  - Optional thin helper under `src/degenscope_v2/pumpfun/` that wraps `mint_payload` → typed provenance result (preferred over duplicating HTTP in worker)
  - Lifecycle wiring in `web/main.py` (or equivalent) to give ScopeDex a **lifecycle-owned** `PumpApiClient` — claim-verify: `ScopeDexWorker` today has **no** Pump client param; `PumpEnrichmentRuntime` owns a client only when pump intelligence is enabled/started — do not assume a shared running client already exists
  - Narrow config under `scopedex.lineage_origin` and/or reuse `PumpfunIntelligenceConfig` URL/token fields
  - Focused tests under `tests/`; discrepancy log; optional probe/cert re-run artifacts
- **Forbidden:** suffix+pumpswap origin; global Meteora allow for `*pump`; Band A/B/OG knob rollback; Pump API at raw WS discovery for all mints; Pump API in `venue_resolution` / buy-sell / EI admit; inventing DexScreener launchpadIds

## 2) Objective and Business Context

### What is broken (probed)

1. Transport works (WS `state=ok`, enrich runs).
2. `solana_pumpfun_gainers_m5` mass-fails lineage with `missing_live_launchpad_origin_proof` / `traditional_venue_only` (admission dump + live `non_launchpad_lineage` logs). PumpSwap rows often **venue-pass** with suffix proof while lineage still fails — that asymmetry is intentional for origin honesty.
3. DexScreener does not supply the origin this gate needs for graduated pumpfun: public tokens/pairs lacked launchpad fields on sampled mints (2026-07-18); Jul-8 `launchpad_origin_contract` found pair-details launchpad fields **0/10**, which is why live YAML disabled `require_pair_details_when_unscoped`.
4. Bags/LaunchLab still get discovery origin from scoped WS `launchpadIds`. Pumpfun m5 cannot use `launchpadIds=pumpfun` (upstream empty).
5. Pump frontend API supplies real discriminators: `program`, `bonding_curve`, `complete`, `pump_swap_pool` (`pump_api_origin_probe.json`). HTTP 200 alone is insufficient (Bags-shaped mint on same host returned `program=meteora_dbc`).
6. Flat enrich m5 (cert Part C) is a **separate** silence class from origin — do not “fix” by retuning Fresh knobs here.

### Product goal

Late-bind first-party Pump provenance into ScopeDex pumpfun gainer admission, prefer API `pump_swap_pool` from that call, stamp results for downstream trust, and keep API spend behind cheap Dex materiality.

## 3) Investigation Findings Matrix

Treat as evidenced hypotheses. Re-verify live symbols before coding. If live code disagrees, stop and record discrepancy.

| ID | Finding | Evidence | Path | Implication |
| --- | --- | --- | --- | --- |
| `SDX-GAIN-01` | Solana gainer WS alive under direct proxy | Cert logs | `scopedex_gainer_pair_and_admission_cert/` | Not total CF outage |
| `SDX-GAIN-02` | Pumpfun m5 preset unscoped; `expected_launchpad_id` does not replace live origin | presets + worker comments | `presets.yaml`; `_preset_requires_pair_details_launchpad_proof` | Bind ≠ origin |
| `SDX-GAIN-03` | Live YAML: `require_pair_details_when_unscoped: false` after empty pair-details launchpad fields | Discrepancy + spike | `config.yaml`; `launchpad_origin_contract/spike_report.json` | Do not re-enable Dex pair-details-as-origin ritual |
| `SDX-GAIN-04` | Jul-17 dump: 20/20 `traditional_venue_only`, admit 0; PumpSwap rows venue-pass + missing origin | Artifact | `admission_dump.json` | Lineage origin gap |
| `SDX-GAIN-05` | Jul-18 cert Part A: 30/30 spike class `true_pump_wrongly_skipped`, admit 0 | Artifact | `pumpfun_discard_sample.json` | **Caveat:** spike class used suffix/pumpswap/inventory heuristics — **not** Pump-API-proven origin. Use as “lane discarded,” not as proof every row is true pumpfun |
| `SDX-GAIN-06` | Venue pass ≠ lineage pass on PumpSwap | Dump | admission_dump.json | Do not weaken lineage to venue |
| `SDX-GAIN-07` | Public Dex tokens/pairs: empty launchpad fields on sampled graduated rows | Live probe 2026-07-18 | chat + origin probe premise | Dex HTTP not origin oracle here |
| `SDX-GAIN-08` | `_launchpad_graduation_allowed` accepts discovery/HTTP launchpad ids or **on-curve** dex only | Live code | `lineage.py` | Need Pump provenance for graduated path |
| `SDX-GAIN-09` | Permissionless pumpswap must not count as origin | Spike policy | `launchpad_origin_probe/` | Keep negatives in tests |
| `SDX-GAIN-10` | Part B: WS hint == enrich 32/32; mint-path best-m5 can diverge | Cert | `pair_identity_matrix.json` | Prefer API pool when known; keep aligned hints |
| `SDX-GAIN-11` | Part C: 0/13 pass current **and** legacy Fresh; all `primary_gate_flat_m5` | Cert | `gate_counterfactual.json` | Separate from origin; no knob rollback here |
| `SDX-GAIN-12` | Live logs: mass `non_launchpad_lineage` on pumpfun preset; Bags/LaunchLab often reach `primary_gate_flat_m5` | `logs/degenscope.log` | soak | Two silence buckets |
| `SDX-GAIN-13` | Pump `/coins/{mint}`: `program`, `bonding_curve`, `pump_swap_pool`, `complete` | Probe | `pump_api_origin_probe.json` | Provenance + canonical pool |
| `SDX-GAIN-14` | 13/13 PumpSwap-enrich dump rows: `pump_swap_pool` matched enrich pair | Probe | same | Prefer API pool when present |
| `SDX-GAIN-15` | Meteora-enrich dump rows: API returned a **different** `pump_swap_pool` | Probe | same | Retarget before venue or venue kills secondary |
| `SDX-GAIN-16` | Same API host can return non-pump `program` (e.g. `meteora_dbc`) | Probe Bags-shaped body | same | Gate on `program`, not HTTP 200 |
| `SDX-GAIN-17` | `PumpApiClient.mint_payload` already implements the route | Live | `pumpfun/api_client.py` | Reuse |
| `SDX-GAIN-18` | `ScopeDexWorker` has no Pump client today; intelligence runtime client is separate and gated | Live | `worker.py` `__init__`; `pumpfun/runtime.py` | Must wire lifecycle ownership deliberately |
| `SDX-GAIN-19` | Live enrich order: classify → **venue** → lineage gate → materiality | Live | `worker.py` enrich paths | Late-binding design must account for venue-before-lineage-gate |

## 4) Spike / Evidence Reference Matrix

| Need | Artifact / module | Notes |
| --- | --- | --- |
| Dex origin dead for graduated pumpfun | `launchpad_origin_contract/spike_report.json`; Jul-18 public API probe | Don’t ritual-spike again |
| Pump provenance + pool match | `scopedex_gainer_origin_probe/pump_api_origin_probe.json` | Re-run if field names drift |
| Permissionless negative policy | `dexscreener_spike/launchpad_origin_probe/` | Tests |
| Discard baselines | admission_dump + cert Part A | Caveat on Part A class label |
| Pair identity | `pair_identity_matrix.json` | WS hint stability |
| Materiality honesty | `gate_counterfactual.json` | No knob rollback |
| Client | `PumpApiClient.mint_payload` | Pattern reference |

## 5) Codebase Anchors (claim-verify before edit)

- `scopedex/worker.py` — enrich path order; `_apply_venue_gate`; `_apply_lineage_gate`; `_record_enrichment`; Argus `alert_queued` payload fields (`primary_launchpad_id`, `launchpad_id`, `market_link`)
- `scopedex/lineage.py` — `_launchpad_graduation_allowed`, `classify_lineage`, `passes_launchpad_member_gate`, `LineageFacts`
- `scopedex/launchpad_proof.py` — venue-only (do not promote)
- `scopedex/venue_gate.py` — `blocked_dex_label` / proof_backed
- `scopedex/client.py` — pair vs mint selection; pair fetch for retarget
- `pumpfun/api_client.py` — `mint_payload`
- `core/config.py` — `PumpfunIntelligenceConfig.frontend_api_base_url` / `api_token`; `ScopeDexLineageOriginConfig` (**defaults ≠ live YAML**)
- `config/config.yaml` — live `scopedex.lineage_origin.*`, `primary_alert_gate`, `mid_age_gainer_gate`
- `config/scopedex/presets.yaml` — `solana_pumpfun_gainers_m5`
- `web/main.py` — where `ScopeDexWorker` and `PumpEnrichmentRuntime` are constructed
- `AGENTS.md` / `CLAUDE.md`

## 6) External Dependencies

- **Pump frontend API** via existing client + intelligence config base URL/token.
- **DexScreener** for discovery + market snapshot + pair retarget fetch — not graduated origin oracle.
- No Gecko requirement for this admission fix.
- Outage: after materiality pass, missing/malformed Pump provenance → **fail closed** for pumpfun graduated membership (same class as missing origin today). Do not invent fail-open.

## 7) Scope Contract

### In scope

- Late-binding Pump provenance into ScopeDex pumpfun gainer admission
- Same-call `pump_swap_pool` preference sequenced so venue cannot discard a true secondary before retarget
- Stamp launchpad/origin/`pump_swap_pool` (as claim-verified fields) on enqueue path
- Lifecycle-owned Pump client wiring for ScopeDex
- Observability (origin ok/fail, pool retarget, materiality skip without API)
- Tests + discrepancy log

### Out of scope

- Trade / EI / social / keyboard Pump re-provenance
- Fresh/Mid/OG numeric retunes
- Suffix+PumpSwap origin
- Re-enabling Dex pair-details as launchpad origin oracle
- Pump API on full WS board before materiality
- Rewriting Bags/LaunchLab scoped discovery

## 8) Behavior Contract

### Change 1: Claim-verify control flow and ownership

- Re-read enrich paths (cache-hit and HTTP) end-to-end; confirm venue before lineage gate apply.
- Confirm live YAML lineage_origin flags (not only Pydantic defaults).
- Confirm `mint_payload` field names still match probe.
- Confirm how to own/inject `PumpApiClient` for ScopeDex without per-request clients and without requiring pump attention shadow runtime to be on.
- **Pattern reference:** §15; `SDX-GAIN-18`, `SDX-GAIN-19`.

### Change 2: Late-binding provenance + gate sequencing

- **Current:** Graduated pumpfun candidates fail missing origin at lineage; Meteora secondaries often fail venue earlier; materiality runs only after both gates.
- **Required:**
  1. On `solana_pumpfun_gainers_m5` (and only claim-verified siblings that share the same missing-origin wall), implement deferred Pump provenance such that:
     - Dex enrich runs first;
     - **Cheap materiality** using existing `evaluate_primary_alert_materiality_gate` / mid-band helpers (same thresholds as `_record_enrichment`) runs on the Dex snapshot **before** Pump API;
     - Candidates failing active-band materiality **must not** call Pump API;
     - Candidates that pass materiality but lack graduated origin then call `mint_payload` once.
  2. Provenance predicates (claim-verify exact strings/fields): at minimum non-empty `bonding_curve` and `program` equal to the API’s pump bonding-curve program value (probe observed `program=pump`). Reject non-pump programs. Do not use HTTP 200 alone. Do not use mint suffix or pumpswap dex as origin.
  3. Feed provenance into lineage so `_launchpad_graduation_allowed` / member gate can pass for `pumpfun` the same *role* as discovery/HTTP launchpad ids (smallest seam: dedicated facts field or equivalent — claim-verify).
  4. If provenance returns `pump_swap_pool` and it differs from the current enrich pair, retarget to that pair (Dex pair fetch / inventory) **before** venue+lineage final apply, then continue. One Pump call only.
  5. On-curve `dexId=pumpfun` continues to unlock without Pump API.
  6. Bags/LaunchLab scoped `launchpadIds` unchanged.
  7. Stamp auditable fields onto enrich context and `alert_queued` (reuse existing `primary_launchpad_id` / `launchpad_id` / `market_link` patterns already used in worker enqueue; add explicit origin source marker claim-verified).
  8. API error/timeout after materiality pass → fail closed for this graduated membership path.
- **Pattern reference:** `_record_enrichment` materiality; `_launchpad_graduation_allowed`; existing enqueue launchpad stamping; `PumpApiClient.mint_payload`.
- **Evidence:** `SDX-GAIN-08`, `13`–`19`, owner §0.

### Change 3: Observability (no knob rollback)

- Structured low-cardinality events/counters: materiality skip (no API), pump_api origin ok/fail/error, pool retarget, lineage/venue outcomes.
- Do not change Band A/B/OG defaults.
- Optional WS vs enrich m5 divergence only if a real WS m5 field exists (claim-verify); otherwise skip.
- **Evidence:** `SDX-GAIN-11`, `SDX-GAIN-12`.

### Change 4: Focused tests

1. Provenance unlocks pumpfun graduated membership for pumpswap dex when `program=pump` + bonding_curve present; without it, still missing-origin / non-member.
2. `program=meteora_dbc` (or other non-pump) does not unlock pumpfun.
3. `*pump` + pumpswap + no provenance still fails origin (permissionless case).
4. Materiality failure ⇒ Pump client not called (mock/assert).
5. When API `pump_swap_pool` differs from Meteora enrich pair, final pair used for venue is the API pool when resolvable.
6. Band A thresholds unchanged (guard).
- **Pattern reference:** existing lineage/venue tests; origin-probe negatives.

### Change 5: Discrepancy log + gates

- Document: Dex cannot prove graduated pumpfun origin; late-binding Pump API does; suffix+pumpswap rejected; stamp-once / no trade-EI re-probe; rollback path.
- `poetry run mypy src/`, `black --check`, `ruff check`, focused pytest.

## 9) Input / Output Contracts

- **Inputs:** Dex `MarketSnapshot`, mint, preset id, optional pair inventory; Pump `mint_payload` only after materiality prefilter.
- **Outputs:** Lineage-eligible pumpfun proof with `origin_source` audit; optional retargeted pair; stamped `alert_queued` launchpad/market fields; or explicit missing-origin / materiality skip without API.
- **Config:** Prefer live `PumpfunIntelligenceConfig` URL/token; add scopedex lineage_origin knobs only if claim verification needs an enable/timeout.

## 10) Implementation Rules

- `AGENTS.md`: `degenscope_v2.*` imports, strict typing, structlog, no `playground/` imports in `src/`.
- One lifecycle-owned HTTP client for Pump calls from ScopeDex; no per-enrich client.
- Do not await Pump API inside SQLite `transactional()`.
- Do not promote venue suffix proof into origin.
- Prefer a small typed provenance helper over copying JSON field parsing into worker.

## 11) Soak / regression checklist

1. Pumpfun gainer samples that pass Dex materiality and Pump `program=pump` begin reaching Argus enqueue (vs admit-0 baselines), without calling Pump API on flat-m5 rejects.
2. Non-pump `program` still blocked.
3. Meteora-hinted true pumpfun retargets to `pump_swap_pool` when API provides it and Dex resolves it, then passes venue.
4. Bags/LaunchLab behavior unchanged.
5. Manual buy from a stamped ScopeDex alert does not require a new Pump provenance call in this slice.
6. Knobs unchanged unless owner amends.

## 12) Acceptance Evidence Contract

Completion chat must include:

1. Traceability for `SDX-GAIN-*` + explicit retraction of suffix+pumpswap origin
2. Exact claim-verified provenance predicates and final enrich gate order (diagram or ordered list)
3. Proof materiality-fail does not call Pump API (test evidence)
4. Stamp fields written on `alert_queued`
5. mypy/black/ruff + focused pytest results
6. Discrepancy-log entry + rollback
7. Residual / spike status — **consume locked handoff**
   [`33_spike_artifact_reference.md`](33_spike_artifact_reference.md);
   do **not** re-label settled rows as open `unknown-needs-spike`

### 12a) Settled post-implementation spikes (2026-07-18) — do not re-open

| Former open item | Verdict | Locked evidence | Production disposition |
| --- | --- | --- | --- |
| Pump API rate limits under enrich concurrency | **rate_limited_observed** (limits are real) | `playground/out/pump_api_rate_limit/spike_report.json` `final_verdict`; `sustained_report.json` (1590 req / 14×429 / `Retry-After: 300`) | Gecko-style RPM throttle + bounded retries; `max_retry_after_seconds` caps CF 300s |
| Auth required for `GET /coins/{mint}` | **Not required** for this read (spike `auth_configured: false`) | same spike reports | Keep optional `api_token`; do not treat missing auth as capability blocker |
| Client wiring ownership | **Settled** | `web/main.py` lifecycle `PumpApiClient` → `ScopeDexWorker` | Independent of attention shadow runtime |
| Field rename risk (`program` / `bonding_curve` / `pump_swap_pool`) | **Settled for this slice** | `pump_api_origin_probe.json` + `origin_provenance.py` | Re-probe only if live payloads diverge |

Remaining soak checklist items in §11 are **measurement / observability** after deploy
(`blocks_implementation: false`). Flat-m5 silence (`SDX-GAIN-11`) stays out of scope.

## 13) Deliverables

- Late-binding ScopeDex Pump provenance + pool retarget sequencing
- Lifecycle client wiring
- Stamp-once on enqueue
- Tests + discrepancy log + completion-chat forensics

## 14) Out-of-Scope Guardrails

- No trade/EI/social/keyboard Pump re-check
- No Band A rollback-as-fix
- No Dex pair-details launchpad fantasy
- No Pump API on every discovered mint before materiality
- No venue-alignment-as-origin

## 15) Mandatory Claim Verification Gate (before any `src/` write)

1. Re-read both enrich paths in `worker.py`; confirm venue vs lineage-gate vs `_record_enrichment` order same-day.
2. Confirm live `config.yaml` `lineage_origin` values (not only Pydantic defaults).
3. Confirm `PumpfunIntelligenceConfig.frontend_api_base_url` / `mint_payload` fields.
4. Confirm `ScopeDexWorker` still lacks a Pump client and plan lifecycle wiring without assuming attention runtime is running.
5. Confirm Bags/LaunchLab still rely on scoped WS `launchpadIds` and must not be forced through Pump API.
6. Confirm Part A `true_pump_wrongly_skipped` is a spike heuristic label, not Pump-API truth.
7. Flag any uncertainty **before** coding; do not implement retracted suffix+pumpswap origin; do not add trade/EI re-provenance.
8. After diff, re-read §0–§7 and refuse scope creep.
