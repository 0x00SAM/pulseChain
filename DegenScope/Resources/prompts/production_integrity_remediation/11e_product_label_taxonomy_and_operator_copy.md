# TASK TITLE: Product Label Taxonomy and Operator Copy

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11e`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `42_post_task_verification_11a_11d_delivery_unblock_gate.md` (**accepted** 2026-07-04; D75 P0)
- **Finding coverage:** `COUPLE-F05`
- **Owner Intent / Done-when:** Plans and payloads carry an explicit `product_label`; operator copy never uses “Deprioritized” for young gainers or non-true-copycat tokens; liquidity, age, and website/social links are legible and correctly formatted on Telegram across Argus/Scope/Pump alerts; when creator/history facts are present on Pump payloads, operator copy shows launch count and completed/prior-launch summary (or explicit unknown)
- **Allowed production change:** primary anchors — `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/alerting/scope_models.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, shared compact-format / link helpers if needed, focused tests; config only if a label enum needs defaults. **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.
- **Handoff from `11b`:** Track C operator legibility (compact USD, human age) and Telegram rendering of DexScreener website/social links (now extracted in `11b`) are owned here

## 2) Objective and Business Context

Owner rules in `11_alert_decoupling_and_true_copycat_overview.md`: copycat is not young/deprioritized gainer. After P0 delivery unblock (verifier `42`), non-OG age-ineligible ranks are operator “Neutral,” not “Deprioritized,” but there is still no explicit `product_label` (`young_launchpad`, `pump_attention`, etc.). Introduce a first-class `product_label` and map operator titles to owner taxonomy.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| No product_label | plans carry Argus rank (`og` / `neutral`; `copycat` reserved for `11f`) without explicit `product_label` | verified (post-`11b`) |
| Neutral not taxonomy | post-`11b` young/age-ineligible ranks are `neutral` → operator “Neutral”; `copycat`→“Deprioritized” mapping remains for true-copycat only (`11f`) | verified (handoff from `42`) |
| Taxonomy gap | discrepancy log lists `young_launchpad` as not implemented | verified |
| Illegible liquidity / age | live alerts show `liquidity 12624.65` and `255223m 39s old` (pair age mislabeled as freshness was fixed in `11b`; compact USD and human age buckets remain) | verified (operator legibility; owned by this prompt) |
| Links not Telegram-rendered | `11b` extracts website/socials into ranking `urls` / `known_entities.urls` as bare strings; `message_formatter` Known Entities only renders creator/fee recipients — no `*Links*` section | verified (handoff from `11b`) |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md` delivery matrix
- `src/degenscope_v2/social/argus_ravn_response.py`
- `src/degenscope_v2/alerting/scope_models.py`, `message_formatter.py`
- `src/degenscope_v2/pumpfun/alert_payload.py`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` §P.4 taxonomy
- `External_Projects_to_Reference/dexscreener_monitor_v2/telegram_alerter.py` — reference `*Links*` template (`• [Label](url)` with `label`/`type` capitalized)
- `tests/test_alert_view_model_formatter.py`, `tests/test_argus_*`

## 5) Scope Contract

### In Scope

- Add `product_label` on Argus plans and alert payloads (enum or closed string set): at least `young_launchpad`, `scopedex_gainer`, `pump_attention`, `pump_direct_launch`, `true_copycat`, `og_runner_related`, `neutral`
- Operator copy: never “Deprioritized” / “copycat” for young gainers; reserve Deprioritized only if product still needs a distinct non-delivery label (prefer not)
- Align `operator_rank_label` / headlines with labels
- Shared operator legibility formatters for **all** Argus/Scope/Pump alert surfaces:
  - Liquidity / USD amounts: compact form (e.g. `12624.65` → `$12.1K`; use `$` prefix and K/M/B truncation or rounding)
  - Ages (observation freshness, pair age, and any related “Xm Ys old” fields): human buckets (e.g. Year-Month, Month-day, day-hours, hours-minutes, or `x minutes ago` for fresh) — never multi-day spans rendered only as total minutes
  - Website / social links: Telegram `*Links*` section following `dexscreener_monitor_v2` (see Change 4)
  - Creator/history (required when facts present): launch count and completed/non-completed prior-launch summary on Pump attention/direct operator surfaces; explicit unknown when capability is unknown — never blank-as-safe. Fetch/enrich for direct path is owned by `11i`; this prompt owns display.

### Out of Scope

- Async creator API enrich after direct enqueue (`11i`)
- Calibrated creator hard-gates (`11i`)
- Runner ledger and ≥5 related (`11f`)
- Parallel meta register (`11g`)
- Legacy pending fade (`11h`)

### Non-Goals

- Do not rename storage tables (`copycat_meta_*` may persist)
- Do not leak internal reason codes into Telegram bodies

## 6) Behavior Contract

### Change 1: product_label on plans

- **Current:** rank label `og`/`copycat`/`neutral` only
- **Required:** set `product_label` from owner taxonomy; young material primary → `young_launchpad` or `scopedex_gainer`
- **Integration:** Argus plan builders, Pump payloads, AlertViewModel fields

