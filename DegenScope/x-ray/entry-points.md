# Entry Point Map

> PonsSniperVault | 15 entry points | 0 permissionless | 4 role-gated | 11 admin-only

---

## Protocol Flow Paths

### Setup (Owner)

`constructor(limits)` → `setOperator(op,true)` → `depositWETH()` → [`pause` optional]

### Operator Trade Flow

`[owner setup above]` → wait `block.number > restrictionsEndBlock` → `snipe(token,wethIn,minOut,…)`  ◄── pool deployed + depth band
                                                    └─→ `dump(token,amountIn,minWethOut)`  ◄── vault holds tokens

### Callback (Pool-only)

`[snipe|dump above]` → UniV3 `pool.swap` → `uniswapV3SwapCallback`  ◄── `msg.sender == _activePool`

### Ownership Transfer

`transferOwnership(new)` → `acceptOwnership()`  ◄── caller must be `pendingOwner`

### Exit / Incident (Owner)

`pause()` → `withdrawWETH|withdrawToken|withdrawETH`  ◄── withdraw not gated by pause; `depositWETH` still allowed

---

## Permissionless

*None.* Every state-changing entry either has `onlyOwner` / `onlyOperator` / owner|operator funding check, or restricts the caller via `msg.sender == pendingOwner` / `msg.sender == _activePool`.

---

## Role-Gated

### `operator` (`operators[msg.sender]`)

#### `PonsSniperVault.snipe()`

| Aspect | Detail |
|--------|--------|
| Visibility | external, `onlyOperator whenNotPaused nonReentrant` |
| Caller | Operator hot key / bot |
| Parameters | token, wethIn, minTokenOut, restrictionsEndBlock, minPoolWeth, maxPoolWeth (operator-provided) |
| Call chain | `→ poolFor → WETH.balanceOf(pool) → token.balanceOf(this) → pool.swap → uniswapV3SwapCallback → WETH.transfer(pool)` |
| State modified | `currentBlock`, `blockWethSpent`, `_activePool` (temp), `_status` |
| Value flow | Vault WETH → Pool; Token → Vault |
| Reentrancy guard | yes |

#### `PonsSniperVault.dump()`

| Aspect | Detail |
|--------|--------|
| Visibility | external, `onlyOperator whenNotPaused nonReentrant` |
| Caller | Operator |
| Parameters | token, amountIn, minWethOut (operator-provided) |
| Call chain | `→ poolFor → WETH.balanceOf(this) → pool.swap → uniswapV3SwapCallback → token.transfer(pool)` |
| State modified | `_activePool` (temp), `_status` |
| Value flow | Vault Token → Pool; WETH → Vault |
| Reentrancy guard | yes |

### `owner | operator`

#### `PonsSniperVault.depositWETH()`

| Aspect | Detail |
|--------|--------|
| Visibility | external payable; body: `msg.sender == owner \|\| operators[msg.sender]` |
| Caller | Owner or Operator |
| Parameters | msg.value (caller-controlled) |
| Call chain | `→ WETH.deposit{value}` |
| State modified | none (WETH balance increases) |
| Value flow | ETH → Vault-as-WETH |
| Reentrancy guard | no |

### `pendingOwner`

#### `PonsSniperVault.acceptOwnership()`

| Aspect | Detail |
|--------|--------|
| Visibility | external; body: `msg.sender != pendingOwner` revert |
| Caller | Pending owner |
| Parameters | none |
| Call chain | (storage only) |
| State modified | `owner`, `pendingOwner` |
| Value flow | none |
| Reentrancy guard | no |

### `_activePool` (in-flight UniV3 pool)

#### `PonsSniperVault.uniswapV3SwapCallback()`

| Aspect | Detail |
|--------|--------|
| Visibility | external; body: `msg.sender == _activePool && _activePool != 0` |
| Caller | Authenticated CREATE2 pool during `swap` |
| Parameters | amount0Delta, amount1Delta, data (pool-supplied; data originally vault-encoded) |
| Call chain | `→ IERC20(payToken).transfer(msg.sender, owed)` |
| State modified | none (pays from vault balances) |
| Value flow | Vault → Pool (pay token) |
| Reentrancy guard | inherits outer `nonReentrant` from snipe/dump |

---

## Admin-Only

| Contract | Function | Parameters | State Modified |
|----------|----------|------------|----------------|
| PonsSniperVault | `transferOwnership` | newOwner | `pendingOwner` |
| PonsSniperVault | `setOperator` | account, allowed | `operators[account]` |
| PonsSniperVault | `setOperators` | ops[], allowed | `operators[*]` |
| PonsSniperVault | `setLimits` | maxWethPerSnipe, maxWethPerBlock | limits |
| PonsSniperVault | `pause` | — | `paused=true` |
| PonsSniperVault | `unpause` | — | `paused=false` |
| PonsSniperVault | `withdrawWETH` | amount, to | WETH out |
| PonsSniperVault | `withdrawToken` | token, amount, to | ERC20 out |
| PonsSniperVault | `withdrawETH` | amount, to | ETH out |

`pause` blocks `snipe`/`dump` only. Owner withdraws and `depositWETH` remain available while paused.
