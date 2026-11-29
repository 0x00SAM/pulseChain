# TASK: Implement the Verified Pons V2 Safety and Settlement Repairs

## Task metadata

- Prompt ID: `pons_degenscope_port_39`
- Task type: focused implementation of verified defects from the Prompt 38 review
- Repository: `DegenScope-V2-Production`
- Parent contract: `Resources/prompts/pons_degenscope_port/38_pons_v2_factory_curve_execution_and_phase_aware_migration.md`
- Evidence snapshot: 2026-08-14 local checkout, after the Prompt 38 migration slice
- Scope: only findings accepted in the empirical CodeRabbit review matrix below

## Executor contract

Implement the verified fixes in this prompt without reopening rejected findings as
implementation work. Preserve the settled Prompt 38 architecture: V1 remains
historical-only for new launches, V2 uses the pinned direct-EOA curve and V4 paths,
SQLite remains durable authority, one nonce owner serializes EOA transactions, and
V2 automated and manual execution remain disabled and dry-run in tracked effective
configuration.

Do not deploy, restart, fund, withdraw, approve on a live chain, sign with a
production key, broadcast, execute a trade, or perform any other live on-chain
mutation. Use deterministic fixtures, unfunded test identities, mocks, and receipt
payloads. Do not stage, commit, push, or publish. Preserve unrelated worktree
changes already present from Prompt 38. Do not print or persist secrets, signed raw
transactions, or private keys.

The goal is a minimal corrective slice, not a second V2 migration. Do not add a new
policy engine, persistence owner, Redis authority, nonce owner, watcher framework,
RPC path, or parallel manual-trading path. Reuse the existing contracts and helpers
identified below. If the current code differs materially from any claim in this
prompt, stop before production edits, record the discrepancy, and report it rather
than guessing.

## 1. Original objective and boundaries

Prompt 38 migrated active Pons new-launch execution from V1 vault/V3 behavior to
the pinned V2 factory, direct curve entry, phase-aware exits, and Universal Router
V4 while retaining V1 history. This repair prompt closes only the verified defects
that can corrupt V2 identity persistence, settlement facts, authorization evidence,
runtime routing, entry nonce safety, exit concurrency, or exit economics.

The implementation must preserve these boundaries:

- `LaunchFilterDecision` remains the sole authorization object.
- V2 curves must never be written into the historical V1 `pool_address` field.
- A successful transaction hash without a successful, identity-matching receipt is
  not a fill or exit.
- SQLite writes remain short and are performed through the existing
  `PersistenceStore`; RPC work stays outside transactions.
- Redis, where present, remains optional coordination/cache support and never becomes
  the durable authority for launch, position, attempt, or settlement facts.
- A callback or malformed notification may be skipped and recorded, but must not
  terminate the long-lived listener or turn an uncertain result into success.
- Existing V1 startup and V1 historical readers must remain available when V2 is
  configured but disabled.
- Existing strategy thresholds, capital thresholds, fee/tax semantics, and alert
  contracts must not be changed as part of these repairs.

## 2. Mandatory pre-code verification

Before editing any production source, inspect the current files, callers, callees,
tests, and exception contracts named in this prompt. Confirm each symbol, parameter
order, return type, persistence column, and lifecycle relationship against the live
checkout. Re-run the local drift checks required by Prompt 38 only as a read-only
guard; do not perform live signing or submission. If the pinned stack, runtime hash,
factory getter, ABI, or module contract has drifted, stop and report the exact
discrepancy before making production edits.

Inspect the relevant git history before choosing an implementation shape:

- `ccebebd` introduced the WSS `PonsListener` and its handler-error coverage path;
- the V1 exit-repository history establishes row-count-aware durable transitions;
- `3d2bbe9` and the surrounding Pons runtime history establish lifecycle-owned V1
  startup and cleanup;
- the current V2 files are part of the uncommitted Prompt 38 implementation slice,
  so do not infer nonexistent historical intent from a V2 commit.

The prior local verification baseline was 70 focused tests passing in 4.51 seconds.
Before changing code, inspect the focused suites and reproduce the relevant failing
or missing-behavior tests. After changing code, run the focused suites first, then
run the mandatory Poetry gates. Do not claim a clean result by omitting a failing
gate; classify unrelated failures separately.

## 3. Prior empirical findings matrix

The following matrix is the result of source inspection, caller/callee inspection,
git-history review, and focused empirical checks. `ACCEPT` means the next agent must
implement the bounded fix. `REJECT` means the suggestion was checked and must not be
implemented in this task unless the mandatory pre-code audit proves the underlying
reality has changed.

