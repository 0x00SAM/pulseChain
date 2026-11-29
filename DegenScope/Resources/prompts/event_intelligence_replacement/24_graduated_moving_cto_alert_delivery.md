# Graduated Moving & Community Takeover Alert Delivery

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `scopedex_graduated_moving_cto_alert_delivery`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** None
- **Owner Intent / Done-when:** Polling of DEX Screener community takeovers (CTOs) is active on Solana and BSC, candidates are enriched and evaluated against the Graduated Moving rules, and alerts are successfully dispatched to Telegram using photo-banners (with text fallbacks) and standard DegenScope keyboard controls.
- **Allowed production change:** `src/degenscope_v2/core/config.py`, `src/degenscope_v2/alerting/argus_delivery.py`, `src/degenscope_v2/alerting/product_labels.py`, `src/degenscope_v2/alerting/telegram_client.py`, `src/degenscope_v2/alerting/alert_router.py`, `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/scopedex/dexscreener_events_listener.py`, `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/social/argus_ravn_response.py`, and test files.

---

## 2) Objective and Business Context

In modern memecoin markets, tokens that graduate from launchpad bonding curves (e.g. Pump.fun) undergo an immediate sniper/bundler dump phase lasting 15 to 30 minutes, often crashing the price. Once this supply overhang is digested, community takeovers (CTOs) or organic buy volume can drive a recovery ("crawl-up").

The objective of this task is to:
1. Replace the legacy, resource-heavy WebSocket token profile updates listener with a high-frequency REST polling listener for DEX Screener Community Takeovers (CTOs), acting as a fast-lane candidate producer.
2. Build the **"Graduated Moving"** alert lane to process these candidates, enforcing strict post-graduation age limits, multi-timeframe non-negative checks, and buy/sell volume balance constraints to filter out dead cat bounces.
3. Enhance the Telegram delivery pipeline to support banner image (photo) messages with a robust text-only fallback.

---

## 3) Prior Investigation Findings & API Context

### A) DEX Screener Community Takeovers API
The REST endpoint `https://api.dexscreener.com/community-takeovers/latest/v1` lists tokens where the DEX Screener community has claimed the profile after the original deployer's exit. 

- **Rate Limit**: 60 requests per minute.
- **Request Parameters**: Accepts `chainId` comma-separated filters (e.g. `?chainId=solana,bsc`).
- **Response Format**: Returns a JSON array of objects with the following schema:
  - `url` (string, URI)
  - `chainId` (string)
  - `tokenAddress` (string)
  - `icon` (string, URI)
  - `header` (string, URI, nullable)
  - `description` (string, nullable)
  - `links` (array of objects containing `type`, `label`, and `url`, nullable)
  - `claimDate` (string, ISO date-time)

### B) Bot/Sniper Graduation Trap & The Dump Window
- **The Metric**: *Time to Graduate* (duration from token creation to DEX migration).
- **The Finding**: Extremely fast graduation times (<5 minutes) are strongly correlated with negative post-graduation returns due to high bot/sniper concentration. Slow-graduating tokens (>50 minutes) show a much more organic distribution and higher recovery ROI.
- **The Washout Window**: Snipers liquidate their positions within the first 15 minutes of DEX migration. Gating post-graduation age starting at **15 minutes** (lower limit) avoids this initial dump phase while capturing recovery crawl-ups up to **24 hours** (upper limit).

### C) Multi-Timeframe Gating & Volume Balance
- **Dead Cat Bounce filtering**: Enforcing `price_change_h1 >= 0`, `price_change_h6 >= 0`, and `price_change_h24 >= 0` ensures we do not alert on short-term price spikes (5m breakouts) of tokens in active hourly downtrends.
- **Buy Volume Dominance**: Sustainable recovery requires positive buying pressure. Enforcing `volume_buy_h24 > volume_sell_h24` when data is present ensures long-term momentum.

---

## 4) Codebase Anchors

- **`src/degenscope_v2/core/config.py`**:
  - `DexScreenerEventsConfig` — Target for adding CTO polling, API URL, and interval configurations.
  - `OgPumpGateConfig` — Target for adding multi-timeframe checks and buy/sell volume configurations.
  - `ScopeDexConfig` — Target for registering new gate configs.
- **`src/degenscope_v2/alerting/argus_delivery.py`**:
  - `ARGUS_DELIVERY_TRIGGERS` — Target for registering `SCOPE_GRAD_MOVING_ALERT` and `SCOPE_GRAD_MOVING_ANALYZER`.
