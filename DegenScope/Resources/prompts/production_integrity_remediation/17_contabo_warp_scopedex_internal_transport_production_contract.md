# Contabo WARP ScopeDex Internal Transport Production Contract

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_17`
- **Priority:** P0 (Contabo production blocker — ScopeDex worker cannot start)
- **Incident reference:** Contabo VPS ScopeDex ingest failure (`scopedex_worker_start_blocked` / `ScopeDexBrowserTransportBlocked` on browser prefetch); investigation artifacts under gitignored `playground/out/warp_dex_transport_spike/` and `playground/tests/` (local reference only — not committed)
- **Finding coverage:** WARP-CONTABO-01 through WARP-CONTABO-08, WARP-LAUNCHPAD-01 through WARP-LAUNCHPAD-04, WARP-IMPL-01 through WARP-IMPL-03, WARP-ARTIFACT-01 (Investigation Findings Matrix below)
- **Depends on:** `08a`, `10b`, `10d`, `04_local_soak_deploy_and_lifecycle_ops`; consumes spike artifacts from WARP transport investigation (v1→v3 + launchpad pair-details follow-up probe); does **not** depend on residential proxy work
- **Primary output:** production ScopeDex internal DexScreener transport that starts and runs on Contabo by routing **curl_cffi internal lanes** through a configured SOCKS proxy (WARP proxy mode), while keeping **public** `api.dexscreener.com` HTTP/WS lanes direct
- **Allowed production change:** bounded `scopedex/client.py`, `scopedex/worker.py` (wiring only if needed), `core/config.py`, `config/config.yaml`, `.env.production.example` (already partially documents env var — verify live), `web/main.py` client construction, `tests/test_scopedex_contracts.py` (extend only if contracts expand), `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` (WARP sidecar ops section), optional entry in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Explicit sequencing:** Part A spikes and Contabo transport investigation are **complete**. This prompt is Part B production implementation only. The implementer must **not** SSH to Contabo, re-run transport spikes, or treat Contabo connectivity as a task gate — all conclusions needed for coding are in this document and the Investigation Findings Matrix below.

## Implementer Boundaries (read first)

- **Do not connect to Contabo** for investigation, spike re-runs, or sign-off. Contabo egress was already characterized; results are embedded below.
- **Implement from confirmed patterns** in this prompt: single `proxy_url` on all three curl_cffi internal lanes; public `api.dexscreener.com` stays direct; WARP is an ops sidecar, not in-process `src/` lifecycle.
- **Verify locally:** unit tests, mypy/black/ruff, and code review against the findings matrix. Optional **local soak** (run `degenscope --serve` with a local WARP sidecar and `SCOPEDEX_PROXY_URL` set) is encouraged for stability observation — not a mandatory acceptance gate.
- **Deploy manual** documents Contabo ops for the owner/operator; writing that section is in scope; executing it on Contabo is not part of implementer sign-off.

## Investigation Findings Matrix

All rows below are **authoritative spike conclusions** from the completed Part A investigation. Gitignored copies may exist under `playground/out/warp_dex_transport_spike/` on the investigation machine — **not committed to git**. Implement from this prompt’s Spike Evidence Pack; do not re-run spikes or connect to Contabo.

| Finding id | Finding | Evidence | Spike / artifact | Implication for production |
|---|---|---|---|---|
| WARP-CONTABO-01 | Contabo direct browser prefetch is blocked | Contabo `egress=direct` prefetch **403**; worker cannot pass `prefetch_browser_session_async` without proxy | `spike_report.json` v3 → `summary.by_egress.direct.prefetch_status`; `spike_contabo_warp_dexscreener_transport.py` → `_probe_egress` prefetch probe | **WARP (or equivalent SOCKS proxy) is required on Contabo** for `dexscreener.com` browser prefetch — this is the production startup gate |
| WARP-CONTABO-02 | WARP restores prefetch on Contabo | Contabo `egress=warp` prefetch **200**; cookies include `DS-Country`, `__cf_bm` | `spike_report.json` → `summary.by_egress.warp.prefetch_status`; `launchpad_pair_details_probe_contabo_warp.json` → `prefetch.status_code` | Production must set `SCOPEDEX_PROXY_URL` (or equivalent config) to local WARP SOCKS when running on Contabo |
| WARP-CONTABO-03 | `io.dexscreener.com` pair-details works on Contabo even direct | Contabo direct pair-details **200** for all static probes; local direct also **200** | `spike_report.json` → `pair_details_statuses`; `launchpad_pair_details_probe_local_direct.json` | **Do not claim** `io.dexscreener.com` is dead on Contabo direct egress; proxy is still recommended for operational simplicity but not because io is blocked |
| WARP-CONTABO-04 | `io.dexscreener.com` screener WS is reachable on Contabo (direct and WARP in isolation) | Spike v3 direct egress: prefetch **403** but WS presets still usable (~510 candidates); WARP egress also usable (~502 candidates) | `spike_report.json` → `by_egress.direct.ws_*`, `by_egress.warp.ws_*` | Spike WS probes run independently of production startup; **production** still requires prefetch **200** before `_discover_loop` tasks start — io WS being reachable does not bypass the startup gate |
| WARP-CONTABO-05 | Public `api.dexscreener.com` lanes work direct without WARP | Public HTTP search/token-profiles **200**; public boost/profile WS connects on Contabo direct | `spike_report.json` → `public_probes`, `summary.public_http_ok`, `summary.public_ws_ok` | **Must not** route httpx public enrich or `DexScreenerEventsListener` websockets through WARP; keep direct |
| WARP-CONTABO-06 | Split routing (WARP prefetch only, io direct) is optional; uniform internal proxy is simpler | Spike v3 top-level `split_warp_prefetch_io_direct_ok: true` for pair-details under split probe; `summary.by_egress.split_warp_prefetch_io_direct` shows `ws_any_usable: false` (limited split WS sub-probe — not production proof) | `spike_report.json` → `summary.recommendation`, `summary.warp_routing_policy`, `summary.by_egress.split_warp_prefetch_io_direct` | Default production design: **one `proxy_url` on all curl_cffi internal lanes** (prefetch, WS, pair-details). Do not build split-routing config unless owner-directed post-deploy measurement on Contabo proves a regression |
| WARP-CONTABO-07 | Portable WARP binary works on Contabo when deployed to VPS playground path | Investigation checkout: `playground/bin/warp` listening on `socks5://127.0.0.1:40000` on VPS `vmi2738153` | `spike_report.json` → `warp_bootstrap`; `launchpad_pair_details_probe_contabo_warp.json` → `summary.warp_bootstrap` | Ops sidecar required; app consumes proxy URL only. **Do not assume `git pull` delivers the binary** — see WARP-ARTIFACT-01 |
| WARP-CONTABO-08 | WARP egress is Cloudflare datacenter, not residential | Cloudflare trace via spike shows WARP path; distinct from previously discussed residential proxy plans | Spike trace probes in `spike_contabo_warp_dexscreener_transport.py` | Document in deploy manual: WARP solves **datacenter IP block on dexscreener.com**, not residential identity rotation |
| WARP-LAUNCHPAD-01 | `pair-details/v4` does not expose launchpad origin for real production pairs | Five pairs sourced from local `data/degenscope.db` and `logs/scopedex.log` returned **200** but **zero** `launchpadIds` / `launchpad.id` via production walker locally, Contabo direct, and Contabo WARP | `launchpad_pair_details_probe_local_direct.json`; `launchpad_pair_details_probe_contabo_warp.json`; spike module `spike_launchpad_pair_details_probe.py` | **Out of scope** to “fix” launchpad origin by changing WARP routing; pair-details is holders-primary per `client.py` docstring on `_fetch_pair_details_payload` |
| WARP-LAUNCHPAD-02 | Public HTTP pair records also lacked launchpadIds for tested graduated pairs | Same probe artifacts → `public_api.launchpad_ids: []` for all five pairs | `launchpad_pair_details_probe_*.json` | Do not expect public enrich alone to populate `http_launchpad_ids` for graduated pairs |
| WARP-LAUNCHPAD-03 | ScopeDex lineage launchpad proof uses WS discovery + registry, not pair-details fields | Logs/DB: `scopedex_lineage_decision_classified` with `http_origin` and `live_launchpad_origin_proof` while snapshot `launchpad_origin` empty; discovery evidence contains `candidate_launchpad_ids` from preset WS filters | `logs/scopedex.log`; `evidence_records` scopedex_ws_observation rows; `lineage.py` → `_launchpad_graduation_allowed`, `_extract_discovery_launchpad_ids` | WARP transport work must **not** regress lineage/discovered launchpad hints; missing pair-details launchpad is a **separate** contract already mitigated by `route_missing_origin_to_og_lane` |
| WARP-LAUNCHPAD-04 | Catch-all preset still *expects* pair-details proof by design | `solana_launchpad_gainers_m5` WS URL lacks `launchpadIds` filter; `_preset_requires_pair_details_launchpad_proof` true when config flags true; config already has `route_missing_origin_to_og_lane: true` | `config/scopedex/presets.yaml`; `worker.py` → `_ensure_pair_details_launchpad_origin`; `config/config.yaml` → `scopedex.lineage_origin` | This prompt does **not** re-open lineage origin policy unless implementer finds live regression; optional discrepancy-log clarification only |
| WARP-IMPL-01 | Production proxy wiring is not yet in `src/` | `src/degenscope_v2/scopedex/client.py` has **no** `proxy_url` / `_curl_cffi_proxies` today; `tests/test_scopedex_contracts.py` defines the target contract: `ScopeDexConfig.proxy_url`, `_curl_cffi_proxies`, and `_session_from_curl_cffi(..., proxy_url=...)` | `tests/test_scopedex_contracts.py` proxy tests; spike `_curl_cffi_get` proxies dict | Implement production code to match the **confirmed pattern** and unit-test contract — do not delete or weaken tests |
| WARP-IMPL-02 | Env example documents proxy; config schema does not yet wire it | `.env.production.example` contains `SCOPEDEX_PROXY_URL=` comment; `config/config.yaml` scopedex block has **no** `proxy_url` key; `load_config` resolves `${VAR:default}` via `_resolve_env_value` in `core/config.py` | Live file read at prompt authoring | Add `ScopeDexConfig.proxy_url` plus `scopedex.proxy_url: "${SCOPEDEX_PROXY_URL:}"` in YAML; empty/unset env → empty string → field validator → `None` |
| WARP-IMPL-03 | Proxy unit tests define the implementation contract | Three tests in `tests/test_scopedex_contracts.py`: `_curl_cffi_proxies` normalization, `ScopeDexConfig.proxy_url` validator, `_session_from_curl_cffi` forwards `proxies={"http","https"}` | `tests/test_scopedex_contracts.py` | Sign-off requires all three proxy unit tests passing after implementation |
| WARP-ARTIFACT-01 | Spike investigation complete; artifacts gitignored | `.gitignore` ignores `playground/`; spike JSON/scripts stay local only | Part A investigation (authoritative results in this matrix + Spike Evidence Pack) | **Do not re-run spikes or SSH to Contabo.** Do not commit spike artifacts. Deploy manual documents WARP binary placement on VPS |

