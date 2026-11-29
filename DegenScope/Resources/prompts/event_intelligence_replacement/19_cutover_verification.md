# Independent Event Intelligence Cutover Verification

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_19`
- **Task Type:** `verification`
- **Priority:** P0
- **Target Branch/Range:** branch containing prompts `06`–`18`
- **Depends on:** `18` and every family proposed for activation
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-01..09`
- **Owner Intent / Done-when:** bring up the **local evaluation soak stack**, run a **≥1 hour monitored live soak**, then issue GO or NO_GO per event family from independent proof (replay + live evidence)
- **Allowed production change:** tests/replay fixes and **bounded runtime defects proven during the soak**; no family activation or production VPS cutover (prompt `20`)

## 2) Objective and Business Context

Treat implementation completion reports as hypotheses. **This prompt owns operational verification, not just static review:** stand up infra, run DegenScope under evaluation-mode soak config, confirm every component is healthy, watch logs for at least one hour, fix soak-blocking issues, then verify architecture, safety, replay, latency, persistence, and delivery contracts before any cutover.

Prompt `18` lands evaluation mode and soak-oriented config defaults; **this prompt runs the application** and collects live comparison evidence. Prompt `20` activates alert families — do not flip `alert_family_modes` to `live` here.

## 3) Infrastructure & Live Evaluation Soak (mandatory)

**Role:** local dev/ngrok soak operator + independent verifier. You are expected to **clear state, start tunnels and webhooks, deploy/restart the stack, confirm startup, and actively monitor** — not only run pytest and read JSON artifacts.

### 3.1 Prerequisites

- Python 3.12+, Poetry, Redis on `redis://localhost:6379/2` (`redis.is_enabled: true` in `config/config.yaml`)
- Populated `.env` with RPC, Telegram, TwitterFetcher, and docs-auth credentials (see `README.md` § Local development)
- Soak config on the branch under review (prompt `18` §25):
  - `event_intelligence.enabled: true`
  - `evaluation_mode: true`
  - `coordination_enabled: true` with `coordination_suppression_enabled: false`
  - `alert_family_modes`: `evaluation_preview` or `disabled` (no `live` activation)
- Optional: WARP sidecar (`sudo ./scripts/setup_warp_sidecar.sh`) when `SCOPEDEX_IO_PROXY_URL` points at `socks5://127.0.0.1:40000`

### 3.2 Clean-slate ritual (before deploy)

Stop any existing `degenscope --serve` process first, then reset runtime state so soak comparisons are not polluted by prior runs:

```bash
# 1. Application logs + Python/tool caches
poetry run python scripts/clean_cache.py --all

# 2. Redis dedupe/queue/coordination keys (DegenScope uses DB index 2)
redis-cli -n 2 FLUSHDB

# 3. Fresh SQLite authority for evaluation soak (backup optional)
mv -f data/degenscope.db data/degenscope.db.bak.$(date -u +%Y%m%dT%H%M%SZ) 2>/dev/null || true
rm -f data/degenscope.db-wal data/degenscope.db-shm
```

Record backup paths in completion chat. Migrations re-apply via `deploy_development.sh`.

### 3.3 Bring-up sequence (order matters)

```bash
# Terminal A — public HTTPS tunnel (dev server binds :8000)
ngrok http 8000
```

Copy the **HTTPS** ngrok origin (no trailing slash). Update `.env`:

```bash
WEBHOOK_BASE_URL=https://<your-subdomain>.ngrok-free.app
TWITTER_WEBHOOK_BASE_URL=https://<your-subdomain>.ngrok-free.app
# TELEGRAM_WEBHOOK_URL is derived by setup_telegram_webhook.py from WEBHOOK_BASE_URL
```

```bash
# Terminal B — deploy (cleans cache again, installs deps, migrates, starts API)
./scripts/deploy_development.sh
```

After the server is listening:

```bash
# Terminal C — register outbound webhooks (requires running API + updated .env)
poetry run python scripts/setup_telegram_webhook.py
poetry run python scripts/setup_twitterfetcher_webhook.py
```

If `.env` webhook URLs change after registration, **restart** `./scripts/deploy_development.sh` and **re-run both setup scripts**.

