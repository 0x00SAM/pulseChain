# Reference Projects Guide for PonsClaw

**Purpose:** How to use pumpclaw and polyclaw as architectural templates

---

## Project Role Summary

| Project         | Role                          | What to Copy                                                            |
| --------------- | ----------------------------- | ----------------------------------------------------------------------- |
| **polyclaw**    | Primary architecture template | Directory structure, lib/ pattern, scripts/ dispatcher, SKILL.md format |
| **pumpclaw**    | Documentation template        | references/ structure, OPERATIONS.md format, SAFETY.md guidelines       |
| **pumpfun-cli** | Implementation patterns       | Wallet encryption, testing patterns, CLI design principles              |

---

## 1. polyclaw (Primary Template)

**Path:** `External_Projects_to_Reference/polyclaw-main/`

### 1.1 Structure to Copy

```
polyclaw/
├── SKILL.md              ← Agent interface
├── README.md             ← User documentation
├── pyproject.toml        ← Dependencies (uv)
├── lib/                  ← Core libraries
│   ├── __init__.py
│   ├── wallet_manager.py
│   ├── contracts.py      ← Contract ABIs/addresses
│   ├── gamma_client.py   ← API client (adapt for Pons)
│   └── position_storage.py
└── scripts/              ← CLI dispatchers
    ├── polyclaw.py       ← Main entry
    ├── markets.py
    ├── trade.py
    ├── wallet.py
    └── positions.py
```

### 1.2 What to Adapt

**For PonsClaw:**

```
ponsclaw/
├── SKILL.md              ← Copy structure, change content to Pons
├── README.md             ← Adapt for Robinhood Chain
├── pyproject.toml        ← web3.py instead of py-clob-client
├── lib/
│   ├── __init__.py
│   ├── wallet_manager.py    ← Keep pattern (EVM wallet)
│   ├── contracts.py          ← Pons factory + SwapRouter ABIs
│   ├── pons_client.py        ← Web3 wrapper for Pons
│   ├── pool_info.py          ← Uniswap V3 pool queries
│   └── position_storage.py   ← Keep pattern (local JSON)
└── scripts/
    ├── ponsclaw.py           ← Main dispatcher
    ├── tokens.py             ← Token discovery
    ├── trade.py              ← Buy/sell operations
    ├── wallet.py             ← Wallet management
    └── positions.py          ← Position tracking
```

### 1.3 Key Patterns from polyclaw

**Wallet Manager:**

```python
# lib/wallet_manager.py
class WalletManager:
    """EVM wallet management"""
    def __init__(self, private_key: str):
        self.account = Account.from_key(private_key)
        self.w3 = Web3(...)
```

**Position Storage:**

```python
# lib/position_storage.py
class PositionStorage:
    """Local JSON storage at ~/.ponsclaw/positions.json"""
    def add_position(self, token, entry_price, amount, tx_hash):
        ...

    def get_open_positions(self):
        ...
```

**CLI Dispatcher:**

```python
# scripts/ponsclaw.py
import sys
from . import tokens, trade, wallet, positions

def main():
    if len(sys.argv) < 2:
        print_help()
        return

    command = sys.argv[1]

    if command == "tokens":
        tokens.main(sys.argv[2:])
    elif command == "trade":
        trade.main(sys.argv[2:])
    # ...
```

---

## 2. pumpclaw (Documentation Template)

**Path:** `External_Projects_to_Reference/pumpclaw-main/`

### 2.1 Structure to Copy

```
pumpclaw/
├── SKILL.md              ← Main agent skill document
├── references/
│   ├── OPERATIONS.md     ← All commands with examples
│   └── SAFETY.md         ← Trading safety guidelines
└── assets/
    └── token-lifecycle.md ← Educational content
```

### 2.2 SKILL.md Template

**Key sections to include:**

```markdown
# ponsclaw

Agent skill for trading on Pons (Robinhood Chain) via ponsclaw CLI.

## Install

[Installation instructions]

## Prerequisites

- uv
- Robinhood Chain RPC endpoint

## What it does

[List of capabilities]

## Quick start

[Step-by-step setup]

## Example prompts

[Natural language examples]

## Structure

[File organization]
```

### 2.3 OPERATIONS.md Template

**Format for each command:**

````markdown
### ponsclaw tokens trending

**Description:** List recently launched tokens

**Usage:**

```bash
ponsclaw tokens trending [--limit N]
```
````

**Arguments:**

- `--limit N`: Number of tokens to show (default: 10)

**Examples:**

```bash
# Show 10 most recent
ponsclaw tokens trending

# Show 20 most recent
ponsclaw tokens trending --limit 20
```

**Output:**

```
Token: MyToken (MTK)
Address: 0x...
Creator: 0x...
Launch: 2 hours ago
Progress: 25%
```

````

### 2.4 SAFETY.md Template

**Key sections:**