## Objective and Business Context

On **Contabo datacenter egress**, ScopeDex cannot start because browser prefetch to `https://dexscreener.com` returns Cloudflare block (**403**). Without a successful prefetch, `ScopeDexWorker.start` records `scopedex_worker_start_blocked` with `browser_transport_unavailable:ScopeDexBrowserTransportBlocked` and never spawns `_discover_loop` / enrich tasks — eliminating Argus gainers, launchpad discovery, OG routing, and downstream alert paths tied to ScopeDex. **Local/non-Contabo egress may work without proxy** (investigation checkout ran ScopeDex locally with prefetch **200** direct); this prompt targets the Contabo production blocker only.

Playground spikes proved that **Cloudflare WARP proxy mode** (SOCKS5 on localhost, e.g. `127.0.0.1:40000`) restores prefetch (**200**) and keeps internal `io.dexscreener.com` pair-details and screener WS usable. Public `api.dexscreener.com` HTTP and boost/profile websockets remain healthy **without** WARP and must stay direct.

This prompt implements Part B: wire proven spike transport behavior into production ScopeDex client configuration and **document** Contabo WARP sidecar ops in the deploy manual. Expected production outcome on Contabo (after owner deploy): `degenscope --serve` achieves `scopedex_worker_started` with stable internal ingest — that outcome is **proven by Part A spikes**, not re-validated by the implementer on Contabo.