### 3.4 Startup confirmation (all must pass before soak clock starts)

| Check | Command / signal | Pass criteria |
| --- | --- | --- |
| Liveness | `curl -sf http://127.0.0.1:8000/health` | `status` healthy |
| Components | `GET /system/status` (basic auth) | `sqlite`, `redis` up; ScopeDex/Gecko/discovery not hard-failed; note expected `rpc_startup_endpoint_unhealthy` if Chainstack fallback key expired (`README.md`) |
| ngrok | ngrok inspector / public URL | Tunnel active; HTTPS matches `.env` |
| Telegram | `setup_telegram_webhook.py` output | `getWebhookInfo` shows correct URL + pending update count acceptable |
| TwitterFetcher | `setup_twitterfetcher_webhook.py` output | default webhook + launchpad monitor registered |
| Evaluation export | logs / status | `EvaluationExportWorker` started; no crash loop on migration `044` |
| Intelligence lifecycle | logs on startup | `event_intelligence` workers wired (dual-lane, market bridge, author alpha recalc, curation ingest if enabled) |

Do **not** start the 1-hour soak clock until every row above is green or explicitly documented as a known non-blocker.

### 3.5 Monitored soak (≥1 hour, poll ≤ every 5 minutes)

For **at least 60 minutes** after successful startup:

1. **Poll logs on a ≤5-minute cadence** — at minimum `logs/degenscope.log`, `logs/errors.log`, and any component log showing webhook, substrate, intelligence, or alerting errors.
2. **Re-check** `GET /system/status` periodically; confirm workers remain registered and Redis/SQLite stay healthy.
3. **Triage and fix** soak-blocking bugs (bounded `src/` fixes allowed when proven by live evidence). Re-run targeted tests and mandatory gates after each fix; restart stack if needed.
4. **Do not** enable `alert_family_modes: live` or `coordination_suppression_enabled: true` to “unblock” soak — that is prompt `20` scope.
5. Record a **soak journal** in completion chat: timestamp, log tail summary, incidents, fixes, and whether live `intelligence_evaluation_comparisons` rows are accumulating.

**Soak success minimum:** no unresolved P0 startup/runtime failure; substrate webhooks ingesting; evaluation comparisons exporting when both legacy and intelligence paths run; no EI Telegram delivery while `evaluation_mode: true`. Scoreboard disagreements with market timeout/failed/not-attempted reasons must classify as `infra_miss` (prompt `25`), not unexplained policy holes. Launchpad-only legacy alerts without EI rows remain **expected** (`launchpad_only_ingress_no_ei`) until prompt `21` widens ingress — not soak NO_GO.

### 3.6 Soak evidence artifacts (refresh after live traffic)

```bash
poetry run python playground/tests/event_intelligence_replay/run_evaluation_scoreboard.py
# Writes playground/out/event_intelligence_cutover/scoreboard.json
# and coordination_gate_candidate.json
```

Spot-check behavior contract §9 link-preview rules on any substrate F2 / catalyst alerts delivered during soak (legacy path remains delivery owner under evaluation mode).

**Anchors:** `README.md` § Local development (ngrok soak), `scripts/deploy_development.sh`, `scripts/clean_cache.py`, `scripts/setup_telegram_webhook.py`, `scripts/setup_twitterfetcher_webhook.py`, `docs/knowledge-base/04-config-and-lifecycle.md` (evaluation soak posture).

## 4) Codebase Anchors

