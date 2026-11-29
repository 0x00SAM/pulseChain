# Entity Extraction, Hybrid Retrieval, and Reranking Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_08b`
- **Task Type:** `spike`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_01`, `event_intelligence_replacement_02`, `event_intelligence_replacement_05`, `event_intelligence_replacement_07`, `event_intelligence_replacement_08a` (consume locked Role S / identity-boundary findings; do not re-litigate)
- **Parallel track:** C
- **Finding coverage:** `EIR-ARCH-06`
- **Owner Intent / Done-when:** exact-first extraction/retrieval has a measured promotion matrix and semantic expansion cannot establish mint identity
- **Allowed production change:** `playground/tests/entity_retrieval_spike/`, `playground/out/entity_retrieval_spike/` only

## 2) Objective and Business Context

Compare deterministic extraction and bounded retrieval/reranking options against ticker homonyms and narrative recall. Lexical/dense similarity may propose candidates but never proves token identity.

## 4) Codebase Anchors

- `src/degenscope_v2/social/twitterfetcher_adapter.py`, `stem_extract.py`, `signal_ranking.py`, `pair_resolution.py`
- `src/degenscope_v2/catalyst/cluster_enumerator.py`
- Corpus: `playground/out/event_intelligence_replay/` + `01_spike_artifact_reference.md`
- Reference matrix: `playground/out/event_intelligence_reference_review/pattern_matrix.json`
- `Resources/prompts/research_paper_1.md`

## 5) Scope Contract

**In:** regex/existing baseline; optional local semantic entities; exact/FTS5/TF-IDF/dense candidate generation; RRF; FlashRank-class versus typed linear/GBDT rerank; warm/cold latency, memory, determinism, Recall@K, precision, homonym errors, multilingual TON cases.

**Out:** dependency promotion, production embeddings, external vector DB, mint resolution from similarity, future-feature leakage, or unbounded top-K.

## 6) Behavior Contract

| Hypothesis | Pass condition |
| --- | --- |
| Exact parser remains identity authority | CA/cashtag precision does not regress |
| Semantic entities add useful recall | Untouched Recall@K lift without Jupiter/homonym regression |
| Hybrid retrieval earns complexity | Lift over exact/stem/FTS baseline within accepted stage budget |
| Reranker earns promotion | Better paired ranking metric than explicit-feature baseline within memory/latency |
| Restart is deterministic | Same model/version/input yields stable bounded candidates |

## 7) Spike Contract

- Pre-register splits/metrics; fit vocabulary/embeddings/reducers on train only.
- Scripts: `benchmark_entity_extractors.py`, `benchmark_retrieval.py`, `benchmark_rerankers.py`.
- Artifacts: `entity_extraction_verdict.json`, `hybrid_retrieval_verdict.json`, `reranker_verdict.json`, `resource_profile.json`.
- Candidate unavailable in current environment → HOLD that candidate, never modify dependency files in this spike.
- Each component receives independent PROCEED/HOLD/STOP; prompt `09` adopts only PROCEED rows.

## 9) Verification Plan

```bash
poetry run python playground/tests/entity_retrieval_spike/benchmark_entity_extractors.py
poetry run python playground/tests/entity_retrieval_spike/benchmark_retrieval.py
poetry run python playground/tests/entity_retrieval_spike/benchmark_rerankers.py
poetry run python -m json.tool playground/out/entity_retrieval_spike/hybrid_retrieval_verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Report paired metrics, CIs where practical, resource costs, per-chain results, leakage controls, and rejected candidates. JSON records model/version/hardware and no secrets.

## 11) Deliverables

- Four artifacts and reusable sanitized fixtures only.

## 13) Mandatory Claim Verification Gate

Verify live extractor/ranker APIs, installed dependencies, reference SHAs/licenses, corpus split keys, and stage budget before writing. Record mismatches in `03_discrepancy_log.md`; never import a reference repository from production.

## 14) Prompt 01 Spike Consumer Contract

Use homonym/collision rows from `corpus_manifest.json` (`EIR-JUPITER-DCA`, `LINGUA-NO-CAP`, `LINGUA-FAKE-CA`, F2-FAIL family, plus `EIR-PROTOCOL-LOWCAP-MENTION`). Do not rebuild the retrieval evaluation set from scratch. Handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 08a Spike Consumer Contract (locked — anti-regression)

**Do not re-run Role S Groq soak or re-open Role S schema/prompt.** Consume `08a_spike_artifact_reference.md` + `playground/out/role_s_spike/verdict.json` (`overall_verdict=PROCEED`, `payload_v2`).

| Locked finding | Duty for `08b` |
| --- | --- |
| Exact CA/cashtag is identity authority; Role S never selects mint/pair | Retrieval/rerank may **propose** candidates only; similarity **never** establishes mint |
| `EIR-JUPITER-DCA` → protocol product / abstain (not `$DCA` memecoin) | Mandatory regression: hybrid/dense expansion must not promote Jupiter Earn/DCA product tweet to a DCA low-cap pair as identity |
| `EIR-ANSEM-PASS` / `LINGUA-SENDOR-CASHTAG` | Cashtag/literal evidence remains first-class; do not demote explicit `$` matches behind embedding neighbors |
| `EIR-PROTOCOL-LOWCAP-MENTION` | Protocol/official author + explicit low-cap cashtag **is** valid identity evidence — do not filter solely because author is `protocol_official` |
| Cashtags from text regex when `entities.symbols` empty | Entity extractors must include regex/cashtag fallback (08a lean payload does this) |
| Roles stay independent | Do not merge Role S fields into retrieval scores as mint proof; do not call Groq Role S inside this spike’s hot benchmark unless measuring a named optional feature |
| `author_context` is descriptive only | If used as a retrieval feature, treat as soft prior — never as alert/identity authority; never inject `alert_prior` |
| Budget envelope HOLD on Role S | Non-blocking measurement gap — do not HOLD exact-first extraction because Role S wall latency exceeded 350 ms |