| ID | Verdict | Finding established by source and history | Scope consequence |
| --- | --- | --- | --- |
| 1 | ACCEPT | `PonsExitRepository.register_v2_tracking` updates only a subset of V2 columns on `ON CONFLICT(token_address)` and can leave V1/protocol or V2 identity fields stale. | Refresh `protocol_version` and all V2 identity columns from the excluded V2 row, together with the existing V2 state/economic fields. |
| 2 | ACCEPT | `update_v2_phase_and_allowance` commits an UPDATE filtered by V2 protocol but ignores whether a row matched. | Return or expose row-count information and make `_persist_state` react to a missing V2 row without changing successful commit behavior. |
| 3 | REJECT | Existing selector/topic literals are public pinned protocol constants; changing their representation to derived values is not a demonstrated runtime defect. | Do not perform cosmetic constant rewrites. |
| 4 | REJECT | The Permit2 address duplication in the helper was not included in the accepted defect set for this focused repair. | Do not widen this task to address-literal cleanup. |
| 5 | ACCEPT | `PERMIT2_ALLOWANCE_SELECTOR` is `b79c74d7`, while the decoder and Permit2 function contract require `allowance(address,address,address)` selector `927da105`. | Correct the selector and preserve calldata shape. |
| 6 | ACCEPT | `run_pons_runtime` checks `hasattr(config.pons, "v2")`; the Pons configuration always has the V2 model, so V1 can be bypassed even when V2 is disabled. | Dispatch V2 only from explicit V2 enablement and preserve V1 startup when disabled. |
| 7 | ACCEPT, narrow | Base `PonsListener` already catches handler exceptions and records degraded coverage, so listener survival is not the defect. The V2 callback still has no decision-stage skipped-attempt record when filter/supply preparation fails. | Isolate decision-stage failures, preserve cancellation, record a deterministic skipped attempt, and leave normal decision/supply processing unchanged. |
| 8 | ACCEPT | `v2_post_fill.on_entry` is inside the broad planning/submission `try`; post-fill failure can be classified as planning failure even after a confirmed fill was recorded. | Move post-fill processing after the confirmed fill record and keep planning failure persistence limited to planning/submission failures. |
| 9 | ACCEPT | Runtime falls back to `observation.launch_deployer` when the trading private key is empty, allowing a non-trading identity into preparation. | Reject before phase resolution and preparation when the configured trading key is empty; use only the configured trading EOA. |
| 10 | ACCEPT | Listener decoding uses truthiness for `logIndex` and `blockNumber`; valid zero can be replaced by a receipt-order fallback or missing values coerced to zero. | Distinguish absent, malformed, and legitimate zero values with the existing optional-value helpers. |
| 11 | REJECT | `PonsRpcClient.get_block_by_number` already validates the RPC result and raises on a non-mapping/None payload. | Do not add duplicate None normalization in the listener or weaken the RPC contract. |
| 12 | ACCEPT | Developer-buy aggregation only accepts deployer as both buyer and recipient, excluding the settled LaunchAndBuy buyer identity. | For the exact curve, require deployer recipient and buyer equal to deployer or the pinned LaunchAndBuy address, while preserving native/minimum checks. |
| 13 | ACCEPT | Approval signing passes `HexBytes.hex()` results without normalizing the missing `0x` prefix; the RPC boundary does not normalize these caller inputs. | Normalize signed hash and raw transaction strings before broadcast and receipt polling; preserve expected-hash comparison. |
| 14 | REJECT | Getter pin literals are not a runtime defect in the accepted repair scope. | Do not move identity pins or expand identity validation. |
| 15 | REJECT | Chain-ID parsing behavior was not accepted for this repair slice. | Do not alter identity error taxonomy or chain-ID parsing. |
| 16 | REJECT | Snipe-tax defaults and constants are already covered by the settled Prompt 38 contract. | Do not duplicate or relocate tax defaults. |
| 17 | ACCEPT | Opening-buy upsert refreshes economic columns but omits `snipe_tax_wei`, allowing corrected receipt facts to leave stale tax data. | Refresh `snipe_tax_wei` from the excluded row. |
| 18 | ACCEPT | Entry boundary preparation derives observed monotonic time from wall-clock time and launch timestamp instead of the actual receipt-observation monotonic timestamp. | Pass/use receipt-observation monotonic time where available; otherwise require confirmed-header proof and do not synthesize a wall-clock observation. |
| 19 | ACCEPT | Execution-disabled entry result returns an empty token even though the method receives the token. | Return the input token in the skipped result. |
| 20 | ACCEPT | Entry planning reserves a nonce before balance and latest-timestamp validation. | Complete those validations before nonce reservation; failed validation must not advance the nonce owner. |
| 21 | ACCEPT | V4 exit settlement computes a native balance delta but overwrites `amount_out` with zero. | Preserve the measured post-minus-pre balance delta as actual output and document that it is net of gas. |
| 22 | REJECT | The hardcoded chain ID was not accepted in this focused repair set. | Do not change unrelated chain-ID source-of-truth usage. |
| 23 | ACCEPT | Manual and supervisor signing paths pass configured priority fee without ensuring it is no greater than max fee. | Clamp priority fee to max fee while retaining the configured tip when valid. |
| 24 | ACCEPT | `PonsV2ManualTrader.submit_exit` receives `PositionExitLock` but does not claim it around dry-run or live submission. | Claim the shared token lock for the whole manual exit operation and release it according to existing lock semantics. |
| 25 | ACCEPT | Post-fill compares decoded EOA balance with result tokens before durable V2 tracking registration and can abort on a lower reconciliation read. | Persist tracking first; treat a lower balance as a reconciliation warning while preserving the balance context. |
| 26 | ACCEPT | Supervisor `_watch_position` omits token and pool ID even though `PonsV2ConfirmedWatch.run` accepts them and needs them for phase-2 insider detection. | Pass the position token and resolved V4 pool ID when available, preserving curve-watch behavior. |
| 27 | ACCEPT | Supervisor reserves a nonce before V4 transaction construction can reject an invalid deadline. | Reorder safely or reconcile the reserved nonce on construction failure before propagating the error. |
| 28 | ACCEPT | Exit attempt idempotency key lacks a per-broadcast discriminator, so distinct retries can collide. | Include a nonce or equivalent per-broadcast discriminator while retaining same-broadcast deduplication. |
| 29 | ACCEPT | Take-profit valuation omits current token balance on the right-hand side, so a flat quote can trigger incorrectly. | Include current balance in the comparison and add a flat-quote regression test. |
| 30 | ACCEPT | Exit settlement records the unsigned transaction hash as expected hash and does not pass the receipt hash through the V2 attempt fields. | Record the signed/result transaction hash and receipt transaction hash, preserving repository persistence. |
| 31 | ACCEPT | Confirmed watch uses one seen set for curve and transfer streams and resets the polling range to the last block on every iteration. | Use separate bounded seen sets and a persistent next block so overlapping streams both process a transaction and sealed blocks are not skipped. |
| 32 | REJECT | The redundant schema uniqueness constraint was not accepted for this repair slice. | Do not modify schema uniqueness here. |
| 33 | REJECT | The `__all__` export suggestion is not part of this repair set and is not required by the current direct import relationship. | Do not add export churn. |
| 34 | REJECT | Exit outcome metric placement was not accepted as a verified defect. | Do not change metric taxonomy. |
| 35 | ACCEPT | Low-level V4 encoding does not reject a `V2PoolKey` with native currency ordered as currency1 even though the valid route relies on native currency0 and `zeroForOne=false`. | Validate native currency ordering before constructing settle/take actions. |
| 36 | REJECT | Local import placement is not a demonstrated runtime defect. | Do not perform cosmetic import movement. |
| 37 | REJECT | The quote ready-to-graduate input was not accepted for this repair scope. | Do not alter quote phase inputs. |
| 38 | REJECT | The neutral logger event name suggestion was not accepted for this repair scope. | Do not rename existing V2 decision logs. |
| 39 | REJECT | The supply read path already fails closed; adding a warning was not accepted as a required defect fix. | Do not alter its failure result or logging contract. |
| 40 | REJECT | The curve-sell local variable name is cosmetic. | Do not change it. |
| 41 | REJECT | Moving inline selectors into named constants is cosmetic within this slice. | Do not change selector organization. |
| 42 | REJECT | The total-supply helper organization was not accepted as a runtime defect. | Do not refactor it. |
| 43 | REJECT | Checksum normalization in the unrelated approval encoder was not accepted here. | Do not widen the approval ABI change. |
| 44 | ACCEPT | Listener accepted-gate selection labels unsupported non-native pairs as below-minimum. | Use a distinct unsupported-pair gate; retain below-minimum for native launches and raw-valid for valid observations. |
| 45 | REJECT | The allowance-state model type change was not accepted for this repair. | Do not alter the model solely for annotation preference. |
| 46 | REJECT | V2 re-export removal from the V1 protocol surface was not accepted for this repair. | Preserve current module exports. |
| 47 | REJECT | The 500-BPS slippage bound is a settled protocol/configuration contract. | Do not make it operator-tunable or change its validator. |

