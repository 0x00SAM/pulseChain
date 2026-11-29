# TASK TITLE: Pons Protocol Module — Constants, CREATE2 Token/Pool Prediction, Snipe/Dump Calldata Encoding

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every selector, address, init-code hash, and golden
> vector you need is inlined below. **Fail closed:** if a computed golden vector, selector, or
> init-code hash disagrees with an inlined claim, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest proven
> seam instead of shipping a mismatched constant. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language — wire the **complete** deterministic protocol
> module. Follow `AGENTS.md` for Python style (Python 3.12, 88-col Black, strict mypy, absolute
> `degenscope_v2.*` imports, `structlog`, frozen dataclasses for value contracts, no `Any`
> leakage across the public surface).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_02`
- **Task Type:** `implementation` (evidence-first; every constant, selector, and CREATE2 rule
  below is proven by spikes, spike JSON, and the deployed vault — port them, do not re-derive)
- **Priority:** P0 (protocol primitives consumed by both `03_listener.md` and `04_vault_trader.md`)
- **Depends on:** `pons_degenscope_port_01` (config) and `pons_degenscope_port_09`
  (post-task verification harness)
- **Blocks:** `03_listener.md` (decode) and `04_vault_trader.md` (encode + CREATE2 verify)
- **Parallel track:** none may create a second Pons constants or CREATE2 module
- **Finding coverage:** `PONS-CREATE2-01`, `PONS-AST-01`, `PONS-C8E2-01`, `PONS-DEPTH-01`
- **Owner Intent / Done-when:**
  - New package `src/degenscope_v2/pons/` with a constants module and a protocol module.
  - Pure, typed functions to predict the CREATE2 token address, predict the Uniswap V3 CREATE2
    pool address, decode `launchToken` calldata + `TokenLaunched` logs, encode `snipe`/`dump`
    calldata, and detect the Locked error.
  - Golden-vector tests pass (token `0x0000000000000000000000000000000000000001` → pool
    `0xB2896BCfd262547B5E2e9879d53E6051823F96ef`).
  - The **correct** pool init-code hash is used; the **wrong** hash is rejected/absent.
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and
    the protocol pytest all exit `0`.
- **Allowed production change:**
  - `src/degenscope_v2/pons/__init__.py` (may already export `PonsRpcClient` from prompt `01` —
    preserve existing exports)
  - `src/degenscope_v2/pons/rpc_client.py` — **already shipped in prompt `01`** (Alchemy/Chainstack
    multi-account rotation); do not remove or rewrite; prompt `04` consumes it for broadcast
  - `src/degenscope_v2/pons/constants.py` (values copied from the fact block into Python
    constants — do **not** import `External_Projects_to_Reference` at runtime)
  - `src/degenscope_v2/pons/protocol.py` (CREATE2 + calldata encode/decode)
  - Focused tests under `tests/`
  - Append an entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:** config wiring (`01`), WSS listening/persistence (`03`),
  FCFS/broadcast/fire (`04`), any network I/O in this module (it is pure/deterministic).

## 2) Objective and Business Context

The Pons factory launches tokens and pairs them into Uniswap V3 pools on Robinhood Chain
(chain_id 4663). The sniper must, **without any network round-trip**, be able to:

1. Predict a launched token's address from `launchToken` calldata (CREATE2, deployer = factory,
   salt = the unmodified `bytes32` from calldata).
2. Predict the Uniswap V3 pool address for that token vs WETH at fee `10000` (standard Uni V3
   CREATE2).
3. Encode `vault.snipe(...)` and `vault.dump(...)` calldata that the trader in `04` presigns and
   broadcasts.
4. Decode the `TokenLaunched` event fields for the listener in `03`.

CREATE2 prediction is the latency-critical primitive: the spike measured local CREATE2 at
**p50 ~2.589 ms**, which is why the trader can verify token identity in parallel without blocking
the fire path. This module must be **pure and fast**, with the exact constants below.

## 3) Investigation Findings Matrix

Treat as **already evidenced**. Re-open the golden vectors and cited modules before coding. If a
computation disagrees, stop, record a discrepancy, and replan — do not overwrite the inlined fact.

| ID | Finding | Evidence (inlined spike fact) | Production implication |
| --- | --- | --- | --- |
| `PONS-CREATE2-01` (token) | Token CREATE2 deployer = factory; salt = unmodified `bytes32` from `launchToken` calldata; creation bytecode length `9453`, `keccak256(creation_bytecode) = 0x92ef98b80ed1f360af4310cd81648eafc248fa11caea307f2aa01ddbf83f8252` | spike CREATE2 vectors; deployed factory | Predict token via standard CREATE2 with the correct init-code hash |
| `PONS-CREATE2-01` (pool) | Pool CREATE2 deployer = Uni V3 factory; salt = `keccak256(abi.encode(token0, token1, fee))`; **correct** pool init-code hash `0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54` | spike pool vectors | Use the correct hash; **REJECT** the wrong hash `0x89569766eeae55d28b1222c9ca9a058a50616b23b4ea6c0eef3b29c9df385966` |
| `PONS-AST-01` | `launchToken` selector `0x686399cb`; `TokenLaunched` topic0 `0xdb51ea9ad51ab453a65a4cb7e60c3cb378c9501bb002609f8f97778fb6c4235a` | ABI/selector spike | Decode/encode against these exact selectors |
| `PONS-C8E2-01` | `snipe` selector `0x2587596a = snipe(address,uint256,uint256,uint256,uint256,uint256)`; `dump` selector `0x5d2d1e88 = dump(address,uint256,uint256)`; Locked error `0x0f2e5b6c` | vault ABI + C8E2 forensics | Encode calldata against these signatures; recognize the Locked error |
| `PONS-DEPTH-01` | V1 depth args `minPoolWeth=0`, `maxPoolWeth=2**256-1`; `maxWethPerSnipe=maxWethPerBlock=180000000000000` | deployed vault | These are the numeric args passed into `snipe` calldata |

Measurement gaps do not downgrade any constant — the HARD RULE applies.

## 4) Spike Reference Matrix (inlined facts — do not treat as path-only)

| Primitive | Proven fact to encode | Golden check |
| --- | --- | --- |
| Token init-code hash | `0x92ef98b80ed1f360af4310cd81648eafc248fa11caea307f2aa01ddbf83f8252`; bytecode length `9453` | `keccak256(creation_bytecode) == that hash` |
| Token CREATE2 | deployer = **factory** `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`; salt = unmodified `bytes32` from `launchToken` calldata | standard `keccak256(0xff ++ deployer ++ salt ++ initcode_hash)[12:]` |
| Pool init-code hash (CORRECT) | `0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54` | golden vector below |
| Pool init-code hash (WRONG — reject) | `0x89569766eeae55d28b1222c9ca9a058a50616b23b4ea6c0eef3b29c9df385966` | must NOT appear in prediction paths (only as a negative-test value) |
| Pool CREATE2 | deployer = **Uni V3 factory** `0x1f7d7550B1b028f7571E69A784071F0205FD2EfA`; salt = `keccak256(abi.encode(token0, token1, fee))`, fee `10000`, token0/token1 sorted ascending | golden vector below |
| WETH | `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73` (the pool pair token) | used to sort token0/token1 |
| `launchToken` selector | `0x686399cb` | selector check |
| `TokenLaunched` topic0 | `0xdb51ea9ad51ab453a65a4cb7e60c3cb378c9501bb002609f8f97778fb6c4235a` | listener decode (prompt `03`) |
| `snipe` selector/sig | `0x2587596a` / `snipe(address,uint256,uint256,uint256,uint256,uint256)` | encode check |
| `dump` selector/sig | `0x5d2d1e88` / `dump(address,uint256,uint256)` | encode check |
| Locked error | `0x0f2e5b6c` | trader retry (prompt `04`) |
| CREATE2 latency | local p50 ~2.589 ms | perf sanity only, not a gate |
| **Golden vector** | token `0x0000000000000000000000000000000000000001` → pool `0xB2896BCfd262547B5E2e9879d53E6051823F96ef` | `predict_pool(token, WETH, 10000)` |

These are settled. A new spike is only warranted if a computed golden vector disagrees with the
inlined pool address — then stop and log (do not overwrite the inlined fact).

## 4.5) CREATE2 algorithm — INLINE these semantics completely (port, do not re-derive)

### Token CREATE2

```python
def build_token_initcode(constructor_args: bytes) -> bytes:
    """creation bytecode (9453 bytes) ++ abi.encode(constructor)."""
    assert len(TOKEN_CREATION_BYTECODE) == 9453
    assert keccak(TOKEN_CREATION_BYTECODE) == TOKEN_INITCODE_HASH  # 0x92ef...8252
    return TOKEN_CREATION_BYTECODE + constructor_args

