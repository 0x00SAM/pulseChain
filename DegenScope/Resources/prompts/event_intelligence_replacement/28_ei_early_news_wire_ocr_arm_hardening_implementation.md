# TASK TITLE: Event Intelligence Early Admit Hardening (Role S Skip, OCR Identity, News-Wire Raise-Bar)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_28`
- **Task Type:** `implementation` (spikes-first; prior live spikes already exist and must be re-run / extended before production defaults)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding behavior contract)
  - Prior investigation artifacts listed in Spike Reference Matrix
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (Python style, spikes-first, PersistenceStore/Redis authority, task completion verification gate)
  - Frozen Role S / media / dossier contracts from prompts `08a`, `08d`, `16b` (do not reopen those prompt versions unless a discrepancy forces it)
- **Depends on:** Event Intelligence sole-owner cutover already landed (`20`/`21` lineage); does **not** depend on Pump Attention prompt `27`
- **Parallel track:** none that edits `DecisionAggregator._decide_outcome`, media fusion identity, or `IntelligenceAlertEnqueue` Early mapping in the same files without coordination
- **Finding coverage:** `EI-EARLY-01` … `EI-EARLY-12` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:** `SOCIAL_CATALYST_EARLY` (and arm paths that map to it) stop firing on news-wire / chart-OCR / Role-S-skipped false positives, while preserving exact-CA and meme/media low-cap true positives (including thin-caption high-profile meme posts). Role A and CandidatePolicy remain dossier-free. Role S `author_context` stays descriptive only.
- **Allowed production change:**
  - `src/degenscope_v2/intelligence/interpretation/` (aggregator, pipeline association stems / linker inputs as needed)
  - `src/degenscope_v2/intelligence/media/` (fusion / observation merge identity tiering only; not a new vision model)
  - `src/degenscope_v2/intelligence/event_coordinator.py` (media re-eval / Role S availability handoff if required by Change contracts)
  - `src/degenscope_v2/intelligence/alert_contracts.py` / `alert_enqueue.py` only if Early mapping or claim keys must unify namespaces
  - `src/degenscope_v2/intelligence/author_alpha/` only if Aggregator needs a bounded `account_class` lookup already exposed by `AuthorAlphaService` / dossier cache (no new alert_prior policy fields)
  - `src/degenscope_v2/core/config.py` + `config/config.yaml` for typed raise-bar / OCR identity knobs with rollback flags
  - Optional operator dossier row update under `config/intelligence/author_dossiers_sanitized.json` for Cointelegraph summary richness (forbidden fields still stripped)
  - Focused tests under `tests/`
  - Spike modules under `playground/tests/` and machine-readable artifacts under `playground/out/ei_gate_contract_spike/`
  - Discrepancy log entry in this series `03_discrepancy_log.md`
- **Out of scope:** injecting full dossiers into Role A or CandidatePolicy; restoring forbidden runtime fields (`alert_prior`, `abstain_bias`) into Groq payloads; blanket OCR disable; requiring `STARTING_MOVE` for all Early; blocking Cointelegraph or news wires wholesale; TwitterFetcher monitor mutation; trading enablement; Pump Attention gate work (`27`); reinventing Role S schema / prompt version

## 2) Objective and Business Context

### Incident that triggered this prompt

Telegram delivered **Early social catalyst** for `$BASE` / mint `DN2PNrZ8Jn65ioJw4QBwXv49j5JiBBL3wPLUDZcrpump` sourced from Cointelegraph tweet `2077715060307243404` (CDN syndication confirmed: Stable/Monad 30-day TVL growth update with a multi-chain TVL chart). Operator reasons included news-wire primary, Role S claim skipped, Role A not relevant, Role S abstain, and arm despite role block.

### What the prior investigation already proved (do not re-derive from scratch)

1. First EI decision on the tweet correctly abstained (`major_asset` / `news_wire_primary` / `major_asset_not_memecoin`).
2. Vision OCR on the chart materialised cashtags (`base`, `ethereum`, `gnosis`, `mezo`, `monad`, `op`) into the observation; media revision re-evaluated under event id namespace `social:` while the first pass used `evt:`.
3. The arming decision recorded Role S lane `skipped` (`role_s_claim_skipped`) while OCR cashtags selected Solana meme MetricBase `$BASE`. Aggregator emitted `arm_despite_role_block` because selected-candidate credibility short-circuits when Role S is skipped.
4. A later Role S SUCCESS on the media revision hash again abstained — after Telegram had already been enqueued.
5. Role S skip was **claim/dedupe logic** (`should_invoke_groq_evaluation` already_evaluated / claim_lost), not Groq pool exhaustion.
6. Author dossiers influence Role S only as descriptive `author_context`. `alert_prior` / `abstain_bias` are stripped at ingest. Role A and CandidatePolicy intentionally receive no dossier. AuthorAlpha does not block Early.
7. Live soak of recent EI deliveries showed the OCR-only cashtag false positive was rare but real; most meme/media true positives already carried text `$ticker` and/or validated exact CA. High-profile meme paths must keep OCR CA and meme/token_logo OCR value.