```markdown
# Trading Safety Guidelines

## Robinhood Chain Specifics

### FCFS Sequencing
[Explain priority fees don't reorder]

### Unlock Timing
[Explain L1 vs L2 block numbers]

### Slippage
[Recommend slippage limits]

## General Safety

### Before Trading
- Check wallet balance
- Verify unlock status
- Set slippage limits
- Use --dry-run first

### Position Sizing
[Recommendations]

### Exit Strategy
[Guidelines]
````

---

## 3. pumpfun-cli (Implementation Patterns)

**Path:** `External_Projects_to_Reference/pumpfun-cli-main/`

### 3.1 Wallet Encryption Pattern

**File:** `src/pumpfun_cli/crypto.py`

**Pattern to copy:**

```python
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

class WalletCrypto:
    """AES-256-GCM with scrypt KDF"""

    def encrypt(self, private_key: str, password: str) -> bytes:
        # Derive key from password
        kdf = Scrypt(...)
        key = kdf.derive(password.encode())

        # Encrypt with AES-GCM
        aesgcm = AESGCM(key)
        ciphertext = aesgcm.encrypt(nonce, private_key.encode(), None)

        return ciphertext

    def decrypt(self, ciphertext: bytes, password: str) -> str:
        # Similar process in reverse
        ...
```

### 3.2 Testing Patterns

**Unit test structure:**

```python
# tests/test_wallet.py
import pytest
from ponsclaw.lib.wallet_manager import WalletManager

def test_wallet_creation():
    """Test wallet generation"""
    manager = WalletManager()
    address = manager.create()

    assert address.startswith('0x')
    assert len(address) == 42

def test_wallet_encryption():
    """Test password protection"""
    manager = WalletManager()
    manager.create()

    # Save with password
    manager.save("test_password")

    # Load with correct password
    loaded = manager.load("test_password")
    assert loaded.address == manager.address

    # Load with wrong password should fail
    with pytest.raises(Exception):
        manager.load("wrong_password")
```

### 3.3 CLI Design Principles

**From pumpfun-cli:**

1. **Stateless by default** - No persistent background processes
2. **Explicit confirmations** - Require `--confirm` for real trades
3. **Dry-run mode** - `--dry-run` simulates without executing
4. **JSON output** - `--json` for machine-readable output
5. **Clear errors** - Helpful error messages with actionable suggestions

---

## 4. Combining the Patterns

### 4.1 Recommended PonsClaw Structure

```
ponsclaw/
├── SKILL.md                  # From pumpclaw template
├── README.md                 # Installation & usage guide
├── pyproject.toml            # Dependencies (web3, eth-account)
│
├── lib/                      # From polyclaw pattern
│   ├── __init__.py
│   ├── wallet_manager.py     # EVM wallet (polyclaw) + encryption (pumpfun-cli)
│   ├── contracts.py          # ABIs and addresses
│   ├── pons_client.py        # Web3 wrapper for Pons operations
│   ├── pool_info.py          # Uniswap V3 pool queries
│   └── position_storage.py   # JSON storage (polyclaw pattern)
│
├── scripts/                  # From polyclaw pattern
│   ├── ponsclaw.py          # Main CLI dispatcher
│   ├── tokens.py            # Token discovery commands
│   ├── trade.py             # Trading commands
│   ├── wallet.py            # Wallet commands
│   └── positions.py         # Position commands
│
├── references/              # From pumpclaw template
│   ├── OPERATIONS.md        # Command reference
│   └── SAFETY.md            # Safety guidelines
│
└── tests/                   # From pumpfun-cli pattern
    ├── test_wallet.py
    ├── test_pons_client.py
    └── test_position_storage.py
```

### 4.2 Dependencies (pyproject.toml)

```toml
[project]
name = "ponsclaw"
version = "0.1.0"
description = "Agent skill for Pons (Robinhood Chain) trading"
requires-python = ">=3.12"
dependencies = [
    "web3>=7.0.0",           # EVM interaction
    "eth-account>=0.13.0",   # Wallet management
    "cryptography>=42.0.0",  # Wallet encryption
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "black>=24.0.0",
    "ruff>=0.3.0",
]

