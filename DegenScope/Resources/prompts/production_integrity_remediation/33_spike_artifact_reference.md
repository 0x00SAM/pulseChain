# Prompt 33 Spike Artifact Reference (Consumer Contract)

**Remediation id:** `production_integrity_remediation_33`  
**Status:** COMPLETE (implementation + rate-limit spike settled) — 2026-07-18  
**Rule:** Downstream soak, verification, and follow-on prompts **must consume these
locked artifacts and discrepancy entries**. Do **not** re-open Pump frontend-api
docs for rate-limit existence, re-measure burst-only schedules as proof of
“no limits,” re-litigate suffix+PumpSwap as origin, or re-spike Dex pair-details
launchpad fields as graduated origin.

Prompt `33` owns ScopeDex `solana_pumpfun_gainers_m5` late-bind provenance,
canonical `pump_swap_pool` retarget, stamp-once on `alert_queued`, and
Gecko-style Pump HTTP throttle/retry. Trade / EI / social / keyboard Pump
re-provenance and Band A/B/OG knob retunes remain **OUT**.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Pump provenance + pool probe | `playground/out/scopedex_gainer_origin_probe/pump_api_origin_probe.json` |
| Pump rate-limit spike (bursts + sustained) | `playground/out/pump_api_rate_limit/spike_report.json` |
| Sustained 429 follow-up | `playground/out/pump_api_rate_limit/sustained_report.json` |
| Rate-limit spike module | `playground/tests/pump_api_rate_limit_spike.py` |
| Admission dump baseline | `playground/out/pumpfun_gainers_pipeline_admission_dump/admission_dump.json` |
| Cert / materiality honesty | `playground/out/scopedex_gainer_pair_and_admission_cert/` |
| Dex pair-details empty launchpad | `playground/out/launchpad_origin_contract/spike_report.json` |
| Permissionless PumpSwap policy | `playground/out/dexscreener_spike/launchpad_origin_probe/` |
| Discrepancy | `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` (2026-07-18 prompt 33) |
| Prompt | `Resources/prompts/production_integrity_remediation/33_scopedex_pumpfun_gainer_lineage_pair_and_m5_honesty.md` |

Rebuild rate-limit spike **only** if the base URL, route, or Cloudflare edge
behavior is believed to have changed:

```bash
poetry run python playground/tests/pump_api_rate_limit_spike.py
poetry run python -m json.tool playground/out/pump_api_rate_limit/spike_report.json >/dev/null
poetry run pytest -q tests/test_scopedex_pump_api_origin.py tests/test_pump_api_client_retry.py
```

## Locked findings → production mapping

| Finding | Landed production disposition | Downstream must |
| --- | --- | --- |
| `SDX-GAIN-08` graduated path needs live origin | `pump_api_proven_launchpad_id` unlocks `_launchpad_graduation_allowed` | Do not weaken lineage to venue suffix proof |
| `SDX-GAIN-09` permissionless pumpswap ≠ origin | Tests keep `*pump`+pumpswap without provenance as fail | Do not reintroduce retracted origin |
| `SDX-GAIN-13`–`16` Pump fields / non-pump programs | `origin_provenance.parse_pump_origin_payload`: `program=pump` + non-empty `bonding_curve` | Gate on program, not HTTP 200 |
| `SDX-GAIN-14`–`15` pool preference | Retarget to `pump_swap_pool` **before** venue | One Pump call; no second round-trip |
| `SDX-GAIN-17`–`18` client ownership | Lifecycle `PumpApiClient` from `PumpfunIntelligenceConfig`; injected into `ScopeDexWorker` | Do not require attention shadow runtime |
| `SDX-GAIN-19` venue-before-lineage | Pumpfun path: suffix → late-bind → classify → venue → lineage | Other presets keep legacy order |
| Rate limits exist (owner amendment) | `PumpApiClient` RPM throttle + retries; `Retry-After` capped | Do not label rate limits `unknown-needs-spike` |
| Auth for `GET /coins/{mint}` | Spike ran with `auth_configured: false`; 200/429 observed | Token optional for this read; keep config field; do not re-spike “auth required” |
| `SDX-GAIN-11` flat m5 | Unchanged Band A/B/OG knobs | Separate silence class — not an origin HOLD |

## Locked verdict rows