## Spike Evidence Pack (embedded — no Contabo round trips)

Use these as authoritative transport facts when implementing. Optional gitignored copies under `playground/out/warp_dex_transport_spike/` — not required for sign-off.

| Fact | Value | Production implication |
|---|---|---|
| Contabo direct prefetch | **403** | Datacenter egress blocked on `dexscreener.com` — WARP required on Contabo |
| Contabo WARP prefetch | **200** | `SCOPEDEX_PROXY_URL=socks5://127.0.0.1:40000` restores startup gate |
| Contabo direct io pair-details | **200** | io is not blocked; still route via same internal proxy for simplicity |
| Contabo direct public API HTTP/WS | **200** / connects | **Must stay direct** — no WARP on httpx or `DexScreenerEventsListener` |
| Routing policy | uniform internal proxy | One `proxy_url` on prefetch + WS + pair-details (all curl_cffi) |
| curl_cffi proxies shape | `{"http": url, "https": url}` | Match spike and unit tests |
| WARP SOCKS default | `127.0.0.1:40000` | Document in deploy manual; sidecar external to app |
| WARP identity | dedicated dir outside SQLite | e.g. `/var/lib/degenscope/warp/` on VPS |
| Launchpad pair-details (5 real pairs) | **0** launchpad IDs in v4 | Not a transport bug — do not “fix” via WARP |
| VPS host (Part A) | `vmi2738153` / `173.249.50.34` | Ops reference only — implementer does not connect |

## Codebase Anchors

Read these before design or implementation:

- **This prompt’s Investigation Findings Matrix and Spike Evidence Pack** — primary authority; no Contabo access needed
- `playground/out/warp_dex_transport_spike/spike_report.json` — optional local copy (gitignored)
- `playground/out/warp_dex_transport_spike/launchpad_pair_details_probe_*.json` — optional launchpad-negative controls (gitignored)
- `playground/tests/spike_contabo_warp_dexscreener_transport.py` — optional reference runner (gitignored)
- `External_Projects_to_Reference/GmgnTwitterTgAlert/gmgn_twitter_monitor/browser.py` — optional external reference (gitignored); proxy-at-browser-layer concept only
- `External_Projects_to_Reference/cloudflare-warp/` — optional Go WARP build reference (gitignored); deploy manual can cite without local clone
- `src/degenscope_v2/scopedex/client.py` — **exactly three** curl_cffi internal call sites today: `_session_from_curl_cffi` (prefetch GET to `dexscreener.com`), `discover_preset` (`AsyncSession.ws_connect` to `io.dexscreener.com`), module-level `_fetch_pair_details_payload` (`curl_requests.get` to `io.dexscreener.com`); httpx public enrich URLs stay on `api.dexscreener.com`
- `src/degenscope_v2/scopedex/worker.py` — `start`, prefetch failure → `scopedex_worker_start_blocked`, enrich pipeline (read whole module before touching gates)
- `src/degenscope_v2/scopedex/dexscreener_events_listener.py` — public `api.dexscreener.com` websockets via `websockets` library (direct path)
- `src/degenscope_v2/core/config.py` — `ScopeDexConfig`, `ScopeDexLineageOriginConfig`
- `config/config.yaml` — `scopedex` block, `scopedex.lineage_origin` (`route_missing_origin_to_og_lane: true` in YAML today; Pydantic model default is `False` if YAML omits it — do not accidentally remove YAML true)
- `src/degenscope_v2/core/config.py` — `load_config`, `_resolve_env_value`, `ScopeDexLineageOriginConfig`
- `config/scopedex/presets.yaml` — internal WS URLs on `io.dexscreener.com`
- `src/degenscope_v2/web/main.py` — `ScopeDexClient` construction and lifecycle registration
- `tests/test_scopedex_contracts.py` — proxy unit-test contract (`test_curl_cffi_proxies_normalizes_blank`, `test_scopedex_config_proxy_url_normalizes_empty_and_placeholder`, `test_session_from_curl_cffi_forwards_proxy`)
- `.env.production.example` — `SCOPEDEX_PROXY_URL` documentation block
- `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` — Contabo systemd deployment for `degenscope-api.service`
- `Resources/prompts/production_integrity_remediation/08a_scopedex_candidate_validation_and_pre_enrich_gating.md` — startup gate and transport blocked semantics
- `Resources/prompts/production_integrity_remediation/10b_scopedex_structured_ws_candidate_extraction.md` — WS discovery and candidate extraction contracts
- `Resources/prompts/production_integrity_remediation/04_local_soak_deploy_and_lifecycle_ops.md` — lifecycle ownership patterns
- `AGENTS.md` / `CLAUDE.md` — style, PersistenceStore boundaries, verification gate

## Scope Contract

### In Scope

- Typed optional ScopeDex proxy URL on `ScopeDexConfig`, bound from `SCOPEDEX_PROXY_URL` via `config/config.yaml` (`proxy_url: "${SCOPEDEX_PROXY_URL:}"`) and field validator normalization (blank and unresolved-empty → `None`)
- Apply proxy to **all curl_cffi internal ScopeDex lanes only**: browser prefetch (`dexscreener.com` via `_session_from_curl_cffi`), screener WS (`discover_preset` / `_discover_loop`), pair-details fetch (`_fetch_pair_details_payload` called from `_enrich_holders` via `asyncio.to_thread`)
- Preserve direct httpx public enrich to `api.dexscreener.com` (pairs/tokens/search routes in `ScopeDexClient` using the shared `httpx.AsyncClient` from `web/main.py`)
- Preserve direct public websockets in `DexScreenerEventsListener` (`api.dexscreener.com` boost/profile URLs via `websockets` library)
- Wire `proxy_url` through `ScopeDexClient` construction in `web/main.py` **and** the default `ScopeDexClient(...)` fallback in `ScopeDexWorker.__init__` (lines ~231–242 today)
- Structured logging when proxy is active (log proxy **scheme/host/port** only — never credentials)
- Contabo deploy manual section: WARP sidecar install/start (explicit binary deploy — not from git), dedicated WARP data dir outside `data/degenscope.db`, systemd ordering (`Requires=`/`After=` or documented manual start), `SCOPEDEX_PROXY_URL=socks5://127.0.0.1:40000`, operator health checks (SOCKS port listening, `scopedex_browser_prefetch_complete` status **200**, `scopedex_worker_started`, then `scopedex_ws_discovery_page`) — **documentation for owner/operator; implementer does not execute on Contabo**
- Focused unit tests per proxy contract in `tests/test_scopedex_contracts.py`; add coverage for WS `AsyncSession` proxy forwarding and `_fetch_pair_details_payload` / `_enrich_holders` proxy forwarding if not already covered; add httpx non-proxy regression assertion
- Requirement traceability checklist and final verification summary per `AGENTS.md`
- Optional discrepancy-log entry documenting Contabo WARP transport adoption and rollback (unset proxy URL + stop sidecar)

### Out of Scope

- Residential proxy integration or treating WARP as residential egress
- Running WARP registration/generation inside production `src/` lifecycle (use ops sidecar unless owner explicitly rejects after deploy spike)
- Changing lineage origin policy, OG routing, or pair-details launchpad proof gates (already configured; see WARP-LAUNCHPAD-* findings)
- Public search / catalyst / social loop work (`15`, `16` prompts)
- GeckoTerminal, PumpFun, TwitterFetcher transport changes
- Copying Gmgn Playwright browser stack into DegenScope
- Promoting playground spike scripts into `src/` imports
- Committing or un-ignoring `playground/` spike artifacts (must stay gitignored)
- **SSH to Contabo**, re-running transport spikes, or treating Contabo staging as implementer sign-off
- **Contabo connectivity** for any purpose (investigation is complete; facts are embedded above)

### Non-Goals

- Do not route `api.dexscreener.com` through WARP “for simplicity” — spikes proved direct works and splitting is intentional
- Do not weaken `ScopeDexBrowserTransportBlocked` into silent degrade when prefetch fails with proxy configured — fail loud with structured reason
- Do not assert pair-details will populate launchpad IDs after WARP — spikes disprove that hypothesis
- Do not remove or skip proxy contract tests in `test_scopedex_contracts.py`
- Do not change SQLite pragmas, Redis semantics, or trading safety boundaries

