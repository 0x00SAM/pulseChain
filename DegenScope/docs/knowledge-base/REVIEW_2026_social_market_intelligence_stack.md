> **Archival — 2026 pre-cutover review snapshot.** EI sole-owner cutover (prompts 20/21) supersedes F1/F2/F3/reverse product delivery claims below; see `07-social-substrate.md` and `08-alerting-catalyst.md` for current architecture.

> **Fresh-baseline supersession (2026-07-11):** outbound search, leading, Role C1, v1 intel, shadow Groq, and launchpad correlation are deleted from production code. Historical checklist rows below that still name those lanes are archival only.

# Review: 2026_social_market_intelligence_stack_architecture.md — Accuracy, Staleness & Coverage

**Reviewer:** automated deep-read (live config + code + spike artifacts)  
**Date:** 2026-07-10  
**Sources:** `config/config.yaml`, `config/scopedex/presets.yaml`, `src/degenscope_v2/social/`, `catalyst/`, `persistence/schema.sql`, `playground/out/*`, `Resources/audits/*`, `Resources/prompts/external/GROQ/groq_API_rate-limits.md`, live Groq docs

---

> **Fresh-baseline update (2026-07-11):** This review predates the completed
> Social Substrate cleanup. Evidence findings below remain historical context,
> but implementation recommendations for outbound search, leading indicator,
> Role C1, v1 market intelligence, shadow Groq, or launchpad correlation are
> retired and must not be treated as backlog.

## 1. Overall verdict

The reviewed proposal was useful investigation input, but it is no longer the
runtime architecture. The shipped baseline retains inbound working-set ingest,
ephemeral syndication hydration, F1, F2 + Role A, F3, reverse-only Role B,
local catalyst corroboration, social materiality/Argus/suffix/FxEmbed enqueue,
and profile enrichment. It has no outbound Twitter search, leading-indicator
product, Role C1, v1 market-intelligence gate, shadow evaluation, or launchpad
correlation lane.

**Critical issue:** its **multi-chain framing is inconsistent** (some tables say "all chains" — which chains?). **Wallet intel + preset enabled counts are out-of-date vs live config** after recent commits (fourmeme family on BSC, TON uranus, Base/Ethereum gated). Its Groq capacity model is arithmetically correct per Groq's published limits (verified) but the artifact it cites (`five_key_soak.json`) actually shows **1 key configured**, not 5 — the doc correctly says that's a snapshot, but an implementer could misread target-vs-reality.

Below are findings grouped: stale claims, inaccurate module/interface claims, coverage gaps.

---

## 2. Stale / inaccurate claims (must fix before implementation prompt)

### 2.1 Chain scope — Solana-only framing re-introduced

**Severity:** High — causes wrong preset and budget changes.

| Location in doc | Stale wording | Reality (live config) | Fix |
|-----------------|---------------|------------------------|-----|
| §1 exec summary "fast Twitter ingress and rich on-chain/market workers" | No chain qualifier | Should state multi-chain: active Solana + BSC + TON, gated Base/Ethereum | Prefix: "Multi-chain (active Solana + BSC + TON, gated Base/Ethereum per `config/scopedex/presets.yaml`)" |
| §2.1 diagram `SDX[ScopeDexWorker]` alone | Implies Solana-only | ScopeDex presets active: Solana 5 `solana_launchpad_gainers_m5, solana_pumpfun_gainers_m5, solana_bags_gainers_m5, solana_launchlab_gainers_m5, solana_printr_gainers_m5`, BSC 2 `bsc_launchpad_gainers_m5, bsc_fourmeme_gainers_m5` + `fourmeme_on_curve/graduated` family, TON `ton_uranus_gainers_m5` + on_curve/graduated. Gated: base, ethereum | Add chain badges on diagram nodes; add table in §2.1 listing active chain per lane |
| §4 lane catalog `SCOPE_ALERT / SCOPE_ANALYZER` chain column missing | Says "scopedex" generic | Argus budgets per `chain_id` `solana/ton/*` — catalyst early 2 confirm 5 per-chain buckets `platform|chain|route_family|trigger|window` | Add chain column to lane catalog: `SCOPE_ALERT` multi (`solana,bsc,ton,base,eth` via budgets), Bags `solana`, wallet intel `base,bsc,ethereum` deferred `ton` |
| §6.1 pool model ignores chain dimension | Computes aggregate TPM only, not per-chain delivery | Argus budgets also cap per `chain_id` — N-org pool × chain budget matrix needed | Note: chain budgets remain most-specific rule wins; Groq gate per-lane queue may need chain-aware floor |

**Also:** `README.md` already fixed to multi-chain; this audit doc must match — otherwise implementers revert README logic when following audit.

### 2.2 Working set table name — accurate