- `.cursor/plans/event_intelligence_core_b73753b0.plan.md`
- `Resources/prompts/event_intelligence_replacement/00_event_intelligence_series_overview.md`
- All upstream `playground/out/` verdicts and `event_intelligence_cutover/scoreboard.json`
- `playground/out/event_intelligence_replay/verdict.json`, `baseline_decisions.json`, `baseline_metrics.json`
- `Resources/prompts/event_intelligence_replacement/01_spike_artifact_reference.md`
- `playground/out/twitter_dual_lane_spike/verdict.json`, `merge_replay.json`, `arrival_latency.json`
- `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md`
- `Resources/prompts/event_intelligence_replacement/05_spike_artifact_reference.md`
- `Resources/prompts/event_intelligence_replacement/25_spike_artifact_reference.md` (market reliability / reason honesty / scoreboard infra labels)
- `playground/out/event_intelligence_latency/stage_budget_verdict.json`, `latency_attribution.json`, `groq_pool_budget.json`, `market_lookup_budget.json`
- `playground/out/ei_market_cold_path_budget_v2/cold_path_budget_v2.json`
- `playground/out/ei_market_timeout_semantics/disposition_matrix.json`
- `playground/out/ei_reason_code_taxonomy/reason_matrix.json`
- `src/degenscope_v2/intelligence/`, legacy substrate, webhook route, lifecycle, persistence, alerting
- Focused tests named by prompts `06`–`18`
- `README.md` (local ngrok soak), `scripts/deploy_development.sh`, `scripts/clean_cache.py`, `scripts/setup_telegram_webhook.py`, `scripts/setup_twitterfetcher_webhook.py`

## 5) Scope Contract

**In:** **local evaluation soak infra** (§3 clean-slate, ngrok, Redis purge, log/cache clear, fresh SQLite, deploy, Telegram + TwitterFetcher webhook registration, component health checks, **≥1 h log watch ≤5 min cadence**, bounded soak fixes); independent code/artifact review; replay rerun; full targeted suites; SLO load; restart/Redis/provider failure behavior during soak; exact-once delivery simulation; per-family/per-chain GO matrix.

**Out:** `alert_family_modes: live` activation (prompt `20`), old-path deletion (`21`), threshold retuning without spike, **production VPS deploy/cutover**, or trusting prior chat claims without live/replay proof.

## 6) Behavior Contract

Issue GO only when:

1. Jupiter abstains; PRE-MINT arms; ANSEM cashtag-wins (`EIR-ANSEM-ANSOM`); retweet-kind `EIR-ANSEM-PASS` abstains under online-association exclusion; required regression corpus passes on the **interpretation** path (`interpretation_decisions.json`).
2. `p95 receipt→decision <=2s` on accepted full-denominator workload; external/provider/queue/delivery buckets remain separate.
3. Role A/S fail closed for tweet-first alert; Role B fail-open is movement + explicit-relation constrained; Role N off hot path.
4. Both tweet arrival orders, material re-eval, restart, and Redis outage preserve facts and exactly-once side effects. New-tweet-only (complete lane alone) must pass via synthetic or live single-lane proof — **absence of an exclusive-account census from prompt `04` is not NO_GO** (`04_spike_artifact_reference.md`).
5. SQLite is authority; no network work in transactions; cancellation/resource cleanup passes.
6. Multi-chain identity/gates pass separately; no pooled Solana result activates BSC/TON.
7. Evaluation mode sends no Telegram and does not mutate TwitterFetcher monitors (ingress is upstream; denylist is local config).
8. Optional narrative/media/author families have their specific upstream PROCEED rows; operator curation integration (`17b`) is export/ingest only.
9. Live Telegram alerts with source tweets show **plain** `fxtwitter.com/.../status/...` URLs (not markdown-embedded `[@handle](url)`) and a **pinned** FxTwitter preview via `LinkPreviewOptions`; Dexscreener/market body links must not steal preview (`03_discrepancy_log.md` 2026-07-13 entry). Soak proof required for substrate F2, EI families, and `SCOPE_CATALYST_CLUSTER_ALERT`.

## 9) Verification Plan

**Order:** complete §3 infra + monitored soak first (or in parallel with static gates only after startup is confirmed). Static gates alone are insufficient for GO.

```bash
# §3 — operational (mandatory before family GO)
poetry run python scripts/clean_cache.py --all
redis-cli -n 2 FLUSHDB
# fresh data/degenscope.db per §3.2, then:
./scripts/deploy_development.sh          # terminal B — after ngrok + .env URLs
poetry run python scripts/setup_telegram_webhook.py
poetry run python scripts/setup_twitterfetcher_webhook.py
curl -sf http://127.0.0.1:8000/health
# soak ≥1 h with log/status polls ≤5 min — see §3.5

# §9 — static / replay gates (run before sign-off; re-run after soak fixes)
poetry run pytest -q tests/test_intelligence_*.py tests/test_groq_role_gates.py tests/test_social_substrate_integration.py tests/test_social_alert_link_preview.py
poetry run python playground/tests/event_intelligence_replay/run_evaluation_scoreboard.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
git diff --check
```

