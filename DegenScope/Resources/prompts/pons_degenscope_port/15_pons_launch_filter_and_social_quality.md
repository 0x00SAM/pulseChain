# TASK TITLE: Pons Launch Filter Engine — Hardened Social Quality, Redis Fingerprints, Serial-Dev Gates, and Alert Social Links UX

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` for runtime behavior unless a claim in this prompt explicitly
> cites it as architectural authority for hot-path ordering — all investigation findings, spike
> verdicts, and owner policies you need are inlined below. **Fail closed:** if any Codebase Anchor,
> module name, config key, or architectural relationship does not match live code, stop that
> slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for future",
> or "defer to later prompt" language for in-scope hot paths — wire **complete** behavior for
> each Change below. Follow `AGENTS.md` / `CLAUDE.md` for Python style, typing, structlog,
> PersistenceStore authority, lifecycle ownership, and the task completion verification gate.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> Consume the machine-readable artifacts listed in Section 4 before re-running broad on-chain
> scans. New spikes are required only when a material assumption remains `unknown-needs-spike`
> after claim verification.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_15`
- **Task Type:** `implementation` (launch quality gates + Telegram operator UX from 2026-07-23/24 investigation)
- **Priority:** P0 (farm-dev protection + operator judgment on tier-qualified alerts only; must not regress presign-first unlock moat)
- **Authoritative inputs:**
  - This prompt (binding)
  - Owner-approved plan: `pons_social_quality_gates` (2026-07-24)
  - Machine-readable investigation artifacts (Section 4 — consume; do not re-derive unless gap found):
    - `playground/out/pons_launch_social_audit/soak_social_audit.json`
    - `playground/out/pons_launch_social_audit/soak_window_scan.json`
    - `playground/out/pons_launch_social_audit/pons_launchpad_page_links.json`
    - `playground/out/pons_launch_social_audit/dedup_analysis.json` (if present)
    - Spike driver: `playground/tests/pons_launch_social_audit_spike.py`
    - Soak session anchor: `playground/out/pons_soak_forensics/timeline.json`
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md`
- **Depends on:** `pons_degenscope_port_04` (vault trader presign/unlock/fire),
  `pons_degenscope_port_05` (tier classifier + post-fill enrichment),
  `pons_degenscope_port_06` (isolated runtime + listener emit),
  `pons_degenscope_port_11` (creator summary / prior launches ledger),
  `pons_degenscope_port_12` (Telegram formatters + Dexscreener RH URL),
  `pons_degenscope_port_14` (local soak remediation — do not regress buy-only gas reserve, exit feed, or webhook work)
- **Parallel track:** none that edits vault trader presign/unlock ordering or Telegram webhook routes without coordinating
- **Finding coverage:** `PONS-SOCIAL-01` … `PONS-SOCIAL-09` (Investigation Findings Matrix)
- **Owner Intent / Done-when:**
  - A **single centralized launch filter engine** decides buy eligibility, alert eligibility, hardened tier inputs, and operator-facing social link payloads — not scattered logic across runtime, trader, and strategy.
  - **Hardened social counting** replaces naive slot counting (normalize URLs, dedupe across fields, exclude chart/explorer/Pons platform URLs).
  - **Redis-hot-path** fingerprint checks (30-minute TTL) reject recycled logo CIDs (any different token) and recycled social URLs (same symbol+name, different token); **no buys** on reject.
  - **Serial creator gate:** skip buy **and** `PONS_LAUNCH` Telegram when creator already has **≥2 prior launches** (this launch is #3+); example: [CAI LePhilly](https://www.ponsfamily.com/launchpad/0xBBd04Fcb7AA143d0332Fe9986177616Fb27f1435) at launch count 6 would not alert or buy.
  - **Hot-path moat preserved:** presign starts immediately; rich gates (getTransaction decode + fingerprints) run **in parallel** during unlock wait; fire is gated at `unlock_ready` only — never block presign on RPC decode.
  - **Pool addressing unchanged:** buy path continues using `LaunchedTokenEvent.pool` from the mined log — no blocking `liquidityPool()` / `getLaunchedToken()` reads before fire.
  - **Telegram UX:** only launches that pass the unified filter (`alert_allowed`) **and** meet `launch_min_tier` receive `PONS_LAUNCH`; fills receive `PONS_TRADE`. Those alerts include **Social Links** and **Prior Launches** bullet sections (clickable MarkdownV2 links). Filtered launches (serial dev, recycle, below tier, decode fail-closed) produce **no Telegram message** — rejection is structlog-only. See Section 2.1.
  - **After Done-when, run `09_post_task_verification_general.md`.**
- **Allowed production change:**
  - `src/degenscope_v2/pons/social_links.py` (new)
  - `src/degenscope_v2/pons/launch_filter.py` (new)
  - `src/degenscope_v2/pons/launch_fingerprint.py` (new)
  - `src/degenscope_v2/pons/models.py` — extend `LaunchEnrichment` / add filter decision types as needed
  - `src/degenscope_v2/trading/pons_strategy.py` — delegate social count; integrate filter output in enrich/classify
  - `src/degenscope_v2/trading/pons_vault_trader.py` — filter engine wiring; fire gate at unlock_ready
  - `src/degenscope_v2/pons/runtime.py` — unified filter for launch alert enqueue
  - `src/degenscope_v2/trading/pons_post_fill.py` — TRADE payload social links
  - `src/degenscope_v2/monitoring/pons_listener.py` — optional shared decode task on notification (only if claim verification shows clean reuse)
  - `src/degenscope_v2/alerting/pons_alert_models.py`, `pons_message_formatter.py`, `pons_alert_build.py`
  - `src/degenscope_v2/core/config.py` + `config/pons/pons.yaml` — typed `pons.launch_quality` block
  - `src/degenscope_v2/persistence/schema.sql` — optional async audit mirror table only (not hot path)
  - `src/degenscope_v2/persistence/redis_cache.py` — namespaced key helpers if needed (reuse existing wrapper)
  - Focused tests under `tests/`
  - Append behavioral entries to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:**
  - Changing buy/fire/unlock/presign timing, buy gas envelope, or tip policy (`04` invariants)
  - Blocking presign on `eth_getTransaction` or adding on-chain pool address reads before fire
  - Image byte hashing for logos (on-chain IPFS CID string is the fingerprint source)
  - Telegram notifications for rejected launches (structlog only)
  - Changing stake sizing or vault spend caps (`14` / immutable vault mirror)
  - Promoting spike scripts under `playground/tests/` into `src/` verbatim
  - fill−gate / Contabo competitive validation (`08`)
  - Editing `14_local_soak_remediation.md` or the owner plan file

## 2) Objective and Business Context

During the **2026-07-23** local soak (`logs/pons-sniper.log`, `data/degenscope.db`, approximately
22:41–22:55 UTC), operators observed Pons Telegram alerts that **appeared** to show tokens with
multiple social channels. Investigation traced three distinct problems:

1. **Counting bug (real):** tier social gates use [`social_count_from_params()`](src/degenscope_v2/trading/pons_strategy.py), which counts non-empty on-chain slots without URL normalization or cross-field deduplication. Farm devs can inflate T2 by duplicating the same URL across `telegram` and `website`, or by using `x.com` vs `twitter.com` for the same path.

2. **UI confusion (real):** every Pons launchpad page renders platform Dexscreener and GeckoTerminal buttons alongside creator socials. Those links are **not** in on-chain `TokenParams.socials` but mislead manual review.

3. **Missing operator UX (real):** LAUNCH/TRADE alerts show tier footnotes but not per-field clickable social links; prior launches render as inline comma-separated fragments rather than scannable bullets with Dexscreener links.

4. **Missing farm gates (real):** buy admission does not reject recycled logos, recycled social URLs, or serial creators with many prior launches. Post-fill tier runs **after** buy — too late for capital protection.

Owner direction (2026-07-24):

- Centralize all launch quality decisions in one maintainable engine shared by trader and runtime.
- Optimize for **speed**: Redis on the hot path; rich work parallel to unlock wait; presign-first moat is non-negotiable.
- **Fail-closed** when `launch_quality.enabled` and Redis is required but unavailable — do not fail-open into farm buys.
- Telegram alerts remain **tier-threshold gated** (`pons.alerts.launch_min_tier`, currently `t1`) and must not carry reject-reason footnotes.
- Serial dev threshold: **≥2 prior launches** → no buy, no launch alert.
- Logo recycle: same on-chain logo CID on a different token within 30 minutes → no buy, no launch alert (regardless of symbol/name).

## 2.1) Telegram Delivery Contract (binding — resolves footnote confusion)

Filtered launches **never reach Telegram**. There is no reject alert, no skip-reason footnote, and no operator message of any kind when `alert_allowed` is false. Skip reasons live only in structlog (`pons_launch_filtered`, `pons_buy_rejected`) and optional SQLite/event rows — not in enqueue payloads or formatters.

**Delivery decision tree (single unified filter — runtime and trader must agree):**

| Filter outcome | Telegram | Structlog |
| --- | --- | --- |
| `alert_allowed` false (serial dev, recycled logo, recycled social, decode fail-closed, Redis fail-closed when required) | **No message** | `pons_launch_filtered` with low-cardinality `reason` |
| `alert_allowed` true but tier below `launch_min_tier` | **No message** | existing `pons_launch_alert_skipped_tier` |
| `alert_allowed` true and tier ≥ `launch_min_tier` | **`PONS_LAUNCH`** with Social Links + Prior Launches bullets | normal enqueue path |
| Buy filled after passing filter | **`PONS_TRADE`** (in addition to LAUNCH if that fired) | post-fill path |

**What may appear on Telegram for passing alerts only:**

- Static tier education footnotes from existing `_TIER_FOOTNOTES` in `pons_message_formatter.py` (e.g. threshold explanation for T1/T2/T3) — these describe **tier classification**, not filter rejection.
- Social Links and Prior Launches bullet sections — operator judgment aids only.

**Explicitly forbidden on Telegram (implementation guardrails — not operator-visible features):**

- Do not enqueue `PONS_LAUNCH` when `alert_allowed` is false even if `buy_allowed` differs.
- Do not add body text, footnotes, or banners explaining why a launch was skipped (e.g. "Buy skipped: recycled logo") — skipped launches have no alert to attach them to.
- Do not render `reject_reason`, `reject_detail`, or `quality_flags` from `LaunchFilterDecision` in formatters.
- Do not add per-link warning suffixes on Social Links rows (e.g. "⚠️ Recycled") — internal flags stay internal.
- Do not introduce a new alert family for rejects (no `PONS_REJECT`, no degraded launch notice).

**Why this section exists:** Expanded quality gates make reject footnotes redundant for LAUNCH. The rules above prevent drift (split runtime/trader decisions, rendering internal flags, or using Telegram as an ops log).

## 3) Investigation Findings Matrix

Treat as **evidence already collected**. Re-open cited modules and artifacts before coding.

| ID | Finding | Evidence | Artifact / log signal | Production implication |
| --- | --- | --- | --- | --- |
| `PONS-SOCIAL-01` | Naive social slot counting inflates tier | `social_count_from_params()` sums five non-empty strings; no normalize/dedup | Live `pons_strategy.py`; soak decode | Replace with hardened extract + count; affects T2/T3 gates |
| `PONS-SOCIAL-02` | DexScreener/Gecko on Pons page ≠ on-chain socials | 66-launch soak window scan: `chart_in_onchain_socials: 0`; page probe shows 2 chart links per token on launchpad HTML | `soak_window_scan.json`, `pons_launchpad_page_links.json` | Exclude chart hosts from count; do not treat page UI as social evidence |
| `PONS-SOCIAL-03` | Duplicate URL cross-field inflation | HOOOLD: same tweet in `telegram` (x.com) + `website` (twitter.com); LAUNCH: same profile in two fields; counts 2→1 after normalize+dedup | `dedup_analysis.json`, `soak_window_scan.json` interesting rows | Dedup across fields in hardened count |
| `PONS-SOCIAL-04` | Hot path must not regress presign-first moat | Synthesis locked sequence: presign before parallel getTransaction; ASTEROID failure blocked on pre-buy metadata RPC | `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` § ASTEROID + Correct live sequence | Start filter rich phase in parallel with unlock wait; gate fire at `unlock_ready` |
| `PONS-SOCIAL-05` | Pool address already on log — no RPC wait | `decode_token_launched_log()` emits `pool`; `PonsVaultTrader` fill metadata uses `event.pool`; `predict_pool()` exists but is not on buy hot path | Live `protocol.py`, `pons_vault_trader.py` | Do not add blocking pool reads before fire |
| `PONS-SOCIAL-06` | Serial creators bypass quality bar | Soak screenshot: CAI token launch count 6, prior launches listed; would buy/alert under current gates | Operator screenshot 2026-07-24; `get_pons_creator_summary` in `repository.py` | Reject buy+alert when prior launches ≥ `max_creator_prior_launches` (default 2) |
| `PONS-SOCIAL-07` | Recycled logo detectable via on-chain CID | Longitude copycat pair shares IPFS CID `QmSFFQykpAzwgm7yhdFQBhuxwLj2xPKhhVYPiS5sMVM8og` on launchpad cards | Page probe 2026-07-24; `normalize_token_logo_url()` in `protocol.py` | Redis logo fingerprint; reject different token with same CID within TTL |
| `PONS-SOCIAL-08` | Telegram must not become reject log | Owner feedback 2026-07-24; unified filter makes reject footnotes redundant — filtered launches produce **no** Telegram event (Section 2.1) | `runtime.py` `_enqueue_pons_launch_alert`; `_TIER_FOOTNOTES` is tier education only | `alert_allowed` false → no enqueue; structlog only; forbid rendering `reject_reason` / `quality_flags` on passing alerts |
| `PONS-SOCIAL-09` | Prior launches UX inadequate | Soak alert shows `(exp)` inline list; formatter already has Dexscreener URL constant but not bullet layout | `pons_message_formatter.py` `_format_prior_launches_section` | Bullet section matching Social Links style |

### Soak fill cross-check (tier vs on-chain socials — do not re-derive)

Four soak fills from `timeline.json` — on-chain social counts were **correct** for three T3 fills (1 social) and one T2 fill (2 legitimate socials: twitter + website). The counting bug affects **other** launches in the 66-launch window (30 with social_count≥2), not a false tier on the four fills themselves.

| Token (prefix) | Log tier | On-chain socials | Chart in social fields |
| --- | --- | --- | --- |
| `0xec3d…` | t3 | Twitter only (1) | No |
| `0xd32b…` | t3 | Twitter only (1) | No |
| `0x16dc…` | t2 | Twitter + website (2) | No |
| `0x8ff4…` | t3 | Twitter only (1) | No |

## 4) Spike Reference Matrix

| Deliverable | Spike / forensic module | Machine-readable artifact | Binding verdict |
| --- | --- | --- | --- |
| Soak fill social audit (4 tokens) | `playground/tests/pons_launch_social_audit_spike.py` | `playground/out/pons_launch_social_audit/soak_social_audit.json` | 0 chart links in on-chain socials for fill sample |
| Full soak-window batch (66 launches) | ad-hoc batch decode during investigation | `soak_window_scan.json` | 30 launches social≥2; 0 chart in onchain; 2 duplicate-URL inflations |
| Pons page vs on-chain | page HTML probe | `pons_launchpad_page_links.json` | Chart links are platform UI only |
| Duplicate URL impact | dedup simulation | `dedup_analysis.json` | HOOOLD + LAUNCH drop 2→1; no tier change in window |
| Copycat logo CID | launchpad HTML IPFS paths | page probe Longitude pair | Same `QmSFF…` CID across tokens — logo fingerprint justified |
| Creator serial launches | SQLite + operator screenshot | soak DB + CAI alert | Prior-launch threshold justified |

**Spike rules:** Forensic narrative belongs in completion chat; machine JSON under
`playground/out/` only. Do not import spike modules from production `src/`. Adapt spike logic
into typed `degenscope_v2.*` modules after claim verification.

## 5) Codebase Anchors (verify before edit)

Read these modules **in full** on the hot paths you touch before writing code:

- `AGENTS.md` / `CLAUDE.md` — style, verification gate, Redis/SQLite authority boundaries
- `src/degenscope_v2/trading/pons_strategy.py` — `social_count_from_params`, `tier_from_enrichment`, `launch_tier_allowed`, `PonsLaunchResolver.enrich_launch`, `classify`
- `src/degenscope_v2/trading/pons_vault_trader.py` — `_handle_launch_inner`, `_handle_launch_after_admission`, presign, `_wait_vault_unlocked_l1_tick`, fire at unlock_ready, `evaluate_buy_admission`
- `src/degenscope_v2/pons/buy_safety.py` — circuit breaker + position cap (keep separate from quality engine or integrate fast phase only)
- `src/degenscope_v2/pons/runtime.py` — `_enqueue_pons_launch_alert`, `launch_min_tier` gate, listener/trader wiring
- `src/degenscope_v2/monitoring/pons_listener.py` — `PonsLaunchNotification`, `decode_token_launched_log`, emit order
- `src/degenscope_v2/pons/protocol.py` — `decode_launch_token_calldata`, `TokenParams`, `TokenSocials`, `normalize_token_logo_url`, `predict_pool` (must remain off buy hot path)
- `src/degenscope_v2/pons/repository.py` — `get_pons_creator_summary`, `_creator_summary_redis_key`, Redis mirror read/write
- `src/degenscope_v2/persistence/redis_cache.py` — `claim_once`, `setex`, pipeline patterns, namespaced keys
- `src/degenscope_v2/persistence/store.py` — `PersistenceStore`, `transactional()` (async audit writes only)
- `src/degenscope_v2/trading/pons_post_fill.py` — TRADE alert enqueue payload
- `src/degenscope_v2/alerting/pons_alert_models.py` — view models
- `src/degenscope_v2/alerting/pons_message_formatter.py` — `_md_link`, `_format_prior_launches_section`, `_DEXSCREENER_RH`, launch/trade formatters
- `src/degenscope_v2/alerting/pons_alert_build.py` — hydrate + build message
- `src/degenscope_v2/core/config.py` — `PonsStrategyConfig`, `PonsAlertsConfig`; add `PonsLaunchQualityConfig`
- `config/pons/pons.yaml` — `alerts.launch_min_tier`, `strategy` tier thresholds
- `tests/test_pons_launch_tier_gate.py`, `tests/test_pons_alert_formatters.py`, `tests/test_pons_buy_safety.py`, `tests/test_pons_vault_trader.py` — extend or mirror patterns

## 6) Scope Contract

### In Scope (implement in order)

1. **Change 1** — `social_links.py`: hardened URL/logo helpers + shared tx decode helper
2. **Change 2** — `launch_fingerprint.py`: Redis-hot fingerprint store + optional SQLite audit mirror
3. **Change 3** — `launch_filter.py`: centralized `PonsLaunchFilterEngine` with fast/rich phases
4. **Change 4** — Vault trader + runtime wiring (presign-first; fire/alert gates)
5. **Change 5** — Post-fill enrichment + structlog tier payload extensions
6. **Change 6** — Telegram Social Links + Prior Launches bullet UX (LAUNCH + TRADE)

### Out of Scope

- Buy hot-path timing changes beyond filter-task parallelization described here
- Telegram reject notifications or skip-reason footnotes
- Image content hashing
- fill−gate remediation (`08`)
- Re-litigating whether DexScreener page buttons count as socials (finding closed: they do not)

## 7) Behavior Contract

Implement **one Change at a time**. After each Change, run targeted tests before proceeding.

### Change 1: Hardened social/link utilities (`PONS-SOCIAL-01`, `PONS-SOCIAL-02`, `PONS-SOCIAL-03`)

- **Current:** `social_count_from_params()` in `pons_strategy.py` counts any non-empty string in the five on-chain social slots.
- **Required:**
  - New module `social_links.py` with pure functions for URL normalization, excluded-host detection (chart aggregators, Pons launchpad hosts, Blockscout-only explorer URLs), canonical logo CID fingerprint extraction aligned with `normalize_token_logo_url()` semantics, deduped labeled link extraction from `TokenParams`, and effective social count from extracted links.
  - Shared async helper to decode `TokenParams` from a launch transaction hash via `PonsRpcClient.get_transaction` + `decode_launch_token_calldata`.
  - Refactor `social_count_from_params()` to delegate to the hardened path so all existing call sites inherit corrected counting.
- **Input contract:** `TokenParams` or raw social field strings; optional launch tx hash + RPC client for decode helper.
- **Output contract:** Normalized URL strings; ordered list of labeled social links for alerts; non-negative effective social count; optional logo CID fingerprint string.
- **Pattern reference:** URL normalization and Markdown link escaping already live in `alerting/pons_message_formatter.py` (`_md_link`, `escape_markdown_v2_link_url`); IPFS/logo normalization in `pons/protocol.py` `normalize_token_logo_url` — extend, do not duplicate divergent CID rules.
- **Tests:** New `tests/test_pons_social_links.py` covering HOOOLD/LAUNCH dedup, Vikinu distinct URLs, DexScreener exclusion, logo CID cases from investigation artifacts.

### Change 2: Redis-first launch fingerprints (`PONS-SOCIAL-07`, speed requirement)

- **Current:** No fingerprint store for logos or social URLs.
- **Required:**
  - New module `launch_fingerprint.py` owning Redis key naming under `ds2:pons:fp:*` namespace via `RedisCache` wrapper (add key helpers to `redis_cache.py` only if no suitable primitive exists).
  - Logo fingerprint: store mapping from canonical CID → originating token address with TTL default 1800 seconds using atomic SET NX EX on record; on check, unexpired key pointing to different token → recycled.
  - Social URL fingerprint: store normalized URL fingerprint → JSON record with token, symbol, name; on check, unexpired record with different token and case-insensitive matching symbol+name → recycled.
  - Record fingerprints after a launch **passes** all rich gates (pipeline write preferred).
  - Optional SQLite audit mirror table `pons_launch_fingerprints` written in a **background task** after pass — never awaited on fire path.
  - When `launch_quality.require_redis` is true and Redis is unavailable, rich gates fail-closed (no buy, no alert).
- **Input contract:** chain id, token address, symbol, name, logo CID fingerprint, list of normalized social URL fingerprints.
- **Output contract:** Boolean recycled checks; successful record acknowledgement; structured log events on Redis errors.
- **Pattern reference:** Redis TTL dedupe via `RedisCache.claim_once` and JSON SETEX patterns in `persistence/redis_cache.py`; creator summary Redis mirror in `pons/repository.py` (`_creator_summary_redis_key`, `_read_creator_summary_mirror`) — mirror naming and fail-closed semantics, not ad-hoc raw Redis client usage.
- **Config:** Typed `PonsLaunchQualityConfig` in `core/config.py` with fields: `enabled`, `require_redis`, `fingerprint_ttl_s`, `max_creator_prior_launches`, `reject_recycled_logo`, `reject_recycled_social_same_identity`. Defaults in `config/pons/pons.yaml`.
- **Tests:** New `tests/test_pons_launch_fingerprint.py` with mocked Redis covering NX/TTL, recycled logo, recycled social same-identity, TTL expiry, fail-closed on Redis outage.

### Change 3: Centralized launch filter engine (`PONS-SOCIAL-04`, `PONS-SOCIAL-06`, `PONS-SOCIAL-08`)

- **Current:** Tier/social logic split between `runtime.py` (launch alerts) and post-fill `pons_strategy.py`; buy path in `pons_vault_trader.py` ignores calldata, fingerprints, and creator serial history.
- **Required:**
  - New module `launch_filter.py` exposing `PonsLaunchFilterEngine` with a single async `evaluate_launch` entry accepting `LaunchedTokenEvent`, optional `tx_hash`, optional pre-decoded `TokenParams`.
  - Return typed `LaunchFilterDecision` containing at minimum: `buy_allowed`, `alert_allowed`, `tier` (`PonsTier`), `stake_weth`, `social_links`, `social_count_effective`, structlog-only `reject_reason` / `reject_detail`, and internal `quality_flags`.
  - **Fast phase** (sync, before presign): min dev buy (already in trader — delegate or duplicate consistently), creator prior launch count from Redis creator summary mirror (`get_pons_creator_summary` or direct mirror read for speed), reject when prior count ≥ `max_creator_prior_launches` (default 2, meaning launch #3+). Circuit breaker and position cap remain in existing `buy_safety.py` — do not duplicate unless engine orchestrates call order explicitly.
  - **Rich phase** (async, must not delay presign start): decode launch tx if params not supplied; compute hardened social count and tier via existing `tier_from_enrichment` inputs; run Redis fingerprint checks; fail-closed on decode failure when quality enabled.
  - **Alert eligibility:** `alert_allowed` is false when any quality reject applies (serial dev, recycled logo, recycled social, decode fail-closed). When false, runtime must **not** call `enqueue_pons_alert` — no Telegram message (Section 2.1). When true, runtime still applies existing `launch_tier_allowed(tier, launch_min_tier)` as a second gate; sub-threshold tier also produces no Telegram message.
  - **Buy eligibility:** `buy_allowed` false under same quality rejects; trader must not fire when false at unlock_ready. `buy_allowed` and `alert_allowed` must use the same quality reject set — do not implement paths where one is true and the other false for recycle/serial-dev failures.
  - Tier computation uses hardened social count and existing strategy thresholds in `PonsStrategyConfig` (`tier_t1_dev_buy_wei`, `tier_t2_min_socials`, etc.).
- **Pattern reference:** Pure tier decision already in `tier_from_enrichment()` — call it from the engine rather than reimplementing thresholds; admission gate pattern in `pons/buy_safety.py` `evaluate_buy_admission` (structured allow/deny + reason); launch alert tier gate in `runtime.py` + `launch_tier_allowed`.
- **Tests:** New `tests/test_pons_launch_filter.py` for gate ordering, serial dev suppresses buy+alert, recycle suppresses buy+alert, tier passthrough, decode fail-closed.

### Change 4: Hot-path wiring — trader + runtime (`PONS-SOCIAL-04`, `PONS-SOCIAL-05`)

- **Current:** `_handle_launch_after_admission` presigns then waits unlock then fires without filter task; `runtime.py` independently decodes tx for alert metadata.
- **Required vault trader behavior:**
  - After existing min dev buy and `evaluate_buy_admission` checks, enter `_handle_launch_after_admission` and **presign immediately** (unchanged relative ordering vs unlock wait).
  - Start `asyncio.create_task` for filter engine rich phase **before** `_wait_vault_unlocked_l1_tick`, passing event + tx_hash from `PonsLaunchNotification`.
  - At `unlock_ready`: await filter task; if `buy_allowed` is false, log `pons_buy_rejected` with low-cardinality `reason` (`recycled_logo`, `recycled_social_link`, `serial_creator`, `launch_decode_failed`, `quality_redis_unavailable`, etc.), release presigned nonce via existing `self._nonces.release_last()` path, return without fire.
  - If allowed, fire presigned tx as today; schedule async fingerprint record after successful pass (not before fire — first successful eligible launch owns NX keys).
  - **Do not** add pool RPC reads; **do not** move presign after awaiting decode.
- **Required runtime behavior:**
  - Replace inline social/tier decode block in `_enqueue_pons_launch_alert` with the same filter engine call.
  - Enqueue `PONS_LAUNCH` only when `decision.alert_allowed` and `launch_tier_allowed(decision.tier, config.pons.alerts.launch_min_tier)`.
  - Include serialized social links in enqueue payload for formatter; do **not** include reject reasons in payload.
  - Log filter rejects via structlog (`pons_launch_filtered`) — not Telegram.
- **Optional optimization (only if claim verification confirms clean fit):** attach a shared in-flight decode task to `PonsLaunchNotification` from listener so trader and runtime share one RPC round-trip — must not delay listener emit materially.
- **Pattern reference:** Existing presign → unlock → fire sequence in `pons_vault_trader.py`; parallel background task pattern in `pons/tasks.py` `track_background_task` if needed for fingerprint audit writes; launch alert enqueue via `alerting/pons_enqueue.py` `enqueue_pons_alert`.
- **Tests:** Extend `tests/test_pons_vault_trader.py` or add hot-path contract test asserting presign invoked before awaiting filter rich task; mock filter deny → no fire; mock filter allow → fire proceeds.

### Change 5: Post-fill enrichment alignment

- **Current:** `PonsLaunchResolver.enrich_launch` decodes tx post-fill; TRADE alert payload lacks social links section data.
- **Required:**
  - Extend `LaunchEnrichment` in `pons/models.py` to carry social links tuple and quality flags when available.
  - `enrich_launch` uses hardened social extraction; `classify` logs extended `pons_tier_classified` fields: `social_count_effective`, compact `social_kinds`, `quality_flags` when present (structlog + append_event payload — not Telegram).
  - `pons_post_fill.py` TRADE enqueue payload includes social links matching LAUNCH shape for formatter reuse.
- **Pattern reference:** Existing TRADE payload fields in `pons_post_fill.py` (`logo_url`, `tier`, first buyers); post-fill orchestrator pattern unchanged.
- **Tests:** Extend tier gate or post-fill tests only if present after claim verification; otherwise cover via filter unit tests + formatter tests.

### Change 6: Telegram Social Links + Prior Launches bullets (`PONS-SOCIAL-09`)

- **Current:** `_format_prior_launches_section` emits `Launch count` plus inline comma-separated Dexscreener links; no Social Links section on launch/trade bodies.
- **Required:**
  - Add `PonsSocialLinkView` model (kind, url). Optional internal metadata on the model is allowed for structlog/tests only — the formatter must not render recycle/skip/reject warnings on Social Links rows (Section 2.1).
  - Add `social_links` field to `PonsLaunchAlertViewModel` and `PonsTradeAlertViewModel`.
  - New formatter section `_format_social_links_section`: header `Social Links:` then bullet lines per link with human label (Website, Twitter, Telegram, Discord, Farcaster) and clickable MarkdownV2 link via `_md_link`; show `N/A` when empty after extraction.
  - Refactor `_format_prior_launches_section` to bullet layout: header `Prior Launches:` then lines like `$SYMBOL: Dexscreener link` using existing `_DEXSCREENER_RH` template from prompt `12`; retain optional creator exit pct suffix; keep active token exclusion and max three rows; keep `Launch count` header when known.
  - Insert Social Links after identity block, before tier lines, in both `format_pons_launch_alert_message` and `format_pons_trade_alert_message`.
  - Update `pons_alert_build.py` to map payload social links into view models.
  - Respect Telegram caption limits — reuse `_finalize_message` / truncation patterns if section growth risks caption overflow.
- **Pattern reference:** Prompt `12` Dexscreener RH URL and `_md_link` usage; DeBank creator link in `_format_identity_block`; existing prior launch Dexscreener wiring in `_format_prior_launches_section` (refactor layout only).
- **Tests:** Extend `tests/test_pons_alert_formatters.py` for Social Links bullets, Prior Launches bullets, caption limit regression; assert formatter output never contains reject/skip/recycle warning strings when built from a passing alert fixture (Section 2.1 guardrails).

## 8) External Dependencies

- **Robinhood chain RPC:** `eth_getTransaction` for launch calldata decode (rich phase only — parallel to unlock wait).
- **Redis:** Required for hot-path fingerprint and creator-count mirror when `launch_quality.require_redis` is true — same Redis instance used by `PersistenceStore.redis` / `RedisCache`.
- **SQLite:** Durable creator launches via `pons_creator_launches` (existing); optional fingerprint audit mirror async only.
- **Telegram Bot API:** Unchanged transport via existing alert worker; no new message types for rejects.

## 9) Implementation Rules

- Implement Changes **1 → 6 in order**; one bounded slice per Change preferred.
- Absolute `degenscope_v2.*` imports; Python 3.12; strict mypy; Black/Ruff per `AGENTS.md`.
- **Do not** block presign on `getTransaction` or add pool RPC before fire (`PONS-SOCIAL-04`, `PONS-SOCIAL-05`).
- **Do not** emit Telegram alerts for filtered rejects — no enqueue when `alert_allowed` is false (Section 2.1; `PONS-SOCIAL-08`).
- Consume investigation JSON under `playground/out/pons_launch_social_audit/` — do not repeat 66-launch batch unless claim verification finds a gap.
- Redis fail-closed when configured — document in discrepancy log.
- After all Changes: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`.
- Run focused pytest suites per Change.