### Product goal

Keep Early as “credible token-linked chatter before a clear move,” but require that:

- Role S epistemic state is available (or safely reused) before arming when semantics matter;
- vision entities cannot sole-admit Early for chart / news-wire noise;
- news-wire author class and Role A `news_wire_primary` raise the Early bar without forcing Groq abstain from `account_class` alone;
- exact-CA and meme/media low-cap true positives continue to deliver.

### Architectural goal

Extend proven aggregator fail-closed patterns, media two-layer fusion (08d), and descriptive dossier contracts (08a/16b). Do not invent a second policy language, a Role A dossier prompt, or a Redis-authoritative alert decision.

## 3) Investigation Findings Matrix

Treat these as **hypotheses already evidenced**. Re-open cited modules and artifacts before coding. If live code disagrees, stop, record discrepancy, and replan that slice.

| ID | Finding | Evidence (prior investigation) | Artifact / path | Production implication |
| --- | --- | --- | --- | --- |
| `EI-EARLY-01` | Cointelegraph TVL chart tweet is macro/news, not a low-cap call | CDN `tweet-result` for `2077715060307243404`; observation text in SQLite | CDN + `intelligence_observations` | Must not map to Early for Solana meme `$BASE` |
| `EI-EARLY-02` | First decision abstained correctly before OCR cashtags | `intelligence_decisions` `altdec_34b221da…` outcome `abstain`, reasons include `macro_major_asset` / `major_asset_not_memecoin` | SQLite decisions | Media revision must not discard prior epistemic abstain without Role S SUCCESS on the new material hash |
| `EI-EARLY-03` | Vision OCR promoted chart chain labels to cashtags | `intelligence_media_extractions` vision summary + fusion; entities `extraction_method=vision_ocr` | media tables | Chart OCR cashtags must not be first-class sole identity for Early |
| `EI-EARLY-04` | Arm decision used Role S `skipped` + `arm_despite_role_block` | Decision `altdec_a910f98d…`; groq lane status `skipped`; reasons include `role_s_claim_skipped` | SQLite + alert payload | SKIPPED Role S must not arm via selected-only credibility |
| `EI-EARLY-05` | Role S skip is claim/dedupe, not rate limit | `social/groq_eval_claim.py` `should_invoke_groq_evaluation`; later SUCCESS eval on same media hash | store + claim helper | Fix availability/reuse, do not treat as pool exhaustion |
| `EI-EARLY-06` | `_credible_for_arm` returns true whenever `selected` is not None | `DecisionAggregator._credible_for_arm` in `interpretation/aggregator.py` | aggregator module | Narrow credibility when Role S did not SUCCESS |
| `EI-EARLY-07` | Major/protocol hard abstain requires Role S SUCCESS | Aggregator branch `major_asset_or_protocol_no_arm` | aggregator module | SKIPPED bypasses the hard abstain — must close |
| `EI-EARLY-08` | Dual event namespaces `evt:` vs `social:` for one observation | `observation_ingest` vs `web/main.py` media hook / `reevaluate_after_media` | coordinator + ingest | Alert claim / event identity must not allow first-abstain then media-arm double delivery |
| `EI-EARLY-09` | Dossiers are descriptive for Role S only; forbidden policy fields stripped | `author_context_for_groq`; `dossier_ingest._FORBIDDEN_DOSSIER_FIELDS`; Role S system prompt | `role_s.py`, `dossier_ingest.py`, `08a` artifacts | Do not inject dossiers into Role A / CandidatePolicy; Aggregator may read closed `account_class` only |
| `EI-EARLY-10` | Production Groq projection caps `summary_text` at 240 chars while the authoritative Grok dossier authoring contract asks for ≤400 chars; tweet text is never truncated for dossier | `author_context_for_groq` `[:240]`; `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` item 6; 08a artifact still documents ≤240; Role S measured p95 ≈1005 total tokens in `playground/out/role_s_spike/verdict.json` | Align Groq projection + ingest/docs to the ≤400 authoring contract; keep field-local caps; never truncate tweet `text`; record discrepancy vs 08a 240 freeze |
| `EI-EARLY-11` | Live gate spike: combined safe gate suppresses FP corpus and keeps TP cashtag rows | `playground/out/ei_gate_contract_spike/verdict.json` | gate contract spike | Prefer combined contract over single-knob overfit |
| `EI-EARLY-12` | Soak deliveries: OCR-only cashtag FP unique to chart/news-wire; meme TPs usually have text `$`/CA; `_rise` admitted via exact CA | `playground/out/ei_gate_contract_spike/runtime_alert_forensics.json` | runtime forensics | OCR demote must be category/author-gated, not blanket |

## 4) Spike Reference Matrix