Re-open JSON and verify sample counts/denominators; do not accept parse-only proof. Live soak must produce non-empty runtime comparison evidence when traffic exists, or document explicit zero-traffic HOLD with replay corpus still authoritative (§25).

## 10) Acceptance Evidence Contract

Completion chat provides:

1. **Soak journal** — ngrok URL, webhook registration output, startup checklist (§3.4), poll timestamps for the ≥1 h window, incidents and fixes
2. Findings first, commands/results, artifact hashes/versions, requirement matrix
3. `GO|NO_GO|HOLD` per `SOCIAL_CATALYST_EARLY`, `SOCIAL_MOVE_CONFIRMED`, `NARRATIVE_EMERGENCE`, `HIGH_ALPHA_AUTHOR_SIGNAL`, `SOCIAL_RISK_WARNING`, and operator curation integration (`17b` §24 anchors)

NO_GO if the agent did not run the application, skipped Redis/log/DB clean-slate, failed to register webhooks, or did not monitor logs for at least one hour when infra was available.

## 12) Requirement Traceability

Map every `EIR-*` finding to executable proof and residual owner. Any unexplained failure yields NO_GO for the affected family.

## 13) Mandatory Claim Verification Gate

Re-open every upstream prompt, live path, test, and artifact cited in the GO matrix. Confirm SHAs/config/model versions match the branch under review. Record stale or contradictory evidence in `03_discrepancy_log.md`; never convert HOLD to GO by prose.

## 14) Prompt 01 Spike Consumer Contract

GO criterion “Jupiter abstains” means **replacement pipeline** passes `EIR-JUPITER-DCA` (`matches_expected: true`), not that legacy F2 already abstains (baseline currently `expected_abstain_alerted`). Rerun:

```bash
poetry run python playground/tests/event_intelligence_replay/run_current_baseline.py
```

Compare `baseline_metrics.json` → `gate_summary` and `confusion_buckets` to pre-replacement baseline in `01_spike_artifact_reference.md`. Gate tweet IDs are locked in `corpus_manifest.json` → `required_gate_ids`.

## 15) Prompt 04 Spike Consumer Contract

**Do not re-measure dual-lane lag or re-derive loser-lane behavior during cutover.** Consume `04_spike_artifact_reference.md` and verify live branch against:

- `verdict.json` — both-order / material re-eval PROCEED; `direct_fast_alert_safe` still HOLD unless a newer PROCEED artifact exists
- `merge_replay.json` → `production_anchors` vs live `twitterfetcher.py` (loser must re-eval after prompt `10`)
- `arrival_latency.json` — both orders remain in the GO matrix; lag is evidence, not an SLO substitute

GO criterion 4 (“both tweet arrival orders…”) is satisfied only when prompt `10` tests + live route match these artifacts. Fast-only `alert_now` while HOLD stands is automatic NO_GO for social-first families.

## 16) Prompt 05 Spike Consumer Contract

**Do not re-derive stage budgets, re-soak Groq, or fold provider lag into the internal SLO.** Consume `05_spike_artifact_reference.md`:

| GO / NO_GO input | Locked finding | Cutover rule |
| --- | --- | --- |
| Latency criterion (behavior contract §2) | Current F2 proxy **HOLD** (p95 ≈2187 ms); redesign budgets **PROCEED** | GO only if **enforced-path** p95 ≤2000 ms with failures in denominator |
| Market hot path | One bounded lookup **PROCEED**; multi-stem cascade **HOLD** | NO_GO if hot path still serial multi-stem Dex cascade |
| Groq budget | **PROCEED** (5-org; ~350 ms / ~420 tok envelope) | Re-check live pool health; do not re-litigate org independence |
| Deadline fallback | **PROCEED** | NO_GO if timeout yields silent allow / untracked success |

**Non-blocking residuals (do not NO_GO alone):**
- Empty *historical* F2 `latency_samples` before `09`/`11` instrumentation — require samples from the branch under review instead
- Thin Dex cache-hit census / single cold sample — policy + warm/cold ceilings suffice if enforced
- Gate-corpus workload not a concurrency soak — report concurrency separately; does not invalidate budget PROCEED

