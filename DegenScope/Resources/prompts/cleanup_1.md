# Task: Social / Twitter–Onchain Interface Cleanup (P0–P5)

## Authority and binding contract

You are implementing the verified cleanup plan for **DegenScope-V2-Production** (`degenscope_v2` package, `src/` layout).

**Primary spec (read first, grep-verify before editing):**  
[`.cursor/plans/social_layer_cleanup_audit_7aa8d73f.plan.md`](.cursor/plans/social_layer_cleanup_audit_7aa8d73f.plan.md)

**Style / workflow gates:** [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md), [`pyproject.toml`](pyproject.toml)

**Supplementary context:** [`docs/knowledge-base/07-social-substrate.md`](docs/knowledge-base/07-social-substrate.md), [`Resources/audits/2026_social_market_intelligence_stack_architecture.md`](Resources/audits/2026_social_market_intelligence_stack_architecture.md)

---

## Objective

Clean up the social substrate (`src/degenscope_v2/social/`) and its Groq/deterministic boundary by:

1. **Fixing live F2 false-positive logic** (BYTE/NUTHOUSE incident) before any deletions.
2. **Aggressively removing dormant lanes** (owner directive: no re-spike of retired paths).
3. **Consolidating duplicate stem/news/embed logic.**
4. **Splitting the substrate hub** after behavior is stable.

---

## Owner posture (mandatory)

- **Aggressive removal** of disabled code paths and config flags where superseding paths are functional.
- **Do not re-spike** retired lanes (leading indicator, v1 market intel, Role C1, F2 shadow, outbound search worker).
- **Do not claim** leading indicator was superseded by reverse — it is a **product retire** of a never-enabled lane.

---

## Incident to fix (P0 regression target)

Tweet `2075949469200187884` (`@ponzibaron`, `$NUTHOUSE`) produced a **Cashtag live pair** alert for **BYTE** tokens because:

- Groq Role A passed (`explicit_cashtag_or_ca: true`) — relevance only, not token pick.
- Fuzzy meta matched bigram `"by the"` → stem `byte` (score 127) over `nuthouse` anchor_cashtag (100).
- `rank_pairs_for_stems` globally picked BYTE ticker clones.

SQLite: `cashtags_json: ["NUTHOUSE"]`, `name_stems_json: ["nuthouse"]`.

**P0 must ensure:** explicit `$cashtag` stems win over fuzzy/phrase stems in both stem ranking **and** pair resolution.

---

## Phased scope (strict order)

### P0 — Fix live contradictions (ship first; no deletions yet)

| ID | Action |
|----|--------|
| P0-1 | Enable `forward_f2_disable_fuzzy_without_literal: true` in [`config/config.yaml`](config/config.yaml). In [`signal_ranking.py`](src/degenscope_v2/social/signal_ranking.py): when anchor cashtags exist, prevent `fuzzy_meta_stem` / low-trust `phrase` from outranking `anchor_cashtag`. |
| P0-2 | In [`pair_resolution.py`](src/degenscope_v2/social/pair_resolution.py) `rank_pairs_for_stems`: if cascade includes `anchor_cashtag` / `quoted_cashtag`, restrict global winner to those stems (or apply dominant cashtag boost). |
| P0-3 | Enable `forward_f2_require_cashtag_or_launch_kw: true`. Optionally enable `forward_f2_min_pair_score: 80` only after replay against Jul 9 soak fixtures under `playground/out/` if present. |
| P0-4 | Tighten phrase/bigram extraction in `signal_ranking.py` — block prose bigrams like `and are`, `and you bid`. |
| P0-5 | F2 ranking should trust ingest `row.cashtags` / `row.name_stems`; re-parse only for quoted/syndication text via [`f2_ranking_payload.py`](src/degenscope_v2/social/f2_ranking_payload.py). |
| P0-6 | Add regression tests: NUTHOUSE + `by the` fuzzy noise → nuthouse pair, not BYTE. Extend [`tests/test_f2_narrow_forward.py`](tests/test_f2_narrow_forward.py), [`tests/test_stem_fuzzy.py`](tests/test_stem_fuzzy.py), [`tests/test_f2_pair_resolution.py`](tests/test_f2_pair_resolution.py). |

**P0 gate:** mypy + black + ruff + focused pytest green. **Stop and report** before P1.

---

### P1 — Remove dead / retired components (one sub-phase per commit or PR slice)

