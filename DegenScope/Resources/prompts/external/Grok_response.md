**Primary recommendation: Start with a strong deterministic + rules cascade; add a lightweight open-source NER/extractor tier (self-hosted or cheap API) as shadow/optional escalation.** Pure deterministic fixes ~60-70% of the failure cases you showed (e.g., blacklist common noise like NFA/DYOR/BTC/AND, prioritize quoted-tweet content, ALL-CAPS + cashtag heuristics with length/context filters, alphabetical stem as fallback only after multi-candidate ranking). ML shines for the remaining ambiguous/quoted-context cases but should stay off the hot path.

### 1. Specific models and hosting (2025–2026)
**Self-hosted (CPU-first, low VRAM):**
- **GLiNER** (e.g., `urchade/gliner_medium-v2.1` or `gliner_multi-v2.1`): Zero-shot NER. Define custom labels at inference (`["crypto_token", "cashtag", "project_name", "contract_address", "disclaimer"]`). Extremely lightweight, fast on CPU (~100-300ms), excellent for custom domains like crypto. Fine-tune on your failure corpus + synthetic tweets for big gains.
- **Qwen2.5/Qwen3 0.5B–4B** (or Phi-3.5/4-mini equivalents): Fine-tuned for structured JSON extraction (e.g., NuExtract-tiny style). Great for your exact output schema. Quantized GGUF runs on CPU/laptop GPU.
- **Specialized cryptoNER** (e.g., `covalenthq/cryptoNER` on xlm-roberta-base): High F1 on tickers/names/addresses out-of-box.

**Remote APIs (high-volume short JSON):**
- **Groq** (Llama-3.1/3.2 8B or smaller): Blazing fast TTFT, cheap for small models. Ideal for low-latency escalation.
- **DeepInfra / Novita / Fireworks AI**: Cheapest for Qwen/Phi small models. Serverless, structured output support (JSON mode/grammar).
- **Together AI**: Good for fine-tuning + variety.

**Ranking (latency × cost × accuracy for ~500–2000 tweets/day, short context):**
1. GLiNER / small Qwen self-hosted → lowest cost/latency, high control.
2. DeepInfra/Novita small Qwen/Phi → ~$0.05–0.20/M tokens blended.
3. Groq small Llama/Qwen → speed king for escalation.

### 2. NER + keyword ranking vs. generative
**NER + keywords is sufficient for 80%+ of cases** and preferred for cost/latency. Use GLiNER or spaCy + custom rules for cashtags/ALL-CAPS/quoted context. Generative (small LLM) adds value for quote-tweet resolution, launch intent scoring, and nuanced noise suppression (e.g., "apple" in macro news vs. token). Use generative sparingly via cascade.

### 3. Cascade architecture (industry pattern for trading/alerts)
- **Stage 1 (hot path, deterministic, <10ms)**: Regex cashtags + ALL-CAPS (3-10 chars, length + position filters) + quoted-tweet priority + noise blacklist (NFA, DYOR, BTC, AND, etc.). Multi-candidate ranking by source (quoted > cashtag > name).
- **Stage 2 (light ML, async shadow)**: GLiNER or small classifier on ambiguous/multi-candidate cases. Threshold: launch_intent > 0.6 or low confidence.
- **Stage 3 (rare escalation, remote LLM)**: Full JSON extraction on hard cases (e.g., thin anchor + rich quote). Timeouts → deterministic fallback.
- Crypto pipelines often use this (rules first, ML for precision) to hit sub-minute alerts without blowing budgets.

**Pair disambiguation (Q5)**: Liquidity + recency + market-cap gates + exact symbol/name match on DexScreener/GeckoTerminal are usually enough once stems are high-quality. No heavy ML needed; post-process candidates with public APIs (free tiers exist).

### 4. Open-source pipelines
- **GLiNER** + spaCy integration: Top choice for zero/few-shot crypto entities. Fine-tunes easily on your failure examples + synthetic data.
- **UniversalNER** or domain fine-tunes (cryptoNER).
- Host yourself (vLLM/Ollama/llama.cpp for GGUF) for control/privacy/cost. Use managed (Hugging Face Inference, DeepInfra) only if ops overhead is painful at your volume.

### 6. Realistic costs per 1k tweets
Assume ~300-800 tokens total per tweet (input + short structured output).
- **Top primary (GLiNER/Qwen 0.5-4B self-hosted)**: Near $0 (amortized hardware ~few $ / month on modest CPU/GPU instance). Shadow mode only.
- **Cheapest acceptable remote fallback**: DeepInfra/Novita small model ~$0.01–0.05 per 1k tweets (list prices lower at volume; batched). Groq escalation tier similar or slightly higher but faster.

### 7. Provider shortlist comparison
Focus on small/structured extraction models (e.g., Qwen 0.5-8B, Llama 8B, Phi-3.5). Estimates 2026; verify current pricing.

| Provider | Model Example | Est. p50 Latency (short) | $/1M tokens (blended approx.) | Notes / When NOT to use |
|----------|---------------|---------------------------|-------------------------------|-------------------------|
| DeepInfra / Novita | Qwen3 0.5-4B | 0.5-1.5s | $0.10-0.40 | Best value serverless. NOT for ultra-low TTFT. |
| Groq | Llama 3.1 8B / small | <0.5s TTFT, very fast | $0.05-0.80 (small models cheap) | Speed king. NOT if model catalog too narrow. |
| Fireworks AI | Qwen/Llama small | 0.5-2s | $0.50-1.00 | Strong structured/JSON. Higher cost. |
| Together AI | Various small | 1-3s | $0.50-1.00+ | Fine-tuning strong. Billing can be complex. |
| Self-hosted (Ollama/vLLM) | GLiNER / Qwen GGUF | 0.1-1s CPU | Amortized ~$0 | Control king. NOT if no infra team. |
| Hugging Face Inference | Small models | Varies | Pay-per-use | Easy. NOT for highest volume/cost sensitivity. |

**Avoid**: Heavy frontier APIs (GPT/Claude) — way overkill and expensive. Pure self-hosted without quantization/caching if latency spikes.

**Grok/xAI note**: Strong Twitter context is a real advantage for understanding crypto slang/KOL patterns in training data, but for this narrow structured extraction task, cheaper/smaller specialized options (GLiNER + fine-tune) or Groq-tier inference win on your latency/cost/precision criteria. Use Grok for offline analysis of failure corpora or prompt engineering help, not hot-path inference.

**Implementation tips**: 
- Fine-tune on your 5+ failure examples + 100s of labeled tweets (synthetic OK).
- Always output your exact JSON schema; use grammar/JSON mode.
- Shadow mode: Run new tier in parallel, compare alerts, only promote after precision lift on replay.
- DexScreener search: Full tweet text often works better, as you noted — feed top candidates + context.

This keeps 99%+ of your volume deterministic/fast/cheap while fixing the noisy cases that matter for memecoin early alerts. If you share more labeled examples or current precision numbers, I can refine further.