Provider dual-lane lag (prompt 04) remains an **external** bucket and must not substitute for receipt→decision proof.

## 17) Prompt 09 Interpretation Scoreboard (consume)

Use `playground/tests/event_intelligence_replay/run_interpretation_pipeline.py` → `interpretation_decisions.json` (not only legacy F2 baseline) for replacement GO proofs:

| Locked row | GO expectation on interpretation path |
| --- | --- |
| `EIR-JUPITER-DCA` | `abstain` (`protocol_product` / not stem `dca`) |
| `EIR-PRE-MINT` | `arm_for_market` |
| `EIR-BYTE-NUTHOUSE` | `alert_now` |
| `EIR-ANSEM-ANSOM` | `alert_now`, selected stem `ANSEM` (cashtag over fuzzy) |
| `EIR-ANSEM-PASS` | `abstain` when `tweet_kind=retweet` (online-association exclusion). Do **not** NO_GO for missing `alert_now` on the retweet-kind row; content pass is covered by original-kind unit tests + `EIR-ANSEM-ANSOM`. See `03_discrepancy_log.md` and amended `09` §14. |

Also verify: `pair_rank_and_gates_ms=150`, `max_market_lookups_on_hot_path=1`, every decision has `LatencyAttribution` + `deterministic_top1` policy ledger, Role A/S fail-closed for `alert_now`.

## 18) Prompt 10 Dual-Lane GO Anchors (landed)

Verify against live code + `tests/test_intelligence_dual_lane.py`:

- Loser lane still substrate-merges with `evaluate_forward_paths=False` **and** always calls `DualLaneRevisionService` (intelligence material re-eval)
- Cross-lane `tweet_dedupe_key` ≠ `intel_revision_eval` claim keys (exactly-once side effects remain separate)
- Fast `alert_now` still HOLD; NT-only synthetic path required (census gap non-blocking)
- Migration `036_groq_evaluations_material_hash` present; Role S claim-scoped by hash
- For this prompt: `event_intelligence.enabled: true` under `evaluation_mode` (prompt `18` soak); default `false` applies only when intelligence stack must not run at all

## 19) Prompt 12 Market-First GO Anchors (landed)

Verify against live code + `tests/test_intelligence_market_bridges.py` + discrepancy entry:

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| Four producers | ScopeDex/Pump/Bags/Gecko enqueue `MarketBridgeService` beside legacy hooks | NO_GO if any active source lacks typed `MarketObservation` consumer |
| CandidatePolicy reuse | Sole rank owner; exclusions before Role B | NO_GO if market path reimplements eligibility or skips `ContentExclusionEngine` |
| Role B stem guard | `role_b_outage_stem_no_fail_open` — stem cannot fail-open to `alert_now` | NO_GO if stem+outage yields live alert |
| Exactly-once | SQLite `intelligence_market_eval_claims` authority; Redis deny → `market_eval_redis_claim_lost` skip | NO_GO if Redis deny still evaluates or SQLite is bypassed |
| Evaluation non-delivery | `alert_now` → `arm_for_market` + `market_first_evaluation_mode_non_delivery` | NO_GO for `SOCIAL_MOVE_CONFIRMED` if EI enqueues Telegram while `evaluation_mode` |
| Lifecycle | Bags/Pump start on `trading OR event_intelligence.enabled` | Report if EI-only cannot observe launches |
| Parallel substrate | F3/reverse/movement callbacks retained | Dual delivery until `20`; deletion only in `21` |

Multi-chain: Solana/BSC/TON identity on Gecko/adapters; Base/Ethereum remain gated-off — do not pool Solana GO into BSC/TON.

## 20) Prompt 13a Narrative GO Anchors (landed)

