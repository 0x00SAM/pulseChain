# Event Intelligence Documentation and Discrepancy Alignment

> **Handoff from prompts 20/21 (2026-07-16).** Partial KB updates already landed
> (`07-social-substrate`, `03-persistence`, overview). This prompt must finish
> honesty pass against live code — do not re-document dual-delivery,
> `evaluation_mode`, F1/F2/F3/reverse producers, or evaluation comparison tables
> as current architecture.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_22`
- **Task Type:** `documentation`
- **Priority:** P1
- **Target Branch/Range:** main after prompt `21`
- **Depends on:** `20`, `21`
- **Parallel track:** none
- **Finding coverage:** `EIR-GATE-10`, final documentation alignment
- **Owner Intent / Done-when:** knowledge base, TwitterFetcher contract, taxonomy, config references, and discrepancy logs match implemented reality
- **Allowed production change:** documentation and prompt discrepancy logs only; no `src/`, config, tests, or migrations (except if a prior cutover doc edit left an obvious contradiction — prefer docs-only)

## 2) Objective and Business Context

Prevent future agents from reviving retired paths or assuming stale payload, alert, persistence, or monitor behavior. Document only verified implementation and accepted spike facts.

## 3) Investigation Findings Matrix

| Drift area | Required alignment |
| --- | --- |
| Social substrate KB | Event coordinator, Roles A/B/S/N, four outcomes, **deleted** F1/F2/F3/reverse delivery; substrate = evidence plane |
| TwitterFetcher docs | Complete `new_tweet`, partial `tweet_detected`, **`new_launchpad_tweet` → EI + substrate**, revision semantics; exact-CA skips Role A/S Groq |
| Alert taxonomy | Five EI families live; Bags Social Lead + catalyst separate; historical `SCOPE_SOCIAL_*` formatters read-only |
| Persistence/config | Clean-slate `schema.sql` + `001_clean_slate_baseline`; retention ≤30d; no eval comparison tables; no `entity_graph_*` / legacy `narrative_cluster_*` |
| Author ingress model | Upstream curated list + launchpad monitors; denylist local; **no** intelligence TF mutation (17a/17b rescope) |
| Residual code honesty | ScopeForge/`narrative_repository` SQL naming dropped tables; offline `analysis/entity_graph.py`; playground eval scoreboard imports |
| Prompt verification authority | Missing/restored `05` contract discrepancy |

## 4) Codebase Anchors

- Live implementation/config/tests after `21`
- `docs/knowledge-base/00-overview.md`, `03-persistence.md`, `04-config-and-lifecycle.md`, `07-social-substrate.md`, `08-alerting-catalyst.md`
- `Resources-tracked/TwitterFetcher_API_Documentation.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- This series `03_discrepancy_log.md`
- `playground/out/twitter_dual_lane_spike/capability_matrix.json`, `arrival_latency.json`, `syndication_matrix.json`, `verdict.json`
- `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md`
- Tracked PRD/TDD: read before proposing any matrix change; do not silently edit

## 5) Scope Contract

**In:** current architecture/data flow; payload/revision contract; roles/failures; alert taxonomy; multi-chain behavior; SLO measurement; config/table/log references; rollback/deletion record; pack cross-links.

**Out:** runtime changes, new product policy, PRD bot-matrix mutation without owner approval, rewriting historical discrepancy entries, or forensic Markdown under `playground/out/`.

## 6) Behavior Contract

1. Documentation names current symbols/config/tables and distinguishes enabled, evaluation, disabled, and deleted behavior.
2. `tweet_detected` claims cite verified source/spike; `new_tweet` complete context and reply-parent fallback are accurate.
3. SQLite/Redis authority and lifecycle ownership remain explicit.
4. Canonical `meta_mcap_cluster` and outcome alert names replace operator-facing legacy “copycat”/path headers; legacy code mappings remain where needed.
5. Bags Social Lead and deleted outbound/Role C1/shadow paths are unambiguous.
6. Discrepancy entries include evidence and rollback.

## 7) Spike Contract

None. Documentation may cite only accepted artifacts and live tests. HOLD any wording that would create a new runtime claim.

## 8) Implementation Rules

- Use symbol/path anchors, not stale line numbers.
- Preserve historical discrepancy rows.
- Do not claim optional family/stage is live unless prompt `20` evidence says so.

## 9) Verification Plan

```bash
rg -n "EventCoordinator|tweet_detected|new_tweet|Role S|Role N|SOCIAL_CATALYST_EARLY|NARRATIVE_EMERGENCE|SQLite" docs/knowledge-base Resources-tracked/TwitterFetcher_API_Documentation.md
rg -n "Role C1|outbound search|shadow Groq|F1|F2|F3|reverse" docs/knowledge-base/07-social-substrate.md
git diff --check
```

Manually cross-check every named config/table/symbol against live code.

## 10) Acceptance Evidence Contract

Report files/sections changed, source claims re-opened, enabled/disabled mappings, commands, discrepancies resolved/open, and PRD/TDD edits intentionally not made.

## 11) Deliverables

- Documentation/discrepancy updates only.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Architecture/API sync | KB/API docs | rg + live cross-check | none |
| Taxonomy/config sync | KB/discrepancy | symbol/config review | none |
| Historical preservation | discrepancy logs | diff review | none |

## 13) Mandatory Claim Verification Gate

Before editing, re-open all target docs, live symbols/config/schema, prompt `20` activation evidence, and prompt `21` deletion evidence. If a runtime claim is not verifiable, mark it unknown/disabled or stop; never document planned behavior as shipped.

## 14) Prompt 04 Spike Consumer Contract

**Do not re-open Twitter-Fetcher source or re-measure lag/CDN for documentation claims.** Consume `04_spike_artifact_reference.md` and cite:

| Doc claim | Artifact source |
| --- | --- |
| `tweet_detected` partial field set | `capability_matrix.json` → `field_presence`, `builder_notes` |
| Tracked docs historically omitted fast lane | `tracked_docs_include_tweet_detected: false` (+ discrepancy log) |
| Inter-event lag percentiles | `arrival_latency.json` → `lag_ms_combined` (not 500ms) |
| Revision / loser-lane semantics | `merge_replay.json` + `verdict` material-revision PROCEED |
| CDN unwrap / kind caveat | `syndication_matrix.json` → `retweet_unwrap` |
| Direct fast alert not enabled by default | `direct_fast_alert_safe` HOLD |

Document only these verified facts; mark any newer live drift in `03_discrepancy_log.md` rather than inventing narrative.


## 15) Prompt 26 Documentation Sync Targets

When aligning KB/API docs after cutover evidence:

- Document that soak “Cashtag live pair” Telegram rows during dual-delivery were **legacy F2**, not EI product alerts.
- Document EI mint-pick lineage: mint-suffix admit + soft boost for registry **on_curve** dexIds only; migration DEXes (meteora/raydium/pumpswap/…) are graduation venues, not launchpad proof.
- Document content-exclusion lane split: author denylist global; keyword/phrase/emoji launchpad-webhook only.
- Cite `03_discrepancy_log.md` §2026-07-16 for RPC lineage measurement gap and keyword-bleed closure.
- Do not document `lived_book_absurd_*` knobs (removed; copycat quality gate reused).
