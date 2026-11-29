# Twitter Monitoring Ingress Evidence Consolidation (17a)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_17a`
- **Task Type:** `spike` (evidence consolidation — not a live API re-probe when repo evidence suffices)
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `16a`; author snapshots from `16b` recommended
- **Parallel track:** E
- **Finding coverage:** `EIR-GATE-07`
- **Owner Intent / Done-when:** record which monitor-ingress and exclusion contracts are **already satisfied** in production, which owner holds each concern, and explicit **STOP** rows for automated DegenScope subscription mutation (out of scope)
- **Allowed production change:** `playground/tests/subscription_policy_spike/`, `playground/out/subscription_policy_spike/` only

## 2) Objective and Business Context

Close `EIR-GATE-07` without duplicating work already performed by Bags/trading, the operator-curated TwitterFetcher account list, or `ContentExclusionEngine`.

**Production ingress model (owner consensus, 2026-07-13):**

| Concern | Owner | DegenScope role |
| --- | --- | --- |
| Who receives tweets (user monitors) | Operator-curated list on TwitterFetcher (`Resources/audits/accounts.txt` audit mirror) | Passive webhook consumer — if a tweet arrived, upstream already monitors that author |
| Launchpad/search discovery | TwitterFetcher shared launchpad monitors (`create_launchpad_monitor` etc.) | Webhook consumer; occasional finds flow to operator curation |
| Trade-scoped social-lead watch | Bags → `TwitterMonitorManager` / `twitter_monitors` | Create/delete tied to open trades only |
| Author block / deny | `config/content_exclusion/blocked_authors.json` → `ContentExclusionEngine` | Ingest + interpretation exclusion — **no** TwitterFetcher demotion API |
| Author quality for decisions | 16b `AuthorAlphaService` / snapshots | Hot-path ranking, provenance, future `HIGH_ALPHA_AUTHOR_SIGNAL` |
| Curation changes (add/remove handles) | Operator audit on TwitterFetcher side | **Not** automated `POST`/`PATCH`/`DELETE` from intelligence |

This spike **does not** justify building a parallel SQLite desired-state subscription reconciler in `17b`.

## 3) Investigation Findings Matrix

| Finding | Required behavior | Evidence owner |
| --- | --- | --- |
| Curated ingress exists | ~1.3k handles monitored upstream before DegenScope | `Resources/audits/accounts.txt` + live webhook delivery |
| Launchpad ingress exists | Search monitors deliver candidates for operator review | `TwitterFetcherClient.create_launchpad_monitor`, launchpad webhooks |
| Trade monitors separate | `twitter_monitors` ref-count; not intelligence policy | `TwitterMonitorManager`, Bags `ScoringResolver` path |
| Denylist blocks without API | `should_exclude_author` at candidate/ingest gates | `content_exclusion/blocked_authors.json` |
| Provider create/delete works | `POST /monitors/user-tweets`, `DELETE /monitors/{id}` | `TwitterFetcherClient` + Bags/trading live usage |
| PATCH tier documented | `PATCH /monitors/{id}` tier/destinations | `Resources-tracked/TwitterFetcher_API_Documentation.md` |
| 16b alpha is decision surface | Snapshots + hot reads; not monitor CRUD | `intelligence/author_alpha/*`, prompt `16b` |

## 4) Codebase Anchors (grep-verify same day)

- `Resources-tracked/TwitterFetcher_API_Documentation.md` — monitor lifecycle, tier enum, multi-customer detach
- `Resources/audits/accounts.txt` — curated handle audit mirror (operator/TwitterFetcher authority)
- `src/degenscope_v2/social/twitterfetcher_client.py` — `create_monitor`, `delete_monitor`, `create_launchpad_monitor`
- `src/degenscope_v2/trading/twitter_monitor_manager.py` — trade-scoped lifecycle
- `src/degenscope_v2/scoring/scoring_resolver.py` — Bags profile enrichment (`twitter_profiles`)
- `src/degenscope_v2/social/content_exclusion.py` — `should_exclude_author`
- `src/degenscope_v2/intelligence/author_alpha/` — versioned snapshots (prompt `16b`)