Verify against live code + `tests/test_intelligence_narratives.py` + discrepancy entry (08c/13a):

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| Algorithm / Role N | 08c all-PROCEED; `streaming_tfidf_v1` threshold `0.15` / window `720` / weight `3.0`; Role N `role_n_narrative_intelligence_v1` / `role_n_schema_v1` / `llama-3.1-8b-instant` max 350 | NO_GO if live path retunes without new spike or Role N returns to `InterpretationPipeline` |
| Hot-path isolation | Coordinator `put_nowait` on `ACCUMULATE_NARRATIVE` only; market pool skips `EventFamily.NARRATIVE` | NO_GO if narrative scheduling blocks token SLO or Role B consumes narrative family events |
| Decision vs delivery | Persist alert/watch/abstain; `telegram_enqueued: false`; mint gate after Role N | `NARRATIVE_EMERGENCE` GO requires prompt `14` product contract + this matrix; decision-only is not delivery GO |
| Restart | Clusterer state + membership hydrate; independence fingerprint rebuild | NO_GO if restart loses cluster identity or double-counts independence |
| Evidence adapters | Catalyst / `meta_mcap_cluster` evidence-only; no re-eligibility | NO_GO if market clusters become a second narrative alert gate |
| Config | `narrative_enabled` default `false` under `event_intelligence` | Do not activate live narrative delivery from 13a alone |

Optional family: `NARRATIVE_EMERGENCE` remains HOLD for **delivery** until `14` + this GO section pass; decision-path PROCEED does not auto-activate stage 3 in prompt `20`.

## 21) Prompt 13b Coordination GO Anchors

Verify against live code + `tests/test_intelligence_coordination.py` + `18` `coordination_gate_candidate.json`:

| GO / NO_GO input | Landed / required contract | Cutover rule |
| --- | --- | --- |
| Sync features | Fingerprint, bursts, topology, class, `coordination_risk` AVAILABLE; Redis fail-open; SQLite authority | NO_GO if features missing or Redis is sole truth |
| Landed paths | `degenscope_v2.intelligence.coordination.*`; migration `039_intelligence_coordination_observations`; `list_recent_coordination_fingerprints` restart rebuild; `EventCoordinator._maybe_record_coordination` records `coordination_*` snapshots | NO_GO if package init eagerly imports service (repository cycle) or snapshots absent on decision path |
| Metadata vs gate | `coordination_suppression_enabled` default false; no Telegram abstain from uncalibrated thresholds | NO_GO if 13b alone enables suppression |
| Organic-control lift | Validation candidate from `18` proves precision lift without erasing labeled organic viral (corpus + `15` labels) | GO only with that proof; else keep metadata-only |
| Latency | CA-window/fingerprint under accepted workload within stage budgets | NO_GO if gate would violate ≤2s enforced path |
| Planes | On-chain risk_metrics joined as separate evidence refs only | NO_GO if wallet clusters are relabeled as Twitter `raid`/`organic` |

Prompt `20` may flip `coordination_suppression_enabled` only after this section GO.

## 22) Prompt 13c Media GO Anchors (landed)

Verify against live code + `tests/test_intelligence_media.py` + `08d_spike_artifact_reference.md` + discrepancy entry (Jupiter product_collision drift):

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| PROCEED stages only | Provenance, video thumb, vision OCR/classification, conflict, async scheduling; ASR EXCLUDED (`asr_status=skipped`) | NO_GO if Whisper/MP4/easyocr present or ASR stage is TODO |
| Hot-path isolation | PENDING EvidenceRef + extraction claim before enqueue; `MediaEvidenceBridge` worker owns fetch/vision | NO_GO if webhook awaits Groq vision or CDN download |
| Collision gate | `product_collision=True` → `content_exclusion` + `modality_conflict` via SQLite-claimed `reevaluate_after_media` | NO_GO if DCA/USDC alone can `alert_now` under collision=true fixtures |
| CA authority | OCR addresses via `try_validate_ca` / `TokenIdentity` (EVM/Solana/TON); invalid format observability only | NO_GO if parallel OCR validator or unverified OCR CA drives alert |
| Coordination handoff | `apply_media_fingerprint` upgrades `coordination_media_similarity`; independence reduced; attention preserved; suppression false | NO_GO if media similarity alone suppresses Telegram before `20` |
| Exactly-once revision | SQLite `intelligence_media_revision_claims` authority; Redis accel only | NO_GO if Redis fail-open is sole dedupe for media re-eval |
| Config | `media_enabled` (shipped true post-13c); requires Groq pool to wire bridge | Report WARN if enabled without pool; soak concurrency at this prompt |

