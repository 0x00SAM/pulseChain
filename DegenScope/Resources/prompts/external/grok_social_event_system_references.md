**DegenScope references for low-latency crypto-Twitter + on-chain intelligence system (grok_social_event_system_references.md).**

Research focused on **concrete, reusable open-source implementations** matching the requested priorities (hybrid retrieval/RRF, compact rerankers, incremental clustering with temporal aspects, stance/quote/reply handling via graphs or semantics, coordinated behavior detection, reliability/probability aspects). Excluded trading bots, generic chatbots, or heavy frameworks incompatible with a lightweight Python 3.12 + SQLite-authoritative + Redis-optional + strict-mypy + ~2s architecture.

### Key Repositories

**1. QUT-Digital-Observatory/coordination-network-toolkit**  
- **URL**: https://github.com/QUT-Digital-Observatory/coordination-network-toolkit  
- **License**: MIT.  
- **Last meaningful activity**: Active (commits/docs in recent years; paper 2024).  
- **Language/Architecture**: Python; CLI + library; uses SQLite for preprocessing/storage; NetworkX for graphs; supports multiple social platforms via CSV/JSON ingest.  
- **Dependencies**: Lightweight (networkx, etc.; pip-installable).  
- **Model sizes/Benchmarks**: No heavy ML models; focuses on efficient graph construction from co-tweet/co-retweet/co-link/co-reply/co-similarity (time-windowed, default 60s). Produces weighted multigraphs for coordination analysis.  
- **Applicability**: Highly applicable for coordinated-behavior graphs and propagation evidence in DegenScope. Distinguishes exact matches vs. similarity; extensible. Handles temporal windows directly relevant to low-cap token hype detection. Not autonomous trading.  
- **Smallest files/modules worth reviewing**: `coordination_network_toolkit/compute_networks.py`, preprocessing, graph export (GraphML/NetworkX). Tutorial/example.ipynb.  
- **Reusable vs. conflicts**: Excellent reusable techniques for time-windowed co-action graphs and SQLite-based ingest. Pure Python/SQLite-friendly; easy to integrate or adapt without conflicts. No heavy deps or LLM orchestration.

**2. AnswerDotAI/rerankers**  
- **URL**: https://github.com/AnswerDotAI/rerankers  
- **License**: Likely permissive (open-source; check repo).  
- **Last meaningful activity**: Very recent (frequent updates, v0.10+).  
- **Language/Architecture**: Python; unified lightweight API wrapping multiple reranker types.  
- **Dependencies**: Minimal core (optional: transformers, flashrank/ONNX, etc.). Install subsets only.  
- **Model sizes/Benchmarks**: Supports compact cross-encoders (e.g., MiniLM, MXBAI), FlashRank (ONNX, CPU-fast), ColBERT, T5, etc. Strong on benchmarks like SciFact; low-latency focus.  
- **Applicability**: Perfect for compact local rerankers/cross-encoders in hybrid pipelines. Directly supports post-retrieval reranking for tweet/token relevance. Lightweight and embeddable.  
- **Smallest files/modules**: Core `rerankers/` classes (e.g., cross-encoder, flashrank wrappers); simple `rank(query, docs)` API.  
- **Reusable vs. conflicts**: Highly reusable—drop-in for Python 3.12/mypy. No conflicts with SQLite/Redis; avoids heavy frameworks. Focus on inference, not training.

**3. medialab/twitter-incremental-clustering**  
- **URL**: https://github.com/medialab/twitter-incremental-clustering  
- **License**: GPL-3.0.  
- **Last meaningful activity**: Recent (2024 workshop/paper).  
- **Language/Architecture**: Python; incremental clustering with sentence embeddings (SBERT etc.).  
- **Dependencies**: Standard (sentence-transformers, etc.).  
- **Model sizes/Benchmarks**: Uses models like all-mpnet-base-v2 or CamemBERT; evaluates with AMI/ARI on Twitter event datasets (Event2012/2018); tracks execution time vs. batch size.  
- **Applicability**: Strong match for incremental social-event clustering with embeddings. Temporal/streaming aspects via batching. Good baseline for low-cap token event detection.  
- **Smallest files/modules**: `run_detection.py`, `preprocess.py`, `utils.py`.  
- **Reusable vs. conflicts**: Reusable embedding + incremental clustering logic. Adaptable to DegenScope's streaming (webhooks); Python-native, but GPL may require care for derivatives. No major conflicts.

**4. RingBDStack/SocialED** (and sub-repos like KPGNN, FinEvent)  
- **URL**: https://github.com/RingBDStack/SocialED (umbrella); see KPGNN/FinEvent for specifics.  
- **License**: Check repo (academic/open).  
- **Last meaningful activity**: Active/maintained.  
- **Language/Architecture**: Python/PyTorch/DGL; unified API for 19+ algorithms (including incremental GNNs like KPGNN, FinEvent with reinforced clustering).  
- **Dependencies**: torch, dgl, networkx, etc. (heavier).  
- **Model sizes/Benchmarks**: GNN-based on Twitter datasets; SOTA claims on event detection (closed/open-set, incremental, cross-lingual).  
- **Applicability**: Relevant for incremental social-event clustering, semantic/structural graphs, and stance-like message relations. Useful design patterns, but heavier.  
- **Smallest files/modules**: Individual detector modules; utils for graph construction.  
- **Reusable vs. conflicts**: Techniques (incremental GNNs, clustering) are valuable for design. Core library may be too heavy/dependency-rich for strict 2s architecture—extract patterns rather than full integration. Good for offline analysis.

**Other notable mentions (lower priority)**:  
- pgvector examples or simple RRF implementations (e.g., in Azure Samples or custom RAG repos) for hybrid exact/FTS/dense + RRF—pure Python/SQL snippets, highly compatible.  
- Avoid generic RAG frameworks (LangChain etc.) per instructions. Twitter's open algorithm repo has ranking ideas but is Scala/partial and not directly applicable.

### Prioritized Shortlist of Repositories
1. **coordination-network-toolkit** — Core for coordinated graphs + temporal windows (highest applicability).  
2. **rerankers** — Perfect lightweight reranking for hybrid pipelines.  
3. **twitter-incremental-clustering** — Strong incremental embedding baseline.  
4. **SocialED** (modular extract) — Broader event detection patterns.

### Papers (Design Evidence Only — No Code)
- "Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods" (Cormack et al., SIGIR 2009) — Foundational for RRF in hybrid retrieval.
- Papers tied to the above repos (e.g., KPGNN WWW 2021, FinEvent T-PAMI, Coordination Network Toolkit JCSC 2024) for incremental GNNs, reinforced clustering, and coordination detection methods.
- "An Incremental Clustering Baseline for Event Detection on Twitter" (medialab, 2024) — Embeddings + incremental clustering.
- Works on Twitter credibility/probability (e.g., Castillo et al. on information credibility features; calibration literature via scikit-learn patterns).
- Crypto-Twitter specific: "Deciphering Crypto Twitter" (arXiv 2024) for social signals in events (observational).

These provide **design evidence** for stance interpretation, author reliability (via historical features/graphs), online calibration, and counterfactual-friendly logging. Focus on extracting algorithms/techniques rather than full adoption. Prioritize lightweight, observable, non-autonomous components aligned with DegenScope's evidence-based, non-inferential style.