| Change area | Spike / artifact (consume or extend) | What to reuse from existing code |
| --- | --- | --- |
| Gate policy bakeoff (FP vs TP) | **Required:** re-run / extend `playground/tests/ei_gate_contract_spike.py` → `playground/out/ei_gate_contract_spike/{gate_contract_results,verdict}.json` | Live Groq Role S/A via `GroqKeyPool.from_env`; CDN syndication; frozen Role S payloads from `playground/out/role_s_spike/role_s_replay.json` rows `EIR-ANSEM-PASS`, `LINGUA-SENDOR-CASHTAG`, `EIR-PROTOCOL-LOWCAP-MENTION`, `EIR-JUPITER-DCA` |
| Role S dossier contract | Consume (do not rewrite Role S system prompt/schema version): `playground/out/role_s_spike/role_s_contract.json`, `payload_ab.json`, `08a_spike_artifact_reference.md` | Descriptive `author_context` only; `account_class` must not force abstain in Groq |
| `summary_text` / token budget | **Required foundational alignment:** `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` (`summary_text: ≤400 chars`); `playground/out/role_s_spike/verdict.json` (`token_p95: 1005`, target 420 was envelope shorthand); `.cursor/plans/event_intelligence_core_b73753b0.plan.md` (TPM reservation ≠ prompt truncation; full payload_v2 required); `.cursor/plans/groq_tpm_vs_context_5421e8cc.plan.md` (pool reserve ~1100/role; notes historical 240 Groq projection); `ei_gate_contract_spike` truncation A/B section | Authoring contract ≤400; production must stop silently clipping operator dossiers at 240; measure prompt_tokens under 400-cap before/after; keep `collision_terms` ≤12 and full tweet `text` |
| Media two-layer fusion | Consume: `08d_spike_artifact_reference.md`, `playground/out/media_evidence_spike/verdict.json` | Text-layer primary; vision supplemental; OCR CAs need TokenIdentity validation; product_ui collision fail-closed already in coordinator |
| Author alpha / dossier store | Consume: `16a`/`16b` prompts; `dossier_ingest.py` forbidden fields | Dossier cache lookup already injected into `InterpretationPipeline` for Role S; HOLD alpha cannot allow/block |
| Stage0 news-wire denylist | Consume: `playground/out/groq_prompt_v2/stage0_author_policy.json` | Cheap author exclusion before Groq remains separate from Aggregator raise-bar; do not conflate denylist with dossier class raise-bar |
| Runtime soak forensics | Consume: `playground/out/ei_gate_contract_spike/runtime_alert_forensics.json` | Confirms meme vs chart OCR patterns on recent deliveries |

Spike rules (mandatory):

- Spikes validate and probe; `tests/` assert the final production contract after implementation.
- Machine-readable JSON under `playground/out/ei_gate_contract_spike/` only; forensic narrative stays in the completion chat.
- Live Groq / CDN probes for gate bakeoffs must not mock or stub provider HTTP when re-validating proposal outcomes.
- Do not promote unspiked numeric or vocabulary changes into production when the existing spike can measure alert outcomes.

## 5) Codebase Anchors

Re-open these before editing. Line numbers go stale; function and module names are the anchors.

**Decision / Early mapping**

- `src/degenscope_v2/intelligence/interpretation/aggregator.py` — `_decide_outcome`, `_credible_for_arm`, Role A/S blocked branches, `arm_despite_role_block`, major/protocol hard abstain
- `src/degenscope_v2/intelligence/alert_contracts.py` — `map_decision_to_family` Early vs Move Confirmed mapping
- `src/degenscope_v2/intelligence/alert_enqueue.py` — LIVE delivery claim keys / enqueue gates
- `src/degenscope_v2/intelligence/enums.py` — `AlertDecisionOutcome`, assessment statuses including SKIPPED

**Role S / Role A / claims**

- `src/degenscope_v2/intelligence/interpretation/role_s.py` — `author_context_for_groq` (live `summary_text` projection cap), `build_role_s_user_payload`, `RoleSEvaluator.evaluate`, `role_s_claim_skipped`
- `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` — authoritative dossier authoring shape including `summary_text: ≤400`
- `playground/out/role_s_spike/verdict.json` — measured Role S token_p95 / budget HOLD notes
- `src/degenscope_v2/social/groq_eval_claim.py` — `should_invoke_groq_evaluation`
- `src/degenscope_v2/social/groq_role_gates.py` — Role A payload builder (no dossier), `news_wire_primary` field parsing
- `src/degenscope_v2/intelligence/interpretation/pipeline.py` — Role S dossier lookup injection, association stems, cashtag merge into linker inputs
- `src/degenscope_v2/intelligence/event_coordinator.py` — exact-CA Role A/S skip, media revision re-eval, product_collision force-abstain

**Media / OCR identity**