- Canonical SQLite table: **`social_tweet_working_set`** per `persistence/social_working_set_repository.py`. Spike S3 artifact `working_set_tweet_count: 244`. Architecture audit correctly cites 76 evidence → 6 ids, 0% hydration. **Fixed (Jul 10):** [`07-social-substrate.md`](07-social-substrate.md) previously said `social_working_set` — corrected.

### 2.3 Interface Resolution Matrix — several name mismatches

| ID | Doc claim | Live code | Severity |
|----|---------|-----------|----------|
| **S3** Webhook search | Doc says `twitterfetcher.py` dormant `skipped` | Real dormant path is `web/routes/twitterfetcher.py` `search` monitor tier logic commented? Search shows no `webhook search` distinct route — it's `twitterfetcher_client.py` `LAUNCHPAD_MONITOR_ENDPOINTS` — but S3 row is correct intent: delete/modify | Low — intent correct, file path imprecise |
| **M2** Catalyst corroboration | Doc says `social_evidence_consumer.passes_corroboration_gate` | File exists `catalyst/social_evidence_consumer.py:171` `passes_corroboration_gate` ✅, `cluster_evaluator.py:260/322` calls it ✅ | OK |
| **M6** | `gainer_exit.py, attention_exit*.py` | Real: `scopedex/gainer_exit.py` + `gainer_exit_worker.py`, `pumpfun/attention_exit.py` + `attention_exit_worker.py` | Minor — missing sub-path qualifiers |
| **M7** | `catalyst/observation_hooks.py` | Found `web/main.py:486` dynamic import `from degenscope_v2.catalyst.observation_hooks import ...` — file exists | OK |
| **S4** | Historical local-first search threshold | Existed in the reviewed implementation | Deleted with outbound search; reverse lookup remains enabled |
| **F4** Launchpad correlation | Historical code briefly wired a log-only correlation | No alert consumer justified the lane | **Retired and deleted** in the fresh baseline |
| **R2** Movement tick | `scopedex/worker.py, pumpfun/listener.py` → substrate | Both call `handle_movement_tick` (pump via `MovementAnchor` from mint create) ✅ |
| **P5** ScopeForge narrative refs | Says "unwired producer" | Found usage in `scopeforge/repository.py` loading `narrative_cluster_materializations` etc + `analysis/narrative_cluster_presenter.py` used in `social/argus_ravn_response.py` — **not fully unwired**; presenter produces analyzer text. Materialization writer `persistence/narrative_repository.py:385` exists. Whether it has runtime writer is ambiguous. | Needs spike to verify writer exists — see below |
| **D2/D3** Narrative clusterer / entity graph | Doc says zero runtime callers / no writer | `persistence/narrative_repository.py:385` `persist_narrative_cluster_materialization` exists; `analysis/__init__.py` re-exports `materialize_launch_entity_graph`; `persistence/sqlite.py:124-126` migrates entity_graph FKs. Not proven zero-callers — needs grep for call sites (todo below). | **Medium** — cannot delete without spike proving zero runtime writes |
| **D4** Provider events write-only | 8 call sites in src | Writer used in several workers; whether alert consumer exists is separate question | Minor |

### 2.4 Leading indicator trigger — retired

The leading-indicator product lane and trigger were deleted. Reverse lookup is
retained as its own movement-anchored lane; it does not supersede or rename the
retired leading-indicator product.

### 2.5 Groq rate limits — arithmetic correct, but doc table vs live docs drift watch

Live Groq docs at `Resources/prompts/external/GROQ/groq_API_rate-limits.md` fetched from console:
- `llama-3.1-8b-instant` — **RPM 30, RPD 14.4K, TPM 6K, TPD 500K** — doc table matches exactly ✅.
- Doc also notes org-scoped quota (same org keys share quota) — matches Groq live doc: "Rate limits apply at the organization level, not individual users." ✅
- Capacity formula `aggregate_tpm = N×6000`, `sustainable_evals/min = min(N×30, floor(N×6000/368))` — correct, at N=5 → 81 (doc says ~75 with headroom) ✅.
- Artifact `five_key_soak.json` shows `keys_configured: 1` `pool_gap: 4` `verdict: pool_incomplete` — doc correctly says it's a snapshot, but P0 gate says "N ≥ 5 orgs recommended" — implementer must not block on full soak to prove capacity; doc already says that (good). However implementer may misread target `N=5` as already satisfied — needs explicit "currently 1, target 5" callout in Phase P0.

### 2.6 Content exclusion — doc omits recent feature flag

- Content exclusion lanes after fresh baseline:
  `launchpad_webhook`, `webhook_ingest`, `working_set_evidence`. Flags:
  `content_exclusion_apply_to_launchpad_webhooks` /
  `content_exclusion_apply_to_webhook_ingest` /
  `content_exclusion_skip_working_set_ingest`. The old `search_evidence` lane is
  deleted with outbound search.