## Spike Reference Matrix (gitignored `playground/` — optional local copies)

Spike scripts and JSON under `playground/` are **not committed**. Implement from the embedded Spike Evidence Pack and unit tests.

| Production deliverable | Reference spike script (gitignored) | Machine-readable artifact (gitignored) | Reusable spike blocks / functions |
|---|---|---|---|
| Internal lane catalog | `playground/tests/spike_contabo_warp_dexscreener_transport.py` | `playground/out/warp_dex_transport_spike/spike_report.json` | `SCOPEX_INTERNAL_ENDPOINT_CATALOG`, `WS_PRESET_SAMPLES`, `PUBLIC_HTTP_PROBES`, `PUBLIC_WS_PROBES`, `_probe_egress`, `_summarize` |
| WARP SOCKS bootstrap (ops reference) | same | `spike_report.json` → `warp_bootstrap` | `WarpProxyManager`, `WARP_SOCKS_HOST`, `WARP_SOCKS_PORT`, `_warp_bin`, `_warp_data_dir` |
| curl_cffi proxy kwargs shape | same + `tests/test_scopedex_contracts.py` | n/a (test contract) | `_curl_cffi_get` proxies dict pattern; test expects `{"http": url, "https": url}` |
| Launchpad pair-details negative result | `playground/tests/spike_launchpad_pair_details_probe.py` | `playground/out/warp_dex_transport_spike/launchpad_pair_details_probe_*.json` | `LOCAL_PAIR_PROBES`, `_pair_details_with_origin`, `_public_pair_observation` |
| Gmgn proxy-at-client pattern (concept only) | `External_Projects_to_Reference/GmgnTwitterTgAlert/gmgn_twitter_monitor/browser.py` | n/a | Playwright `proxy={"server": ...}` — analog only; DegenScope uses curl_cffi SOCKS |

Promotion rule: translate confirmed transport patterns into `scopedex/client.py` and config seams; keep WARP process management in deploy manual ops steps, not `src/`.

## Behavior Contract

Implement in dependency order. Each item must cite live code paths during verification before coding.

### 1. ScopeDex proxy configuration seam (`impl-scopedex-proxy-config`)

**Current Behavior:** `ScopeDexConfig` has no `proxy_url` field in production `core/config.py` / `config/config.yaml`. `.env.production.example` documents `SCOPEDEX_PROXY_URL` but it is not bound into typed config on the branch at prompt authoring time.

**Required Behavior:** Add optional `proxy_url: str | None` to `ScopeDexConfig` with a field validator that normalizes blank/whitespace-only strings to `None`. YAML must use `proxy_url: "${SCOPEDEX_PROXY_URL:}"` so `load_config` → `_resolve_env_value` yields empty string when unset; validator maps that to `None`. Tests also pass literal `"${SCOPEDEX_PROXY_URL:}"` into `model_validate` — treat that literal unresolved placeholder as `None` for parity with empty env resolution. Non-empty values strip whitespace and pass through as SOCKS/HTTP proxy URL for curl_cffi. Document that this applies to **internal** ScopeDex browser transport only.

**Input/Output Contract:** Input is `.env` `SCOPEDEX_PROXY_URL` + YAML interpolation; output is `EffectiveConfig.scopedex.proxy_url` consumed by `ScopeDexClient` construction.

**Integration points:** `core/config.py` (`ScopeDexConfig`), `config/config.yaml` scopedex block, `.env.production.example` (already documents var — verify wording still accurate).

**Pattern reference:** Other optional URL fields on `ScopeDexConfig` (`browser_root_url`, timeouts) and Pydantic validators in `core/config.py`; `.env.production.example` existing `SCOPEDEX_PROXY_URL` comment block.

**Spike evidence:** WARP-CONTABO-02, WARP-IMPL-02; `tests/test_scopedex_contracts.py` → `test_scopedex_config_proxy_url_normalizes_empty_and_placeholder`.

---

### 2. curl_cffi internal transport proxy forwarding (`impl-scopedex-client-proxy`)

**Current Behavior:** `_session_from_curl_cffi(root_url, user_agent, timeout_s)` performs direct GET without proxies (no `proxy_url` parameter today). `discover_preset` builds curl_cffi `AsyncSession` without proxies. `_enrich_holders` calls module-level `_fetch_pair_details_payload(...)` via `asyncio.to_thread` without proxy. httpx `_http_client` serves public API enrich URLs and is shared from `web/main.py`.

**Required Behavior:** Introduce `_curl_cffi_proxies(proxy_url: str | None) -> dict[str, str] | None` (name and behavior per unit-test contract). Store `proxy_url` on `ScopeDexClient` and thread it into:

1. `_session_from_curl_cffi` — add optional `proxy_url` keyword (per existing test); apply to prefetch GET
2. `prefetch_browser_session` / `prefetch_browser_session_async` — pass client’s `proxy_url`
3. `discover_preset` — pass proxies into curl_cffi `AsyncSession` (and WS connect if required by curl_cffi API)
4. `_fetch_pair_details_payload` — add `proxy_url` parameter; `_enrich_holders` must pass `self.proxy_url` into the `asyncio.to_thread` call
5. `enrich_snapshot_pair_details_origin` path inherits proxy via `_enrich_holders`

