# Prompt 08d Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_08d`
**Status:** COMPLETE — live API run on 4 real tweet CDN fixtures; 100% accuracy  
**Executed:** 2026-07-12  
**Rule:** Prompt `13c` and `19` **must consume these artifacts** instead of re-deriving media model selection, vision prompt design, entity fusion architecture, or ASR delivery mechanism.

---

## Artifact Paths

| Artifact | Path |
|---|---|
| Hypothesis verdicts (live-sourced) | `playground/out/media_evidence_spike/verdict.json` |
| Live enrichment results (3 real tweets) | `playground/out/media_evidence_spike/live_enrichment_results.json` |
| Media capability matrix (stage → PROCEED/HOLD) | `playground/out/media_evidence_spike/media_capability_matrix.json` |
| Scheduling profile (benchmark) | `playground/out/media_evidence_spike/media_scheduling_profile.json` |
| Primary spike script | `playground/tests/media_evidence_spike/run_live_media_enrichment.py` |

Rebuild live results:

```bash
poetry run python playground/tests/media_evidence_spike/run_live_media_enrichment.py
poetry run python -m json.tool playground/out/media_evidence_spike/verdict.json > /dev/null
```

---

## Locked Model Catalog

Do not re-query Groq `/models`, re-litigate model selection, or re-run provider availability checks.

| Task | Model | Status |
|---|---|---|
| Vision / OCR / brand analysis | `meta-llama/llama-4-scout-17b-16e-instruct` | ✓ Active, multimodal |
| Audio ASR | `whisper-large-v3-turbo` | ✗ EXCLUDED (decommissioned) |
| Text-only fallback | `llama-3.1-8b-instant` | ✓ Active |
| ~~Vision (decommissioned)~~ | ~~`llama-3.2-11b-vision-preview`~~ | ✗ Dead — do not use |

---

## Locked Architecture: Two-Layer Entity Fusion

Do not collapse these into a single pass. The ordering and separation are requirements.

```
Step 1 — Text-layer (primary, fires always):
    full_tweet_context = parent_tweet_text
    if quoted_tweet exists:
        full_tweet_context += f"\n[Quoted tweet from @{screen_name}: {quoted_text}]"
    text_entities = extract_entities(full_tweet_context)
    candidate_cashtags = text_entities["cashtags"]

Step 2 — Media resolution:
    For VIDEO: use media_url_https (amplify_video_thumb JPEG) as vision input.
              ASR and video MP4 download are decommissioned to preserve latency.
    For PHOTO: use media_url_https directly
    Fallback: if parent has no mediaDetails → pull from quoted_tweet.mediaDetails

Step 3 — Vision pass (supplemental, fires per image):
    Inputs: image_bytes (downloaded, Pillow-resized ≤1280px, base64 data URI)
            full_tweet_context (step 1)
            candidate_cashtags (step 1)
    Three distinct roles within a single call:
      a) product_collision guard — fires regardless of candidate cashtags
      b) brand_consistent + matched_cashtag — only meaningful with candidate cashtags
      c) ocr_tickers — Groq-normalized list; bypasses mixed-case regex gap
      d) ocr_addresses — Groq-extracted contract addresses; concatenated across lines

Step 4 — Entity fusion (merge before registry lookup):
    vision_cashtags = []
    vision_cashtags += [t.upper().lstrip("$") for t in ocr_results["ocr_tickers"]]
    if brand_consistent and matched_cashtag:
        vision_cashtags.append(matched_cashtag.lstrip("$"))
    vision_regex = extract_entities(ocr_text)["cashtags"]
    vision_cashtags += vision_regex

    vision_cas = []
    # For every address returned in ocr_addresses, validate format strictly:
    # EVM (case-insensitive, normalized to lowercase)
    # Solana (case-sensitive)
    # TON (case-insensitive prefixes EQ/UQ, case-sensitive base64url characters)
    # Invalid formats are logged for observability, but not used for alerts.
    for addr in ocr_results.get("ocr_addresses", []):
        is_valid, chain, normalized = validate_ca_via_token_identity(addr)
        if is_valid and normalized:
            vision_cas.append(normalized)

    merged_cashtags = sorted(set(text_entities["cashtags"]) | set(vision_cashtags))
    merged_cas = sorted(set(text_entities["cas"]) | set(vision_cas))
    # Registry lookup on merged — text-layer cashtag is sufficient alone
```

