# PonsClaw Implementation Package

**Complete handoff for building PonsClaw - an open-source agent skill for Pons (Robinhood Chain) trading**

---

## What's in This Package

### 📘 Core Documents (Read in Order)

1. **PONSCLAW_HANDOFF.md** ⭐ **START HERE**
   - Complete implementation guide
   - Repository setup steps
   - Success criteria
   - Quick reference

2. **PONS_PROTOCOL_KNOWLEDGE.md** 📚 **PROTOCOL REFERENCE**
   - Robinhood Chain fundamentals
   - Pons protocol specification
   - Contract interactions
   - Trading patterns
   - Safety considerations

3. **REFERENCE_PROJECTS_GUIDE.md** 🏗️ **ARCHITECTURE GUIDE**
   - How to use polyclaw as template
   - Documentation patterns from pumpclaw
   - Implementation patterns from pumpfun-cli
   - Code snippets to adapt

4. **FILES_TO_COPY.md** 📋 **DATA MIGRATION**
   - Essential files from DegenScope
   - Copy commands
   - Verification checklist

---

## Quick Start

### For the Implementation Agent

```bash
# 1. Read the handoff
cat PONSCLAW_HANDOFF.md

# 2. Create fresh repo
mkdir ponsclaw && cd ponsclaw
git init
uv init

# 3. Follow FILES_TO_COPY.md to get protocol data
# Copy from DegenScope:
# - lib/constants.json (ABIs)
# - data/token_bytecode.bin (CREATE2)
# - tests/fixtures/create2_vectors.json (test data)
# - docs/protocol.md (spec)

# 4. Use REFERENCE_PROJECTS_GUIDE.md for patterns
# Copy reference projects to external_reference/

# 5. Implement using PONS_PROTOCOL_KNOWLEDGE.md
# Build lib/ → scripts/ → docs/ → tests/
```

---

## What PonsClaw Is

**PonsClaw** = polyclaw architecture + Pons protocol

**Like:**

- polyclaw is to Polymarket
- ponsclaw is to Pons

**Architecture:**

```
ponsclaw/
├── lib/               # Core libraries (web3, wallet, positions)
├── scripts/           # CLI dispatchers
├── SKILL.md          # Agent interface
└── references/       # Command docs
```

**Features:**

- ✅ Wallet management (encrypted)
- ✅ Token discovery (WSS events)
- ✅ Basic trading (SwapRouter)
- ✅ Position tracking (local JSON)
- ✅ Agent-friendly interface

**NOT included:**

- ❌ Advanced strategies
- ❌ Vault contracts
- ❌ DegenScope integration

---

## Document Roadmap

### If You Want to Understand the Protocol

**Read:** `PONS_PROTOCOL_KNOWLEDGE.md`

**Covers:**

- Robinhood Chain (Chain ID 4663, FCFS sequencing)
- Pons protocol (Uniswap V3, no bonding curve, unlock timing)
- Contract addresses and ABIs
- CREATE2 prediction
- Trading operations
- Safety (L1 vs L2 blocks!)

**Use when:** Need protocol facts while coding

---

### If You Want Architectural Guidance

**Read:** `REFERENCE_PROJECTS_GUIDE.md`

**Covers:**

- How polyclaw structure maps to ponsclaw
- What to copy from pumpclaw docs
- Implementation patterns from pumpfun-cli
- Code snippets to adapt
- Wallet encryption patterns
- Testing strategies

**Use when:** Designing components or writing code

---

### If You Need to Copy Protocol Data

**Read:** `FILES_TO_COPY.md`

**Covers:**

- Which files to copy from DegenScope
- Copy commands
- What NOT to copy
- Integration examples
- Verification checklist

**Use when:** Setting up fresh ponsclaw repo

---

### If You Want the Complete Implementation Plan

**Read:** `PONSCLAW_HANDOFF.md`

**Covers:**

- Repository structure
- Implementation steps (1-7)
- Core features checklist
- Key technical decisions
- Testing strategy
- Success criteria
- Common pitfalls

**Use when:** Starting implementation or checking progress

---

## Critical Protocol Facts (TL;DR)

### ⚠️ Must Know

1. **Dual Block Domains**
   - `block.number` in Solidity = L1 (~25.5M)
   - `eth_blockNumber` RPC = L2 (~16.8M)
   - `restrictionsEndBlock` in events = L1
   - **Always use `block['l1BlockNumber']` for unlock checks!**

2. **FCFS Sequencing**
   - Robinhood Chain = First-Come-First-Serve
   - Priority fees DON'T reorder transactions
   - Speed matters, high gas doesn't help

3. **No Bonding Curve**
   - Pons uses Uniswap V3 from launch
   - No migration/graduation to new pool
   - Direct SwapRouter trading

4. **No Public Mempool**
   - Cannot see pending transactions
   - Discovery = mined logs only (WSS)
   - Race multiple providers for speed

---

## Files to Copy from DegenScope

**Essential (4 files):**

