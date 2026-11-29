# AI/ML Model Recommendation for DegenScope Social Substrate

This document presents an objective technical assessment and architectural blueprint to integrate a machine learning layer into the **DegenScope** social substrate. It addresses the 5 core failure modes identified in your current deterministic path while respecting your latency budget (<30–60s) and cost constraints (cents per 1,000 tweets).

---

## 1. Specific Models and Hosting Options (2025–2026)

To balance **latency, cost, and accuracy** at **500–2,000 tweets/day**, we evaluate three main paradigms:

### A. Managed Low-Latency Generative APIs (Primary Choice)
At your daily volume, managed APIs of highly distilled, small-parameter models provide the best trade-off. They avoid the operational overhead and idle-compute costs of self-hosting.
*   **Meta Llama 3.1 8B Instant (on Groq):** 
    *   **Cost:** ~$0.05/1M input tokens, ~$0.08/1M output tokens.
    *   **Latency:** p50 of ~150–250ms.
    *   **Verdict:** Outstanding for ultra-fast, structured JSON generation.
*   **Google Gemini 2.5 Flash-Lite (on Google AI Studio / Vertex AI):**
    *   **Cost:** ~$0.10/1M input tokens, ~$0.40/1M output tokens.
    *   **Latency:** p50 of ~250–350ms.
    *   **Verdict:** Excellent native structured schema enforcement (JSON Mode) and very low latency on small prompts.
*   **DeepSeek-Chat / V3.2 (via DeepSeek or OpenRouter):**
    *   **Cost:** ~$0.22/1M input tokens, ~$0.34/1M output tokens.
    *   **Latency:** p50 of ~300–500ms.
    *   **Verdict:** Highly robust parsing, but API queue congestion can occasionally spike tail latency.

### B. Self-Hosted Zero-Shot NER (Secondary/Fallback Choice)
Instead of generative token prediction, you can run a lightweight, non-generative Named Entity Recognition (NER) model locally.
*   **GLiNERv2 (`fastino/gliner2-large-v1` or `gliner-community/gliner_small-v2.5`):** 
    *   **Cost:** Amortized to $0 (runs on a tiny fraction of a basic CPU or shared VPS instance).
    *   **Latency:** <20–50ms.
    *   **Verdict:** Directly extracts labels like `["crypto_ticker", "project_name", "macro_noise", "disclaimer"]` without text generation overhead. Highly precise for tag-style extraction but lacks relational reasoning for complex quote-tweet contexts.

---

## 2. NER + Keyword Ranking vs. Generative Models

While **local zero-shot NER** (like GLiNER) is sufficient to suppress simple noise (e.g., classifying "AND", "NFA", "BTC" as noise/disclaimers), **generative models are necessary to handle quote-tweet and quote-retweet contexts**. 

*   **The Relational Context Problem:** In *Failure Case #5*, the influencer writes "NFA" in the anchor tweet, but quotes a launch tweet for `sparkleware` containing an EVM CA. 
    *   An NER model will extract both `"sparkleware"` and `"NFA"` as entities but cannot map the *relationship* between them. 
    *   An LLM uses its attention mechanism to evaluate the *relationship* between the quoting tweet and the quoted tweet, understanding that the anchor's "NFA" is a disclaimer about the quoted tweet's subject matter.
*   **Recommendation:** Use a **hybrid pipeline**. Let deterministic rules and local NER do the heavy lifting of extraction. Escalate to a small generative model only when a quote-tweet is present or when candidate confidence scores are highly ambiguous.

---

## 3. Recommended Cascade Architecture

To meet your sub-second target and preserve system integrity during outages, we suggest a 3-tier cascade:

```
[Incoming Tweet Webhook]
          │
          ▼
┌────────────────────────────────────────┐
│ Tier 1: Deterministic Fast-Filter      │ (Latency: <5ms)
│ - Solana/EVM CA Regex Extraction       ├─► [Match Found] ──► Resolve Live Pair
│ - Static Disclaimer & Stopword Filter  │
└──────────────────┬─────────────────────┘
                   │ [No direct CA or Highly Ambiguous]
                   ▼
┌────────────────────────────────────────┐
│ Tier 2: Local Zero-Shot NER (GLiNER)   │ (Latency: <30ms)
│ - Run GLiNER locally on CPU            ├─► [High Confidence Single Match] ──► Resolve Live Pair
│ - Extract Candidate, Intent & Noise    │
└──────────────────┬─────────────────────┘
                   │ [Ambiguous Entities OR Quote-Tweet Present]
                   ▼
┌────────────────────────────────────────┐
│ Tier 3: Async Remote LLM Enrichment    │ (Latency: <300ms)
│ - Call Groq Llama 3.1 8B or Gemini Lite│
│ - Structure JSON output                ├─► Extract Stems & Scores
└────────────────────────────────────────┘
```