### Change 2: Operator copy

- **Current:** non-OG → Deprioritized
- **Required:** young/neutral → operator titles consistent with taxonomy (e.g. Scope Alert / young launchpad wording); `true_copycat` only when `11f` evidence exists

### Change 3: Operator legibility (handoff from `11b` Track C)

- **Current:** summaries/evidence print raw decimals (`liquidity 12624.65`) and minute-only ages (`255223m 39s old` style for long spans)
- **Required:** one shared helper (or small formatter module) used by Argus plan builders and Telegram formatters:
  - USD: `$12.1K`, `$1.5M`, etc.
  - Age: prefer `177d`, `5mo 27d`, `17d 11h`, `3h 12m`, `12m ago` — apply to freshness labels, pair-age evidence, and any other operator-visible age field
- **Integration:** `argus_ravn_response` summary/evidence strings, `message_formatter`, Pump alert payloads; do not leave parallel ad-hoc formatters

### Change 4: Website / social Links section (handoff from `11b` URL extraction)

Reference template (`External_Projects_to_Reference/dexscreener_monitor_v2/telegram_alerter.py`):

```text
*Links*:
• [Website](https://…)
• [Twitter](https://…)
```

Each line is a Markdown link whose display text is `label` or `type` from DexScreener (`info.websites[].label`, `info.socials[].type`), capitalized (e.g. `Website`, `Twitter`, `Telegram`). Escape display text and URL per existing Telegram Markdown rules in `message_formatter`.

- **Current (`11b`):** `_snapshot_urls` stores bare URL strings; `known_entities.urls` is a `list[str]`; formatter does not render them
- **Required:**
  1. Preserve structured links on the plan/payload: `{ "label": "Website"|"Twitter"|…, "url": "https://…" }` (keep a bare-url list only if needed for search/meta; operator path must keep labels)
  2. In `message_formatter` Scope/Argus alert bodies, when links are present, render a `*Links*:` section matching the reference template (bullet + `[Label](url)`), not a dump under Known Entities
  3. Prefer DexScreener pair `info` labels; for bare URLs without label, infer a sensible label from host (`x.com`/`twitter.com` → Twitter, `t.me` → Telegram, else Website/Link)
  4. Do not print the DexScreener pair page URL as a social link if it is already covered by the standard DexScreener inline button / CA block
- **Integration:** `argus_ravn_response` (`_snapshot_urls` → structured links in `known_entities` / context), `message_formatter` Scope alert path, Pump payloads if they carry the same entities
- **Reference only:** do not vendor `dexscreener_monitor_v2`; do not add TwitGram promo footers from that project unless already present in DegenScope

### Change 5: Creator/history operator lines (required when facts present)

- **Current:** Pump alerts rarely surface creator launch_count / completed prior launches even when sampler or enrich has facts
- **Required:** when payload/view-model carries creator quality facts (from `11d` attention features or `11i` direct enrich), render a compact operator line (e.g. prior launches, completed/migrated count or rate). When capability is unknown/missing, render explicit unknown — do not omit in a way that reads as “clean deployer”
- **Integration:** `pumpfun/alert_payload.py` view models, `message_formatter` Pump paths
- **Non-goal:** do not implement async fetch or calibrated hard-gates here (`11i`)

## 7) Implementation Rules

- Follow `AGENTS.md`; keep internal storage ids if needed; operator bodies stay free of Analysis Ref / reason codes

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'alert_view_model or argus or formatter or operator' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: young gainer fixture has `product_label` not `true_copycat`; Telegram body does not contain “Deprioritized” for that fixture; liquidity `12624.65` renders as `$12.1K` (or equivalent compact form); multi-day pair age does not render solely as total minutes; fixture with website + twitter renders `*Links*:` with `[Website](…)` and `[Twitter](…)` (or equivalent capitalized labels).

## 9) Acceptance Evidence Contract

1. `product_label` present on plans/payloads for primary and pump paths
2. Operator copy aligned with owner rules
3. Compact USD and human age formatting applied on Argus/Scope/Pump operator surfaces
4. Website/social links render as a `*Links*` section per `dexscreener_monitor_v2` template
5. Creator/history lines render when facts present; unknown is explicit
6. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| product_label taxonomy | plans/formatters | tests | true_copycat evidence in `11f` |
| Compact USD + human age | formatters / Argus summaries | tests | — |
| Links section (monitor_v2) | structured links + formatter | tests | — |
| Creator/history operator lines | Pump payloads/formatters | tests | async enrich + gates → `11i` |

## 11) Mandatory Claim Verification Gate

Re-open formatters and plan builders; confirm no young-gainer path still prints Deprioritized, and that website/social links render as labeled Markdown links (not bare URLs only, and not omitted when present on the plan).

## 12) Post-task verifier

`43_post_task_verification_11e_11h_taxonomy_meta_gate.md` (after `11e`–`11i`).

## 13) Sibling alignment

Updates discrepancy-log taxonomy rows for `young_launchpad` when implemented; `11f` owns true_copycat assignment; `11i` owns async creator enrich after direct and calibrated creator gates.