- **`src/degenscope_v2/alerting/product_labels.py`**:
  - `ProductLabel`, `PRODUCT_LABELS`, `_PRODUCT_OPERATOR_LABELS` — Target for adding `"graduated_moving"` mapping.
- **`src/degenscope_v2/alerting/telegram_client.py`**:
  - `send_message_with_retry` — Target for adding `send_photo` support.
- **`src/degenscope_v2/alerting/alert_router.py`**:
  - `process_alert_queued_event` — Target for photo delivery routing and formatters.
- **`src/degenscope_v2/alerting/message_formatter.py`**:
  - `format_scope_alert_message` — Reference for alert string builders.
- **`src/degenscope_v2/scopedex/dexscreener_events_listener.py`**:
  - `DexScreenerEventsListener` — Replace the profile WS task with the polling loop.
- **`src/degenscope_v2/scopedex/worker.py`**:
  - `ScopeDexWorker`, `_record_enrichment`, `_queue_argus_ravn_response` — Target for worker routing and enqueuing.
- **`src/degenscope_v2/social/argus_ravn_response.py`**:
  - `evaluate_og_pump_gate` — Gating evaluation engine.

---

## 5) Scope Contract

- **In**:
  - Async REST polling task in `DexScreenerEventsListener` hitting `https://api.dexscreener.com/community-takeovers/latest/v1` for Solana and BSC chains.
  - Configurable polling interval (default 2.0s to poll fast while staying within the 60 requests/minute limit) and in-memory LRU/limited deduplication cache (default 1000 items).
  - Multi-timeframe price and buy/sell volume gating inside `evaluate_og_pump_gate` and `evaluate_graduated_moving_gate`.
  - Photo alert support inside the Telegram client, calling `send_photo` with a fallback to text-only `send_message` if the image fails.
  - Dedicated trigger kind (`graduated_moving`) and Telegram alert tags (`SCOPE_GRAD_MOVING_ALERT`, `SCOPE_GRAD_MOVING_ANALYZER`).
- **Out**:
  - Custom inline keyboards for explorer links (reuse standard DegenScope trading keyboards).
  - Live trading execution path for crawler tokens.
  - Deletion of legacy WebSocket connections unless specified by configuration flags.

---

## 6) Behavior Contract

### A) CTO Polling Producer
1. The listener runs a background polling loop targeting `/community-takeovers/latest/v1` (with target query params for configuring active chains, such as `chainId=solana,bsc`).
2. An in-memory cache deduplicates candidates based on token address.
3. For each newly seen community takeover, the listener enqueues a `ScopeDexEnrichTarget` with a priority boost and the custom role `"community_takeover"`.

### B) Enriched Gating Engine
1. The candidate is enriched by the worker with `MarketSnapshot` details (liquidity, price changes across 5m/1h/6h/24h, buy/sell volumes, and transaction counts).
2. For `"community_takeover"` roles, the worker evaluates the target against the `Graduated_Moving` gate.
3. The `Graduated_Moving` gate requires:
   - `lineage_status == "verified_graduated"`.
   - Age since DEX migration is between **15 minutes** and **24 hours** (both limits configurable).
   - 5-minute price change is positive (at least **5.0%** up, configurable).
   - 1h, 6h, and 24h price changes are all non-negative (`>= 0`).
   - 24h buy volume is strictly greater than sell volume (`volume_buy_h24 > volume_sell_h24` when data is present).
   - Cooldown and liquidity limits are satisfied.
4. Standard lanes checking mature tokens also evaluate these non-negative checks and buy volume gates if configured.

### C) Rich Alert Delivery
1. The alert router maps the `"graduated_moving"` trigger to `"SCOPE_GRAD_MOVING_ALERT"` / `"SCOPE_GRAD_MOVING_ANALYZER"` budgets.
2. The message is formatted in the house style, printing the token metadata, description, and social links parsed from the profile.
3. If the profile contains a `header` banner image URL:
   - The bot attempts to deliver a photo message with the alert as the caption (truncated to 1024 characters).
   - If the photo call fails (e.g. invalid URL, connection timeout, block), the bot automatically falls back to sending a text-only message, preserving the alert content.
4. The alert uses the standard, native DegenScope trade execution keyboards for Solana.

---

## 7) Spike Contract & Code References

