# Downstream Handoff: Narrative Intelligence and Streaming Clustering Spike (`08c`)

This handoff locks the findings, parameters, prompt configurations, and output artifacts of the Role N and Streaming Narrative Clustering baseline spike (`08c`) for downstream consumption by subsequent agents (specifically prompts `13a` and `19`).

---

## 1. Locked Verdict Artifacts

Downstream consumers must import and validate the following artifacts directly from their paths. Do not re-measure parameters or query fresh provider endpoints.

| Artifact Path | Purpose / Description | Primary Keys to Check |
| --- | --- | --- |
| [cluster_baseline_verdict.json](file:///home/sam-g/CODING/2025/DegenScope/playground/out/narrative_intelligence_spike/cluster_baseline_verdict.json) | Clustering benchmark evaluation against lexical baseline | `semantic_merge_errors` (0), `lexical_merge_errors` (1), `restart_equivalent_purity` (1.0), `restart_equivalent_fragmentation` (0.0) |
| [role_n_contract.json](file:///home/sam-g/CODING/2025/DegenScope/playground/out/narrative_intelligence_spike/role_n_contract.json) | Role N system prompt and JSON schema constraints | `system_prompt`, `json_schema`, `model` |
| [role_n_replay.json](file:///home/sam-g/CODING/2025/DegenScope/playground/out/narrative_intelligence_spike/role_n_replay.json) | Detailed LLM run traces, inputs, outputs, and scores | `results` array containing test case logs and accuracy scores |
| [narrative_alert_verdict.json](file:///home/sam-g/CODING/2025/DegenScope/playground/out/narrative_intelligence_spike/narrative_alert_verdict.json) | Final hypothesis verdicts and performance metrics | `metrics.alert_recommendation_accuracy` (1.0), `metrics.token_association_type_accuracy` (1.0), `metrics.token_symbol_accuracy` (1.0), `hypotheses` array |

---

## 2. Settled Clustering & Algorithmic Parameters

The streaming clustering parameters have been locked based on benchmark performance and restart equivalence testing:
- **Similarity Threshold**: `0.15` (cosine similarity computed over dynamically updated sparse TF-IDF vectors).
- **Decay/Forgetting Window**: `720` minutes (12 hours) rolling age-out based on document timestamp.
- **Restart Equivalence**: Verified. Midpoint serialization/resume produces matching cluster matrices and IDs.
- **Homonym Separator**: Dynamic TF-IDF correctly groups `SYNTH-DCA-TOKEN` while isolating `EIR-JUPITER-DCA` product updates (0 merge errors semantic vs. 1 error lexical).

---

## 3. Settled Role N Contract Boundaries

Future agents implementing narrative alerting must adhere to the following locked behavior boundaries:
1. **Separation of Concerns**: Do not put Role N on the 2-second hot path. It runs asynchronously on compact cluster digests.
2. **Scam/Bearish Filtering**: Bearish narratives, copycats, and scam warnings (e.g. `LINGUA-FAKE-CA`) must recommend `abstain` with `tokenless_watch` (since the alert is not an active, bullish trade opportunity).
3. **Pre-Mint watch state**: Pre-mint narratives mentioning a token name but no contract address (e.g. `EIR-PRE-MINT`) must be classified as `watch_narrative` with `tokenless_watch` (no active mint CA yet).
4. **Protocol Collisions**: Protocol product updates (e.g., Jupiter DCA Yield) must be classified as `abstain`.
5. **Protocol Official Mentions**: A protocol account mentioning an explicit low-cap cashtag (e.g. `EIR-PROTOCOL-LOWCAP-MENTION` naming `$SENDOR`) remains actionable and must output `alert_narrative`.
6. **Polarity**: Anchor vs. Quoted polarity must be preserved when building cluster digests.

---

## 4. Quality Assurance Verification
All code changes and outputs are validated:
- Standard quality gates pass cleanly (`mypy`, `black`, `ruff check`).
- Validated via automated test suite [test_narrative_intelligence_spike.py](file:///home/sam-g/CODING/2025/DegenScope/playground/tests/test_narrative_intelligence_spike.py).
- There are no gaps or blockers. Both hypotheses are marked **PROCEED**.