When `proxy_url` is `None`, behavior must match today’s direct egress exactly. When set, curl_cffi calls use `proxies={"http": url, "https": url}`.

**Must remain direct (no proxy):** all httpx calls in `ScopeDexClient` targeting `api.dexscreener.com`; `DexScreenerEventsListener` websockets; any non-ScopeDex modules. Do not set process-wide HTTP_PROXY env vars.

**Input/Output Contract:** Input is configured proxy URL + existing cookie flow; output unchanged domain types. On Contabo with WARP sidecar (owner ops), prefetch **200** then `_discover_loop` and enrich paths operational — proven by Part A spikes, not re-tested by implementer.

**Integration points:** `scopedex/client.py`; `web/main.py` passes `config.scopedex.proxy_url`; `scopedex/worker.py` default client kwargs (~231–242) must include `proxy_url=self.config.proxy_url` (worker holds `ScopeDexConfig`, not full `EffectiveConfig`).

**Pattern reference:** Spike `_curl_cffi_get` proxies wiring (confirmed: `proxies={"http": url, "https": url}`); existing httpx session ownership in `ScopeDexClient.close`; `08a` transport blocked vs unavailable exceptions.

**Spike evidence:** WARP-CONTABO-01 through WARP-CONTABO-06; unit tests `test_curl_cffi_proxies_normalizes_blank`, `test_session_from_curl_cffi_forwards_proxy`.

---

### 3. Startup and observability contract (`impl-scopedex-startup-verify`)

**Current Behavior:** `ScopeDexWorker.start` calls `prefetch_browser_session_async`; on `ScopeDexBrowserTransportBlocked` logs `scopedex_worker_start_blocked` and returns without tasks.

**Required Behavior:** No change to gate semantics beyond enabling prefetch success via proxy. When proxy is configured, emit structured info log on client/worker start including `proxy_enabled=true` and non-secret proxy endpoint metadata. When prefetch still fails with proxy configured, preserve exception type and `scopedex_worker_start_blocked` reason — do not swallow.

**Input/Output Contract:** When `proxy_url` is set and a local WARP sidecar is running, logs should show `scopedex_browser_prefetch_complete` status **200**, then `scopedex_worker_started`, then `scopedex_ws_discovery_page` on enabled presets. Local dev with `proxy_url=None` must remain unchanged. **Optional local soak** with WARP is for stability observation only — not a mandatory gate.

**Integration points:** `scopedex/worker.py` `start` — prefetch at ~435, `_discover_loop` task creation at ~480–486 (prefetch must succeed before either enrich or discover tasks spawn); existing log events `scopedex_browser_prefetch_complete`, `scopedex_worker_start_blocked`, `scopedex_worker_started`, `scopedex_ws_discovery_page` (last emitted from `client.discover_preset`, not worker).

**Pattern reference:** `08a` startup gate; Part A spike Contabo WARP prefetch **200** (embedded in Spike Evidence Pack).

**Spike evidence:** WARP-CONTABO-01, WARP-CONTABO-02.

---

### 4. Contabo WARP sidecar deployment (`impl-contabo-warp-ops`)

**Current Behavior:** Deploy manual documents single `degenscope-api.service` without WARP sidecar or proxy env guidance beyond generic `.env` heredoc section.

**Required Behavior:** Extend `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` with bounded ops procedure:

1. Deploy WARP binary to VPS (investigation used `/var/www/degenscope/playground/bin/warp` — **not** supplied by git; copy from investigation checkout or build per `External_Projects_to_Reference/cloudflare-warp/`)
2. Run WARP proxy mode listening on documented SOCKS address (spike default `127.0.0.1:40000`)
3. Persist WARP identity under a dedicated data directory outside production SQLite path (spike used `playground/tmp/warp-data` — choose production path such as `/var/lib/degenscope/warp/` and document it)
4. Set `SCOPEDEX_PROXY_URL=socks5://127.0.0.1:40000` in production `.env` consumed by `degenscope-api.service` and ensure `config/config.yaml` scopedex `proxy_url` interpolation is present after code merge
5. Systemd ordering: WARP unit starts before `degenscope-api.service`; document restart/rollback (stop app → stop WARP → unset env → start)
6. Post-deploy verification (**operator on Contabo**, documented in manual — not implementer task): SOCKS port open; `journalctl -u degenscope-api` shows prefetch **200**, `scopedex_worker_started`, and WS discovery pages — not `browser_transport_unavailable`

**Input/Output Contract:** Operator follows manual on Contabo → ScopeDex reaches discovery pages (`scopedex_ws_discovery_page` events) without `browser_transport_unavailable`. Implementer delivers the manual section only.

**Integration points:** Deploy manual only for this item — no mandatory Python WARP process manager in `src/`.

**Pattern reference:** `04_local_soak_deploy_and_lifecycle_ops.md` lifecycle ownership; Gmgn external proxy configuration pattern (proxy external to app logic); spike `WarpProxyManager` as **ops reference** only.

**Spike evidence:** WARP-CONTABO-07, WARP-CONTABO-08; `playground/bin/warp` binary path used successfully on VPS.