- `src/degenscope_v2/intelligence/media/fusion.py` — `fuse_text_and_vision`, vision cashtag merge
- `src/degenscope_v2/intelligence/media/service.py` — `merge_fusion_into_observation`
- `src/degenscope_v2/intelligence/media/vision.py` — `image_category` vocabulary including `chart`, `meme`, `token_logo`, `product_ui`, `whale_alert`, `launch_announcement`
- `src/degenscope_v2/intelligence/material_hash.py` — material hash includes cashtags/cas (media revision trigger)

**Dossier / alpha (read-only unless Aggregator needs existing lookup)**

- `src/degenscope_v2/intelligence/author_alpha/dossier_ingest.py` — forbidden fields set
- `src/degenscope_v2/intelligence/author_alpha/service.py` — dossier cache / lookup used by pipeline
- `config/intelligence/author_dossiers_sanitized.json` — Cointelegraph and VIP rows (`elonmusk`, `realdonaldtrump` as `other`)

**Ingest / namespaces**

- `src/degenscope_v2/intelligence/observation_ingest.py` — `evt:` event id construction
- `src/degenscope_v2/web/main.py` — media revision hook event id `social:` wiring into `reevaluate_after_media`

**Config / style**

- `src/degenscope_v2/core/config.py` — `EventIntelligenceConfig` nested settings patterns
- `config/config.yaml` — `event_intelligence` / alert family modes
- `AGENTS.md` / `CLAUDE.md`

## 6) Scope Contract

### In scope

1. Fail-closed Early/arm when Role S is SKIPPED/claim-lost unless a prior SUCCESS Role S for the same observation (or material-hash reuse policy proven in spike) supplies major/protocol/non-crypto abstain or low-cap allow semantics.
2. Narrow selected-candidate credibility so linker selection alone cannot arm when Role S did not SUCCESS.
3. Category- and author-class-gated OCR identity: chart / news-wire vision cashtags cannot sole-admit Early; preserve meme/token_logo/launch/whale OCR and validated OCR CAs for non-news authors.
4. Deterministic news-wire raise-bar using closed `account_class` from dossier cache and/or Role A `news_wire_primary`, without forcing Groq abstain from `account_class` alone.
5. Prevent dual-namespace media re-eval from delivering Early after an earlier abstain for the same observation without satisfying the new contracts (unify event identity or alert claim key — verify which seam already exists before inventing a third).
6. Align Role S `author_context.summary_text` Groq projection (and any matching ingest/docs constants) to the authoritative ≤400-character dossier authoring contract, with live token measurement against the Role S envelope; keep tweet text fully intact and other field-local caps bounded.
7. Focused tests, discrepancy log, mypy/black/ruff, and re-run of the live gate spike scoreboard after implementation.

### Out of scope

- Role A dossier injection or Role A prompt redesign
- CandidatePolicy dossier gating
- Restoring `alert_prior` / `abstain_bias` as runtime Groq or Aggregator kill switches
- Blanket OCR disable or removing vision from media revision
- Requiring market `STARTING_MOVE` for all Early families
- Wholesale denylist of Cointelegraph / news wires
- Changing exact-CA skip of Role A/S (cost contract from cutover) except where Early admit still needs durable epistemic reuse from a prior SUCCESS on the same observation
- Pump Attention on-chain gate (`27`)

### Non-goals

- A second semantic classifier
- Redis as alert authority
- Per-outlet hardcoded ticker denylists for `BASE` / `BASED` / `OP` / `Monad` (use class + modality contracts instead)
- Turning descriptive Role S `author_context` into alert policy instructions

## 7) Behavior Contract

### Change 1: Re-validate live gate bakeoff before coding production defaults

- **Current:** Prior investigation produced `ei_gate_contract_spike` verdict preferring a combined safe gate; runtime forensics refined OCR demotion to category/author gating.
- **Required:** Re-run or extend the live spike so the scoreboard still shows FP suppression for Cointelegraph / chart / Role-S-skipped / Base-L2 / based-slang cases and TP keep for explicit low-cap cashtag rows (ANSEM, SENDOR, protocol+SENDOR). Add at least one meme/media thin-caption case proving OCR CA or meme-category OCR would still admit under the refined OCR contract. Record machine-readable results under `playground/out/ei_gate_contract_spike/`.
- **Pattern reference:** Existing live Role S replay harness patterns in `playground/tests/role_s_spike/run_role_s_replay.py` (GroqKeyPool.from_env, inter-call pacing, CDN fetch).
- **Spike(s):** `playground/tests/ei_gate_contract_spike.py` and its out artifacts; consume `role_s_replay.json` TP rows; consume `runtime_alert_forensics.json` for soak shapes.
- **Code blocks to re-open:** spike module; `role_s_spike/common.py` parse/normalize helpers; production `author_context_for_groq` / `build_role_s_user_payload` for payload parity.

### Change 2: Role S SKIPPED / claim-lost must not arm Early via selected-only credibility

