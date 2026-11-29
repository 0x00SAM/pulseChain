# 2026 Stack Spike Artifact Index

Living index for playground spikes that gate the [2026 social market intelligence stack architecture](2026_social_market_intelligence_stack_architecture.md). Machine-readable outputs live under `playground/out/`; forensic narrative for soak incidents remains in [alerts_audit.md](alerts_audit.md).

**Last run:** 2026-07-09 (preliminary program S1–S9 via `playground/tests/2026_stack_preliminary_spikes/run_preliminary_spikes.py`).

---

## How to re-run

```bash
cd /path/to/DegenScope-V2-Production
set -a && . ./.env && set +a   # Groq keys for S8/S9 only; spikes never log secrets
poetry run python playground/tests/2026_stack_preliminary_spikes/run_preliminary_spikes.py --spike all
```

| Flag | Effect |
| --- | --- |
| `--spike S3` | Run one spike only |
| `--skip-network` | DB-only spikes (S2–S7); skips syndication + Groq |

Orchestrator summary: `playground/out/2026_stack_preliminary/run_summary.json`.

---

## Preliminary spike program (S1–S9)

| ID | Question | Artifact | Key metrics | Verdict | Architecture anchor |
| --- | --- | --- | --- | --- | --- |
| **S1** | Would movement-anchored reverse stem surface Gordo before OG ScopeDex detect? | `playground/out/leading_indicator/gordo_replay.json` | Catalyst tweet **not** in WS (`0` gordo rows); syndication engagement **86**, stems `gordo`+`cupsey`; reverse hit at floors **10** and **77**; OG detect **2.25 min** after tweet | `leading_indicator_feasible` (logic works on syndication replay; **WS ingest gap** blocked production path) | §8 Reverse-stem leading indicator; §5 Unified evidence |
| **S2** | Which catalyst clusters lack corroboration for alert enqueue? | `playground/out/catalyst_intent/pending_cases.json` | **80** clusters sampled; tier hist `early_fired=62`, `forming=18`; corroboration pass **0** / fail **80**; **18** forming without early fire; `context_search_tweet_count=0` on sampled rows | Catalyst fired on movement alone; empty context may be **local-first skip**, search queue backlog (S3 `pending≈1059`), or missing persistence — not single cause | §3 Matrix row catalyst cluster; §5 Evidence hydration |
| **S3** | Do `social_search_result` evidence rows hydrate the working set? | `playground/out/evidence_silo/search_hydration_gap.json` | **76** evidence rows → **6** unique tweet ids; WS **244** tweets; overlap **0** (hydration **0%**); search queue `pending=1059`, `failed=38`, `processing=218` | `silo_confirmed` | §5 Unified evidence; §9 P2 migration |
| **S4** | What backed the lone armed-watch send? | `playground/out/armed_watch/replay.json` | **1** send (`Muhammad` / `6QJHck…pump`); **0** WS CA hits; **0** decision traces in sample window | `single_send_low_n` — insufficient N for lane policy | §4 Lane `SCOPE_SOCIAL_ARMED_WATCH_ALERT` |
| **S5** | Bags `SOCIAL_LEAD_SIGNAL` inventory vs substrate | `playground/out/bags_social_lead/inventory.json` | **9** sends; all `platform=bags`; token_events show `alert_sent` / `maturation_refresh`; no substrate trigger overlap | `isolated_bags_lane` | §3 Matrix Bags row; §4 Lane catalog |
| **S6** | Is trading `tweet_catalyst` wired to substrate WS? | `playground/out/trading_social/boundary.json` | `tweet_catalyst` token_events **0**; positions flagged **0**; substrate sends F2 **49**, CA-exact **5**, armed **1**; mint overlap **0** | `isolated_trading_webhook_path` | §3 Trading boundary; §9 deletion map |
| **S7** | F2 stems vs `meta_stem_index` overlap | `playground/out/narrative_copycat/overlap_histogram.json` | **38** F2 stems; meta hits **15** / misses **23** (**39%** hit rate); index size **831** stems | `low_meta_overlap` — meta index explains minority of F2 latches | §7 AI two-stage; §3 Copycat/meta row |
| **S8** | Does v3 compact Groq prompt fix gram/peng/weare26? | `playground/out/f2_intent_counterfactual/compact_market_intent_v3.json` | **38** attempted on production key → **~34** HTTP **429** (TPM contention, not capacity unknown); focus cases unscored | **`unknown-needs-spike` (prompt only)** — rerun on isolated org; capacity is arithmetic | §6.3 Prompt v3; §7 Two-stage contract |
| **S9** | Groq org key inventory | `playground/out/groq_shadow_delivery/five_key_soak.json` | **1** org key configured at run time; connectivity OK | **Config snapshot** — capacity for target N=5 is **~81 compact evals/min** (`5 × 6000 / 368`); no full-rate soak required | §6.1 Capacity model |

