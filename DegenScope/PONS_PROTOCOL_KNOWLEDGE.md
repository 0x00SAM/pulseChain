# Pons Protocol Knowledge Base

**Source:** Synthesized from `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` and related documentation

**Purpose:** Complete reference for building PonsClaw - a polyclaw-style trading tool for Pons (Robinhood Chain)

> **V2 runtime correction (prompt 38):** The legacy V1 tables below remain
> historical reference only. New launches use the pinned V2 factory and direct
> bonding curve on chain 4663; a graduated position uses the pinned Universal
> Router V4 route. V2 never stores its curve in the legacy `pool_address` field.
> Automated and manual V2 gates remain disabled/dry-run in the tracked config.

### V2 pinned execution stack

| Component | Address |
|---|---|
| Factory | `0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e` |
| Meme hook | `0xE5e702641Ea86F4ae6cC3cDaeD2B886f976Be044` |
| PoolManager | `0x8366a39cc670b4001a1121b8f6a443a643e40951` |
| Permit2 | `0x000000000022d473030f116ddee9f6b43ac78ba3` |
| Universal Router | `0x8876789976decbfcbbbe364623c63652db8c0904` |
| V4 Quoter | `0x8dc178efb8111bb0973dd9d722ebeff267c98f94` |

Phase 0 with `readyToGraduate=false` is curve-executable; readiness, phase 1,
unknown/stale/regressed state, and phase 3 are holds. Phase 2 uses the exact
factory-derived V4 PoolKey and a 500-BPS minimum-output bound. The EOA owns
entry and exits; approvals are exact, receipt-backed, and serialized through one
nonce owner. The old vault WETH recovery procedure is a separate owner task.

---

## 1. Pons Protocol Fundamentals

### 1.1 Chain Identity

| Property         | Value                                               |
| ---------------- | --------------------------------------------------- |
| **Network**      | Robinhood Chain                                     |
| **Chain ID**     | 4663                                                |
| **Native Asset** | ETH                                                 |
| **Quote Token**  | WETH (`0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73`) |
| **RPC (Public)** | `https://rpc.mainnet.chain.robinhood.com`           |
| **Explorer**     | https://robinhoodchain.blockscout.com               |
| **Type**         | EVM L2 (Arbitrum Nitro-based)                       |

### 1.2 Key Differences from Ethereum

**Source:** https://docs.robinhood.com/chain/differences-from-ethereum

