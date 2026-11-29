# TASK TITLE: Event Intelligence — Solana Keyboard Venue Mislabel (Pump→Bags Default)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_32`
- **Task Type:** `implementation` (evidence-first; promote existing venue-suffix and alert-payload patterns; no new alerting architecture)
- **Priority:** P1 (operator-trust / Telegram keyboard venue deeplink mislabel; trading path already suffix-correct after prompt 31)
- **Plan authority:** `.cursor/plans/fix_ei_bags_venue_mislabel_24fabf44.plan.md`
- **Incident reference:** Operator Telegram `SOCIAL_MOVE_CONFIRMED` (“Move confirmed”) for token `$Gorou` / Solana mint `7cVQJKGHnBjUhdHX63tze98e9hxn1gmPQ7n9NsDzpump`; source tweet id `2078427880820744407`; approximate window `2026-07-18T10:34Z`. Local SQLite authority used in investigation: `data/degenscope.db` on the investigation machine.
- **Depends on (already landed — consume, do not re-implement):**
  - Trading execution-venue decoupling with mint-suffix authority (`production_integrity_remediation_31`; `trading/venue_resolution.py` + `contracts/launchpad_mint_shape.infer_launchpad_from_mint_suffix`)
  - Event Intelligence delivery / identity hardening (`production_integrity_remediation_29`; do not reopen ARM / association-basis delivery gates)
  - Shared Solana keyboard venue helper (`alerting/venue_links.py`) already used by `alerting/alert_router.py` for EI and ScopeDex keyboard `market_link`
  - ScopeDex producer stamp of launchpad / `market_link` on selected `alert_queued` paths (`scopedex/worker.py` requalification enqueue and lineage fields on ScopeDex alerts)
  - Pump attention / direct-launch nested payload walk and `PUMP_` trigger short-circuit already present in `resolve_solana_venue_link_from_payload`
- **Sibling / downstream:** None required for this slice. Optional later polish: teach other consumers that currently ignore top-level `market_link` to read it when present — only if claim verification shows a live reader gap after Changes 2–3.
- **Finding coverage:** `EI-VENUE-01` … `EI-VENUE-10` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  1. An Event Intelligence live Early or Move confirmed Telegram for a Solana mint ending in the pump.fun suffix shows a **Pump.fun** venue keyboard button and pump.fun coin URL — never Bags / bags.fm solely because launchpad fields were omitted from the queue payload.
  2. The same keyboard path for a Solana mint ending in the Bags suffix shows Bags / bags.fm.
  3. Shared keyboard venue resolution treats mint-suffix inference as authority consistent with trade venue resolution (suffix before sparse launchpad/product labels), while preserving Bags only when suffix and launchpad evidence are both unknown.
  4. EI `alert_queued` producers stamp explicit Solana venue / launchpad fields when suffix inference succeeds, without changing Argus budget identity (`route_platform=scopedex`).
  5. Manual / coordinator buy routing for `*pump` mints remains pumpfun (or pumpswap lifecycle as already defined by prompt 31) — this prompt must not regress trade venue into Bags via alert UX fields.
