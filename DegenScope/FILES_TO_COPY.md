# Files to Copy to PonsClaw Repository

**Purpose:** List of files from DegenScope repo that should be copied to the new PonsClaw repo

---

## Essential Protocol Data

### 1. Contract Constants and ABIs

**Source:** `Resources/robinhood_chain_constants.json`  
**Destination:** `ponsclaw/lib/constants.json`  
**Contains:**

- Pons factory address and ABI
- WETH address and ABI
- Uniswap V3 factory address
- SwapRouter address and ABI
- Pool init code hash
- Event signatures (TokenLaunched topic0)

**Usage:** Core contract interactions

---

### 2. Token Creation Bytecode

**Source:** `data/pons_token_creation_bytecode.bin`  
**Destination:** `ponsclaw/data/token_bytecode.bin`  
**Size:** 9453 bytes  
**Contains:** Token contract creation bytecode for CREATE2 prediction

**Usage:** Predicting token addresses from TokenLaunched events before querying RPC

---

### 3. CREATE2 Test Vectors

**Source:** `data/pons_local_create2_full_spike.json`  
**Destination:** `ponsclaw/tests/fixtures/create2_vectors.json`  
**Contains:** 20 validated CREATE2 test vectors with:

- Event salt
- Constructor parameters
- Expected token address
- Expected pool address

**Usage:** Unit tests to validate CREATE2 implementation

---

## Documentation

### 4. Protocol Documentation

**Source:** `Resources/ponsdocs.md`  
**Destination:** `ponsclaw/docs/protocol.md`  
**Contains:** Official Pons protocol specification from docs.ponsfamily.com

**Usage:** Reference documentation for developers

---

### 5. Robinhood Chain Notes

**Source:** `Resources/chainstack_robinhood_docs.md`  
**Destination:** `ponsclaw/docs/robinhood_chain.md`  
**Contains:** RPC provider-specific notes and quirks

**Usage:** Optional reference for RPC integration

---

## Reference Code (Optional)

### 6. Competitor Vault Decompiles (For Understanding Only)

**Sources:**

- `Resources/competitor_sniper_helper_c46d_reconstructed.sol`
- `Resources/competitor_sniper_helper_1913_reconstructed.sol`

**Destination:** `ponsclaw/docs/reference/` (optional)  
**Contains:** Reconstructed Solidity showing how other snipers work

**Usage:** Educational reference only - shows vault patterns but NOT needed for basic CLI

**Note:** These show contract-based execution patterns. PonsClaw uses direct SwapRouter calls instead.

---

## What NOT to Copy

### ❌ Do Not Copy (DegenScope Proprietary)

**DegenScope-Specific Files:**

- Strategy documents and research files
- Internal spike/test scripts
- Source code from src/ directory
- Configuration files
- Bot definitions

**System Components:**