def predict_token(salt: bytes) -> str:
    initcode_hash = keccak(build_token_initcode(constructor_args))  # or precomputed hash
    raw = keccak(b"\xff" + PONS_FACTORY + salt + initcode_hash)[12:]
    return to_checksum_address(raw)
```

- `salt` is the **unmodified** `bytes32` extracted from `launchToken` calldata — never transform it.
- Deployer is the **factory** `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`.

### Pool CREATE2 (Uniswap V3)

```python
def predict_pool(token_a: str, token_b: str, fee: int) -> str:
    token0, token1 = sorted((token_a, token_b), key=lambda a: int(a, 16))
    salt = keccak(abi_encode(["address", "address", "uint24"], [token0, token1, fee]))
    raw = keccak(b"\xff" + UNIV3_FACTORY + salt + POOL_INITCODE_HASH)[12:]  # 0xe34f...8b54
    return to_checksum_address(raw)
```

- Deployer is the **Uni V3 factory** `0x1f7d7550B1b028f7571E69A784071F0205FD2EfA`.
- `POOL_INITCODE_HASH` is the **correct** hash `0xe34f...8b54`; the rejected hash `0x8956...5966`
  must never be used to predict a live pool.
- **Golden check:** `predict_pool("0x0000000000000000000000000000000000000001", WETH, 10000) ==
  "0xB2896BCfd262547B5E2e9879d53E6051823F96ef"`.

### Calldata encode / decode

```python
def encode_snipe(token, min_pool_weth, max_pool_weth, max_weth_per_snipe,
                 max_weth_per_block, unlock_arg) -> bytes:
    return SNIPE_SELECTOR + abi_encode(  # 0x2587596a
        ["address","uint256","uint256","uint256","uint256","uint256"],
        [token, min_pool_weth, max_pool_weth, max_weth_per_snipe, max_weth_per_block, unlock_arg])