- **Allowed production change:**
  - `src/degenscope_v2/alerting/venue_links.py`
  - `src/degenscope_v2/intelligence/alert_enqueue.py` (payload fields on `alert_queued` append only; no scoring / family-mode redesign)
  - Focused tests under `tests/` (preferred new focused file such as `tests/test_venue_links_intelligence.py`, or extend an existing venue/intelligence keyboard test module if claim verification finds a better home)
  - Optional narrow keyboard URL assertion via `alerting/message_formatter.create_intelligence_alert_keyboard` / scope keyboard helpers — only if claim verification shows that is the smallest stable assert surface
  - Discrepancy-log entry under `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Out of scope:** EI scoring, cashtag ranking, Role B / ARM / association-basis delivery (prompt 29); renaming or removing EI `route_platform=scopedex` Argus budget seam; schema migrations; message-body formatter changes (incident body did not claim Bags); ScopeDex enrich / lineage redesign; trading resolver rewrite; capital policy; TwitterFetcher monitor mutation

## 2) Objective and Business Context

### Incident that triggered this prompt

Operator received a live **Move confirmed** alert for `$Gorou` on a Solana mint that ends with the pump.fun suffix. The alert **message body** did not assert Bags as the launchpad; the operator-visible mislabel was the Telegram **inline keyboard venue button** (Bags label + bags.fm deeplink for a `*pump` mint).

Investigation on local SQLite and live modules showed:

1. Durable `tokens` row for the mint: `platform=pumpfun`, `source=pump_direct`, `protocol=shadow_intelligence_alert` — durable identity was not Bags.
2. EI delivery enqueued `alert_queued` with nested `intelligence_alert` and `route_platform=scopedex` for Argus budget / discovery-lane accounting — **without** top-level `market_link`, `launchpad_id`, `primary_launchpad_id`, or `product_label`.
3. `alert_router` resolves keyboard venue via `resolve_solana_venue_link_from_payload` and passes the result into `create_intelligence_alert_keyboard`.
4. That helper walks ScopeDex / Pump nested keys only; it does **not** walk `intelligence_alert`, does **not** read mint / mint suffix, and fallthrough-defaults to Bags.
5. Manual buy / execution venue for the same mint shape remains suffix-first pumpfun via `trading/venue_resolution.py` (prompt 31). Trading misroute from *this* keyboard bug is low **if** buys continue to use that resolver; the bug is still unacceptable because operators trust the Bags button, and any future consumer that copies keyboard defaults without suffix checks widens blast radius.

### What prior investigation already proved (do not re-derive from scratch)

Treat the Investigation Findings Matrix and plan authority as authoritative for incident facts. Re-verify only live symbol names, signatures, call order, and payload field names before editing. Do not spend the task re-querying soak forensics or reinventing mint-suffix rules unless claim verification finds the cited modules no longer match.

No new spike is required for the closed claims below. Prefer docs + live modules + prior prompt 31 venue contract. Create a new spike under `playground/tests/` → `playground/out/` **only** if claim verification surfaces a material unresolved assumption (for example suffix-pattern drift or a second EI enqueue path that bypasses `IntelligenceAlertEnqueue`).

### Product / architectural goal

Keep three distinct identities separate and honest:

1. **Argus / discovery budget lane** — EI continues to use `route_platform=scopedex` (and existing route_family config) for budget resolution. This is not trade venue and not keyboard venue.
2. **Keyboard / operator venue deeplink** — Solana inline keyboard Bags vs Pump.fun must follow mint-suffix and explicit launchpad evidence, matching the spirit of trade venue resolution.
3. **Execution venue** — remains owned by `trading/venue_resolution.py` + router (prompt 31). This prompt hardens alert UX and shared keyboard resolution; it must not reintroduce Bags-as-default for trade routing.

Defense in depth: harden the shared consumer (`venue_links`) so forgotten producer fields cannot Bags-default a `*pump` mint, **and** stamp EI producer fields so nested payload consumers and operators inspecting queue rows see consistent launchpad / market_link evidence (ScopeDex-style producer honesty).

## 3) Investigation Findings Matrix

Treat rows as **evidenced hypotheses**. Re-open cited modules before coding. If live code disagrees, stop, record discrepancy, and replan that slice — do not silently invent a second venue taxonomy.

### Incident replay and surface

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `EI-VENUE-01` | Operator-visible mislabel is the keyboard Bags button / bags.fm URL, not alert body launchpad copy | Incident Telegram + formatter path for `SOCIAL_MOVE_CONFIRMED` | `alert_router.py` intelligence keyboard arm; `message_formatter.create_intelligence_alert_keyboard` | Fix keyboard venue resolution; do not chase body-text Bags claims that were not observed |
| `EI-VENUE-02` | EI live enqueue appends `alert_queued` with `trigger`, `route_platform=scopedex`, nested `intelligence_alert`, matching tweets, and related delivery fields — without top-level `market_link` / `launchpad_id` / `primary_launchpad_id` / `product_label` | `IntelligenceAlertEnqueue` successful enqueue path | `intelligence/alert_enqueue.py` | Producer gap; stamp venue fields without changing budget lane |
| `EI-VENUE-03` | `resolve_solana_venue_link_from_payload` walks only `scope_alert`, `pump_attention_alert`, and `pump_direct_launch_alert` nests; does not walk `intelligence_alert`; does not extract mint | Nested-key loop in venue helper | `alerting/venue_links.py` | Consumer blind to EI nest and mint |
| `EI-VENUE-04` | `resolve_solana_venue_link` returns Bags when no pump launchpad / dex / product_label signals match | Final return of venue helper | `alerting/venue_links.py` | Fallthrough Bags is the proximate keyboard bug for sparse EI payloads |
| `EI-VENUE-05` | ScopeDex requalification enqueue stamps top-level `market_link` from lineage primary launchpad; ScopeDex alert paths also persist `primary_launchpad_id` / `launchpad_id` into payload context that the venue helper already reads | Worker requalification `alert_queued` and lineage summary fields | `scopedex/worker.py` | Producer Pattern reference for stamping explicit venue/launchpad on enqueue |
| `EI-VENUE-06` | Pump attention / direct-launch payloads and `PUMP_` trigger short-circuit already force pumpfun keyboard venue when those signals are present | Nested walk + trigger prefix check | `alerting/venue_links.py` | Do not break working Pump lanes while fixing EI |
| `EI-VENUE-07` | `infer_launchpad_from_mint_suffix` maps Solana `*pump` → `pumpfun` and Bags suffix → `bags` (and related Solana/BSC patterns) | Contract helper | `contracts/launchpad_mint_shape.py` | Reuse for keyboard authority; do not invent a parallel suffix table |
| `EI-VENUE-08` | Trade execution venue is suffix-first via `resolve_execution_venue` / store-backed wrapper; discovery labels such as `scopedex` must not select Bags | Prompt 31 resolver | `trading/venue_resolution.py`; prompt 31 discrepancy entry | Keyboard resolution must align with suffix-first spirit; do not reopen Bags-default trade routing |
| `EI-VENUE-09` | Incident mint durable row was pumpfun / pump_direct / shadow_intelligence_alert — not Bags platform | Local SQLite `tokens` | investigation soak DB | Confirms UX bug vs durable identity mix-up |
| `EI-VENUE-10` | Intelligence keyboard builders default `market_link` parameter to Bags; router supplies the resolved value from `resolve_solana_venue_link_from_payload` for EI triggers | Keyboard factory defaults + router call site | `message_formatter.py`; `alert_router.py` | Hardening the resolver (and stamping fields it already reads) is the correct seam; do not rewrite buy-callback encoding |

### Prior work / non-goals already settled

| ID | Finding | Evidence | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `EI-VENUE-PRIOR-01` | Prompt 29 hardened Move confirmed identity / ARM non-delivery — separate from venue deeplink | Prompt 29 discrepancy + modules | `29_event_intelligence_move_confirmed_identity_and_arm_delivery_hardening.md` | Do not reopen identity gates |
| `EI-VENUE-PRIOR-02` | Prompt 31 removed Bags-default for unresolved **trade** venue in favor of suffix / lineage / aggregator | Prompt 31 + `venue_resolution.py` | trading stack | Preserve; this prompt is alert keyboard UX |
| `EI-VENUE-PRIOR-03` | SCOPE_REVIEW keyboard reads top-level `market_link` directly in its dedicated router arm; main ScopeDex / EI live keyboard arm uses `resolve_solana_venue_link_from_payload` | Router SCOPE_REVIEW vs main path | `alert_router.py` | Stamping `market_link` alone is insufficient unless launchpad fields / suffix authority feed the shared helper used by EI |

## 4) Spike / Evidence Reference Matrix

| Deliverable / change | Spike or evidence to reuse | Path / module | Notes |
| --- | --- | --- | --- |
| Harden keyboard venue helper | Live consumer + suffix contract (no new spike) | `alerting/venue_links.py`; `contracts/launchpad_mint_shape.py` | Re-read full helper before edit |
| Align precedence with trade venue | Prompt 31 resolver order | `trading/venue_resolution.py` | Suffix first; do not copy unresolved→aggregator into keyboard (keyboard remains bags\|pumpfun literal) |
| EI producer stamp | ScopeDex requalification / lineage launchpad stamp | `scopedex/worker.py` enqueue fields | Stamp launchpad + market_link; keep `route_platform=scopedex` |
| EI payload shape | Live enqueue + `IntelligenceAlertPayload` | `intelligence/alert_enqueue.py`; `intelligence/alert_contracts.py` | Mint lives on payload / nest as `token_address`; event mint column also set |
| Router wiring | Live keyboard_market_link call sites | `alerting/alert_router.py` | Confirm EI still passes resolver output into `create_intelligence_alert_keyboard` |
| Regression tests | Focused local tests (gitignored `tests/`) | Prefer new `tests/test_venue_links_intelligence.py` | No production import of `playground/` |
| Plan narrative | Investigation plan | `.cursor/plans/fix_ei_bags_venue_mislabel_24fabf44.plan.md` | Authority for done-when; live code wins on conflict |
| Discrepancy log style | Recent EI / trading entries | `03_discrepancy_log.md` (prompts 29 / 31) | Behavior + rollback |

**Spike policy:** Do not create a ritual spike to re-prove `*pump` → pumpfun or Bags fallthrough. Those are claim-verified in live helpers. New spike only if claim verification finds an unknown second enqueue path or suffix-contract drift.

## 5) Codebase Anchors (claim-verify before edit)

- `src/degenscope_v2/alerting/venue_links.py` — `resolve_solana_venue_link`, `resolve_solana_venue_link_from_payload`
- `src/degenscope_v2/intelligence/alert_enqueue.py` — `IntelligenceAlertEnqueue` live `alert_queued` append payload
- `src/degenscope_v2/intelligence/alert_contracts.py` — `IntelligenceAlertPayload` fields (`token_address`, `chain_id`, families)
- `src/degenscope_v2/alerting/alert_router.py` — `keyboard_market_link = resolve_solana_venue_link_from_payload(...)`; intelligence keyboard arm; SCOPE_REVIEW `market_link` arm (contrast only)
- `src/degenscope_v2/alerting/message_formatter.py` — `create_intelligence_alert_keyboard`, scope keyboard venue URL construction (bags.fm vs pump.fun coin URL)
- `src/degenscope_v2/contracts/launchpad_mint_shape.py` — `infer_launchpad_from_mint_suffix`
- `src/degenscope_v2/trading/venue_resolution.py` — `resolve_execution_venue` suffix-first order (Pattern reference; do not rewrite)
- `src/degenscope_v2/scopedex/worker.py` — requalification `market_link` stamp; lineage `primary_launchpad_id` / `launchpad_id` on ScopeDex alerts
- `Resources/prompts/production_integrity_remediation/31_trading_venue_settle_cu_slippage_robustness.md` — discovery lane ≠ execution venue
- `Resources/prompts/production_integrity_remediation/29_event_intelligence_move_confirmed_identity_and_arm_delivery_hardening.md` — EI delivery constraints (do not reopen)
- `AGENTS.md` / `CLAUDE.md` — style, spikes-first, verification gate
- Style / typing: `pyproject.toml` (strict mypy, Ruff, Black 88)

## 6) External Dependencies and Integration

- **Telegram keyboard URLs:** Existing formatter constructs `https://bags.fm/{mint}` vs `https://pump.fun/coin/{mint}` from the resolved `market_link` literal. No new external API.
- **Mint-suffix contract:** Sole authority for suffix→launchpad mapping remains `infer_launchpad_from_mint_suffix` (Solana + BSC rules already encoded there). Keyboard Solana venue literal is only `bags` \| `pumpfun`.
- **Argus budget:** EI continues to resolve budget with platform / `route_platform` scopedex semantics already used in `alert_enqueue`. Do not retarget budget to pumpfun/bags when stamping keyboard fields.
- **Buy callbacks:** Amount-only buy callbacks remain mint+amount; they must continue to resolve execution venue via trading stack, not keyboard button label.
- **Config:** No new YAML knobs required for this slice unless claim verification finds an existing typed flag that already gates venue-link behavior (do not invent a feature flag without evidence).
- **Secrets / logging:** No secrets. Prefer structured low-cardinality fields if adding logs (for example inferred launchpad id / evidence_source=suffix|launchpad|default). Do not log full sensitive payloads.