## 4. Persistence and settlement repairs

### 4.1 Refresh all V2 identity on tracking upsert — finding 1

Update `PonsExitRepository.register_v2_tracking` so the conflict branch cannot
retain stale protocol or V2 identity facts when a V2 position is re-registered.
On conflict by token, refresh `protocol_version` to V2 and refresh the V2 factory,
curve, pair token, phase, venue, EOA balance, reconciliation timestamp, and the
V2 entry/economic fields represented by the current insert contract. Preserve the
historical V1 `pool_address` value and the existing null pool behavior. Do not
overwrite V1 rows merely because a token string collides; confirm the current
schema’s protocol/version and row ownership contract before deciding how a
collision is classified.

The operation must remain one short durable mutation through the existing store.
Do not add a read/modify/write race or an RPC call inside the mutation. Preserve
the existing post-write existence check and transaction behavior.

**Pattern reference:** Reuse `PonsExitRepository.register_tracking`, the current
V2 insert column contract, and the repository’s existing short-write/commit pattern.
Use the additive V2 schema rules in Prompt 38 section 12 as the identity boundary.

**Relevant code blocks:**

- `src/degenscope_v2/persistence/pons_exit_repository.py`: `register_tracking`,
  `register_v2_tracking`, `get_by_token`.
- `src/degenscope_v2/persistence/schema.sql`: `pons_exit_tracking` V2 columns.
- `src/degenscope_v2/persistence/migrations/003_pons_v2_additive_state.sql`:
  the matching additive columns and defaults.
- `src/degenscope_v2/persistence/store.py`: `execute_with_retry`, `commit`, and
  transactional ownership.

**Relevant tests and evidence:**

- `tests/test_pons_position_lifecycle.py` for tracking/restart row semantics.
- `tests/test_pons_v2_consumers.py` for V2 position persistence fixtures.
- Prompt 38’s `V2-DB-01` evidence and the existing additive schema migration.

### 4.2 Surface missing-row reconciliation — finding 2

Change `PonsExitRepository.update_v2_phase_and_allowance` to inspect the UPDATE
row count. Preserve the successful commit path. Return an explicit boolean/count,
or raise the repository’s established missing-row error, in a way that
`PonsV2ExitSupervisor._persist_state` can distinguish a successfully reconciled
V2 row from a missing, stale, or protocol-mismatched row. Do not convert a missing
row into a successful restart repair, and do not issue a second DB query merely to
reconstruct a row count already available from the write.

Update `_persist_state` and its callers to handle this contract without treating a
confirmed exit or phase transition as failed solely because a later allowance
cleanup/reconciliation row is absent. The durable state must remain explicit and
operator-visible.

**Pattern reference:** Reuse the row-count-aware V1 exit repository transition
established by the historical `mark_exited()` behavior and the current
`PonsExitRepository` post-write checks. Keep the V2 write short and use the
existing structured failure/metric conventions in the supervisor.

**Relevant code blocks:**

- `src/degenscope_v2/persistence/pons_exit_repository.py`:
  `update_v2_phase_and_allowance`, `mark_exited`, and neighboring status updates.
- `src/degenscope_v2/trading/pons_v2_supervisor.py`: `_persist_state` and its phase/
  allowance callers.
- `src/degenscope_v2/persistence/store.py`: write retry and commit ownership.

**Relevant tests and evidence:**

- `tests/test_pons_position_lifecycle.py` for missing-row and restart behavior.
- `tests/test_trade_settlement_integrity.py` for settlement-versus-reconciliation
  separation.
- Git history for the V1 row-count-aware `mark_exited()` transition.

### 4.3 Refresh opening-buy snipe tax — finding 17

Update the opening-buy conflict branch in `PonsV2Repository` so corrected receipt
observations refresh `snipe_tax_wei` from the excluded row along with the existing
economic fields. Preserve the opening-buy idempotency identity, receipt order, and
the distinction between emitted fee, creator tax, snipe tax, and refund. Do not
recompute or infer tax during persistence.

**Pattern reference:** Reuse the existing opening-buy upsert and the listener’s
receipt-derived event facts. Treat the repository as a durable projection of the
typed observation, not as a protocol calculator.

**Relevant code blocks:**

- `src/degenscope_v2/pons/v2_repository.py`: opening-buy insert/upsert.
- `src/degenscope_v2/monitoring/pons_v2_listener.py`: receipt aggregation of
  `CurveBuy`, `CurveBuyRefunded`, and `SnipeTaxCharged`.
- `src/degenscope_v2/persistence/schema.sql`: opening-buy economic columns.

**Relevant tests and evidence:**

- `tests/test_pons_v2_protocol.py` for event economics.
- `tests/test_pons_v2_consumers.py` for persistence/replay behavior.
- Prompt 38 `V2-OPENING-01` and `V2-CURVE-01` evidence.

### 4.4 Exit attempt identity and receipt settlement — findings 28 and 30

In `PonsV2ExitSupervisor._request_claimed_exit`, make the exit attempt idempotency
key identify the same broadcast without collapsing distinct retries. Use a
per-broadcast discriminator already owned by the flow, preferably the reserved
transaction nonce; if a different discriminator is necessary, document why it is
deterministic for one broadcast and distinct for a retry. Keep the token, reason,
amount, chain, operation, and stage components. Do not use a random value that
prevents replay deduplication.

When recording the attempt after `submit_once`, use the signed transaction/result
hash as the expected transaction hash, never the unsigned transaction’s hash. Pass
the receipt transaction hash through the V2 attempt’s receipt field when the
successful receipt is available. Preserve dry-run semantics and do not persist raw
signed transaction bytes or secrets. If the current `V2ExitResult` does not expose
the receipt hash, extend the narrow result contract or return path needed to carry
the validated receipt identity; keep the change protocol-neutral and update all
constructors/callers consistently.