[project.scripts]
ponsclaw = "ponsclaw.scripts.ponsclaw:main"
```

---

## 5. Implementation Order

### Phase 1: Core Infrastructure

1. Copy polyclaw directory structure
2. Implement wallet_manager.py (with pumpfun-cli encryption)
3. Create contracts.py with Pons ABIs
4. Build pons_client.py (Web3 wrapper)

### Phase 2: Operations

1. Implement token discovery (WSS logs)
2. Add pool info queries (Uniswap V3)
3. Build buy/sell functions (SwapRouter)
4. Add position tracking

### Phase 3: CLI

1. Create command dispatchers (polyclaw pattern)
2. Add argument parsing
3. Implement --dry-run mode
4. Add error handling

### Phase 4: Documentation

1. Write SKILL.md (pumpclaw template)
2. Create OPERATIONS.md (pumpclaw template)
3. Write SAFETY.md (Pons-specific safety guidelines)
4. Add README with installation and usage examples

### Phase 5: Testing

1. Unit tests (pumpfun-cli pattern)
2. Integration test mocks
3. Manual testing on testnet/mainnet

---

## 6. Key Differences to Remember

### vs polyclaw

| polyclaw               | ponsclaw              |
| ---------------------- | --------------------- |
| Polymarket CLOB        | Uniswap V3 SwapRouter |
| py-clob-client         | web3.py               |
| Polygon chain          | Robinhood Chain       |
| Split + CLOB execution | Direct swap           |
| Market IDs             | Token addresses       |

### vs pumpclaw

| pumpclaw                   | ponsclaw                                |
| -------------------------- | --------------------------------------- |
| **No code** (wrapper only) | **Full implementation** (like polyclaw) |
| Documents pumpfun-cli      | IS the CLI tool                         |
| Installation: pumpfun-cli  | Installation: ponsclaw itself           |

### vs pumpfun-cli

| pumpfun-cli        | ponsclaw                  |
| ------------------ | ------------------------- |
| Solana (solana-py) | Robinhood Chain (web3.py) |
| Bonding curve      | Uniswap V3                |
| PDA addresses      | Standard EVM addresses    |
| Anchor IDL         | Standard ABIs             |

---

## 7. Code Snippets to Adapt

### From polyclaw: Wallet Manager

```python
# lib/wallet_manager.py
from eth_account import Account
from web3 import Web3

class WalletManager:
    def __init__(self, rpc_url: str):
        self.w3 = Web3(Web3.HTTPProvider(rpc_url))
        self.account = None

    def create(self) -> str:
        """Generate new wallet"""
        self.account = Account.create()
        return self.account.address

    def import_key(self, private_key: str):
        """Import existing wallet"""
        self.account = Account.from_key(private_key)

    def get_balance(self) -> dict:
        """Get ETH and WETH balances"""
        eth_balance = self.w3.eth.get_balance(self.account.address)
        # Query WETH balance...
        return {
            'eth': eth_balance / 1e18,
            'weth': weth_balance / 1e18
        }
```

### From polyclaw: Position Storage

```python
# lib/position_storage.py
import json
from pathlib import Path
from dataclasses import dataclass, asdict

@dataclass
class Position:
    token: str
    entry_weth: float
    tokens: float
    tx_hash: str
    timestamp: str

class PositionStorage:
    def __init__(self, path: str = "~/.ponsclaw/positions.json"):
        self.path = Path(path).expanduser()
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def add(self, position: Position):
        positions = self._load()
        positions.append(asdict(position))
        self._save(positions)

    def get_open(self) -> list[Position]:
        positions = self._load()
        return [Position(**p) for p in positions if not p.get('closed')]
```

### From polyclaw: CLI Dispatcher

```python
# scripts/ponsclaw.py
import sys

def main():
    if len(sys.argv) < 2:
        print("Usage: ponsclaw <command> [args]")
        print("Commands: tokens, trade, wallet, positions")
        return

    command = sys.argv[1]
    args = sys.argv[2:]

    if command == "tokens":
        from . import tokens
        tokens.main(args)
    elif command == "trade":
        from . import trade
        trade.main(args)
    # ...
```

---

## 8. Files to Copy to PonsClaw Repo

### From DegenScope Resources/

**Essential:**

- `Resources/robinhood_chain_constants.json` → `ponsclaw/lib/constants.json`
- `Resources/ponsdocs.md` → `ponsclaw/docs/protocol.md`
- `data/pons_token_creation_bytecode.bin` → `ponsclaw/data/token_bytecode.bin`
- `data/pons_local_create2_full_spike.json` → `ponsclaw/tests/fixtures/create2_vectors.json`

**Optional (for reference):**

- `Resources/Pons_Strategy_Synthesis_Report.md` → Read but don't copy (contains advanced strategies)
- `Resources/chainstack_robinhood_docs.md` → Can copy as reference

### What NOT to Copy

- ❌ DegenScope `src/` code
- ❌ Vault contracts (PonsSniperVault)
- ❌ Advanced spike scripts
- ❌ Trading strategies
- ❌ Tier classification logic
- ❌ Dump watchers
- ❌ Bundle profilers

---

**Summary:**

1. **Use polyclaw as structure template** (lib/ + scripts/ + SKILL.md)
2. **Use pumpclaw for documentation templates** (references/ organization)
3. **Use pumpfun-cli for implementation patterns** (encryption, testing)
4. **Adapt for Pons specifics** (Robinhood Chain, Uniswap V3, unlock timing)
5. **Keep it simple** - basic trading operations only

**End of Reference Guide**