## 10) Verification Plan

After Change 1:
`poetry run pytest tests/test_pons_social_links.py -q`

After Change 2:
`poetry run pytest tests/test_pons_launch_fingerprint.py -q`

After Change 3:
`poetry run pytest tests/test_pons_launch_filter.py -q`

After Change 4:
`poetry run pytest tests/test_pons_vault_trader.py tests/test_pons_launch_tier_gate.py -q` (adjust test names post claim verification)

After Change 6:
`poetry run pytest tests/test_pons_alert_formatters.py -q`

Mandatory gates after all `src/` changes:
`poetry run mypy src/`
`poetry run black src/ --check`
`poetry run ruff check src/`

Optional bounded replay (read-only, not a gate): run `playground/tests/pons_launch_social_audit_spike.py` against updated production helpers and compare effective counts to `soak_window_scan.json` expectations.

## 11) Acceptance Evidence Contract

Completion chat must include:

1. **Requirement traceability table** — each `PONS-SOCIAL-*` id → Change → files → tests → gaps
2. **Hot-path ordering proof** — presign before await of rich filter task; fire gated at unlock_ready; no new pool RPC on buy path
3. **Redis semantics** — fail-closed behavior when `require_redis: true` and Redis down
4. **Telegram contract** — Section 2.1 delivery tree: filtered launches produce zero Telegram messages; passing LAUNCH/TRADE only; static `_TIER_FOOTNOTES` allowed; no reject/skip/recycle text in formatters or payloads
5. **Mandatory gate results** — mypy/black/ruff commands and outcomes
6. **Discrepancy log** — append-only entries for hardened social count, centralized filter engine, serial-dev alert suppression, Redis fail-closed
7. **Cross-cutting verification pass** per `AGENTS.md` task completion gate