### Fallback & Reliability Handling
*   **Circuit Breaker:** If the API call to Tier 3 times out (>1.5s) or encounters a rate limit, gracefully fallback to the raw text heuristic (e.g., sending the sanitized tweet string directly to the search router).
*   **Async Processing:** Ensure this cascade runs completely asynchronously from the main webhook ingestion worker so as not to block incoming Twitter/Telegram event loops.

---

## 4. Open-Source Pipelines & Buy vs. Build

### Recommended Python Stack
You can combine **spaCy** and **GLiNER** using the `gliner-spacy` integration to handle tokenization and zero-shot entity extraction in a single step.

```python
import spacy
from gliner_spacy.pipeline import GlinerSpacy

# Load spaCy and add GLiNER to pipeline
nlp = spacy.blank("en")
nlp.add_pipe(
    "gliner_spacy",
    config={
        "gliner_model": "gliner-community/gliner_small-v2.5",
        "labels": ["crypto_ticker", "project_name", "macro_asset", "disclaimer_noise"],
        "chunk_size": 250
    }
)

def extract_local_signals(text: str):
    doc = nlp(text)
    candidates = []
    for ent in doc.ents:
        candidates.append({
            "text": ent.text,
            "label": ent.label_,
            "confidence": ent._.score
        })
    return candidates
```

### When to Buy (API) vs. Build (Self-Host)
*   **For zero-shot NER (GLiNER / spaCy):** **Self-host locally.** These models are small (60M–150M parameters) and run on standard CPU cores in tens of milliseconds. No dedicated GPU is required.
*   **For Generative LLMs:** **Buy (Managed API).** At **500–2,000 requests per day**, self-hosting a generative model (e.g., Llama 3.1 8B on a dedicated cloud GPU like an NVIDIA L4) is highly inefficient. A dedicated GPU instance costs ~$100–$150/month regardless of utilization, whereas calling Groq or Gemini APIs for 2,000 daily tweets costs less than **$5.00/month** total.

---

## 5. Pair Disambiguation on DexScreener

Using machine learning to match extracted stems to live DEX pairs is generally fragile and expensive. **Heuristics are highly effective for this stage** once the extracted stems are clean.

### Recommended Disambiguation Logic
1.  **Direct Search Query:** Execute a search query against DexScreener’s search API using the highly ranked `stem` or `project_name` extracted by the ML layer.
2.  **Recency Prioritization:** Filter results to favor tokens launched within the last **24 hours** (or Pump.fun mints that migrated within the last few hours).
3.  **Liquidity & Volume Gates:** 
    *   Discard any pairs with liquidity below a baseline threshold (e.g., **<$5,000** for pump.fun-style small launches).
    *   Verify that the 5-minute or 1-hour trading volume is non-zero.
4.  **String Similarity Verification:** Compute a fuzzy match score (using Levenshtein distance, e.g., via the `rapid_fuzz` library) between the extracted target stem and the returned token symbol/name.
5.  **Full Text Query Fallback:** If searching by individual extracted stems yields zero viable matches, use the operator trick: clean the raw tweet text (strip URLs, emojis, and known disclaimers like "NFA") and send the remaining raw text block as a single search query [5]. DexScreener's internal index is often surprisingly good at matching raw text blocks against token descriptions.

---

## 6. Realistic Cost Analysis (per 1,000 Tweets)

Assuming an average request size of **500 input tokens** (tweet context + prompt) and **150 output tokens** (structured JSON response):

### A. Primary Recommendation: Llama 3.1 8B (via Groq API)
*   **Input Cost:** 0.5 million tokens × $0.05 / 1M = $0.025
*   **Output Cost:** 0.15 million tokens × $0.08 / 1M = $0.012
*   **Total Cost per 1k Tweets:** **$0.037 (3.7 cents)**
*   *At 2,000 tweets/day, your monthly API bill is ~$2.22.*

### B. Alternative Recommendation: Gemini 2.5 Flash-Lite (via Google AI Studio)
*   **Input Cost:** 0.5 million tokens × $0.10 / 1M = $0.05
*   **Output Cost:** 0.15 million tokens × $0.40 / 1M = $0.06
*   **Total Cost per 1k Tweets:** **$0.11 (11 cents)**
*   *At 2,000 tweets/day, your monthly API bill is ~$6.60.*