## 7) Scope Contract

### In scope

- Mint-suffix authority + `intelligence_alert` nest awareness in shared Solana keyboard venue helper
- EI `alert_queued` producer stamp of `market_link` and inferred launchpad ids when known
- Focused regression tests for EI-shaped payloads and trade-suffix guard
- Discrepancy log + mandatory source gates

### Out of scope

- Changing EI family modes, Argus caps, or `route_platform=scopedex` meaning
- Prompt 29 identity / ARM delivery changes
- Prompt 31 trade resolver redesign or unresolved→aggregator semantics on keyboards
- Message body product-label taxonomy rewrite
- Schema / migration work
- Broad keyboard redesign beyond venue deeplink correctness

### Non-goals

- Making Bags disappear for true unknown Solana mints (no suffix, no launchpad evidence)
- Using keyboard `market_link` as execution venue
- Inventing a second suffix table or “EI-only” venue enum

## 8) Behavior Contract

Implement in dependency order. Each change must keep **Pattern reference** as the implementation authority. Do not show or rely on pasted code from this prompt — re-read live functions.

### Change 1: Claim-verify keyboard and enqueue control flow before coding

- **Current:** Investigation claims EI enqueue omits venue fields; venue helper Bags-defaults; router feeds resolver into intelligence keyboard; trade path is suffix-first.
- **Required:** Same-day full-function reads of every anchor in §5 implicated by Changes 2–5. Confirm there is not a second live EI Telegram enqueue path that bypasses `IntelligenceAlertEnqueue`. Confirm EI keyboard still uses `resolve_solana_venue_link_from_payload` (not SCOPE_REVIEW’s direct `payload["market_link"]` read). Only then implement.
- **Pattern reference:** Prompt 31 Change 1 / Mandatory Claim Verification Gate; Investigation Findings Matrix above.
- **Spike / evidence:** `EI-VENUE-01`…`10`; plan authority; no ritual spike.