def encode_dump(token, amount_in, min_weth_out) -> bytes:
    return DUMP_SELECTOR + abi_encode(["address","uint256","uint256"],  # 0x5d2d1e88
                                      [token, amount_in, min_weth_out])

def is_locked_error(revert_data: bytes) -> bool:
    return revert_data[:4] == LOCKED_ERROR_SELECTOR  # 0x0f2e5b6c
```

## 5) Codebase Anchors

Re-open before editing. Module/symbol names are the anchors; line numbers drift.

- `src/degenscope_v2/pons/` — new package (create `__init__.py`).
- Existing frozen value-contract pattern: search the repo for `@dataclass(frozen=True, slots=True)`
  (canonical `TokenIdentity`) — mirror it for Pons value objects (`LaunchedTokenEvent`, `PoolKey`).
- Keccak / ABI encoding: use the project's existing EVM dependency (`eth_utils` / `eth_abi` /
  `web3` — confirm which is already in `pyproject.toml` before importing; do **not** add a new
  dependency if one already provides `keccak` and `abi.encode`).
- `src/degenscope_v2/core/config.py` — `EffectiveConfig.pons` (prompt `01`): the addresses/depth
  values are operator-tunable there; the **protocol constants** (selectors, topic0, init-code
  hashes, bytecode length/hash) live as Python literals in `constants.py` (protocol truth).
- `AGENTS.md` / `CLAUDE.md` — typing, imports, docstrings for public contracts.

## 6) Scope Contract

### In scope

1. `constants.py`: all §4 protocol constants as typed Python literals (addresses as checksummed
   strings, selectors as `bytes`, hashes as `bytes`).
2. `protocol.py` pure functions: `build_token_initcode`, `predict_token`, `predict_pool`,
   `decode_launch_token_calldata`, `decode_token_launched_log`, `encode_snipe`, `encode_dump`,
   `is_locked_error`.
3. Golden-vector + selector + init-code-hash tests.

### Out of scope / non-goals

- No network calls, provider clients, or async — this module is deterministic and synchronous.
- No importing spike code or `External_Projects_to_Reference`.
- No re-deriving the init-code hash from a compiler run; port the proven hash.

## 7) Behavior Contract

Every Change cites a **Pattern reference** and inlines the **spike facts** it depends on.

### Change 1: `constants.py` protocol truth

- **Current:** none.
- **Required:** define typed constants: `PONS_FACTORY`, `WETH`, `UNIV3_FACTORY`, `SWAP_ROUTER`,
  `POSITION_MANAGER`, `POOL_FEE = 10000`, `TOKEN_LAUNCHED_TOPIC0`, `LAUNCH_TOKEN_SELECTOR =
  0x686399cb`, `SNIPE_SELECTOR = 0x2587596a`, `DUMP_SELECTOR = 0x5d2d1e88`,
  `LOCKED_ERROR_SELECTOR = 0x0f2e5b6c`, `TOKEN_INITCODE_HASH = 0x92ef...8252`,
  `TOKEN_BYTECODE_LEN = 9453`, `POOL_INITCODE_HASH = 0xe34f...8b54`,
  `POOL_INITCODE_HASH_REJECTED = 0x8956...5966` (documented as the wrong hash), `CHAIN_ID = 4663`.
  Depth defaults may be re-exported for calldata construction, but their tunable source of truth is
  `PonsDepthConfig` (prompt `01`).
- **Spike facts inlined:** all §4 selector/hash/address values.
- **Pattern reference:** repo constants modules; AGENTS.md "concrete domain types over `Any`".

### Change 2: `build_token_initcode` + `predict_token`

- **Current:** none.
- **Required:** implement §4.5 token CREATE2. `build_token_initcode` concatenates the 9453-byte
  creation bytecode with `abi.encode(constructor_args)`; assert length `9453` and
  `keccak256(creation_bytecode) == TOKEN_INITCODE_HASH`. `predict_token(salt)` computes
  `keccak256(0xff ++ PONS_FACTORY ++ salt ++ keccak256(initcode))[12:]`, checksummed. Salt is the
  unmodified `bytes32` from `launchToken` calldata.
- **Spike facts inlined:** `PONS-CREATE2-01` token facts.
- **Pattern reference:** standard EVM CREATE2; `eth_utils.keccak`.

### Change 3: `predict_pool` (Uniswap V3 CREATE2)

- **Current:** none.
- **Required:** implement §4.5 pool CREATE2. Sort token0/token1 ascending, `salt =
  keccak256(abi.encode(token0, token1, fee))`, then `keccak256(0xff ++ UNIV3_FACTORY ++ salt ++
  POOL_INITCODE_HASH)[12:]`, checksummed. Use `POOL_INITCODE_HASH` (correct); never the rejected
  hash. Golden check must pass.
- **Spike facts inlined:** golden vector `0x00..01` → `0xB2896BCfd262547B5E2e9879d53E6051823F96ef`.
- **Pattern reference:** Uni V3 `PoolAddress.computeAddress`; `PONS-CREATE2-01`.

### Change 4: `snipe` / `dump` calldata encoders

- **Current:** none.
- **Required:** implement §4.5 `encode_snipe` / `encode_dump`. Values default to the depth
  envelope from `PonsDepthConfig` at the call site (prompt `04`), not hardcoded here. Verify the
  4-byte prefixes equal the proven selectors.
- **Spike facts inlined:** `PONS-C8E2-01` selectors/signatures.
- **Pattern reference:** `eth_abi.encode`.

### Change 5: `TokenLaunched` / `launchToken` decoders

- **Current:** none.
- **Required:** `decode_launch_token_calldata` extracts the `bytes32` salt (and any additional
  args) after `0x686399cb`. `decode_token_launched_log` maps topic0 `0xdb...235a` logs into a
  frozen `LaunchedTokenEvent` exposing at least `token`, `creator`, `pool`, `initial_buy_amount`
  (wei), `restrictions_end_block` — the exact field set consumed by `03`/`04`. Confirm
  indexed-vs-data placement against the ABI before finalizing; if uncertain, log a discrepancy
  rather than guessing indexed positions.
- **Spike facts inlined:** `PONS-AST-01` selector/topic0; the field set for `03`/`04`.
- **Pattern reference:** frozen dataclass value contract; `eth_abi.decode`.

### Change 6: `is_locked_error` helper

- **Current:** none.
- **Required:** `is_locked_error(revert_data) -> bool` returns true when the first 4 bytes equal
  `LOCKED_ERROR_SELECTOR` (`0x0f2e5b6c`). Consumed by the trader's Locked-retry loop in `04`.
- **Spike facts inlined:** `PONS-C8E2-01` Locked error.
- **Pattern reference:** selector-prefix comparison.

### Change 7: Discrepancy log + golden-vector fixtures

- **Current:** none.
- **Required:** append a discrepancy-log entry recording the EVM/keccak dependency chosen, any ABI
  field-order uncertainty resolved, and confirmation that all golden vectors matched. If a
  machine-readable fixture is needed for tests, place redacted JSON under
  `playground/out/pons_protocol_spike/` (gitignored) — never a markdown forensic file there.
- **Spike facts inlined:** n/a (process step).
- **Pattern reference:** series discrepancy-log format; AGENTS.md spike-artifact rules.

## 8) Input / Output Contracts

- **Inputs:** raw `bytes` calldata / log objects, addresses as strings, integers as wei. No
  config or network dependency at import time.
- **Outputs:** checksummed address strings, `bytes` calldata, frozen `LaunchedTokenEvent`, `bool`
  for Locked detection.
- **Failure modes (fail closed):** wrong creation-bytecode length or init-code-hash mismatch →
  raise `ValueError` (never proceed with a bad prediction); malformed calldata/log → raise, do not
  return a partial/zero address. A wrong predicted address is a safety incident, not a degraded
  result.
- **Purity:** deterministic; same inputs → same outputs; no network, no async, no config reads at
  import.

## 9) Implementation Rules

1. Absolute `degenscope_v2.pons.*` imports; no relative imports; no `src.degenscope_v2`.
2. Python 3.12 typing; frozen `@dataclass(frozen=True, slots=True)` for value objects; no `Any`
   leakage across the public surface.
3. Reuse the existing keccak/ABI dependency; do not add a new one if the repo already has
   `eth_utils`/`eth_abi`/`web3`.
4. Constants are typed and documented; the rejected pool hash appears only as a negative test
   value.
5. Pure/deterministic module — no network, no async, no config reads at import.
6. Docstrings on every public function stating the CREATE2 rule / selector it implements.
7. Follow the AGENTS.md task-completion verification gate.

## 10) Verification Plan

Run from repo root; expected exit code `0`:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/ -k pons_protocol
```