- **Reference Project (Polling Loop & Deduplication)**: Review `External_Projects_to_Reference/dexscreener_monitor_v2/DexScreenerFetcher.py` and `orchestrator.py` to see the structure of the HTTP polling loop, `profile_manager.py` for size-limited deduplication cache. Note that the reference project hits `token-profiles/latest/v1` but serves as the reference architecture for HTTP polling and deduplication.
- **Reference Project (Alerts & Images)**: Review `External_Projects_to_Reference/dexscreener_monitor_v2/telegram_alerter.py` to see the structure of escaping markdown and sending photos with captions.
- **DegenScope Keyboard Reference**: Review `create_scope_alert_keyboard` inside `src/degenscope_v2/alerting/message_formatter.py` to understand inline keyboard creation.

---

## 8) Verification Plan

### Automated Tests
- Run tests asserting the new gating logic and delivery fallbacks:
  ```bash
  poetry run pytest tests/test_argus_og_pump_delivery.py
  ```
- Run static checks and syntax formatters:
  ```bash
  poetry run mypy src/
  poetry run black src/ --check
  poetry run ruff check src/
  ```

### Manual Verification
- Start the server and confirm the polling loop initializes and connects to the DEX Screener CTO endpoint.
- Verify that telemetry counters increment on enqueues and alerts.
- Check the database startup migration logs to confirm schema validation passes.

---

## 9) Detailed Implementation Checklist

### A) Configuration Layer (`src/degenscope_v2/core/config.py`)
1. **`DexScreenerEventsConfig` Updates**:
   - Set the default of `subscribe_profile_updates` to `False`.
   - Add `cto_polling_enabled: bool = True`
   - Add `cto_polling_interval_seconds: float = 2.0`
   - Add `cto_api_url: str = "https://api.dexscreener.com/community-takeovers/latest/v1"`
2. **`OgPumpGateConfig` Updates**:
   - Add `require_non_negative_h1: bool = True`
   - Add `require_non_negative_h6: bool = True`
   - Add `require_non_negative_h24: bool = True`
   - Add `require_buy_volume_greater_h24: bool = True`
3. **Define `GraduatedMovingGateConfig`**:
   - Include properties: `enabled: bool = True`, `min_post_graduation_age_minutes: float = 15.0`, `max_post_graduation_age_hours: float = 24.0`, `min_price_change_m5: float = 5.0`, `min_liquidity_usd: float = 2000.0`, `min_volume_m5: float = 500.0`, `min_txns_m5_buys: int = 5`, `min_buy_share: float = 0.5`, `max_sane_m5_pct: float = 500.0`, `require_non_negative_h1: bool = True`, `require_non_negative_h6: bool = True`, `require_non_negative_h24: bool = True`, `require_buy_volume_greater_h24: bool = True`, and `cooldown_seconds: float = 300.0`.
4. **`ScopeDexConfig` Updates**:
   - Register `graduated_moving_gate: GraduatedMovingGateConfig`.
5. **Default Budgets**:
   - In `default_scopedex_argus_delivery_budgets`, register default rules for trigger `SCOPE_GRAD_MOVING_ALERT` (cap 4, window 900s) and trigger `SCOPE_GRAD_MOVING_ANALYZER` (cap 1, window 900s).

### B) Delivery & Product Taxonomy
1. **`src/degenscope_v2/alerting/argus_delivery.py`**:
   - Add `SCOPE_GRAD_MOVING_ALERT` and `SCOPE_GRAD_MOVING_ANALYZER` to `ARGUS_DELIVERY_TRIGGERS`.
2. **`src/degenscope_v2/alerting/product_labels.py`**:
   - Add `"graduated_moving"` to `ProductLabel` type literal.
   - Add `"graduated_moving"` to `PRODUCT_LABELS` set.
   - Add `"graduated_moving": "Graduated Moving"` to `_PRODUCT_OPERATOR_LABELS` dict.
   - Update `resolve_product_label` to return `"graduated_moving"` if `"graduated_moving"` is found in `reason_codes`.

### C) Polling Task (`src/degenscope_v2/scopedex/dexscreener_events_listener.py`)
1. Modify `start()` to create and append an asyncio Task named `"dex_rest_cto"` calling `_poll_ctos_loop()` when `cto_polling_enabled` is active.
2. Inside `_poll_ctos_loop()`, use `httpx.AsyncClient` to poll `cto_api_url` every `cto_polling_interval_seconds`. Pass query parameters filtering for config-active chains (e.g. `chainId=solana,bsc`).
3. Deduplicate new takeovers using an in-memory collection (such as an `OrderedDict` with a maximum capacity of 1000).
4. For each unique takeover found, construct and enqueue a `ScopeDexEnrichTarget` with `role="community_takeover"`, `source_route="dexscreener_cto"`, and the payload mapped in the `enrich_context_json` metadata.