- **Current:** Role S evaluator returns SKIPPED with `role_s_claim_skipped` when Groq claim is denied. Aggregator treats abstain-like SKIPPED as role block, then `_credible_for_arm` still returns true if a TokenCandidate is selected, emitting `arm_despite_role_block` and enabling Early mapping.
- **Required:** When Role S status is SKIPPED (or equivalent claim-lost skip assessment), do not `ARM_FOR_MARKET` / map to `SOCIAL_CATALYST_EARLY` solely because a candidate is selected. Prefer, in verified order: reuse prior SUCCESS Role S assessment for the same observation when the only material change is vision cashtag enrichment; or wait/join the in-flight evaluation for that material hash if the coordinator already has a seam; or abstain/fail-closed for Early until Role S SUCCESS exists. Exact-CA paths that intentionally skip Role S remain valid for alert_now when exact CA identity is present — do not break that cutover cost contract; the fail-closed rule targets skipped Role S **without** exact-CA force identity.
- **Pattern reference:** Aggregator major/protocol hard abstain on Role S SUCCESS; coordinator exact-CA skip already documented in discrepancy log / `event_coordinator.py`; media product_collision force-abstain post-interpret in `reevaluate_after_media`.
- **Spike(s):** `CT_ROLE_S_SKIPPED_OCR_SELECTED` case in `ei_gate_contract_spike` verdict; SQLite incident decisions for tweet `2077715060307243404`.
- **Code blocks to re-open:** `aggregator.py` `_decide_outcome` / `_credible_for_arm`; `role_s.py` SKIPPED assessment; `groq_eval_claim.py`; `event_coordinator.py` media re-eval and exact-CA skip.

### Change 3: Preserve and reuse prior epistemic Role S across media revisions

- **Current:** Text-only pass can abstain with `major_asset`; media revision changes material hash, may skip Role S, and arms under `social:` event id.
- **Required:** If a prior SUCCESS Role S for the observation already established `semantic_target` in `{major_asset, protocol_product, non_crypto}` (or equivalent hard-abstain reasons already used by Aggregator), media-revision re-eval must not arm Early until a new Role S SUCCESS on the new material hash explicitly overturns that with `specific_low_cap_token` plus text or validated-CA identity. Persist enough state to make reuse durable across the media hook (verify existing decision/event revision tables before adding schema).
- **Pattern reference:** Material revision hashing and observation revision append; intelligence decision / event revision recording already used for audit; media revision claims in coordinator/repository.
- **Spike(s):** incident timeline in investigation (first abstain then arm then later abstain); gate spike `B_reuse_prior_role_s` / combined gate.
- **Code blocks to re-open:** `material_hash.py`; `event_coordinator.reevaluate_after_media`; `intelligence_repository` decision/event revision APIs; Aggregator inputs available on re-eval.

### Change 4: Category- and author-class-gated OCR identity (no blanket demote)

- **Current:** Vision cashtags merge into observation cashtags and are treated as explicit cashtag identity for the linker, including `image_category=chart` labels on news wires.
- **Required:** Implement an identity tier so that vision-only cashtags cannot sole-establish Early-admissible selected identity when either `image_category` is `chart` or dossier/account class is `news_wire` (and optionally `exchange` if already a closed account_class value in dossier schema). Preserve vision cashtag / brand identity for categories in the 08d vocabulary that represent meme/token surfaces (`meme`, `token_logo`, `launch_announcement`, `whale_alert`) for non-news authors. Always preserve validated OCR contract addresses as CA identity after existing TokenIdentity validation. Text-layer cashtags and text CAs remain primary. Product UI collision fail-closed remains.
- **Pattern reference:** 08d two-layer fusion (text primary, vision supplemental); coordinator `product_collision` force-abstain; TokenIdentity CA validation already required for OCR addresses in 08d consumer contract.
- **Spike(s):** `runtime_alert_forensics.json` (chart FP vs meme TPs); media evidence verdict; extend `ei_gate_contract_spike` with a meme/OCR-CA keep case.
- **Code blocks to re-open:** `media/fusion.py`, `media/service.py`, `media/vision.py` category field; `pipeline.py` association stems / cashtag inputs to `token_linker.py`; linker `has_explicit_cashtag` semantics.

### Change 5: Deterministic news-wire raise-bar (Aggregator), not Role A dossier injection

- **Current:** Role A can emit `news_wire_primary` but Aggregator does not use it as an Early raise-bar. Dossier `account_class=news_wire` is descriptive for Role S only. Runtime shows Role A already blocked Cointelegraph relevance without dossier, while Early still armed later via SKIPPED+OCR.
- **Required:** At Aggregator (or Early mapping immediately after decision), if Role A `news_wire_primary` is true **or** cached dossier `account_class` is in a closed raise-bar set that at minimum includes `news_wire` (verify exact enum/string values in dossier ingest / Role S account_class vocabulary), then Early/arm requires Role S SUCCESS with `semantic_target=specific_low_cap_token`, non-abstain, and text cashtag or validated CA identity. Do not force Role S abstain from `account_class` alone. Do not inject dossier into Role A payloads. Do not restore `alert_prior`.
- **Pattern reference:** Aggregator hard abstain branches for major/protocol/non_crypto on Role S SUCCESS; CandidatePolicy content-exclusion author denylist as a separate ingress control; 08a descriptive dossier rule.
- **Spike(s):** `D_news_wire_raise_bar` and `E_combined_safe` in gate spike; news-wire abstain volume in runtime forensics; Cointelegraph dossier row in sanitized JSON.
- **Code blocks to re-open:** `aggregator.py`; Role A assessment model fields; `AuthorAlphaService` / dossier lookup already used by pipeline; `alert_contracts.map_decision_to_family`.

