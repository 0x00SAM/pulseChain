# DegenScope — Comparable Systems & Implementation References

*Research pass performed 2026-07-12.*

## Sourcing key (per DegenScope Rule 1)

- **[VERIFIED]** — confirmed by fetching the repository's own GitHub page directly during this session (license, star/fork counts, latest release date, primary language read off that page today).
- **[SEARCH]** — drawn from web-search result snippets (GitHub READMEs, PyPI pages, blog posts indexed by the search engine) but not independently fetched first-hand this session. Directionally reliable; treat exact numbers as approximate.
- **[MEM]** — general background from training data, not checked this session. Flagged explicitly wherever used; verify before relying on it.
- **License/activity not found** — stated as such rather than guessed. Absence of a confirmed license is a real constraint on cloning, not a formatting gap.

## Method and its limits (per Rule 4 / Rule 6)

This pass used 11 web searches and 6 direct GitHub-page fetches across the nine requested techniques. It is a single research pass, not an exhaustive survey — GitHub's own search ranking surfaces some repos over others, and I did not enumerate every repository under e.g. `github.com/topics/event-detection`. Where I say a technique has no strong maintained repo, that means *not found in this pass*, not *does not exist*. Star/fork counts and "last activity" dates are snapshots as of 2026-07-12 and will drift.

## Constraints used to judge fit

DegenScope is: **SQLite-authoritative** (SQLite is the source of truth, not a cache), **Redis-optional** (Redis may sit alongside as a cache/pub-sub layer but nothing may *require* it), **Python 3.12**, **strict-mypy**, and targeting a **2–3 second** end-to-end webhook-to-alert budget. Every candidate below is judged against these five constraints explicitly, not just against the abstract technique.

Per your instruction, I did **not** evaluate or recommend autonomous trading/execution agents or generic chatbot/agent frameworks — see "Explicitly excluded" near the end.

---

## 1. Hybrid exact/FTS/dense retrieval + reciprocal rank fusion

### `asg017/sqlite-vec` — primary pick
- **URL:** https://github.com/asg017/sqlite-vec
- **License:** dual Apache-2.0 / MIT **[VERIFIED]**
- **Last activity:** latest release `v0.1.9`, Mar 31 2026; 460 commits; 7.6k stars; 313 forks; 87 releases total **[VERIFIED]**
- **Language:** C core (58.7%) with first-class Python/Node/Rust/Go/Ruby bindings (`pip install sqlite-vec`) **[VERIFIED]**
- **Architecture:** SQLite loadable extension exposing a `vec0` virtual table for float/int8/binary vector storage and brute-force/DiskANN-style KNN search. Pure C, zero dependencies, runs in-process wherever SQLite runs.
- **Dependencies:** none for the core extension; embeddings must come from elsewhere (it stores/searches vectors, it does not generate them).
- **Model sizes:** N/A — a search engine, not a model.
- **Benchmark claims:** none formally published; the README calls itself "fast enough" rather than citing throughput numbers against FAISS/HNSW.
- **Why applicable:** the only vector engine in this review that keeps vectors **inside the same SQLite file** as the rest of DegenScope's state — no second database, no Redis dependency, nothing to keep consistent across processes. Pair with SQLite's built-in **FTS5** for the exact/lexical leg.
- **Smallest files/modules:** `sqlite-vec.c` (core) and the Python binding docs; skip `sqlite-vec-diskann.c` / `sqlite-vec-ivf*.c` unless going past brute-force KNN.
- **Note:** supersedes `asg017/sqlite-vss` (Faiss-based); sqlite-vss's own README points at sqlite-vec as the successor, so don't start a new integration on vss.

### `liamca/sqlite-hybrid-search` — reference implementation of the fusion formula
- **URL:** https://github.com/liamca/sqlite-hybrid-search
- **License:** not confirmed this pass — **do not treat as a dependency to install; treat as a formula to port.**
- **Architecture:** a short Python/Jupyter demo containing exactly the RRF function DegenScope needs:
  ```python
  def reciprocal_rank_fusion(fts_results, vec_results, k=60):
      rank_dict = {}
      for rank, (id,) in enumerate(fts_results):
          rank_dict[id] = rank_dict.get(id, 0) + 1 / (k + rank + 1)
      for rank, (rowid, distance) in enumerate(vec_results):
          rank_dict[rowid] = rank_dict.get(rowid, 0) + 1 / (k + rank + 1)
      return sorted(rank_dict.items(), key=lambda x: x[1], reverse=True)
  ```
