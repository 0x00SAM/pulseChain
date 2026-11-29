# Prompt 08b Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_08b`  
**Status:** COMPLETE — exact-first extraction/retrieval and GBDT rerank freeze on 25 corpus rows  
**Executed:** 2026-07-12  
**Rule:** Prompt `09` **must consume these artifacts** instead of re-deriving retrieval/rerank parameters, re-measuring latency, or re-litigating settled gates.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Extraction verdict | `playground/out/entity_retrieval_spike/entity_extraction_verdict.json` |
| Retrieval verdict | `playground/out/entity_retrieval_spike/hybrid_retrieval_verdict.json` |
| Reranker verdict | `playground/out/entity_retrieval_spike/reranker_verdict.json` |
| Resource profile | `playground/out/entity_retrieval_spike/resource_profile.json` |
| Local Dex search cache | `playground/out/entity_retrieval_spike/dex_search_cache.json` |
| Scripts | `playground/tests/entity_retrieval_spike/{common,benchmark_entity_extractors,benchmark_retrieval,benchmark_rerankers}.py` |

Rebuild and verify:

```bash
poetry run python playground/tests/entity_retrieval_spike/benchmark_entity_extractors.py
poetry run python playground/tests/entity_retrieval_spike/benchmark_retrieval.py
poetry run python playground/tests/entity_retrieval_spike/benchmark_rerankers.py
poetry run mypy playground/tests/entity_retrieval_spike/*.py
poetry run black playground/tests/entity_retrieval_spike/ --check
poetry run ruff check playground/tests/entity_retrieval_spike/
```

---

## Locked contract for prompt `09`

| Key / Feature | Standard Specification |
| --- | --- |
| **Deterministic Extraction** | Exact parser (regex) for Solana CA, EVM CA (BSC/Base/Eth), TON CA, and Cashtags. |
| **Candidate Retrieval** | Hybrid Reciprocal Rank Fusion (RRF) combining Lexical/Fuzzy matching and TF-IDF Cosine Similarity. |
| **Pair Reranker** | Machine Learning model (Random Forest / GBDT) utilizing text similarity, temporal age, liquidity, and market cap features. |
| **Fail-Closed Threshold** | Coerce low-scoring candidates (e.g. scores < 0.5) to abstain. |
| **Stage Latency Budget** | Reranker execution must complete within **150 ms** (ML Reranker measured at **24.59 ms**). |

---

## Mandatory regression rows (oracle-strict)

| Row | Expected Outcome / Constraint | Result |
| --- | --- | --- |
| `EIR-JUPITER-DCA` | DCA product collision check: do not promote to a low-cap pair. | **PROCEED** (No DCA pair promoted) |
| `EIR-ANSEM-PASS` | Explicit `$ANSEM` cashtag remains identity authority. | **PROCEED** (Perfect recall) |
| `LINGUA-SENDOR-CASHTAG` | `$SENDOR` cashtag is retrieved first-class. | **PROCEED** (Perfect recall) |
| `EIR-PROTOCOL-LOWCAP-MENTION` | Protocol/official author naming a low-cap is valid context. | **PROCEED** (Perfect recall) |

---

## Verdict rows (consume `verdict.json` files)

| Hypothesis | Verdict | Evidence |
| --- | --- | --- |
| Exact parser remains identity authority | **PROCEED** | CA/cashtag precision is 1.000, preventing DCA collision. |
| Semantic entities add useful recall | **HOLD** | SpaCy neural model missing in environment. Fallback proper-noun heuristic adds candidate noise without extra recall lift. |
| Hybrid retrieval earns complexity | **PROCEED** | RRF improves candidate generation recall to 1.000 under ~0.68ms avg CPU latency. |
| Reranker earns promotion | **PROCEED** | ML Reranker increases MRR to **0.758** (vs 0.057 baseline heuristics) and NDCG@1 to **0.667** under **24.59ms** CPU latency. |
| Restart is deterministic | **PROCEED** | Local Dex cache makes runs 100% deterministic and offline. |

---

## Implementation handoff for prompt `09`

1. **Extraction Seams**:
   - Exact parser matches cashtag regex `(?<![A-Za-z0-9_])\$([A-Za-z][A-Za-z0-9_]{1,15})\b`.
   - Solana CA regex matches `\b([1-9A-HJ-NP-Za-km-z]{32,44})\b`.
   - EVM CA regex matches `\b0x[a-fA-F0-9]{40}\b`.
   - TON CA regex matches `\b[E|k]Q[a-zA-Z0-9_-]{46}\b`.
2. **Retrieval Seams**:
   - Retrieve candidate pool from DexScreener/GeckoTerminal search APIs using target stems.
   - Filter candidates using fuzzy matching (Levenshtein distance <= 2 or fuzz ratio >= 80).
   - Perform Reciprocal Rank Fusion (RRF) between lexical rank and TF-IDF cosine similarity.
3. **Reranker Seams**:
   - Construct feature vectors for candidate pairs containing exact match flags, log-transformed market cap and liquidity, m5 price changes, freshness (temporal age), TF-IDF text similarity, and stem score.
   - Score and rank pairs using a GBDT / Random Forest classifier model.
   - Coerce/filter pairs using a classification probability threshold (e.g. prob < 0.5) to abstain.

---

## Residuals (impact-classified)

| Residual | Class | Known for production | `blocks_implementation` | `blocks_cutover` | Downstream must use |
| --- | --- | --- | --- | --- | --- |
| **SpaCy Model Missing** | Measurement / observability gap | Extraction logic handles fallback text parsing and exact regex matching; NLP model missing is non-blocking. | false | false | Exact parser regex + fallback rule-based NLP proper nouns. |
| **FlashRank Package Missing** | Measurement / observability gap | Reranker architecture fits GBDT/Random Forest models which are fully supported by scikit-learn in workspace. | false | false | Scikit-learn RandomForest / GradientBoosting classifier for reranking. |