### D) Worker & Routing logic (`src/degenscope_v2/scopedex/worker.py`)
1. Implement `_maybe_queue_graduated_moving(self, snapshot, *, target)`:
   - Call `evaluate_graduated_moving_gate` using the configuration values.
   - Check and register a cooldown formatted as `f"graduated_moving:{snapshot.chain_id}:{snapshot.candidate_key}"`.
   - If allowed, call `_queue_argus_ravn_response` passing `trigger_kind="graduated_moving"`. Return `True` if queued, `False` otherwise.
2. In `_record_enrichment`:
   - If `target.role == "community_takeover"`, call `_maybe_queue_graduated_moving`.
   - In standard lanes, when the primary alert gate fails with `primary_gate_stale_pair`, check if the token qualifies as a graduated moving play first (`_maybe_queue_graduated_moving`) before falling back to `_maybe_queue_og_pump`.
3. In `_queue_argus_ravn_response`:
   - Map `trigger_kind == "graduated_moving"` to the budget keys `SCOPE_GRAD_MOVING_ALERT` and `SCOPE_GRAD_MOVING_ANALYZER`.

### E) Gating Implementation (`src/degenscope_v2/social/argus_ravn_response.py`)
1. Update `evaluate_og_pump_gate`:
   - Enforce non-negative checks on `price_change_h1`, `price_change_h6`, and `price_change_h24` if the respective configuration fields are enabled and the fields exist.
   - Enforce `volume_buy_h24 > volume_sell_h24` if the configuration field is enabled and the volume values exist.
2. Implement `evaluate_graduated_moving_gate`:
   - Enforce `lineage_status == "verified_graduated"`.
   - Validate post-graduation age (`observed_at - pair_created_at` where `pair_created_at` is extracted from the snapshot using `snapshot_pair_created_at(snapshot)`) is between `min_post_graduation_age_minutes` and `max_post_graduation_age_hours`.
   - Verify `price_change_m5 >= min_price_change_m5`.
   - Enforce multi-timeframe non-negative checks and buy/sell volume balance checks.

### F) Telegram Photo Alert & Formatting (`src/degenscope_v2/alerting/telegram_client.py` & `alert_router.py` & `message_formatter.py`)
1. **`telegram_client.py`**:
   - Add `send_photo_with_retry(bot, chat_id, photo, caption, parse_mode, message_thread_id, keyboard, limiter, max_retries, backoff_base)`.
   - Truncate the caption to 1024 characters. If sending the photo fails with a `TelegramError`, automatically fall back to delivering the caption as a text-only message via `send_message_with_retry`.
2. **`message_formatter.py`**:
   - Implement `format_graduated_moving_alert_message(view)`:
     - Output title as `🚨 *New Community Takeover* 🚨` (if `"community_takeover"` is in `reason_codes`) or `🎓 *New Graduated Moving Alert* 🎓`.
     - Print the token details, description, and social links parsed from the profile metadata.
3. **`alert_router.py`**:
   - Register `SCOPE_GRAD_MOVING_ALERT` and `SCOPE_GRAD_MOVING_ANALYZER` as triggers.
   - In `process_alert_queued_event`, extract `header` banner image from the `profile` payload.
   - Route to `format_graduated_moving_alert_message` and use the standard `create_scope_alert_keyboard`.
   - Call `send_photo_with_retry` if the banner image URL exists, otherwise fall back to `send_message_with_retry`.

---

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| CTO Polling | `dexscreener_events_listener.py` | Startup & polling logs | Rate-limit budget checks |
| Graduated Moving Gate | `argus_ravn_response.py` | Unit tests | Config validation |
| Multi-Timeframe Gating | `argus_ravn_response.py` | Unit tests | Degraded feed fallbacks |
| Photo Banners & Fallbacks | `telegram_client.py` & `alert_router.py` | Telegram delivery tests | Long description truncations |

---

## 11) Mandatory Claim Verification Gate

> [!CAUTION]
> Before modifying any code, you MUST:
> 1. Read the full `dexscreener_events_listener.py` and `worker.py` files to trace how targets are parsed and queued.
> 2. Confirm the exact signatures of the Pydantic configurations and database insertion helpers to prevent type mismatches.
> 3. Verify that `MarketSnapshot` has `price_change_h1` and `volume_buy_h24` attributes fully exposed in `models.py`.
> 4. Ensure no imports from `playground/tests/` enter production files.