| Aspect            | Ethereum                  | Robinhood Chain                                                              |
| ----------------- | ------------------------- | ---------------------------------------------------------------------------- |
| **Sequencing**    | Priority fees reorder txs | **FCFS (First-Come-First-Serve)**                                            |
| **Priority Fees** | Affect ordering           | **Only affect inclusion** (tip doesn't reorder)                              |
| **Block Number**  | Single domain             | **Dual:** `block.number` = L1 estimate, use `ArbSys.arbBlockNumber()` for L2 |
| **Mempool**       | Public (via RPC)          | **Private/sequencer** (txpool empty in practice)                             |

**Critical:** On Robinhood Chain, `priority fees do NOT reorder transactions`. Sequencer processes in arrival order.

### 1.3 Protocol Constants

| Constant                 | Value                                                                |
| ------------------------ | -------------------------------------------------------------------- |
| **Factory**              | `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`                         |
| **Active Since**         | Block ~8,991,118                                                     |
| **Pool Fee**             | 10000 (1%)                                                           |
| **Launch Fee**           | 0.0005 ETH                                                           |
| **Token Supply**         | 1,000,000,000 (fixed)                                                |
| **Graduation Threshold** | 4.2 WETH paired                                                      |
| **Uniswap V3 Factory**   | `0x1f7d7550B1b028f7571E69A784071F0205FD2EfA`                         |
| **Pool Init Code Hash**  | `0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54` |
| **Position Manager**     | `0x73991a25C818Bf1f1128dEAaB1492D45638DE0D3`                         |

---

## 2. Trading Model

### 2.1 Core Mechanism

**Pons uses Uniswap V3 from launch - NO bonding curve, NO migration**

| Stage          | Description                                |
| -------------- | ------------------------------------------ |
| **Launch**     | Token + Uniswap V3 pool created atomically |
| **Trading**    | Direct Uniswap V3 swaps (no curve)         |
| **Graduation** | When pool reaches 4.2 WETH paired          |
| **Post-Grad**  | Trading continues on same pool             |

**"Progress"** = `pairedPrincipal / threshold` (e.g., 2.1 WETH / 4.2 WETH = 50% progress)

### 2.2 Launch Protection

**First 2 blocks** (from ponsdocs):

- **Launch block:** Creator buy only
- **Next blocks:** Per-wallet limits active:
  - Max hold: 5% of supply
  - Max buy: 5.5% of supply
  - Sells/transfers: unrestricted

**Critical:** `restrictionsEndBlock` in `TokenLaunched` event is **L1 block number**, not L2.

On Robinhood Chain:

- Solidity `block.number` returns L1 estimate (~25.5M range)
- RPC `eth_blockNumber` returns L2 (~16.8M range)
- Event field `restrictionsEndBlock` is L1 scale

**Protection can span many L2 blocks/seconds** - not just "2 blocks" in L2 terms.

---

## 3. Contract Interactions

### 3.1 Factory Contract

**Address:** `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`

**Key Function:**

```solidity
function launchToken(
    bytes32 salt,
    TokenParams memory params,
    uint256 launchConfigId
) external payable returns (address token, address pool);
```

**Event:**

```solidity
event TokenLaunched(
    address indexed token,
    address indexed creator,
    address indexed pool,
    bytes32 salt,
    TokenParams params,
    uint256 launchConfigId,
    uint256 initialBuyAmount,
    uint256 restrictionsEndBlock
);
```

**TokenLaunched Topic0:** `0xdb51ea9a...` (full hash in robinhood_chain_constants.json)

### 3.2 Token Address Prediction (CREATE2)

**Deployer:** Factory contract
**Salt:** Raw `bytes32` from `launchToken` calldata
**Init Code:** `creation_bytecode (9453 bytes) ‖ abi.encode(constructor_args)`

**Constructor ABI (for launchConfigId=0):**

```
string name,
string symbol,
string description,
string imageUrl,
(string,string,string,string,string) socials,
address creator,
address factory,
address weth,
address swapRouter,
uint256 launchConfigId,
uint256 supply,
uint256 fee,
uint256 graduationThreshold,
uint256 restrictionsEndBlock
```

**CREATE2 Formula:**

```
address = keccak256(
    0xff ++ factory ++ salt ++ keccak256(initCode)
)[12:]
```

**Bytecode location:** `data/pons_token_creation_bytecode.bin` (9453 bytes)

### 3.3 Pool Address Prediction (CREATE2)

**Factory:** Uniswap V3 Factory (`0x1f7d...2EfA`)
**Init Code Hash:** `0xe34f199b...87b8b54`

**Pool Salt:**

```
salt = keccak256(abi.encode(token0, token1, fee))
where token0 = min(token, WETH)
      token1 = max(token, WETH)
      fee = 10000
```

**CREATE2 Formula:**

```
pool = keccak256(
    0xff ++ uniV3Factory ++ poolSalt ++ poolInitHash
)[12:]
```

---

## 4. RPC Provider Comparison

### 4.1 Official Robinhood RPC

**Endpoint:** `https://rpc.mainnet.chain.robinhood.com`

**Issues:**

- Wide `getLogs` queries often timeout
- Inconsistent for production use

### 4.2 Third-Party Providers

**Alchemy:**

- **HTTP:** Fast (low latency from well-connected servers)
- **WSS:** Available
- **Special:** `alchemy_minedTransactions` stream available
- **Recommendation:** Primary for HTTP queries

**Chainstack:**

- **HTTP:** Moderate latency
- **WSS:** Reliable for event subscriptions (competitive for discovery)
- **Recommendation:** Primary for WSS event listening

**PublicNode:**

- **HTTP:** Moderate latency
- **WSS:** Available and reliable for subscriptions
- **Recommendation:** Fallback for both

### 4.3 Pending Transactions

**Status:** All tested providers return **hollow/empty** pending streams

**Tested:**

- `newPendingTransactions` (all providers): 0 events
- `alchemy_pendingTransactions`: 0 events
- `txpool_content`: Empty or unsupported
- Pending filters: No events

**Conclusion:** Public RPC providers do NOT expose pending txs on Robinhood Chain (likely sequencer-private mempool).

**For PonsClaw:** Discovery uses **mined log subscriptions** (WSS to TokenLaunched events).

---

## 5. Token Launch Flow

### 5.1 On-Chain Sequence

1. **User calls** `factory.launchToken()`
2. **Factory deploys** token via CREATE2
3. **Factory creates** Uniswap V3 pool
4. **Factory mints** initial liquidity
5. **Factory emits** `TokenLaunched` event
6. **Creator receives** tokens from initial buy

### 5.2 Event Data

**TokenLaunched event contains:**

- `token`: Token address
- `creator`: Launcher address
- `pool`: Uniswap V3 pool address
- `salt`: CREATE2 salt
- `params`: TokenParams struct (name, symbol, description, imageUrl, socials)
- `launchConfigId`: Config identifier (usually 0)
- `initialBuyAmount`: Creator's WETH buy amount
- `restrictionsEndBlock`: L1 block when trading opens

**Socials struct:**

```solidity
struct Socials {
    string website;
    string twitter;
    string telegram;
    string discord;
    string other;
}
```

### 5.3 Discovery Pattern

```
1. Subscribe to WSS logs:
   - address: factory
   - topics: [TokenLaunched_topic0]

2. On event received:
   - Parse event data
   - Extract token, creator, pool, socials, initialBuyAmount
   - Note restrictionsEndBlock (L1 scale!)

3. Enrich (parallel):
   - Query pool reserves
   - Calculate progress %
   - Check if trading is unlocked
```

---

## 6. Trading Operations

### 6.1 Basic SwapRouter Trading

**SwapRouter Address:** Standard Uniswap V3 SwapRouter

**Buy (ETH → Token):**

```solidity
ISwapRouter.exactInputSingle(
    ExactInputSingleParams({
        tokenIn: WETH,
        tokenOut: token,
        fee: 10000,
        recipient: msg.sender,
        deadline: block.timestamp + 300,
        amountIn: wethAmount,
        amountOutMinimum: minTokens,
        sqrtPriceLimitX96: 0
    })
)
```

**Sell (Token → ETH):**

```solidity
// 1. Approve SwapRouter
token.approve(swapRouter, amount);

// 2. Swap
ISwapRouter.exactInputSingle(
    ExactInputSingleParams({
        tokenIn: token,
        tokenOut: WETH,
        fee: 10000,
        recipient: msg.sender,
        deadline: block.timestamp + 300,
        amountIn: tokenAmount,
        amountOutMinimum: minWeth,
        sqrtPriceLimitX96: 0
    })
)
```

### 6.2 Unlock Checking

**Before trading, check:**

```python
current_l1_block = w3.eth.get_block('latest')['l1BlockNumber']
restrictions_end = event['restrictionsEndBlock']

if current_l1_block <= restrictions_end:
    # Still locked
    print("Trading locked until L1 block", restrictions_end)
else:
    # Unlocked, can trade
    print("Trading unlocked")
```

**Never compare:**

- ❌ `eth_blockNumber` (L2) to `restrictionsEndBlock` (L1)

**Always compare:**

- ✅ `latest_block.l1BlockNumber` (L1) to `restrictionsEndBlock` (L1)

### 6.3 Pool Info Queries

**Get Pool Reserves:**

```solidity
IUniswapV3Pool pool = IUniswapV3Pool(poolAddress);

(uint160 sqrtPriceX96, int24 tick, , , , , ) = pool.slot0();
uint128 liquidity = pool.liquidity();

// Calculate reserves from sqrt price and liquidity
```

**Get Token Price:**

```python
# From pool sqrtPriceX96
price_weth_per_token = (sqrtPriceX96 / 2**96) ** 2

# Adjust for token ordering
if token0 == token:
    price = price_weth_per_token
else:
    price = 1 / price_weth_per_token
```

---

## 7. Safety Considerations

### 7.1 Unlock Timing

**Common Mistake:** Comparing L2 block to L1 `restrictionsEndBlock`

**Correct Approach:**

1. Get latest block: `w3.eth.get_block('latest')`
2. Extract L1 block: `block['l1BlockNumber']`
3. Compare: `l1Block > restrictionsEndBlock`

**Why it matters:** Protection can span many L2 blocks. Waiting "2 L2 blocks" is not enough.

### 7.2 FCFS Sequencing

**Robinhood Chain is FCFS:**

- Transactions ordered by **arrival time** at sequencer
- Priority fees do NOT affect ordering
- First transaction to reach sequencer gets included first

**Implication for trading:**

- Raising gas price doesn't help you "jump the queue"
- Network latency and RPC speed matter more
- Use fastest RPC endpoint

### 7.3 Slippage Protection

**Always set slippage limits:**

```python
# Example: 1% slippage tolerance
expected_tokens = calculate_expected_output(weth_in)
min_tokens = expected_tokens * 0.99  # 1% slippage

# Use min_tokens as amountOutMinimum
```

**Why:** Uniswap V3 pools can have high slippage on small pools.

### 7.4 Balance Checks

**Before trading:**

1. Check wallet ETH balance (for gas)
2. Check wallet WETH balance (for buys)
3. Check token balance (for sells)
4. Check token allowance to SwapRouter (for sells)

---

## 8. Common Patterns

### 8.1 Token Discovery

```python
# Subscribe to TokenLaunched events
filter = w3.eth.filter({
    'address': factory_address,
    'topics': [token_launched_topic0],
    'fromBlock': 'latest'
})

for event in filter.get_new_entries():
    # Parse event
    token = event['topics'][1]  # indexed parameter
    creator = event['topics'][2]
    pool = event['topics'][3]

    # Decode non-indexed data
    data = decode_log_data(event['data'])

    print(f"New token: {token}")
    print(f"Creator: {creator}")
    print(f"Initial buy: {data['initialBuyAmount']} WETH")
    print(f"Unlocks at L1 block: {data['restrictionsEndBlock']}")
```

### 8.2 Pool Monitoring

```python
def get_pool_progress(pool_address, threshold=4.2):
    """Get graduation progress %"""
    pool = w3.eth.contract(address=pool_address, abi=POOL_ABI)

    # Get WETH balance in pool
    weth_balance = w3.eth.contract(
        address=WETH,
        abi=ERC20_ABI
    ).functions.balanceOf(pool_address).call()

    weth_in_pool = weth_balance / 1e18
    progress = (weth_in_pool / threshold) * 100

    return progress
```

### 8.3 Safe Trade Execution

```python
def buy_token_safe(token, weth_amount, slippage=0.01):
    # 1. Check unlock status
    latest_block = w3.eth.get_block('latest')
    l1_block = latest_block['l1BlockNumber']

    if l1_block <= restrictions_end_block:
        raise Exception("Trading still locked")

    # 2. Check balance
    weth_balance = weth_contract.functions.balanceOf(my_address).call()
    if weth_balance < weth_amount:
        raise Exception("Insufficient WETH")

    # 3. Calculate minimum output
    expected_tokens = quote_exact_input(weth_amount)
    min_tokens = int(expected_tokens * (1 - slippage))

    # 4. Execute swap
    tx = swap_router.functions.exactInputSingle({
        'tokenIn': WETH,
        'tokenOut': token,
        'fee': 10000,
        'recipient': my_address,
        'deadline': int(time.time()) + 300,
        'amountIn': weth_amount,
        'amountOutMinimum': min_tokens,
        'sqrtPriceLimitX96': 0
    }).transact({'from': my_address, 'gas': 300000})

    return tx
```

---

## 9. Reference Data Locations

### 9.1 Contract ABIs

**In DegenScope repo:**

- `Resources/robinhood_chain_constants.json` - All contract addresses and ABIs
- `contracts/` - May contain related Solidity contracts

### 9.2 Bytecode

- `data/pons_token_creation_bytecode.bin` - Token creation bytecode (9453 bytes)

### 9.3 Test Vectors

- `data/pons_local_create2_full_spike.json` - 20 CREATE2 test vectors for validation

### 9.4 Documentation

- `Resources/ponsdocs.md` - Official Pons protocol documentation
- `Resources/chainstack_robinhood_docs.md` - RPC provider notes
- `Resources/Pons_Strategy_Synthesis_Report.md` - Protocol research document (educational reference)

---

## 10. PonsClaw Scope (What to Build)

### 10.1 In Scope

**Basic Operations:**

- ✅ Wallet management (create, import, balance)
- ✅ Token discovery (recent launches via WSS)
- ✅ Token info (price, pool reserves, unlock status)
- ✅ Basic buy (SwapRouter, with unlock check)
- ✅ Basic sell (SwapRouter, with approval)
- ✅ Position tracking (entry price, current price, P&L)

**Structure:** lib/ + scripts/ + SKILL.md (following polyclaw pattern)

### 10.2 Out of Scope

**Advanced features NOT included:**

- ❌ Smart contract execution (direct SwapRouter only)
- ❌ Automated trading strategies
- ❌ Complex position management
- ❌ Integration with other systems

**Keep it simple:** Educational tool for basic Pons trading.

---

## 11. Key Takeaways

1. **Robinhood Chain is FCFS** - priority fees only affect inclusion, not ordering
2. **Dual block domains** - L1 for unlock checks, L2 for analytics
3. **No bonding curve** - Uniswap V3 from launch
4. **Public mempool unavailable** - discovery via mined logs only
5. **Unlock timing critical** - check L1 block before trading
6. **Standard EVM patterns** - use web3.py, standard Uniswap V3 interfaces

**Key Difference from Ethereum:** On Robinhood Chain, priority fees only affect inclusion, not ordering. Network latency matters more than gas price.

---

**End of Protocol Synthesis**

**Next Steps:**

- For architecture patterns: see REFERENCE_PROJECTS_GUIDE.md
- For implementation guide: see PONSCLAW_HANDOFF.md
- For data migration: see FILES_TO_COPY.md
