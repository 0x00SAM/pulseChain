# TASK TITLE: CALLGRAPH Telegram Post-Implementation Integrity Remediation — Product View, Durable Retry, House-Style Cards, and Regression Closure

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_28`
- **Task Type:** `prompt_pack_child`
- **Priority:** P0
- **Target branch:** `main`
- **Audit basis:** post-implementation verification of `main` at `c8b651457d87e0fff77f1aa8feb7a2959e25101f`, the direct implementation child of Prompt 27.
- **Depends on:** `Resources/prompts/production_integrity_remediation/27_callgraph_telegram_product_integrity_and_delivery_remediation.md` and the implementation landed in commit `c8b651457d87e0fff77f1aa8feb7a2959e25101f`.
- **Primary authorities:** `AGENTS.md`, `.agents/skills/degenscope-policy/SKILL.md`, `.agents/skills/degenscope-agent-efficiency/SKILL.md`, `.cursor/rules/project-rules-and-memories.md`, `Resources-tracked/prompts/prompt_structure.md`, `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md`, `call_graph/CALLGRAPH_RESEARCH_SPEC.md`, `call_graph/callgraph_audit_report.md`, `call_graph/prompts/callgraph_remediation_execution_handoff.md`, `call_graph/prompts/callgraph_prompt_pack/required_change_ownership_matrix.md`, `call_graph/prompts/callgraph_prompt_pack/requirement_crosswalk.md`, `call_graph/prompts/callgraph_prompt_pack/discrepancy_log.md`, and current production source named below.
- **Mandatory final review:** `call_graph/prompts/post_task_review_and_verification.md`.
- **Finding coverage:** `CG-TG-PV-01` through `CG-TG-PV-11` below.
- **Owner feedback / explicit exception:** the post-verification concern about `config/callgraph/local-mode-a.yaml` having CALLGRAPH Telegram delivery enabled is **not a defect for this task**. Do not revert that mode merely to satisfy Prompt 27's earlier quiet-soak wording. Preserve the current owner-approved local-mode posture unless a separate explicit rollout instruction changes it.
- **Owner intent / done-when:** the residual Prompt-27 defects are closed end-to-end: CALLGRAPH cards use one canonical cutoff-safe product view, render in the established DegenScope Telegram house style with copyable token identity and useful validated links, classify quality honestly, preserve exact family/revision semantics, use the safe CALLGRAPH action boundary, and retry/dead-letter durably across process restarts without duplicate state machines. Milestones use the same view authority. Focused regression tests are tracked in git and prove the implementation rather than relying on uncommitted local checks.
- **Capital boundary:** `callgraph.kill_switches.capital_execution` remains hard-disabled. This task must not add signing, transaction construction for dispatch, broadcasting, automatic capital execution, or a fallback to any private key. CALLGRAPH buy/sell buttons remain the existing owner-bound CALLGRAPH intent/preview surface.
- **Allowed production change:** `src/degenscope_v2/call_graph/alert_pipeline.py`, `alerts.py`, `holder_context.py`, `runtime.py`, `operator.py` only where required by this contract; `src/degenscope_v2/alerting/alert_router.py`, `worker.py`, `message_formatter.py`, `operator_format.py`, `venue_links.py`, `telegram_client.py`, and `src/degenscope_v2/social/tweet_embed.py` only to reuse/extend an existing shared presentation or transport guarantee without changing unrelated alert families; `src/degenscope_v2/core/config.py` only if a verified typed setting gap remains; additive persistence migration only if current durable fields cannot represent the required retry/product contract; tracked tests under the existing `pyproject.toml` pytest testpaths; CALLGRAPH ownership/crosswalk/discrepancy docs only for evidence-backed contract reconciliation.
- **Out of scope:** reverting owner-approved `config/callgraph/local-mode-a.yaml` live delivery; a second Bot/client/limiter/worker/queue; render-time Pump/provider/Groq/FxEmbed API calls; a second CALLGRAPH context assembler; broad ingestion rewrites without a proven producer defect; changing Scope/Pump business semantics; enabling capital; replaying stale historical evidence as a fresh live alert.

## 2) Objective and Business Context

Prompt 27 correctly identified that the original CALLGRAPH Telegram surface was not merely ugly: it exposed internal state, rendered universal `unknown` sections, misclassified some policies, mislabeled timestamps, rerendered queued messages, used the wrong hourly window, and could strand retries. The first implementation fixed several of those defects, but post-implementation verification found material residual gaps that still prevent the feature from matching the established DegenScope product surface or being considered restart-safe.

The current implementation already contains valuable corrections that must be preserved: `CALLGRAPH_ALERT` stays on the shared `AlertWorker -> alert_router -> telegram_client` network path; the static 15-policy mapping is substantially corrected; `live_delivery_max_age_seconds` and a real rolling 3600-second cap exist; queued delivery validates and sends persisted `rendered_text`/keyboard/hash rather than rerendering; `build_callgraph_callback()` is used by candidate keyboards; the shared Telegram client exposes distinct text/caption ceilings; and `HolderProfileAcquirer.assemble_token_context()` now exposes cutoff-safe relationships in addition to holders/calls/milestones/market/exits.

Do not re-audit those settled fixes from scratch. This task is the same-task remediation generated from the verifier's direct review of the landed implementation. The coding agent should perform the bounded claim-verification gate at the end, then implement the closed findings below. If current `main` still matches the named seams, proceed directly.

The product bar is the pre-CALLGRAPH DegenScope Telegram baseline: a concise product header, recognizable token symbol/name, a full copyable contract address, useful market/lifecycle state, validated public links, evidence that explains why the alert matters, and an operator keyboard whose actions are immediately understandable. CALLGRAPH adds publisher/call/holder/relationship/shadow context, but it must feel like DegenScope rather than a database report.

## 3) Post-Implementation Findings Matrix

| ID | Severity | Verified residual finding at `c8b6514` | Current seam | Required implication |
| --- | --- | --- | --- | --- |
| `CG-TG-PV-01` | P0 | CALLGRAPH candidate state is durable, but shared-event terminal retry accounting still depends on in-memory `retry_counts`; `RetryAfter` does not consume that counter, and router/worker mutate candidate state separately from `AlertCandidateService.transition()`. | `alerting/worker.py::_process_alert_event_batch`, `alerting/alert_router.py::_process_callgraph_alert_queued_event`, `call_graph/alerts.py::AlertCandidateService.transition` | Make CALLGRAPH retry budget, next-attempt timing, terminal DLQ, and restart recovery durable and single-authority. Do not reset effective retry budget on process restart. |
| `CG-TG-PV-02` | P0 | `CallGraphTokenContext.availability` does not represent relationships, comments/replies, exits, inventory/economics, rewards, or token metadata; `_canonicalize_view()` therefore marks some families complete using too-small required-component sets, including `narrative_relationships: ()`. | `call_graph/holder_context.py::CallGraphTokenContext/assemble_token_context`, `call_graph/alert_pipeline.py::_canonicalize_view` | Define explicit cutoff-safe component availability and family-required evidence. `complete` must be impossible when the family-defining evidence is absent/stale/contradictory. |
| `CG-TG-PV-03` | P0 | The renderer stopped printing literal `unknown` for every section, but it still converts internal keys such as `caller_economics`, `holder_profiles`, `quality_latency`, and `shadow_outcomes` directly into user-visible headings. | `call_graph/alerts.py::CallGraphAlertRenderer.render` | Replace storage-oriented section rendering with typed/family-aware product sections and DegenScope house-style labels. Internal taxonomy remains durable provenance only. |
| `CG-TG-PV-04` | P0 | CALLGRAPH token cards still primarily display addresses as `token_label`, even though `callgraph_tokens` already persists `symbol`, `name`, `social_links_json`, lifecycle metadata, and the shared DegenScope token surface supports symbol/name identity. Signal `source_links` remain empty in the main view paths. | migration `004_callgraph_v1.sql::callgraph_tokens`; `alert_pipeline.py::_fetch_token_data/_build_alert_view`; shared `scope_models.py::AlertViewModel` | Render `$SYMBOL · Token Name` when persisted, preserve full copyable CA, and assemble validated public/source links from existing durable facts without provider refresh. |
| `CG-TG-PV-05` | P0 | Candidate keyboard is still `Details / Shadow status / Preview buy / Preview sell / Dismiss` plus generic `Source N`; it does not express the established DegenScope action/link surface or evidence-resolved venue. | `call_graph/alerts.py::persist_candidate`; `call_graph/operator.py`; `alerting/message_formatter.py::create_scope_alert_keyboard`; `alerting/venue_links.py` | Keep CALLGRAPH callbacks, but present trader-facing Details/Shadow/Buy/Sell plus validated venue/Dex/Publisher/Source links using existing configured action semantics. Do not route CALLGRAPH through ordinary `manual_buy:` / `manual_sell:` callbacks. |
| `CG-TG-PV-06` | P0 | `_canonicalize_view()` places arbitrary market-row columns under `identity`, call thesis/price/revision under `caller_economics`, exits under `shadow_outcomes`, and raw relationship columns under `relationships`. | `alert_pipeline.py::_canonicalize_view` | Shape domain facts deliberately by family. Never expose arbitrary first-N SQLite columns or give a fact a misleading product heading. |
| `CG-TG-PV-07` | P0 | `_has_durable_call_revision()` classifies a `CALLGRAPH_CALL_TYPE_V1` signal as an update when any revised call exists for the caller/token before cutoff, rather than proving the current source call is revised. | `alert_pipeline.py::_has_durable_call_revision` | Bind `callout_updates` to the specific durable call/source revision represented by the current signal/snapshot. A historical unrelated revision cannot upgrade a new call. |
| `CG-TG-PV-08` | P0/P1 | Same-family coalescing upgrades the current signal dynamically, but sibling selection still uses static `_policy_to_family()` results. `CALLGRAPH_CALL_TYPE_V1` can therefore participate in `callouts` grouping while the current signal is treated as `callout_updates`. | `alert_pipeline.py::process_signal` sibling query/grouping | Compute one effective family/revision key for every sibling before grouping. Never coalesce across callout vs update, distinct call revisions, different subjects/cutoffs/snapshots, or milestones. |
| `CG-TG-PV-09` | P1 | Milestone runtime now reads canonical holder context, but `_handle_milestone_alert_stage()` still independently assembles its own view/sections/quality instead of using the same product-view authority as signal alerts. | `call_graph/runtime.py::_handle_milestone_alert_stage` | One canonical product-view assembler must serve signals and milestones; runtime handlers only load durable source identity and delegate. |
| `CG-TG-PV-10` | P1 | The implementation commit changed production behavior but no focused CALLGRAPH regression tests are tracked in that commit. `pyproject.toml` already declares `tests` as a pytest testpath. | commit diff; `pyproject.toml [tool.pytest.ini_options]` | Add git-tracked focused tests proving every material remediation, including restart/retry, family rendering, quality, revision grouping, immutable send, and non-CALLGRAPH regression boundaries. |
| `CG-TG-PV-11` | P1 | Residual duplicate/dead implementation exists: `alert_pipeline.py` has a redundant `CallGraphSignalEvent` import, while live router state transitions are duplicated by `AlertCandidateService.transition()` and direct SQL. | `alert_pipeline.py`, `alerts.py`, `alert_router.py` | Remove task-created dead/redundant code after choosing the one production state-transition authority. Do not leave two implementations that can drift. |

### Explicitly not a finding

`config/callgraph/local-mode-a.yaml` having CALLGRAPH Telegram delivery/families enabled is owner-approved for this task. Do not spend implementation time reverting or debating it. Production/global configuration and capital safety must still preserve their existing independent gates.

## 4) Codebase Anchors — Read These, Then Implement

- `Resources/prompts/production_integrity_remediation/27_callgraph_telegram_product_integrity_and_delivery_remediation.md` — original P0 contract and accepted 15-policy → eight-family mapping.
- `call_graph/prompts/callgraph_remediation_execution_handoff.md` — accepted CALLGRAPH Telegram product hierarchy, context-ref, action, media, and shared-router semantics.
- `call_graph/prompts/post_task_review_and_verification.md` — same-agent runtime-closure-first completion loop.
- `src/degenscope_v2/call_graph/alert_pipeline.py` — `SignalToAlertConverter.process_signal`, `_policy_to_family`, `_has_durable_call_revision`, `_canonicalize_view`, `_build_alert_view`.
- `src/degenscope_v2/call_graph/alerts.py` — `CallGraphAlertViewModel`, `CallGraphAlertRenderer`, `AlertCandidateService.evaluate_candidate`, `persist_candidate`, `transition`.
- `src/degenscope_v2/call_graph/holder_context.py` — `CallGraphTokenContext`, `HolderProfileAcquirer.assemble_token_context`; this remains the one SQLite-only canonical CALLGRAPH token-context authority.
- `src/degenscope_v2/call_graph/features.py` — `FeatureSnapshot`, `FeatureValue`, `FeatureEngine.get_snapshot`; use persisted immutable feature facts only when they materially explain the family and are already linked by the signal.
- `src/degenscope_v2/call_graph/runtime.py` — `_handle_signal_alert_stage`, `_handle_milestone_alert_stage`, recovery/fanout lifecycle.
- `src/degenscope_v2/call_graph/operator.py` — six `CallbackKind` values, `build_callgraph_callback`, `ContextReferenceStore`, `CallGraphActionService`, configured buy/sell preset flow and hard capital boundary.
- `src/degenscope_v2/alerting/message_formatter.py` — MarkdownV2 helpers, inline-code escaping, link escaping, `_scope_alert_header`, shared identity formatting, operator links/evidence format, `create_scope_alert_keyboard` house-style precedent.
- `src/degenscope_v2/alerting/operator_format.py` — compact USD/amount/age/market formatting; reuse instead of local ad-hoc numeric formatting.
- `src/degenscope_v2/alerting/venue_links.py` — `resolve_solana_venue_link`, `format_venue_token_url`, `venue_button_label`; unknown venue means omit, never default to Bags/Pump.
- `src/degenscope_v2/social/tweet_embed.py` — pure status-URL normalization/FxTwitter preview helpers; never perform FxEmbed network fetch from CALLGRAPH render/send.
- `src/degenscope_v2/alerting/alert_router.py` — `_process_callgraph_alert_queued_event`; current immutable persisted-render validation and shared network send path.
- `src/degenscope_v2/alerting/worker.py` — `AlertWorker._process_alert_event_batch`, stale CALLGRAPH send-claim recovery, event claim/fail/complete lifecycle.
- `src/degenscope_v2/alerting/telegram_client.py` — `TELEGRAM_TEXT_LIMIT`, `TELEGRAM_CAPTION_LIMIT`, send/retry/fallback behavior.
- `src/degenscope_v2/persistence/migrations/004_callgraph_v1.sql` — current durable token/call/comment/reward/market/holder/inventory/milestone/relationship source fields. Do not invent facts that are not stored.
- `src/degenscope_v2/persistence/store.py` — shared event claim/fail/complete and `get_token`/existing persistence patterns.
- `src/degenscope_v2/core/config.py` + `config/config.yaml` — typed CALLGRAPH Telegram gates/freshness/caps. Preserve current accepted values unless this task proves a separate typed gap.
- `pyproject.toml` — Poetry and pytest testpaths; tests added by this task must be tracked.

## 5) Scope Contract

### In Scope

1. One canonical cutoff-safe CALLGRAPH Telegram product view shared by all eight families and milestones.
2. Family-aware presentation that matches the established DegenScope operator surface.
3. Full token identity, copyable CA, public publisher/source/venue/Dex links where durable evidence supports them.
4. Deliberate X/FxTwitter embed/link-preview behavior from persisted URL/handle/tweet identifiers only.
5. Honest component availability and family-specific data-quality classification.
6. Correct source-specific call revision classification and revision-safe sibling coalescing.
7. Durable, restart-safe CALLGRAPH retry/dead-letter accounting with one candidate transition authority.
8. CALLGRAPH-safe Details/Shadow/Buy/Sell callbacks plus configured sell/buy choice flows and useful external links.
9. MarkdownV2, URL, copyability, preview, text/caption, media fallback, and persisted-render integrity.
10. Low-cardinality observability for retry, quality, coalescing, rendering degradation, and delivery.
11. Tracked focused regression tests and cleanup of redundant task-created code.

### Out of Scope

- Reverting owner-approved local-mode delivery.
- Creating a CALLGRAPH-specific Telegram Bot/worker/limiter/event queue.
- Provider/Groq/FxEmbed API calls during product-view assembly after the source event has been committed, rendering, send, retry, callback detail, or restart recovery.
- Rewriting holder/call/market collectors merely because an alert omitted a field. Extend the canonical SQLite read model first; change a producer only if a focused trace proves the required persisted fact is absent or wrong.
- Replacing the existing CALLGRAPH callback/action safety model with baseline `manual_buy`/`manual_sell` callbacks.
- Capital signing/broadcast or automatic execution.
- Cosmetic changes to existing Scope/Pump alerts unrelated to shared helper reuse.

## 6) Canonical CALLGRAPH Telegram Product Contract

This section is a product contract, not sample implementation code. The agent may adjust punctuation/emoji only when required by existing DegenScope formatter helpers or Telegram constraints; the information hierarchy, copyability, omission rules, and action semantics are binding.

### 6.1 Common card hierarchy

Every CALLGRAPH card should read top-to-bottom as:

1. **Header:** `📣 Pump Callout · <Product Family>` using one of the eight accepted trader-facing family labels: `New Callout`, `Callout Update`, `Reply Activity`, `Publisher Position Change`, `Independent Convergence`, `Token / Narrative Relationship`, `Token Lifecycle`, `Milestone`.
2. **Identity:** `$SYMBOL · Token Name` when both persisted values exist; degrade to `$SYMBOL`, then `Token Name`, then a concise token label only when metadata is genuinely unavailable. Never substitute an opaque internal identity key for a public label.
3. **Contract address:** full unshortened CA on its own line in Telegram inline-code form so it is directly selectable/copyable. The CA must never be truncated in the durable render. If chain context is material, label it separately rather than modifying the CA payload.
4. **Publisher / source:** public `@handle` or display name when persisted; embed the public profile link when safely derivable from a persisted handle. Never show opaque Pump/provider user IDs to the trader.
5. **Occurrence / receipt / as-of:** preserve distinct source occurrence time, local received/available time, and evaluation cutoff. Do not label evaluation time as receipt. Omit a time only when genuinely unavailable; do not substitute another semantic timestamp.
6. **Why it matters:** one family-safe product sentence/label derived from the policy reason and durable evidence. Do not print policy IDs, `signal_eligible`, table names, hashes, context refs, or internal enum values.
7. **Market snapshot:** compact MC / price / liquidity / lifecycle information when the cutoff-safe market row is available. Use existing operator numeric formatters. Do not expose arbitrary DB column names.
8. **Family evidence:** only the sections relevant to that family, as defined below.
9. **Data Quality & Timing:** render a concise complete/partial/stale/limited status from the family contract. If limited, name the material missing/stale/contradictory components; do not dump every optional absence.
10. **Shadow / action context:** include persisted shadow outcome summary only when it exists and is relevant; the keyboard always owns the interactive Details/Shadow/Buy/Sell surface.

### 6.2 Copyable and embedded content

- The token CA is mandatory and full-length whenever token identity is known; use `escape_markdown_v2_inline_code()` semantics, not ordinary text escaping inside the code span.
- Holder or publisher wallet addresses may be rendered inline-code only when a family-specific position/holder line materially needs the wallet and the persisted address is available; do not fill the card with wallets for decoration.
- Public URLs use MarkdownV2 link-target escaping (`escape_markdown_v2_link_url`) and validated HTTP(S) schemes.
- Token/social URLs already persisted in `callgraph_tokens.social_links_json` are eligible only after shape/scheme validation and semantic labeling. Do not present an arbitrary URL as `Twitter` or `Telegram` unless the stored URL/domain supports that label.
- A public publisher X profile may be deterministically formed from a persisted `x_handle`; this requires no network call.
- If a persisted source is an X/Twitter status URL, use the existing pure `resolve_fxtwitter_status_url`/rewrite behavior for Telegram preview compatibility. Do not fetch tweet text from FxEmbed during alert rendering or sending.
- Link previews are deliberate: pin the one best persisted source/status preview when available; otherwise disable preview or let the existing validated market link behavior apply. Do not allow a random secondary URL to win Telegram preview selection.
- Dexscreener link must use the canonical CA/pair evidence already available to the alert stack; do not guess a pair address. If only token-level Dexscreener navigation is supported by the existing shared helper, use that existing behavior.
- Venue links use `resolve_solana_venue_link`/`format_venue_token_url`; unknown venue means no venue button.
- Media must remain optional. A media URL is displayed only when validated and the persisted rendered text fits the caption contract; otherwise send the full text card. Media failure must fall back to the exact persisted text/keyboard rather than dropping the alert.

### 6.3 Family-specific body requirements

**New Callout**
- Show the source call identity, public publisher, call occurrence time, thesis/call type when persisted, call price/market-cap baseline when persisted, and current cutoff-safe market snapshot.
- Show publisher position/economics only when durable call/inventory facts support it.
- Show holder summary/top-holder evidence when available, not as a mandatory empty section.
- Reward/history/AI evidence may appear as concise context only when it is part of the persisted signal/feature basis; never invoke AI at render time.

**Callout Update**
- Requires the specific revised call identity and durable previous/current revision evidence.
- State what changed using stable product labels: thesis/call action, amount/position, call price/market cap, or other persisted update fields that actually changed.
- Do not classify a new call as an update because another historical call by the same publisher/token had a revision.

**Reply Activity**
- Requires a durable parent call plus persisted comment/reply evidence at or before the signal cutoff.
- Show concise activity counts and a small bounded sample/summary only when text is persisted and safe to display.
- Do not manufacture reply activity from the call's existence alone.

**Publisher Position Change**
- Requires durable publisher/token position, inventory, or exit evidence.
- Prefer: called amount / entry, held now, current value, cost basis, deterministic realized/unrealized value when the stored facts permit it, and exit/reduction timing.
- Keep provider inventory and reconstructed inventory provenance distinct when they disagree; do not silently choose one and label it truth.

**Independent Convergence**
- Requires durable evidence for multiple relevant publishers/calls or the exact deterministic convergence feature backing the signal.
- Show the independent publisher count and bounded public labels/evidence; preserve `raw` versus adjusted/independence semantics when available.
- Do not upgrade descriptive shared activity into an accusation of coordination.

**Token / Narrative Relationship**
- Requires at least one cutoff-safe relationship edge relevant to the subject.
- Render source token → target token, relationship type, confidence/provenance when meaningful, and migration/sibling/narrative wording conservatively.
- Do not mark this family complete when `context.relationships` is empty.

**Token Lifecycle**
- For lifecycle/timing signals, show cutoff-safe price/MC/liquidity/lifecycle state and the material delay/freshness condition.
- For `CALLGRAPH_DATA_QUALITY_ABSTAIN_V1`, clearly present the observational coverage limitation; do not call the card `complete` merely because the policy was eligible.
- Never convert missing market data into zero.

**Milestone**
- Requires the exact milestone row, its baseline call, threshold kind/multiple, crossing time, crossing price/market cap when persisted, and current cutoff-safe market context when available.
- Distinct milestone thresholds/revisions remain distinct candidates.
- The milestone handler must not maintain a separate formatter/view model assembly path.

### 6.4 Holder presentation

When holder context is relevant and available:

- Ranks 1–3: public profile/handle when linked, rank, percentage/amount/value when persisted, and linked thesis/call-history indicator when relevant.
- Ranks 4–5: compact one-line entries.
- Top-10 summary: tracked holder count, concentration/profile coverage or top-ten thesis-match count only when those exact facts are available.
- Use existing bounded presentation limits from `CallGraphHolderContextConfig`; do not increase provider acquisition or Telegram payload merely to populate a card.
- If holder acquisition is unavailable/stale and holder evidence is optional for the family, omit the section and classify quality according to the family contract. If holder evidence is required for the family, mark the card limited/partial rather than `complete`.

### 6.5 Keyboard contract

Use CALLGRAPH callbacks for CALLGRAPH actions. A target layout is:

- Row 1: `🔎 Details` → `cg:context` and `🧪 Shadow` → `cg:shadow`.
- Row 2: `🟢 Buy` → `cg:buy` and `🔴 Sell` → `cg:sell`. The existing `CallGraphActionService` remains responsible for presenting configured buy/sell presets and owner-bound intent outcomes; do not duplicate percentages/amounts into unsafe callback payloads.
- Optional following row(s): evidence-resolved venue button and Dexscreener.
- Optional following row: `𝕏 Publisher` and/or `📣 Source` only when validated public URLs exist.
- Omit buttons whose target cannot be resolved honestly. Do not render `Source 1`, `Source 2` generic labels when a semantic label is known.
- Do not include `Dismiss` by default unless current operator UX has an explicit durable need for it; `cg:cancel` remains available for the existing buy/sell choice flows that already use cancellation.
- Every callback must be built by `build_callgraph_callback()` and remain <=64 UTF-8 bytes. The renderer must never hash or alias a context ref on its own.

## 7) Required Changes and Per-Change Pattern References

### Change 1 — Build one canonical CALLGRAPH Telegram product-view assembler

- Replace the current split `_build_alert_view()` + ad-hoc `_canonicalize_view()` presentation shaping with one explicit product-view assembly boundary that consumes a committed signal or milestone plus a cutoff.
- Keep `HolderProfileAcquirer.assemble_token_context()` as the single CALLGRAPH token-context authority; extend its returned model only for additional **existing SQLite facts** needed by the product contract.
- Read token metadata (`symbol`, `name`, lifecycle/social links) from existing `callgraph_tokens`/shared token persistence rather than using the address as the normal label.
- For signal-driven cards, load the linked immutable `FeatureSnapshot` via `FeatureEngine.get_snapshot()` when `feature_snapshot_id` exists and a feature value is needed to explain the eligible policy; never recompute the feature at alert time.
- Produce typed fields for identity, timing, market, publisher, call, position, holder, relationship, conversation, reward, milestone, shadow summary, links, and quality rather than untyped `Mapping[str, tuple[str, ...]]` sections whose names become UI.
- Preserve every source ID used in the assembled product view in candidate/context provenance within existing bounded source-id limits.
- Assembly must be SQLite-only and cutoff-safe. No provider/Groq/FxEmbed network refresh is allowed.
- Signal and milestone paths must call this same assembler.
- **Pattern reference:** `HolderProfileAcquirer.assemble_token_context()` in `call_graph/holder_context.py`; `FeatureEngine.get_snapshot()` in `call_graph/features.py`; typed `AlertViewModel`/`ScopeAlertViewModel` in `alerting/scope_models.py` demonstrate presentation models separated from persistence rows.

### Change 2 — Extend canonical context availability to the family-defining facts already persisted

- `CallGraphTokenContext.availability` must explicitly represent every component the Telegram family contract may require, using stable availability states rather than inferring completeness from tuple truthiness alone.
- Add cutoff-safe reads/availability for token metadata, relationships, comments/replies, exits, inventory/economics, and reward observations where those existing tables are needed by the product view.
- Use `callgraph_comments` for reply/conversation evidence rather than treating `callgraph_calls.replies/comments` alone as proof when exact comment rows are required.
- Use `callgraph_reward_observations` for reward/fee context when a reward-family callout policy is being explained.
- Preserve provider inventory vs reconstructed inventory distinction from existing holder/inventory logic.
- Relationships must have an explicit availability state; an empty relationship tuple cannot silently satisfy `narrative_relationships`.
- Do not add a new provider call or collector unless the current SQLite projection truly lacks a required fact after the claim-verification trace.
- Keep bounded query limits and cutoff predicates consistent with the existing holder/call/market queries.
- **Pattern reference:** `CallGraphTokenContext` and `assemble_token_context()` in `call_graph/holder_context.py`; existing tables/indices in `persistence/migrations/004_callgraph_v1.sql` for `callgraph_comments`, `callgraph_reward_observations`, `callgraph_caller_inventory_events`, `callgraph_token_relationships`, `callgraph_call_milestones`.

### Change 3 — Make data quality family-specific and impossible to false-green

- Define one canonical required-component matrix keyed by the eight `AlertFamily` values and, where necessary, the specific policy semantics.
- `New Callout` requires the durable source call/token identity and honest source timing; publisher identity is required only when the source call has a caller identity to resolve.
- `Callout Update` requires the current revised call plus previous/current revision evidence.
- `Reply Activity` requires parent call + durable conversation/reply evidence.
- `Publisher Position Change` requires durable position/inventory/exit evidence, not merely a holder page.
- `Independent Convergence` requires convergence evidence for multiple publishers/calls or the linked deterministic convergence feature.
- `Token / Narrative Relationship` requires at least one relevant cutoff-safe relationship edge.
- `Token Lifecycle` requires the exact lifecycle/timing/data-quality evidence that made its policy eligible; a data-quality abstain alert is inherently a limitation notice and must not be labeled `complete` when the measured data are unavailable.
- `Milestone` requires the exact milestone and baseline call; current market can be optional if crossing evidence itself is complete, but its absence must not be disguised when the card claims current market context.
- Signal `unknown_fields`, contradictions, feature `missing_fields`/availability, and canonical component freshness all participate in classification.
- Optional absent sections do not automatically make a family partial; required absent/stale/contradictory facts do.
- Quality copy must be product-safe (`Complete`, `Partial`, `Stale`, `Limited coverage`) and may list only material missing components.
- **Pattern reference:** `FeatureSnapshot.availability_state`, `FeatureValue.availability_state`, `missing_fields` in `call_graph/features.py`; `ScopeAlertEvidenceState` / `freshness_state` / `support_state` in `alerting/scope_models.py`.

### Change 4 — Replace raw section-name rendering with a typed DegenScope house-style renderer

- `CallGraphAlertRenderer` must no longer iterate arbitrary section keys and title-case them into Telegram headings.
- Render the common hierarchy and only the family-specific blocks defined in Section 6.
- Use DegenScope's product-safe header/identity/evidence conventions rather than internal names such as `Caller Economics`, `Holder Profiles`, `Quality Latency`, or `Shadow Outcomes`.
- Keep internal policy IDs, signal IDs, context refs, hashes, DB table names, `signal_eligible`, and provenance JSON out of ordinary Telegram text.
- Use shared `operator_format.py` numeric/age/market formatting where compatible; do not create another compact-number formatter.
- Use MarkdownV2 helpers from `message_formatter.py`; do not locally reimplement escaping.
- Omit non-applicable sections; never print placeholder `unknown` lines to fill a universal template.
- Preserve deterministic rendering: the same typed persisted product view must produce byte-identical text for a given render version.
- Bump the CALLGRAPH render version when the new contract lands so old queued candidate format is distinguishable from new output.
- **Pattern reference:** `_scope_alert_header`, `_format_scope_identity_block`, `format_scope_alert_message`, `_format_operator_links_section`, `_format_scope_evidence_line` in `alerting/message_formatter.py`; typed separation in `alerting/scope_models.py`.

### Change 5 — Restore canonical token identity and copyability

- Use persisted `callgraph_tokens.symbol` and `name` as the first-choice card identity.
- Show `$SYMBOL · Token Name` when both exist; degrade deterministically without inventing metadata.
- Always render the full normalized CA separately when token identity is known.
- Render the CA in inline code using the dedicated inline-code escaping behavior; do not shorten it with `[:32]`, ellipses, or display-address truncation.
- Preserve chain-aware canonical identity internally, but do not prepend `v1|solana|` to the trader-facing CA.
- For holder/position lines, only show a full wallet address when the line materially benefits from copyability and the address is persisted.
- Do not convert missing symbol/name into the literal words `Unknown` or `N/A`; use the next valid identity representation.
- **Pattern reference:** `callgraph_tokens` schema in migration `004_callgraph_v1.sql`; `_format_scope_identity_block()` and `escape_markdown_v2_inline_code()` in `alerting/message_formatter.py`; `TokenIdentity` normalization used throughout CALLGRAPH.

### Change 6 — Assemble validated semantic links and deliberate Telegram embeds

- Populate typed product links during the pre-render SQLite assembly, not in the network router.
- Parse/dedupe `callgraph_tokens.social_links_json` and label links by validated domain/shape.
- Build public publisher X profile links from persisted `x_handle` when present; do not use provider IDs as URLs.
- Surface a source/callout URL only if the exact durable call/signal provenance contains or can deterministically resolve a known public URL. Do not invent a Pump callout URL contract that the repository does not store.
- For persisted X/Twitter status sources, normalize the preview URL with existing pure FxTwitter URL helpers; do not call `FxEmbedClient.fetch_status_text()` from CALLGRAPH alert paths.
- Add Dexscreener and venue buttons through existing shared URL/venue resolution rather than hand-built URL strings.
- Validate scheme/netloc and apply MarkdownV2 link-target escaping separately from display-label escaping.
- Persist the chosen preview/source/link metadata with the candidate so retry/restart does not recalculate a different preview.
- Router must use the persisted preview decision and existing Telegram `LinkPreviewOptions` behavior; no render-time provider lookup.
- **Pattern reference:** `resolve_fxtwitter_status_url()` / `rewrite_tweet_url_for_embed()` in `social/tweet_embed.py`; link escape helpers in `alerting/message_formatter.py`; `resolve_solana_venue_link()` / `format_venue_token_url()` in `alerting/venue_links.py`; existing link-preview path in `alerting/alert_router.py`.

### Change 7 — Align the keyboard with DegenScope operator UX without bypassing CALLGRAPH safety

- Persist keyboard rows from semantic product actions, not generic `Source N` numbering.
- Primary CALLGRAPH actions are `Details`, `Shadow`, `Buy`, and `Sell` using `build_callgraph_callback()`.
- Top-level Buy/Sell remain opaque CALLGRAPH callbacks; `CallGraphActionService` continues to present configured presets and create owner-bound durable intent outcomes.
- Do not emit `manual_buy:`, `manual_sell:`, Uniswap, or any ordinary baseline execution callback from a CALLGRAPH candidate.
- Add evidence-resolved venue and Dexscreener URLs after the action rows when available.
- Add semantic `Publisher` and `Source` links when validated.
- Omit buttons whose target is unavailable or unsupported; unknown venue means no venue button.
- Use `cg:cancel` only in the existing CALLGRAPH choice/cancel flow where it is needed, not as a generic permanent `Dismiss` button on every alert.
- Every callback must pass the shared 64-byte builder and resolve after restart through persisted context/operator references.
- No button may directly call a signer/broadcaster while capital execution is false.
- **Pattern reference:** `CallbackKind`, `build_callgraph_callback()`, `CallGraphActionService` buy/sell preset logic in `call_graph/operator.py`; `create_scope_alert_keyboard()` in `alerting/message_formatter.py`; `venue_links.py`.

### Change 8 — Correct callout-update classification to the actual durable source revision

- Replace `_has_durable_call_revision()`'s broad “any revision for caller/token before cutoff” test.
- Resolve the exact call row/source identity represented by the signal's subject, evidence/source IDs, feature snapshot, or durable call linkage already persisted by the signal pipeline.
- Classify `CALLGRAPH_CALL_TYPE_V1` as `callout_updates` only when that exact source call has revision/update evidence.
- A first/new call remains `callouts` even if the same publisher or token has another historical revised call.
- Preserve the accepted static 15-policy mapping for every other policy.
- If the exact call source cannot be resolved, fail closed to `callouts` or suppress the update-specific presentation according to the existing signal evidence; never infer an update from unrelated history.
- The product view for an update must have both current and previous revision facts before claiming a changed field.
- **Pattern reference:** `callgraph_calls(provider_callout_id, revision, source_identity_key, updates_json)` in migration `004_callgraph_v1.sql`; signal provenance/source IDs in `CallGraphSignalEvent`; immutable snapshot linkage via `FeatureEngine.get_snapshot()`.

### Change 9 — Make sibling coalescing effective-family and revision aware

- Compute an `effective_family` for every eligible sibling using the same revision-aware function used for the current signal.
- Group only siblings sharing subject type/key, feature snapshot, evaluation cutoff, effective family, and the same call revision/product-event identity where applicable.
- Preserve deterministic ordering and choose one canonical source signal ID only after the eligible sibling set has been fully classified.
- Preserve all grouped atomic signal IDs in candidate/context provenance within existing bounded limits.
- Never coalesce `callouts` with `callout_updates`.
- Never coalesce different call revisions, different milestone thresholds, different feature snapshots/cutoffs, or different alert families merely to reduce volume.
- Ensure repeated processing of each sibling converges on the same candidate identity rather than creating one candidate from each event race.
- Avoid a new timer/window worker; use committed sibling rows and deterministic identity only.
- **Pattern reference:** current `SignalToAlertConverter.process_signal()` sibling query/coalescing and `AlertCandidateService.build_candidate()` stable identity; accepted Prompt-27 deterministic coalescing contract.

### Change 10 — Unify milestone product-view assembly

- `_handle_milestone_alert_stage()` should load/validate the durable milestone identity and delegate to the same canonical product-view assembler used by signals.
- Remove the independent milestone `sections`/quality formatting path after the unified assembler is live.
- The assembler must load the exact milestone row, its parent call, cutoff-safe token/market/holder context, and public publisher identity when available.
- Milestone timing uses crossed/received/available/as-of semantics from durable milestone/call data, not runtime wall-clock substitution.
- Keep distinct milestone threshold/revision candidate identities.
- Preserve existing milestone family gate/cap/dedupe behavior and shared AlertWorker route.
- **Pattern reference:** `MilestoneObservation`/`MilestoneProjector` and milestone queries in `call_graph/holder_context.py`; `_handle_signal_alert_stage()` delegation pattern in `call_graph/runtime.py`; `AlertCandidateService` candidate persistence.

### Change 11 — Make CALLGRAPH retry/DLQ durable, restart-safe, and single-authority

- Choose one production candidate-transition authority. Prefer `AlertCandidateService.transition()` or a narrowly factored repository/service equivalent and route the shared CALLGRAPH router/worker through it; remove duplicate direct transition logic after parity is proven.
- Candidate `attempt_count`, `delivery_state`, `next_attempt_at`, `terminal_reason`, send timestamps, and terminal DLQ state remain SQLite authority.
- Do not use process-local `retry_counts` as the terminal retry budget for `CALLGRAPH_ALERT`; process restart must not reset the effective candidate attempt budget.
- The shared worker may keep its existing in-memory behavior for unrelated alert families if changing them is unnecessary; branch CALLGRAPH behavior narrowly.
- A retryable router exception must atomically leave the candidate in `retry_wait`, set a bounded `next_attempt_at`, release/fail the shared event claim, and leave the event uncompleted.
- A normal `TelegramSendResult.success == false` must follow the same retry path; it must never be treated as successful event completion.
- Preserve `RetryAfter` semantics: candidate retry timing must honor Telegram's retry delay within configured bounds, and the event must remain retryable.
- Router must accept `retry_wait` only when due; early attempts must not consume a new durable send attempt or busy-spin.
- Claiming `sending` increments durable attempt count exactly once per outer CALLGRAPH delivery attempt.
- At the configured/shared terminal processing budget, transition candidate to `dead_letter` and complete/dead-letter the shared event coherently; candidate and event may not disagree about terminality.
- Startup recovery of stale `sending` rows must preserve the existing attempt count and requeue exactly one durable event reference without creating a new candidate.
- A `sent` or `dead_letter` candidate is terminal and cannot be resent by a replayed duplicate event.
- **Pattern reference:** `AlertCandidateService.transition()` in `call_graph/alerts.py`; `PersistenceStore.claim_event/fail_event/complete_event`; `AlertWorker._recover_stale_callgraph_delivery_claims()` and `_process_alert_event_batch()`; current immutable router claim in `_process_callgraph_alert_queued_event()`.

### Change 12 — Preserve immutable render/media semantics while upgrading the product contract

- Candidate persistence remains the only place that renders the final Telegram body/keyboard/preview/media decision.
- Persist exact rendered text, render version, keyboard JSON, source/link metadata, media state, hash, and byte size before emitting `alert_queued`.
- Router must validate and send those persisted values; it must not rebuild the product view or rerender with current code after enqueue.
- New render version must make old and new candidate formats distinguishable; do not mutate previously queued text in place.
- Preserve `TELEGRAM_TEXT_LIMIT` and `TELEGRAM_CAPTION_LIMIT` separation.
- If full critical content exceeds photo caption capacity, persist/use text-first delivery rather than silently truncating the product contract into a photo caption.
- Media send failure falls back to the full persisted text and same persisted keyboard.
- Escaping and byte measurement occur on the final MarkdownV2 text that will be sent.
- Plain-text fallback must keep CA and public URLs usable.
- **Pattern reference:** current `AlertCandidateService.persist_candidate()` immutable fields; current CALLGRAPH router hash/size validation; `TELEGRAM_TEXT_LIMIT`, `TELEGRAM_CAPTION_LIMIT`, `send_photo_with_retry()` fallback in `alerting/telegram_client.py`.

### Change 13 — Add product-safe observability without high-cardinality IDs

- Keep existing `callgraph_alert_candidate_total`, stale suppression, coalescing, and compaction counters where still semantically correct.
- Add/adjust low-cardinality counters for quality state by family, retry transition outcome, terminal dead-letter, render degradation/media fallback, and missing required component category.
- Do not label metrics with signal IDs, token addresses, caller IDs, context refs, URLs, exception strings, or message hashes.
- Logs may include bounded prefixes/opaque references where existing logging policy permits, but must not leak secrets or private keys.
- Startup stale-send recovery should expose recovered/suppressed counts without per-row metric cardinality.
- **Pattern reference:** `runtime_metrics.increment()` usage in current CALLGRAPH alert/holder/worker code; alerting forensics helpers in `alerting/forensics.py`.

### Change 14 — Add tracked regression tests that prove the full vertical slice

- Add focused tests under the repo's configured `tests` pytest testpath and commit them with the production change.
- Test all 15 policy IDs against the accepted family mapping.
- Test `CALLGRAPH_CALL_TYPE_V1` new-call vs exact revised-call classification using unrelated historical revision as a negative control.
- Test revision-aware sibling coalescing: same effective family/revision coalesces; callout vs update and different revisions do not.
- Test each of the eight product families with a fully backed fixture and assert user-facing headings/content rather than internal section names.
- Test token symbol/name + full copyable CA; assert no truncation of CA and no `v1|solana|` leak.
- Test semantic link labels, unknown venue omission, X/FxTwitter preview normalization without network I/O, and URL escaping.
- Test quality complete/partial/stale/limited with relationship, reply, position, lifecycle, and milestone negative controls.
- Test no literal placeholder `unknown`, `signal_eligible`, raw policy IDs, table names, hashes/context refs, or internal section taxonomy in ordinary card text.
- Test keyboard callbacks <=64 bytes, resolve after persistence/restart, and use CALLGRAPH callback prefixes only.
- Test configured buy/sell choice flow remains capital-blocked under `capital_execution=false` and makes zero signer/broadcaster calls.
- Test immutable queued render is byte-identical across simulated deploy/restart and router does not invoke renderer/provider/Groq.
- Test retryable exception, normal failed result, and RetryAfter all leave event/candidate retryable and preserve durable attempt count across a reconstructed worker/service instance.
- Test max durable attempts produce coherent candidate dead-letter + completed terminal event.
- Test stale `sending` recovery does not reset attempt count or create a second candidate.
- Test milestones use the shared product-view assembler rather than a second generic formatter path.
- Add regression assertions that existing non-CALLGRAPH Scope/Pump formatting/router behavior is unchanged by shared helper edits.
- **Pattern reference:** `pyproject.toml [tool.pytest.ini_options]` already includes `tests`; existing Poetry/pytest/mypy/Black/Ruff verification contract in `AGENTS.md` and `Resources-tracked/prompts/prompt_structure.md`.

### Change 15 — Remove redundant code and reconcile documentation only after runtime closure

- Remove the redundant `CallGraphSignalEvent` import and any task-created helper that becomes unreachable after the canonical assembler/state-transition consolidation.
- Remove or repurpose `AlertCandidateService.transition()` only if a different single transition authority demonstrably supersedes it; do not leave dead duplicate state-machine code.
- Remove old raw-section formatting fields/types if no live persistence/backward-compatibility reader requires them. If queued legacy candidates need them for immutable send, retain only the minimal backward-compatible read contract.
- Do not edit historical migrations. Add a new migration only if an actual durable field gap remains after using current candidate/event columns.
- Update `discrepancy_log.md`, `requirement_crosswalk.md`, or ownership matrix only when the landed implementation changes an accepted contract or closes the residual finding; do not write a PASS row before verification.
- Explicitly record owner-approved local-mode delivery as not part of this remediation if documentation would otherwise imply it must be reverted.
- **Pattern reference:** append-only decision/discrepancy style already used in `call_graph/prompts/callgraph_prompt_pack/discrepancy_log.md`; Prompt 27's current crosswalk/ledger additions.

## 8) Failure, Persistence, Restart, and Safety Semantics

- SQLite remains authoritative for CALLGRAPH candidate/context/action/retry state.
- Rendering, callback detail, retry, restart recovery, and send must not call Pump/provider/Groq/FxEmbed APIs.
- Unknown/missing source data remains unknown; never map it to zero, false, empty-success, or `complete`.
- A malformed persisted candidate render/keyboard/hash is a retryable contract failure until the bounded durable retry budget is exhausted; do not silently rerender with current code.
- A stale candidate is suppressed according to the existing `live_delivery_max_age_seconds` contract and is not resurrected by restart.
- Delivery failure must not advance the event to completed success.
- A terminal candidate (`sent`, `suppressed`, `dead_letter`) must not send again from duplicate/replayed events.
- The CALLGRAPH network owner remains the existing shared AlertWorker/router/client stack.
- Capital execution remains false and independent of whether local Telegram delivery is enabled.
- No user-facing card may expose secrets, private keys, internal hashes, provider auth, or opaque provider identity as a public label.

## 9) Runtime-Closure-First Implementation Order

Follow `.agents/skills/degenscope-policy/SKILL.md` and `call_graph/prompts/post_task_review_and_verification.md`.

1. Re-run the bounded claim-verification gate in Section 15 against current `main`.
2. Trace the current committed source from `SIGNAL_EVALUATED`/`MILESTONE_CROSSED` through product-view assembly, candidate persistence, event enqueue, shared worker/router, Telegram send, callback context, retry and restart recovery.
3. Close the canonical context/product-view/quality/revision/coalescing runtime behavior first.
4. Close the candidate/event retry state machine and remove duplicate transition authority.
5. Close renderer/link/embed/keyboard/media product behavior while preserving immutable candidate send.
6. Re-inspect the entire live runtime closure before running tests. Do not use passing unit tests to excuse a producer/consumer/lifecycle gap.
7. Add the smallest complete tracked regression suite covering the owned behavior.
8. Run focused tests, then type/format/lint/import gates, then the broader relevant suite.
9. Execute `call_graph/prompts/post_task_review_and_verification.md`; the same agent fixes every owned FAIL until the task is PASS or a genuinely external baseline blocker is evidenced.
10. Update append-only docs only after runtime and verification evidence are final.

## 10) Verification Plan

### Focused functional verification

The exact test filenames may be selected by the agent, but they must be git-tracked under `tests/` and cover every acceptance row in Change 14. Use Poetry for execution.

Minimum behavior selectors:

- policy-family mapping and exact-source revision classification;
- effective-family/revision sibling coalescing;
- canonical product-view assembly for signal + milestone;
- all eight family render goldens;
- symbol/name/full-CA copyability and product-safe copy;
- public/social/source/Dex/venue link validation and X preview behavior;
- family-required quality coverage;
- keyboard callback/preset/capital-block behavior;
- immutable candidate send and caption/text fallback;
- durable retry/RetryAfter/dead-letter/restart recovery;
- non-CALLGRAPH Scope/Pump regression.

### Static/source gates

Run the repository's current required Poetry commands for:

- focused pytest selectors;
- strict mypy over the production source;
- Black check/format contract;
- Ruff check;
- import smoke for edited production modules;
- diff hygiene / whitespace checks required by `AGENTS.md`.

If the full repository pytest collection is blocked by unrelated baseline imports, document the exact pre-existing blockers and still run every directly affected tracked test module plus the nearest shared alert/router/Telegram suites. A baseline blocker is not permission to omit task-owned tests.

### No-network/no-capital assertions

Focused tests must prove:

- zero Pump/provider/Groq/FxEmbed client calls from product-view render/send/retry/context paths;
- zero signer, transaction builder, broadcaster, ordinary `manual_buy`/`manual_sell` callback, or capital executor calls from CALLGRAPH while capital execution is false;
- one shared Telegram network owner only.

## 11) Acceptance Evidence Contract

Task completion must provide concrete evidence for:

- **Runtime closure:** exact producer → canonical product view → candidate → shared event → worker/router/client → sent/retry/DLQ path, including restart.
- **Presentation:** rendered examples/golden assertions for all eight product families showing the Section 6 hierarchy and no internal taxonomy leakage.
- **Copyability:** full CA preserved and inline-code-safe.
- **Data quality:** negative fixtures prove missing relationship/reply/position/milestone evidence cannot result in a false `complete` label.
- **Revision integrity:** unrelated historical revision cannot produce `Callout Update`.
- **Coalescing:** only same effective family/revision collapses.
- **Retry integrity:** durable attempt budget survives service/worker reconstruction; candidate and event terminal states agree.
- **Immutable send:** router sends persisted render without rerender/provider/AI refresh.
- **Safety:** callbacks stay owner-bound and capital-disabled; zero capital calls.
- **Regression:** shared Scope/Pump alert formatter/router behavior remains unchanged unless an explicitly shared helper bug fix is proven and tested.
- **Cleanup:** no duplicate CALLGRAPH transition path or task-created dead import/helper remains.
- **Tracked verification:** new/updated focused test files are present in the commit, not merely local output.

Do not claim PASS using only a discrepancy-log statement or local command transcript. The final diff and tracked tests must support the claim.

## 12) Deliverables

1. Production code closing `CG-TG-PV-01` through `CG-TG-PV-11` except the explicitly excluded local-mode concern.
2. One canonical CALLGRAPH Telegram product-view contract serving signals and milestones.
3. DegenScope house-style family renderer with validated semantic links, copyable CA, deliberate preview behavior, and safe CALLGRAPH keyboard.
4. Durable restart-safe retry/DLQ lifecycle with one candidate transition authority.
5. Git-tracked focused regression tests under the repository's pytest testpath.
6. Necessary append-only CALLGRAPH discrepancy/crosswalk/ownership updates only after verification.
7. Completion report from the mandatory post-task review with exact commands/results and any genuine external blockers.

## 13) Requirement Traceability

| Finding | Primary Change(s) | Primary production seams | Acceptance proof |
| --- | --- | --- | --- |
| `CG-TG-PV-01` durable retry/DLQ | 11, 12, 14 | `worker.py`, `alert_router.py`, `alerts.py`, `store.py` | restart retry + RetryAfter + terminal DLQ tests |
| `CG-TG-PV-02` false-green quality | 1, 2, 3, 14 | `holder_context.py`, `features.py`, `alert_pipeline.py` | required-component negative fixtures |
| `CG-TG-PV-03` internal headings | 4, 14 | `alerts.py`, shared formatter helpers | eight family golden outputs |
| `CG-TG-PV-04` identity/links | 1, 5, 6, 14 | `alert_pipeline.py`, `holder_context.py`, `message_formatter.py`, `tweet_embed.py`, `venue_links.py` | symbol/name/full CA + link/embed tests |
| `CG-TG-PV-05` keyboard | 7, 14 | `alerts.py`, `operator.py`, `venue_links.py` | callback/preset/link tests |
| `CG-TG-PV-06` misleading semantic shaping | 1, 4, 14 | `alert_pipeline.py`, `alerts.py` | family-specific content assertions |
| `CG-TG-PV-07` revision classification | 8, 14 | `alert_pipeline.py`, `callgraph_calls` | unrelated-revision negative control |
| `CG-TG-PV-08` coalescing boundary | 9, 14 | `alert_pipeline.py` | callout/update/revision grouping tests |
| `CG-TG-PV-09` milestone parallel path | 1, 10, 14 | `runtime.py`, canonical assembler | shared-assembler milestone test |
| `CG-TG-PV-10` untracked verification | 14 | `tests/`, `pyproject.toml` | committed focused test diff + results |
| `CG-TG-PV-11` redundant code | 11, 15 | `alerts.py`, `alert_router.py`, `alert_pipeline.py` | source/diff cleanup review |

## 14) Mandatory Post-Task Review

After implementation and focused verification, execute the complete review contract in:

`call_graph/prompts/post_task_review_and_verification.md`

The same coding agent owns remediation of every Prompt-28 defect found by that review. Do not hand a known owned failure to a later agent merely because the first implementation pass is finished.

A final PASS requires all of the following simultaneously:

- production runtime closure is complete;
- the full CALLGRAPH Telegram product contract is represented by tracked code/tests;
- no parallel Telegram/context/state-machine path exists;
- retry/DLQ survives restart;
- all eight families render product-safe cards;
- family-required missing data cannot false-green;
- CALLGRAPH callbacks remain capital-safe;
- no non-CALLGRAPH alert regression is introduced;
- cleanup is complete;
- owner-approved local-mode delivery remains untouched unless separately instructed.

## 15) Mandatory Claim Verification Gate — Execute Before Writing Any Code

This is a bounded verification gate, **not a new investigation**. Re-open current `main` and confirm the exact symbols/relationships below before the first production edit:

1. `SignalToAlertConverter.process_signal`, `_policy_to_family`, `_has_durable_call_revision`, `_canonicalize_view`, `_build_alert_view` still exist and retain the post-Prompt-27 behavior described above.
2. `CallGraphTokenContext` still contains holders/calls/relationships/milestones/market/exits and its `availability` map still lacks the family-complete component coverage identified in `CG-TG-PV-02`.
3. Migration `004_callgraph_v1.sql` still exposes persisted token symbol/name/social links, comments, reward observations, inventory events, market, milestones, and relationships. Use the live schema/migrations as authority if later additive migrations extend them.
4. `CallGraphAlertRenderer.render()` still renders section keys generically and `persist_candidate()` still owns immutable rendered text/keyboard/hash persistence.
5. Candidate keyboard still uses CALLGRAPH callbacks but lacks the full semantic DegenScope link/action layout.
6. `_process_callgraph_alert_queued_event()` still sends the persisted immutable render and accepts `queued`/`retry_wait`.
7. `AlertWorker._process_alert_event_batch()` still uses process-local retry accounting for shared terminal retries and `_recover_stale_callgraph_delivery_claims()` still exists.
8. `AlertCandidateService.transition()` still overlaps candidate state transitions performed directly by the router/worker.
9. `_handle_milestone_alert_stage()` still has its own product-view construction path.
10. `build_callgraph_callback()`, six `CallbackKind` forms, `ContextReferenceStore`, and `CallGraphActionService` remain the canonical CALLGRAPH action boundary.
11. `message_formatter.py`, `operator_format.py`, `venue_links.py`, and `tweet_embed.py` still provide the shared formatting/link/venue/embed helpers named in this prompt.
12. `pyproject.toml` still includes `tests` in pytest testpaths and current `main` still lacks tracked focused tests for the Prompt-27 implementation behaviors this task now owns.
13. Confirm the shared architecture still has no standalone CALLGRAPH Bot/Telegram worker/limiter.
14. Confirm `config/callgraph/local-mode-a.yaml` current delivery-enabled posture is present; treat it as owner-approved and **do not revert it** as part of this task.

If these claims match current source, proceed directly with Changes 1–15. Do not recompute the original audit or reopen settled architecture decisions.

If a claim has materially changed because another commit landed first, stop only the affected implementation slice, record the exact current-source discrepancy, and reconcile it through the existing append-only discrepancy/ownership process. Current live source outranks stale prompt wording. Do not silently invent replacement modules, APIs, tables, or ownership.