### 2.7 Mint suffix filtering — missing from evidence model section

- Doc's Unified Evidence §5 does not mention `filter_cluster_members_by_mint_suffix()` or BSC fourmeme suffix `0x..4444$`. Since multi-chain fix, this is important: BSC fourmeme cluster members must be filtered by suffix on ingest and on catalyst enumerate. Add to §5 design or to chain model notes.

### 2.8 Retained Groq roles after cleanup

- **Stage 0:** TF launchpad author denylist ported to `config/content_exclusion/blocked_authors.json` (80 ids, 81 handles at ship). `ContentExclusionEngine.should_exclude_author()`; webhook lane gated by `content_exclusion_apply_to_webhook_ingest` (yaml ships **false** — staging enable first).
- **Role A:** Pre-pair F2 gate in `groq_role_gates.py`, prompt `role_a_pre_pair_tweet_gate_2026_07_11`, lane `pre_pair_tweet_gate`, inserted before stem rank/DexSearch. Flag: `groq_role_a_pre_pair_enabled` (default false). Fail-closed before DexSearch.
- **Role B:** Reverse-only movement homonym gate. The production payload uses
  `include_evidence_fields=False`.
- **Retired:** Role C1, the v1 market-intelligence gate, and all shadow
  evaluations. `groq_evaluations` now contains Role A/B fields only.

---

## 3. Coverage gaps — things the audit should require but doesn't

### 3.1 Missing: chain-scoped Argus budgets + mint suffix interplay

BSC fourmeme and TON uranus alerts go through the same Argus resolution rules
as Solana (`chain_id: "*"` wildcards exist, with more-specific chain rules
where configured). Retained F2/reverse lanes must:
- Add per-chain `chain_id` to all new triggers `SCOPE_SOCIAL_*` budgets.
- Ensure `filter_cluster_members_by_mint_suffix()` runs before `passes_corroboration_gate` on catalyst path (BSC fourmeme otherwise mixes 0x... chains).

### 3.2 Missing: ScopeDex active preset table

Implementers need to know which presets are active vs gated when reasoning about movement hub. Include table:
- Active `enabled: true`: `solana_launchpad_gainers_m5, solana_pumpfun_gainers_m5, solana_bags_gainers_m5, solana_launchlab_gainers_m5, solana_printr_gainers_m5, bsc_launchpad_gainers_m5, bsc_fourmeme_gainers_m5, ton_uranus_gainers_m5` + families `bsc_fourmeme_on_curve/graduated, solana_*_on_curve/graduated, ton_uranus_*`
- Gated `enabled: false`: `base_launchpad_gainers_m5, ethereum_launchpad_gainers_m5`, etc.

### 3.3 Missing: latency SLO chain-aware

Gordo is Solana-specific. Catalyst on BSC may have different gainer timing. Latency SLO should be per-chain.

### 3.4 Outbound search — retired

The search worker, planners, queue tables, and hydration path were deleted.
Catalyst corroboration reads `load_working_set_evidence()` and may hydrate a
known anchor from the syndication CDN.

### 3.5 Missing: trading boundary already documented as isolated

S5/S6 show 9 bags sends isolated, 0 overlap trading webhook. Doc says "keep parallel; merge shared ingest only" — this is ambiguous. Should explicitly say: trading webhook path (`trading/webhook_handler.py`) stays isolated for execution safety; only shared ingest for profile enrichment (P2) may merge.

### 3.6 Missing: explicit Delete vs Shadow decision criteria for narrative/entity graph

D2/D3 say "wire or delete" — need spike to prove no downstream report consumer. Current code shows `present_narrative_cluster_view` used in analyzer surfaces (so narrative *read* path exists). Writer path needs verification — grep for `persist_narrative_cluster_materialization` call sites:
- If called, not deletable.
- If not called, tables are dead.

This needs a spike before P4 gate, not during P4.

---

## 4. Fixes to apply to the audit doc (surgical edits)

**Must-fix (high):**

1. **Chain model:** Add §1.1 Chain scope table (active/gated per chain) + note `project.chain: solana` is historical Bags primary, not full scope. Cross-ref `docs/knowledge-base/00-overview.md` and `README.md` Runtime model.
2. **F4 launchpad_correlation:** **Retired (2026-07-11 fresh baseline)** —
   module and substrate hook deleted; no consumer existed. Do not restore.
3. **S4 local-first/reverse lookup:** Search-threshold advice is superseded;
   reverse lookup remains live without outbound search.
4. **Include content exclusion flags** in I7:
   `content_exclusion_apply_to_launchpad_webhooks` /
   `content_exclusion_apply_to_webhook_ingest` /
   `content_exclusion_skip_working_set_ingest` (search_evidence lane deleted).
