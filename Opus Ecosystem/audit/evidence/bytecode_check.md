# Bytecode check (local compile vs on-chain eth_getCode, metadata stripped)

| Contract | Address | Verdict | local bytes | chain bytes |
|---|---|---|---|---|
| OPUS | `0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a` | **match** | 8770 | 8770 |
| CODA | `0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28` | **match** | 8381 | 8381 |
| SMAUG | `0xf4754Aa585caBf38537A68660469A17E203D8632` | **match** | 9618 | 9618 |
| Staking | `0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D` | **match-modulo-immutables** | 16796 | 16796 |
| ProbabilityShop | `0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392` | **match-modulo-immutables** | 22613 | 22613 |
| WagerMarket | `0x6FaE169714ba3BE839332785291f798d627BCE8c` | **match-modulo-immutables** | 20096 | 20096 |