### Change 2: Harden shared Solana keyboard venue resolution (`venue_links`)

- **Current:** Launchpad / dex / product_label (+ Pump nests / `PUMP_` trigger) only; no mint; no `intelligence_alert` walk; Bags fallthrough.
- **Required:**
  1. Extend `resolve_solana_venue_link` to accept optional mint and chain_id (or equivalent claim-verified parameters) without breaking existing call sites that pass only launchpad/product fields.
  2. When mint is present, call `infer_launchpad_from_mint_suffix` with chain defaulting to Solana when chain is absent **only if** that matches existing call-site norms after claim verification — do not invent cross-chain keyboard behavior for non-Solana.
  3. Map inferred `pumpfun` / `pumpswap` → keyboard literal `pumpfun`; inferred `bags` → `bags`.
  4. Precedence aligned with trade-resolver spirit: **suffix first**, then existing explicit launchpad / primary_launchpad / dex / product_label rules, then Bags default for true unknowns.
  5. In `resolve_solana_venue_link_from_payload`: extract mint from top-level `token_address` / `mint` and from nested `intelligence_alert` (and continue existing ScopeDex/Pump nest walks for launchpad/product fields). Pass mint/chain into `resolve_solana_venue_link`.
  6. Preserve existing `PUMP_` trigger short-circuit and Pump product_label behavior.
  7. Do not expand keyboard literal beyond `bags` \| `pumpfun`. Do not implement unresolved→aggregator here.