The attempt row must still distinguish skipped, failed, uncertain, and filled
outcomes. A post-settlement repository failure must not rewrite a confirmed chain
fact as a planning failure.

**Pattern reference:** Reuse `PonsV2Repository.record_attempt` idempotent insert
semantics, the entry result/receipt contract in `PonsV2Executor`, and
`tests/test_trade_settlement_integrity.py` settlement ordering. Reuse the existing
supervisor nonce ownership rather than introducing a second attempt ledger.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_supervisor.py`: `_request_claimed_exit`,
  attempt construction, and `_persist_state`.
- `src/degenscope_v2/trading/pons_v2_exit.py`: `submit_once`, receipt validation,
  and `V2ExitResult` construction.
- `src/degenscope_v2/pons/v2_repository.py`: `record_attempt`.
- `src/degenscope_v2/persistence/schema.sql`: V2 execution-attempt fields.

**Relevant tests and evidence:**

- `tests/test_pons_v2_consumers.py` for exit receipts and attempt persistence.
- `tests/test_trade_settlement_integrity.py` for expected/receipt hash and amount
  settlement rules.
- Existing nonce/receipt fixtures in `tests/test_pons_vault_trader.py`.

### 4.5 Correct observation gate persistence label — finding 44

In the V2 launch observation gate, select a distinct unsupported-pair gate for
non-native pair capability. Native launches below the configured minimum remain
`below_minimum`; valid native observations remain `raw_valid`; unsupported pairs
must not be mislabeled as a minimum-quote failure. Preserve raw observation
persistence before this gate and preserve the rule that unsupported pairs are
observable/alertable according to ordinary quality authorization but never
executable.

**Pattern reference:** Reuse the existing V2 raw-observation versus accepted-launch
state split and the established V1 minimum-gate naming. Do not create a second
authorization object or change pair capability policy.

**Relevant code blocks:**

- `src/degenscope_v2/monitoring/pons_v2_listener.py`: observation gate and accepted
  gate selection.
- `src/degenscope_v2/pons/launch_filter.py`: `LaunchFilterDecision` capability
  policy.
- `src/degenscope_v2/pons/v2_repository.py`: raw launch/opening-buy persistence.

**Relevant tests and evidence:**

- `tests/test_pons_v2_consumers.py` for native, unsupported, and below-minimum
  fixtures.
- Prompt 38 `V2-PAIR-01` and `V2-LISTENER-01` evidence.

## 5. Protocol and listener safety repairs

### 5.1 Correct Permit2 allowance selector — finding 5

Change only the Permit2 allowance selector used by
`encode_v2_permit2_allowance` to the selector for
`allowance(address,address,address)`, matching the return tuple consumed by
`decode_permit2_allowance`. Preserve checksum normalization, argument order,
canonical Permit2 target, and hex calldata construction. Do not alter ERC-20
allowance, Permit2 approval, or unrelated selector constants.

**Pattern reference:** Reuse the paired encode/decode contract in
`pons/eth_calls.py` and the exact ABI encoding style used by the neighboring
allowance readers. The selector must match the existing Permit2 function contract,
not be guessed from an unrelated allowance ABI.

**Relevant code blocks:**

- `src/degenscope_v2/pons/eth_calls.py`: Permit2 allowance selector,
  `encode_v2_permit2_allowance`, `decode_permit2_allowance`.
- `src/degenscope_v2/pons/allowance.py`: caller and post-receipt re-verification.
- `tests/test_pons_v2_protocol.py`: Permit2 calldata fixtures.

### 5.2 Preserve zero log indices and distinguish missing block fields — finding 10

Update V2 launch and curve-buy observation decoding so a present log index of zero
remains zero. Do not use truthiness to choose a receipt-order fallback. Apply the
same explicit-presence handling to launch-log sites and to block-number fields.
Use the existing optional integer/hex helpers; do not silently convert absent or
malformed required identity fields into zero. Preserve the current typed observation
contract and fail-closed behavior for missing required chain position.

Do not duplicate the RPC client’s block-result validation from finding 11. The
listener may rely on the established `PonsRpcClient.get_block_by_number` contract;
tests must distinguish a legitimate zero from an absent field at the decoding
boundary.

**Pattern reference:** Reuse the listener’s `_optional_int` and related optional
value helpers, canonical receipt/log identity validation, and the base listener’s
replay/dedupe handling. Preserve `PonsRpcClient` as the RPC result-validation owner.

**Relevant code blocks:**

- `src/degenscope_v2/monitoring/pons_v2_listener.py`: launch observation builder,
  launch log extraction, curve-buy log extraction, receipt block handling.
- `src/degenscope_v2/monitoring/pons_listener.py`: base receipt/log identity and
  handler-error containment.
- `src/degenscope_v2/pons/rpc_client.py`: `get_block_by_number` result contract.

**Relevant tests and evidence:**

- `tests/test_pons_listener.py` for replay/log position behavior.
- `tests/test_pons_v2_consumers.py` for V2 observation fixtures.
- Prompt 38 listener replay/dedupe evidence.

### 5.3 Count LaunchAndBuy developer buys from the emitted curve receipt — finding 12

Update the developer-buy calculation in the V2 observation gate. Inspect only
`CurveBuy` events emitted by the deployed curve associated with the launch receipt.
Require the qualifying recipient to equal the launch deployer. Accept the emitted
buyer when it is either the launch deployer or the pinned LaunchAndBuy contract
symbol already used by the entrypoint decoder. Preserve the existing minimum native
quote policy and non-native pair behavior. Do not use outer calldata quote input as
settlement evidence, and do not substitute the creator fee recipient for the
launch deployer.

**Pattern reference:** Reuse the listener’s exact-curve receipt filtering,
`CurveBuy` decoding, and Prompt 38 identity/opening-buy policy. Reuse the existing
`PONS_V2_LAUNCH_AND_BUY` constant rather than adding a second address source.

**Relevant code blocks:**

- `src/degenscope_v2/monitoring/pons_v2_listener.py`: developer quote gate and
  opening-buy aggregation.
- `src/degenscope_v2/pons/constants.py`: pinned LaunchAndBuy address.
- `src/degenscope_v2/pons/v2_protocol.py`: LaunchAndBuy entrypoint decoding.

**Relevant tests and evidence:**

- `tests/test_pons_v2_consumers.py` for direct launch, LaunchAndBuy, multiple-buy,
  refund, and wrong-curve fixtures.
- Prompt 38 `V2-OPENING-01` receipt evidence.

### 5.4 Normalize approval transaction hex values — finding 13

In the approval flow, normalize both the signed transaction hash and raw signed
transaction string to a `0x`-prefixed hexadecimal value before passing them to
`broadcast_raw_parallel` and receipt polling. Preserve `expected_hash` usage and
the existing uncertain-nonce reconciliation behavior. Do not log or persist the
raw transaction. Apply the normalization at the narrow boundary where the current
HexBytes representation enters the RPC client; do not change unrelated hash
normalization semantics.

**Pattern reference:** Reuse `PonsRpcClient`’s provider-result hash normalization,
the existing approval submission/reconciliation flow, and the entry/exit expected
hash checks. The fix must make caller inputs conform to the RPC boundary rather than
adding a second broadcast path.

**Relevant code blocks:**

- `src/degenscope_v2/pons/allowance.py`: approval signing, broadcast, polling, and
  nonce reconciliation.
- `src/degenscope_v2/pons/rpc_client.py`: `broadcast_raw_parallel`, `poll_receipt`,
  and `_normalize_tx_hash`.
- `tests/test_pons_v2_consumers.py`: approval and uncertain-nonce fixtures.

### 5.5 Reject reversed native currency in V4 route encoding — finding 35

In the low-level Universal Router V4 sell encoder, validate that the native
currency is `pool_key.currency0` before constructing settlement and take actions.
Reject a pool key with native currency ordered as currency1. Preserve the valid
route’s currency1 settlement, currency0 take, and `zeroForOne=false` semantics.
Do not reorder an already supplied pool key inside this low-level encoder; route
reconstruction remains the owner of canonical sorting and pool-ID derivation.

**Pattern reference:** Reuse `reconstruct_v2_pool_key` for canonical ordering,
`V2PoolKey` identity validation, and the existing route encoder’s action ordering.
Keep the low-level encoder fail-closed for malformed caller-supplied pool keys.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_exit.py`: `encode_v2_universal_router_sell`,
  `reconstruct_v2_pool_key`, and route/action types.