### Change 6: Dual event namespace / alert claim hygiene for media re-eval

- **Current:** Webhook path uses `evt:{observation_id}`; media revision re-eval uses `social:{observation_id}`; alert dedupe keys include `event_id`, so first abstain and later arm can both proceed.
- **Required:** After verifying live claim key construction in `alert_enqueue.py` and event id assignment in ingest/coordinator/main, unify so one observation cannot deliver Early twice across namespaces, and so media re-eval cannot ignore Change 2–5 contracts. Prefer the smallest seam: shared claim key on observation_id+family, or single event id for media revisions — choose the option that matches existing persistence invariants after reading the code.
- **Pattern reference:** Existing Redis/SQLite alert claim patterns in `alert_enqueue.py`; media revision claim helpers already preventing duplicate media processing.
- **Spike(s):** incident dual decisions under `evt:` and `social:`; runtime forensics.
- **Code blocks to re-open:** `observation_ingest.py`; `web/main.py` media hook; `event_coordinator.reevaluate_after_media`; `alert_enqueue.py`.

### Change 7: Authoritative `summary_text` Groq projection budget (foundational; not optional)

This change is **required**. Do not defer it, do not treat it as a soft cleanup, and do not rediscover the cap from first principles. Prior authoring and token-budget work already define the contract; production is currently misaligned.

- **Current (repo-verified mismatch):**
  - Operator/Grok dossier **authoring** contract states `summary_text: ≤400 chars, decision-relevant only` in `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md`.
  - Production Groq projection in `author_context_for_groq` silently clips with `[:240]`, and `08a_spike_artifact_reference.md` / several follow-on prompts still document ≤240.
  - `collision_terms` remain capped at 12 items; affiliations/known_products at 8 — field-local caps, not a total-payload trim that sacrifices tweet text.
  - Tweet `text` in the Role S lean payload is **full** by 08a contract; there is no “shrink dossier to protect tweet” budgeter — the risk is the opposite: short tweets still lose dossier tail at 240.
  - Role S live envelope from `playground/out/role_s_spike/verdict.json`: `token_p95: 1005` with historical `token_target: 420` marked HOLD/non-blocking. Core plan and TPM plan state that **TPM pool reservation is not prompt truncation** and production must wire full payload_v2 (p95 ~1005; reserve ~1100), not omit context to chase the old 400–420 shorthand.
  - Incident probe: fresh Cointelegraph summary (~387 chars) loses the “neutral-to-informative / noise for low-cap” clause after 240; 240 vs full A/B on that tweet kept the same Role S semantic target, so truncation is not the primary FP root cause — but it **is** a contract bug that discards operator-authored classification context the Grok request already budgets for.

- **Required:**
  1. Make the Groq-facing `summary_text` projection cap **400 characters**, matching the authoritative Grok dossier authoring contract. Update production `author_context_for_groq` and any duplicated projection in spike/common helpers that still hardcode 240 so playground and production stay aligned.
  2. Keep `collision_terms` ≤12 and affiliations/known_products ≤8 unless a named spike proves a different field-local bound; do not invent a total-user-JSON character budget that truncates tweet `text`, quoted/reply context, or entities.
  3. Before shipping, re-measure live Role S `usage.prompt_tokens` / `total_tokens` on: (a) 08a critical regression rows with author_context present, and (b) a news-wire row using a ≥240 and ≤400 char summary. Confirm totals remain consistent with the measured Role S envelope (p95 ~1005 class; pool reserve ~1100). If measured tokens materially exceed the reserved estimate used by `GroqKeyPool` for Role S, update the **reservation/estimate** — do not re-clip `summary_text` below 400 to “make the old estimate look right.”
  4. Record the 08a-document ≤240 vs authoring ≤400 discrepancy in `03_discrepancy_log.md` with rollback (temporary config/constant back to 240 only if live TPM exhaustion is proven — not as the default).
  5. Optionally refresh the Cointelegraph sanitized dossier `summary_text` to the operator’s fuller ≤400 text **without** forbidden runtime fields (`alert_prior`, etc. remain stripped / folded into prose only if already the ingest pattern).
  6. Extend `ei_gate_contract_spike` truncation section so it asserts: full tweet text intact; summary sent length ≤400; summaries between 241 and 400 are not clipped to 240; TP critical rows still pass under the 400 cap.