Optional family enrichment: media does not own a product family; GO here is for evidence/revision correctness feeding `14`/`18` scoreboards.

## 23) Prompt 16b Author Alpha GO Anchors (landed)

Verify against live code + `tests/test_intelligence_author_alpha.py` + `16a` spike artifacts + `03_discrepancy_log.md` §2026-07-13 (16b):

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| 16a PROCEED model | `hierarchical_lower_bound_v1`, prior 2.0, half-life 21d, quantile 0.8 | NO_GO if scalar alpha or follower-based ranking appears |
| Hot-path reads | `author_alpha_read_timeout_ms=5.0`; degrade → neutral 0.5, never unsafe allow/block | NO_GO if missing snapshot blocks interpretation or coordinator aborts |
| Observation materialization | `AuthorAlphaRecalculationWorker` from completed `intelligence_signal_outcomes` | NO_GO if parallel author feature store bypasses ledger |
| Dossier vs alpha | `intelligence_author_dossiers` + `profile_context_json` context-only | NO_GO if followers enter posterior weights |
| HOLD semantics | `ESS < 2.0` → per-capability `hold`; excluded retweets not in denominator | NO_GO if HOLD moves production thresholds |
| Alert/subscription | `HIGH_ALPHA_AUTHOR_SIGNAL: disabled`; `author_alpha_enabled: true` for reads/worker | GO for alpha infrastructure; **no** intelligence TF mutation required |
| Operator curation (`17b`) | Curated cross-ref + audit export + Grok dossier ingest | NO_GO if intelligence calls `POST`/`PATCH`/`DELETE` monitors for policy |

Soak: confirm `author_alpha_recalc_worker` processes authors after signal outcomes complete; hot-path p95 read within 5ms budget on seeded DB fixture.

## 24) Prompt 17b Operator Integration GO Anchors (rescoped, landed 2026-07-13)

Verify against `03_discrepancy_log.md` §2026-07-13 (17a/17b rescope) + `17a` `verdict.json`:

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| No intelligence TF mutation | Zero monitor CRUD from intelligence modules | NO_GO if `IntelligenceSubscriptionReconciliationWorker` or equivalent ships |
| Curated cross-ref | Read-only compare vs `accounts.txt` mirror | NO_GO if DegenScope auto-edits curated list |
| Denylist path | `denylist_candidate` export only; operator edits `blocked_authors.json` | NO_GO if runtime auto-denylist API calls |
| Grok dossier ingest | `intelligence_author_dossiers` upsert; Role S lookup | NO_GO if raw Grok prose becomes canonical without structured `dossier_json` |
| Trade/Bags separation | `twitter_monitors` unchanged | NO_GO if intelligence shares trade monitor table |

**Landed modules (consume, do not re-implement):**

- `src/degenscope_v2/intelligence/author_alpha/{audit_service,ingest_service,curation_worker,grok_dossier_parser,curated_accounts,curation_models}.py`
- Lifecycle: `web/main.py` → `AuthorCurationWorker` when `author_dossier_ingest_enabled` or `author_curation_audit_enabled`
- Config keys: `author_curation_audit_*`, `author_dossier_grok_source_path`, `author_dossier_ingest_*`
- Export artifact: `playground/out/author_curation_audit/latest.json`
- Tests: `tests/test_intelligence_author_curation.py` (10 contract proofs)
- Negative grep: no `create_monitor`/`delete_monitor`/`intelligence_author_subscriptions` under `intelligence/author_alpha/`

## 25) Prompt 18 Evaluation Mode GO Anchors (landed 2026-07-13)