- **Pattern reference:** `trading/venue_resolution.resolve_execution_venue` suffix-first order; existing nested payload walk for `scope_alert` / `pump_*` in the same venue helper; `infer_launchpad_from_mint_suffix` as sole suffix authority.
- **Spike / evidence:** `EI-VENUE-03`, `EI-VENUE-04`, `EI-VENUE-06`, `EI-VENUE-07`, `EI-VENUE-08`.

### Change 3: Stamp EI `alert_queued` venue / launchpad fields (producer)

- **Current:** Successful EI enqueue payload omits keyboard venue and launchpad identity fields while setting `route_platform=scopedex`.
- **Required:**
  1. On the live `alert_queued` append path in `IntelligenceAlertEnqueue`, when `token_address` and `chain_id` are present, derive inferred launchpad via `infer_launchpad_from_mint_suffix`.
  2. Set top-level `market_link` to the shared keyboard venue literal produced by `resolve_solana_venue_link` (after Change 2), using mint/chain and inferred launchpad as inputs so producer and consumer cannot diverge.
  3. When inference is non-null, also set top-level `launchpad_id` and `primary_launchpad_id` to the inferred id so the existing top-level launchpad reads in `resolve_solana_venue_link_from_payload` remain honest even if a future edit weakens mint threading.
  4. Keep `route_platform: "scopedex"` and existing Argus budget resolution unchanged — discovery/budget lane is not trade venue and not a reason to Bags-default keyboards.
  5. Do not change preview-only / suppressed / budget-exhausted paths beyond what claim verification shows is necessary for payload consistency (prefer stamping only on the actual Telegram enqueue append unless a shared payload builder already exists and is the smaller seam).
