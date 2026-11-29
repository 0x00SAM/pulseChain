# Author Alpha Operator Integration (17b)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_17b`
- **Task Type:** `implementation`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `16b`, `17a` verdict (ingress evidence consolidation)
- **Parallel track:** E
- **Finding coverage:** `EIR-GATE-07`, plan todo `alpha-subscriptions`
- **Owner Intent / Done-when:** production-complete operator integration for author alpha — curated-list cross-reference, Grok dossier ingest, and audit exports — **without** automated TwitterFetcher subscription mutation
- **Allowed production change:** intelligence operator-integration package, repository methods, config, lifecycle, focused tests

## 2) Objective and Business Context

Wire **16b author alpha** into operator workflows and Role S dossier context. Ingress (who TwitterFetcher monitors) stays **operator-curated upstream**; noise removal stays **`blocked_authors.json`**; trade watches stay **Bags/`twitter_monitors`**.

This prompt **replaces** the former “budgeted dynamic subscriptions” design (SQLite desired state + reconciliation worker + `PATCH`/`POST`/`DELETE` from intelligence). That path duplicated existing ops and is **explicitly out of scope**.

```mermaid
flowchart LR
  subgraph upstream [Operator / TwitterFetcher]
    CUR[accounts.txt curated list]
    TF[TwitterFetcher monitors]
    CUR --> TF
  end
  subgraph degenscope [17b production]
    GROK[Grok dossier ingest]
    DOS[intelligence_author_dossiers]
    EXP[Curated cross-ref + audit export]
    AA[16b alpha snapshots]
  end
  subgraph gates [Existing gates]
    BL[blocked_authors.json]
    INT[Interpretation / coordinator]
  end
  TF -->|webhooks| INT
  GROK --> DOS
  AA --> EXP
  DOS --> INT
  AA --> INT
  BL --> INT
  EXP -->|operator review| CUR
```

## 3) Investigation Findings Matrix

| Finding | Required behavior |
| --- | --- |
| Curated ingress is upstream | DegenScope does not create user-tweet monitors for intelligence |
| Launchpad finds → curation | Export authors with alpha signal not on curated mirror |
| Denylist is local config | No TwitterFetcher call to “demote” — use `ContentExclusionEngine` |
| 16b is decision authority | Hot-path reads + materialized snapshots; no second alpha store |
| Operator audit is human | Machine-readable exports; no auto-mutation |
| Trade monitors preserved | Zero changes to `TwitterMonitorManager` / `twitter_monitors` |

## 4) Codebase Anchors

- `playground/out/subscription_policy_spike/` — `17a` verdict + ingress ownership
- `Resources/audits/accounts.txt` — curated handle mirror (normalized casefold compare)
- `Resources/audits/Curated_Accounts_Grok_Response.md` — dossier source prose (parse → structured `dossier_json`)
- `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` — dossier field contract
- `src/degenscope_v2/intelligence/author_alpha/` — `AuthorAlphaService`, dossier store, snapshots
- `src/degenscope_v2/social/content_exclusion.py` — denylist (do not conflate with curation export)
- `src/degenscope_v2/persistence/intelligence_repository.py` — dossier upsert APIs from `16b`

## 5) Scope Contract

**In (production-complete):**

1. **`AuthorCurationAuditService`** (or equivalent bounded module name):
   - Load/normalize curated handles from configured path (`Resources/audits/accounts.txt` default).
   - Cross-reference against `intelligence_author_alpha_snapshots` + recent `intelligence_author_signal_observations`.
   - Emit structured **audit export** rows: `author_id`, `handle`, `on_curated_list`, `alpha_status`, `ranking_lower_bound`, `ess`, `recommendation` (`already_curated` | `candidate_for_curation` | `hold` | `denylist_candidate`), `reason_codes`.
   - **Recommendation `denylist_candidate`** is export-only — operator adds to `blocked_authors.json`; no API call.

2. **`GrokDossierIngestService`**:
   - Parse `Curated_Accounts_Grok_Response.md` (or configured path) into `AuthorDossierRecord` rows.
   - Upsert via `IntelligenceRepository.upsert_author_dossier`; strip fields per `author_context_for_groq` / Role S contract.
   - Idempotent re-run; version `dossier_ingest_version` in config.

3. **Lifecycle wiring** in `web/main.py` (when `event_intelligence.enabled`):
   - Register scheduled or startup-bound ingest + optional periodic audit export (config interval).
   - `lifecycle.register_cleanup` for any background task owner.
   - No TwitterFetcher mutation methods added for intelligence.

