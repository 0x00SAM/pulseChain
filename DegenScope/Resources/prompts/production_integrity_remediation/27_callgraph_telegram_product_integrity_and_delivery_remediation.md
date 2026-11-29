# TASK TITLE: CALLGRAPH Telegram Product Integrity & Delivery Remediation — Canonical Context, House-Style Cards, Freshness, Retry, and Durable Rendering

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_27`
- **Task Type:** `prompt_pack_child`
- **Priority:** P0
- **Target branch:** `main`
- **Audit basis:** repository `main` at `dee26e5d06486ace66c2619d844146290757bf04`. That commit changed agent/documentation policy only and explicitly did not change production runtime behavior, so the runtime findings established against its parent remain applicable unless current-source claim verification proves otherwise.
- **Primary authority:** `AGENTS.md`, `.cursor/rules/project-rules-and-memories.md`, `Resources-tracked/prompts/prompt_structure.md`, `call_graph/CALLGRAPH_TECHNICAL_DESIGN.md`, `call_graph/CALLGRAPH_RESEARCH_SPEC.md`, `call_graph/callgraph_audit_report.md`, `call_graph/prompts/callgraph_remediation_execution_handoff.md`, `call_graph/prompts/callgraph_prompt_pack/required_change_ownership_matrix.md`, and the live production source named below.
- **Historical audit context:** `call_graph/prompts/remediation_audit/02_telegram_alert_router_audit.md` remains useful historical evidence, but its claim that the baseline router has no CALLGRAPH route is stale on current `main`. Current `main` already routes `CALLGRAPH_ALERT` through the shared `AlertWorker` and `alert_router.py`; preserve that architectural correction.
- **Binding accepted remediation rows:** `CG-REM-04`, `CG-REM-07`, `CG-REM-08`, and the alert/callback-facing parts of `CG-REM-09`, together with `CG-OWN-088` through `CG-OWN-101`, `CG-OWN-103` through `CG-OWN-110`, `CG-OWN-124`, `CG-OWN-135`, `CG-OWN-137`, `CG-OWN-138`, and `CG-OWN-140` where they intersect this task.
- **Finding coverage:** `CG-TG-01` through `CG-TG-16` in the Investigation Findings Matrix below.
- **Owner intent / done-when:** CALLGRAPH alerts are assembled from the canonical cutoff-safe CALLGRAPH context already persisted by the subsystem, rendered in the established DegenScope Telegram house style, mapped to the correct eight product families, freshness-safe during restart/recovery, immutable across enqueue-to-send/restart, retried and dead-lettered coherently through the shared alert stack, and no longer expose internal state names or fill non-applicable sections with `unknown`. Genuine unavailable data remains explicit and honest, while existing persisted holder/market/relationship/economics data is actually surfaced where relevant.
- **Capital boundary:** `callgraph.kill_switches.capital_execution` remains hard-disabled. This task must not enable signing, transaction construction for dispatch, broadcasting, automatic capital execution, or any fallback to a global/first private key.
- **Allowed production change:** `src/degenscope_v2/call_graph/alert_pipeline.py`, `alerts.py`, `runtime.py`, `operator.py` only where the task contract requires it; `src/degenscope_v2/alerting/alert_router.py`, `worker.py`, `message_formatter.py`, `venue_links.py`, and `telegram_client.py` only to extend/reuse the shared alert contract without regressing existing families; `src/degenscope_v2/core/config.py` and `config/config.yaml` for a typed live-delivery freshness policy; `src/degenscope_v2/persistence/migrations/` only if a verified durable-field gap cannot be represented by the current candidate/context schema; `src/degenscope_v2/telegram/callback_handlers.py` only if current CALLGRAPH callback integration still requires a narrow correctness fix; focused tests only after runtime closure; CALLGRAPH ownership/crosswalk/discrepancy documents only when live evidence requires a contract reconciliation.
- **Conditional adjacent production change:** `holder_context.py`, `features.py`, relationship/inventory/shadow producers, or their repository readers may be changed only when the implementation trace proves a required fact is genuinely not being persisted/read correctly upstream. Do not rewrite working collectors merely because the current Telegram card omitted their data.
- **Out of scope:** a second Telegram Bot/client/limiter/worker/queue; Telegram-time Pump/provider/Groq enrichment; a second CALLGRAPH context assembler; broad ingestion rewrites without a proven producer defect; changing existing Scope/Pump product semantics for cosmetic consistency; changing research thresholds to make alerts look populated; enabling capital execution; replaying historical suppressed alerts into the live trader channel.

## 2) Objective and Business Context

The production symptom that triggered this remediation is a sharp mismatch between established pre-CALLGRAPH DegenScope alerts and CALLGRAPH cards delivered immediately afterward. Existing Scope/Pump alerts present a concise product header, token identity, CA, lifecycle/market state, useful public links, evidence, and the established manual-trading keyboard. The observed CALLGRAPH cards instead present opaque token/caller identifiers, `signal_eligible`, internal section names, repeated `unknown` values for economics/holders/relationships/shadow/actions, and `Data quality: complete` despite those missing sections. Multiple atomic CALLGRAPH signals can also arrive as near-identical generic cards.

The completed audit traced this behavior through current production code. The dominant immediate failure is not proof that every CALLGRAPH collector is broken. `holder_context.py`, `features.py`, runtime holder/profile/relationship/market wiring, and the durable projections already expose substantially richer cutoff-safe facts. The alert bridge builds only a skeletal two-section view and the renderer then mechanically fills every absent universal section with `unknown`. The remediation therefore starts at the committed signal/milestone → canonical product view → candidate → persisted render → shared AlertWorker/router/client path, and changes upstream producers only when a concrete required fact is demonstrably absent at its source.

This is a production-integrity task, not a presentation-only cleanup. The same audit found wrong policy-family mappings, incorrect timestamp labeling, a stale-recovery live-delivery hazard, a true 3600-second cap bug, callback-reference drift, persisted-render drift, a media-caption boundary gap, and a retry/dead-letter synchronization defect between the CALLGRAPH candidate ledger and the shared alert event consumer. All of those issues are owned by this task because leaving any one of them unresolved keeps the live vertical slice incorrect.

The findings below are settled implementation premises, not hypotheses for the coding agent to rediscover from scratch. The mandatory claim-verification gate at the end exists only to confirm that `main` still matches the named seams and that no intervening commit invalidated an implementation anchor. If a named claim still matches current source, implement the specified behavior rather than repeating the prior audit.

## 3) Authority, Current-State Boundary, and Positive Baselines

### 3.1 Preserve these already-correct architectural decisions

- `CALLGRAPH_ALERT` is already a known shared alert trigger and is handled by the existing `AlertWorker`/`alert_router.py` path. Do not restore or recreate `CallGraphAlertDeliveryWorker` network ownership.
- `AlertCandidateService` already persists durable CALLGRAPH candidate state and emits a bounded ordinary `alert_queued` event containing a candidate reference when delivery is eligible.
- `CallGraphRuntime` already uses the shared delivery owner rather than starting a CALLGRAPH-specific Bot/limiter/poller.
- `HolderProfileAcquirer.assemble_token_context()` is the canonical cutoff-safe SQLite-only CALLGRAPH token-context authority and already serves lookup/context use cases.
- `FeatureEngine` already has versioned, cutoff-safe deterministic feature snapshots with explicit missing/unsupported semantics.
- `CallGraphActionService`, `ContextReferenceStore`, `build_callgraph_callback()`, and the shared Telegram callback dispatcher/ACK machinery already define the CALLGRAPH callback and no-capital action boundary.
- Existing Scope/Pump Telegram formatters and keyboards demonstrate the DegenScope house style and shared Markdown/URL/venue/manual-trading behavior. Reuse those conventions; do not clone them into another competing formatter stack.

### 3.2 Current implementation gaps this task owns

- The signal/milestone alert view is not assembled from the canonical context that upstream code already persists.
- The renderer is a universal internal report renderer, not a family-aware trader-facing formatter.
- Candidate freshness is based on current candidate creation rather than the age of the original persisted source fact, allowing restart/recovery work to look fresh.
- The CALLGRAPH candidate state machine and shared alert-event retry state can diverge and strand `retry_wait` rows.
- The router rerenders queued candidates instead of delivering the immutable persisted render.
- Callback construction is inconsistent: some buttons bypass the canonical CALLGRAPH callback builder and renderer-side hashing can create a reference that was never persisted.
- Message/media bounds are not handled according to the accepted text-versus-caption contract.

## 4) Investigation Findings Matrix

| ID | Severity | Repo-verified finding | Evidence / implementation seam | Required production implication |
| --- | --- | --- | --- | --- |
| `CG-TG-01` | P0 | `SignalToAlertConverter._build_alert_view()` creates a skeletal view containing primarily identity plus evidence-count/priority data. | `src/degenscope_v2/call_graph/alert_pipeline.py` | Replace skeletal assembly with one cutoff-safe product-view assembly path backed by existing durable authorities. |
| `CG-TG-02` | P0 | `CallGraphAlertRenderer` loops a fixed universal `CARD_SECTION_ORDER` and inserts literal `unknown` when a section is absent. | `src/degenscope_v2/call_graph/alerts.py` | Stop rendering non-applicable universal sections; family views must render only relevant facts and explicit meaningful availability states. |
| `CG-TG-03` | P0 | Canonical holder/profile/call/market/milestone/exit context already exists in `CallGraphTokenContext`; runtime already feeds holder, relationship, market, feature, and milestone lanes. | `holder_context.py`, `runtime.py`, `features.py` | Read and present existing durable context before changing upstream acquisition. A Telegram omission is not evidence that the source collector failed. |
| `CG-TG-04` | P0 | Alert `data_quality` is currently `complete` whenever `signal.contradictions` is empty, even when holder/economics/relationship/shadow sections are absent. | `alert_pipeline.py` | Derive quality from exact family-required component availability, signal unknowns/contradictions, feature missingness, and context freshness; a materially incomplete card cannot claim complete. |
| `CG-TG-05` | P0 | User-facing cards expose `signal_eligible`, `Quality Latency`, `Persisted CALLGRAPH evidence`, opaque internal identifiers, and internal section taxonomy. | `alerts.py` renderer plus observed live output | Restore trader-facing product copy and established DegenScope hierarchy; internal enums/IDs remain durable provenance, not ordinary Telegram text. |
| `CG-TG-06` | P0 | Current `_policy_to_family()` disagrees with the accepted 15-policy → eight-family mapping for at least caller alpha and data-quality abstain, and call-type updates are not revision-aware. | `alert_pipeline.py`; `callgraph_audit_report.md` `CG-REM-04` | Implement the exact accepted mapping and revision-sensitive `callout_updates` rule with one exhaustive regression contract. |
| `CG-TG-07` | P0 | `received_at` in the alert view is populated from `signal.evaluated_at`, so the label is semantically false. | `alert_pipeline.py` | Preserve and label source/provider time, local receive/availability time, and as-of/evaluation cutoff distinctly; never substitute evaluation time for receipt. |
| `CG-TG-08` | P0 | Runtime recovery can rebuild alert consumer work from older durable signals; the converter creates a candidate using current wall time and there is no live-delivery age gate tied to the original source availability. | `runtime.py`, `alert_pipeline.py`, `alerts.py` | Historical/recovered evidence remains durable/researchable but cannot automatically flood the live trader channel after its bounded delivery-age window. |
| `CG-TG-09` | P0 | CALLGRAPH router accepts only `queued`, sets failures to `retry_wait`, while shared `AlertWorker` retries on raised exceptions and completes events after any normal router return. A normal `success=False` return is completed, and an exception retry re-enters with candidate `retry_wait`, which the router skips. | `alert_router.py::_process_callgraph_alert_queued_event`, `worker.py::AlertWorker._process_alert_event_batch` | Synchronize candidate retry/dead-letter state with the shared alert event lifecycle. Retryable candidates must actually retry and terminal DLQ must be durable in both views. |
| `CG-TG-10` | P0 | Candidate persistence stores render version, typed view, rendered text, keyboard, hash, and size, but delivery reloads the view and reruns the current renderer. | `alerts.py::persist_candidate`, `alert_router.py::_process_callgraph_alert_queued_event` | Queued delivery must use the exact persisted validated render/keyboard/version so restart or deploy cannot silently change an already-queued message. |
| `CG-TG-11` | P0 | The renderer uses the text-message size budget, and the router can pass the same full message as a photo caption. | `alerts.py`, `alert_router.py`, accepted `CG-REM-08` media contract | Enforce separate text and photo-caption bounds and deterministic shared text fallback without losing critical content or keyboard actions. |
| `CG-TG-12` | P0 | `AlertCandidateService.evaluate_candidate()` uses `dedupe_window_seconds` as the time window for `max_messages_per_hour` and family `max_per_hour`. The configured dedupe window is currently 900 seconds. | `alerts.py`, `core/config.py`, `config/config.yaml` | Keep dedupe on its configured window, but enforce hourly caps over a real rolling 3600-second window. |
| `CG-TG-13` | P0 | The persisted keyboard manually concatenates several `cg:` callback strings, while `operator.py` already defines the only six callback kinds and a canonical 64-byte builder. `_context_callback()` can also hash an overlong context ref without persisting the alias. | `alerts.py`, `operator.py` | Create/persist one callback-safe context/action reference before render and use `build_callgraph_callback()` for all six CALLGRAPH forms; renderer must never invent an alias. |
| `CG-TG-14` | P0 | Runtime milestone delivery constructs another minimal generic `CallGraphAlertViewModel` independently of signal view assembly. | `runtime.py::_handle_milestone_alert_stage` | Milestones must go through the same canonical family-aware product-view assembly and candidate contract as the other seven families. |
| `CG-TG-15` | P1 | One feature snapshot can produce multiple eligible atomic signal rows and current conversion creates one candidate per signal source, which can yield multiple near-identical generic Telegram cards. | `runtime.py::_handle_signal_stage`, `alert_pipeline.py`, candidate dedupe identity | Coalesce only same-family signals that describe the same committed subject/snapshot/cutoff/revision into one product candidate while retaining every atomic signal as provenance. Never collapse distinct families, call revisions, or milestone thresholds merely to reduce volume. |
| `CG-TG-16` | P0 | The old Phase-2 audit’s “no CALLGRAPH route / standalone worker” description is no longer true, but its product-surface requirements remain unfulfilled. | current `alert_router.py`/`worker.py` versus `remediation_audit/02_telegram_alert_router_audit.md` | Preserve the shared route and implement the missing product/data/retry contracts. Do not regress by reintroducing parallel outbound infrastructure. |

## 5) Accepted Policy-to-Product Family Contract

The following mapping is binding and must be represented by one canonical mapping function/table in production code, with no stale aliases silently taking precedence:

| Atomic policy | Product family | Additional rule |
| --- | --- | --- |
| `CALLGRAPH_CALLER_ALPHA_V1` | `callouts` | Publisher-history context belongs on a Callout product card, not position-change by default. |
| `CALLGRAPH_REWARD_ALPHA_DIVERGENCE_V1` | `callouts` | Preserve reward versus outcome semantics; do not imply causality. |
| `CALLGRAPH_INVENTORY_BACKED_CONVICTION_V1` | `caller_entries_exits` | Requires durable inventory/position evidence to render the position-specific content. |
| `CALLGRAPH_CALL_TYPE_V1` | `callouts` or `callout_updates` | Use `callout_updates` only when durable call revision/update evidence proves the source is an update. |
| `CALLGRAPH_FIRST_CALLER_V1` | `callouts` | Trader-facing label is early publisher activity/new callout context. |
| `CALLGRAPH_INDEPENDENT_CONVERGENCE_V1` | `convergence` | Render independence/convergence evidence, not a generic call card. |
| `CALLGRAPH_CALLER_EXIT_RISK_V1` | `caller_entries_exits` | Render cutoff-safe position reduction/exit evidence. |
| `CALLGRAPH_COMMENT_ACCELERATION_V1` | `replies` | Render parent/reply/conversation context from persisted evidence. |
| `CALLGRAPH_AI_EVIDENCE_CONTEXT_V1` | `callouts` | AI content is supplemental grounded context only; no render-time model call. |
| `CALLGRAPH_OG_SIBLING_MIGRATION_V1` | `narrative_relationships` | Render token-family/migration relationship evidence. |
| `CALLGRAPH_NARRATIVE_TRANSFER_V1` | `narrative_relationships` | Render persisted narrative relationship evidence conservatively. |
| `CALLGRAPH_COORDINATION_CONTEXT_V1` | `convergence` | Descriptive shared-activity context must not be presented as proven coordination unless deterministic evidence says so. |
| `CALLGRAPH_REWARD_FARMING_CONTEXT_V1` | `callouts` | Reward context remains separate from fee and performance claims. |
| `CALLGRAPH_EXECUTION_DELAY_RISK_V1` | `lifecycle` | Present timing/market coverage as lifecycle context, not a milestone. |
| `CALLGRAPH_DATA_QUALITY_ABSTAIN_V1` | `lifecycle` | Candidate only when the policy itself is observationally eligible; never route this policy to `milestones`. |

Exactly eight product families remain supported: `callouts`, `callout_updates`, `replies`, `caller_entries_exits`, `convergence`, `narrative_relationships`, `lifecycle`, and `milestones`. Do not add a ninth family to solve a rendering problem.

## 6) Codebase Anchors — Verify Symbols, Then Implement

- `src/degenscope_v2/call_graph/alert_pipeline.py` — `SignalToAlertConverter.process_signal`, `_policy_to_family`, `_build_alert_view`, cutoff-safe caller/token reads.
- `src/degenscope_v2/call_graph/alerts.py` — `CallGraphAlertViewModel`, `CallGraphAlertRenderer`, `AlertCandidateService`, candidate evaluation/persistence/transitions, render/keyboard persistence.
- `src/degenscope_v2/call_graph/holder_context.py` — `CallGraphTokenContext`, `HolderProfileAcquirer.assemble_token_context`, holder/profile/call/market/milestone/exit availability and source IDs.
- `src/degenscope_v2/call_graph/features.py` — `FeatureEngine.get_snapshot`, versioned `FeatureSnapshot`/`FeatureValue`, explicit missing/unsupported semantics.
- `src/degenscope_v2/call_graph/runtime.py` — signal and milestone consumers, runtime recovery/backfill, shared delivery ownership, holder/relationship/market/feature producers.
- `src/degenscope_v2/call_graph/operator.py` — `ContextReference`, `ContextReferenceStore`, `build_callgraph_callback`, `parse_callgraph_callback`, `CallGraphLookupService`, `CallGraphActionService`, exact six callback kinds, no-capital action states.
- `src/degenscope_v2/alerting/message_formatter.py` — established MarkdownV2 escaping, canonical token identity block, product labels, market formatting, Scope/Pump house-style composition, shared callback-size primitive, and existing keyboard composition conventions.
- `src/degenscope_v2/alerting/alert_router.py` — early `CALLGRAPH_ALERT` branch and `_process_callgraph_alert_queued_event`; exact-destination send seam.
- `src/degenscope_v2/alerting/worker.py` — `AlertWorker`, shared event claim/fail/complete/retry/dead-letter lifecycle and trigger registry.
- `src/degenscope_v2/alerting/telegram_client.py` — the only Telegram send/retry/media transport helper path.
- `src/degenscope_v2/alerting/venue_links.py` — centralized evidence-resolved venue URL behavior.
- `src/degenscope_v2/telegram/callback_handlers.py` and `telegram/callback_ack.py` — canonical callback dispatcher, ACK, response delivery, and existing manual-trading UX/config behavior.
- `src/degenscope_v2/scopedex/candidate_lifecycle.py` — existing stale/insufficient-evidence suppression and capability-state pattern; use as the semantic pattern for “historical evidence remains durable but is not live-delivery eligible.”
- `src/degenscope_v2/core/config.py` — `CallGraphTelegramConfig`, exact eight family objects, strict typed config/validation.
- `config/config.yaml` — tracked quiet-soak defaults, configured CALLGRAPH family caps/dedupe, shared Telegram destinations, and manual-trading presets. Do not turn delivery on merely to make tests green.
- `src/degenscope_v2/persistence/migrations/015_callgraph_telegram_candidates.sql`, `027_callgraph_candidate_runtime_fields.sql`, and `030_callgraph_candidate_product_view.sql` — existing candidate durability evolution. Never edit these historical migrations.
- `call_graph/prompts/post_task_review_and_verification.md` — mandatory post-implementation repair loop for this task.

## 7) Scope Contract

### In Scope

1. Canonical cutoff-safe product-view assembly for signal and milestone alerts, including reuse of holder context and other durable typed readers.
2. Correct family mapping and revision-sensitive callout/update distinction.
3. Trader-facing house-style CALLGRAPH formatting with family-specific content and honest omission/availability behavior.
4. Correct token/publisher/source/timestamp/market/position/holder/relationship/quality/shadow/action data presentation when that evidence exists at cutoff.
5. Honest data-quality derivation and explicit stale/partial/unavailable/contradictory semantics.
6. One typed live-delivery freshness policy that prevents historical recovery work from being sent as fresh live alerts.
7. Same-family deterministic signal aggregation/coalescing without losing atomic provenance.
8. Correct dedupe versus true hourly-cap semantics.
9. Immutable candidate render/keyboard delivery across restart/deploy.
10. Shared AlertWorker/router candidate retry, RetryAfter, dead-letter, and attempt synchronization.
11. Canonical callback-safe context/action references and the accepted CALLGRAPH keyboard surface.
12. MarkdownV2, URL, link-preview, message-size, media-caption, and text-fallback correctness.
13. Low-cardinality observability for suppression, render validity, candidate transitions, retries/dead-letter, and data-coverage outcomes.
14. Focused regression coverage and mandatory repository source-quality gates after runtime closure.

### Out of Scope / Non-Goals

- No new provider route, Pump API client, TwitterFetcher client, Groq call, RPC client, SQLite owner, Telegram Bot, rate limiter, or alert polling worker.
- No provider or Groq refresh during Telegram render, send, retry, callback detail, or restart reconstruction.
- No new token-context query dialect that competes with `holder_context.py`.
- No conversion of unknown/missing facts into zero, false, safe, complete, or eligible values.
- No change to established Scope/Pump Telegram product behavior except a genuinely shared bug required to make the CALLGRAPH branch correct; such a shared change must have regression proof for existing families.
- No historical replay-to-Telegram feature. Recovery is for durable continuity; stale historical evidence must remain suppressed from live send unless a future explicitly authorized replay feature owns that behavior.
- No capital execution enablement, no signing/broadcast reachability, and no change to per-user key ownership.

## 8) Interfaces, Data Contracts, and Lifecycle Contract

### 8.1 Alert assembly inputs

The alert path consumes only already-committed CALLGRAPH facts available at or before the source/evaluation cutoff. Signal alerts begin from a committed `CallGraphSignalEvent`; milestone alerts begin from a committed `MILESTONE_CROSSED` stage event and its persisted milestone observation. The assembler may use the signal’s `feature_snapshot_id`, subject identity, evidence/source IDs, and canonical token/caller relationships to resolve typed persisted context.

The canonical token context input is `HolderProfileAcquirer.assemble_token_context(mint, cutoff)`. Where a deterministic feature value is needed, use the versioned feature snapshot/read API rather than dumping raw database rows into a Telegram view. Where a source fact is unavailable, preserve that availability state; do not trigger a provider/model request to fill the card.

### 8.2 Product-view output

The candidate must persist one bounded typed, versioned product view that carries semantic fields rather than an open-ended internal section dump. It must be capable of representing, when applicable: canonical token address and token display identity; product family and label; publisher public display identity; validated source/public links; source/provider occurrence time; local receipt/availability time; as-of cutoff; latest cutoff-safe market/lifecycle state; publisher position/economics with provider-versus-reconstructed provenance; holder summaries and bounded top-holder context; relationship/convergence/narrative facts; quality/freshness/latency; shadow state; and action availability.

A family does not render fields merely because another family can populate them. Required identity/timing/quality truth is common; family-specific enrichment is conditional. Unsupported or non-applicable sections are omitted. A required-but-unavailable fact contributes to data-quality state and a concise operator-facing availability note.

### 8.3 Candidate and render durability

The candidate row remains the CALLGRAPH domain audit ledger, not a second transport queue. The ordinary `alert_queued` event remains the shared transport work item. Candidate persistence must retain the exact typed product view, render version, rendered message text, keyboard payload, source/provenance IDs, hash, byte size, destination, evaluation/source timing, and suppression/delivery state required for restart-safe delivery.

Use the existing candidate schema where it can faithfully represent the contract. If a required durable field cannot be represented unambiguously, add only the next free additive migration after rechecking the migration directory at implementation time. Do not edit migrations 015, 027, or 030 in place.

### 8.4 Delivery lifecycle

Candidate evaluation happens before network enqueue. A live-eligible candidate becomes queued and emits exactly one ordinary `CALLGRAPH_ALERT` event containing a bounded durable reference. The shared `AlertWorker` claims that event. The CALLGRAPH router loads exactly that candidate/destination, validates a sendable candidate state, claims one real send attempt, sends through the shared Telegram client helpers, and synchronizes success, retry wait, or terminal dead-letter state back to the candidate ledger.

Restart/recovery may recreate missing durable stage work and candidate evidence, but live-delivery freshness is evaluated from the original persisted source availability, never from recovery time or newly-created candidate time.

### 8.5 Safety lifecycle

Callback references identify persisted context/actions only. Pump publisher identity, Telegram operator identity, and blockchain wallet evidence remain separate. The current webhook ACL and authenticated Telegram `user_id` continue to own manual action state. Capital execution remains false and must terminate action flows in the existing blocked/preview/shadow states without reaching signer/broadcaster/manual execution helpers.

## 9) Required Changes and Pattern References

### Change 1 — Replace skeletal signal/milestone view construction with one canonical cutoff-safe product-view assembly path

- Remove the current behavior where `_build_alert_view()` populates only identity and evidence-count/priority sections while leaving all other renderer sections absent.
- Inject or otherwise reuse the runtime-owned canonical holder-context assembler rather than constructing a second holder-context reader with independent defaults. The same configured top-N and profile limits used elsewhere must apply to alerts.
- Resolve token metadata, public publisher identity, call/source context, market/lifecycle state, inventory/economics, holder context, relationships, deterministic feature state, and shadow/action availability only through existing persisted readers/projections that are valid at the alert cutoff.
- Keep provider-reported inventory/value separate from reconstructed inventory/cost basis and preserve its provenance in the view.
- Source links must come only from persisted validated HTTP(S) references already known to the system. Absence means omission/availability state, never an invented URL.
- Use one assembly path for both signal-driven candidates and `milestones`; `runtime.py::_handle_milestone_alert_stage` must stop owning a second skeletal presentation model.
- If a required fact is truly absent because an upstream producer failed to persist it, follow that producer to its existing lifecycle and repair it in the smallest complete way. Do not replace a functioning producer because the old view failed to join it.
- **Pattern reference:** `src/degenscope_v2/call_graph/holder_context.py::HolderProfileAcquirer.assemble_token_context` and `CallGraphTokenContext` are the canonical SQLite-only as-of composition authority; `src/degenscope_v2/call_graph/features.py::FeatureEngine.get_snapshot` and `FeatureSnapshot` are the typed deterministic feature/read pattern; `src/degenscope_v2/call_graph/runtime.py::_handle_holder_context`, `_handle_relationships`, `_handle_features`, and `_handle_market_milestones` demonstrate the existing producers that must be consumed rather than duplicated.

### Change 2 — Replace the universal internal-section renderer with family-aware DegenScope house-style cards

- Retire the user-facing behavior that iterates `CARD_SECTION_ORDER` and prints `unknown` for every missing section.
- Preserve a typed CALLGRAPH renderer if useful, but make it a product renderer: it must consume semantic typed fields and render only relevant family content.
- Use the accepted product-safe family labels: New Callout, Callout Update, Reply Activity, Publisher Position Change, Independent Convergence, Token / Narrative Relationship, Token Lifecycle, and Milestone.
- The card hierarchy must follow the established DegenScope operator grammar: product header; token symbol/name and full copyable CA; public publisher identity when available; validated Callout/source link when available; source occurrence/local receipt/as-of timing; compact market/lifecycle state; then only the family-relevant position/holders/context/quality/shadow/action content.
- Do not expose `CALLGRAPH`, `signal_eligible`, `quality_latency`, raw policy IDs, raw table/source hashes, context refs, internal state enum names, or opaque caller/provider IDs as ordinary explanatory copy. Opaque IDs may remain in durable provenance and callbacks.
- Unknown/non-applicable content must not create decorative empty headings. A required unavailable component may appear as one concise product-safe availability line under Data Quality & Timing.
- Reuse the existing Markdown, identity, market, product-label, link, punctuation, and venue helpers instead of reimplementing Telegram formatting conventions in `call_graph/alerts.py`.
- **Pattern reference:** `src/degenscope_v2/alerting/message_formatter.py::format_scope_alert_message`, `format_alert_view_identity_block`, `_format_scope_identity_block`, `_scope_alert_header`, market-stat helpers, MarkdownV2 escaping helpers, and operator-safe label helpers establish the current house style; existing Pump/Scope formatters show the “omit when not useful” behavior that CALLGRAPH must inherit.

### Change 3 — Make token, publisher, source, and timing semantics truthful

- The Telegram `Received` field must never be populated from `signal.evaluated_at`.
- Preserve distinct semantics for source/provider occurrence time, local receipt/availability time, signal/product as-of cutoff, candidate evaluation time, and actual Telegram sent time.
- For a call-backed card, use the persisted call/provider timestamps that actually represent the call and local knowledge time. For token-level aggregated signals, present only timing labels that the contributing persisted facts can support unambiguously.
- Use the canonical token address as CA and the best persisted public publisher handle/display identity when available. Do not present an opaque provider account ID as if it were a public username.
- Use current persisted token metadata to populate symbol/name when it exists at cutoff; fall back to a clean canonical address identity without fabricating metadata.
- **Pattern reference:** `src/degenscope_v2/call_graph/holder_context.py::assemble_token_context` enforces cutoff-safe reads; `src/degenscope_v2/call_graph/features.py` enforces `available_at <= cutoff`; `src/degenscope_v2/alerting/message_formatter.py` provides canonical token identity/display behavior; `CG-OWN-025` in `required_change_ownership_matrix.md` defines the timestamp-separation requirement.

### Change 4 — Derive data quality from actual component coverage; eliminate false-green `complete`

- Replace the current “no contradictions means complete” rule.
- Data quality must reflect the exact evidence used by the family view: signal `unknown_fields` and contradictions; feature snapshot availability/missing fields; holder/profile acquisition availability and staleness; market/lifecycle availability; required relationship/inventory/economics evidence; and source/timing completeness where the family requires them.
- Reuse the repository’s existing availability vocabulary and explicit unsupported/missing reason semantics. Do not invent zero/false defaults for unavailable numeric or boolean facts.
- A card may be `complete` only when every required component for that family is available and non-contradictory at cutoff. Optional omitted enrichment does not automatically make a card partial; required missing enrichment does.
- Persist the component-level quality/provenance basis in the typed product view so restart rendering does not recompute a different quality state.
- **Pattern reference:** `src/degenscope_v2/call_graph/features.py::FeatureAvailability`, `FeatureSupportState`, `FeatureValue`, and `FeatureSnapshot`; `src/degenscope_v2/call_graph/holder_context.py::ContextAvailability` and `CallGraphTokenContext.availability`; `src/degenscope_v2/contracts/provider.py` provider-state semantics cited throughout the ownership matrix.

### Change 5 — Correct the complete 15-policy → eight-family mapping and make Callout Update revision-aware

- Implement exactly the mapping in Section 5 of this prompt.
- Remove the incorrect `CALLGRAPH_CALLER_ALPHA_V1 → caller_entries_exits` behavior and route it to `callouts`.
- Remove the incorrect `CALLGRAPH_DATA_QUALITY_ABSTAIN_V1 → milestones` behavior and apply the accepted lifecycle rule only when the policy is observationally eligible.
- `CALLGRAPH_CALL_TYPE_V1` becomes `callout_updates` only when the associated durable call/source revision proves an update; otherwise it remains `callouts`.
- Unknown policy IDs remain typed unsupported/no-candidate. Do not silently coerce them into a generic family.
- The family choice must be deterministic from committed evidence and must survive restart/replay.
- **Pattern reference:** `call_graph/callgraph_audit_report.md::CG-REM-04 Change 04.2` is the accepted semantic mapping authority; `src/degenscope_v2/call_graph/runtime.py::_publish_call_stage` already distinguishes accepted versus revised calls from durable revision state.

### Change 6 — Add a typed live-delivery freshness gate that is independent of durable recovery

- Add one bounded `CallGraphTelegramConfig` live-delivery maximum-age setting, with a tracked default of 900 seconds to align with the repository’s existing 900-second CALLGRAPH alert/action freshness posture unless claim verification finds a stronger current authority.
- Candidate assembly must persist the original source/local availability time needed to evaluate delivery age. Do not derive freshness from `candidate_at`, recovery time, or Telegram send time.
- Evaluate freshness before emitting the network `alert_queued` event. Stale historical/recovery work must still produce durable candidate/suppression evidence, but it must receive a stable stale-for-live-delivery suppression reason and zero Telegram network event.
- Re-enabling Telegram delivery must not automatically replay rows previously suppressed as stale.
- Freshness suppression must be family-agnostic by default and independent from the existing dedupe window, hourly cap, and market staleness semantics.
- Preserve the current asynchronous recovery/reconciliation behavior for research, features, outcomes, signals, shadow, and candidate evidence; only live network eligibility changes.
- **Pattern reference:** `src/degenscope_v2/scopedex/candidate_lifecycle.py::_review_outcome_for_decision` and `_derive_capability_state` preserve stale evidence while suppressing operator delivery; `src/degenscope_v2/call_graph/operator.py::CallGraphActionService` already uses a bounded 900-second callback freshness posture; `src/degenscope_v2/core/config.py::CallGraphTelegramConfig` is the sole typed config owner.

### Change 7 — Separate configured dedupe from true hourly delivery caps

- Keep candidate dedupe on `callgraph.telegram.dedupe_window_seconds` and preserve distinct revision/threshold identities.
- Enforce `max_messages_per_hour` and each family’s `max_per_hour` over an actual rolling 3600-second interval, not over the dedupe interval.
- Count only states that legitimately consume or reserve delivery capacity according to the existing candidate state model; suppressed rows must not consume send capacity.
- Keep durable SQLite state as the cap authority so restart does not reset the budget.
- Do not add an in-memory token bucket as a second CALLGRAPH cap authority; the shared Telegram limiter remains the transport rate limiter.
- **Pattern reference:** `src/degenscope_v2/call_graph/alerts.py::AlertCandidateService.evaluate_candidate` is the existing durable dedupe/cap seam; `src/degenscope_v2/alerting/telegram_client.py::TokenBucketLimiter` remains the separate shared network-rate owner; `CG-OWN-100`, `CG-OWN-137`, and `CG-OWN-140` define their distinct responsibilities.

### Change 8 — Deterministically coalesce same-family sibling atomic signals without losing provenance

- Before creating a signal-driven candidate, resolve committed eligible sibling signals that share the same subject, originating feature snapshot/evaluation cutoff, and product family.
- Produce one deterministic product candidate for that same-family group. Preserve every contributing atomic `signal_event_id`, policy identity, evidence/source ID, confidence/priority context, and source revision in bounded candidate provenance.
- Use the existing candidate dedupe/source provenance fields where they can represent the group without ambiguity; add durable schema only if current fields cannot faithfully preserve group membership.
- Do not use a sleep window, timer queue, or second coalescing worker. The grouping key must be derivable from committed rows and therefore replay/restart deterministic.
- Do not collapse different product families together. A convergence card and a narrative-relationship card may both be valid if they contain genuinely different product evidence; they must no longer be two copies of the same generic skeleton.
- Distinct call revisions, correction revisions, and distinct milestone thresholds remain distinct candidates.
- **Pattern reference:** `src/degenscope_v2/call_graph/alerts.py::AlertCandidateService.build_candidate/evaluate_candidate` already owns deterministic candidate identity/dedupe; `src/degenscope_v2/scopedex/candidate_lifecycle.py` uses stable persisted identities rather than timer-based UI coalescing; `src/degenscope_v2/call_graph/runtime.py::_handle_signal_stage` publishes all atomic signals from the same committed snapshot and provides the grouping provenance.

### Change 9 — Make the persisted candidate render immutable and authoritative for delivery

- Candidate creation must render once from the already-assembled typed product view and persist the exact message text, keyboard payload, render version, hash, and byte size before the `alert_queued` event is emitted.
- The shared router must validate and send that exact persisted render. It must not instantiate the current renderer and rerender an already-queued candidate after deploy/restart.
- If a legacy queued row lacks required immutable render state or fails render/hash/schema validation, fail or suppress it with a durable explicit reason according to the candidate lifecycle; do not perform provider/Groq refresh and do not silently rebuild with a newer renderer.
- Context/detail callbacks may reconstruct the persisted as-of context through their own existing contract; that does not authorize mutation of the primary queued message.
- Keep the stored message hash and size tied to exactly what is sent.
- **Pattern reference:** `src/degenscope_v2/call_graph/alerts.py::AlertCandidateService.persist_candidate` already stores `render_version`, `view_json`, `rendered_text`, `keyboard_json`, message hash, and byte size; `src/degenscope_v2/alerting/alert_router.py::_process_callgraph_alert_queued_event` is the current send seam that must consume those persisted fields rather than rerender them.

### Change 10 — Repair CALLGRAPH candidate retry/dead-letter synchronization with the shared AlertWorker

- Treat both freshly `queued` and legitimately retryable candidate states as claimable only through an atomic candidate transition; terminal/suppressed/sent rows remain non-sendable.
- Centralize candidate state transitions through the existing candidate/repository state owner rather than maintaining a divergent direct-SQL transition model in the router where feasible.
- Increment candidate attempt count exactly once when a real shared Telegram send cycle begins. A retry-wait bookkeeping transition must not increment it again by itself.
- A shared send helper result that indicates failure must not be returned as a normal completed router result that causes `AlertWorker` to complete the event. It must enter the existing retry/failure path.
- A raised retryable failure must leave the candidate in a state that the same shared event can reclaim on the next retry.
- Preserve `RetryAfter` handling and the shared worker’s bounded retry count/backoff semantics.
- When the shared worker reaches its terminal dead-letter decision, persist a matching terminal CALLGRAPH candidate state/reason so `callgraph_telegram_alerts` cannot remain stranded in `retry_wait` after the shared event is abandoned.
- Successful send must persist sent chat/message/thread IDs, exact message hash/size, final result state, and idempotent context binding before the event is considered terminally complete.
- Do not create a CALLGRAPH-specific retry queue, poller, timer, Bot, or limiter.
- **Pattern reference:** `src/degenscope_v2/alerting/worker.py::AlertWorker._process_alert_event_batch` is the shared claim/fail/complete/retry/DLQ owner; `src/degenscope_v2/alerting/telegram_client.py::send_message_with_retry/send_photo_with_retry` are the transport retry helpers; `src/degenscope_v2/call_graph/alerts.py::AlertCandidateService.transition` is the existing candidate transition seam; `CG-OWN-100` and `CG-OWN-101` require one shared network owner with durable candidate retry state.

### Change 11 — Unify context references and all CALLGRAPH callback construction

- Generate one short, callback-safe opaque context key before render and persist exactly that key in `ContextReferenceStore`, the typed candidate view, and every callback that references it.
- Remove renderer-side fallback hashing/aliasing that can produce a callback reference not present in `callgraph_context_references`.
- Build every CALLGRAPH callback through `build_callgraph_callback()` and preserve exactly the six existing forms: context, shadow, buy, buy amount, sell, and cancel.
- The alert keyboard must never concatenate raw context refs directly into `cg:` payloads.
- Preserve the existing owner-bound `CallGraphActionService` flow and configured manual-trading preset maps. Button labels may reflect current configured buy/sell presets where the existing action flow supports them, but callback authority remains opaque server-side references rather than raw SOL amounts or percentages.
- Source/venue buttons are ordinary validated URLs and must not be encoded as domain-action callbacks.
- Every callback stays within the shared 64-byte UTF-8 limit and resolves identically after restart.
- **Pattern reference:** `src/degenscope_v2/call_graph/operator.py::build_callgraph_callback`, `parse_callgraph_callback`, `ContextReferenceStore`, and `CallGraphActionService`; `src/degenscope_v2/alerting/message_formatter.py::build_telegram_callback_data`; `src/degenscope_v2/telegram/callback_handlers.py::_build_manual_keyboard` demonstrates config-derived manual preset display while server-side handlers retain authority.

### Change 12 — Bring the CALLGRAPH keyboard into the established operator surface without bypassing action safety

- For action-capable cards, present Details and Shadow when their durable references exist, then the CALLGRAPH manual-intent buy/sell entry points allowed by current configuration, followed by evidence-resolved venue/Dex and publisher/source links when present.
- Do not show a button for an unavailable action or unresolved venue merely to keep the keyboard visually full.
- A missing required action keyboard on an otherwise action-bearing card must be recorded as degraded/failed presentation rather than silently sending a misleading “complete” card.
- Preserve the existing shared Telegram destinations and thread selection; one CALLGRAPH candidate may target only its configured candidate destination.
- Do not route CALLGRAPH actions through the ordinary `manual_buy:`/`manual_sell:` callbacks or bypass `CallGraphActionService` merely to resemble the Scope keyboard. CALLGRAPH must look consistent while retaining its own no-capital intent semantics.
- **Pattern reference:** `src/degenscope_v2/alerting/message_formatter.py::create_scope_alert_keyboard` and `src/degenscope_v2/telegram/callback_handlers.py::_build_manual_keyboard` establish the visible button grammar and config-driven presets; `src/degenscope_v2/call_graph/operator.py` remains the CALLGRAPH action authority; `src/degenscope_v2/alerting/venue_links.py` remains the venue-link authority.

### Change 13 — Enforce MarkdownV2, URL, link-preview, message-size, and media-caption correctness

- Escape dynamic Markdown text, inline-code content, and link targets with their existing distinct helpers; do not escape a URL as ordinary prose and then reuse it as a link target.
- Validate public source/media URLs as HTTP(S) before rendering buttons/links.
- Measure the final escaped UTF-8 payload after formatting.
- Keep text-message capacity separate from photo-caption capacity. If critical card content cannot fit the valid caption budget, deliver the primary card as text rather than truncating critical identity/timing/quality/actions into a photo caption.
- Media failure must follow the shared text fallback and retain the keyboard/critical card content.
- Link previews must be deliberate; CALLGRAPH must not accidentally preview an arbitrary source URL simply because one exists in the body.
- **Pattern reference:** `src/degenscope_v2/alerting/message_formatter.py::escape_markdown_v2`, `escape_markdown_v2_inline_code`, `escape_markdown_v2_link_url`, and existing Scope/Pump formatters; `src/degenscope_v2/alerting/telegram_client.py` shared media/text send helpers; `src/degenscope_v2/alerting/alert_router.py::resolve_alert_link_preview_settings` for deliberate preview policy.

### Change 14 — Preserve and complete context drill-down, lookup, shared ACK, and the no-capital boundary

- Do not add a new lookup command or callback dispatcher. CALLGRAPH details must continue to reconstruct cutoff-safe persisted context from `holder_context.py` with no provider/model refresh.
- Ensure the new alert context reference is the same reference resolved by context drill-down after restart.
- Re-find the current `dispatch_callback` implementation before editing; preserve the shared `_answer_callback`, `_deliver_callback_outcome`, and callback ACK lifecycle.
- Domain action result and Telegram callback ACK remain separate persisted truths.
- Preserve Pump publisher ≠ authenticated Telegram operator ≠ blockchain wallet evidence. The authenticated operator continues to own any manual draft/intent/action.
- `capital_execution=false` must still guarantee zero signer/broadcaster/manual execution reachability from CALLGRAPH. This task must not change that posture while improving the keyboard.
- **Pattern reference:** `src/degenscope_v2/call_graph/operator.py::CallGraphLookupService`, `ContextReferenceStore`, and `CallGraphActionService`; `src/degenscope_v2/telegram/callback_handlers.py::_answer_callback` and `_deliver_callback_outcome`; `src/degenscope_v2/telegram/callback_ack.py`; `CG-OWN-102` through `CG-OWN-111` for lookup/callback/owner/no-capital contracts.

### Change 15 — Add low-cardinality observability for the repaired product/delivery contract

- Emit stable metrics/logs for candidate family, candidate quality state, stale-live-delivery suppression, same-family coalescing, render validation/compaction, shared send attempt/success/retry/dead-letter, and candidate/shared-event state synchronization.
- Do not use token addresses, candidate IDs, signal IDs, URLs, context refs, Telegram user IDs, or message IDs as metric labels.
- Preserve bounded sanitized error classes in logs and avoid secrets/provider payloads.
- Existing health/backlog reporting must be able to distinguish queued/retry/dead-letter CALLGRAPH work from a healthy-empty queue. If the current health seam already derives this from shared AlertWorker/candidate rows, extend it rather than adding another health registry.
- **Pattern reference:** `src/degenscope_v2/shared/runtime_metrics.py` existing low-cardinality metric owner; `src/degenscope_v2/alerting/worker.py::_emit_alert_lag_metrics` shared backlog pattern; `src/degenscope_v2/call_graph/runtime_operations.py` CALLGRAPH operational-health owner.

### Change 16 — Reconcile documentation/ownership only where live implementation evidence changed the accepted contract

- Do not rewrite historical remediation artifacts merely to make them describe current `main` as if they had always been current.
- If this implementation changes an owned interface, ownership row, config key, or accepted remediation detail, update `required_change_ownership_matrix.md`, the relevant crosswalk, and append the repository’s discrepancy/decision ledger in the same commit according to `AGENTS.md`.
- Explicitly record that the old Phase-2 “no CALLGRAPH router route” claim is historical/stale if a documentation reconciliation is needed; do not use that stale claim to justify reintroducing a parallel delivery worker.
- Run the reusable CALLGRAPH post-task verifier after implementation and remain on this same task until it returns `PASS` or an allowed non-blocking `CONDITIONAL_PASS`.
- **Pattern reference:** `AGENTS.md` ownership/discrepancy discipline; `call_graph/prompts/post_task_review_and_verification.md` same-task repair loop; `call_graph/prompts/callgraph_prompt_pack/required_change_ownership_matrix.md` item-level completeness gate.

## 10) Family-Specific Product Content Contract

The following matrix defines what each family is expected to assemble when the underlying persisted evidence exists. It is a content contract, not permission to fabricate unavailable values.

| Family | Required semantic focus | Relevant persisted enrichment |
| --- | --- | --- |
| `callouts` | New/observed Callout identity, publisher, source, timing, token/market state, why the signal is noteworthy | publisher profile/history, reward/economics, holder context, grounded AI note, market/lifecycle, convergence if supportive |
| `callout_updates` | What changed from the prior durable call revision and when | prior/current call revision, changed thesis/source/economics/engagement fields, updated market/context only if cutoff-safe |
| `replies` | Parent Callout plus reply/conversation activity and timing | comments/replies, parent publisher/call source, conversation features, grounded conversation context |
| `caller_entries_exits` | Publisher position change and evidence provenance | provider/reconstructed inventory, entry/exit amount/value/cost basis where supported, wallet-association confidence, market timing |
| `convergence` | Multiple independent publishers/evidence around the same token | raw and independence-adjusted convergence, contributing publisher/call refs, relationship evidence, timing |
| `narrative_relationships` | Token family/migration/narrative relationship | token relationship edges, lifecycle/migration evidence, persisted narrative context, source chronology |
| `lifecycle` | Token/market lifecycle or timing/data-coverage state | current lifecycle, route/graduation/migration, market freshness, execution-delay/data-quality observation |
| `milestones` | A durable threshold/lifecycle crossing relative to the originating call | threshold kind/value, call baseline, crossing market/price when available, crossing/detection timing, publisher/call identity |

All families share canonical token identity, product-safe family label, honest timing, data-quality/provenance truth, and bounded action/link behavior. They do not share a mandatory list of empty section headings.

## 11) Configuration and Integration Contract

- `CallGraphTelegramConfig` remains the single CALLGRAPH delivery-policy authority. Add the live-delivery maximum-age field there with strict positive bounds and include it in normalized capability/status output through existing config serialization.
- Add the same non-secret setting to tracked `config/config.yaml`. Preserve tracked quiet-soak defaults: do not turn global/family delivery on as part of this remediation.
- Keep `callgraph.kill_switches.alerts` as candidate-evidence gating and `callgraph.telegram.delivery_enabled` as network-delivery gating. Do not collapse them into a master switch.
- Keep the eight existing family configuration objects and their existing caps. Do not create a hidden per-render family registry elsewhere.
- Keep `telegram.destinations` as the only outbound destination registry and `telegram.manual_trading` as the user-visible manual preset authority.
- No environment-only freshness flag, no worker-local default, and no duplicate YAML config path.
- If a migration is required, use the next free number found at implementation time and ensure both clean-schema and upgrade-from-existing-schema paths work.

## 12) Failure, Unknown, Retry, and Rollback Semantics

- **Unknown/unavailable:** preserve as epistemic state. Do not translate to zero, false, safe, complete, or eligible. Omit non-applicable UI; show concise availability only when the missing component is required for that family.
- **Stale source:** persist candidate/suppression evidence; emit no live Telegram event after the configured maximum delivery age.
- **Invalid product view/render:** fail closed for delivery with durable bounded reason. Do not fall back to a raw/internal diagnostic card.
- **Invalid callback ref/keyboard:** action-bearing delivery is degraded/failed visibly; do not silently strip all actions and mark the card complete.
- **Retryable Telegram failure / RetryAfter:** use the shared worker/event retry path and maintain candidate reclaimability.
- **Terminal Telegram failure:** shared event DLQ and candidate dead-letter must agree.
- **Missing media:** send the valid text card with keyboard through the shared path.
- **Missing source/venue URL:** omit the button/link; do not guess venue or URL.
- **Provider/Groq outage during alert render/send:** irrelevant to render/send because no provider/model I/O is permitted at this boundary. Existing durable evidence determines the card.
- **Rollback:** the new freshness policy can suppress live sends without disabling upstream collection; global/family Telegram delivery gates remain the immediate network rollback. Do not require reverting data collection or research lanes to stop bad Telegram delivery.
- **Capital:** rollback/disable semantics never rely on capital execution; capital stays hard-disabled throughout this task.

## 13) Runtime-Closure-First Implementation Order

Follow this order. Do not write or run tests until steps 1 through 8 are implemented and then independently re-inspected in live source/config/schema as required by `AGENTS.md`.

1. Re-open the current symbols and candidate migrations named in the mandatory claim-verification gate; record only discrepancies that materially change the contract.
2. Close the canonical product-view assembly path and remove the second skeletal milestone presentation path.
3. Close family mapping, timing, quality, same-family aggregation, and source-freshness semantics at candidate creation.
4. Close family-aware house-style formatting, immutable persisted render/keyboard, callback ref construction, and media/text bounds.
5. Close shared router candidate claim/send/success/failure synchronization and exact destination behavior.
6. Close shared AlertWorker retry/RetryAfter/dead-letter synchronization for CALLGRAPH without altering unrelated-family semantics.
7. Close configuration, persistence/migration if needed, restart/recovery, observability, no-provider/model-at-render, and no-capital boundaries.
8. Independently re-read the final producer → persistence → consumer → shared transport → callback/context chain and confirm runtime closure before any test action.
9. Only then inspect the nearest existing tests/fixtures, add the smallest missing regression assertions, run focused verification, and run the mandatory source-quality gates.
10. Run `call_graph/prompts/post_task_review_and_verification.md`; repair any `FAIL` in the same task until the allowed completion verdict is reached.

## 14) Verification Plan

After runtime closure is proven from live source, schema, and configuration, perform focused verification covering all changed behavior. Do not use passing unit tests to excuse a runtime path that is still write-only, unreachable, or state-divergent.

### 14.1 Product-view and rendering verification

- A fixture with persisted token metadata, publisher profile, market, holder context, relationship, and inventory data at cutoff must render the relevant values and must not show generic `unknown` placeholders for those facts.
- A fixture with genuinely unavailable holder/relationship/market evidence must render an honest family-relevant availability/quality state and must not claim `Data quality: complete`.
- No ordinary CALLGRAPH alert text may contain `signal_eligible`, `quality_latency`, raw `CALLGRAPH_*` policy IDs, raw context refs, table/source hashes, or `Persisted CALLGRAPH evidence` as product copy.
- Token symbol/name/CA, publisher public identity, source links, market/lifecycle fields, and timing labels must be sourced from the correct persisted fields.
- Adversarial MarkdownV2 characters, emoji, URL parentheses, inline-code CA, long public names, and long source labels must stay valid and within Telegram bounds.
- Text-only and media paths must retain the same critical semantic content and keyboard; oversized caption cases must select the safe text behavior.

### 14.2 Mapping and aggregation verification

- Exhaustively exercise all 15 accepted policy IDs and assert the exact eight-family mapping from Section 5.
- Prove `CALLGRAPH_CALL_TYPE_V1` routes to `callout_updates` only with durable revision/update evidence.
- Prove an unknown policy produces no generic candidate.
- Prove multiple eligible same-family sibling signals from one subject/snapshot/cutoff yield one candidate with all atomic signal provenance.
- Prove different families, distinct call revisions, and distinct milestone thresholds remain distinct.

### 14.3 Timing and freshness verification

- Prove source/provider time, local received/available time, as-of cutoff, candidate time, and sent time are not substituted for one another.
- Create/replay an old committed signal through recovery and prove the candidate/suppression record persists while no network `alert_queued` event is created once it exceeds the configured live-delivery age.
- Prove a fresh new signal under enabled delivery can still queue normally.
- Prove changing the dedupe window does not change the 3600-second hourly-cap window.

### 14.4 Restart/render immutability verification

- Persist a queued candidate, restart/reconstruct the delivery owner, and prove the exact persisted text/keyboard/hash/version are used without a provider/model call or current-renderer mutation.
- Prove a malformed/legacy candidate render fails with a durable explicit reason rather than being silently rerendered.
- Prove context/detail resolution after restart uses the exact persisted callback-safe reference and the same source cutoff.

### 14.5 Shared retry and dead-letter verification

- Exercise an exception-producing Telegram send failure and prove the shared event remains retryable, the candidate is reclaimable, and attempt count changes once per real send cycle.
- Exercise a shared send result representing failure without an exception and prove the event is not incorrectly completed as success.
- Exercise `RetryAfter` and verify the existing shared delay/retry behavior remains authoritative.
- Exhaust the shared retry limit and prove the shared event and candidate both reach coherent terminal dead-letter state instead of leaving `retry_wait` stranded.
- Prove duplicate processing after a successful send does not send twice.
- Prove only the candidate’s validated configured destination/thread is used.

### 14.6 Callback and safety verification

- Exercise all six CALLGRAPH callback forms and prove every payload is within 64 UTF-8 bytes and server-side resolvable after restart.
- Prove renderer/candidate code cannot generate an unpersisted hash alias.
- Prove callback ownership remains bound to the authenticated Telegram user and cross-user replay is rejected by the existing action service contract.
- With capital execution false, instrument the manual execution/signer/broadcaster boundaries and prove zero calls from all CALLGRAPH action flows.
- Prove render/send/context-detail paths make zero provider or Groq calls.

### 14.7 Baseline regression verification

- Re-run the nearest existing Scope/Pump alert formatter/router tests and confirm the shared changes did not alter their established message, destination, retry, or manual-trading behavior except where a shared correctness fix was intentionally required and documented.
- Preserve the existing one shared Bot/client/limiter/AlertWorker ownership model.
- Preserve quiet-soak semantics when CALLGRAPH Telegram delivery remains disabled in tracked config.

### 14.8 Mandatory repository gates

After focused tests pass, run the repository-standard changed-surface and source-quality gates defined by `AGENTS.md` and `pyproject.toml`: working-tree/diff sanity, focused pytest selectors, mypy over production source, Black check, Ruff check, and any migration/restart/integrity verification applicable to the final diff. Record exactly what was run; do not claim unrun gates.

## 15) Acceptance Evidence Contract

The implementation is not complete until the agent can produce evidence for every item below:

- **Architecture:** exactly one Telegram network owner remains; `CALLGRAPH_ALERT` continues through shared `AlertWorker` → `alert_router` → shared Telegram client/destinations.
- **Canonical context:** alerts and lookup consume the same `holder_context.py` as-of authority; no second context module/query dialect exists.
- **Population:** a fully-backed fixture renders holder/market/relationship/economics data that the previous card incorrectly showed as `unknown`.
- **Missingness:** a required unavailable component cannot coexist with a false `complete` quality state.
- **Product surface:** all eight families have distinct house-style golden outputs; no internal CALLGRAPH/state/policy jargon leaks into ordinary card copy.
- **Mapping:** all 15 policies map exactly according to Section 5 and callout revisions distinguish callouts from updates.
- **Timing:** `Received` means local receive/availability, not evaluation time; as-of/source/sent times retain their own semantics.
- **Freshness:** stale recovery work persists without live Telegram emission; fresh work remains deliverable when gates allow it.
- **Aggregation:** same-family sibling atomic signals coalesce deterministically with full provenance; cross-family/revision/milestone distinctions remain.
- **Caps:** dedupe uses configured dedupe duration while hourly caps use exactly 3600 seconds.
- **Immutability:** queued delivery sends the persisted render/keyboard/hash/version exactly across restart/deploy.
- **Retry:** exception failures, normal failed send results, RetryAfter, retry_wait reclaim, and terminal DLQ produce coherent shared-event + candidate state.
- **Attempts:** candidate attempt count increments once per actual shared send cycle and never merely because retry bookkeeping occurred.
- **Media:** text and photo-caption bounds are separate; media failure preserves the critical text card and keyboard.
- **Callbacks:** all CALLGRAPH callbacks use the canonical builder, stay within 64 bytes, resolve after restart, and never rely on renderer-created aliases or raw amounts/percentages as authority.
- **Destination:** one candidate sends only to its validated configured destination/thread.
- **No provider/model-at-render:** render, send, retry, restart delivery, and context detail issue zero provider/Groq calls.
- **No capital:** `capital_execution=false` produces zero signer/broadcaster/manual executor calls from CALLGRAPH.
- **Regression:** existing Scope/Pump Telegram behavior remains intact.
- **Operational evidence:** low-cardinality metrics/logs expose stale suppressions, quality states, candidate retries/dead-letter, and shared-event synchronization without high-cardinality labels or secrets.
- **Post-task verdict:** `call_graph/prompts/post_task_review_and_verification.md` returns `PASS` or an explicitly allowed non-blocking `CONDITIONAL_PASS`; an owned P0/P1 implementation gap remains `FAIL` and must be fixed by this same agent.

## 16) Deliverables

1. Production code implementing all applicable Changes 1–16 with the current shared architecture preserved.
2. Typed configuration and tracked YAML for the live-delivery freshness policy, with delivery defaults left in their existing safe posture.
3. The next-free additive migration only if final claim verification proves current candidate/context fields are insufficient; otherwise no schema churn.
4. Focused regression tests added only after runtime closure and placed with the nearest existing test owners rather than creating a parallel test hierarchy without need.
5. Updated CALLGRAPH ownership/crosswalk/discrepancy artifacts only where actual implementation changes an accepted interface/owner or resolves a documented stale claim.
6. A final implementation report mapping every finding ID and every owned `CG-OWN-*` row in this task to the final path/symbol, producer/consumer/lifecycle closure, persistence state, verification evidence, disable/rollback behavior, and verdict.
7. A completed post-task review using `call_graph/prompts/post_task_review_and_verification.md`.

## 17) Requirement Traceability

| Requirement | Findings | Primary live seams | Ownership rows |
| --- | --- | --- | --- |
| Canonical product-view assembly | `CG-TG-01`–`04`, `CG-TG-14` | `alert_pipeline.py`, `holder_context.py`, `features.py`, `runtime.py` | `CG-OWN-088`–`096` |
| House-style family rendering | `CG-TG-02`, `CG-TG-05`, `CG-TG-14` | `alerts.py`, `message_formatter.py` | `CG-OWN-088`–`098` |
| Exact policy mapping | `CG-TG-06` | `alert_pipeline.py`, durable call revision state | `CG-OWN-088`–`095` |
| Timing and data quality | `CG-TG-04`, `CG-TG-07` | `alert_pipeline.py`, `holder_context.py`, `features.py` | `CG-OWN-025`, `CG-OWN-096` |
| Stale-recovery suppression | `CG-TG-08` | `runtime.py`, `alerts.py`, `core/config.py` | `CG-OWN-099`, `CG-OWN-124`, `CG-OWN-135`, `CG-OWN-137` |
| True hourly cap | `CG-TG-12` | `alerts.py`, `core/config.py` | `CG-OWN-100`, `CG-OWN-137`, `CG-OWN-140` |
| Same-family aggregation | `CG-TG-15` | `alert_pipeline.py`, `alerts.py`, `runtime.py` | `CG-OWN-088`–`095`, `CG-OWN-100` |
| Immutable queued render | `CG-TG-10` | `alerts.py`, `alert_router.py`, candidate migrations | `CG-OWN-096`–`100` |
| Shared retry/DLQ synchronization | `CG-TG-09`, `CG-TG-16` | `alert_router.py`, `worker.py`, `alerts.py`, `telegram_client.py` | `CG-OWN-100`, `CG-OWN-101` |
| Callback/context reference correctness | `CG-TG-13` | `alerts.py`, `operator.py`, `callback_handlers.py` | `CG-OWN-097`, `CG-OWN-103`–`110` |
| Media/Markdown/links | `CG-TG-11` | `message_formatter.py`, `alert_router.py`, `telegram_client.py`, `venue_links.py` | `CG-OWN-097`, `CG-OWN-098`, `CG-OWN-101` |
| Shared network ownership preserved | `CG-TG-16` | `worker.py`, `alert_router.py`, `runtime.py` | `CG-OWN-003`, `CG-OWN-101` |

## 18) Mandatory Claim Verification Gate — Execute Before Writing Any Code

This is a bounded verification gate, not authorization to repeat the entire prior investigation. The findings in this prompt are the implementation contract. Before writing the first production line, re-open the current `main` checkout and confirm that the specific module names, symbols, signatures, persistence objects, and architectural relationships referenced here still exist and behave as described.

At minimum, confirm the current definitions and call relationships for `SignalToAlertConverter`, `_policy_to_family`, `_build_alert_view`, `CallGraphAlertViewModel`, `CallGraphAlertRenderer`, `AlertCandidateService`, `HolderProfileAcquirer.assemble_token_context`, `FeatureEngine.get_snapshot`, the signal and milestone runtime handlers/recovery path, `ContextReferenceStore`, `build_callgraph_callback`, `CallGraphActionService`, `_process_callgraph_alert_queued_event`, `AlertWorker._process_alert_event_batch`, the shared Telegram send helpers, current `CallGraphTelegramConfig`, and the live candidate migrations/schema. Re-find symbols by name; do not trust historical line numbers.

Confirm specifically that current `main` still has the shared `CALLGRAPH_ALERT` route and does not start a parallel CALLGRAPH Telegram network worker. Confirm that candidate persistence still stores the typed view/render/keyboard/hash metadata, that the router still rerenders rather than using the persisted render, that the candidate cap query still uses the dedupe window for hourly counts, that callback construction still bypasses the canonical builder where identified, and that the retry-state mismatch described in `CG-TG-09` is still reachable. Confirm that the canonical holder/feature/runtime producers named in this prompt still provide the richer durable context before changing any of them.

If every claim matches, proceed directly with implementation in the order defined above; do not spend time recomputing settled findings. If any claim, function signature, module path, table field, config relationship, or ownership row differs from this prompt, stop before coding that affected change, identify the exact discrepancy and the stronger live evidence, and flag it explicitly. Reconcile the task contract through the repository’s append-only discrepancy/ownership process before implementation if the difference materially changes producer/consumer ownership, persistence, safety, or externally visible behavior. Do not silently adapt around an unverified mismatch, do not invent a replacement module or API, and do not treat a stale historical audit statement as stronger than current production source.