| Row | Verdict | Evidence key | Meaning |
| --- | --- | --- | --- |
| Burst schedule (320 req, concurrency ≤40) | All HTTP 200 | `spike_report.json` → cycles 1–5; `total_rate_limited: 0` | Bursts alone do **not** prove unlimited |
| Sustained concurrency 30 ~46s | **rate_limited_observed** | `sustained_report.json` → `1590` req, `14`×429, `Retry-After: 300` | Limits are real under enrich-like concurrency |
| Production resilience | **PROCEED** | live `pumpfun.intelligence.*` + `api_client.py` | Throttle 120 rpm; max_retries 3; max_retry_after 15s |
| Provenance predicates | **PROCEED** | `origin_provenance.py` + tests | `program.casefold()=="pump"` + bonding_curve |
| Materiality before API | **PROCEED** | `test_materiality_fail_does_not_call_pump_client` | Flat-m5 / materiality fail ⇒ no Pump call |
| Fail closed on API miss | **PROCEED** | late-bind + lineage tests | Exhausted 429/error ⇒ no fake origin |
| Suffix+PumpSwap origin | **REJECTED / retracted** | prompt §0 + tests | Capability forbidden, not deferred |
| Trade/EI Pump re-probe | **OUT** | prompt §0 / §14 | Stamp-once reuse only in this slice |

## Production config lock (2026-07-18)

| Key | Value | Note |
| --- | --- | --- |
| `scopedex.lineage_origin.pump_api_origin_enabled` | `true` | Rollback: `false` |
| `pumpfun.intelligence.frontend_api_base_url` | existing intelligence URL | Not top-level `PumpfunConfig` |
| `pumpfun.intelligence.request_timeout_seconds` | `10.0` | |
| `pumpfun.intelligence.rate_limit_rpm` | `120` | Raise only with soak evidence |
| `pumpfun.intelligence.max_retries` | `3` | Keep on 429 |
| `pumpfun.intelligence.retry_delay_seconds` | `1.0` | |
| `pumpfun.intelligence.max_retry_after_seconds` | `15.0` | Cap CF 300s |

## Claim-verified enrich gate order (`solana_pumpfun_gainers_m5`)

1. Dex enrich snapshot
2. Mint-suffix reject (when configured)
3. Cheap Fresh/Mid/OG materiality prefilter (same thresholds as `_record_enrichment`)
4. Late-bind `GET /coins/{mint}` **only if** materiality can pass and pumpfun origin still missing
5. Optional Dex retarget to API `pump_swap_pool`
6. Lineage classify (consumes `pump_api_proven_launchpad_id`)
7. Venue gate
8. Lineage member gate
9. `_record_enrichment` → Argus; stamp `launchpad_id` / `launchpad_origin_source` / `pump_swap_pool` / `market_link` on `alert_queued`

Other presets: classify → suffix → venue → lineage (unchanged).

## Per-prompt / consumer map

### Prompt `33` (this slice)
- Implementation complete; consume this file for acceptance residual classification.
- §12 item 7 rate-limit / auth / client-wiring rows are **settled** below — not open spikes.

### Future soak / ops / verification agents
- Confirm live: materiality-pass pumpfun rows reach Argus; flat-m5 does not call Pump;
  Bags/LaunchLab unchanged; stamped buy path has no new Pump call.
- Do **not** re-run rate-limit spike unless edge/URL/route changes.
- Do **not** treat absent live Argus lift yet as a capability blocker for the landed
  code path (see residuals).

### Trade / EI / social / keyboard prompts
- Reuse stamped `launchpad_origin_source` / `pump_api_proven_launchpad_id` /
  `pump_swap_pool` from ScopeDex alerts when present.
- Do **not** add Pump API re-provenance in those surfaces without a new owner prompt.

### Band A/B/OG / flat-m5 silence owners
- `SDX-GAIN-11` remains a **separate** product silence class.
- Origin fix does not authorize Fresh/Mid/OG knob rollback.

## Residuals (impact-classified — do not over-block)

| Residual | Class | `blocks_implementation` | `blocks_cutover` | What is still known / minimum proof |
| --- | --- | --- | --- | --- |
| Exact CF RPM threshold not mapped (only burst vs sustained 429) | Measurement / observability gap | **false** | **false** | Limits exist; production throttle+retry+cap landed; synthetic retry tests cover 429/`Retry-After` |
| Spike without `api_token` (`auth_configured: false`) | Measurement gap (optional auth) | **false** | **false** | Public coin reads succeed without token; keep token field for environments that need it |
| Live soak Argus enqueue lift not yet observed post-deploy | Measurement / observability gap | **false** | Soft soak checklist only | Unit/integration prove unlock + materiality skip + stamp; soak validates volume, not capability |
| Part A `true_pump_wrongly_skipped` heuristic label | Measurement caveat (already documented) | **false** | **false** | Use as lane-discard baseline, not Pump-API truth |
| Flat m5 admit-0 under current knobs | Narrow product silence (out of scope) | **false** for prompt 33 | **false** for origin path | Cert `gate_counterfactual.json`; do not HOLD origin on flat-m5 |
| Exact CF `Retry-After: 300` full-wait behavior | Narrow policy HOLD on **sleeping 300s** | **false** for retries | **false** | Cap at 15s then fail closed — intentional |

**Hard rule for consumers:** none of the residuals above may be rewritten as
`unknown-needs-spike` capability blockers for late-bind provenance, throttle/retry,
or stamp-once. Only a **new** owner prompt may reopen trade/EI re-probe or Band knobs.
