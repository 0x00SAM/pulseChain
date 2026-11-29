# DegenScope Telegram Alert Investigation Report

Investigation covered PRD/technical design, `message_formatter.py`, `alert_router.py`, `argus_ravn_response.py`, `meta_mcap_cluster` pipeline (legacy module names `copycat_meta_*`), `data/degenscope.db`, `logs/degenscope.log` (~852k lines at verification), `logs/errors.log`, prompt-pack `03_discrepancy_log.md`, and `production_integrity_remediation/`. Revised per operator feedback: launchpad/lineage gating intent, renamed classification taxonomy (`meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit`), production-integrity framing for Solana ingest gaps, balanced parallel remediation tracks (§H.0), identity/data-model fix at earliest ingest (not Telegram gate), launchpad/dex/status enrichment with emoji spec, and documentation-alignment notes against `production_integrity_remediation/`.

**Verification pass (2026-07-03):** live code, config, DB, logs, and bounded spikes re-checked. See **§J** (claim verification), **§K** (spike evidence), **§L** (Pump.fun gap analysis), **§M** (corrections), **§N** (open unknowns), **§O** (post-alert performance), **§P** (remediation handoff for prompt author). Counts in §D updated to current soak window. Stable issue IDs **REM-001…REM-026** map to §A feedback rows; **§P.2** is the authoritative inventory for downstream prompt authoring. **Mandatory for prompt authors:** read `Resources/prompts/prompt_structure.md` before drafting any remediation prompt.

---

## A. Feedback-to-Issue Mapping Table

| REM | # | User feedback | Root cause (code/system) | Severity | Suggested fix |
|-----|---|---------------|--------------------------|----------|---------------|
| **REM-001** | **1** | COPYCAT response title too long; includes token address | `SCOPE_ANALYZER` uses `NarrativeClusterPresentation.headline` built in `_build_heavy_update()` as `f"{best.label.upper()} response for {best.display_label}"` where `display_label` falls back to mint/pair/candidate_key (`argus_ravn_response.py:678`). Formatter title is `🧠 {headline} 🧠` (`message_formatter.py:716`). | **High** | User-facing headline from symbol/name + chain; never raw address. Match dexscreener_monitor pattern: `*Ticker*: $SYM` header. |
| **REM-002** | **2** | Analysis Ref, evidence hashes exposed | `format_scope_analyzer_report_message()` always emits `Analysis Ref` + raw `evidence_ids` (`message_formatter.py:718-735`). `_format_scope_evidence_line()` emits `id: \`...\`` (`message_formatter.py:509-510`). | **High** | Operator drill-down via Analyzer button only; strip refs/hashes from Telegram body. |
| **REM-003** | **3** | "Candidate:" → "CA:" copyable | Hardcoded in `rendered_lines` (`argus_ravn_response.py:707`). Analyzer path lacks `_format_scope_identity_block()` backtick CA pattern. | **Medium** | Reuse `_format_scope_identity_block()` for analyzer/copycat response alerts. |
| **REM-004** | **4** | "Rank: copycat" semantically wrong | `rank_argus_ravn_market_candidates()` labels copycat by holder concentration ≥35% + low liq, or score ≤8 (`argus_ravn_response.py:416-428`) — not PRD young-launchpad deprioritization or narrative vamping. See **§B renamed taxonomy** (`argus_deprioritized` vs `young_launchpad` vs `narrative_vamp`). | **Critical** | Realign ranking labels with PRD §11.6 OG/young-launchpad scoring; stop overloading "copycat" in Telegram. |
| **REM-005** | **5** | `DLMMX6e7...` not a contract address | When `snapshot.mint` is null, planner uses `mint=best.mint or best.candidate_key` (`argus_ravn_response.py:605`). DLMM/CLMM strings are Raydium **pool** addresses from ScopeDex WS decode; valid Solana pubkeys but not token mints. DB confirms analyzer alerts on `DLMM…` / `CLMM…` keys. Root cause spans `_extract_candidates` regex over-extraction (§D.2) and enrich/planner identity conflation. | **Critical** | **Identity/data-model fix at earliest entry** — ScopeDex WS decode, structured candidate extraction, enrich `baseToken.address`; separate mint vs pair vs pool; fix planner fallback. **Not** a late Telegram block. |
| **REM-006** | **6** | PRIMARY title `ARGUSRAVNPRIMARYALERT` illegible | Header uses raw `view.trigger` (`message_formatter.py:516`). Trigger is `ARGUS_RAVN_PRIMARY_ALERT`; MarkdownV2 `_` breaks rendering → visual `ARGUSRAVNPRIMARYALERT`. | **High** | Map triggers to display titles; escape or replace underscores. |
| **REM-007** | **7** | 7mo-old token, &lt;1% move — why alert? | Every ScopeDex enrich calls `_queue_argus_ravn_response(..., trigger_kind="primary_alert")` (`scopedex/worker.py:465-472`) with **no** price-change or pair-age gate. `age_seconds` is snapshot recency, not token age (`argus_ravn_response.py:361,587`). | **Critical** | Gate `primary_alert` on PRD §11.6 rules (`priceChange.m5`, `pairCreatedAt`, profile thresholds). |
| **REM-008** | **8** | Creator / Wallet / Fee Recipient all N/A | `format_scope_alert_message()` only fills creator from `known_entities` (`message_formatter.py:521-570`). ScopeDex/Argus path never populates Bags-style `token_recipients`. | **Medium** | Tier-2 alerts: omit N/A blocks or show chain-appropriate fields only. |
| **REM-009** | **9** | Broken `BaseScanhttps://basescanorg` links | On MarkdownV2 parse failure, `telegram_client.py:256` runs `strip_markdown_v2()` which **removes `.`** (`message_formatter.py:72`). `[BaseScan](https://basescan.org/...)` becomes concatenated garbage. | **High** | Fix strip regex (preserve URLs); fix MarkdownV2 escapes at source. |
| **REM-010** | **10** | Internal reason codes in PRIMARY | `format_scope_alert_message()` dumps `Reason Codes` + `Evidence` sections (`message_formatter.py:626-638`). Argus plan appends technical codes (`liquidity_usd_structured`, `copycat_deprioritized`, etc.). | **High** | User summary line only; codes in persisted report, not Telegram. |
| **REM-011** | **11** | Cluster Tokens duplicate CAs | `copycat_meta_pending_candidates`: **12,048 rows / 739 distinct keys** (~16× duplication; was 8,208/548 at initial report). `INSERT OR IGNORE` keys on `(cluster_key, candidate_key, surfaced_at, …)` (`copycat_meta_repository.py:62-97`) — re-registration each enrich cycle. Cluster builder does not dedupe by `candidate_key` (`copycat_meta_worker.py:672-688`). | **High** | Dedupe members by `candidate_key`; stabilize pending registration. |
| **REM-012** | **12** | CA copyable; Dexscreener/GmGn link labels | `_format_copycat_member_block()` uses `_format_scope_identity_block()` with inline explorer + Dexscreener (`message_formatter.py:1207-1213, 477-480`). GMGN only on keyboard (`chain_profiles.yaml:48`, `_build_external_action_keyboard`). | **Medium** | Body: backtick CA + "View on Dexscreener" / "Open in GMGN"; drop inline explorer for tokens. |
| **REM-013** | **13** | Explorer link unnecessary for tokens | Same as above — explorer in every token identity block. | **Low** | Explorer links for wallets/devs only (per PRD §10.3). |
| **REM-014** | **14** | "2 additional members in report ref cmc10…" | `format_copycat_meta_cluster_message()` (`message_formatter.py:1332-1334`). | **Low** | Replace with `_+N others_` (no report ref). |
| **REM-015** | **15** | Mcap formatting | `_format_compact_usd()` uses `$.1fk` / `$.2fM` without thousands separators; change in parens not pipe (`message_formatter.py:1189-1227`). | **Medium** | `$3,220k → $3,810k \| +183%` formatter. |
| **REM-016** | **16** | Absurd mcap `$12572197M` | Likely unit/normalization bug in `baseline_mcap_usd` / `market_cap` at registration or `current_mcap` derivation. DB normal mcaps are ~$100k–$800k; extreme values need replay on reported cluster. `_format_compact_usd` treats any value ≥1M as millions — double-scaling blows up display. | **High** | Validate mcap source field; cap/sanity-check; add tests with DexScreener fixtures. |
| **REM-017** | **17** | Order cluster tokens lowest mcap, newest first | Members follow `detection.members` window order (`copycat_meta_worker.py:672-688`), no sort. | **Medium** | Sort by `(entry_mcap_usd asc, surfaced_at desc)`. |
| **REM-018** | **18** | BSC discovery/alerts must be **four.meme lineage only** (on-curve **and** graduated); Solana gated to known launchpads; all alerts enriched with dex/launchpad/status + emoji | Registry has `fourmeme` (`config/launchpads/bsc.yaml`) with both `on_curve_dex_ids` and `graduated_dex_ids`, but BSC discovery uses generic `bsc_gainers_h24` (all BSC gainers). Lineage classifier (`scopedex/lineage.py`) supports `verified_on_curve` and `verified_graduated` but is **not** applied as discovery/alert gate. Solana registry lists only `pumpfun` and `bags` — **missing** `launchlab` and `printr`. No alert body shows launchpad/status line with operator emoji. | **Critical** | Gate BSC to `fourmeme` lineage (on-curve + graduated/migrated); gate Solana to pumpfun, launchlab, bags, printr DexScreener dex labels; enrich every alert with launchpad/dex/status line per **§C.2**; do **not** exclude graduated four.meme tokens from discovery or OG-interest alerts. |
| **REM-019** | **19** | Exit without matched entry | Config `deliver_exit_for_early_only: false` (`config.yaml:213`) — early exits should not Telegram. DB: 13 `early|exited`, 17 `confirm|exited`; only **1** `meta_mcap_cluster_confirm` + **3** `meta_mcap_cluster_exit` alerts queued (legacy `copycat_meta_*` sub_triggers). Exits can fire on confirm-tracked outcomes while confirm alert was budget-suppressed or user missed it. | **High** | Pair `meta_mcap_cluster_exit` delivery to `meta_mcap_cluster_confirm` delivery ref; suppress orphan exits. |
| **REM-020** | **20** | Exit formatting (bold/italics/UTC+3) | `format_copycat_meta_cluster_message()` uses limited bold; dates are `%Y-%m-%d %H:%M UTC` (`message_formatter.py:1281-1288`). No UTC+3. | **Medium** | Match SOCIAL_LEAD style; operator timezone from config. |
| **REM-021** | **21** | `takeprofit`, `scopedexhttptoken` spacing | Exit reason uses `_copycat_exit_reason_label()` for known codes (`message_formatter.py:1236-1246`) but cluster snapshot exposes raw `route_family` (`message_formatter.py:1262`). Raw codes leak when unmapped. | **Medium** | Humanize all route/reason labels. |
| **REM-022** | **22** | Match SOCIAL_LEAD_SIGNAL style | SOCIAL_LEAD uses `format_alert_message()` (`scoring_resolver.py:391`, `message_formatter.py:112-454`): `*💰 SOCIAL_LEAD_SIGNAL 💰*`, TICKER/NAME/CA, creator block. Scope/Argus/copycat use different templates. | **High** | Single `AlertViewModel` renderer per technical design §10.3; include launchpad/status enrichment line on every alert family. |
| **REM-023** | **23** | Repeated Dexscreener in body + buttons | `_format_scope_identity_block()` embeds Dexscreener link; keyboard also has Dexscreener (`message_formatter.py:477-480`, `_build_external_action_keyboard`). | **Low** | Links in buttons only for Tier-2. |
| **REM-024** | **24** | Production integrity failure — Pump.fun livestream/attention alerts absent; Solana WS decode skips unacceptable | **Not** a benign "BSC-heavy" imbalance. Pump listener was live (**~5,806** `pumpfun_event_detected` in current `degenscope.log`; remediation `07` cited ~6,557 in component log) but intelligence processes only when `shadow_mode: true` (required gate, not an off-switch) and bounded Telegram delivery is blocked by calibration/materiality (`pump_signal_decisions` mostly `unknown`; **0** pump-named triggers in `alerts_sent`). **9** `alert_queued` rows use `route_platform=pumpfun` as `SCOPE_ANALYZER`, not dedicated Pump triggers. PRD/addendum expect livestream-related and direct-launch Pump alerts (`02`, `08c`). Separately, **~39,568** `scopedex_candidate_skipped` events (**17,356** Solana, all `invalid_address`; **13,216** `wildcard_chain` on `all_chains_gainers_h24`) — root cause traced to regex harvest in `scopedex/client.py:_extract_candidates`, not transport decoder failure. Cross-ref: `08a`, `08b`, `08c`, SOAK-F07/F08/F09. | **Critical — production integrity** | Treat as P0/P1 integrity backlog: fix Solana WS candidate extraction (`08a`/`10b`); activate bounded Pump delivery including livestream/attention lane (`08c`/`10c`); restore cross-chain Argus delivery (`08b`); spike explains validation spikes passed transport but ingest selection regressed. |
| **REM-025** | **25** | Data/logs analysis | See section D. | — | — |
| **REM-026** | **26** | Recent commits | See section F (git). | — | — |

---

## B. Classification Taxonomy — Renamed Terms (PRD vs Code)

The word **"copycat"** is overloaded across four distinct concepts. Until renamed, operators and implementers will conflate PRD product semantics, Argus heuristics, `meta_mcap_cluster` mechanics, and narrative vamping.