Focused tests must assert:

1. `predict_pool("0x00..01", WETH, 10000) == "0xB2896BCfd262547B5E2e9879d53E6051823F96ef"`
   (golden vector).
2. `POOL_INITCODE_HASH == 0xe34f...8b54` and swapping to the wrong hash `0x8956...5966` breaks the
   golden vector (proving the rejected hash is never used).
3. `build_token_initcode` asserts creation-bytecode length `9453` and `keccak256 == 0x92ef...8252`.
4. `encode_snipe` 4-byte prefix `== 0x2587596a`; `encode_dump` prefix `== 0x5d2d1e88`.
5. `decode_token_launched_log` returns the expected `token/creator/pool/initial_buy_amount/
   restrictions_end_block` on a fixture log with topic0 `0xdb...235a`.
6. `is_locked_error(b"\x0f\x2e\x5b\x6c...") is True`; other selectors → `False`.

## 11) Acceptance Evidence

- Gate command outputs with exit codes.
- Golden-vector test output showing the pool address match.
- Confirmation the rejected init-code hash is absent from prediction paths (grep).
- Requirement traceability table (§12) + discrepancy-log link.

## 12) Deliverables & Requirement Traceability

Deliverables:

1. `src/degenscope_v2/pons/__init__.py`, `constants.py`, `protocol.py`.
2. Focused tests under `tests/` (golden vectors, selectors, init-code hash, decoders, Locked
   detection).