4. **Config** (`EventIntelligenceConfig`):
   - `author_curation_audit_enabled: bool`
   - `author_curation_accounts_path: Path | str`
   - `author_dossier_grok_source_path: Path | str`
   - `author_dossier_ingest_enabled: bool`
   - `author_dossier_ingest_version: str`
   - `author_curation_audit_interval_seconds` (optional periodic export)

5. **Tests** — `tests/test_intelligence_author_curation.py` (or extend `test_intelligence_author_alpha.py` if bounded):
   - Curated normalize/compare
   - Export includes launchpad-only high-alpha author as `candidate_for_curation`
   - Grok ingest → dossier round-trip
   - Denylist recommendation does not call `twitterfetcher_client`
   - Trade monitor manager non-regression (import/smoke)

**Out (explicit STOP from 17a):**

- `intelligence_author_subscriptions` desired-state table
- `IntelligenceSubscriptionReconciliationWorker`
- Intelligence-side `POST`/`PATCH`/`DELETE` monitor calls
- Budget/cost/max-monitor enforcement
- `HIGH_ALPHA_AUTHOR_SIGNAL` alert activation (prompt `20`)
- Replacing Bags Social Lead or `twitter_profiles` contracts
- Auto-editing `blocked_authors.json` or `accounts.txt` from runtime

## 6) Behavior Contract

1. **No provider mutation from intelligence** — zero runtime calls to create/patch/delete monitors for author-alpha policy.
2. **Curated list is read-only** inside DegenScope — compare and export only; operator edits TwitterFetcher upstream.
3. **Alpha thresholds** for export labels use 16b `AuthorAlphaReadResult` / snapshot capabilities (`KNOWN` vs `HOLD` vs `UNKNOWN`); do not recompute posteriors.
4. **`HOLD` authors** never appear as hard `candidate_for_curation` without explicit `exploration_eligible` metadata — export as `hold` with reason.
5. **Denylist** remains `ContentExclusionEngine` — export may suggest `denylist_candidate`; operator applies manually.
6. **Dossier ingest** records `measurement_gaps_json` when profile row missing; never blocks interpretation.
7. **Evaluation mode** (`18`) may run exports; exports must not mutate provider state.

## 7) Spike Contract

Consume `playground/out/subscription_policy_spike/verdict.json` + `ingress_ownership.json`. Treat **STOP** rows on intelligence mutation as binding. No `budget_model.json` requirement.

**17a prerequisite (landed):** run or re-run
`poetry run python playground/tests/subscription_policy_spike/verify_ingress_anchors.py`
and confirm `verdict.json` overall `PROCEED` before implementing this prompt.

## 8) Implementation Rules

- Reuse `AuthorAlphaService`, `IntelligenceRepository`, `PersistenceStore` patterns from `16b`.
- One lifecycle owner per background job; bounded concurrency; structured logs (`author_curation_export_written`, `author_dossier_ingest_completed`).
- SecretStr only if new secrets added (none expected).
- Package imports: `degenscope_v2.intelligence.author_curation` or under `author_alpha/` if cleaner — no `playground` imports in `src/`.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_author_curation.py tests/test_intelligence_author_alpha.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

## 10) Acceptance Evidence Contract

Report: `17a` verdict consumed; modules/tables touched; config keys; sample redacted export rows; dossier ingest counts; explicit statement **no TwitterFetcher mutation**; trade/Bags paths untouched. No live curation change required in this prompt.

## 11) Deliverables

- Production operator-integration module(s), config, lifecycle wiring, tests, optional CLI under `playground/tests/` for one-off operator runs (export JSON to `playground/out/author_curation_audit/`).

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Alpha → operator visibility | audit export service | curation tests | operator applies upstream |
| Grok dossier → Role S context | ingest service | dossier tests | none |
| No duplicate TF mutation | negative scope + tests | grep no intel monitor calls | none |
| EIR-GATE-07 closed | 17a + 17b | verdict + tests | `19` GO row |
| `HIGH_ALPHA_AUTHOR_SIGNAL` | unchanged disabled | config | prompt `20` |

## 13) Mandatory Claim Verification Gate

Re-open `17a` artifacts, `accounts.txt`, Grok response file, `16b` modules, `blocked_authors.json`, `twitter_monitor_manager.py`. Confirm intelligence does not register a second monitor owner. Record in `03_discrepancy_log.md`.

## 16b handoff

| 16b artifact | 17b usage |
| --- | --- |
| `AuthorAlphaService.read_snapshot` | Audit export labels and rankings |
| `intelligence_author_alpha_snapshots` | Cross-ref vs curated list |
| `intelligence_author_dossiers` | Grok ingest target; Role S lookup already wired |
| `author_alpha_enabled: true` | Snapshots materialize for export; no subscription worker |
| `HIGH_ALPHA_AUTHOR_SIGNAL: disabled` | Unchanged — prompt `20` |