- **Pattern reference:** ScopeDex requalification / lineage stamping of `market_link` and `primary_launchpad_id` / `launchpad_id` on `alert_queued`; prompt 31 rule that `scopedex` is not execution venue.
- **Spike / evidence:** `EI-VENUE-02`, `EI-VENUE-05`, `EI-VENUE-PRIOR-03`.

### Change 4: Focused regression tests

- **Current:** No focused test proving EI-shaped sparse payloads resolve pumpfun keyboard venue for `*pump` mints.
- **Required tests (names flexible; behaviors mandatory):**
  1. `resolve_solana_venue_link_from_payload` with an EI-shaped payload: nested `intelligence_alert.token_address` ending in pump suffix, `trigger=SOCIAL_MOVE_CONFIRMED` (or Early), **no** launchpad / product_label / market_link fields → `pumpfun`.
  2. Same shape with Bags-suffix mint → `bags`.
  3. Trade-path guard: `resolve_execution_venue` (or the store-backed wrapper’s pure core) for a `*pump` mint with discovery-like platform label still resolves pumpfun execution — not Bags (guards against accidental coupling if someone later copies `route_platform=scopedex` into trade code).
  4. Optional narrow assert: intelligence/scope keyboard builder with `market_link=pumpfun` yields a pump.fun coin URL and not bags.fm for that mint.
- **Pattern reference:** Existing focused intelligence / trading test style under local `tests/`; do not import `playground/`.
- **Spike / evidence:** `EI-VENUE-01`, `EI-VENUE-07`, `EI-VENUE-08`; Changes 2–3.

### Change 5: Discrepancy log + gates

- **Current:** No discrepancy entry for EI keyboard Bags-default on sparse payloads.
- **Required:**
  1. Add a dated discrepancy-log entry describing prior Bags keyboard default for EI alerts lacking launchpad fields; fix via mint-suffix authority in `venue_links` + EI enqueue stamping; trade venue unchanged (already suffix-first); rollback = revert the two modules / tests (Bags-default keyboard is not an acceptable “feature rollback”).
  2. Run mandatory gates for Python source changes and focused pytest for the new/changed tests.
- **Pattern reference:** Discrepancy entries for prompts 29 and 31 in `03_discrepancy_log.md`.
- **Spike / evidence:** Plan verification section; `EI-VENUE-*` closure.

## 9) Input / Output Contracts

- **Inputs (keyboard resolution):** Alert queue payload dict; optional trigger string; mint candidates from top-level and nested view models (`token_address`, `mint`); optional `chain_id`; optional launchpad / dex / product_label fields already supported today.
- **Outputs (keyboard resolution):** Literal Solana venue link `bags` \| `pumpfun` only.
- **Inputs (EI enqueue stamp):** `IntelligenceAlertPayload.token_address`, `chain_id`, existing enqueue payload keys.
- **Outputs (EI enqueue stamp):** Same `alert_queued` event with additional top-level `market_link` and, when inferred, `launchpad_id` / `primary_launchpad_id`; unchanged `route_platform=scopedex` budget identity.
- **External dependencies:** None beyond existing Telegram send path and mint-suffix contract helper.
- **Config / integration:** No new secrets. Argus budget call sites remain scopedex. Buy execution remains trading venue resolver.

## 10) Implementation Rules

- Cite `AGENTS.md` / `CLAUDE.md`: absolute `degenscope_v2.*` imports, Python 3.12 typing, strict mypy, Black/Ruff 88, structlog stable event names when logging.
- Prefer promoting `infer_launchpad_from_mint_suffix` and existing venue helper over new abstractions or parallel suffix maps.
- One shared keyboard venue helper; do not fork EI-specific Bags/Pump URL builders.
- Do not await network inside SQLite `transactional()` locks (enqueue path must stay within existing PersistenceStore patterns).
- Do not treat investigation line numbers as permanent anchors — re-read whole functions.
- Do not import `playground/` from production code.
- Spikes answer unknowns; tests verify the final contract after implementation.

## 11) Soak / regression checklist (post-implement)

