#!/usr/bin/env python3
"""Compare compiled deployedBytecode with on-chain code (read-only eth_getCode). Strips CBOR metadata, masks immutables."""
import json, subprocess, sys
RPC="https://rpc.pulsechain.com"
T=[("OPUS","out","Opus/OPUS.sol","OPUS","0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a"),
("CODA","out","Coda/CODA.sol","CODA","0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28"),
("SMAUG","out","Smaug/Smaug.sol","SMAUG","0xf4754Aa585caBf38537A68660469A17E203D8632"),
("Staking","out_ir","SmaugStaking/SmaugStaking.sol","Staking","0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D"),
("ProbabilityShop","out_ir","ProbabilityShop/ProbabilityShop.sol","PredictionMarket","0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392"),
("WagerMarket","out_ir","WagerMarket/WagerMarket.sol","WagerMarket","0x6FaE169714ba3BE839332785291f798d627BCE8c")]
def strip(h):
    h=h[2:] if h.startswith("0x") else h
    n=int(h[-4:],16)*2+4
    return h[:-n]
rows=[]
for name,out,path,cn,addr in T:
    art=json.load(open(f"{out}/{path.split('/')[1]}/{cn}.json"))
    local=art["deployedBytecode"]["object"]
    imm=art["deployedBytecode"].get("immutableReferences",{})
    chain=subprocess.check_output(["cast","code",addr,"--rpc-url",RPC],text=True).strip()
    l,c=strip(local),strip(chain)
    verdict="MISMATCH"
    if l==c: verdict="match" + ("" if not imm else " (exact, immutables present)")
    elif len(l)==len(c):
        b=bytearray.fromhex(l); d=bytearray.fromhex(c)
        for refs in imm.values():
            for r in refs:
                for i in range(r["start"],r["start"]+r["length"]): b[i]=0; d[i]=0
        if b==d: verdict="match-modulo-immutables"
    rows.append((name,addr,verdict,len(l)//2,len(c)//2))
    print(name,verdict,len(l)//2,len(c)//2)
with open("evidence/bytecode_check.md","w") as f:
    f.write("# Bytecode check (local compile vs on-chain eth_getCode, metadata stripped)\n\n| Contract | Address | Verdict | local bytes | chain bytes |\n|---|---|---|---|---|\n")
    for r in rows: f.write(f"| {r[0]} | `{r[1]}` | **{r[2]}** | {r[3]} | {r[4]} |\n")