```bash
# From DegenScope repo to ponsclaw repo:

Resources/robinhood_chain_constants.json
  → lib/constants.json

data/pons_token_creation_bytecode.bin
  → data/token_bytecode.bin

data/pons_local_create2_full_spike.json
  → tests/fixtures/create2_vectors.json

Resources/ponsdocs.md
  → docs/protocol.md
```

**DO NOT copy:**

- DegenScope strategies
- Vault contracts
- Spike scripts
- Config files
- Credentials

---

## Implementation Phases

### Week 1-2: Core

- Wallet manager (encrypted)
- Web3 client wrapper
- Contract loading (constants.json)
- CREATE2 prediction
- Event parsing

### Week 3-4: Trading

- Token discovery (WSS)
- Pool info queries
- Buy/sell via SwapRouter
- Unlock checking (L1 blocks!)
- Position tracking

### Week 5: Documentation

- SKILL.md (agent interface)
- OPERATIONS.md (command reference)
- SAFETY.md (Pons-specific)
- README.md (quick start)

### Week 6: Testing

- Unit tests (CREATE2, wallet)
- Integration tests (mocked Web3)
- Manual testing (mainnet)

---

## Success Metrics

**Must Pass:**

- [ ] CREATE2 prediction: 100% accuracy on 20 test vectors
- [ ] Unlock check: Uses L1 blocks correctly
- [ ] Buy: Executes via SwapRouter
- [ ] Sell: Executes with approval
- [ ] Positions: Persist across restarts
- [ ] Agent: Can trade via natural language (SKILL.md)

---

## Common Mistakes to Avoid

### ❌ Wrong

```python
# Comparing L2 to L1
if w3.eth.block_number > restrictions_end:

# Using high priority fees
tx['maxPriorityFeePerGas'] = 100_000_000_000

# Forgetting approval
router.exactInputSingle(token_to_weth)

# Copying advanced strategies
from degenscope import advanced_stuff
```

### ✅ Right

```python
# Comparing L1 to L1
block = w3.eth.get_block('latest')
if block['l1BlockNumber'] > restrictions_end:

# Normal gas (FCFS doesn't care)
tx['maxPriorityFeePerGas'] = 0

# Approve first
token.approve(router, amount)
router.exactInputSingle(...)

# Keep it simple
# Basic SwapRouter trading only
```

---

## Key Contacts

**Chain:** Robinhood Chain (4663)  
**Protocol:** Pons (docs.ponsfamily.com)  
**Explorer:** robinhoodchain.blockscout.com

**RPC Providers:**

- Alchemy (recommended for HTTP)
- Chainstack (recommended for WSS)
- PublicNode (fallback)

---

## Dependencies

```toml
# Core
web3 >= 7.0.0
eth-account >= 0.13.0
cryptography >= 42.0.0

# Dev
pytest >= 8.0.0
black >= 24.0.0
ruff >= 0.3.0
```

---

## Example Usage (Target)

### CLI Commands

```bash
# Wallet
ponsclaw wallet create
ponsclaw wallet balance

# Discovery
ponsclaw tokens trending --limit 10
ponsclaw info 0x...

# Trading
ponsclaw buy 0x... 0.01 --slippage 1.0
ponsclaw sell 0x... 100 --slippage 1.0

# Positions
ponsclaw positions
```

### Agent Prompts

**User:** "What Pons tokens launched recently?"  
**Agent:** `ponsclaw tokens trending`

**User:** "Buy 0.01 WETH of token 0x..."  
**Agent:** `ponsclaw buy 0x... 0.01`

**User:** "Show my positions"  
**Agent:** `ponsclaw positions`

---

## Reference Projects

### Copy to ponsclaw/external_reference/

```
external_reference/
├── polyclaw-main/      # Primary architecture template
├── pumpclaw-main/      # Documentation template
└── pumpfun-cli-main/   # Implementation patterns
```

**Use for:**

- Directory structure (polyclaw)
- CLI patterns (polyclaw + pumpfun-cli)
- Documentation format (pumpclaw)
- Wallet encryption (pumpfun-cli)
- Testing patterns (pumpfun-cli)

---

## Questions While Building?

### For protocol questions:

→ `PONS_PROTOCOL_KNOWLEDGE.md`

### For architecture questions:

→ `REFERENCE_PROJECTS_GUIDE.md`

### For what to copy:

→ `FILES_TO_COPY.md`

### For implementation steps:

→ `PONSCLAW_HANDOFF.md`

---

## Summary

**Goal:** Build open-source polyclaw-style tool for Pons

**Scope:** Basic operations only (wallet, discover, buy, sell, positions)

**Architecture:** Follow polyclaw pattern (lib/ + scripts/ + SKILL.md)

**Protocol:** Robinhood Chain (4663) + Pons (Uniswap V3, time-locked)

**Key Gotcha:** L1 vs L2 block numbers for unlock checks!

**Timeline:** ~6 weeks (core → trading → docs → testing)

---

**Ready to build!**

Start with `PONSCLAW_HANDOFF.md` and work through the phases sequentially.

---

**End of Implementation Package**