- Smart contracts (PonsClaw doesn't deploy contracts)
- Monitoring and analysis tools
- Database schemas
- Any automated trading logic

**Credentials:**

- Any `.env` files
- API keys
- Private keys
- RPC endpoints with keys

---

## Copy Commands

### From DegenScope to PonsClaw

```bash
# Navigate to ponsclaw repo
cd /path/to/ponsclaw

# Create directories
mkdir -p lib data tests/fixtures docs docs/reference

# Copy essential files from source repo
# (Replace /path/to/source with your actual path)
cp /path/to/source/Resources/robinhood_chain_constants.json lib/constants.json
cp /path/to/source/data/pons_token_creation_bytecode.bin data/token_bytecode.bin
cp /path/to/source/data/pons_local_create2_full_spike.json tests/fixtures/create2_vectors.json
cp /path/to/source/Resources/ponsdocs.md docs/protocol.md

# Optional reference docs
cp /path/to/source/Resources/chainstack_robinhood_docs.md docs/robinhood_chain.md
cp /path/to/source/Resources/competitor_sniper_helper_*_reconstructed.sol docs/reference/
```

---

## File Manifest

### Core Files (Required)

| File                                  | Size       | Purpose                     |
| ------------------------------------- | ---------- | --------------------------- |
| `lib/constants.json`                  | ~20KB      | Contract addresses and ABIs |
| `data/token_bytecode.bin`             | 9453 bytes | CREATE2 bytecode            |
| `tests/fixtures/create2_vectors.json` | ~10KB      | Test vectors                |
| `docs/protocol.md`                    | ~15KB      | Protocol documentation      |

### Optional Files

| File                      | Size       | Purpose               |
| ------------------------- | ---------- | --------------------- |
| `docs/robinhood_chain.md` | ~5KB       | RPC notes             |
| `docs/reference/*.sol`    | ~10KB each | Educational reference |

---

## Verification Checklist

After copying, verify:

- [ ] `lib/constants.json` contains:
  - [ ] Pons factory address: `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`
  - [ ] WETH address: `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73`
  - [ ] TokenLaunched event signature
  - [ ] Pool init code hash: `0xe34f199b...`

- [ ] `data/token_bytecode.bin` is exactly 9453 bytes

- [ ] `tests/fixtures/create2_vectors.json` contains 20 test cases

- [ ] `docs/protocol.md` describes:
  - [ ] Launch protection mechanism
  - [ ] Graduation threshold (4.2 WETH)
  - [ ] Fee structure (10000 = 1%)

---

## Integration with Code

### Using constants.json

```python
# lib/contracts.py
import json
from pathlib import Path

def load_constants():
    """Load contract addresses and ABIs"""
    path = Path(__file__).parent / 'constants.json'
    with open(path) as f:
        return json.load(f)

CONSTANTS = load_constants()

# Access
FACTORY_ADDRESS = CONSTANTS['factory']['address']
FACTORY_ABI = CONSTANTS['factory']['abi']
WETH_ADDRESS = CONSTANTS['weth']['address']
```

### Using token_bytecode.bin

```python
# lib/create2.py
from pathlib import Path

def load_token_bytecode():
    """Load token creation bytecode"""
    path = Path(__file__).parent.parent / 'data' / 'token_bytecode.bin'
    return path.read_bytes()

TOKEN_BYTECODE = load_token_bytecode()

def predict_token_address(factory, salt, constructor_args):
    """Predict token address using CREATE2"""
    init_code = TOKEN_BYTECODE + constructor_args
    # ... CREATE2 calculation
```

### Using create2_vectors.json

```python
# tests/test_create2.py
import json
import pytest
from ponsclaw.lib.create2 import predict_token_address

@pytest.fixture
def test_vectors():
    with open('tests/fixtures/create2_vectors.json') as f:
        return json.load(f)

def test_create2_accuracy(test_vectors):
    """Validate CREATE2 predictions against known vectors"""
    for vector in test_vectors['vectors']:
        predicted = predict_token_address(
            factory=vector['factory'],
            salt=vector['salt'],
            params=vector['params']
        )
        assert predicted.lower() == vector['expected_token'].lower()
```

---

## Additional Notes

### Keeping Files Updated

If Pons protocol changes:

1. Update `lib/constants.json` with new addresses/ABIs
2. Re-export `token_bytecode.bin` if token implementation changes
3. Update `docs/protocol.md` with new parameters

### Version Tracking

Add to ponsclaw repo:

```markdown
# PROTOCOL_VERSION.md

## Current Protocol Version

- Pons Factory: v1.0 (deployed block ~8,991,118)
- Token Standard: v1.0
- Launch Config ID: 0 (default)
- Last Updated: 2026-07-29

## Change Log

### 2026-07-29

- Initial protocol snapshot
- Factory: 0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB
- Pool init hash: 0xe34f199b...
```

---

## Summary

**Copy these 4 essential files:**

1. ✅ `Resources/robinhood_chain_constants.json` → `lib/constants.json`
2. ✅ `data/pons_token_creation_bytecode.bin` → `data/token_bytecode.bin`
3. ✅ `data/pons_local_create2_full_spike.json` → `tests/fixtures/create2_vectors.json`
4. ✅ `Resources/ponsdocs.md` → `docs/protocol.md`

**Optionally copy:**

- `Resources/chainstack_robinhood_docs.md` → `docs/robinhood_chain.md`
- Competitor vault decompiles → `docs/reference/` (educational only)

**DO NOT copy:**

- DegenScope trading strategies
- Spike scripts
- Vault contracts
- Config files
- Credentials

---

**End of Files to Copy Guide**