## 12) Deliverables

- New modules: `social_links.py`, `launch_fingerprint.py`, `launch_filter.py`
- Wired vault trader, runtime, post-fill, strategy enrichment
- Typed `pons.launch_quality` config + yaml defaults
- Alert model/formatter updates for Social Links and Prior Launches bullets
- Focused tests listed in Section 10
- Discrepancy log entries in `03_discrepancy_log.md`
- Optional: one-line addition to `00_series_overview.md` Generated File List for prompt `15`

## 13) Out-of-Scope Guardrails

- Do not block presign on launch metadata RPC (synthesis moat).
- Do not add `liquidityPool()` / `getLaunchedToken()` waits before fire.
- Do not use Telegram to surface recycle/serial-dev skip reasons — filtered launches must not enqueue any alert (Section 2.1); do not add footnotes or warning suffixes on passing alerts as a substitute.
- Do not fail-open fingerprint or serial-dev gates when Redis is required.
- Do not change unlock/fire/presign/gas/tip semantics owned by prompt `04`.
- Do not treat DexScreener launchpad buttons as on-chain socials.

## 14) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-read this entire prompt and the Investigation Findings Matrix; treat artifacts under `playground/out/pons_launch_social_audit/` and `playground/out/pons_soak_forensics/timeline.json` as authoritative for investigation facts cited here.
2. Grep-verify every module, function, config key, Redis helper, and architectural relationship cited in Sections 5 and 7 against the **live tree same-day**. Read full hot-path files (`pons_vault_trader.py`, `pons_strategy.py`, `runtime.py`, `pons_listener.py`, `pons_message_formatter.py`, `repository.py`, `redis_cache.py`) — do not trust line numbers in this prompt.
3. Confirm `social_count_from_params()` current implementation and all call sites before refactoring to hardened counting.
4. Confirm presign → unlock wait → fire call order in `_handle_launch_after_admission` and identify exact seam to insert parallel filter task + unlock_ready gate without moving presign later.
5. Confirm `decode_token_launched_log()` provides `pool` on `LaunchedTokenEvent` and that buy snipe calldata encoding does not require a pre-fire pool RPC — verify `predict_pool()` is not invoked on buy path today.
6. Confirm `get_pons_creator_summary()` Redis mirror keys and JSON shape; verify how prior launch count behaves relative to current launch persistence timing (before/after insert) to implement serial-dev threshold correctly.
7. Confirm `launch_min_tier` live value in `config/pons/pons.yaml` and `_enqueue_pons_launch_alert` gate order before adding filter `alert_allowed`.
8. Confirm Section 2.1 Telegram Delivery Contract: filtered launches must not enqueue any alert; `_TIER_FOOTNOTES` is the only footnote class permitted on passing LAUNCH/TRADE bodies.
9. Confirm `_format_prior_launches_section` and `_DEXSCREENER_RH` live constants before bullet refactor; confirm `_md_link` is the correct MarkdownV2 pattern for new Social Links rows.
10. Confirm `RedisCache` primitives available for SET NX EX and pipelining; verify whether new key helper methods belong in `redis_cache.py` vs `launch_fingerprint.py`.
11. Confirm existing tests in `tests/test_pons_vault_trader.py`, `tests/test_pons_launch_tier_gate.py`, and `tests/test_pons_alert_formatters.py` — extend rather than duplicate coverage.
12. Flag **every discrepancy or uncertainty** in completion chat **before** editing. If a claim in this prompt cannot be verified, stop that slice and append `03_discrepancy_log.md` — do not invent replacements.
13. Re-read the Scope Contract after the diff; refuse scope creep into buy timing changes, Telegram reject alerts, warning suffixes on passing alerts, image hashing, or prompt `08` competitive work.

This verification layer exists because the launch quality investigation closed specific hypotheses (chart links on page vs chain, duplicate URL inflation, logo CID recycling, serial creators) and owner feedback locked hot-path speed and Telegram clutter rules — stale assumptions must not reintroduce ASTEROID-style pre-buy RPC blocking or fail-open farm bypass.
