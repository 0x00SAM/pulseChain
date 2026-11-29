# TASK TITLE: Telegram Formatting Quick Wins and AlertViewModel Foundation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10g`
- **Task Type:** `implementation`
- **Priority:** `P1`
- **Depends on:** `10d_launchpad_lineage_gating_registry_and_enrichment_line.md` (accepted — reuse `format_lineage_status_line` / lineage evidence fields); **`10f` accepted (verifier 40, 2026-07-04)** — integrate with live cluster copy in `format_copycat_meta_cluster_message` / `sort_copycat_cluster_members` without reopening dedupe or confirm-before-exit.
- **Parallel track:** `G`
- **Finding coverage:** `REM-001`, `REM-002`, `REM-003`, `REM-006`, `REM-008`, `REM-009`, `REM-010`, `REM-012`, `REM-013`, `REM-014`, `REM-022`, `REM-023`
- **Owner Intent / Done-when:** formatter-only defects are fixed, a shared typed `AlertViewModel` seam is in use, and operator copy no longer leaks internal refs or legacy taxonomy
- **Allowed production change:** `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/alerting/telegram_client.py`, `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/alerting/alert_router.py`, tests, prompt-pack sync if implementation reality changed

## 2) Objective and Business Context

This prompt is the fast, visible cleanup path: headline normalization, markdown fallback correctness, copyable CA formatting, reason-code stripping, and a typed view-model seam that multiple alert families can consume. It must not try to solve ingest or launchpad gating bugs. Those belong to accepted `10a`/`10b`/`10d` (ingest/extraction prompts use resolution-first spikes per `10b` §15 — deliver landed fixes, not STOP memos). Lineage status rendering is already universal; this prompt wires producers to pass `primary_launchpad_id` / `lineage_status` into view models rather than inventing a second status-line helper.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Long / raw headlines | `REM-001`, `REM-003`, `REM-006`, `REM-022` | verified |
| Internal refs leaking | `REM-002`, `REM-010`, `REM-012` through `REM-014` | verified |
| MarkdownV2 fallback bug | `REM-009`; `message_formatter.py:72` in audit | verified |
| Taxonomy overload | `REM-004`, `REM-022` says `copycat` is wrong operator copy | verified |
| AlertViewModel reference | `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md` | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/alerting/message_formatter.py`
- `src/degenscope_v2/alerting/telegram_client.py`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `src/degenscope_v2/alerting/alert_router.py`
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md` §§C.1, C.2, P.4

## 5) Scope Contract

### In Scope

- Normalize titles/headlines and escape handling
- Strip Analysis Ref, evidence hashes, and raw reason codes from Telegram bodies
- Keep CA formatting copyable and link policy stable
- Map `argus_deprioritized` / `meta_mcap_cluster_*` to operator-safe names
- Introduce or widen a typed `AlertViewModel` seam used by at least two alert families

### Out of Scope

- Ingest identity fixes
- Launchpad registry gating
- Pump bounded delivery activation
- Changing execution policy or budgets

### Non-Goals

- Do not use blanket `COPYCAT META` in operator text
- Do not duplicate `08b` router fixes
- Do not expose raw provider payloads or secret-bearing URLs

## 6) Behavior Contract

### Change 1: Human-safe headline and trigger display

- **Current:** raw trigger names and addresses can leak into titles
- **Required:** titles render as product-safe names, with symbols/names first and no raw address headline
- **Pattern reference:** `message_formatter.py` scope/analyzer title helpers, `argus_ravn_response.py` headline source
- **Integration:** `SCOPE_ANALYZER`, `ARGUS_RAVN_PRIMARY_ALERT`, `SOCIAL_LEAD_SIGNAL`

### Change 2: No internal refs in body

- **Current:** Analysis Ref, evidence IDs, and raw reason codes appear in body text
- **Required:** keep drill-down in the persisted report or operator action, not in the Telegram body
- **Pattern reference:** `telegram_client.py` fallback and `message_formatter.py` body composition
- **Integration:** all Telegram bodies touched by this prompt