1. Next live or replayed `SOCIAL_MOVE_CONFIRMED` / `SOCIAL_CATALYST_EARLY` for a Solana `*pump` mint shows Pump.fun keyboard venue, not Bags.
2. A Solana `*bags` mint on the same EI keyboard path shows Bags.
3. Manual buy from that EI alert still resolves execution venue pumpfun (or pumpswap lifecycle per prompt 31) — not Bags solely because `route_platform=scopedex`.
4. ScopeDex / Pump attention keyboards that already resolved correctly remain green under focused tests / smoke.
5. Argus budget accounting for EI alerts still uses scopedex platform identity.

## 12) Acceptance Evidence Contract

In completion chat (forensic narrative in chat; machine-readable only under `playground/out/` if a new spike was truly required):

1. Requirement traceability table: every `EI-VENUE-*` finding + Changes 1–5 → files → tests → residual gaps
2. Explicit confirmation keyboard resolution is suffix-first and walks `intelligence_alert`
3. Explicit confirmation EI enqueue stamps `market_link` + launchpad ids when inferred, while `route_platform` remains scopedex
4. Explicit confirmation trade venue guard test still routes `*pump` to pumpfun
5. Commands + results for focused pytest, `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` (or scoped mypy paths plus full gates as required by AGENTS.md — report any skip with cause)
6. Discrepancy-log entry with rollback
7. Final verification summary per `AGENTS.md` task completion gate
8. List any claim-verification discrepancies found before coding

## 13) Deliverables

- Hardened `alerting/venue_links.py` (mint-suffix authority + `intelligence_alert` awareness)
- EI `alert_queued` venue/launchpad field stamping in `intelligence/alert_enqueue.py`
- Focused regression tests under `tests/`
- Discrepancy-log entry
- Completion-chat findings traceability (no markdown forensic dump under `playground/out/`)

## 14) Out-of-Scope Guardrails

- Do not rename EI `route_platform=scopedex` “to fix Bags”
- Do not Bags-default trade venue again
- Do not reopen prompt 29 identity / ARM delivery
- Do not change message body format for this incident
- Do not add intelligence-side Twitter monitor mutation
- Do not ritual-spike suffix mapping already owned by `launchpad_mint_shape.py`

## 15) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-open and grep-verify every module, function, config key, trigger name, payload field, and test name cited in this prompt against the **live tree** (same day). Prefer full-function reads over trusting any line numbers in prior chat, the plan file, or this prompt.
2. Confirm `IntelligenceAlertEnqueue` is still the live path that appends EI `alert_queued` for Early / Move confirmed Telegram delivery, and that the append payload still omits `market_link` / launchpad ids unless already fixed.
3. Confirm `alert_router` still sets intelligence keyboard `market_link` from `resolve_solana_venue_link_from_payload`, and that this differs from the SCOPE_REVIEW arm’s direct `payload.get("market_link")` read.
4. Confirm `resolve_solana_venue_link_from_payload` still lacks `intelligence_alert` nest walk and mint-suffix authority, and that `resolve_solana_venue_link` still Bags-defaults when pump signals are absent.
5. Confirm `infer_launchpad_from_mint_suffix` still returns `pumpfun` for Solana `*pump` and `bags` for Solana Bags-suffix mints.
6. Confirm `resolve_execution_venue` remains suffix-first and that this prompt will not modify trade Bags/aggregator semantics except via a focused non-regressing guard test.
7. Confirm ScopeDex still stamps launchpad and/or `market_link` on at least one `alert_queued` path usable as the producer Pattern reference.
8. Confirm keyboard builders still map `market_link=pumpfun` → pump.fun coin URL and default/Bags → bags.fm.
9. Confirm Argus budget in EI enqueue still uses scopedex platform / `route_platform` and must remain so after stamping keyboard fields.
10. Flag any discrepancy, rename, missing second enqueue path, or architectural uncertainty in the completion chat **before** editing. If a claim cannot be verified, stop and ask — do not invent a parallel suffix table, retarget EI budget to pumpfun/bags, or “fix” trade routing by reading keyboard labels.
11. After the diff, re-read this scope contract and refuse creep into EI scoring, prompt 29 identity gates, ScopeDex enrich, capital policy, or trading resolver redesign.

This verification layer exists to catch stale incident notes and “just default Bags” / “route_platform means venue” shortcuts before they become operator-trust or trading regressions.