5. **Mint suffix filtering:** Reference `contracts/launchpad_mint_shape.py` + `filter_cluster_members_by_mint_suffix()` in §5 Unified evidence + lane prereqs.
6. **Leading indicator:** Superseded by the cleanup decision to retire the
   product lane; do not add its trigger back to the catalog.
7. **Bags Social Lead:** Remains live via profile enrichment
   (`SocialEnrichmentResolver` / `SOCIAL_LEAD_SIGNAL`); distinct from substrate
   tweet lanes — preserve when editing TwitterFetcher social code.

**Should-fix (medium):**

8. **Groq pool snapshot:** Explicit callout in §9 P0: `five_key_soak.json` shows 1 org configured, target N=5 — snapshot, not pass.
9. **Argus per-chain budgets:** Add note in §2.2 Delivery row: budgets `platform|chain_id|route_family|trigger` most-specific wins; TON-specific budgets exist; new social triggers need chain-scoped entries.
10. **Search hydration:** Superseded by deletion of the outbound-search stack.
11. **Narrative/entity graph P4 gate:** Require spike proving no runtime writer before delete; list `materialize_launch_entity_graph` and `persist_narrative_cluster_materialization` call-site search as pre-P4 task.
12. **S2 pending_cases.json corroboration empty:** Archival — outbound search and
    `local_first_meets_threshold` are deleted; re-check corroboration against
    local working-set + CDN evidence only.

**Nice-to-have (low):**

13. Add link to `docs/knowledge-base/05-scopedex-pipeline.md` skip reasons bucket taxonomy in §3 for traceability to Gordo incident.
14. Align lane naming with live triggers: `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` exact string (doc uses it correctly), but add note that formatter currently says "Cashtag live pair" even when no cashtag present (Alert 19 class) — fix formatter truth requirement already in P1 but not linked to MessageFormatter section.
15. Remove dangling `test.txt` from audits dir listing if irrelevant, or .gitignore it.

---

## 5. Overall assessment for implementation

- **Exec summary 97% FP claim:** Verified — `sent_alert_cohort.json` has 38 alerts, artifact `compact_market_intent_tuned.json` metrics `fp_block_rate 0.971` (33 blocked / 34 FP) — matches. TP kill 50% (2 blocked / 4 allows) also matches. Soak is real, not stale.
- **S3 silo 0% hydration:** Historical evidence supported deleting the
  disconnected outbound-search stack rather than retaining it.
- **S1 Gordo feasible:** `gordo_replay.json` `working_set_gordo_stem_rows 0`, `syndication_stems [cupsey,gordo]`, `engagement 86`, reverse lookup floors 10/77 both hit, OG detect 2.25 min after tweet — doc accurate.
- **Groq rate limit arithmetic:** Matches live Groq docs exactly (RPM 30, TPM 6K per org scoped). N-org scaling rule verified against Groq header "organization level". Doc's ~368 tokens/call matches artifact `compact_est_total_per_call 368` (real usage ~470-550 with queue overhead). Plan 75/min at N=5 reasonable after 1K headroom.
- **Coverage:** What needs built/fixed/improved is **mostly covered** — misses are chain-aware budgets + mint-suffix cluster filter + content exclusion interaction on search hydration path.

**Recommendation:** Apply must-fix edits 1–6 before handing to implementing agent. Without #1 (chain model), implementing agent will likely size Argus budgets and preset handling as Solana-only and re-introduce the bug you just fixed in README/AGENTS/CLAUDE.

---

## Appendix: verified live constants for implementer convenience

| Key | Live value |
|-----|------------|
| `working_set_ttl_seconds` | 3600 |
| `min_anchor_engagement` | 10 |
| `forward_f2_max_cascade_stems` | 5 |
| `forward_f2_max_pair_candidates` | 3 |
| `forward_f2_max_market_cap_usd` | 50000000 |
| `forward_f2_fuzzy_max_edit_distance` | 2 |
| `forward_f2_fuzzy_min_score_ratio` | 80 |
| `forward_f2_fuzzy_max_candidates` | 5 |
| `reverse_lookup_enabled` | true (live) |
| Catalyst social evidence | local working set + optional CDN anchor |
| `content_exclusion_*` | enabled + apply_to_launchpad_webhooks + apply_to_webhook_ingest + skip_working_set_ingest (`search_evidence` retired) |
| ScopeDex active `enabled: true` count | Solana 5 + BSC 2 + BSC fourmeme family 2 + Solana on_curve/grad family 4 + TON uranus family 3 = ~16 active |
| Gecko `supported_networks` | `solana,base,bsc,eth,ton` |
| Wallet intel | eligible `base,bsc,ethereum` deferred `ton` |