### Change 3: Shared view model

- **Current:** multiple alert families render slightly different shapes
- **Required:** a typed `AlertViewModel` or equivalent shared seam feeds at least two families with consistent taxonomy-safe labels
- **Pattern reference:** prompt pack `27_scopealert_analyzer_and_chain_safe_action_rendering.md`
- **Integration:** formatters, router, lineage line consumers from `10d`

## 7) Spike Contract

- **PROCEED:** prompt pack `27_scopealert_analyzer_and_chain_safe_action_rendering.md` provides the accepted view-model / chain-safe action design authority
- **HOLD:** if the current formatter path still cannot preserve URLs through fallback without dropping punctuation, fix the helper before changing multiple templates

## 8) Implementation Rules

- Keep the diff small and formatter-focused
- Use the typed view-model seam rather than cloning string templates
- Preserve copyable CAs and button policy
- Maintain strict redaction of tokens, hashes, and secret-bearing URLs
- Use `degenscope_v2` absolute imports only

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'message_formatter or telegram_client or alert_router' -q
poetry run pytest playground/tests/ -k 'formatter or view_model or telegram' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/40_post_task_verification_10e_10g_argus_meta_formatter_gate.md`.

**Task-specific assertions:**

- human titles do not render raw addresses or legible underscores
- Analysis Ref and evidence hashes are absent from Telegram bodies
- BaseScan URLs survive fallback sanitization
- `argus_deprioritized` never appears as “copycat”

## 10) Acceptance Evidence Contract

1. Formatter-only defects are fixed
2. At least two alert families consume the typed view-model seam
3. Telegram bodies no longer carry internal refs or raw reason codes
4. URLs and CA copyability survive fallback / markdown handling
5. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Formatter quick wins
- Shared typed AlertViewModel seam
- Focused tests and sanitized evidence under `playground/out/telegram_formatting_alert_view_model/` if machine-readable proof is needed

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Title and trigger normalization | formatter + router | snapshot tests | none |
| Internal refs stripped | formatter + telegram client | body assertions | none |
| Shared AlertViewModel seam | formatter/routed consumers | two-family test coverage | if a third family needs the seam, add it later without regressing the first two |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `message_formatter.py`, `telegram_client.py`, `argus_ravn_response.py`, `alert_router.py`, and prompt pack `27_scopealert_analyzer_and_chain_safe_action_rendering.md`. Confirm the live branch still leaks the exact text this prompt targets. If the typed view-model seam already exists, update the evidence and stop before adding another template layer.

**Verifier 40 (2026-07-04 post-implementation):** **accepted** (D71 resolved). Shared `AlertViewModel` base consumed by Scope + Pump; Scope/Pump/analyzer bodies no longer emit Analysis Ref / Reason Codes / Report Ref / evidence ids; operator trigger/rank labels; Argus symbol/name headlines; meta headers `META CLUSTER CONFIRM`/`EXIT`; `strip_markdown_v2` preserves BaseScan URLs. Cluster-lane pipe/sort/route hygiene from accepted `10f` preserved. Residual: `format_scope_review_message` still prints review/reason/evidence refs (SCOPE_REVIEW family, outside this prompt’s integration set).

## 14) Downstream alignment (verifier 39, 2026-07-03)

- Formatter-only scope: ingest identity is owned by `10a`/`10b` (verifier 39 §11); do not patch pool/mint confusion or regex harvest here.
- Argus planner seam is `src/degenscope_v2/social/argus_ravn_response.py`.
- **`10c` accepted:** reuse `format_pump_attention_message` / `format_pump_direct_launch_message` — do not add a second Pump template layer.
- **`10d` accepted:** `format_lineage_status_line` is universal (do not add a parallel renderer). Prefer populating `context_json` / view fields with `primary_launchpad_id` and `lineage_status` from lineage evidence (`scopedex_lineage_decision` / `primary_launchpad_id` on the decision payload) rather than inventing labels. Missing fields still render `❓ unknown — lineage unknown`.