### S1 implication (Gordo)

Syndication replay proves `reverse_lookup` would fire on the catalyst tweet with engagement **86** ≥ floor **77**, **~2.25 minutes** before OG mint detect — but the tweet was **never ingested** into `social_tweet_working_set`. Leading-indicator design is sound; **inbound monitor + WS durability** is the production gap.

### S3 implication (search silo)

Search worker writes `evidence_records` but those tweet ids do **not** appear in the working set. Unified evidence model must either hydrate WS from search results or make catalyst/substrate consumers read the same evidence store.

### S8 / S9 — capacity vs prompt quality

Groq Developer limits for `llama-3.1-8b-instant` are **documented and org-scoped** (6K TPM, 30 RPM per org). Total hot-path capacity for **N** distinct orgs:

```
aggregate_tpm(N)      = N × 6_000
sustainable_evals/min = min(N × 30, floor(N × 6_000 / T_call))   # T_call ≈ 368 (G2)
```

| N | Aggregate TPM | ~Evals/min @ 368 tok |
|---|---------------|----------------------|
| 1 | 6,000 | 16 |
| 5 | 30,000 | 81 (plan ~75 with headroom) |

- **S9** records how many org keys are configured + optional connectivity — it does **not** gate P0 capacity proof.
- **S8** partial 429s on a **shared production org** are a **scheduling/isolation** failure, not evidence that N-org capacity is unknown. v3 acceptance reruns on `GROQ_API_KEY_2` (isolated org) or Batch API.

### S8 prompt rerun contract

Before promoting v3 prompt to P0:

1. Run counterfactual on **isolated org** (`GROQ_API_KEY_2`) or Batch — not production shadow TPM.
2. Acceptance: focus cases `gram` (allow), `weare26` (block), `peng`/`glove` (block fuzzy latch); TP kill rate ≤ **25%** on operator-labeled allows (G2 baseline **50%**).
3. Queue enforcement: 429 rate <5% **after** token-budget semaphore is live (post-P0 implementation gate).

---

## Prior spikes (F2 soak + Gordo incident)

| ID | Question | Spike module | Artifact | Key metrics |
| --- | --- | --- | --- | --- |
| **G2** | Compact market-intent vs production shadow on F2 sent cohort | `playground/tests/f2_groq_spike/compact_market_intent_prompt.py` | `playground/out/f2_intent_counterfactual/compact_market_intent_tuned.json` | **368** est tokens/call vs **6116** shadow; FP block **97.1%**; TP kill **50%** (2/4 allows); **1** FP leak (`peng`); not production-gate ready |
| **G2 cohort** | F2 sent alert export | `playground/tests/f2_groq_spike/export_sent_alert_cohort.py` | `playground/out/f2_intent_counterfactual/sent_alert_cohort.json` | **38** alerts (audit N=38–49 depending on soak window) |
| **Gordo** | Catalyst wave miss quantification | `playground/tests/catalyst_incident_replay.py` | `playground/out/gordo_incident/*.json` | OG vs knockoff timeline; returns-decay; DB reason histogram (Jul 7) |
| **Viral news** | News-wire vs meme replay | `playground/tests/f2_cashtag_audit/viral_news_replay.py` | (chat / audit refs) | Supports F2 FP taxonomy in alerts_audit |
| **Groq quota** | TPM / rate-limit probe | `playground/tests/f2_groq_spike/groq_quota_probe.py` | (operator chat) | TPM-per-minute binding; multi-key = multi-org |