- **Why applicable:** ~15 lines, license-risk-free to re-type into a strict-mypy module, directly against FTS5 + sqlite-vec (not a generic engine).
- **Smallest files/modules:** the one function above — nothing else in the repo is needed.
- **Related design evidence (not a repo):** Alex Garcia's own blog post on sqlite-vec hybrid search (alexgarcia.xyz, Oct 2024) shows the same fusion expressed as a **single SQL statement** (`full outer join` + weighted `coalesce(1.0/(:rrf_k + rank), 0.0)`), which is arguably more DegenScope-native than Python-side merging since it stays inside SQLite.

### Design evidence only — do not integrate
`qdrant/qdrant`, `weaviate/weaviate`, OpenSearch's hybrid-query RRF processor, and Vespa all implement the same normalize-then-fuse idea as standalone server processes with their own storage — a direct conflict with "SQLite-authoritative." Their docs are worth reading for fusion-normalization tricks (min-max vs. rank-based, alpha blending) but none should be cloned or run as a service.

---

## 2. Compact local rerankers / cross-encoders

### `PrithivirajDamodaran/FlashRank` — primary pick
- **URL:** https://github.com/PrithivirajDamodaran/FlashRank
- **License:** Apache-2.0 **[VERIFIED]**
- **Last activity:** latest release `0.2.9`, Nov 29 2024; 145 commits; 981 stars; 69 forks; 8 open issues, 2 open PRs **[VERIFIED]** — no release in over a year as of this writing; low issue/PR volume reads more as "small and stable" than "abandoned," but confirm before depending on it for anything beyond the stable default path.
- **Language:** Python 100%.
- **Architecture:** ONNX Runtime inference — **no PyTorch/Transformers dependency**, CPU-only by default. Ships cross-encoder and T5 rerankers from ~4MB ("Nano," `ms-marco-TinyBERT-L-2-v2`) up to a 4-bit-quantized 7B listwise LLM reranker (opt-in via `pip install flashrank[listwise]`).
- **Dependencies:** `onnxruntime`, `tokenizers`.
- **Model sizes:** Nano ~4MB · Small (MiniLM-L-12) ~34MB · Medium (rank-T5-flan) ~110MB · Multilingual ~150MB · listwise 7B ~4GB.
- **Benchmark claims:** no first-party latency/accuracy numbers in the README; cites external BEIR zero-shot cross-encoder results as background context, not a FlashRank-specific benchmark.
- **Why applicable:** the ~4MB no-GPU default is a real fit for a 2–3s budget where reranking is one stage of several (retrieve → rerank → LLM-classify). The 34MB MiniLM tier is still comfortably inside budget; the 7B listwise tier is not — don't reach for that tier.
- **Smallest files/modules:** `flashrank/Ranker.py` (inference wrapper) + `flashrank/Config.py` (model registry) — the entire integration surface.

