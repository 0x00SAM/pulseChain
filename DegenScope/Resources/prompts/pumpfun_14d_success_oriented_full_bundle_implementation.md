# Pump.fun 14d Success-Oriented Full-Bundle Implementation Prompt

## Objective

Complete the Pump.fun 14d bundle so prompt 15 inherits executable production seams, verified artifacts, and an actionable policy/profile matrix. Optimize for successful bounded rollout where evidence can be produced now; use `no_go` only after bounded attempts to close repo-local, fixture, replay, runtime, and live-probe gaps.

## Required Implementation Behavior

- Do not leave repo-local Pump.fun work as generic future work when it can be closed by code, fixture capture, replay, config, or prompt synchronization now.
- Close the 14c direct-flow prerequisite inside this bundle by proving BuyV2/SellV2 mint, participant, SOL amount, event time, source signature, source slot, and layout/parser version through sanitized fixtures.
- Implement lifecycle-owned Pump enrichment runtime proof: disabled mode, normal start/stop, outage, cancellation, backpressure, bounded cleanup, and direct-lane isolation.
- Implement 14d calibration and rollout surfaces: calibration runs, measured facts, operator reviews, policy/profile promotion decisions, closure rows, rollout caps, rollback triggers, and no-execution assertions.
- Produce a success-oriented matrix under `playground/out/pumpfun_shadow_calibration_rollout/` that records each policy/profile, evidence required, action taken now, proof path, measured result, rollout state, remaining blocker, and downstream prompt impact.
- Favor `approved_bounded_delivery` and `conditional_limited_rollout` when measured evidence supports them. Use `shadow_continue` only with a finite soak deadline and sample target. Use `no_go` only for proven unsafe/unsupported cases or unavailable external facts after bounded attempts.

## Safety Constraints

- ScopeTrade remains independently gated. 14d approval can enable bounded Telegram delivery only; no Pump policy may create trade intents, transaction builders, signing requests, or capital allocation changes.
- Do not log secrets or private keys. Use `.env`/config values through existing loading paths only.
- External Pump references and live probes are evidence inputs, not runtime dependencies.

## Verification

Run, at minimum:

```bash
poetry run python playground/tests/pumpfun_flow_parser_completion.py
poetry run python playground/tests/pumpfun_shadow_calibration_rollout_spike.py
poetry run pytest tests/ playground/tests/ -k 'pump or fee or listener or parser or attention or lifecycle' -q
poetry run mypy src/
poetry run black src/
poetry run ruff check src/
git diff --check
```

If live network/RPC probes cannot run in the current execution environment, the implementation must still produce deterministic repo-local artifacts and explicitly record the exact live evidence that remains to be gathered before broad delivery.