3. `03_discrepancy_log.md` entry.
4. Completion chat: traceability table + verification summary.

Requirement traceability:

| Requirement | Implemented (fn/const) | Verified (test) | Gaps / follow-up |
| --- | --- | --- | --- |
| Protocol constants | `constants.py` | selector/hash tests | consumed by `03`/`04` |
| Token CREATE2 | `predict_token` / `build_token_initcode` | initcode-hash test | — |
| Pool CREATE2 | `predict_pool` | golden-vector test | — |
| Correct init-code hash only | `POOL_INITCODE_HASH` | negative-hash test | — |
| snipe/dump encoders | `encode_snipe`/`encode_dump` | selector-prefix test | consumed by `04` |
| Launch decoders | `decode_*` | fixture decode test | consumed by `03` |
| Locked detection | `is_locked_error` | selector test | consumed by `04` |

**After Done-when, run `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
before starting the next prompt.**

## 13) Mandatory Claim Verification Gate

Before writing production code, the coding agent must:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Confirm the repo's existing keccak/ABI dependency in `pyproject.toml` and use it (no new
   dependency if one already exists).
3. Compute the golden vector locally (token `0x00..01` → pool) and confirm it equals
   `0xB2896BCfd262547B5E2e9879d53E6051823F96ef` **before** finalizing `predict_pool`. If it does
   not match, stop and record a discrepancy — do not silently change the inlined pool address or
   init-code hash.
4. Confirm the token creation-bytecode length is `9453` and its keccak equals `0x92ef...8252`
   before shipping `build_token_initcode`.
5. Confirm selector bytes for `launchToken` (`0x686399cb`), `snipe` (`0x2587596a`), `dump`
   (`0x5d2d1e88`), Locked (`0x0f2e5b6c`), and topic0 (`0xdb...235a`) against the ABI/spike facts.
6. Resolve `TokenLaunched` indexed-vs-data field placement against the ABI; if uncertain, record a
   discrepancy instead of guessing.
7. If any Pattern reference or dependency behaves differently than described, stop that slice, log
   it, and choose the nearest proven seam.

Every statement here is verifiable against the current repository and the inlined golden vectors.
Treat unverified assumptions as blockers, not implementation licenses.