---

### 5. Lineage / pair-details expectations documentation (`impl-lineage-doc-only`)

**Current Behavior:** Config text and prior prompts implied catch-all presets need pair-details `launchpadIds`; spikes show pair-details v4 does not supply them for real pairs; lineage already uses WS discovery hints and `route_missing_origin_to_og_lane: true`.

**Required Behavior:** Optional bounded documentation only (discrepancy log and/or expand `ScopeDexLineageOriginConfig` field descriptions): clarify that pair-details fetch is **holders-primary** and that missing launchpad fields in pair-details responses are **provider shape**, not Contabo transport failure. **Do not** disable `require_pair_details_when_unscoped` or `block_when_pair_details_launchpad_missing` in this prompt unless live verification on branch proves they block all traffic after WARP fix — that would be a separate owner decision.

**Pattern reference:** `10d_launchpad_lineage_gating_registry_and_enrichment_line.md`; `worker.py` `_ensure_pair_details_launchpad_origin` OG-route branch when `route_missing_origin_to_og_lane` true.

**Spike evidence:** WARP-LAUNCHPAD-01 through WARP-LAUNCHPAD-04; `launchpad_pair_details_probe_*.json`.

---

## Acceptance Criteria

- `ScopeDexConfig.proxy_url` validates and normalizes per unit tests in `tests/test_scopedex_contracts.py`
- `_curl_cffi_proxies` exists and matches test contract
- `_session_from_curl_cffi` forwards proxy to curl_cffi when configured
- `discover_preset` and `_fetch_pair_details_payload` forward proxy when configured (add focused tests if missing)
- httpx public enrich paths do **not** receive proxy kwargs (regression test or explicit assertion in client test module)
- Local run with `proxy_url=None` preserves current direct behavior (tests pass without env var)
- Deploy manual includes WARP sidecar section with rollback steps and operator Contabo verification checklist
- No secrets logged in proxy configuration info events
- Source gates pass: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`
- Focused pytest passes all three proxy unit tests: `test_curl_cffi_proxies_normalizes_blank`, `test_scopedex_config_proxy_url_normalizes_empty_and_placeholder`, `test_session_from_curl_cffi_forwards_proxy` (note: `-k proxy` matches only two of three — run all three explicitly)
- Requirement traceability table mapping each WARP-* finding id to implementation and **local** proof in task completion chat per `AGENTS.md`
- **Optional (not required for sign-off):** local soak with WARP sidecar — run `degenscope --serve`, set `SCOPEDEX_PROXY_URL`, observe prefetch/discovery log stability for a bounded window

## Verification Plan

**Local only — no Contabo access.**

- Run scopedex transport unit tests (`tests/test_scopedex_contracts.py` proxy tests plus any new WS/pair-details/httpx assertions)
- Mandatory gates: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`
- Code review against Investigation Findings Matrix and Spike Evidence Pack (routing, three curl_cffi sites, public API direct)
- Confirm `DexScreenerEventsListener` code path still uses direct `websockets.connect` to `api.dexscreener.com` (static review — no live Contabo WS probe required)
- **Optional local soak:** start local WARP proxy mode (`socks5://127.0.0.1:40000`), set `SCOPEDEX_PROXY_URL`, run `degenscope --serve`, watch logs for `scopedex_browser_prefetch_complete`, `scopedex_worker_started`, and `scopedex_ws_discovery_page` — stability observation only
- Forensic narrative (routing policy, implementation traceability) belongs in **task completion chat**, not markdown under `playground/out/`
- Contabo production proof is **deferred to owner/operator** using the deploy manual — cite Part A spike facts (prefetch 403 direct / 200 WARP) in traceability, do not re-prove on VPS

## Deliverables

- Production proxy configuration and client wiring (`core/config.py`, `config/config.yaml`, `scopedex/client.py`, `web/main.py`, `scopedex/worker.py` default `ScopeDexClient` fallback ~231–242)
- Proxy contract unit tests passing in `tests/test_scopedex_contracts.py` (extend only as needed)
- Updated `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` WARP sidecar section
- Optional `03_discrepancy_log.md` entry for Contabo WARP transport
- Requirement traceability checklist and final verification summary in task completion chat

## Blocking Conditions

- Cannot implement client proxy forwarding without reading entire `scopedex/client.py` and enumerating every curl_cffi call site
- Cannot claim Contabo io lanes are blocked — Part A spikes disprove (WARP-CONTABO-03/04)
- Cannot route public `api.dexscreener.com` through WARP in this change set
- If proxy unit tests on branch diverge from live `ScopeDexConfig` / `_session_from_curl_cffi` signatures, reconcile tests vs code before merging — do not delete tests
- Do not expand scope into lineage policy changes or pair-details launchpad “fixes” without owner approval
- **Do not block sign-off on Contabo access, spike re-runs, or missing gitignored playground artifacts** — use embedded Spike Evidence Pack

## Traceability Map