## 5) Scope Contract

**In:** repo-verified capability matrix; ingress ownership table; explicit STOP for intelligence-side provider mutation; optional thin `verify_ingress_anchors.py` that grep-reads anchors (no secrets, no production monitor changes).

**Out:** live ephemeral monitor probes when repo evidence suffices; `budget_model.json` (operator: no cost/max-monitor gate); production code in `src/`; trade monitor mutation; claiming DegenScope must PATCH/demote for noise (operator uses curated list + denylist).

## 6) Behavior Contract

| Hypothesis | Gate | Expected verdict (consensus) |
| --- | --- | --- |
| Curated user-tweet ingress is upstream | Document owner + audit path | **PROCEED** (operator model) |
| Launchpad/search ingress exists | Client + adapter discriminators | **PROCEED** (repo-verified) |
| Trade monitor create/delete/idempotency | Bags + `TwitterMonitorManager` | **PROCEED** (repo-verified) |
| Author deny without provider API | `ContentExclusionEngine` | **PROCEED** (repo-verified) |
| PATCH tier API exists | API docs (+ optional live smoke) | **PROCEED** (doc-verified; live optional) |
| Intelligence automated promote/demote/reconcile | N/A — explicitly rejected | **STOP** for `17b` implementation |
| Budget/cost/max monitors gate policy | Operator: not required | **N/A** — do not block `17b` |
| Fast-lane dual-lane behavior | Prompt `04` artifacts | **PROCEED** via `04` (not re-spiked here) |

## 7) Spike Contract

- **Prefer repo-verified evidence** over live probes when Bags/trading/docs already prove the operation class.
- Scripts (optional): `verify_ingress_anchors.py` — records file paths, symbols, and doc section refs into JSON.
- Artifacts (required):
  - `provider_capability_matrix.json` — per operation: `proceed` / `stop` / `n/a`, evidence source, owner
  - `ingress_ownership.json` — curated list, launchpad, trade, denylist, alpha decision surfaces
  - `reconciliation_verdict.json` — states **no** DegenScope intelligence reconciliation worker required; trade reconciliation pattern cited as reference-only
  - `verdict.json` — overall `EIR-GATE-07` disposition for prompt `17b` rescope
- **Do not** require `budget_model.json`.
- If live probe is run, use owner-approved ephemeral monitors only; record cleanup; never alter production/trade monitors.

## 8) Implementation Rules

- Redact tokens and private account data in artifacts.
- Record conflicts in `03_discrepancy_log.md`.
- Machine-readable artifacts only under `playground/out/subscription_policy_spike/`; forensic narrative in task completion chat.

## 9) Verification Plan

```bash
poetry run python playground/tests/subscription_policy_spike/verify_ingress_anchors.py
poetry run python -m json.tool playground/out/subscription_policy_spike/verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Report: capability matrix with evidence citations (file paths, not secrets); ingress ownership table; explicit **STOP** row for automated intelligence subscription mutation; confirmation that `17b` rescope is unblocked without live PATCH probe when doc + trade paths suffice.

## 11) Deliverables

- Four machine-readable artifacts consumed by rescoped `17b` (no `budget_model.json`).
- Discrepancy log entry if any doc claim conflicts with live Bags/trading behavior.

## 12) Requirement Traceability

| Requirement | Spike output | Consumed by |
| --- | --- | --- |
| No duplicate provider proof | matrix cites existing owners | `17b` negative scope |
| Ingress model documented | `ingress_ownership.json` | `17b`, `19`, `22` |
| EIR-GATE-07 closed without TF mutation service | `verdict.json` overall PROCEED for rescoped track | `17b`, `18` |

## 13) Mandatory Claim Verification Gate

Re-open: API docs, `twitterfetcher_client.py`, `twitter_monitor_manager.py`, `blocked_authors.json`, `accounts.txt`, `16b` modules. Confirm monitor mutation for **intelligence** is **STOP**; confirm trade and curated ingress are **PROCEED** via existing owners. Record in `03_discrepancy_log.md`.