- **Pattern reference:** Field-local projection in `author_context_for_groq` (not a global tokenizer trim); Role S lean payload_v2 full-text rule from 08a; TPM accounting vs prompt richness separation in `event_intelligence_core` / `groq_tpm_vs_context` plans; Grok batch dossier authoring in `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md`.
- **Spike(s) / authoritative docs (must review before editing):**
  - `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` — `summary_text: ≤400`
  - `playground/out/role_s_spike/verdict.json` — `token_p95`, budget HOLD notes
  - `playground/out/role_s_spike/role_s_contract.json` / `08a_spike_artifact_reference.md` — current documented 240 (stale vs authoring)
  - `.cursor/plans/event_intelligence_core_b73753b0.plan.md` — full payload_v2; reservation ≠ truncation
  - `.cursor/plans/groq_tpm_vs_context_5421e8cc.plan.md` — ~1100 Role S reserve; historical 240 projection note
  - `playground/out/ei_gate_contract_spike/gate_contract_results.json` — truncation_probe / summary A/B already collected
- **Code blocks to re-open:** `src/degenscope_v2/intelligence/interpretation/role_s.py` (`author_context_for_groq`); `playground/tests/role_s_spike/common.py` if it duplicates the 240 clip; `dossier_ingest.py` only if a stored-length validation exists (verify — do not invent); `GroqKeyPool` / Role S estimated_tokens call sites if reservation must track measured prompt size; `config/intelligence/author_dossiers_sanitized.json` for optional Cointelegraph summary refresh; discrepancy log.

### Change 8: Tests, discrepancy log, verification

- **Current:** Tests cover Role S descriptive dossiers and aggregator major-asset SUCCESS paths; they do not assert SKIPPED+OCR cannot Early, nor chart/news-wire OCR sole-identity deny, nor news-wire raise-bar keep of protocol+explicit cashtag TPs.
- **Required:** Focused tests for: SKIPPED Role S + OCR cashtag selected → no Early; prior major_asset SUCCESS reused across media revision → no Early; chart/news-wire vision-only cashtags → no Early; meme/token_logo or validated OCR CA for non-news author → still admissible; news_wire raise-bar blocks Early without text identity; protocol_official + explicit `$SENDOR`-class text cashtag still arms/alerts per existing TP contract; exact-CA skip path still alerts; `author_context_for_groq` retains summaries up to 400 characters and never clips tweet `text` to protect dossier. Run mypy/black/ruff on `src/`. Update `03_discrepancy_log.md` with evidence, defaults, 240→400 alignment, and rollback flags. Completion chat must include AGENTS.md requirement-traceability table and final verification summary. Re-run live gate spike scoreboard post-fix including summary-cap token measurements.
- **Pattern reference:** Existing intelligence aggregator / media / alert contract tests under `tests/`; series discrepancy log format.
- **Spike(s):** post-implementation `ei_gate_contract_spike` verdict must remain `proceed` with FP suppressed and TP kept under the refined OCR contract.
- **Code blocks to re-open:** relevant `tests/test_intelligence_*`; `03_discrepancy_log.md`.

## 8) Input / Output Contracts

### Early admit inputs (logical)

- Social observation (text, text-layer cashtags/CAs, optional media fusion outputs with `image_category`, vision cashtags, validated OCR CAs).
- Role A assessment when evaluated (including `news_wire_primary`, `crypto_trading_relevant`, abstain).
- Role S assessment when evaluated (status SUCCESS/SKIPPED/FAILED/UNAVAILABLE, `semantic_target`, abstain, risk flags).
- Optional prior SUCCESS Role S for the same observation.
- Optional dossier cache projection limited to closed `account_class` (and only fields already allowed in sanitized dossiers).
- Selected TokenCandidate from linker (association basis, identity).
- Market timing / movement fields already used by `map_decision_to_family` (do not redefine Early as Move Confirmed).

### Early admit outputs (logical)

- Decision outcome suitable for product mapping: abstain vs arm_for_market vs alert_now per existing enums.
- Stable reason codes for new deny paths (low-cardinality; examples only if implemented branches exist after code confirmation: role_s_skipped_no_arm, prior_role_s_major_asset_block, ocr_chart_identity_blocked, news_wire_raise_bar_blocked).
- No Telegram Early when contracts fail; research persistence of observations/decisions may continue.
- Structured logs for suppress/raise-bar hits without high-cardinality mint labels as metric dimensions.

### External dependencies

- Live Groq for spike re-validation (existing key pool env vars).
- CDN syndication for tweet text probes in spikes.
- Dex/pair verification only via existing linker/market paths (no new provider).
- Dossier JSON ingest already lifecycle-owned; no TwitterFetcher monitor APIs.

## 9) Integration and Configuration Considerations