- `src/degenscope_v2/pons/v2_protocol.py`: native currency and pool identity
  contracts.
- `tests/test_pons_v2_protocol.py` and `tests/test_pons_v2_consumers.py`: V4 route
  and pool-key fixtures.
- `playground/out/pons_manual_swap/swap_sim_result.json`: existing bounded manual
  route evidence; use only as read-only orientation.

## 6. Runtime and entry-planning repairs

### 6.1 Preserve V1 startup when V2 is disabled — finding 6

Change the `run_pons_runtime` dispatch condition to use the explicit V2 enablement
contract, not the presence of the V2 configuration model. When V2 is configured but
disabled, the existing V1 runtime path must remain selected with its established
lifecycle, listener, vault, and historical behavior. When V2 is explicitly enabled,
select the lifecycle-owned V2 runtime exactly as Prompt 38 specifies.

Do not make V1 and V2 dual active runtimes, add a protocol fallback, or infer
enablement from `automated_enabled` or `dry_run`; retain the separate V2 gates and
their fail-closed configuration validation.

**Pattern reference:** Reuse the current V1/V2 runtime branch, `PonsConfig` and
`PonsV2Config` Pydantic validation, and lifecycle cleanup registration in
`run_pons_runtime`.

**Relevant code blocks:**

- `src/degenscope_v2/pons/runtime.py`: `run_pons_runtime`, `_run_pons_v2_runtime`,
  and V1 startup setup.
- `src/degenscope_v2/core/config.py`: V2 enablement and dry-run fields.
- `tests/test_pons_runtime.py` and `tests/test_pons_config.py`: runtime branch and
  effective configuration fixtures.

### 6.2 Record decision-stage skips without weakening listener containment — finding 7

Keep the base `PonsListener` per-notification exception containment and degraded
coverage behavior. Within the V2 `on_launch` callback, isolate the V2 filter-input
construction, `LaunchFilterEngine.evaluate_launch`, supply-gate evaluation, and
their decision-stage aggregation. On a decision-stage failure, record one
deterministic V2 entry attempt as skipped with a decision/authorization stage and a
bounded failure category, then return safely. Preserve `asyncio.CancelledError`
propagation. Do not run execution, enqueue a success alert, or create a permissive
decision after the failure.

Normal decision, capability policy, supply result, alert enqueue, disabled-gate
recording, and entry preparation must retain their existing behavior. Avoid a broad
outer catch that classifies post-fill, persistence, or receipt errors as filter
failures. Ensure duplicate notifications remain idempotent through the existing
attempt key and listener dedupe.

**Pattern reference:** Reuse `PonsListener._handle_log` exception containment,
`PonsV2Repository.record_attempt`, the existing V2 authorization attempt record,
and the V1 filter/supply task orchestration in `PonsVaultTrader`.

**Relevant code blocks:**

- `src/degenscope_v2/pons/runtime.py`: `_v2_filter_inputs`,
  `_evaluate_v2_supply_gate`, V2 `on_launch`, and attempt records.
- `src/degenscope_v2/monitoring/pons_listener.py`: `_handle_log` handler-error
  contract.
- `src/degenscope_v2/pons/launch_filter.py`: decision contract.

**Relevant tests and evidence:**

- `tests/test_pons_runtime.py`: filter/supply failure, cancellation, disabled, and
  duplicate callback fixtures.
- `tests/test_pons_v2_consumers.py`: authorization and attempt persistence.

### 6.3 Keep post-fill failures separate from planning failures — finding 8

After a successful result has been classified and the filled V2 entry attempt has
been recorded, invoke `v2_post_fill.on_entry` outside the planning/submission
exception block. A post-fill exception must not trigger a second planning-failed
record using the planning attempt base or obscure the confirmed fill. Record or log
post-fill recovery state using the existing post-fill/reconciliation contract; do
not turn a confirmed receipt into a failed execution.

Preserve the planning try/except for preparation, signing, submission, and their
explicit uncertain/failure classification. Preserve cancellation propagation and
the existing idempotent attempt identity.

**Pattern reference:** Reuse `PonsPostFillOrchestrator`’s persist-first lifecycle,
`PonsV2Repository.record_attempt` idempotency, and the trade-settlement rule that
chain-confirmed facts precede downstream worker failures.

**Relevant code blocks:**