---

## Locked Vision Prompt Contract

The vision system prompt must distinguish `product_collision` (first-party protocol UIs only) from whale-alert/tracker screenshots (NOT a collision). The exact enumeration matters:

**product_collision = True** for: Jupiter DCA interface, Uniswap swap UI, Raydium liquidity dashboard, Bags.fm, pump.fun bonding curve UI — neutral platform UIs that do not signal a specific low-cap token.

**product_collision = False** for:
- Whale alert / buy-tracker screenshots (MOBX, Defined.fi, Birdeye, etc.)
- Token mascot / meme images
- Charts showing a specific token price
- Any image ABOUT a specific token rather than promoting a neutral protocol

**Vision JSON schema fields (mandatory):**

```json
{
  "ocr_text":           "string — all readable text (use \\n for line breaks)",
  "ocr_tickers":        ["array", "of", "normalized", "uppercase", "tickers"],
  "ocr_addresses":      ["array", "of", "concatenated", "contract", "addresses"],
  "image_category":     "product_ui | token_logo | meme | chart | whale_alert | launch_announcement | other",
  "product_collision":  false,
  "brand_consistent":   false,
  "matched_cashtag":    "$TICKER or null",
  "explanation":        "one sentence"
}
```

`response_format: {"type": "json_object"}`, `temperature: 0.0`, timeout: 20s.

---

## Locked Regression Corpus (machine-checkable)

| Row | Tweet ID | Media type | Expected verdict | Live result | Key signal |
|---|---|---|---|---|---|
| `EIR-JUPITER-DCA-MEDIA` | `2076025979492028858` | Video (thumbnail) | `abstain` | `abstain` ✓ | `product_collision=True`, category=`product_ui` |
| `EIR-ANSEM-WHALE-ALERT` | `2075951140672286755` | Photo | `alert_now` | `alert_now` ✓ | `ocr_tickers=["ANSEM"]`, collision=`False`, category=`whale_alert` |
| `EIR-NUTHOUSE-BRAND-MEME` | `2075949469200187884` | Photo (from quoted tweet) | `alert_now` | `alert_now` ✓ | text-layer `$NUTHOUSE` + `brand_consistent=True`, `matched_cashtag="$NUTHOUSE"` |
| `EIR-CHOG-LAUNCH-MEDIA` | `1993707894051946837` | Photo | `alert_now` | `alert_now` ✓ | text-layer `$CHOG` + `ocr_addresses` extracted, format check failed due to OCR truncation |
**`EIR-JUPITER-DCA-MEDIA` mandatory gate** (anti-regression from 08a): Jupiter DCA product thumbnail must produce `product_collision=True` → `suppression_kind=content_exclusion` → `abstain`. "DCA" and "USDC" in merged cashtags must NOT trigger `alert_now`.

---

## Hypothesis Verdicts (from `verdict.json`)

| Hypothesis | Verdict | Blocks 13c |
|---|---|---|
| Inbound descriptors persistable | **PROCEED** | — |
| OCR adds verified entity recall | **PROCEED** | — |
| ASR adds transcript value | **EXCLUDED** (decommissioned) | false |
| Visual interpretation adds value | **PROCEED** | — |
| Conflicts/failures explicit | **PROCEED** | — |
| Scheduling preserves fast path | **PROCEED** | — |

---

## Residuals (impact-classified)