### `AnswerDotAI/rerankers` — optional adapter layer
- **URL:** https://github.com/AnswerDotAI/rerankers
- **License:** not directly fetched this pass — flagged unconfirmed.
- **Architecture:** a unified `Reranker(...)` interface over FlashRank, sentence-transformers cross-encoders, ColBERT/PyLate late-interaction, T5 seq2seq rerankers, and API-based rerankers (Cohere, Pinecone). Dependency-free as of v0.7.0.
- **Why applicable:** useful only if DegenScope wants to A/B reranker backends behind one call site; skip the API-backed wrappers (network calls DegenScope doesn't need).
- **Smallest files/modules:** `rerankers/models/flashrank_ranker.py` and the top-level factory.
- **Also worth knowing:** `BAAI/bge-reranker-v2-m3` via `sentence_transformers.CrossEncoder` is the standard heavier alternative if FlashRank's Nano model underperforms on crypto-Twitter slang — but this route pulls in torch/transformers, working against the "no Torch" latency profile FlashRank offers.

---

## 3. Incremental social-event clustering with temporal decay

### `online-ml/river` — `river.cluster.TextClust` — primary pick, best overall architecture fit in this review
- **URL:** https://github.com/online-ml/river (module: `river/cluster/textclust.py`)
- **License:** BSD-3-Clause **[VERIFIED]**
- **Last activity:** latest release `0.25.0`, May 31 2026; 4,164 commits; 5.8k stars; 630 forks — very actively maintained **[VERIFIED]**
- **Language:** Python 90.6% + Rust 9.3% (hot paths are being migrated to Rust).
- **Architecture fit — flagging explicitly:** river's own README states it targets **Python 3.11+** and its badge row includes a **mypy** badge — i.e., it is already typed and tested against almost exactly DegenScope's stated Python 3.12 + strict-mypy constraint. **[VERIFIED]** This is the single closest architectural match found in this whole review. The core `learn_one`/`predict_one` interface has no pandas dependency (pandas is opt-in, for the mini-batch interface only) — consistent with "Redis-optional" minimalism.
- **What `TextClust` does:** a direct port of Carnein, Assenmacher & Trautmann's 2017 paper *"Stream Clustering of Chat Messages with Applications to Twitch Streams"* — i.e., built specifically for short, bursty, informal text streams (Twitch chat), which is structurally closer to a tweet stream than most academic "event detection" literature. It maintains weighted micro-clusters of n-gram term-frequency vectors, applies an exponential **fading factor** to older micro-clusters, and periodically merges/prunes on a **`tgap`** timer — this *is* the "temporal decay" the request asks for, with no custom decay math to derive.
- **Model sizes:** N/A — classical (non-neural) online clustering, cheap per-event.
- **Benchmark claims:** no throughput numbers in-repo; the associated KDD'22 tutorial covers clustering-quality metrics (Silhouette, ARI, etc.), not latency.
- **Smallest files/modules:** `river/cluster/textclust.py` (single file) paired with `river/feature_extraction/vectorize.py`'s `BagOfWords` for the n-gram front end shown in the module's own docstring example.

### `AdrienGuille/pyMABED` — canonical academic baseline, batch not streaming (design evidence only)
- **URL:** https://github.com/AdrienGuille/pyMABED
- **License:** MIT **[VERIFIED]** ("pyMABED is... distributed under the terms of the MIT licence")
- **Last activity:** last updated May 28 2019; ~35 stars **[VERIFIED via GitHub Topics listing]** — dormant.
- **Language:** Python 3; deps: scipy, numpy, networkx.
- **Architecture:** Mention-Anomaly-Based Event Detection (Guille & Favre, ASONAM 2014 / *Social Network Analysis and Mining* 2015). Detects events from anomalies in the **rate of @mention creation** — a social-interaction signal, not just term-frequency — and dynamically estimates each event's *duration* rather than assuming a fixed window.
- **Why NOT directly applicable:** `detect_events.py` operates over a whole pre-sliced CSV corpus — it is a batch/offline research tool despite the "detection and tracking" name, not an incremental algorithm. It would need a substantial rewrite to run incrementally. Take the *idea* (mentions as a stronger anomaly signal than raw term frequency) as design evidence for DegenScope's own event scorer; don't import the code.
- **Smallest files/modules:** `mabed/mabed.py` (the anomaly formula) is the one file worth reading.

---

## 4. Semantic stance/quote/reply interpretation

### `kochkinaelena/branchLSTM`, `RumourEval2019`, `Uncertainty4VerificationModels` — canonical academic architecture (design evidence, not cloneable as-is)
- **URLs:** https://github.com/kochkinaelena/branchLSTM · https://github.com/kochkinaelena/RumourEval2019 · https://github.com/kochkinaelena/Uncertainty4VerificationModels
- **License:** not stated in results retrieved this pass — unconfirmed, check each repo's LICENSE file before any use.
- **Last activity:** branchLSTM ~23 stars/3 forks tied to the SemEval-2017 paper; RumourEval2019 ~43 stars/12 forks tied to the SemEval-2019 paper **[SEARCH]** — both are frozen competition-submission snapshots, not living projects.
- **Language:** Python on a **Theano** backend (branchLSTM) — Theano has been unmaintained for years and will not install cleanly on a modern Python 3.12 toolchain without a substantial port; setup docs assume a GPU Azure VM.
- **Architecture (the part worth taking):** treats a Twitter conversation as a tree and walks root→leaf **branches** through an LSTM, so a reply's representation is conditioned on everything above it in the thread, then classifies each tweet as **Support / Deny / Query / Comment (SDQC)**. This is exactly "distinguish what a tweet means" as a first-class taxonomy, independent of whether the referenced token later moved. `Uncertainty4VerificationModels` (ACL 2020) extends this line of work to calibrated confidence rather than a bare class label — also relevant to Section 5.
- **Why not to clone:** Theano + old TF-era tooling will fight a strict-mypy Python 3.12 codebase at every step. Read the branch-construction logic and the SDQC taxonomy; do not `pip install` this stack.
- **Smallest files/modules:** the branch-extraction preprocessing (root-to-leaf path construction from a conversation tree) is the one reusable idea, not a file worth copying verbatim given the Theano coupling.

### `rachithaiyappa/stance_detector` — modern counterpart, and a design conclusion worth stating plainly
- **URL:** https://github.com/rachithaiyappa/stance_detector
- **License:** not confirmed this pass.
- **Last activity:** code accompanying a 2024 arXiv paper, published in *PeerJ Computer Science* in 2026 **[SEARCH]** — a paper-reproduction script, not a maintained library.
- **Architecture:** zero-shot stance detection by **prompting** an instruction-tuned LLM (FlanT5-XXL in the paper) rather than training a bespoke sequence classifier — and reports this matches or beats fine-tuned SemEval-era baselines. A 2025 survey on LLM-based stance detection (arXiv:2505.08464) independently confirms the field has broadly moved this direction since 2023–2024.
- **The conclusion this supports:** "semantic stance/quote/reply interpretation" (this section) and "low-latency structured LLM classification" (Section 9) are, in current practice, **the same implementation**. DegenScope doesn't need a standalone trained stance classifier as a dependency — it needs the SDQC-style taxonomy above expressed as a structured-output schema (Pydantic model / JSON schema) fed to whichever small, fast model backs Section 9. This is a design conclusion drawn from triangulating both lines of literature, not an endorsement of this specific repo as production code.
- **Smallest files/modules:** `src/prompt_config.py` (prompt templates) is the one transferable artifact; the FlanT5-XXL-specific evaluation harness is not needed.

---

## 5. Author reliability with uncertainty and delayed outcomes

### `sublee/trueskill` — primary pick for the real-time score
- **URL:** https://github.com/sublee/trueskill
- **License:** BSD **[SEARCH-confirmed indirectly — `ts-trueskill`'s own README states it is "a port of the BSD licensed python TrueSkill package by Heungsub Lee"; sublee/trueskill's own LICENSE file was not fetched directly]**
- **Architecture:** implements Microsoft Research's TrueSkill Bayesian rating system (Herbrich, Minka & Graepel, 2006). Each entity is a Gaussian **N(μ, σ²)** instead of a point estimate — μ is a reliability estimate, σ is close to a literal implementation of "uncertainty": it shrinks as resolved outcomes accumulate for that account and stays wide for new or rarely-resolved ones.
- **Dependencies:** pure Python; optional `mpmath`/`scipy` backends only needed at extreme skill gaps (avoids a `FloatingPointError` edge case documented in the repo's own issue tracker).
- **Why applicable:** `rate_1vs1`/`rate` update a distribution from a single outcome — map "this account's called token moved as claimed" vs. "didn't" onto that update. `quality_1vs1` doubles as a confidence-in-comparison score for free.
- **Gap:** TrueSkill assumes outcomes resolve close in time to the "match" — it has no native model of long or variable delay between a tweet and a market outcome becoming knowable. See below.
- **Smallest files/modules:** `trueskill/__init__.py` — the whole library is one file.

### `glandfried/TrueSkillThroughTime.py` — closer fit for delayed outcomes specifically
- **URL:** https://github.com/glandfried/TrueSkillThroughTime.py
- **License:** not confirmed this pass.
- **Last activity:** not independently verified this pass.
- **Architecture:** TrueSkill Through Time (TTT) re-estimates *every* historical rating jointly given all outcomes observed so far, rather than only updating forward after each new event. The project's own comparison shows tighter uncertainty than forward-only filtering (plain TrueSkill/Glicko/IRT) and correctly back-propagates what a late-resolving outcome implies about an author's skill at *earlier* points in time.
- **Why applicable:** this is closer to DegenScope's actual situation — whether a call "worked" is often unknowable for hours or days, and new accounts need to be compared fairly against established ones without waiting years of history.
- **Trade-off:** full-history re-estimation costs more than TrueSkill's constant-time single update — this is a background/periodic recalibration job, not something to run in the 2–3s hot path. Use plain TrueSkill (or an EMA approximation) for the real-time score; reserve TTT for periodic (e.g. nightly) recalibration.
- **Smallest files/modules:** not independently verified given the license/activity gaps above — clone and read the top-level `History` class docstring first rather than assuming a specific file layout.

---

## 6. Coordinated-behavior graphs

### `QUT-Digital-Observatory/coordination-network-toolkit` — primary pick (Python)
- **URL:** https://github.com/QUT-Digital-Observatory/coordination-network-toolkit
- **License:** MIT **[VERIFIED via `setup.py` and PyPI project page]**
- **Last activity:** latest PyPI release Jul 1 2022 **[VERIFIED via PyPI]** — not under active development, but small, complete, and dependency-light enough that this may not matter much in practice.
- **Language:** Python ≥3.6, `pip install coordination-network-toolkit`, console entry point `compute_networks`.
- **Architecture:** builds five specific coordination-graph types from a flat table of posts: **co-retweet**, **co-tweet** (identical text), **co-similarity** (Jaccard-similarity text), **co-link** (same URL), **co-reply** (same parent). Each edge requires repetition within a configurable time window (default 60s) plus a minimum repeat count — directly matching DegenScope's own evidentiary caution ("do not infer coordination... without evidence"): the tool's whole design is built around *not* calling two accounts coordinated off one coincidence.
- **Dependencies:** lightweight; outputs edge lists to load into `networkx`/`igraph` yourself rather than bundling a graph database.
- **Why applicable:** Python, MIT, small tabular in/out (SQLite-friendly), purpose-built for Twitter-shaped data, maintained by an academic digital-observatory group specifically as the **Python successor** once the R-based `CooRnet`'s CrowdTangle dependency died (see below).
- **Smallest files/modules:** `coordination_network_toolkit/networks.py` (the five network builders) — skip the CLI wrapper if importing as a library.

### `nicolarighetti/CooRTweet` — R ecosystem, design evidence only
- **URL:** https://github.com/nicolarighetti/CooRTweet
- **License:** not confirmed this pass; on CRAN as `CooRTweet` v2.1.0.
- **Language:** **R**, not Python — a hard architecture mismatch for a Python 3.12/strict-mypy codebase. Don't shell out to R from the hot path.
- **Why still worth reading:** described as one of the first coordination-detection tools to be rigorously validated against ground truth, and its threshold-tuning discussion (`min_repetition`, `time_window`) is useful design evidence for choosing DegenScope's own thresholds even though the code itself won't be imported.
- **Related note:** `fabiogiglietto/CooRnet` (the earlier Facebook/CrowdTangle-oriented tool from the same research lineage) is now **archived** — CrowdTangle shut down Aug 14 2024 **[VERIFIED via CooRnet's own README]** — and CooRnet's archived README itself names CooRTweet (R) and coordination-network-toolkit (Python) as its two suggested successors, independently confirming the Python pick above.

---

## 7. Logged propensities and counterfactual evaluation

### `st-tech/zr-obp` (Open Bandit Pipeline) — primary pick
- **URL:** https://github.com/st-tech/zr-obp
- **License:** Apache-2.0 **[VERIFIED]**
- **Last activity:** latest release `0.5.5`, Jun 16 2022; 704 stars; 99 forks; 1,022 commits **[VERIFIED]** — no release in ~4 years as of this writing; treat as a stable reference implementation to read from, not an evolving dependency to track.
- **Language:** Python 100%, supports Python 3.7+.
- **Architecture:** three modules matter here — `dataset` (turns logged interactions plus the propensity score actually used at serving time into a standard bandit-feedback format), `policy` (online policies and how they get logged), and `ope` (the estimators themselves: IPW, Self-Normalized IPW, Direct Method, Doubly Robust, and several variance-reduced variants).
- **Why applicable:** this is precisely "logged propensities and counterfactual evaluation." If DegenScope logs, for every alert it *could* have sent, the probability it actually used to decide whether to send it, OBP's DR/SNIPW estimators let you later ask "how would a different alerting threshold have performed?" without re-running history.
- **Model sizes:** N/A — statistical estimators, not learned models.
- **Benchmark claims:** the companion NeurIPS 2021 Datasets & Benchmarks paper benchmarks estimator accuracy on ZOZOTOWN's real logged fashion-recommendation data (Doubly Robust generally most robust; plain IPW simplest/most transparent) — useful for choosing an estimator family for a low-traffic setting like early sub-$50M-cap alerting, but the benchmark domain itself (e-commerce clicks) is not crypto-specific.
- **Smallest files/modules:** `obp/ope/estimators.py` is the one file to read closely; `dataset`/`policy` are built around OBP's own e-commerce data shape and are more useful as a *pattern* for structuring logged-propensity data than as code to import wholesale.

---

## 8. Online probability calibration

### `scikit-learn-contrib/MAPIE` — primary pick (production-maintained)
- **URL:** https://github.com/scikit-learn-contrib/MAPIE
- **License:** not directly fetched this pass — sklearn-contrib projects conventionally use BSD-3-Clause like scikit-learn itself; flagged as inferred, not confirmed.
- **Last activity:** actively maintained — its own docs reference a public "MAPIE Roadmap 2026" and a recent v1 API overhaul, and explicitly name **adaptivity** as a stated 2026 focus area **[SEARCH, via docs page content]**.
- **Language:** Python; only internal dependencies are scikit-learn + numpy.
- **Architecture:** wraps any scikit-learn-compatible model to produce conformal-prediction intervals/sets with a stated marginal-coverage guarantee, for regression, classification, and (via block-bootstrap) time series.
- **Why applicable:** gives DegenScope calibrated uncertainty ("70% probability this event precedes a move, valid at 90% coverage") on top of whatever classifier scores events, from a low-dependency, actively maintained, Python-only library.
- **Gap vs. the request:** MAPIE's time-series mode handles sequential/blocked data, but is not the same as the fully **online, single-pass** recalibration in Gibbs & Candès' Adaptive Conformal Inference (ACI) line of work below. MAPIE is the better-maintained *production* choice today; ACI is the more precise *algorithmic* match for calibration under a fast-moving, attention-driven distribution shift.
- **Smallest files/modules:** not independently verified at file level — MAPIE has been substantially reorganized between v0 and v1 per its own release notes, so pull the *current* version's regression conformity-score base class rather than following an older tutorial's import paths.

### Adaptive Conformal Inference — design evidence, no confirmed maintained repo found
- **Papers:** Gibbs & Candès, *"Adaptive Conformal Inference Under Distribution Shift"* (NeurIPS 2021; arXiv:2106.00170); follow-up *"Conformal Inference for Online Prediction with Arbitrary Distribution Shifts"* (JMLR 2024; arXiv:2208.08401).
- **Why relevant:** this is "online probability calibration" almost by definition — a single scalar miscoverage-rate parameter is updated after every prediction, requiring no i.i.d. assumption and (in the JMLR follow-up) no assumption that the shift *rate* is even known.
- **Status:** I located the papers and their method description directly but did not confirm, this pass, the current maintenance status of a single canonical implementation repository. Treat the update rule — described in the papers themselves and re-derived cleanly in survey papers such as arXiv:2209.03580 (§3.2.2) — as **design evidence to reimplement directly** in DegenScope's own strict-mypy code, rather than a repo to search further for.

---

## 9. Low-latency structured LLM classification

### `dottxt-ai/outlines` (+ `outlines-core`) — primary pick
- **URL:** https://github.com/dottxt-ai/outlines
- **License:** Apache-2.0 **[VERIFIED]**
- **Last activity:** latest release `v1.3.1`, Jun 30 2026; 14.4k stars; 764 forks; 1,289 commits **[VERIFIED]** — very actively developed; README states it is "Trusted by NVIDIA, Cohere, HuggingFace, vLLM."
- **Language:** Python 99.7% + a small Rust core (`outlines-core`, split out "with a focus on performance and portability").
- **Architecture:** constrains next-token sampling to only tokens legal under a target JSON Schema / Pydantic model / regex / CFG via a precompiled finite-state automaton — guarantees output parses, eliminating the retry-on-malformed-JSON tax that would otherwise threaten a 2–3s budget. Works across local backends (transformers, llama.cpp) and served backends (vLLM, Ollama, OpenAI-compatible APIs), so it fits whether DegenScope runs a local small classifier or calls a hosted API.
- **Dependencies:** core FSM logic lives in `outlines-core` (Rust via PyO3); model backends are optional extras.
- **Model sizes:** N/A — a decoding-constraint layer, not a model itself; works with whatever classifier model DegenScope chooses.
- **Benchmark claims:** cites its own research on structured-generation accuracy (e.g. GSM8K) but the headline "microseconds of latency" claim is specifically about the commercial `.txt` product; the open-source library's own overhead is described qualitatively ("near-zero" for JSON) rather than with a precise first-party number — benchmark on DegenScope's actual model/hardware rather than citing this figure directly.
- **Why applicable:** directly closes the loop with Section 4 — define a Pydantic model for `{tweet_kind, stance: SDQC, confidence}` and get guaranteed-parseable structured output every time, with no external service dependency required.
- **Smallest files/modules:** the JSON-schema/Pydantic entry points under `src/outlines` plus whichever single backend module DegenScope actually deploys against (e.g. `models/vllm.py` or `models/transformers.py`) — skip the full CFG/grammar machinery if only schema-constrained classification is needed.

### `mlc-ai/xgrammar` — infrastructure DegenScope may consume indirectly
- **URL:** https://github.com/mlc-ai/xgrammar
- **License:** not directly fetched this pass — commonly Apache-2.0 for mlc-ai projects; flagged as inferred.
- **Last activity:** active through 2026 per its own release history (frequent merged PRs); is the **default structured-generation backend** in vLLM, SGLang, TensorRT-LLM, and MLC-LLM **[SEARCH, via README + release log]**.
- **Architecture:** a lower-level structured-generation *engine* (grammar compiler + fast per-token mask generation) that inference servers embed, rather than an end-user Python API like Outlines.
- **Why relevant:** if DegenScope ends up self-hosting a small model behind vLLM/SGLang for classification rather than calling a hosted API, xgrammar is very likely already doing the constraining under the hood — worth knowing about even if never imported directly, since it explains where "near-zero overhead" structured decoding actually comes from in a self-hosted setup.
- **Smallest files/modules:** none recommended for direct integration — consume via vLLM/SGLang's existing integration rather than calling xgrammar directly.

---

## Explicitly excluded

Per instruction, the following categories were deliberately **not** researched or recommended:

- **Autonomous trading/execution agents** (Solana sniper bots, `freqtrade`, `hummingbot`, and similar "memecoin trading bot" repos). DegenScope is an intelligence/alerting system, not an execution system — order-management, wallet-custody, and slippage-control code in these repos has no counterpart in DegenScope's scope and would pull in exchange/DEX-specific dependencies that aren't needed here.
- **Generic agent/chatbot frameworks** (LangChain-style chains, AutoGPT/AutoGen-style autonomous planners, generic RAG chat frameworks). DegenScope's Section 9 need is narrow, schema-constrained classification under a tight latency budget — not open-ended multi-step planning. These frameworks' orchestration overhead (chains, memory managers, tool loops) works against both the latency budget and a strict-mypy codebase. Where a technique from this space was genuinely relevant (structured output specifically), the narrow library (Outlines) is cited instead of a framework built around it.

---

## Prioritized shortlist — clone into `External_Projects_to_Reference/`

Ranked by architecture fit, verified maintenance, and directness of match:

1. **`dottxt-ai/outlines`** — §9. Extremely active, Apache-2.0, closes the loop between the SDQC taxonomy (§4) and structured output.
2. **`online-ml/river`** (specifically `river/cluster/textclust.py`) — §3. Best architecture fit found in this entire review (Python 3.11+, mypy-typed, BSD-3-Clause), very active.
3. **`asg017/sqlite-vec`** — §1. Architecturally required given the SQLite-authoritative constraint; dual-licensed, very active.
4. **`QUT-Digital-Observatory/coordination-network-toolkit`** — §6. MIT, Python, purpose-built, matches the "evidence not inference" caution directly.
5. **`PrithivirajDamodaran/FlashRank`** — §2. Apache-2.0; no-GPU ~4MB default fits the latency budget with room to spare.
6. **`sublee/trueskill`** — §5. Small, BSD, pure Python, immediately usable for a real-time author-reliability score.
7. **`scikit-learn-contrib/MAPIE`** — §8. Low-dependency, actively maintained; covers calibrated uncertainty now even though full streaming ACI would need custom code later.
8. **`st-tech/zr-obp`** — §7. Apache-2.0; read `obp/ope/estimators.py` even though the package itself is in maintenance mode.
9. **`liamca/sqlite-hybrid-search`** — §1. Tiny reference implementation of the exact RRF formula — port the function, don't add the repo as a dependency (license unconfirmed).

**Worth a look but didn't make the top 9**, each for a stated reason: `AnswerDotAI/rerankers` (duplicates FlashRank at lower verified confidence), `glandfried/TrueSkillThroughTime.py` (license/activity unconfirmed this pass — re-verify before cloning), `mlc-ai/xgrammar` (consumed indirectly via vLLM/SGLang rather than cloned directly), `kochkinaelena/branchLSTM` and siblings (Theano-coupled — read for the SDQC/branch-tree design, don't clone the code).

## Papers — design evidence only, do not vendor

1. Carnein, Assenmacher & Trautmann (2017), *"Stream Clustering of Chat Messages with Applications to Twitch Streams"* — underlies river's `TextClust`.
2. Guille & Favre (2014 ASONAM / 2015 *Social Network Analysis and Mining*) — MABED, mention-anomaly event detection.
3. Kochkina, Liakata & Augenstein (2017), *"Turing at SemEval-2017 Task 8: Sequential Approach to Rumour Stance Classification with Branch-LSTM"* — SDQC-on-a-tree framing.
4. Kochkina & Liakata (2020, ACL), *"Estimating predictive uncertainty for rumour verification models."*
5. Aiyappa, Senthilmani, An, Kwak & Ahn (2024 arXiv / 2026 *PeerJ CS*), *"Zero-Shot Stance Detection in Practice..."* — modern LLM-prompting counterpart to #3.
6. Herbrich, Minka & Graepel (2006, Microsoft Research), *"TrueSkill: A Bayesian Skill Rating System"* — underlies `sublee/trueskill`.
7. Righetti & Balluff (2025), CooRTweet methodology paper — coordination-detection thresholding methodology.
8. Saito, Aihara, Matsutani & Narita (2020 arXiv / NeurIPS 2021 D&B), *"Open Bandit Dataset and Pipeline: Towards Realistic and Reproducible Off-Policy Evaluation"* — underlies `zr-obp`.
9. Gibbs & Candès (2021 NeurIPS; 2024 JMLR), Adaptive Conformal Inference under (arbitrary) distribution shift.
10. Dong, Ruan, Cai, Lai, Xu, Zhao & Chen (2024), *"XGrammar: Flexible and efficient structured generation engine for large language models."*