Verify against live code + `tests/test_intelligence_evaluation_mode.py` +
`playground/out/event_intelligence_cutover/scoreboard.json`:

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| Side-by-side fanout | Substrate `record_legacy_from_forward_path` (F1/F2) + dual-lane `record_comparison` on material revision | NO_GO if comparisons missing when both paths ran |
| No EI Telegram | `evaluation_mode` + `IntelligenceAlertEnqueue` block + `record_blocked_delivery` metrics | NO_GO if EI enqueues while `evaluation_mode: true` |
| Durable scoreboard | migration `044`; `EvaluationExportWorker` startup + periodic export | NO_GO if restart loses comparison rows (`INSERT OR IGNORE` on `comparison_hash`) |
| Join keys | `(observation_id, material_revision_hash, feature_cutoff_at)`; explicit `legacy_only` / `intelligence_only` / `cutoff_mismatch` | NO_GO if unmatched rows hidden from export |
| 16b/17b columns | `author_credibility_status`, capability statuses, curation fields on comparison rows | UNKNOWN is valid; missingness must not block export |
| Coordination gate | `coordination_gate_candidate.json` from validation-split sweep; `live_suppression_enabled: false` | NO_GO if holdout thresholds promoted or live suppression enabled from 18 |
| Scoreboard status | `status: FAIL` until this prompt issues family GO | Do not treat FAIL as implementation blocker |
| Soak config | `event_intelligence.enabled: true`, `evaluation_mode: true`, `coordination_enabled: true`, families `evaluation_preview` | NO_GO for activation (`20`) if soak ran with `enabled: false` and runtime comparisons empty |

**Landed modules:** `src/degenscope_v2/intelligence/evaluation/*`; repository methods on `IntelligenceRepository`; prune in `PersistenceMaintenanceCoordinator`; CLI `playground/tests/event_intelligence_replay/run_evaluation_scoreboard.py`.

**Residual (non-blocking for 18 sign-off):** `would_suppress_at_json` on `intelligence_signal_outcomes` / coordination evidence is emitted in `coordination_gate_candidate.json` only — live row backfill from soak is optional enrichment for prompt `19` organic-control proof, not a capability blocker.

Replay corpus (`playground/out/event_intelligence_replay/`) remains authoritative for mandatory Jupiter/ANSEM gate rows until live soak comparisons exceed corpus coverage.


## 26) Prompt 26 Soak Feedback Forensics Handoff (landed 2026-07-16)

Consume after dual-delivery soak scoreboard work. Prompt `26` hardened **Event Intelligence only**; legacy F2 cashtag-live-pair delivery remains active until prompt `20`/`21`.

| GO / NO_GO input | Landed contract | Cutover rule |
| --- | --- | --- |
| Equity / major / non-crypto abstain | Role S prompt + aggregator hard-abstain (`non_crypto`, `equity_headline`, `major_asset`); stems `MSTR`/`ASTS`/`IBIT`/`STRF` in `major_crypto_assets.json` | Scoreboard: EI abstain expected; legacy F2 may still fire — do not score as EI false positive |
| Product / LIVE prose | Role S protocol_product rules; pipeline strips product stems without `$`/CA | NO_GO if EI invents cashtag from LIVE/GPT without explicit `$`/CA |
| Reply / sponsor pollution | Aggregator `reply_context_required_abstain` when `context_required && !reply_self_contained` | Treat EI abstain as correct when parent missing |
| Mint-pick dead clones | Lived-book uses `passes_copycat_market_quality_gate` + dormancy/micro floors; soft lineage boosts **only** registry `on_curve_dex_ids` (not meteora/raydium/pumpswap) | NO_GO if migration DEX alone is treated as launchpad proof |
| Movement families | `_movement_gate_abstain` requires non-dormant + upward multi-TF before Move confirmed / Early catalyst | Expect `dormant_no_move` / `movement_gate_*` reason codes on thin books |
| Role S raw JSON | Success + error paths persist `raw_response` via `record_groq_evaluation` | Scoreboard/DB probes may join error rows with non-null `raw_response_json` |
| Content exclusion | Keywords launchpad-webhook only; author denylist global; `working_set_evidence` keyword match disabled | Do not re-enable keyword bleed on corroboration reads |
| Denylist / dossier | `@OnlyHuffy` blocked; `@TrendSpider` sanitized dossier present | Operator-owned; no TF monitor mutation |

**Discrepancy anchors:** `03_discrepancy_log.md` §2026-07-16 (on_curve vs migration; keyword bleed closed; RPC lineage still `unknown-needs-spike`).

**Explicit non-ownership:** Do not edit F2 `pair_resolution.py` / `signal_ranking.py` in cutover verification; dual-delivery cashtag rows remain legacy until family activation.