- SQLite remains durable authority; Redis remains optional acceleration for Groq claims and alert dedupe only — never the sole Early authority.
- Do not await Groq or media HTTP inside `PersistenceStore.transactional()`.
- Exact-CA Role A/S skip remains a cost/latency contract; Early hardening must coexist with it.
- `SOCIAL_CATALYST_EARLY` may stay LIVE in `alert_family_modes`; quality is admit-side, not a silent family disable.
- Multi-chain: do not hardcode Solana-only OCR/CA rules into shared identity helpers; reuse TokenIdentity chain-aware validation already required by 08d.
- Preserve Bags Social Lead, catalyst cluster, and Pump Attention paths untouched.
- Operator denylist (`blocked_authors.json`) remains separate from news-wire raise-bar.

## 10) Implementation Rules

1. Re-run / extend live spikes before locking production defaults for OCR category sets and raise-bar vocabulary.
2. Prefer extending Aggregator / fusion / claim seams over new parallel policy engines.
3. Keep Role S `author_context` descriptive; keep Role A and CandidatePolicy dossier-free.
4. OCR changes must be category/author-gated to protect meme/media true positives.
5. Absolute package imports, strict typing, structlog event names, Pydantic config for new knobs.
6. Follow AGENTS.md task completion verification gate (traceability table + mypy/black/ruff + focused tests).
7. Forensic narrative in completion chat only; machine-readable spike JSON under `playground/out/ei_gate_contract_spike/`.

## 11) Acceptance Criteria

1. Replayed Cointelegraph chart incident class cannot enqueue `SOCIAL_CATALYST_EARLY`.
2. Role S SKIPPED without exact-CA force identity cannot arm Early via selected candidate alone.
3. Prior major/protocol/non-crypto Role S SUCCESS blocks media-revision Early until overturned by Role S SUCCESS + text/CA identity.
4. Chart/news-wire vision-only cashtags cannot sole-admit Early; meme/token_logo/OCR-CA paths for non-news authors still can.
5. News-wire raise-bar does not block protocol_official + explicit low-cap text cashtag TP rows from the 08a critical set.
6. Exact-CA alert_now path remains functional in focused tests.
7. `author_context.summary_text` Groq projection allows up to 400 characters per Grok dossier authoring contract; tweet `text` remains untruncated; live Role S token usage on critical rows remains within the measured envelope / updated pool reservation; discrepancy vs prior 240 freeze is logged.
8. Live gate spike post-fix: FP suppressed, TP kept, meme/OCR-CA keep case passes.
9. mypy/black/ruff clean for changed Python; discrepancy log updated with rollback.

## 12) Rollback

- Config flags disabling news-wire raise-bar and/or OCR identity gating (names must match implemented knobs).
- If needed, temporarily set `SOCIAL_CATALYST_EARLY` family mode to shadow/off only as emergency operator action — not the primary rollback (prefer gate flags).
- Summary projection: rollback constant/config from 400 → 240 only if live evidence shows Role S TPM exhaustion attributable to the longer summaries after pool reservation was updated — not because of preference for the stale 08a document.

## 13) Deliverables

1. Production code/config implementing Changes 2–7 (Change 7 is mandatory foundational alignment).
2. Updated/extended spike artifacts under `playground/out/ei_gate_contract_spike/` including summary_text 400-cap token measurements.
3. Focused tests covering Acceptance Criteria (including summary projection ≤400 and no tweet-text clipping).
4. `03_discrepancy_log.md` entry for prompt `28`, including the 08a-240 vs Grok-authoring-400 discrepancy and rollback.
5. Completion chat: investigation confirmation, requirement traceability table, verification summary, residual risks.

## 14) Mandatory Claim Verification Gate

Before writing a single line of production code, the coding agent must:

1. Re-read this prompt’s Findings Matrix and Spike Reference Matrix.
2. Open every Codebase Anchor module cited for the change about to be edited and confirm module names, function names, assessment status enums, event id prefixes, media `image_category` values, dossier `account_class` vocabulary, and alert claim key construction match live code.
3. Confirm which seams already exist for: prior Role S reuse, media revision claims, alert dedupe keys, dossier cache lookup into Aggregator vs pipeline-only, and exact-CA Role A/S skip.
4. For Change 7 specifically: re-read `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` (≤400), `playground/out/role_s_spike/verdict.json` (token_p95), and the TPM/context plans cited in the Spike Reference Matrix; confirm every live `[:240]` clip site (production and spike helpers); do not treat 08a’s documented 240 as overriding the Grok authoring ≤400 without logging the discrepancy; do not “fix” token pressure by clipping summary below 400 when the correct seam is pool reservation.
5. Re-run or read the latest `ei_gate_contract_spike` verdict and `runtime_alert_forensics.json` and note any soak drift since the investigation.
6. Flag any discrepancy, stale claim, or uncertainty in the completion plan **before** implementing. Do not invent helpers, namespaces, or config keys that are not justified by live code or spike evidence.
7. If a proposed Pattern reference target does not exist or behaves differently than described, stop that slice, record it in the discrepancy log, and choose the nearest proven seam instead of inventing a parallel path.

Every statement in this prompt is intended to be verifiable against the current repository and the listed spike artifacts. Treat unverified assumptions as blockers, not implementation licenses.