- `src/degenscope_v2/pons/runtime.py`: V2 `on_launch` planning/submission and
  post-fill call ordering.
- `src/degenscope_v2/trading/pons_v2_post_fill.py`: post-fill persistence and
  worker arming.
- `tests/test_pons_v2_consumers.py` and `tests/test_trade_settlement_integrity.py`.

### 6.4 Require the configured trading EOA — finding 9

Before resolving phase or calling `prepare_from_chain`, reject the V2 entry when
the configured trading private key is empty. Do not use `launch_deployer`, fee
recipient, transaction sender, or any observation identity as an execution
recipient. When the key is present, derive the trading EOA from that key through
the existing account helper and use that same EOA for preparation, signing, balance
headroom, and receipt settlement.

Record a typed skipped/failed attempt with a bounded missing-trading-key reason.
Do not invoke nonce reservation, gas estimation, signing, or broadcast after this
guard. Preserve the separate automated enabled/dry-run gates.

**Pattern reference:** Reuse the existing trading-key validation and owner checks in
`PonsV2AllowanceService`, `PonsV2ManualTrader`, and the V1 trader signer boundary.
Keep launch identities as evidence only, never as an implicit signer.

**Relevant code blocks:**

- `src/degenscope_v2/pons/runtime.py`: V2 `on_launch` recipient setup.
- `src/degenscope_v2/pons/allowance.py`: configured EOA ownership validation.
- `src/degenscope_v2/trading/pons_v2_executor.py`: recipient and signer checks.

### 6.5 Use receipt observation time for tax boundary proof — finding 18

Change the entry boundary flow so `observed_monotonic` means the actual local
monotonic time at which the successful launch receipt was observed. Pass that value
from the listener/runtime boundary when available. Do not derive it by subtracting
wall-clock time from a chain timestamp. If no valid observation monotonic value is
available, require the confirmed-header proof path; do not invent a wall-clock
fallback. Preserve the Prompt 38 semantics: confirmed headers are chain authority,
the monotonic fallback is conservative, the one-second guard remains, and an idle
chain must not cause indefinite waiting.

Persist or expose which boundary proof was used. Continue requiring zero target tax
before signing and zero actual `SnipeTaxCharged` in the successful receipt.

**Pattern reference:** Reuse `tax_boundary_proof`, the listener’s receipt-observed
time ownership, and the V1 trader’s monotonic cancellation/deadline handling. Do
not add pending-transaction surveillance or a new chain-time source.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_executor.py`: `tax_boundary_proof`,
  `prepare_from_chain`, and boundary result type.
- `src/degenscope_v2/monitoring/pons_v2_listener.py`: receipt observation and
  launch block timestamp handoff.
- `src/degenscope_v2/trading/pons_vault_trader.py`: monotonic timing and cancellation
  patterns.
- `tests/test_pons_v2_protocol.py`: tax decay and boundary fixtures.

### 6.6 Preserve token identity in disabled results — finding 19

When V2 entry execution is disabled, return the token supplied to the execution
method in `V2EntryResult`. Preserve skipped status, reason, and all other outcome
fields. Add or update a focused regression test so disabled outcomes cannot lose
identity needed by attempt persistence and operator diagnostics.

**Pattern reference:** Reuse the neighboring filled, failed, and uncertain result
constructors in `PonsV2Executor.submit_once` and the token-carrying attempt model.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_executor.py`: `submit_once` and
  `V2EntryResult`.
- `src/degenscope_v2/pons/models.py`: V2 entry result/attempt contracts.
- `tests/test_pons_v2_consumers.py` and `tests/test_pons_runtime.py`.

### 6.7 Validate before reserving a nonce — finding 20

In `prepare_from_chain`, perform latest-timestamp and EOA balance/headroom
validation before `V2NonceOwner.reserve`. Preserve all required quote freshness,
phase/readiness, fee, gas-cap, and transaction-construction checks. If any
pre-reservation validation fails, the nonce owner must not advance and no
reconciliation should be required for that failed plan. Transaction construction
that requires a nonce remains after successful reservation, with existing uncertain
nonce handling preserved for later failures.

Do not bypass capital admission or lower the gas cap to make the ordering easier.
Keep gas estimation and the 20-percent margin consistent with the existing
350,000-entry cap and ensure the balance check accounts for the planned spend and
gas headroom without reserving first.

**Pattern reference:** Reuse `PonsVaultTrader` admission/nonce ordering,
`V2NonceOwner` reserve/reconcile semantics, and `PonsV2Executor`’s current gas and
balance validators. The nonce owner remains the only authority for EOA nonce state.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_executor.py`: `prepare_from_chain`, gas
  estimation, balance validation, nonce reservation, and transaction builder.
- `src/degenscope_v2/pons/nonce.py` or the current nonce-owner module: reserve and
  reconcile contract.
- `src/degenscope_v2/trading/pons_vault_trader.py`: safe admission and nonce flow.

**Relevant tests and evidence:**

- `tests/test_pons_vault_trader.py` for nonce and admission behavior.
- `tests/test_pons_v2_protocol.py` and `tests/test_pons_v2_consumers.py` for entry
  planning, gas caps, stale timestamp, and balance failure fixtures.

## 7. Exit concurrency and economics repairs

### 7.1 Preserve measured V4 native output — finding 21

In the successful V4 receipt path, retain the measured native balance delta as
`amount_out`: post-exit EOA native balance minus pre-exit balance. The value used as
actual output must be this delta, not zero. Document at the consumption point that
the delta is net of gas, and preserve the existing receipt identity requirements.
If the pre-exit balance is unavailable, retain the existing safe inability to claim
a measured amount rather than inventing one.

Do not replace receipt-derived output with Quoter output. Do not change curve
settlement economics or treat the native delta as gross router output.

**Pattern reference:** Reuse `PonsV2ExitExecutor.submit_once` balance sampling and
`exit_economics.py` actual-output accounting. Follow
`tests/test_trade_settlement_integrity.py` for net-of-gas settlement facts.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_exit.py`: V4 receipt branch and
  `V2ExitResult`.
- `src/degenscope_v2/trading/exit_economics.py`: actual output/gas accounting.
- `tests/test_pons_v2_consumers.py` and `tests/test_trade_settlement_integrity.py`.

### 7.2 Clamp priority fee in manual and supervisor signing — finding 23