Execute in order: **P1-A → P1-B → P1-C → P1-D → P1-E**. Re-run gates after each slice.

#### P1-A — F2 Groq shadow remnants
- Remove `forward_f2_groq_shadow_*` from config + pydantic (including `_sync_groq_intent_aliases` branch that copies shadow model).
- Remove `PersistenceStore.record_f2_groq_shadow_evaluation()` (keep DB table).
- Remove `meta_vocabulary.build_groq_system_prompt()` (zero callers).
- Fix [`tests/test_f2_market_backed_stems.py`](tests/test_f2_market_backed_stems.py) (imports deleted `f2_groq_shadow`).

#### P1-B — v1 Groq Social Market Intel
- **Delete** [`groq_market_intent_gate.py`](src/degenscope_v2/social/groq_market_intent_gate.py).
- Remove `GroqSocialMarketIntelligenceGate` construction from [`web/main.py`](src/degenscope_v2/web/main.py); drop `app.state.groq_market_intel_gate`.
- Remove `groq_gate` param from `SocialSubstrateService`; delete `_evaluate_market_intel_for_row`, `_should_block_on_intel`, F1 intel block path (F1 becomes deterministic-only).
- Rename `groq_social_market_intel_model` → `groq_role_model` (still used by `GroqRoleGates`).
- Remove `groq_social_market_intel_enabled`, `groq_intent_*` aliases, `groq_compact_max_tokens`.
- **Keep:** `groq_key_pool.py`, `groq_eval_claim.py`, `groq_role_gates.py`, `groq_tokens_per_call_estimate`, `groq_queue_limit_per_min`.
- Remove/shrink [`tests/test_groq_market_intent_gate.py`](tests/test_groq_market_intent_gate.py), audit [`tests/test_groq_intel_persistence.py`](tests/test_groq_intel_persistence.py).

#### P1-C — Leading indicator lane (product retire)
- Delete [`leading_indicator.py`](src/degenscope_v2/social/leading_indicator.py) and all orchestration in `substrate_service`.
- Remove `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` from [`alert_router.py`](src/degenscope_v2/alerting/alert_router.py), [`message_formatter.py`](src/degenscope_v2/alerting/message_formatter.py), [`argus_delivery.py`](src/degenscope_v2/alerting/argus_delivery.py), Argus budgets in [`config.py`](src/degenscope_v2/core/config.py).
- Remove leading config keys and `groq_role_gates` leading-indicator lane handling.
- Delete [`tests/test_leading_indicator.py`](tests/test_leading_indicator.py).
- Document retire in [`03_discrepancy_log.md`](Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md).

#### P1-D — Role C1 catalyst corroboration
- Remove `evaluate_role_c1_cluster` from `groq_role_gates.py` and branches in [`cluster_evaluator.py`](src/degenscope_v2/catalyst/cluster_evaluator.py).
- Remove `groq_role_c1_catalyst_enabled` config if code removed.
- Update [`tests/test_catalyst_cluster_evaluator.py`](tests/test_catalyst_cluster_evaluator.py).
- **Keep** deterministic `passes_corroboration_gate` in [`social_evidence_consumer.py`](src/degenscope_v2/catalyst/social_evidence_consumer.py).

#### P1-E — Outbound search worker
- **Delete** [`twitter_search_worker.py`](src/degenscope_v2/social/twitter_search_worker.py) and startup in `web/main.py`.
- **Keep:** [`twitter_search.py`](src/degenscope_v2/social/twitter_search.py), [`catalyst_search_plans.py`](src/degenscope_v2/social/catalyst_search_plans.py), [`search_allowlist.py`](src/degenscope_v2/social/search_allowlist.py), `PersistenceStore.upsert_social_search_request`, **`local_first_meets_threshold`** (no-op while `local_first_search_enabled: false` — do **not** delete).
- Delete [`tests/test_twitter_search_worker.py`](tests/test_twitter_search_worker.py).
- Verify producers in scopedex/pumpfun/catalyst remain gated when `scopesocial_search_enabled: false`.

---

### P2 — Consolidate duplicate logic

