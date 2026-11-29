# Pons Serial Rug Syndicate Forensics & Denylist Registry

Tracked reference for Pons Serial Rug Syndicate detection and on-chain funding graph traversal on Robinhood Chain (chain_id 4663).

## 1. Executive Summary

Forensic analysis of Pons launch failures and immediate creator dumps on Robinhood Chain identified an automated multi-wallet funding network operating serial token launches.

- **Syndicate Master Hub 1**: EOA `0x74f872f1e16556cde4143b85a0d223dacb460258`
- **Syndicate Master Hub 2**: EOA `0xb97fc37ba806dc44cc5c3056c299cc933c64726c` (30+ satellite rug funders)
- **Key Intermediary Funders**: `0xb32dc2f1ecb70bc8b27b81ddf949ba0330e3ed48`, `0xd2f850165e53afeac206d395f5fae430192d6532`, `0xcbd367ff1ab457af98e803fd45bf089790474f51`, `0xbeaf37b2746b41263ff2ec55169ffce599dcbf16`
- **Deployer Instances**: `0x5fa2a0c80d5327715a98b15fe57c459f7f58dc2d` (Token `PONZI` `0xe60e34eE...`), `0xad40398169e8eda9142379cfff5339f8e3950a6f` (Token `0x6f87a591...`), `0x985a991e4c48fe2767b545bc2a432122d32cd0d2` (Token `BearzVerse` `BV` `0x3375D9fe...`)

---

## 2. On-Chain Funding Graph & Traversal

Graph traversal via Blockscout API proved that deployers dumping tokens recycle funds back to the Master Hub within seconds to fund fresh deployer accounts:

```
[Deployer 2: 0xad40398169e...] --(0.393 ETH / Block 23215379)--> [Master Hub: 0x74f872f1e165...]
                                                                        |
                                                          (2.00 ETH / Block 23215387)
                                                                        v
[Deployer 1: 0x5fa2a0c80d...] <--(2.00 ETH / Block 23215419)-- [Intermediary: 0xb32dc2f1ecb...]
         |
  (Block 23215771)
         v
 [Launch: PONZI]
```

### Timeline Evidence (Blocks & Timestamps)
1. **`1785404441` (Block 23215036)**: Deployer 2 (`0xad40398...`) launched token `0x6f87a591...`.
2. **`1785404464` (Block 23215267)**: Deployer 2 dumped dev token allocation via `0xac9650d8`.
3. **`1785404475` (Block 23215379)**: Deployer 2 swept **0.393 ETH** profit directly to Master Syndicate Hub `0x74f872f1e16556cde4143b85a0d223dacb460258`.
4. **`1785404476` (Block 23215387)**: Master Hub (`0x74f872f...`) sent **2.00 ETH** to Intermediary `0xb32dc2f1ecb70bc8b27b81ddf949ba0330e3ed48`.
5. **`1785404480` (Block 23215419)**: Intermediary `0xb32dc2f...` sent **2.00 ETH** to Deployer 1 (`0x5fa2a0c80d5327715a98b15fe57c459f7f58dc2d`).
6. **`1785404515` (Block 23215771)**: Deployer 1 launched token `PONZI` (`0xe60e34eE...`).

---

## 3. Denylist Registry & Protection

All identified Master Hub, Intermediary Funder, and Deployer addresses are committed in `config/pons/funder_denylist.json`:

```json
  "denied_funders": [
    "0x74f872f1e16556cde4143b85a0d223dacb460258",
    "0xb32dc2f1ecb70bc8b27b81ddf949ba0330e3ed48",
    "0xd2f850165e53afeac206d395f5fae430192d6532",
    "0xcbd367ff1ab457af98e803fd45bf089790474f51",
    "0x5fa2a0c80d5327715a98b15fe57c459f7f58dc2d",
    "0xad40398169e8eda9142379cfff5339f8e3950a6f"
  ]
```

When `deployer_provenance_enabled: true` is active in `config/pons/pons.yaml`, `PonsDeployerProvenanceClient` queries Blockscout on launch admission. Any deployer funded by an address in `funder_denylist.json` is rejected immediately with `reason: "deployer_funder_denied"`.