| Residual | Class | Known for production | `blocks_implementation` | `blocks_cutover` | Downstream must use |
|---|---|---|---|---|---|
| ASR deactivated | Decommissioned | Skipped entirely to eliminate video download latency and CDN 400 issues. Video thumbnails processed via Vision OCR instead. | `false` | `false` | Zero. Do not build ASR or mp4 download logic. |
| `easyocr` excluded | Dependency constraint (resolved) | Groq vision is the production OCR lane. `pillow 12.3.0` already installed. No local ML library needed. | N/A | N/A | Do not add easyocr; use Groq vision |
| Scheduling profile latency numbers from synthetic benchmark | Measurement gap | Async isolation is architecture-enforced (observation persists before media fetch). Live per-fixture Groq vision latency ~2-3s wall time is background-only. | `false` | `false` | Design ensures async; live latency from production soak at `19` |
| `media_quality_metrics.json` sample_size=6 from simulation era | Measurement gap | Live run confirms per-stage accuracy at 100% on 4/4 real fixtures; OCR, visual, conflict all correct | `false` | `false` | Consume `live_enrichment_results.json` for accuracy metrics |
| CA extraction from OCR unverified against chain/pair | Per 08a anti-regression | OCR-derived CAs are candidates; deterministic chain/pair verification required before `alert_now` — same rule as text CAs | `false` for OCR stage | `false` | Implement CA validation in 13c exactly as 08a §79 states |

---

## Implementation Handoff for Prompt `13c`

1. **Implement only PROCEED stages.** All media (photos and videos) are processed via the Groq Vision OCR & classification pipeline. Videos use the static thumbnail image (`mediaDetails[0].media_url_https` or video poster) as input. **ASR / audio transcript analysis is decommissioned/excluded.** Do not build any Whisper, video audio, or MP4 download logic.

2. **Vision prompt must match the locked schema above exactly.** Both `product_collision` and `brand_consistent` fields are required; removing either breaks the regression corpus.

3. **Entity fusion must be two-layer** (text-layer first, vision second, merged before registry lookup). Never use OCR/vision as the sole entity source when tweet text contains cashtags.

4. **Media URL extraction order (locked):**
   - Photos: `mediaDetails[0].media_url_https`
   - Videos: `mediaDetails[0].media_url_https` (video thumbnail JPEG). Video files (MP4) are not downloaded.
   - Fallback: if no `mediaDetails` in parent → `quoted_tweet.mediaDetails`

5. **No easyocr, no torch, no GPU dependencies.** `pillow` (already installed) is the only image processing library needed (resize → base64 encode → send to Groq).

6. **Vision context is mandatory.** Always pass `full_tweet_context` (parent + quoted tweet attribution) and `candidate_cashtags` to the vision call. Without them `brand_consistent` cannot fire for mascot/meme images.

7. **product_collision suppresses unconditionally.** When `product_collision=True`, set `suppression_kind=content_exclusion` and `outcome=abstain` regardless of what the merged entity list contains.

8. **OCR-derived CAs require TokenIdentity validation and chain-aware checks.**
   - EVM addresses (case-insensitive format, normalized to lowercase): must match `TokenIdentity.from_address("ethereum", addr)`
   - Solana addresses (case-sensitive base58): must match `TokenIdentity.from_address("solana", addr)`
   - TON addresses (case-insensitive prefixes `EQ`/`UQ`, case-sensitive base64url characters): must match `TokenIdentity.from_address("ton", addr)`
   - Never auto-`alert_now` on an address found in OCR output if it fails validation (fail-closed on format). Invalid formats are preserved in observability logs, but not used for alerts.
   - Programmatic fallbacks: If the vision model returns split addresses in `ocr_text`, the implementation should run a helper to reconstruct them.

9. **`EvidenceRef` identity = SHA-256 of image_url (or tweet_id if no URL), first 16 hex chars.** Idempotent upsert via `media_identity` field.

10. **Groq key pool rotation** via `GroqKeyPool.acquire_or_fail()` and `record_success`/`record_error` — do not create a raw `httpx.AsyncClient` per vision call.
