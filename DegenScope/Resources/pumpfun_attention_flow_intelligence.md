# Pump 14b Attention and Flow Contract

`pump_attention_balanced_shadow_v1` is disabled by default and always shadow-only.
It persists observations and decisions but has no subscriber, route-building, signing, or
ScopeTrade dependency.

## Evidence and formulas

- First-party observation routes are limited to current live discovery, per-mint payload,
  metadata, creator profile, and creator launch history. Each value retains route,
  observed/received time, capability state, and adapter version.
- `viewer_velocity` uses `(viewer_now - viewer_then) / actual_elapsed_seconds`.
  `viewer_acceleration` is the difference between adjacent velocity values.
- Surprise uses the rolling median and MAD; zero-MAD or undersampled histories are unknown.
  Spikes use configured activation and hysteresis thresholds. Persistence is qualifying
  observed seconds divided by total observed seconds. Reversal is a negative velocity or
  post-positive-spike collapse.
- The formula version is `pump_attention@v1`; policy decisions record
  `pump_attention_policy@v1` and the active configuration version.

## Safety boundary

Direct-chain flow is accepted only where the parser proves mint identity, participant, and
amount. The current buy/sell replay proves event-family classification only, so per-mint net
flow, buyer diversity, cluster claims, curve breakout, and flow confirmation remain incomplete
or `unknown`. See `playground/out/pumpfun_attention_flow_replay/spike_report.json`.

No attention policy may create a trade intent. `attention_ignition`, `viewer_swarm`, and
quality context can only emit shadow/watch evidence; confirmation, organic accumulation,
curve breakout, migration momentum, and revival remain blocked whenever their direct evidence
is unavailable.

## Operator checks

Run `poetry run python playground/tests/pumpfun_attention_flow_preflight.py` before enabling
any API-dependent field. It writes a new 14b-only capability matrix and does not modify the
completed 14a0 artifacts. Route health, freshness, sampling state, incomplete flow windows,
and policy outcomes are durable SQLite records under the Pump 14b migration.

## 14c candidate and outcome terminology

`pump_candidate_states` owns one active `(solana, normalized_mint)` lifecycle. A candidate is
an analysis record, not a recommendation. Its primary signal is the first alert-eligible
qualified decision in that lifecycle; later policy results become evidence updates and cannot
reset that clock or count as another opportunity.

Normal material updates use the versioned 60-second cooldown and same-evidence suppression.
Verified migration and material risk updates may bypass that cooldown. Cards expose stored
reason codes, evidence IDs, timestamps, unknowns, contradictions, and only optional fields
whose capability state is available. They do not make unavailable values look clear or zero.

Outcome rows are operator-only. `MFE` and `MAE` are labelled analytical excursions, never
default PnL. Analytical outcomes require a fresh, source-labelled, fillable reference quote;
otherwise they record an explicit exclusion. Actual execution PnL is a separate field and is
populated only from actual execution records.

The 14c flow gate currently remains blocked until the DegenScope direct transport captures
sanitized current `BuyV2` and `SellV2` fixtures. Run
`poetry run python playground/tests/pumpfun_flow_parser_completion.py` to refresh the honest
status artifact at `playground/out/pumpfun_flow_parser_completion/spike_report.json`.