### B.1 Renamed taxonomy (canonical terms)

| Canonical term | Former / overloaded label | PRD / product meaning | Code location today | Alert / feature type |
|----------------|---------------------------|----------------------|---------------------|----------------------|
| **`og_candidate`** | OG, existing | Old token with real LP/graduation, higher holders, may revive on narrative (PRD §11.6) | Partially in PRD scoring model; **not** in Argus rank | `SCOPE_ALERT` / `SCOPE_ANALYZER` OG pump; `SOCIAL_LEAD` when Bags-correlated |
| **`young_launchpad`** | PRD "copycat" | Young + on-curve launchpad + low mcap/few holders → **deprioritize** vs `og_candidate` | PRD §11.6 table; **not** implemented in Argus rank | Should affect enqueue priority only; never the Telegram trigger name |
| **`argus_deprioritized`** | Rank: copycat | Argus per-token heuristic: concentration ≥35% + low liq, or score ≤8 | `rank_argus_ravn_market_candidates()` (`argus_ravn_response.py:416-428`) | `SCOPE_ANALYZER` heavy path; registers `meta_mcap_cluster` pending |
| **`meta_mcap_cluster`** | COPYCAT meta cluster | ≥4–5 `argus_deprioritized` tokens in 15m window each with ≥10–15% mcap change from own baseline | `copycat_meta_worker.py`, `copycat_meta_cluster.py` | Operator-facing: `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` (early lane internal). Legacy DB/code triggers: `copycat_meta_early` / `copycat_meta_confirm` / `copycat_meta_exit` |
| **`narrative_vamp`** | runner copycat, vamping | Main runner spikes → **fresh** tokens with similar name/ticker (PRD §11.9) | **Not implemented** | Future forge/vamping / narrative cluster alerts |
| **`scopedex_gainer`** | gainer, trending | ScopeDex WS preset + `priceChange.m5/h1/h6/h24` thresholds | ScopeDex presets, Argus primary | `ARGUS_RAVN_PRIMARY_ALERT` / `SCOPE_ALERT` |
| **`pump_attention`** | livestream alert | Pump platform attention/livestream observation (addendum §2) | `pumpfun/attention.py`, shadow-gated worker | Bounded Pump primary / material update (blocked in soak) |
| **`pump_direct_launch`** | fast-lane launch | Direct program-log / WSS create path | `pumpfun/listener.py` | Primary Pump alert independent of API/livestream |

### B.2 Feature-type vs alert-type matrix

| Operator-facing alert family | Underlying classification | Must **not** be labeled |
|-----------------------------|---------------------------|---------------------------|
| `SOCIAL_LEAD_SIGNAL` | Bags social lead / Tier-1 fast lane | "copycat" |
| `SCOPE_ALERT` (light) | `scopedex_gainer`, `og_candidate`, qualified Tier-2 candidate | `argus_deprioritized` rank string |
| `SCOPE_ANALYZER` (heavy) | Narrative cluster / social-market response | Raw `copycat` in title when meaning is `argus_deprioritized` |
| `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` | `meta_mcap_cluster` | PRD "copycat", blanket "copycat meta", or "narrative vamping". Legacy trigger names (`copycat_meta_confirm`, `copycat_meta_exit`) may remain in code/DB; operator-facing copy and this report use the differentiated taxonomy. |
| Pump bounded primary | `pump_direct_launch` and/or `pump_attention` | Bags-shaped template |
| Future vamping alert | `narrative_vamp` | `meta_mcap_cluster` or `argus_deprioritized` |

### B.3 Gap summary

```mermaid
flowchart LR
  PRD_OG["PRD: og_candidate vs young_launchpad"]
  PRD_VAMP["PRD: narrative_vamp"]
  Argus["Code: argus_deprioritized rank"]
  Meta["Code: meta_mcap_cluster"]
  PRD_OG -.->|"not implemented"| Argus
  PRD_VAMP -.->|"not implemented"| Meta
  Argus -->|"feeds registration"| Meta
```

**Verdict:** User feedback on item 4 is correct. "Rank: copycat" reflects `argus_deprioritized`, not PRD `young_launchpad` or `narrative_vamp`. `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` alerts reflect `meta_mcap_cluster`, a third concept — **not** blanket "copycat meta." Remediation must rename internal enums, Telegram labels, and trigger display strings before further tuning. Legacy `copycat_meta_*` identifiers in persistence may remain during migration; operator-facing language and performance analysis use the canonical terms in §B.1.

---

## C. Alert Formatting Gap Analysis

### C.1 Reference patterns

**dexscreener_monitor_v2 / SOCIAL_LEAD (in-repo gold standard)**

- Header: `🚨 *New DexScreener Update* 🚨` or `*💰 SOCIAL_LEAD_SIGNAL 💰*`
- `*Chain*`, `*Ticker*: $SYM`
- `*CA:*\n\`{address}\`` (backtick, copyable)
- Links in keyboard, not duplicated prose
- Escapes `.` in MarkdownV2 text but **not** inside backtick contract block

**onchain-twitter-pipeline (`meta.crypto` reference)**

`External_Projects_to_Reference/onchain-twitter-pipeline/src/onchain_twitter_pipeline/services/webhook_dispatcher.py:64-98` builds chain-aware `meta.crypto` with `launchpad_id` (e.g. `ton`, and TwitterFetcher-compatible slugs such as `pump_fun`, `printr`). DegenScope must **not** import this service; adapt the slug → display-label → emoji mapping into `AlertViewModel` lineage fields consumed by `message_formatter.py`.

### C.2 Launchpad / dex / status enrichment (required on every alert)

**Product rule:** Every Tier-1 and Tier-2 Telegram alert must include a single glance line:

```text
{status_emoji} {launchpad_label} — {status_label}
```

Examples:

- `🟡 four.meme — on curve`
- `🎓 four.meme — graduated`
- `🟢 pump.fun — on curve`
- `🎓 pump.fun — graduated`
- `💰 bags — on curve`
- `🔵 launchlab — on curve`
- `🖨 printr — on curve`

**Emoji spec (operator glance recognition — mandatory in remediation)**

| Status (`lineage.status`) | Emoji | Display suffix |
|---------------------------|-------|----------------|
| `verified_on_curve` | 🟢 (Solana launchpads) / 🟡 (four.meme) / chain-default from registry | `on curve` |
| `verified_graduated` | 🎓 | `graduated` |
| `verified_origin_lineage` | 🔗 | `origin lineage` |
| `unknown_lineage` | ❓ | `lineage unknown` |
| Traditional DEX only (no launchpad) | 🏦 | `{dexId}` |

| Launchpad (`launchpad_id` / DexScreener `dexId`) | Label | Notes |
|--------------------------------------------------|-------|-------|
| `pumpfun` / `pump.fun` | pump.fun | Solana on-curve |
| `bags` | bags | Solana on-curve |
| `launchlab` | launchlab | Solana; registry entry **missing** today |
| `printr` | printr | Solana; registry entry **missing** today |
| `fourmeme` / `four.meme` | four.meme | BSC lineage gate |

Emojis are **not** decorative — they are part of the formatting contract (technical design §10.3 concise evidence). Implement via centralized `format_lineage_status_line(view_model)` shared by SOCIAL_LEAD, Scope, Argus, `meta_mcap_cluster`, and Pump formatters.

### C.3 Current Scope/Argus/Copycat vs desired

| Element | SOCIAL_LEAD / dexscreener_monitor | SCOPE_ANALYZER (COPYCAT response) | `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` |
|---------|-------------------------------------|-----------------------------------|--------------------------------------------------------|
| Title | Trigger or product name | `COPYCAT {address}` | `META MCAP CLUSTER CONFIRM` / `EXIT` (desired); legacy `COPYCAT META CLUSTER CONFIRM` |
| Launchpad/status line | N/A today | **Missing** | Partial `launchpad_dex` only on members |
| CA | `*CA:*` + backticks | `Candidate: {address}` | Per-member block + explorer |
| Internal refs | Hidden | Analysis Ref + evidence IDs | Report ref in overflow |
| Creator | Populated | Always N/A | N/A |
| Links | Keyboard + one explorer | Inline broken on fallback | Inline + keyboard duplicate |
| Reason codes | None in body | `Rank: copycat`, raw codes | Raw `route_family`, `exit_reason_code` |
| Classification label | N/A | Wrong: `copycat` = `argus_deprioritized` | Wrong: blanket "COPYCAT" = `meta_mcap_cluster` |

**Technical design §10.3** requires: typed `AlertViewModel`, concise evidence, no raw provider payloads — **not met** for Scope/Argus/copycat paths.

---

## D. Runtime / Data Analysis — Production Integrity Framing

### D.1 Database (`data/degenscope.db`) — verified 2026-07-03

| Metric | Value | Verification |
|--------|-------|--------------|
| `alerts_sent` by trigger | SCOPE_ANALYZER **39**, SOCIAL_LEAD_SIGNAL **12**, SCOPE_ALERT **3**, TRADE_DECISION **2** | **verified** |
| `alert_queued` in `token_events` by trigger | SCOPE_ANALYZER **54**, SOCIAL_LEAD_SIGNAL **12**, SCOPE_ALERT **4** (incl. 1 `copycat_meta_confirm`, 3 `copycat_meta_exit`), SCOPE_REVIEW **1**, TRADE_DECISION **2** | **verified** — no `alert_queued` table; events in `token_events` |
| `alert_queued` by `route_platform` | scopedex **49**, pumpfun **9**, unset **15** | **verified** |
| `market_snapshots` by chain | solana **2915+**, bsc **1385+**, base **787+**, ethereum **701+** (growing) | **verified** |
| CLMM/DLMM pool keys in snapshots | **1,129** rows where mint/candidate_key is pool-prefixed | **verified** — supports issue **#5** |
| `tokens` by platform | scopedex **703**, pumpfun **47**, bags **20** | **verified** (counts grew since initial report) |
| `token_discovered` events | **31** in `token_events` | **verified** |
| Copycat meta `alert_queued` | 1 `copycat_meta_confirm` (→ `meta_mcap_cluster_confirm`), 3 `copycat_meta_exit` (→ `meta_mcap_cluster_exit`) on SCOPE_ALERT | **verified** — legacy trigger names in DB |
| Copycat pending duplication | **12,048** rows / **739** unique keys | **verified** |
| Pump intelligence | **36** `pump_candidate_states` (`early_attention`), **4,939** attention obs, **49,384** signal decisions, **3,795** materiality rows | **verified** |
| Pump `alerts_sent` | **0** pump-named triggers | **verified** |

### D.2 Logs (`logs/degenscope.log`) — verified 2026-07-03

| Event / pattern | Count | Breakdown | Verification |
|-----------------|-------|-----------|--------------|
| `scopedex_candidate_skipped` | **~39,568** | Solana **17,356** (100% `invalid_address`); `chain=*` **13,216** (`wildcard_chain`); base/eth/bsc/ton remainder | **verified** — total was **understated** at ~28k in initial report |
| `argus_scope_enqueue_suppressed` | **~12,051** | Dominated by `reason=budget_exhausted` on BSC `SCOPE_ANALYZER` | **verified** — was **understated** at ~8,216 |
| `pumpfun_event_detected` | **~5,806** | Direct listener active | **partially verified** — remediation `07` cited ~6,557 in `pumpfun.log` |
| `copycat_meta_confirm_fired` | **1** | BSC cluster, 12 members | **verified** |
| Solana enrich errors | Present | `scopedex_http_enrich_failed` / ReadError in `errors.log` | **verified** |
| GeckoTerminal **429** | Visible in soak | Retries in component logs | **verified** (sampled) |

**Solana `invalid_address` root cause (verified):** `scopedex/client.py:_extract_candidates()` recursively scans the entire WS JSON/binary payload with `BASE58_RE` / `HEX_RE`, harvesting truncated hex fragments and non-mint strings. Pre-enrich gate (`evaluate_scopedex_candidate_gate`) correctly rejects them; transport decoder spike still **PROCEED** on fixtures — failure is **candidate selection**, not TLS/WS transport.

**Sample invalid Solana keys from logs:** `1a812dad85d3ffa1d2ec8b3a53ca498da31` (38-char hex fragment), `5fdbd3741ef79af221434f34ec4d14318fd` — none pass `TokenIdentity.from_address('solana', …)`.

**CLMM/DLMM path (separate from skip flood):** pool pubkeys **pass** `TokenIdentity` validation and are enriched as mints (**1,129** snapshot rows). Issue **#5** is **identity/data-model integrity** — mint vs pair vs pool conflation at ingest and planner (`argus_ravn_response.py:605` `mint or candidate_key` fallback), not a late Telegram filter problem.

### D.3 Production integrity failure (not discovery imbalance)

This is **not** adequately explained as "BSC-heavy, Solana-light." The soak and DB evidence show **broken or gated product loops** that validation spikes were meant to prevent:

| Failure mode | Evidence | PRD / remediation intent | Severity |
|--------------|----------|--------------------------|----------|
| **Solana ScopeDex ingest corruption** | **~39,568** skips; **17,356** Solana `invalid_address`; regex harvest in `_extract_candidates`; transport spike **PROCEED** | `08a`, SOAK-F07 — structured `baseToken.address` extraction | **P1 integrity** |
| **Pump alert surface absent** | **~5,806** listener events; **36** attention candidates; **9** pumpfun `alert_queued` as `SCOPE_ANALYZER`; **0** pump triggers in `alerts_sent`; `shadow_mode: true` required for intelligence worker | `02`, `08c` — bounded delivery incl. livestream | **P1 integrity** |
| **Argus delivery collapse** | **73** `alert_queued` total vs **56** `alerts_sent`; **~12,051** budget suppressions; BSC analyzer flood | `03a`, `08b` — cross-chain Tier-2 delivery | **P1 integrity** |
| **Alert diversity collapse** | **12** SOCIAL_LEAD (not 1); dominated by BSC SCOPE_ANALYZER | `07c` priority lanes | **P0 delivery** |
| **Misleading BSC prominence** | Generic `bsc_gainers_h24`; no `fourmeme` preset in `presets.yaml` (spike fixture only) | Item **#18** — four.meme lineage gate | **Critical gating** |

**Interpretation:** Operators received a narrow, mislabeled slice of intelligence (`meta_mcap_cluster` exits + analyzer flood on BSC-scopedex keys) while **primary product surfaces** — Pump livestream/attention, Solana gainers, OG pumps with social correlation, requalification Telegram — did not reach Telegram. That is a **production integrity** failure, not a tuning preference.

### D.4 What's missing vs PRD

- Solana gainers/trending (preset exists; candidates skipped at decode)
- Pump.fun livestream/attention bounded alerts (listener live; delivery shadow-gated)
- Dex profile/boost/requalification alerts (enabled in config; no Telegram evidence in DB)
- OG pump with tweet correlation (search queued; not user-friendly alerts)
- four.meme-filtered BSC discovery (**on-curve and graduated**)
- Solana launchlab/printr lineage gating (not in registry)
- Launchpad/status enrichment line on any alert family

---

## E. Entry/Exit Signal Audit

### Config

- `deliver_exit_for_early_only: false` — Telegram exits only for **confirm** lane (`copycat_meta_worker.py:500-503`; operator-facing: `meta_mcap_cluster_exit` on confirm-tracked outcomes).

### DB outcomes (exited)

| Lane | Reason | Count |
|------|--------|-------|
| confirm | take_profit | 13 |
| confirm | momentum_stall | 4 |
| early | take_profit | 13 |

### Delivered Telegram

| sub_trigger (legacy DB) | Operator-facing type | Count |
|-------------------------|---------------------|-------|
| `copycat_meta_confirm` | `meta_mcap_cluster_confirm` | 1 |
| `copycat_meta_exit` | `meta_mcap_cluster_exit` | 3 |

### Interpretation

- **Confirm entry did fire** once (`cluster_id=540282586f13…`, 12 members, bsc/scopedex_http_token) — logged `copycat_meta_confirm_fired` (legacy event name). This is `meta_mcap_cluster_confirm`, not narrative vamping.
- **3 exit alerts** likely match confirm-tracked outcomes (17 confirm-lane exits total; only subset delivered due to timing/budget).
- **13 early-lane exits** recorded in DB but **not** delivered (config correct).
- **User "exit without entry"** plausibly from: (a) early internal tracking visible in logs/DB but not Telegram, (b) confirm alert missed amid analyzer noise, (c) exit for a single-member view (`cluster_size=1` in exit builder, `copycat_meta_worker.py:549-545`) that doesn't resemble the earlier cluster confirm card.

**Recommendation:** Persist `target_report_ref` on `meta_mcap_cluster_exit` alerts and require `meta_mcap_cluster_confirm` delivery record before exit Telegram; rename operator-facing copy from legacy `copycat_meta_*` to `meta_mcap_cluster_*`; surface "No entry alert delivered" in operator forensics.

---

## F. Recent Git Context (last 10 commits)