### C. Fallback: Self-Hosted Small Generative LLM (vLLM on Serverless GPU)
*   Assuming an on-demand NVIDIA L4 GPU instance on RunPod or Nebius at ~$0.20/hour.
*   **Fixed Monthly Cost:** ~$144.00 (irrespective of request volume).
*   **Amortized Cost per 1k Tweets (at 2k daily volume):** **~$2.40**.
*   *Plus maintenance and network ingress/egress costs.*

---

## 7. Provider Shortlist and Performance Comparison

| Provider | Model ID | Est. p50 Latency | Price / 1M Input Tokens | Price / 1M Output Tokens | Best Suited For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Groq** | `meta-llama/llama-3.1-8b-instant` | **150–250ms** | **$0.05** | **$0.08** | Ultra-low latency, basic JSON extraction. |
| **Google AI Studio** | `gemini-2.5-flash-lite` | **250–350ms** | **$0.10** | **$0.40** | Precise schema enforcement, handling multi-tweet relational context. |
| **DeepSeek** | `deepseek-chat` (V3.2 / V3) | **350–500ms** | **$0.14** | **$0.28** | Complex reasoning behind token launches and context extraction. |
| **Together AI** | `meta-llama/Llama-3.1-8B-Instruct` | **250–400ms** | **$0.05** | **$0.08** | Highly reliable open-weights fallback provider with great uptime. |
| **OpenAI** | `gpt-4o-mini` | **300–450ms** | **$0.15** | **$0.60** | Classic commercial fallback tier, excellent uptime. |

### Who We Recommend Avoiding for the Hot Path

1.  **xAI (Grok-2 / Grok-Beta / Grok-3):** 
    *   **Why:** Though natively aligned with Twitter data, their API latency is typically much higher (p50 > 1,200ms) and prices are significantly steeper ($2.00 / $10.00 per million tokens). Since you already ingest the tweet data via a webhook pipeline, you do not need Grok's live Twitter search capabilities. Paying a premium for slower extraction on pre-loaded text is inefficient.
2.  **Deep Reasoning Models (OpenAI o1/o3-mini, DeepSeek-R1):**
    *   **Why:** These models enforce chain-of-thought processing before replying. While powerful, this adds several seconds of latency and exponentially increases token consumption (and costs). They are not suited for real-time crypto execution paths.
3.  **Large Frontier Models (GPT-4o, Claude 3.5 Sonnet):**
    *   **Why:** At $2.50 to $15.00 per million tokens, utilizing these models for basic entity extraction and noise filtering is unnecessary. Smaller 8B-class models are more than capable of executing this task with correct prompt engineering.

---

## Suggested System Contract (Prompt File Template)

This prompt can be injected into your Tier 3 LLM calls to ensure structural output and precision:

```yaml
system_instructions: |
  You are an expert crypto intelligence pipeline subsystem for Solana small-cap tokens.
  Analyze the provided input tweet (including any quoted tweet metadata) and extract actionable token signals.

  CRITICAL RULES:
  1. Target Memecoins/Small Alts: Prioritize newly launched, pump.fun style tokens, small projects, or small alts.
  2. Suppress Noise: Explicitly ignore macro-only assets (BTC, ETH, SOL), common grammar stems (and, the, very), and generic disclaimers (NFA, DYOR).
  3. Context Merging: If the anchor tweet has low information (e.g. "Looks good, NFA") but quotes a project launch tweet, merge the context. The target token is from the quoted tweet, while the disclaimer is from the anchor tweet.
  4. Output JSON exclusively following the strict schema. No conversational prose.

JSON_schema:
  type: object
  properties:
    candidates:
      type: array
      items:
        type: object
        properties:
          stem: { type: string, description: "Lowercased ticker, project name, or launch phrase." }
          score: { type: number, description: "Confidence score between 0.0 and 1.0." }
          source: { type: string, enum: ["anchor_text", "quoted_text", "regex_fallback"] }
          noise_class: { type: string, enum: ["none", "disclaimer", "macro_asset", "common_word"] }
    launch_intent: { type: number, description: "Probability (0.0 - 1.0) that the author intends to buy, trade, or highlight a launch." }
    abstain: { type: boolean, description: "Set to true if the text is pure macro news, unrelated banter, or contains zero token entities." }
```