- **P2-1:** Single stem regex owner (`social/stem_tokens.py` or extend `stem_extract.py`) — unify `stem_extract`, `signal_ranking`, `stem_fuzzy`, `meta_vocabulary`.
- **P2-2:** `social/news_context.py` for shared news/political heuristics + Role A prompt alignment.
- **P2-4:** Consolidate tweet embed paths in `matching_tweets.py`; preserve `LinkPreviewOptions` in `alert_router`.
- **P2-5:** Dedupe launchpad correlation entry points; **do not delete** [`launchpad_correlation.py`](src/degenscope_v2/social/launchpad_correlation.py).
- **P2-3 / P2-6:** Document materiality gate boundaries; document reverse-only Role B contract.

---

### P3 — Structural refactor (after P0+P1 stable)

Split [`substrate_service.py`](src/degenscope_v2/social/substrate_service.py) (~1,869 LOC) into ingest/forward/movement/groq facade modules; target facade ~400 LOC.  
Defer [`argus_ravn_response.py`](src/degenscope_v2/social/argus_ravn_response.py) split unless time permits.

---

### P5 — Tooling and docs

```bash
poetry add --group dev vulture
poetry run vulture src/degenscope_v2/social --min-confidence 80
rg "forward_f2_groq_shadow|groq_intent_|groq_social_market_intel|leading_indicator|f2_groq_shadow|GroqSocialMarketIntelligence" src/ tests/ config/
```

Update: `07-social-substrate.md`, `03-persistence.md`, `03_discrepancy_log.md`, stale launchpad_correlation claim in `.cursor/rules/project-rules-and-memories.md`.

---

## Do NOT break (verified live)

| Component | Notes |
|-----------|-------|
| F2 forward + Role A | `forward_f2_enabled`, `groq_role_a_pre_pair_enabled` |
| F1 CA-exact | Deterministic after P1-B |
| F3 armed watch | |
| Reverse stem + Role B homonym block | `reverse_lookup_enabled`, `reverse_stem_groq_homonym_block_enabled` |
| Social m5 gate | `materiality_gate.py`, `social_alert_min_price_change_m5` |
| Telegram tweet preview | `tweet_embed.py`, `LinkPreviewOptions` in `alert_router` |
| Inbound TwitterFetcher ingest | `twitterfetcher_adapter.py`, webhook |
| Scoring enrichment | `enrichment_resolver.py` (separate lane) |

---

## Known traps (read plan Accuracy review table)

- Role A is **F2-only**; it does not cover F1.
- `GroqRoleGates` + `GroqKeyPool` must survive P1-B; only v1 intel gate is removed.
- Do **not** delete `twitter_search.py` or `local_first_meets_threshold`.
- Do **not** delete `launchpad_correlation.py`.
- `groq_tokens_per_call_estimate` is **live** — keep it.

---

## Verification gates (mandatory after each tranche)

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest \
  tests/test_social_forward_paths.py \
  tests/test_f2_signal_ranking.py \
  tests/test_f2_narrow_forward.py \
  tests/test_stem_fuzzy.py \
  tests/test_f2_pair_resolution.py \
  tests/test_groq_role_gates.py \
  tests/test_social_materiality_gate.py \
  tests/test_tweet_embed.py \
  tests/test_social_alert_link_preview.py \
  -q
```

Adjust pytest list as suites are removed. Record skipped/pre-existing failures with cause.

---

## Acceptance criteria (all required)

1. Every remaining `twitterfetcher.social_substrate` config key has a live `src/` reader (grep-verified).
2. **F2 regression:** `$NUTHOUSE` + `by the` fuzzy noise → nuthouse pair, not BYTE.
3. Zero imports of removed modules (`f2_groq_shadow`, `groq_market_intent_gate`, `leading_indicator`, `twitter_search_worker`) in `src/` + `tests/`.
4. `substrate_service.py` < 800 LOC **or** split into facade + services (P3).
5. Single `_CASHTAG_RE` definition owner in `social/` (P2).
6. mypy + focused pytest green per tranche.
7. Preserved: social m5 gate, Telegram link preview, Role A + Role B reverse, inbound ingest.

---

## Deliverables

1. **Code changes** per phase, in order (P0 → P1-A…E → P2 → P3 → P5).
2. **Requirement traceability checklist** mapping each acceptance criterion → implementation → tests/gates → gaps.
3. **Discrepancy log entries** in `03_discrepancy_log.md` for each behavioral config change (with rollback path).
4. **Final verification summary:** what is complete, what was validated, risks/follow-ups.

Do **not** edit the plan file unless correcting factual errors discovered during implementation — record those in the discrepancy log instead.