In both `PonsV2ManualTrader.submit_exit` and
`PonsV2ExitSupervisor._request_claimed_exit`, pass a priority fee no greater than
the calculated max fee. Preserve the configured tip when it is within the limit.
Use the existing fee calculation and signing contract; do not alter base-fee
policy, chain ID, transaction value, deadline, or gas caps.

**Pattern reference:** Reuse the max-fee/priority-fee relationship in the V1 trader
and any existing typed transaction signing helper. Keep one fee calculation per
submission path and avoid duplicate config normalization.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_manual.py`: `submit_exit` fee and signing flow.
- `src/degenscope_v2/trading/pons_v2_supervisor.py`: `_request_claimed_exit` fee
  and signing flow.
- `src/degenscope_v2/trading/pons_v2_exit.py`: signing transaction contract.
- `tests/test_pons_v2_consumers.py` and `tests/test_pons_manual_trading.py`.

### 7.3 Serialize manual exits with the shared position lock — finding 24

Make `PonsV2ManualTrader.submit_exit` claim `PositionExitLock` for the transaction
token before signing or submitting. The lock must cover both dry-run and live
submission paths. Release it after completion using the existing lock context
semantics; preserve the lock’s special handling for confirmed complete exits.
Do not create a manual-only lock or bypass the supervisor’s shared lock.

The transaction token is the lock identity. Confirm the current `V2ExitTransaction`
contract exposes the token or that the caller can provide it without deriving it
from an unrelated address. Preserve the existing manual gate, fee calculation,
quote, and `submit_once` flow.

**Pattern reference:** Reuse `PositionExitLock.claim`, the supervisor’s
`request_exit` ownership, and the lock’s release/`mark_exited` semantics.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_exit_lock.py` or the current
  `pons/exit_lock.py`: `claim` and exit completion behavior.
- `src/degenscope_v2/trading/pons_v2_manual.py`: constructor ownership and
  `submit_exit`.
- `src/degenscope_v2/trading/pons_v2_supervisor.py`: automated exit lock flow.
- `tests/test_pons_position_lifecycle.py` and `tests/test_pons_manual_trading.py`.

### 7.4 Persist tracking before lower-balance reconciliation warning — finding 25

In V2 post-fill, after FILLED status and receipt-settlement validation, complete
`register_v2_tracking` before comparing decoded EOA balance with `result.actual_tokens`.
If the balance read is lower, retain the balance context and emit the established
reconciliation warning/state; do not raise or abort tracking persistence. A lower
balance is evidence for repair, not permission to discard the confirmed position.
Preserve the existing behavior for missing, malformed, or unavailable balance
reads according to the current fail-closed/reconciliation contract.

Do not arm workers before durable tracking and phase/allowance state are available.
Do not move RPC work into a SQLite transaction.

**Pattern reference:** Reuse `PonsPostFillOrchestrator` persist-first ordering,
V1 post-fill balance context, and the existing restart-repair/reconciliation
logging path.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_post_fill.py`: `on_entry`, FILLED/settlement
  validation, balance read, registration, and worker arming.
- `src/degenscope_v2/persistence/pons_exit_repository.py`: V2 tracking insert.
- `tests/test_pons_v2_consumers.py` and `tests/test_pons_position_lifecycle.py`.

### 7.5 Pass token and V4 pool ID into confirmed watch — finding 26

Update supervisor `_watch_position` to pass `position.token` to
`PonsV2ConfirmedWatch.run`. When the position has or can safely resolve an
authoritative V4 pool ID from the existing phase/quote/state contract, pass it as
well. If phase 0 or pool identity is unavailable, preserve curve-watch behavior
and do not invent a pool ID. Do not derive pool identity from token alone.

The watcher must be able to invoke `find_v4_insider_signals` after graduation while
retaining exact curve-sell signals before graduation. Keep watch timeout,
cancellation, dedupe, and callback behavior unchanged.

**Pattern reference:** Reuse `PonsV2QuoteService`, `reconstruct_v2_pool_key`, the
existing pool-ID validation, and `PonsV2ConfirmedWatch.run`’s optional token/pool
inputs. Use the same authoritative phase resolver as exits.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_supervisor.py`: `_watch_position` and position
  lifecycle registration.
- `src/degenscope_v2/trading/pons_v2_watch.py`: `run`, curve signals, and V4 insider
  signals.
- `src/degenscope_v2/trading/pons_v2_quote.py`: V4 pool identity fields.
- `tests/test_pons_v2_consumers.py` and `tests/test_pons_dump_watch_catchup.py`.

### 7.6 Reconcile a nonce when V4 construction rejects — finding 27

Ensure a deadline or other transaction-construction rejection cannot leak a nonce
reserved by `_request_claimed_exit`. Prefer building all nonce-independent data and
validating the deadline before reservation. Because the current builders require a
nonce, if reservation must precede construction, wrap the construction boundary
and call the existing nonce-owner reconciliation before propagating the validation
error. Apply the same invariant to curve/V4 branches where applicable.

Do not swallow the original `ValueError`, retry with another nonce, or submit a
partially built transaction. Preserve exit-lock release and attempt classification.

**Pattern reference:** Reuse the nonce reserve/reconcile contract in
`PonsV2Executor` and `PonsV2AllowanceService`, plus the V1 trader’s exception cleanup
around reserved nonces.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_supervisor.py`: `_request_claimed_exit`.
- `src/degenscope_v2/trading/pons_v2_exit.py`: curve/V4 transaction builders and
  deadline validation.
- Current nonce-owner module and `tests/test_pons_vault_trader.py`.

### 7.7 Correct take-profit valuation — finding 29

Correct the configured take-profit comparison in the supervisor so the current
executable quote output is multiplied by the current token balance on the right
side of the valuation. Compare like-for-like quote units against the configured
multiplier and the position’s entry quote/token balance contract. Preserve strategy
thresholds and quote freshness.

Add a focused regression test using a flat executable quote that proves
`request_exit` is not invoked merely because the stored entry balance makes the
unscaled comparison large. Also cover a genuinely qualifying valuation so the
repair does not disable configured exits.

**Pattern reference:** Reuse the valuation normalization in `PonsStrategyResolver`,
`PonsExitEngine`, and `exit_economics.py`. Do not introduce a new price scale or
change ladder multipliers.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_supervisor.py`: price worker take-profit
  comparison.
- `src/degenscope_v2/trading/pons_strategy.py` and `exit_economics.py`: existing
  quote/position valuation semantics.
- `tests/test_pons_v2_consumers.py` or the existing supervisor-focused test module.

### 7.8 Keep watcher progress across polling windows — finding 31