Operator soak forensics: [alerts_audit.md](alerts_audit.md), per-alert [f2_cashtag_live_pair_sent_alerts_20260709.md](f2_cashtag_live_pair_sent_alerts_20260709.md).

---

## Spike → migration phase map

| Phase | Spikes / gates | Requirement |
| --- | --- | --- |
| **P0** Groq delivery | G2, S8 v3 (isolated org), §1.1 chain scope, §6.1 current-vs-target org count | N org keys configured (target ≥5, snapshot=1); queue ≤ `sustainable_evals/min`; prompt bank passes |
| **P1** F2 narrow | G2, S7, S8 | Option B: cashtag/launch + pair floor + Groq gate |
| **P2** Unified evidence | S3, S2 | Search → WS hydration or single evidence reader |
| **P3** Leading indicator | S1, Gordo | Reverse stem on movement; WS ingest for catalyst tweets |
| **P4** Wire / delete | S4, S5, S6, narrative spike | Retire siloed paths; confirm lane isolation |

---

## Architecture section quick links

| Topic | Doc section |
| --- | --- |
| Target topology | [§2 Reference architecture](2026_social_market_intelligence_stack_architecture.md#2-reference-architecture) |
| Per-interface ownership | [§3 Interface Resolution Matrix](2026_social_market_intelligence_stack_architecture.md#3-interface-resolution-matrix) |
| Alert lanes | [§4 Alert Lane Catalog](2026_social_market_intelligence_stack_architecture.md#4-alert-lane-catalog) |
| Unified evidence | [§5 Unified Social Evidence Model](2026_social_market_intelligence_stack_architecture.md#5-unified-social-evidence-model) |
| Groq pool + queue | [§6 Groq 2026 Subsystem](2026_social_market_intelligence_stack_architecture.md#6-groq-2026-subsystem-design) |
| Reverse-stem | [§8 Leading indicator](2026_social_market_intelligence_stack_architecture.md#8-reverse-stem-leading-indicator-first-class) |
| Deletion / phases | [§9 Migration map](2026_social_market_intelligence_stack_architecture.md#9-deletion-and-migration-map) |
| Remaining unknowns | [§12 Risks](2026_social_market_intelligence_stack_architecture.md#12-risks-and-unknown-needs-spike) |

---

## Open items after preliminary run

1. **S8 prompt quality** — rerun v3 on isolated org / Batch; do not treat partial production-key 429 artifact as metrics.
2. **P0 org keys** — provision **N ≥ 5** distinct Groq orgs; capacity is computed, not soak-proven.
3. **S1 WS gap** — catalyst tweet ingest path (monitor allowlist / webhook).
4. **S2 corroboration** — cluster context lacks search tweets on sampled rows.
5. **Implementer prompt** — cite this index; do not re-run S1–S7 DB spikes unless schema or config materially changes.

---

## File manifest (`playground/out/`)

```
playground/out/
├── 2026_stack_preliminary/run_summary.json
├── leading_indicator/gordo_replay.json          # S1
├── catalyst_intent/pending_cases.json           # S2
├── evidence_silo/search_hydration_gap.json      # S3
├── armed_watch/replay.json                      # S4
├── bags_social_lead/inventory.json              # S5
├── trading_social/boundary.json                 # S6
├── narrative_copycat/overlap_histogram.json     # S7
├── f2_intent_counterfactual/
│   ├── sent_alert_cohort.json                   # G2 cohort
│   ├── compact_market_intent_tuned.json         # G2
│   └── compact_market_intent_v3.json            # S8 (partial)
├── groq_shadow_delivery/five_key_soak.json      # S9
└── gordo_incident/                              # Gordo reference replay
```