| Finding id | Stop condition |
|---|---|
| WARP-CONTABO-01 | Production code must route internal prefetch through configured proxy; Contabo 403/200 facts are spike-proven — implementer cites matrix, does not re-test on VPS |
| WARP-CONTABO-02 | Config + client wire `SCOPEDEX_PROXY_URL`; deploy manual documents WARP sidecar for operator |
| WARP-CONTABO-03 | Do not implement io-specific proxy exception logic based on false “io blocked” claim |
| WARP-CONTABO-04 | Unit tests + optional local soak: WS proxy forwarding on `discover_preset`; operator verifies discovery pages on Contabo post-deploy |
| WARP-CONTABO-05 | Public httpx enrich and events listener remain direct under proxy env (unit test or static review) |
| WARP-CONTABO-06 | Single proxy URL on all curl_cffi internal lanes |
| WARP-CONTABO-07 | Deploy manual documents sidecar + binary deploy; app does not require playground import |
| WARP-CONTABO-08 | Deploy docs state WARP ≠ residential |
| WARP-LAUNCHPAD-01 | No production code claims pair-details supplies launchpad IDs because WARP was added |
| WARP-LAUNCHPAD-02 | Public API launchpad absence documented; no new dependency on it for graduated pairs |
| WARP-LAUNCHPAD-03 | WS discovery launchpad hints and lineage behavior unchanged in tests |
| WARP-LAUNCHPAD-04 | OG-route config preserved; no silent widening of launchpad_discovery strictness |
| WARP-IMPL-01 | Production code matches proxy unit-test contract |
| WARP-IMPL-02 | Config binds `SCOPEDEX_PROXY_URL` into typed `scopedex.proxy_url` |
| WARP-IMPL-03 | All three proxy unit tests pass locally |
| WARP-ARTIFACT-01 | Implementer uses embedded Spike Evidence Pack; spike JSON gitignored — no Contabo re-run required |

## Recommended Implementation Order

1. Config schema + YAML env interpolation (`impl-scopedex-proxy-config`)
2. `_curl_cffi_proxies` + prefetch forwarding (`impl-scopedex-client-proxy` partial)
3. WS + pair-details proxy forwarding + any additional unit tests (`impl-scopedex-client-proxy` complete)
4. `web/main.py` / worker wiring + structured logging (`impl-scopedex-startup-verify`)
5. Deploy manual WARP sidecar section (`impl-contabo-warp-ops`)
6. Optional discrepancy-log / config description clarifications (`impl-lineage-doc-only`)
7. Local gates (mypy, black, ruff, proxy unit tests) + optional local WARP soak + traceability summary

## Mandatory Claim Verification Gate

**Before writing production code, verify architectural claims against the live codebase and the embedded Spike Evidence Pack in this prompt.** Do not SSH to Contabo. Do not re-run Part A spikes.

Required verification checklist:

1. Read `scopedex/client.py` and list every curl_cffi GET/WS call site; confirm which hosts are `dexscreener.com` vs `io.dexscreener.com` vs `api.dexscreener.com`; confirm httpx paths remain public-only.
2. Read `tests/test_scopedex_contracts.py` proxy tests and confirm expected function names, signatures, and normalization rules match the implementation plan.
3. Read `core/config.py` `ScopeDexConfig` and confirm `proxy_url` is absent today; read `config/config.yaml` scopedex block for existing keys.
4. Read `.env.production.example` for `SCOPEDEX_PROXY_URL` and confirm `_resolve_env_value` supports `${SCOPEDEX_PROXY_URL:}` empty-default pattern in `core/config.py`.
5. Read `web/main.py` ScopeDex startup block and `scopedex/worker.py` `start` — prefetch (~435) before enrich/discover task creation (~464–486); confirm log event names unchanged.
6. Use **Spike Evidence Pack** and Investigation Findings Matrix as transport authority — gitignored `playground/` artifacts are optional and not required on disk.
7. After implementation, run the three proxy unit tests and mandatory source gates locally.
8. Confirm launchpad pair-details absence is documented (WARP-LAUNCHPAD-01) — do not implement launchpad fixes disguised as transport fixes.
9. Read `scopedex/dexscreener_events_listener.py` and confirm public WS URLs — verify no accidental proxy coupling via global env or shared httpx client.
10. Read `config/config.yaml` `scopedex.lineage_origin` live values; confirm `route_missing_origin_to_og_lane: true` remains unless owner directs otherwise.
11. Read `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` systemd section; confirm `degenscope-api.service`, `/var/www/degenscope`, service user `degenscope` — then **write** WARP sidecar section for operator use.
12. Read `_enrich_holders` → `_fetch_pair_details_payload` call chain and confirm proxy threading design covers holder enrichment used by enrich and lineage pair-details origin paths.
13. **Optional:** local WARP soak — start sidecar, set `SCOPEDEX_PROXY_URL`, run `degenscope --serve`, observe log stability (not required for sign-off).

**If any module name, function signature, config key, or log event name in this prompt does not match live code on the implementer checkout, stop and report the discrepancy to the owner before proceeding.** Transport facts (Contabo 403/200, routing policy) are settled by Part A — do not re-investigate on Contabo.

**Style and safety:** Follow `AGENTS.md` / `CLAUDE.md` — package imports `degenscope_v2.*`, strict mypy, structlog event names with stable keys, no secrets in logs, no second SQLite connection owners, no hidden trading paths. WARP solves ScopeDex **browser transport** on Contabo; it is not a substitute for social search, catalyst corroboration, or residential egress policies elsewhere in the remediation series.