| Commit | Summary | Alert relevance |
|--------|---------|-----------------|
| `041517e` | **`meta_mcap_cluster`** — persistence, formatter, worker, migration 024 (legacy "copycat meta-cluster" naming) | Direct source of `meta_mcap_cluster_confirm`/`exit` formatting issues (#11–23); overloaded "copycat" naming |
| `235172f` | **Argus delivery budgets** + alert family counters | Explains suppression; does not explain Solana decode failure (#24) |
| `cffc0ee` | ScopeDex candidate evaluation telemetry | More skip logging |
| `ea923a4` | Alert forensics + error handling | Forensics in worker, not user message cleanup |
| `8b54a58` | Scope alert identity validation | DLMM/pool keys may still pass as Solana pubkeys (#5) |
| `e893f0b` | Bags auth / coordinator | Trading path, not Telegram format |
| `6c18bb9` | Repo hygiene | — |
| `d8dcb8f` | Import cleanup | — |
| `806a507` | SQLite hot-path indexes | Performance |
| `2282d48` | **Argus/RAVN response** planner | Root of analyzer response + PRIMARY alert semantics (#1–10) |

**Regression window:** `2282d48` + `041517e` + `235172f` introduced the current Telegram experience.

---

## G. Launchpad Lineage Gating and Discovery (Multi-Chain)

### G.1 Chain policy (corrected operator intent)

| Chain | Discovery / alert gate | On-curve | Graduated / migrated | Must remain eligible for OG / gainer alerts |
|-------|------------------------|----------|----------------------|---------------------------------------------|
| **BSC** | **four.meme lineage only** | `dexId=fourmeme` | `pancakeswap` (per `bsc.yaml`) | **Yes** — migrated four.meme tokens can be OG or show price gains |
| **Solana** | Known launchpads only | `pumpfun`, `launchlab`, `bags`, `printr` DexScreener labels | `pumpswap`, `meteora`, etc. per registry | Yes |
| Base / ETH | Tier-2 ScopeDex; no static launchpad-only gate per TDD | dynamic lineage evidence | dynamic | Per profile |
| TON | ScopeDex + shape validation | per `ton.yaml` | per evidence | Per profile |

**Wrong prior recommendation:** "BSC four.meme on-curve only" — that would **lock out** graduated four.meme tokens with legitimate OG or gainer interest. Correct gate is **lineage membership** (`matched_launchpad_ids` includes `fourmeme`), regardless of `verified_on_curve` vs `verified_graduated`.

### G.2 Implementation status

| Layer | BSC four.meme | Solana launchpads |
|-------|---------------|-------------------|
| **Registry** | `config/launchpads/bsc.yaml` — on-curve + graduated dex ids | `solana.yaml` — pumpfun, bags only; **launchlab/printr missing** |
| **Classifier** | `scopedex/lineage.py` — dynamic `matched_launchpad_ids` | Same |
| **Discovery preset** | **Missing** four.meme WS preset (`dexIds=fourmeme`); uses `bsc_gainers_h24` | `solana_pumpfun_on_curve` exists; launchlab/printr presets **missing** |
| **Alert filter** | **Not applied** — generic BSC gainers | No unified launchpad-only gate |
| **Alert enrichment** | **Not rendered** | Partial `launchpad_dex` on `meta_mcap_cluster` members only |

**To gate BSC to four.meme lineage:** Add WS launchpad preset(s) for on-curve discovery; apply lineage classifier on **all** BSC enrich/alert paths so graduated four.meme pairs pass; reject non-four.meme BSC candidates at pre-enrich gate. Consult `External_Projects_to_Reference/Four-Meme` for contract/dexId evidence.

**To gate Solana:** Extend `config/launchpads/solana.yaml` with `launchlab` and `printr`; add matching ScopeDex presets; gate on DexScreener `dexId` labels per spike fixtures in `playground/out/dexscreener_spike/`.

---

## H. Prioritized Remediation Plan

Remediation is **parallel tracks**, not a sequential "fix meta cluster first" program. Reducing `SCOPE_ANALYZER` budget without simultaneously restoring Pump delivery, Solana ingest, and launchpad gating would worsen operator-visible diversity. `meta_mcap_cluster` formatter and threshold work proceeds **in parallel** with — not ahead of — broken primary surfaces.

### H.0 Balanced remediation tracks (parallel workstreams)

| Track | Priority | Scope | Owner prompts | REM-IDs | Must not |
|-------|----------|-------|---------------|---------|----------|
| **A — Identity / data model** | **P0** | Mint vs pair vs pool separation; stop DLMM/CLMM pool keys at ScopeDex WS decode, structured candidate extraction, enrich identity resolution — **not** a late Telegram gate | `08a`, **`10a`**, item **#5** | REM-005 | Block only at formatter while ingest still stores pool keys as mints |
| **B — Solana ScopeDex ingest** | **P0** | Replace `_extract_candidates` regex harvest with structured `baseToken.address` / pair fields | `08a`, **`10b`**, SOAK-F07 | REM-024 | Treat as transport failure; regex spike already disproves |
| **C — Pump.fun delivery** | **P0/P1** | Bounded promotion of `pump_direct_launch` + `pump_attention` (livestream/attention) to dedicated triggers/formatters | `02`, `08c`, **`10c`**, §L | REM-024 | Fold into `SCOPE_ANALYZER` only; suppress Pump while tuning meta cluster |
| **D — Launchpad / lineage gating** | **P0/P1** | BSC four.meme lineage; Solana pumpfun, launchlab, bags, printr registry + presets | `08a`/`08b`, **`10d`**, §G, item **#18** | REM-018 | Gate graduated four.meme out of discovery |
| **E — Argus delivery / budgets** | **P1** | Cross-chain Tier-2 delivery; deprioritize per-token `SCOPE_ANALYZER` **only alongside** tracks B–D | `03a`, `08b`, **`10e`**, REM-INT-01 | REM-004, REM-007, REM-024 | Cut analyzer budget in isolation while Pump path remains at 0 dedicated alerts |
| **F — `meta_mcap_cluster` product** | **P1** | Confirm/exit pairing, formatter, dedupe, operator rename to `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` | `08d`, **`10f`**, items **#11–#23** | REM-011–021, REM-019 | Over-index meta cluster remediation while Pump alerts absent |
| **G — Formatting / taxonomy** | **P1** | `AlertViewModel`, lineage line, strip internal refs, trigger display map | §C, prompt `27`, **`10g`** | REM-001–003, REM-006, REM-008–010, REM-012–014, REM-022–023 | Use blanket "copycat meta" in operator copy |

### Quick wins (formatting, 1–3 days)

1. **Trigger display map** — `ARGUS_RAVN_PRIMARY_ALERT` → "Market Alert"; fix MarkdownV2 underscore breakage (#6). **Achievable** — formatter-only.
2. **Strip operator fields from Telegram** — Analysis Ref, evidence IDs, reason codes (#2, #10). **Achievable**.
3. **Fix `strip_markdown_v2`** — do not strip `.` inside URLs; reduce fallback damage (#9). **Achievable** — verified bug at `message_formatter.py:72`.
4. **Rename operator-facing labels** — `argus_deprioritized` → "Low-priority market profile"; `meta_mcap_cluster` → "Coordinated mcap cluster" (#4, §B). **Achievable**.
5. **Launchpad/status line** — `format_lineage_status_line()` with emoji spec (§C.2). **Achievable** — registry + `lineage.py` exist; renderer missing.
6. **COPYCAT response template** — CA backticks, symbol headline (#1, #3). **Achievable**.
7. **`meta_mcap_cluster` formatter** — dedupe, sort, `+N others`, mcap pipe (#11, #14–17, #21). **Achievable** — track **F**, parallel with C/D.
8. **Tier-2 identity block** — Dexscreener/GMGN in keyboard only (#12, #13, #23). **Achievable**.

### Medium (logic, ~1 week) — **parallel P0/P1 tracks** (see §H.0)

9. **Solana WS candidate extraction** — replace regex harvest in `_extract_candidates` with structured `baseToken.address` / pair fields (#24, `08a`). **P0 track B** — **achievable**; spike confirms root cause; blocks 17k+ Solana skips.
10. **Identity / data model: mint vs pool** — DLMM/CLMM pool addresses must **not enter** wrong ingest paths; resolve `baseToken.address` at enrich; reject pool-only keys before snapshots and Argus planner (`argus_ravn_response.py:605` `mint or candidate_key` fallback). **P0 track A** — **achievable**; 1,129 bad rows; may require revisiting mint/pair/pool separation across ScopeDex worker and persistence. **Not** a Telegram-only block.
11. **Pump bounded delivery** — calibration promotion + dedicated Pump trigger/formatter path for `pump_direct_launch` and `pump_attention` / livestream (`08c`). **P0/P1 track C** — API **verified**; **9** pumpfun rows queued as analyzer-shaped cards, **0** pump-named `alerts_sent`; must run **in parallel** with budget work.
12. **BSC four.meme lineage gate** — promote spike preset to `presets.yaml`; classifier on enrich (#18, §G). **P0/P1 track D** — **achievable** — fixture in `launchpad_fields_probe.json`.
13. **Solana launchpad registry** — add launchlab, printr after dexId spike (#18). **P1 track D** — **blocked** on label spike (§N).
14. **Argus cross-chain delivery** — raise budgets or fix BSC analyzer flood (#24, `08b`). **P1 track E** — **achievable** — 12k suppressions measured; **do not** execute budget cuts without tracks C + B active.
15. **PRIMARY alert gates** — PRD §11.6 price change + token age (#7). **P1 track E** — **achievable**.
16. **`meta_mcap_cluster` pending dedupe** (#11). **P1 track F** — **achievable**.
17. **`meta_mcap_cluster` exit/entry pairing** (#19). **P1 track F** — **achievable**.
18. **Conditional creator block** (#8). **Achievable**.

### Architectural (PRD alignment, multi-sprint)

19. **Unified `AlertViewModel` renderer** — SOCIAL_LEAD house style + lineage line for all triggers (#22, technical design §10.3).
20. **OG / young_launchpad / narrative_vamp classification rewrite** — pair age, launchpad lineage, narrative cluster, runner→fresh vamping (#4, §11.6, `03a`).
21. **Mcap normalization contract** — single USD source, sanity bounds, tests (#16).
22. **Requalification / dex-update / tweet-correlation alert surfaces** — wired but not reaching Telegram (#24).
23. **Production integrity closure** — execute `production_integrity_remediation/08a–08c` stop conditions; document spike-vs-soak regression for Solana decode (#24, §I).

---

## I. Documentation Alignment

### I.1 Authority stack (current)

1. `Tracked_Resources/modern_degenscope_prd.md` (+ Pump and profitability amendments)
2. `Tracked_Resources/modern_degenscope_technical_design.md` (+ companions)
3. `Resources/prompts/modern_degenscope_prompt_pack/` (canonical implementation sequence)
4. `Resources/prompts/production_integrity_remediation/` (post-audit + Jul 2 soak extensions `07`–`09`)
5. Live code, config, soak artifacts

### I.2 Stale or misaligned docs (recommend updates — do not block on doc edits)

| Topic | PRD / TDD intent | Prompt pack / remediation refined intent | Current code/config gap | Recommended doc sync |
|-------|------------------|----------------------------------------|-------------------------|---------------------|
| BSC launchpad gate | TDD §9: four.meme + dynamic lineage; graduated allowed | This report §G; not "on-curve only" | Generic `bsc_gainers_h24` | Add BSC lineage gate to `03_discrepancy_log.md`; cross-ref `08a`/`08b` |
| Solana launchpads | PRD multi-launchpad Solana Tier-1/2 | User: pumpfun, launchlab, bags, printr | Registry missing launchlab/printr | Extend prompt `16`/`17` acceptance criteria; add registry entries |
| "Copycat" taxonomy | PRD §11.6 young launchpad deprioritization | Renamed terms §B (`meta_mcap_cluster`, `meta_mcap_cluster_confirm`/`exit`); `08d` exit/cluster contract | Argus + legacy `copycat_meta_*` overload "copycat" | Update `08d`, prompt `26`/`27` glossary; operator-facing rename; legacy DB triggers may remain |
| Pump livestream alerts | Pump addendum §2 attention plane | `02`, `08c` bounded delivery matrix | `shadow_mode: true` in soak | `08c` artifact template; operator matrix in `07` overview |
| Alert formatting | TDD §10.3 `AlertViewModel` | Prompt `27` + §C.2 emoji lineage line | No shared lineage renderer | Add lineage display contract to prompt `27` deliverables |
| Production integrity | Audit `audit_report.md` finding set | `07`–`09` soak findings SOAK-F01–F16 | Telegram report predates soak extension | Cross-link this report items #24/#18 to `08a`–`08c` owners |
| onchain-twitter-pipeline | Reference only (D3, D53 in discrepancy log) | `meta.crypto.launchpad_id` slug taxonomy | Not consumed in formatters | Document slug→emoji map in prompt `27` or chain_profiles |

### I.3 Prompt-pack vs remediation handoff

- **Foundations (`01`–`06`):** source taxonomy, Pump closure, ScopeSocial, Argus loop design, hot-path, style — largely complete per overview.
- **Soak blockers (`07a`–`07d`):** P0 before trusting any alert diversity metrics.
- **Telegram/product integrity (`08a`–`08c`, `08d`):** own items **#18**, **#24**, and formatting gaps **#1–#23**.
- **This investigation report** should be cited by `06_final_remediation_verification` and any Telegram-focused implementation prompt; findings **#24** supersede the earlier "rebalance Argus budgets alone" framing — remediation is **parallel tracks** per §H.0 (identity ingest, Pump delivery, Solana decode, launchpad gating, `meta_mcap_cluster` product, formatting). **§P** is the authoritative handoff for new **`10a`–`10i`** prompts; **`Resources/prompts/prompt_structure.md`** is the mandatory prompt template for authoring them.

---

## J. Claim Verification Status (2026-07-03)

| # / topic | Claim | Status | REM | Evidence / correction |
|-----------|-------|--------|-----|---------------------|
| 1–3, 6, 9–10, 12–15 | Formatter / MarkdownV2 / internal refs | **verified** | REM-001–003, 006, 008–010, 012–015 | `message_formatter.py`, `argus_ravn_response.py`, `telegram_client.py` |
| 4 | "Rank: copycat" overload | **verified** | REM-004 | `argus_ravn_response.py:416-428` — `argus_deprioritized`, not PRD `young_launchpad` |
| 5 | DLMM/CLMM pool as CA | **verified** | REM-005 | **1,129** snapshots; CLMM passes `TokenIdentity`; ingest/planner conflation at earliest paths + `argus_ravn_response.py:605` fallback — fix at decode/extract/enrich, not Telegram gate |
| 7 | No price-age gate on PRIMARY | **verified** | REM-007 | `scopedex/worker.py:465-472` always `primary_alert` |
| 11 | Copycat pending duplication | **verified** | REM-011 | 12,048 / 739 rows (worsening) |
| 16 | Absurd mcap display | **partially verified** | REM-016 | `_format_compact_usd` ≥1M→millions logic confirmed; cluster replay not run |
| 18 | BSC four.meme + Solana launchpad gating | **verified** | REM-018 | `bsc.yaml` registry ok; `presets.yaml` generic BSC; `solana.yaml` missing launchlab/printr |
| 19 | Exit without entry | **partially verified** | REM-019 | Config + DB outcomes match; 1 confirm queued, 3 exit queued, 3 SCOPE_ALERT sent |
| 24 | Solana skip volume | **incorrect → corrected** | REM-024 | **~39,568** total, not ~28,430; Solana = `invalid_address` only |
| 24 | Argus suppression volume | **incorrect → corrected** | REM-INT-01 | **~12,051**, not ~8,216 |
| 24 | `shadow_mode` blocks listener | **incorrect** | REM-024 | `shadow_mode: true` **enables** intelligence worker (`pumpfun/worker.py:481,642`); disables when false |
| 24 | 0 pump `alert_queued` | **incorrect** | REM-024 | **9** pumpfun `SCOPE_ANALYZER` queued; **0** dedicated Pump trigger in `alerts_sent` |
| D.1 SOCIAL_LEAD count | 1 sent | **incorrect** | **12** in `alerts_sent` |
| D.1 `alert_queued` table | implied SQL table | **incorrect** | Use `token_events` where `event_type='alert_queued'` |
| Solana skip root cause | corrupt base58 transport | **partially incorrect** | Regex over-extraction in `_extract_candidates`; transport decoder **PROCEED** |
| launchlab / printr dexId | registry gap | **verified** missing registry | **unknown-needs-spike** for exact DexScreener `dexId` labels before config |
| Requalification Telegram | ledger-only gap (D52) | **superseded** | D55: `SCOPE_REVIEW` implemented; **1** queued in current DB |
| Pump livestream API | attention plane usable | **verified** | `capability_matrix.json` — `currently_live`, playlist, metadata **verified_usable** |

---

## K. Spike Evidence and Remediation Achievability

| Spike | Command / artifact | Verdict | Proves / disproves | REM | Remediation achievable? |
|-------|-------------------|---------|-------------------|-----|------------------------|
| ScopeDex transport + decoder | `poetry run python playground/tests/scopedex_transport_decoder_spike.py --mode fixture` → `playground/out/dexscreener_spike/transport_decoder_report.json` | **PASS** (`PROCEED`) | Browser TLS + fixture replay decode work; **does not** prove WS candidate selection | REM-024 | **Yes** — fix `_extract_candidates` per **`10b`** / `08a` without re-opening transport |
| WS extraction root cause | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` (verification pass) | **PASS** (`root_cause_confirmed`) | 500/500 sampled Solana skips fail `TokenIdentity`; regex harvest is root cause | REM-005, REM-024 | **Yes** — **`10a`** + **`10b`** |
| Pump attention API preflight | `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json` | **PASS** | `currently_live`, per-mint, metadata routes live | REM-024 | **Yes** — **`10c`** / `08c`; delivery blocked downstream |
| Pump shadow calibration | `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json` | **PASS** (bounded) | `attention_ignition` → `approved_bounded_delivery`; cohort evidence thin | REM-024 | **Yes** — **`10c`** calibration checklist |
| Pump flow replay | `poetry run python playground/tests/pumpfun_attention_flow_replay_spike.py` | **FAIL** (`incomplete_fields_blocked`) | Buy/sell fixtures lack deterministic mint in replay | — | **Partial** — §P.7 deferred |
| Launchpad field probe | `playground/out/dexscreener_spike/launchpad_fields_probe.json` | **PASS** | four.meme on-curve + graduated; pumpfun on-curve/graduated dexIds | REM-018 | **Yes** — **`10d`** BSC preset; launchlab/printr **unknown** |
| Manual trade proof | `playground/out/pumpfun_launch_attention_manual_trade/manual_buy_sell_proof.json` | **BLOCKED** (D63) | No live buy/sell in session | — | **Deferred** — §P.7 |

---

## L. Pump.fun Gap Analysis (PRD / prompts vs runtime)

### L.1 Expected alert types and functionalities

Sources: `modern_degenscope_pumpfun_intelligence_addendum.md`, remediation `02`, prompt pack `11`–`14d`, `08c`.

| Expected surface | PRD / prompt intent | Implemented in code? | Delivered to Telegram? | Blocker |
|------------------|---------------------|----------------------|------------------------|---------|
| **Direct launch (WSS/RPC create)** | Primary fast-lane alert independent of API | **Yes** — `pumpfun/listener.py`, `parser.py`, events in DB | **No** — no pump-named `alerts_sent` | Intelligence routes via Argus `SCOPE_ANALYZER`; budgets + identity path |
| **Livestream / attention observation** | `currently_live`, viewer trajectory, playlist | **Yes** — `attention.py`, `live_sampler.py`, **4,939** obs | **No** | `pump_signal_decisions`: **44,649** `unknown`; materiality mostly `suppressed`; calibration not promoting |
| **`attention_ignition` policy** | Watch / early alert on velocity | **Yes** — `signals.py`, calibration matrix | **No** | Shadow calibration approved but soak `qualify_count=0` in matrix |
| **`viewer_swarm` policy** | Acceleration / spike frequency | **Yes** — policy seam | **No** | `remaining_blocker: needs_first_shadow_cohort_sample` in success matrix |
| **`attention_flow_confirmation`** | Attention + net direct flow | **Partial** — flow window seam; parser mint incomplete | **No** | Flow replay spike `incomplete_fields_blocked` |
| **`attention_trap` / risk suppression** | Downgrade without erasing evidence | **Yes** — `suppress` decisions (**1,152**) | N/A (suppression) | Working as designed in shadow |
| **Material update / edit** | Follow-up on same mint thread | **Yes** — `edit` materiality (**1,934**) | **No** | No Telegram promotion path observed |
| **Creator profile / launch history** | Enrichment for ranking | **Yes** — sampler persists profiles | N/A | Follower counts **unknown** (D46 — `verified_usable_with_constraints`) |
| **On-curve vs graduated** | `complete`, `progress`, reserves | **Yes** — curve snapshots + metadata | **No** in alerts | Lineage not rendered on Pump Telegram (no Pump formatter path) |
| **Twitter / social correlation** | Search queued on qualify | **Partial** — `ArgusRavnSocialCorrelation` in worker | **No** user-facing OG pump alerts | Social lane idle per `08c`; search requests not yielding Telegram |
| **Fee-surface labels** | Pass-through on Pump events | **Yes** — taxonomy wired (D37–D40) | **No** separate Pump fee Telegram | Uses Bags-shaped / scope paths only |
| **Bounded delivery promotion** | Operator Telegram when calibrated | **Seam exists** — `calibration.py` | **No** | `config.yaml` `pumpfun.intelligence.shadow_mode: true`; Argus budgets; no `qualify` decisions in soak |

### L.2 Discovery vs alert funnel (current soak)

```text
pumpfun_event_detected (log)     ~5,806
  → pump_attention_observations       4,939 (71 distinct mints)
  → pump_signal_decisions            49,384 (mostly decision=unknown, shadow_mode=1)
  → pump_candidate_states                36 (lifecycle_state=early_attention)
  → alert_queued (route_platform=pumpfun)  9 (all SCOPE_ANALYZER)
  → alerts_sent (pump trigger)            0
```

### L.3 Livestream-specific findings

- API contract **verified** (D41/D42): `frontend-api-v3/coins/currently-live` returns `mint`, `num_participants`, `playlist_url`, `livestream_title`.
- Sampler + attention feature pipeline **running** under `shadow_mode: true`.
- **No** operator Telegram with livestream context (title, viewer velocity, playlist link) in `alerts_sent`.
- Remediation `08c` owns activation matrix; achievability **confirmed** at API + code seam level; blocked on calibration promotion + formatter/trigger wiring, not API availability.

### L.4 `shadow_mode` semantics (correction)

| `shadow_mode` | Intelligence worker | Listener | Bounded Telegram |
|---------------|---------------------|----------|------------------|
| `true` (current) | **Runs** — observations, decisions, `alert_queued` via Argus | **Runs** | **Not observed** — calibration/materiality/budgets |
| `false` | **Skipped** (`return 0` at worker entry) | **Runs** | Would not fix delivery alone — disables intelligence |

Enabling bounded delivery requires calibration-approved promotion **and** explicit delivery path audit per **`10c`** / `08c`, not simply flipping `shadow_mode` to false (**REM-024**, **§P.7**).

---

## M. Corrections to Initial Report

| Initial claim | Correction | REM |
|---------------|------------|-----|
| ~28,430 `scopedex_candidate_skipped` | **~39,568** at verification; log grew during soak | REM-024 |
| ~8,216 Argus suppressions | **~12,051** `argus_scope_enqueue_suppressed` | REM-INT-01 |
| SOCIAL_LEAD **1** in `alerts_sent` | **12** |
| SCOPE_ANALYZER **28** sent | **39** sent (**54** queued) |
| `shadow_mode` blocks intelligence | **Inverted** — `shadow_mode: true` is **required** for intelligence worker |
| 0 pump `alert_queued` | **9** as `route_platform=pumpfun` (Argus analyzer shape) |
| Solana skips = "corrupt WS base58 transport" | **Regex over-extraction** in `_extract_candidates`; transport spike still passes |
| `alert_queued` SQL table | Events live in **`token_events`** |
| Copycat 8208/548 pending | **12,048/739** (same defect, worse) |
| "22 SOCIAL_LEAD in extended soak" | Current DB shows **12**; extended-window claim **not re-verified** |

---

## N. Open Unknowns (spikes could not close)

| Unknown | Why open | REM / owner | Prompt owner |
|---------|----------|-------------|--------------|
| Exact DexScreener `dexId` for **launchlab** and **printr** | No rows in `launchpad_fields_probe.json`; registry entries need spike-verified labels | REM-018 | **`10d`** + dexscreener probe extension |
| Absurd mcap **$12572197M** on specific cluster card | Formatter logic confirmed; cluster-specific `baseline_mcap_usd` replay not run | REM-016 | **`10f`** formatter + normalization |
| Whether all **9** pumpfun `alert_queued` reached Telegram | Queued as SCOPE_ANALYZER; only **39** analyzer sent total — per-event trace not run | REM-024 | **`10c`** + alert forensics |
| **`token_not_discovered`** skip volume | Pattern exists in `alert_router.py:678`; **1** log hit in current `degenscope.log` — not the dominant bottleneck | — | **`08b`** still relevant for budget collapse |
| Live Telegram message samples | Not re-fetched in verification pass | — | Operator replay |
| Pump manual buy/sell proof | D63 blocked | — | Remediation **`02`** / prompt `06` |

---

## O. Post-Alert Performance Analysis

**Analysis date:** 2026-07-03 (post-remediation soak window). **Script:** `playground/tests/alert_performance_analysis.py`. **Machine-readable output:** `playground/out/alert_performance_analysis/alert_performance_analysis.json`. **Methodology:** mirrors `production_integrity_remediation/07` soak evidence style and `scope_signal_outcome_replay.py` — anchor at alert delivery time (`alerts_sent.sent_at`), measure mcap change at +5m/+15m/+60m from `market_snapshots` or `pump_curve_snapshots`, cross-reference `copycat_meta_alert_signal_outcomes` for confirm/exit lane realized P&amp;L.

### O.1 Service state and data window

| Item | Value |
|------|-------|
| systemd `degenscope` | **inactive** |
| Live process | **Running** via `poetry run degenscope --serve` (auto-restarted during analysis; graceful SIGTERM attempted) |
| Analysis data source | **Stopped-state SQLite snapshot** through `market_snapshots` max `2026-07-03T16:11:29Z` |
| Alert window | `2026-07-03T13:44:03Z` → `2026-07-03T16:09:02Z` (~2.5 hours) |
| Alerts analyzed | **60** total (`alerts_sent.status=sent`); **58** excluding `TRADE_DECISION:*` |
| Horizon caveat | **+4h/+24h not evaluable** — soak too short; +60m only reliable for alerts before ~15:09Z |

### O.2 Landed alert inventory

| Trigger | Sent | Distinct mints | Notes |
|---------|------|----------------|-------|
| `SCOPE_ANALYZER` | 43 | 43 | Dominant lane; BSC/EVM + Solana scopedex/pumpfun |
| `SOCIAL_LEAD_SIGNAL` | 12 | 12 | All Solana **bags** (STIMMY, SLOWLY, CLAUDIA, NIKITA, 250, 67) |
| `SCOPE_ALERT` | 3 | 3 | BSC `meta_mcap_cluster_exit` cards (3 queued exits; 1 `meta_mcap_cluster_confirm` queued, not in `alerts_sent`) |
| `TRADE_DECISION:BUY` / `SELL_ALL` | 1 / 1 | 1 | SLOWLY scalping round-trip |

**Queued but not delivered (context):** 79 `alert_queued` token events vs 60 `alerts_sent`; prior budget suppression (~12k Argus suppressions) still collapses non-social diversity.

### O.3 Post-alert performance by trigger

Primary metric: **market-cap % change from alert-time baseline**. Liquidity excluded (scalping/fortress are mcap-driven per `missed_winners_price_mcap_analysis.md`).

| Trigger | Baseline coverage | +15m median mcap Δ | +15m win rate (≥10%) | +15m flat FP rate (&lt;1%) | Peak gain (in-window) |
|---------|-------------------|--------------------|-----------------------|-----------------------------|------------------------|
| `SCOPE_ANALYZER` | 9/43 (21%) | **−0.01%** (n=8) | **0%** (0/8) | 7% | +94% (pump mint `2KGZYPQ…`, peak before +15m) |
| `SOCIAL_LEAD_SIGNAL` | 0/12 (bags path) | *no snapshot join* | *n/a* | *n/a* | Scalping trade on SLOWLY: buy→sell **~11s** (insider-dump path) |
| `SCOPE_ALERT` (`meta_mcap_cluster_exit`) | 0/3 | *cluster-level mcap in card* | *n/a* | *n/a* | See §O.4 |
| `pumpfun` subset (8 analyzer) | 8/8 via curve snaps | **−0.05%** (n=7) | **0%** (0/7) at +15m; **1/8** at +60m (+62%) | 37.5% | Short-horizon flat; one late mover |

**Cross-chain (landed alerts, +15m where baseline exists):**

| Chain | Landed | +15m samples | Median Δ | Win ≥10% |
|-------|--------|--------------|----------|----------|
| Solana | 37 | 8 | −0.01% | 0/8 |
| BSC | 10 | 0 | *no join* | — |
| Base | 6 | 0 | *no join* | — |
| Ethereum | 5 | 0 | *no join* | — |

**Data gap:** EVM landed alerts rarely join `market_snapshots.mint` (identity uses pool/candidate keys). Performance stats are **Solana-biased and under-sampled**; treat EVM rows as `unknown-needs-spike` for post-alert replay.

### O.4 `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` vs realized peaks

`copycat_meta_alert_signal_outcomes` table (30 rows, all `exited`; legacy table name — rows are `meta_mcap_cluster` lane outcomes):

| Metric | Value |
|--------|-------|
| Median **realized** mcap gain | **+28.8%** |
| Range | +18.3% → +204.2% |
| Exit reason | **100%** `take_profit` |
| Config alignment | `exit_take_profit_mcap_pct: 25.0` — exits firing **after** target, not early |
| Telegram pairing | 1 `meta_mcap_cluster_confirm` queued (`copycat_meta_confirm` in DB) / 0 confirm `alerts_sent`; **3** `meta_mcap_cluster_exit` (`copycat_meta_exit`) `SCOPE_ALERT` delivered |

**Scalping alignment:** `meta_mcap_cluster_confirm` thresholds (`confirm_member_mcap_pct: 15%`, `confirm_median_mcap_pct: 15%`) match prior soak evidence (`missed_winners_price_mcap_analysis.md`: +5m ≥10% → 67% hit +15m ≥15%). **Observed `meta_mcap_cluster_exit` outcomes at ~28–29% realized** sit above the 25% take-profit floor — not premature for scalping; **fortress** would want longer holds but `meta_mcap_cluster` is explicitly a **15m scalping lane** per config comment.

**Exit timing vs peak:** `horizon_results_json` still unpopulated at poll time (`09a` deferred). Cannot yet score exit-vs-peak slippage on delivered Telegram exits; DB `peak_mcap_usd` shows headroom above exit mcap on sample rows (e.g. entry $198k → peak $255k, realized +28.6%).

### O.5 False positives and noise

| Pattern | Count | Evidence |
|---------|-------|----------|
| **Pool-key contamination** (DLMM/CLMM ingested as mint identity) | **5/43** analyzer | Zero snapshot join; operator CA unusable — **identity ingest defect**, not formatter-only |
| **Flat +15m** (&lt;1% mcap move) | 3/43 analyzer; 3/8 pumpfun | Median ~0% across deprioritized cohort matches prior 428-candidate replay |
| **Stale/old token** (7mo, &lt;1% move) | **0 confirmed** in landed set | Age metadata sparse on `tokens.launch_timestamp`; primary stale complaint (#7) is **pre-delivery** gating issue |
| **Argus deprioritized flood** | 43 analyzer vs 1 `meta_mcap_cluster_confirm` queued | Individual `SCOPE_ANALYZER` Telegram is **low signal**; `meta_mcap_cluster` path shows stronger realized outcomes — but **must not** crowd out Pump/Solana repair (§H.0) |

### O.6 Pump.fun path — should-have-alerted

| Funnel stage | Count |
|--------------|-------|
| `pump_attention_observations` distinct mints | **77** |
| `pump_signal_decisions` | 49,724 `unknown`, 4,195 `watch`, 1,330 `suppress` |
| Landed pump alerts | **8** (`SCOPE_ANALYZER` only; **0** pump-named triggers) |
| +15m performance (8 landed) | median **0%**, max **+2.2%** at +15m; **+62%** at +60m for one mint |

**Verdict:** Pump attention pipeline is active but **bounded delivery never promotes** to dedicated Telegram. Landed pump-shaped analyzer alerts **underperform scalping +15m window** in this soak; prior `missed_winners` tail supports **`meta_mcap_cluster` aggregation** as one high-signal lane — **not** a reason to defer Pump delivery (`08c`) or Solana ingest (`08a`).

### O.7 Strategy alignment (scalping vs fortress)

| Strategy | Config intent | Observed alert fit |
|----------|---------------|-------------------|
| **Scalping** | 180s timeout, 1.5×/2× TP, 15% trailing after catalyst | **SOCIAL_LEAD + auto-trade** only actionable path (SLOWLY 11s round-trip). **`meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit`** matches 15m window and 25% TP. **SCOPE_ANALYZER** does **not** serve scalping — median flat at +15m. |
| **Fortress** | 7h hold, tiered MC targets ($75k–$5M), 2× principal exit | **No landed alert** met fortress entry (25–40% curve) or tier MC targets in-window. Bags social leads are **fast-lane**, not fortress conviction. |

**Threshold tuning evidence:**

- **Confirm 15% member/median:** **Keep** — consistent with prior 67% predictivity and observed +28.8% median realized on exited `meta_mcap_cluster` outcomes.
- **Exit 25% take-profit / 15% trailing:** **Keep for scalping** on `meta_mcap_cluster_exit`; exits not demonstrably early vs `peak_mcap_usd` in DB.
- **Argus deprioritization:** **Keep ranking** but **stop per-token Telegram** — landed analyzer alerts show 0% short-horizon win rate with 12% pool-key contamination. Pair with **track C** (Pump) and **track B** (Solana ingest), not instead of them.
- **Primary alert priceChange.m5 gate:** **Add** — would filter flat/stale scopedex gainers per user feedback #7 and near-zero post-alert median.

### O.8 Exemplar tokens

**Good (actionable signal):**

| Token | Trigger | Chain | Peak in-window | Notes |
|-------|---------|-------|----------------|-------|
| `2KGZYPQBuVQKpmqm` | SCOPE_ANALYZER | solana/pumpfun | **+94%** peak | +15m already −11%; scalping would miss if entry at alert |
| `meta_mcap_cluster` BSC members | `meta_mcap_cluster_exit` | bsc | +28–29% realized | `take_profit` exits; strongest risk-adjusted lane in soak — one of several parallel product tracks |
| `92DJkfgtxzPBufdS` (SLOWLY) | SOCIAL_LEAD → trade | bags | n/a (11s trade) | Execution path works; alert→trade latency &lt;30s |

**Bad (noise):**

| Token | Trigger | Issue |
|-------|---------|-------|
| `DLMMX6e7V9eegCHw` (+4 DLMM/CLMM) | SCOPE_ANALYZER | Pool address, not mint |
| EVM scopedex gainers (`0x008845…`, etc.) | SCOPE_ANALYZER | No snapshot join; likely stale gainer per #7 |
| Pump analyzer mints at +15m | SCOPE_ANALYZER | 0/7 ≥10% at +15m |

### O.9 Business logic recommendations (evidence-backed)

**Balanced remediation:** execute **parallel tracks** per §H.0. Do not sequence "fix `meta_mcap_cluster` first" or cut `SCOPE_ANALYZER` budget without simultaneous Pump delivery and Solana ingest repair.

| Priority | Track | Component | Recommendation | REM | Evidence |
|----------|-------|-----------|----------------|-----|----------|
| **P0** | A | Identity / data model | Stop DLMM/CLMM pool keys at **earliest entry** — ScopeDex WS decode, `_extract_candidates`, enrich `baseToken.address` resolution; separate mint vs pair vs pool in persistence; fix `argus_ravn_response.py` `mint or candidate_key` fallback | REM-005 | 5/43 landed analyzer alerts are pool keys; **1,129** snapshot rows; regex over-extraction in `_extract_candidates` (§D.2, §J) |
| **P0** | B | Solana ScopeDex ingest | Structured candidate extraction per **`10b`** / `08a` | REM-024 | 17,356 Solana `invalid_address` skips |
| **P0/P1** | C | Pump bounded delivery (**`10c`**) | Promote `pump_direct_launch` + `pump_attention` (livestream) to **dedicated triggers/formatters** | REM-024 | 77 attention mints, 8 analyzer-shaped alerts, **0** pump-named `alerts_sent` |
| **P0/P1** | D | Launchpad gating | BSC four.meme lineage; Solana launchpad registry (pumpfun, launchlab, bags, printr) | REM-018 | §G, item **#18** |
| **P1** | E | Alert mix / budgets | Deprioritize per-token `SCOPE_ANALYZER` **in parallel with** tracks C + B — not as sole lever | REM-INT-01 | Analyzer +15m median −0.01%, 0% win≥10% |
| **P1** | F | `meta_mcap_cluster` | Prioritize `meta_mcap_cluster_confirm` delivery alongside `meta_mcap_cluster_exit`; keep confirm/exit thresholds | REM-019 | +28.8% median realized on 30 exited outcomes; 1 confirm queued, 0 confirm sent |
| **P1** | E | Argus `primary_alert` gating | Gate on `priceChange.m5` + pair age before enqueue | REM-007 | 428-candidate prior replay; landed EVM alerts lack movement |
| **P2** | — | Post-alert telemetry | Populate `horizon_results_json` during exit polling (**`10i`**) | — | Cannot score exit-vs-peak on Telegram exits yet |
| **P2** | — | Bags SOCIAL_LEAD replay | Add bags mcap baseline join (Jupiter/route quote or curve) | — | 0/12 snapshot join in current schema |

### O.10 Cross-references

- Remediation handoff: **§P** (prompt-ready task blocks **`10a`–`10i`**); prompt template: **`Resources/prompts/prompt_structure.md`**
- Soak governance: `production_integrity_remediation/07_local_soak_remediation_overview.md`
- Threshold prior art: `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`
- Scalping exit defaults: `config/config.yaml` `copycat_meta.exit_*` (config key legacy; lane = `meta_mcap_cluster`) + `bots/scalping.yaml`
- Fortress tier targets: `bots/fortress.yaml` / `config/config.yaml` `fortress.tier_targets`
- Entry/exit pairing: §E (orphan exit risk remains); **REM-019**

---

## P. Remediation Handoff Package for Prompt Author

This section is the **single handoff source of truth** for a downstream agent authoring implementation prompts under `Resources/prompts/production_integrity_remediation/`. It does **not** contain prompt text — only inventory, contracts, ordering, and prompt-author-ready task blocks. Cite this report (`Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`) and **§P** in every new `10*` prompt header.

**Prompt authoring contract:** Before writing or revising any remediation prompt, read **`Resources/prompts/prompt_structure.md`** end-to-end. That file is the canonical DegenScope prompt template (section ordering, spike contract, acceptance evidence, naming conventions, anti-drift rules, and copy-paste skeletons). All new `10*` prompts must conform to it; do not rely on ad hoc structure from older `07`–`09` prompts alone.

### P.1 Executive summary for prompt author

This report documents operator Telegram feedback, production-integrity soak evidence (Jul 2–3, 2026), spike proofs, and post-alert performance analysis for DegenScope-V2-Production. Remediation must restore **parallel product surfaces** — Solana ScopeDex ingest, Pump bounded delivery (direct launch + livestream/attention), launchpad/lineage gating, Argus cross-chain delivery, and unified operator-facing alert formatting — while fixing **identity integrity at earliest ingest** (mint vs pair vs pool) and completing the **`meta_mcap_cluster`** confirm/exit product lane. **Scope boundary (this pass):** Telegram/formatting/taxonomy, ScopeDex identity extraction, launchpad gating, Pump delivery activation, Argus budget/gating, `meta_mcap_cluster` product fixes, documentation sync, and bounded post-alert telemetry. **Deferred (do not assume fixed):** full `young_launchpad` / `narrative_vamp` PRD classification rewrite, live Pump manual buy/sell proof (D63), Cielo/PulseChads runtime integration, long-horizon (+4h/+24h) performance scoring, and production deploy — see **§P.7** and **§N**.

### P.2 Complete issue inventory

| Issue ID | §A # | Category | Severity | Track (§H.0) | User feedback | Verification (§J) | Spike / evidence (§K, §D) |
|----------|------|----------|----------|--------------|---------------|-------------------|---------------------------|
| REM-001 | 1 | formatting | P1 | G | Yes | verified | — |
| REM-002 | 2 | formatting | P1 | G | Yes | verified | — |
| REM-003 | 3 | formatting | P2 | G | Yes | verified | — |
| REM-004 | 4 | taxonomy | P0 | G, E | Yes | verified | — |
| REM-005 | 5 | identity | P0 | A, B | Yes | verified | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json`; **1,129** pool-key snapshots (§D.1) |
| REM-006 | 6 | formatting | P1 | G | Yes | verified | — |
| REM-007 | 7 | performance | P1 | E | Yes | verified | §O.3 analyzer +15m median −0.01% |
| REM-008 | 8 | formatting | P2 | G | Yes | verified | — |
| REM-009 | 9 | formatting | P1 | G | Yes | verified | `message_formatter.py:72` |
| REM-010 | 10 | formatting | P1 | G | Yes | verified | — |
| REM-011 | 11 | meta_mcap_cluster | P1 | F | Yes | verified | **12,048 / 739** pending rows (§D.1) |
| REM-012 | 12 | formatting | P2 | G, F | Yes | verified | — |
| REM-013 | 13 | formatting | P3 | G | Yes | verified | — |
| REM-014 | 14 | meta_mcap_cluster | P3 | F | Yes | verified | — |
| REM-015 | 15 | meta_mcap_cluster | P2 | F | Yes | verified | — |
| REM-016 | 16 | meta_mcap_cluster | P1 | F | Yes | partial | formatter logic verified; cluster replay open (§N) |
| REM-017 | 17 | meta_mcap_cluster | P2 | F | Yes | verified | — |
| REM-018 | 18 | launchpad | P0 | D, G | Yes | verified | `playground/out/dexscreener_spike/launchpad_fields_probe.json` |
| REM-019 | 19 | meta_mcap_cluster | P1 | F | Yes | partial | 1 confirm queued / 0 confirm sent; 3 exits sent (§E, §O.4) |
| REM-020 | 20 | meta_mcap_cluster | P2 | F | Yes | verified | — |
| REM-021 | 21 | meta_mcap_cluster | P2 | F | Yes | verified | — |
| REM-022 | 22 | formatting | P1 | G | Yes | verified | TDD §10.3 `AlertViewModel` |
| REM-023 | 23 | formatting | P3 | G | Yes | verified | — |
| REM-024 | 24 | pump delivery, solana decode | P0/P1 | B, C, E | Yes | verified (counts corrected §M) | §K transport PROCEED; **~39,568** skips; **0** pump `alerts_sent`; SOAK-F07/F08/F09 |
| REM-025 | 25 | docs | — | H | Meta | verified | §D full |
| REM-026 | 26 | docs | — | H | Meta | verified | §F git window |

**Section-level integrity rows (no §A #):**

| Issue ID | Category | Severity | Track | Verification | Evidence |
|----------|----------|----------|-------|--------------|----------|
| REM-INT-01 | performance | P1 | E | verified | **~12,051** `argus_scope_enqueue_suppressed` (§D.2) |
| REM-INT-02 | performance | P2 | E | verified | **79** queued vs **60** sent; FIFO starvation (§O.2) |
| REM-INT-03 | docs | P2 | H | verified | D52 requalification gap superseded by D55; **1** `SCOPE_REVIEW` queued (§J) |

### P.3 Remediation task breakdown (prompt-ready)

Each block follows **`Resources/prompts/prompt_structure.md`** (canonical template — read first) and the bounded-task skeleton in that file's **§12**. Required sections: Task Metadata, Investigation Findings Matrix, Objective, Codebase Anchors, Scope Contract, Behavior Contract, Acceptance Criteria, Required Evidence Format. Supplementary userland: `Resources/prompts/identity_gating_multi_identifier_coderabbit_fixes_implementation.md` (concise Objective / Scope / Constraints / Validation / Done Criteria) **plus** the richer soak prompts (`08a`–`08d`) for soak-specific evidence tables — but **section ordering and spike/verification gates** come from `prompt_structure.md`, not from drifted older prompts.

---

#### Task 10a — ScopeDex identity: mint vs pair vs pool at earliest ingest

| Field | Value |
|-------|-------|
| **Suggested filename** | `10a_scopedex_identity_mint_pair_pool_earliest_ingest.md` |
| **Track** | A |
| **Objective** | Stop DLMM/CLMM pool pubkeys and pair addresses from entering persistence and Argus plans as token mints; resolve `baseToken.address` at enrich; fix planner `mint or candidate_key` fallback. |
| **Code anchors** | `src/degenscope_v2/scopedex/client.py` (`_extract_candidates`, WS decode path); `src/degenscope_v2/scopedex/worker.py` (enrich, snapshot write); `src/degenscope_v2/intelligence/argus_ravn_response.py:605` (planner fallback); `src/degenscope_v2/persistence/store.py` / `market_snapshots`; `src/degenscope_v2/contracts/identity.py` |
| **Config anchors** | `config/scopedex/presets.yaml` — `solana_*`, `bsc_gainers_h24`; `config/scopedex/chain_profiles.yaml` |
| **Acceptance criteria** | (1) No new `market_snapshots` rows where `mint`/`candidate_key` matches DLMM/CLMM pool prefix unless explicitly typed as pool; (2) Argus plans never Telegram pool keys as CA; (3) **5/43** landed pool-key analyzer alerts class eliminated in bounded soak; (4) focused tests with fixture pool vs mint payloads; (5) `mypy`/`black`/`ruff` pass. |
| **Dependencies** | None (P0 parallel); coordinate with **10b** |
| **Evidence to cite** | REM-005; §D.1 (**1,129** rows); §O.5 pool contamination **5/43**; `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` |
| **Out of scope / do not** | Do **not** block only at Telegram formatter; do **not** weaken valid mint ingest; do **not** copy external repo parsers as runtime deps |
| **Verification commands** | `poetry run pytest tests/test_scopedex_contracts.py -q`; `poetry run python playground/tests/scopedex_ws_candidate_extraction_audit_spike.py` (if present); `poetry run mypy src/`; `rg 'mint or best.candidate_key' src/` |

---

#### Task 10b — Structured ScopeDex WS candidate extraction (replace regex harvest)

| Field | Value |
|-------|-------|
| **Suggested filename** | `10b_scopedex_structured_ws_candidate_extraction.md` |
| **Track** | B |
| **Objective** | Replace `_extract_candidates` regex scan with structured `baseToken.address` / pair field extraction so Solana presets stop producing **17,356** `invalid_address` skips. |
| **Code anchors** | `src/degenscope_v2/scopedex/client.py:_extract_candidates`; `src/degenscope_v2/scopedex/worker.py`; candidate gate (`evaluate_scopedex_candidate_gate` or equivalent); `tests/test_scopedex_contracts.py` |
| **Config anchors** | `config/scopedex/presets.yaml` — `solana_trending_h6`, `solana_gainers_h24`, `solana_pumpfun_on_curve`, `all_chains_gainers_h24` |
| **Acceptance criteria** | (1) Material drop in `scopedex_candidate_skipped` with `reason=invalid_address` on Solana presets in bounded soak; (2) valid fixtures from `playground/out/dexscreener_spike/transport_decoder_report.json` still proceed; (3) wildcard `chain=*` skips addressed or preset disabled with documented reason; (4) decision traces per skip (no per-row stack traces). |
| **Dependencies** | Extends **`08a`** — read first; do not duplicate liquidity-token gate already landed in `08a` |
| **Evidence to cite** | REM-024; SOAK-F07; §D.2; §K transport **PROCEED** + WS audit **root_cause_confirmed** |
| **Out of scope / do not** | Do **not** treat as TLS/transport failure; do **not** disable all ScopeDex presets; Argus delivery is **10e** / **`08b`** |
| **Verification commands** | `poetry run python playground/tests/scopedex_transport_decoder_spike.py --mode fixture`; `poetry run pytest tests/test_scopedex_contracts.py -q`; compare `scopedex_candidate_skipped` counts pre/post in `logs/degenscope.log` |

---

#### Task 10c — Pump dedicated triggers, formatters, and bounded delivery activation

| Field | Value |
|-------|-------|
| **Suggested filename** | `10c_pump_dedicated_trigger_formatter_bounded_delivery.md` |
| **Track** | C |
| **Objective** | Promote `pump_direct_launch` and `pump_attention` (livestream/viewer context) to **dedicated Telegram triggers/formatters**, not only `SCOPE_ANALYZER` shape; close calibration → delivery gap while preserving `shadow_mode` semantics. |
| **Code anchors** | `src/degenscope_v2/pumpfun/worker.py` (`shadow_mode`, `_queue_argus_ravn_response`, `_apply_candidate_decisions`); `src/degenscope_v2/pumpfun/calibration.py`; `src/degenscope_v2/pumpfun/attention.py`, `live_sampler.py`; `src/degenscope_v2/alerting/alert_router.py`; `src/degenscope_v2/alerting/message_formatter.py`; `config/config.yaml` `pumpfun.intelligence.*` |
| **Config anchors** | `pumpfun.intelligence.shadow_mode`, `pumpfun.intelligence.enabled`, `pumpfun.intelligence.argus_delivery.budgets`; `config/local_product_gates.yaml` overlay |
| **Acceptance criteria** | (1) ≥1 `alerts_sent` row with pump-named trigger OR documented config blocker with enablement checklist; (2) livestream fields (`livestream_title`, `num_participants`, `playlist_url`) appear in operator message when attention policy fires; (3) **`shadow_mode: false` is NOT** documented as the sole fix — intelligence requires `true`; (4) activation matrix artifact; (5) no auto-trading promotion. |
| **Dependencies** | **`07d`**, **`08c`** (extend, do not rewrite); **`08b`** for shared budget semantics |
| **Evidence to cite** | REM-024; §L.1–L.3; §K `capability_matrix.json`, `success_matrix.json`; **0** pump triggers in `alerts_sent`; **9** pumpfun `SCOPE_ANALYZER` queued |
| **Out of scope / do not** | Do **not** fold Pump into Bags template; do **not** set `shadow_mode: false` in production `config.yaml` without owner-approved overlay; manual buy/sell proof remains D63 blocked |
| **Verification commands** | `poetry run pytest tests/test_pumpfun_shadow_calibration_rollout.py -q`; bounded local soak with `config/local_product_gates.yaml`; inspect `token_events` / `alerts_sent` for pump triggers |

---

#### Task 10d — Launchpad lineage gating, registry, and status enrichment line

| Field | Value |
|-------|-------|
| **Suggested filename** | `10d_launchpad_lineage_gating_registry_and_enrichment_line.md` |
| **Track** | D, G |
| **Objective** | Gate BSC discovery/alerts to **four.meme lineage** (on-curve **and** graduated); extend Solana registry with **launchlab** and **printr** after dexId spike; render `format_lineage_status_line()` on **every** alert family per **§C.2**. |
| **Code anchors** | `config/launchpads/bsc.yaml`, `config/launchpads/solana.yaml`; `src/degenscope_v2/scopedex/lineage.py`; `src/degenscope_v2/scopedex/worker.py` (pre-enrich gate); `config/scopedex/presets.yaml`; `src/degenscope_v2/alerting/message_formatter.py`; reference slug map: `External_Projects_to_Reference/onchain-twitter-pipeline/.../webhook_dispatcher.py:64-98` (**adapt only**, no import) |
| **Config anchors** | New preset `dexIds=fourmeme` from `launchpad_fields_probe.json`; Solana launchpad entries; `config/scopedex/presets.yaml` |
| **Acceptance criteria** | (1) Non-four.meme BSC candidates skipped at gate with structured reason; (2) graduated four.meme tokens **remain eligible**; (3) launchlab/printr registry entries match spike-verified `dexId` labels or remain blocked with §N row; (4) all Tier-1/2 Telegram bodies include `{status_emoji} {launchpad_label} — {status_label}`; (5) tests for lineage classifier + formatter line. |
| **Dependencies** | **10b** recommended (clean ingest before gating); dexId probe extension if launchlab/printr unknown |
| **Evidence to cite** | REM-018; §G; §C.2; `playground/out/dexscreener_spike/launchpad_fields_probe.json` |
| **Out of scope / do not** | Do **not** gate graduated four.meme out of discovery; do **not** import onchain-twitter-pipeline service |
| **Verification commands** | Extend `launchpad_fields_probe` spike; `poetry run pytest tests/ -k lineage -q`; soak: BSC non-fourmeme skip counters |

---

#### Task 10e — Argus primary gates, delivery mix, and budget rebalance

| Field | Value |
|-------|-------|
| **Suggested filename** | `10e_argus_primary_gates_delivery_mix_and_budgets.md` |
| **Track** | E |
| **Objective** | Gate `primary_alert` on PRD §11.6 (`priceChange.m5`, `pairCreatedAt`); deprioritize per-token `SCOPE_ANALYZER` Telegram **in parallel with** Pump/Solana repair; rebalance budgets so cross-chain diversity returns without 12k suppressions dominating. |
| **Code anchors** | `src/degenscope_v2/scopedex/worker.py:465-472`; `src/degenscope_v2/intelligence/argus_ravn_response.py`; `src/degenscope_v2/alerting/argus_delivery.py`; `config/config.yaml` `scopedex.argus_delivery`, `pumpfun.intelligence.argus_delivery`; **`08b`** delivery contract |
| **Config anchors** | `scopedex.argus_delivery.budgets`; per-platform 15m caps documented in **`08b`** |
| **Acceptance criteria** | (1) Flat/stale scopedex gainers no longer enqueue `ARGUS_RAVN_PRIMARY_ALERT`; (2) non-zero non-analyzer-flood alert mix in bounded soak OR documented cap with enablement path; (3) budget suppressions logged with low-cardinality reason; (4) do **not** cut analyzer budget alone while Pump at 0 dedicated alerts. |
| **Dependencies** | **`07c`**, **`07d`**, **`08b`**; parallel **10b**, **10c** |
| **Evidence to cite** | REM-004, REM-007, REM-024, REM-INT-01; §O.3, §O.7; **~12,051** suppressions |
| **Out of scope / do not** | Do **not** disable ScopeDex discovery; do **not** enable trading from Argus alerts |
| **Verification commands** | `poetry run pytest tests/ -k argus -q`; soak compare `argus_scope_enqueue_suppressed` vs `alerts_sent` by trigger |

---

#### Task 10f — `meta_mcap_cluster` confirm/exit pairing, dedupe, formatter, normalization

| Field | Value |
|-------|-------|
| **Suggested filename** | `10f_meta_mcap_cluster_confirm_exit_formatter_and_dedupe.md` |
| **Track** | F |
| **Objective** | Complete operator-facing `meta_mcap_cluster_confirm` / `meta_mcap_cluster_exit` product: pending dedupe, member sort, mcap display sanity, confirm-before-exit Telegram pairing, humanized labels — extending **`08d`** without re-implementing cluster detection from scratch. |
| **Code anchors** | `src/degenscope_v2/intelligence/copycat_meta_worker.py` (672-688, 500-503, 549); `copycat_meta_repository.py:62-97`; `src/degenscope_v2/alerting/message_formatter.py` (`format_copycat_meta_cluster_message`, `_format_compact_usd`, 1189-1334); `config/config.yaml` `copycat_meta.*` (legacy keys; lane = `meta_mcap_cluster`) |
| **Config anchors** | `copycat_meta.confirm_*`, `copycat_meta.exit_*`, `deliver_exit_for_early_only: false` |
| **Acceptance criteria** | (1) Pending rows stop ~16× duplication (stable unique `(cluster_key, candidate_key)`); (2) exit Telegram requires prior confirm delivery ref or suppresses with logged reason; (3) mcap pipe format `$3,220k \| +183%`; (4) sort `(entry_mcap_usd asc, surfaced_at desc)`; (5) absurd mcap replay on reported cluster or sanity cap; (6) **keep** confirm 15% / exit 25% thresholds per **§O.7**. |
| **Dependencies** | **`08d`** (read first); **10g** for operator rename; parallel **10c**/**10b** |
| **Evidence to cite** | REM-011–021, REM-019; §E; §O.4 (+28.8% median realized); `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md` |
| **Out of scope / do not** | Do **not** sequence this ahead of Pump/Solana P0 tracks; do **not** rename DB triggers in same PR unless migration owned |
| **Verification commands** | `poetry run pytest tests/ -k copycat_meta -q`; DB query pending row counts; formatter snapshot tests |

---

#### Task 10g — Telegram formatting quick wins and AlertViewModel foundation

| Field | Value |
|-------|-------|
| **Suggested filename** | `10g_telegram_formatting_quick_wins_and_alert_view_model.md` |
| **Track** | G |
| **Objective** | Deliver formatter-only fixes plus shared `AlertViewModel` seam: trigger display map, strip internal refs/reason codes, fix `strip_markdown_v2`, CA backticks, SOCIAL_LEAD-aligned headers, taxonomy-safe rank labels. |
| **Code anchors** | `src/degenscope_v2/alerting/message_formatter.py` (full file); `src/degenscope_v2/alerting/telegram_client.py:256`; `src/degenscope_v2/intelligence/argus_ravn_response.py` (707, 678); `src/degenscope_v2/alerting/alert_router.py`; prompt pack **`27`** (AlertViewModel) |
| **Config anchors** | Operator timezone for dates (if added); `config/telegram/` destinations |
| **Acceptance criteria** | (1) `ARGUS_RAVN_PRIMARY_ALERT` renders as human title; (2) no Analysis Ref / evidence hashes / reason codes in Telegram body; (3) BaseScan URLs survive fallback; (4) `argus_deprioritized` never shown as "copycat"; (5) Tier-2 omits N/A creator block; (6) typed view model consumed by ≥2 alert families. |
| **Dependencies** | None for quick wins; **10d** for lineage line integration; **10f** for cluster template |
| **Evidence to cite** | REM-001–003, REM-006, REM-008–010, REM-012–014, REM-022–023; §C.1 |
| **Out of scope / do not** | Do **not** use blanket "COPYCAT META" in operator copy; do **not** duplicate **`08b`** router fixes |
| **Verification commands** | `poetry run pytest tests/test_message_formatter.py -q` (or nearest); `poetry run mypy src/degenscope_v2/alerting/` |

---

#### Task 10h — Documentation, taxonomy, and discrepancy log sync

| Field | Value |
|-------|-------|
| **Suggested filename** | `10h_documentation_taxonomy_and_discrepancy_log_sync.md` |
| **Track** | H |
| **Objective** | Sync PRD/TDD cross-refs, `03_discrepancy_log.md`, remediation **`08d`** glossary, and prompt pack **`26`/`27`** with canonical taxonomy **§B.1** and BSC lineage intent **§G** — prompt-only unless explicit doc owner approves PRD edits. |
| **Code anchors** | `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`; `Tracked_Resources/modern_degenscope_prd.md`; `Tracked_Resources/modern_degenscope_technical_design.md`; `Resources/prompts/production_integrity_remediation/08d_*`; `06_final_remediation_verification_and_audit_closure.md` |
| **Config anchors** | — |
| **Acceptance criteria** | (1) New discrepancy rows for open gaps only; (2) `meta_mcap_cluster_*` operator terms in **`08d`** and pack glossary; (3) BSC "lineage not on-curve only" recorded; (4) cite this report §P in **`06`** closure checklist. |
| **Dependencies** | After implementation reality from **10a–10g** (or parallel doc stubs with `unknown-needs-spike`) |
| **Evidence to cite** | §I.2 table; REM-025, REM-026 |
| **Out of scope / do not** | Do **not** silently edit PRD §13.3 bot matrix; do **not** write forensic markdown under `playground/out/` |
| **Verification commands** | `rg 'copycat meta' Resources/prompts/`; discrepancy log review |

---

#### Task 10i — Post-alert horizon telemetry and Bags mcap replay join (P2)

| Field | Value |
|-------|-------|
| **Suggested filename** | `10i_post_alert_horizon_telemetry_and_bags_mcap_replay.md` |
| **Track** | Performance / telemetry |
| **Objective** | Populate `horizon_results_json` during exit polling; add Bags SOCIAL_LEAD mcap baseline join for post-alert analysis. |
| **Code anchors** | `copycat_meta_worker.py` exit polling; `playground/tests/alert_performance_analysis.py`; `src/degenscope_v2/persistence/store.py` |
| **Config anchors** | `copycat_meta.exit_*` polling intervals |
| **Acceptance criteria** | (1) Exit-vs-peak slippage computable for delivered Telegram exits; (2) SOCIAL_LEAD replay join >0/12 in analysis script; (3) artifact under `playground/out/alert_performance_analysis/`. |
| **Dependencies** | **`09a`** deferred item; **10f** exit lane stable |
| **Evidence to cite** | §O.4, §O.9 P2 rows; `playground/out/alert_performance_analysis/alert_performance_analysis.json` |
| **Out of scope / do not** | Do **not** block P0 tracks |
| **Verification commands** | `poetry run python playground/tests/alert_performance_analysis.py` |

---

**Task count:** **9** new prompt files (**10a–10i**), extending (not replacing) existing **`07*–09*`** and **`08a–08d`**.

### P.4 Taxonomy and naming contract

#### P.4.1 Canonical terms (operator-facing vs legacy)

| Canonical (operator / §B.1) | Legacy code / DB (may persist) | Telegram display (target) |
|-----------------------------|--------------------------------|---------------------------|
| `meta_mcap_cluster` | `copycat_meta_*` modules, tables, config keys | "Coordinated mcap cluster" |
| `meta_mcap_cluster_confirm` | `copycat_meta_confirm`, sub_trigger | `META MCAP CLUSTER CONFIRM` |
| `meta_mcap_cluster_exit` | `copycat_meta_exit`, sub_trigger | `META MCAP CLUSTER EXIT` |
| `argus_deprioritized` | rank label `copycat`, code `copycat_deprioritized` | "Low-priority market profile" |
| `young_launchpad` | (not implemented) | Never "copycat" |
| `og_candidate` | partial PRD scoring | "OG candidate" / symbol headline |
| `pump_attention` | attention policies, shadow decisions | Pump livestream/attention alert title |
| `pump_direct_launch` | listener create path | Pump launch alert title |
| `scopedex_gainer` | preset gainers | "Market Alert" (not raw trigger enum) |

#### P.4.2 Alert trigger rename map (display only)

| Internal trigger | Operator display title |
|------------------|------------------------|
| `ARGUS_RAVN_PRIMARY_ALERT` | Market Alert |
| `SCOPE_ANALYZER` | Scope Analyzer (or product-specific headline) |
| `SCOPE_ALERT` | Scope Alert |
| `SOCIAL_LEAD_SIGNAL` | 💰 SOCIAL LEAD 💰 (existing) |
| `copycat_meta_confirm` / `meta_mcap_cluster_confirm` | META MCAP CLUSTER CONFIRM |
| `copycat_meta_exit` / `meta_mcap_cluster_exit` | META MCAP CLUSTER EXIT |
| *(new)* `PUMP_ATTENTION_ALERT` / `PUMP_LAUNCH_ALERT` | TBD in **10c** — must include livestream context when applicable |

#### P.4.3 Launchpad status emoji spec

Full spec: **§C.2**. Implement via shared `format_lineage_status_line(view_model)` in **10d** / **10g**.

| Status | Emoji | Suffix |
|--------|-------|--------|
| `verified_on_curve` | 🟢 (Solana LP) / 🟡 (four.meme) | on curve |
| `verified_graduated` | 🎓 | graduated |
| `verified_origin_lineage` | 🔗 | origin lineage |
| `unknown_lineage` | ❓ | lineage unknown |
| Traditional DEX only | 🏦 | `{dexId}` |

### P.5 Performance-driven threshold guidance (from §O)

**Soak window caveat:** Analysis covers **~2.5 hours** (`2026-07-03T13:44Z`–`16:09Z`); **+4h/+24h not evaluable**; EVM post-alert joins mostly missing (§O.3 data gap).

| Knob / policy | Scalping | Fortress | Verdict | Evidence |
|---------------|----------|----------|---------|----------|
| `confirm_member_mcap_pct` / `confirm_median_mcap_pct` (15%) | Keep | N/A (15m lane) | **Keep** | 67% +5m→+15m predictivity; +28.8% median realized exit |
| `exit_take_profit_mcap_pct` (25%) | Keep | Too short for 7h hold | **Keep for meta_mcap_cluster scalping** | 100% take_profit exits; not demonstrably early vs peak |
| `exit_trailing_*` (15%) | Keep | Review separately | **Keep** | Config comment: 15m scalping lane |
| Per-token `SCOPE_ANALYZER` Telegram | Stop flooding | — | **Deprioritize delivery** | 0% +15m win≥10%; 21% snapshot join |
| `primary_alert` priceChange.m5 + pair age gate | Add | Add | **Add** | REM-007; flat median post-alert |
| Pump dedicated alerts | Enable bounded | — | **Enable (10c)** | 77 attention mints; 0 pump triggers sent |
| `meta_mcap_cluster` vs Pump/Solana repair | Parallel | — | **Do not trade off** | §O.9 balanced remediation |

Reference artifacts: `playground/out/alert_performance_analysis/alert_performance_analysis.json`; `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`.

### P.6 Spike and artifact index

| Spike / script | Path | Verdict | Proves | Prompt owner |
|----------------|------|---------|--------|--------------|
| ScopeDex transport + decoder | `playground/tests/scopedex_transport_decoder_spike.py` → `playground/out/dexscreener_spike/transport_decoder_report.json` | **PASS** (PROCEED) | TLS/fixture decode OK; **not** candidate selection | **10b** extends **08a** |
| WS extraction root cause | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json` | **PASS** (root_cause_confirmed) | Regex harvest; 500/500 Solana skips fail `TokenIdentity` | **10a**, **10b** |
| Pump attention API preflight | `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json` | **PASS** | Livestream API usable | **10c**, **08c** |
| Pump shadow calibration | `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json` | **PASS** (bounded) | `attention_ignition` approved; thin cohort | **10c** |
| Pump flow replay | `playground/tests/pumpfun_attention_flow_replay_spike.py` | **FAIL** (incomplete_fields_blocked) | Buy/sell mint incomplete | Deferred D45/D48 |
| Launchpad field probe | `playground/out/dexscreener_spike/launchpad_fields_probe.json` | **PASS** | four.meme + pumpfun dexIds | **10d** |
| Manual trade proof | `playground/out/pumpfun_launch_attention_manual_trade/manual_buy_sell_proof.json` | **BLOCKED** (D63) | No live buy/sell | **`02`**, not Telegram blocker |
| Copycat replay / thresholds | `playground/out/scope_signal_remediation/copycat_price_mcap_replay.json`, `missed_winners_price_mcap_analysis.md` | **PASS** | 15% confirm evidence | **10f**, **08d** |
| Post-alert performance | `playground/tests/alert_performance_analysis.py` → `playground/out/alert_performance_analysis/alert_performance_analysis.json` | **PASS** | Landed alert P&amp;L snapshot | **10e**, **10f**, **10i** |
| Alert performance (script) | `playground/tests/alert_performance_analysis.py` | runnable | §O methodology | **10i** |

### P.7 Gaps explicitly NOT resolved (prompt author must not assume fixed)

| Gap | §N / §M ref | Owner | Prompt author action |
|-----|-------------|-------|----------------------|
| Exact DexScreener `dexId` for **launchlab** and **printr** | §N | dexId probe extension | Block **10d** registry entries until spike row exists |
| Absurd mcap **$12572197M** on specific cluster | §N, REM-016 partial | **10f** | Require cluster replay or sanity cap in acceptance |
| Whether all **9** pumpfun `alert_queued` reached Telegram | §N | **10c** + forensics | Trace per-event; do not assume delivery |
| **`token_not_discovered`** as dominant bottleneck | §N | **08b** | Only **1** log hit — secondary |
| Live Telegram message samples | §N | operator | Not re-fetched |
| Pump manual buy/sell proof | §N, D63 | **`02`** | Verdict `blocked` |
| `horizon_results_json` unpopulated | §O.4 | **10i** / **09a** | Exit-vs-peak scoring blocked |
| Bags SOCIAL_LEAD mcap join (0/12) | §O.3 | **10i** | Performance unknown for Bags lane |
| `young_launchpad` / `narrative_vamp` PRD classification | §B.3 | future pack prompt | Out of **10*** scope |
| Long soak (+4h/+24h performance) | §O.1 | ops | Label thresholds `unknown-needs-spike` beyond 2.5h window |

### P.8 Suggested prompt series ordering

**Prerequisite:** Prompts **`00`–`09b`** remain authoritative for Jul 2 soak P0 (`07a`–`07d` before live auto-trading). Telegram investigation extension adds **`10a`–`10i`** after **`08*`** context is loaded. All new **`10*`** prompts must be authored per **`Resources/prompts/prompt_structure.md`**.

| Order | File | Parallel? | Independent PR? | Depends on |
|-------|------|-----------|-----------------|------------|
| 1 | **`10b`** structured WS extraction | **Parallel P0** with 10a | Yes | **08a** (extend) |
| 2 | **`10a`** mint/pair/pool identity | **Parallel P0** with 10b | Yes | coordinate 10b |
| 3 | **`10c`** Pump dedicated delivery | **Parallel P0/P1** | Yes | **07d**, **08c** |
| 4 | **`10d`** launchpad gating + enrichment line | Parallel P0/P1 | Yes | 10b recommended; dexId spike for launchlab/printr |
| 5 | **`10e`** Argus gates + budgets | P1 | Yes | **07c**, **07d**, **08b**; parallel 10b/10c |
| 6 | **`10g`** formatting quick wins | P1 | Yes | none (merge 10d lineage line when ready) |
| 7 | **`10f`** meta_mcap_cluster product | P1 | Yes | **08d**; parallel with 10c |
| 8 | **`10h`** documentation sync | P2 | Yes | after 10a–10g reality known |
| 9 | **`10i`** horizon telemetry | P2 | Yes | **10f**, **09a** |

**Parallel tracks (§H.0):** **A**=10a, **B**=10b, **C**=10c, **D**=10d, **E**=10e, **F**=10f, **G**=10g, **H**=10h.

**Do not resume trusting alert-diversity metrics until:** P0 **`07a`–`07d`** stop conditions **and** at least one of **10b** or **10c** shows measurable ingest/delivery improvement in a bounded soak.

### P.9 Cross-references to existing remediation prompts

| Existing prompt | Relationship to §P / **10*** | Do NOT duplicate |
|-----------------|------------------------------|------------------|
| **`07_local_soak_remediation_overview.md`** | Governance; SOAK-F01–F16; cite counts superseded by §D (Jul 3 window) | Soak finding matrix — extend with §P.2 REM-024 rows |
| **`08a_scopedex_candidate_validation_and_pre_enrich_gating.md`** | **10b** supersedes regex root-cause section; **10a** adds pool-key identity typing | Liquidity-token gate (`is_liquidity_token`) — already landed |
| **`08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md`** | **10e** adds primary gate + mix; shares budget contract | Tier-2 enqueue/FK contract — implement once in **08b**, extend in **10e** |
| **`08c_pump_bounded_delivery_social_lane_and_auxiliary_alert_activation.md`** | **10c** owns dedicated triggers/formatters + livestream body | Shadow layer documentation; fee-claim path; social lane idle investigation |
| **`08d_copycat_meta_cluster_alert_exit_signal_and_outcome_tracking_contract.md`** | **10f** owns Telegram formatter/dedupe/pairing; **08d** owns cluster detection/outcome schema | 3-lane detection logic, GMGN/Sigma keyboard policy, replay JSON thresholds |
| **`09a`**, **`09b`** | **10i** continues horizon telemetry deferred from **09a** | Redis/SQLite hot path — **09a** owner |
| **`03a_argus_ravn_social_market_response_and_alert_latency.md`** | Product-DNA design authority for **08b**/**10e** | Full social-market loop reimplementation |
| **`02_pumpfun_launch_attention_and_manual_trade_closure.md`** | Manual trade proof still D63 blocked | Pump listener/direct lane — already implemented |
| **`06_final_remediation_verification_and_audit_closure.md`** | Must cite this report + §P in final closure | — |

**Superseded framing:** "Fix meta cluster first" or "cut Argus budget alone" — replaced by **parallel tracks** §H.0 / §P.8.

---

## Handoff checklist (prompt author)

Before writing each `10*` prompt file:

- [ ] Read **`Resources/prompts/prompt_structure.md`** end-to-end (mandatory — canonical template for all DegenScope task prompts).
- [ ] Read **`AGENTS.md`**, **`03_discrepancy_log.md`**, and the matching **`08*`** sibling prompt end-to-end.
- [ ] Map every requirement to **REM-*** IDs from **§P.2**; include Investigation Findings Matrix rows with evidence status.
- [ ] Include **Codebase Anchors** with live paths verified via `rg`/read — do not trust line numbers alone.
- [ ] State **Out of Scope** explicitly (especially: no formatter-only pool-key block; no `shadow_mode: false` as Pump fix).
- [ ] Require **`poetry run mypy src/`**, **`black --check`**, **`ruff check`** for Python changes.
- [ ] Require sanitized artifacts under `playground/out/<prompt_slug>/`; forensic narrative in **chat**, not `playground/out/*.md`.
- [ ] Cross-link **§C.2** emoji spec and **§B.1** taxonomy in formatting tasks.
- [ ] Record blocking unknowns from **§P.7** rather than inventing dexId labels or performance claims.
- [ ] After series draft, update **`06_final_remediation_verification_and_audit_closure.md`** checklist to reference **`10a`–`10i`**.

---

## Requirement Traceability (investigation scope)

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Map feedback → code | **Done** | Table A, file/line refs |
| Renamed classification taxonomy | **Done** | Section B |
| Launchpad/dex/status enrichment + emoji spec | **Done** | Section C.2, §G |
| Formatting gap vs references | **Done** | Section C |
| Production integrity / data analysis | **Done** — **updated** | Section D (re-verified counts) |
| Entry/exit audit | **Done** | Section E |
| Git history | **Done** | Section F |
| Multi-chain launchpad gating | **Done** | Section G |
| Documentation alignment | **Done** | Section I |
| Claim verification matrix | **Done** | Section J |
| Spike evidence + achievability | **Done** | Section K |
| Pump.fun thoroughness | **Done** | Section L |
| Corrections / open unknowns | **Done** | Sections M, N |
| Post-alert performance analysis | **Done** | Section O; `playground/out/alert_performance_analysis/alert_performance_analysis.json` |
| Remediation handoff for prompt author | **Done** | **§P** (inventory, task blocks, ordering, checklist); template: `Resources/prompts/prompt_structure.md` |
| Code changes | **None** (review + spikes only) | `playground/out/scopedex_ws_candidate_extraction_audit/spike_report.json`, `playground/tests/alert_performance_analysis.py` |

**Remaining risks:** See §N. Highest-impact verified blockers (parallel, not sequential): (1) `_extract_candidates` regex harvest → 17k Solana skips; (2) DLMM/CLMM pool keys ingested as mint identity — fix at decode/extract/enrich, not Telegram; (3) Pump intelligence never promotes to dedicated Telegram despite live listener + API; (4) Argus budget collapse on BSC `SCOPE_ANALYZER`. `shadow_mode: false` is **not** the correct one-line Pump fix — it disables intelligence entirely.