Update `PonsV2ConfirmedWatch.run` with separate seen sets for curve-sell logs and
token-transfer logs so a transaction present in both streams is processed by both
signal detectors. Bound or prune each set to the active polling window; do not allow
unbounded memory growth during a long watch.

Track the last processed block across iterations. Query the next range from the
last processed block plus one through the current sealed head, then advance the
cursor after the range has been processed. Preserve the existing timeout,
poll interval, receipt lookup, callback ordering, and behavior when no token/pool
ID is available. Handle overlapping provider results idempotently without skipping
blocks sealed between polls.

**Pattern reference:** Reuse the existing confirmed-log polling/catch-up pattern in
`PonsDumpWatch`, its bounded dedupe semantics, and the current watcher’s receipt
signal detectors. Do not introduce pending transaction or mempool logic.

**Relevant code blocks:**

- `src/degenscope_v2/trading/pons_v2_watch.py`: `PonsV2ConfirmedWatch.run` and both
  signal-detector calls.
- `src/degenscope_v2/trading/pons_dump_watch.py`: confirmed polling, catch-up,
  timeout, and bounded dedupe patterns.
- `tests/test_pons_dump_watch_catchup.py` and `tests/test_pons_v2_consumers.py`.
- `playground/out/pons_exit_price_wss_spike/results_post_prompt14.json`: existing
  read-only watcher timing evidence; do not treat it as a new protocol authority.

## 8. Cross-cutting persistence, Redis, and lifecycle requirements

All database changes must use the existing long-lived `PersistenceStore` connection,
its centralized SQLite retry policy, and its transaction/commit ownership. Do not
open ad hoc SQLite or `aiosqlite` connections. Do not hold a transaction across RPC,
receipt polling, watcher callbacks, signing, or alert delivery. Keep mutations
short and idempotent.

If a touched flow uses Redis, use the existing namespaced wrapper and established
TTL/claim semantics. Do not add a raw Redis client, a second source of truth, or a
fallback that turns Redis unavailability into an authoritative successful trade or
settlement. SQLite rows and confirmed receipts remain the authority.

Preserve one lifecycle owner for the listener, RPC client, nonce owner, exit lock,
allowance service, executor, watcher, and persistence store. Any new task or helper
must have the same startup registration, cancellation, partial-startup cleanup, and
awaited shutdown behavior as the surrounding V2 runtime.

**Pattern reference:** `persistence/store.py`, `persistence/sqlite.py`, the V2
runtime lifecycle in `pons/runtime.py`, `PositionExitLock`, and the existing Redis
wrapper conventions in `degenscope_v2`.

## 9. Required focused tests

Add or update focused tests only where coverage is absent. Tests must prove:

- V2 tracking conflict refreshes protocol and all V2 identity fields without
  writing a curve into V1 `pool_address`.
- Missing-row V2 phase/allowance reconciliation is surfaced and does not report
  success.
- Opening-buy upsert refreshes snipe tax.
- Direct, LaunchAndBuy, zero-log-index, missing-position, unsupported-pair, and
  below-minimum observation fixtures produce the exact gate labels and identities.
- Permit2 allowance calldata uses the correct selector and decodes its return tuple.
- Approval hash/raw transaction normalization supplies `0x`-prefixed values and
  retains expected-hash and uncertain-nonce behavior.
- V1 runtime starts when V2 is configured but disabled; V2 starts only when its
  explicit gate is enabled.
- Decision-stage filter/supply failure records a skipped attempt without killing
  the listener; cancellation still propagates.
- Empty trading key never reaches phase resolution, nonce reservation, signing, or
  preparation with a launch identity as recipient.
- Post-fill failure cannot overwrite a confirmed filled entry attempt.
- Boundary proof uses receipt observation monotonic time or confirmed headers and
  never wall-clock reconstruction.
- Entry validation failure before nonce reservation leaves nonce state unchanged.
- Disabled entry result retains token identity.
- V4 native balance delta is persisted as net-of-gas actual output.
- Manual and automated priority fee never exceeds max fee.
- Manual dry-run and live paths claim/release the shared exit lock.
- Post-fill registers tracking before lower-balance warning and does not abort.
- Supervisor passes token/pool identity to the watcher when available.
- Invalid V4 deadline construction reconciles a reserved nonce.
- Exit retries create distinct attempt rows while duplicate same-broadcast replay is
  idempotent; expected hash is signed/result hash and receipt hash is preserved.
- Flat quote does not invoke configured take-profit; qualifying valuation still does.
- Curve and transfer streams process the same transaction independently, polling
  advances without skipped sealed blocks, and seen sets remain bounded.
- Reversed native currency pool keys are rejected while canonical keys encode.

Use mocks and deterministic receipts. No focused test may broadcast to a network or
use a production signer.

## 10. Verification gates and delivery report

Run commands through Poetry:

- focused tests for each changed subsystem;
- `poetry run mypy src/`;
- `poetry run black src/ --check`;
- `poetry run ruff check src/`;
- `git diff --check`.

Review the final diff for duplicate helpers, duplicate configuration handling,
dead code, accidental removal of important blocks, hardcoded values that should use
central constants/configuration, import errors, changed queue/callback/worker/
notification contracts, and unintended V1 behavior changes. Re-read Prompt 38 and
this prompt before reporting completion.

The completion report must include:

1. each accepted finding and the exact file/function changed;
2. each focused test run and result;
3. mypy, Black, Ruff, and diff-check results;
4. any failure classified as introduced, unrelated pre-existing, or
   environment-blocked;
5. confirmation that no live transaction, approval, deployment, restart, funding,
   signing with a production key, stage, commit, push, or publish occurred; and
6. remaining risks or owner follow-ups, especially any protocol drift or missing
   receipt evidence discovered during implementation.

## 11. Final claim-verification caveat

Before writing a single line of code, double-check every claim and assumption in
this prompt against the current checkout. Review the pertinent modules, callers,
callees, tests, schema, migrations, configuration, lifecycle registrations, and git
history. Confirm that every module name, function name, parameter order, return
contract, table column, and architectural relationship referenced here is accurate.
Pay special attention to whether Prompt 38 has already changed a function since
this audit and whether a named helper has moved or been renamed.

If any claim is stale, ambiguous, or inconsistent with the live code, flag the
discrepancy before implementation and stop that affected change until its contract
is resolved. Do not silently reinterpret a rejected finding as accepted, do not
invent a new parallel pattern, and do not proceed from this prompt by assumption.
