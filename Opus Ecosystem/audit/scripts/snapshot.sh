#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

RPC="${RPC_URL:-https://rpc.pulsechain.com}"
FALLBACK_RPC="https://pulsechain-rpc.publicnode.com"

if ! PIN="${PIN:-}" || [ -z "$PIN" ]; then
  PIN=$(cast block-number --rpc-url "$RPC" 2>/dev/null || cast block-number --rpc-url "$FALLBACK_RPC")
fi
echo "Snapshotting PulseChain mainnet at block $PIN..."

python3 - "$PIN" "$RPC" <<'PYEOF'
import json, subprocess, sys

PIN = sys.argv[1]
RPC = sys.argv[2]

def cast_call(addr, sig, *args):
    cmd = ["cast", "call", addr, sig, *[str(a) for a in args], "--block", PIN, "--rpc-url", RPC]
    out = subprocess.check_output(cmd, text=True, stderr=subprocess.STDOUT).strip()
    return out

def cast_int(addr, sig, *args):
    raw = cast_call(addr, sig, *args).split()[0]
    return int(raw)

def cast_bool(addr, sig, *args):
    return cast_call(addr, sig, *args).lower().startswith("true")

def cast_addr(addr, sig, *args):
    return cast_call(addr, sig, *args).strip()

def cast_bal(addr):
    out = subprocess.check_output(["cast", "balance", addr, "--block", PIN, "--rpc-url", RPC], text=True).strip()
    return int(out.split()[0])

def fmt(val, dec=18):
    return f"{val / (10**dec):,.4f}"

OPUS = "0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a"
CODA = "0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28"
SMAUG = "0xf4754Aa585caBf38537A68660469A17E203D8632"
STAKING = "0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D"
PSHOP = "0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392"
WAGER = "0x6FaE169714ba3BE839332785291f798d627BCE8c"
PLSX = "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab"
WPLS = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"
DEAD = "0x0000000000000000000000000000000000000369"

state = {"block": int(PIN), "chainId": 369, "rpc": RPC}

# OPUS & CODA
for name, addr, is_opus in [("OPUS", OPUS, True), ("CODA", CODA, False)]:
    dist = cast_addr(addr, "distributor()(address)")
    pair = cast_addr(addr, "pair()(address)")
    pairs = []
    for i in range(10):
        try:
            pairs.append(cast_addr(addr, "pairs(uint256)(address)", i))
        except subprocess.CalledProcessError:
            break
    d = {
        "address": addr,
        "owner": cast_addr(addr, "owner()(address)"),
        "plsBalance": str(cast_bal(addr)),
        "selfTokenBalance": str(cast_int(addr, "balanceOf(address)(uint256)", addr)),
        "totalSupply": str(cast_int(addr, "totalSupply()(uint256)")),
        "circulatingSupply": str(cast_int(addr, "getCirculatingSupply()(uint256)")),
        "swapEnabled": cast_bool(addr, "swapEnabled()(bool)"),
        "swapThreshold": str(cast_int(addr, "swapThreshold()(uint256)")),
        "totalBuyFee": cast_int(addr, "totalBuyFee()(uint256)"),
        "totalSellFee": cast_int(addr, "totalSellFee()(uint256)"),
        "feesOnNormalTransfers": cast_bool(addr, "feesOnNormalTransfers()(bool)"),
        "pair": pair,
        "pairs": pairs,
        "pairReserves": cast_call(pair, "getReserves()(uint112,uint112,uint32)"),
        "pairToken0": cast_addr(pair, "token0()(address)"),
        "distributor": {
            "address": dist,
            "plsBalance": str(cast_bal(dist)),
            "plsxBalance": str(cast_int(PLSX, "balanceOf(address)(uint256)", dist)),
            "totalShares": str(cast_int(dist, "totalShares()(uint256)")),
            "dividendsPerShare": str(cast_int(dist, "dividendsPerShare()(uint256)")),
            "totalDividends": str(cast_int(dist, "totalDividends()(uint256)")),
            "totalDistributed": str(cast_int(dist, "totalDistributed()(uint256)")),
            "shareholderCount": cast_int(dist, "getShareholderCount()(uint256)"),
            "minPeriod": cast_int(dist, "minPeriod()(uint256)"),
            "minDistribution": str(cast_int(dist, "minDistribution()(uint256)")),
        }
    }
    if is_opus:
        d["opusBurnFee"] = cast_int(addr, "opusBurnFee()(uint256)")
        d["plsReflectionFee"] = cast_int(addr, "plsReflectionFee()(uint256)")
        d["totalOpusBurned"] = str(cast_int(addr, "totalOpusBurned()(uint256)"))
    else:
        d["plsxReflectionFee"] = cast_int(addr, "plsxReflectionFee()(uint256)")
    state[name] = d

# SMAUG
smaug_pair = cast_addr(SMAUG, "pair()(address)")
state["SMAUG"] = {
    "address": SMAUG,
    "owner": cast_addr(SMAUG, "owner()(address)"),
    "vaultWallet": cast_addr(SMAUG, "vaultWallet()(address)"),
    "plsBalance": str(cast_bal(SMAUG)),
    "selfTokenBalance": str(cast_int(SMAUG, "balanceOf(address)(uint256)", SMAUG)),
    "deadBalance": str(cast_int(SMAUG, "balanceOf(address)(uint256)", DEAD)),
    "totalSupply": str(cast_int(SMAUG, "totalSupply()(uint256)")),
    "circulatingSupply": str(cast_int(SMAUG, "getCirculatingSupply()(uint256)")),
    "swapThresholdPercent": cast_int(SMAUG, "swapThresholdPercent()(uint256)"),
    "currentSwapThreshold": str(cast_int(SMAUG, "getCurrentSwapThreshold()(uint256)")),
    "pair": smaug_pair,
    "pairReserves": cast_call(smaug_pair, "getReserves()(uint112,uint112,uint32)"),
    "pairToken0": cast_addr(smaug_pair, "token0()(address)"),
}

# STAKING
state["SmaugStaking"] = {
    "address": STAKING,
    "owner": cast_addr(STAKING, "owner()(address)"),
    "penaltyRecipient": cast_addr(STAKING, "penaltyRecipient()(address)"),
    "plsBalance": str(cast_bal(STAKING)),
    "smaugBalance": str(cast_int(SMAUG, "balanceOf(address)(uint256)", STAKING)),
    "minStakeAmount": str(cast_int(STAKING, "minStakeAmount()(uint256)")),
    "minBurnThreshold": str(cast_int(STAKING, "minBurnThreshold()(uint256)")),
    "totalStaked": str(cast_int(STAKING, "totalStaked()(uint256)")),
    "totalWeightedStake": str(cast_int(STAKING, "totalWeightedStake()(uint256)")),
    "stakeCount": cast_int(STAKING, "stakeCount()(uint256)"),
    "totalStakers": cast_int(STAKING, "totalStakers()(uint256)"),
    "smaugBurnReserve": str(cast_int(STAKING, "smaugBurnReserve()(uint256)")),
    "plsTotalPending": str(cast_int(STAKING, "plsTotalPending()(uint256)")),
    "plsTotalDistributed": str(cast_int(STAKING, "plsTotalDistributed()(uint256)")),
    "plsUndistributed": str(cast_int(STAKING, "plsUndistributed()(uint256)")),
    "smaugTotalPending": str(cast_int(STAKING, "smaugTotalPending()(uint256)")),
    "smaugTotalDistributed": str(cast_int(STAKING, "smaugTotalDistributed()(uint256)")),
    "smaugUndistributed": str(cast_int(STAKING, "smaugUndistributed()(uint256)")),
    "totalReflectionPrincipal": str(cast_int(STAKING, "totalReflectionPrincipal()(uint256)")),
    "totalSmaugReflectionPending": str(cast_int(STAKING, "totalSmaugReflectionPending()(uint256)")),
    "durations": [cast_int(STAKING, "DURATIONS(uint256)(uint256)", i) for i in range(5)],
    "rebates": [cast_int(STAKING, "REBATES(uint256)(uint256)", i) for i in range(5)],
}

# PROBABILITY SHOP
ps_mcount = cast_int(PSHOP, "marketCount()(uint256)")
ps_markets = []
# Market struct fields: question, resolutionCriteria, source, category, creator, bettingDeadline, resolutionDeadline, yesPool, noPool, seedLiquidity, totalYesShares, totalNoShares, remainingMarketBalance, resolved, outcome, voided, resolvedAt, proposalId, proposer, proposedOutcome, proposalTime, proposalBond, proposalActive, disputed
for mid in range(ps_mcount):
    raw = cast_call(PSHOP, "markets(uint256)(string,string,string,uint8,address,uint256,uint256,bool,bool,bool,uint256,uint256,uint256,uint256,uint256,uint256,uint256,uint256,address,bool,uint256,uint256,bool,bool,uint256,bool,uint256,uint256,uint256,uint256,uint256,bool)", mid)
    lines = [l.strip() for l in raw.splitlines()]
    ps_markets.append({
        "marketId": mid,
        "question": lines[0],
        "bettingDeadline": int(lines[5].split()[0]),
        "resolutionDeadline": int(lines[6].split()[0]),
        "resolved": lines[7].lower() == "true",
        "outcome": lines[8].lower() == "true",
        "voided": lines[9].lower() == "true",
        "resolvedAt": int(lines[10].split()[0]),
        "yesPool": str(int(lines[11].split()[0])),
        "noPool": str(int(lines[12].split()[0])),
        "seedLiquidity": str(int(lines[13].split()[0])),
        "totalYesShares": str(int(lines[14].split()[0])),
        "totalNoShares": str(int(lines[15].split()[0])),
        "totalVolume": str(int(lines[16].split()[0])),
        "proposer": lines[18],
        "proposedOutcome": lines[19].lower() == "true",
        "proposalTime": int(lines[20].split()[0]),
        "proposalBond": str(int(lines[21].split()[0])),
        "proposalActive": lines[22].lower() == "true",
        "disputed": lines[23].lower() == "true",
        "proposalId": int(lines[24].split()[0]),
        "totalNetCollateral": str(int(lines[26].split()[0])),
        "settlementPool": str(int(lines[27].split()[0])),
        "remainingSettlementPool": str(int(lines[28].split()[0])),
        "remainingMarketBalance": str(int(lines[29].split()[0])),
    })

ps_bal = cast_bal(PSHOP)
ps_pool = cast_int(PSHOP, "totalPoolLiabilities()(uint256)")
ps_bond = cast_int(PSHOP, "totalBondLiabilities()(uint256)")
ps_active_bond = cast_int(PSHOP, "totalActiveProposalBonds()(uint256)")
ps_fees = cast_int(PSHOP, "totalProtocolFees()(uint256)")
# check totalReferralLiabilities if getter exists
try:
    ps_ref = cast_int(PSHOP, "totalReferralLiabilities()(uint256)")
except subprocess.CalledProcessError:
    ps_ref = None

state["ProbabilityShop"] = {
    "address": PSHOP,
    "owner": cast_addr(PSHOP, "owner()(address)"),
    "resolver": cast_addr(PSHOP, "resolver()(address)"),
    "devRecipient": cast_addr(PSHOP, "devRecipient()(address)"),
    "stakingRecipient": cast_addr(PSHOP, "stakingRecipient()(address)"),
    "plsBalance": str(ps_bal),
    "totalPoolLiabilities": str(ps_pool),
    "totalBondLiabilities": str(ps_bond),
    "totalActiveProposalBonds": str(ps_active_bond),
    "totalProtocolFees": str(ps_fees),
    "totalReferralLiabilities": str(ps_ref) if ps_ref is not None else None,
    "surplusOverPoolAndBond": str(ps_bal - ps_pool - ps_bond),
    "bondFloor": str(cast_int(PSHOP, "bondFloor()(uint256)")),
    "minimumBet": str(cast_int(PSHOP, "minimumBet()(uint256)")),
    "marketCount": ps_mcount,
    "resolvedMarketCount": cast_int(PSHOP, "resolvedMarketCount()(uint256)"),
    "cumulativeVolume": str(cast_int(PSHOP, "cumulativeVolume()(uint256)")),
    "totalTrades": cast_int(PSHOP, "totalTrades()(uint256)"),
    "markets": ps_markets,
}

# WAGER MARKET
wm_wcount = cast_int(WAGER, "wagerCount()(uint256)")
wm_arbs = []
for i in range(5):
    try:
        wm_arbs.append(cast_addr(WAGER, "arbitratorList(uint256)(address)", i))
    except subprocess.CalledProcessError:
        break

wm_wagers = []
for wid in range(wm_wcount):
    raw = cast_call(WAGER, "wagers(uint256)(uint8,address,address,uint256,uint256,uint256,uint256,string,uint256,uint256,uint256,uint8,address,address,address,uint256,uint256,uint256)", wid)
    lines = [l.strip() for l in raw.splitlines()]
    wm_wagers.append({
        "wagerId": wid,
        "category": int(lines[0].split()[0]),
        "creator": lines[1],
        "challenger": lines[2],
        "creatorStake": str(int(lines[3].split()[0])),
        "challengerStake": str(int(lines[4].split()[0])),
        "creatorVoteDeposit": str(int(lines[5].split()[0])),
        "challengerVoteDeposit": str(int(lines[6].split()[0])),
        "eventDate": int(lines[8].split()[0]),
        "depositDeadline": int(lines[9].split()[0]),
        "votingDeadline": int(lines[10].split()[0]),
        "status": int(lines[11].split()[0]),
        "winner": lines[14],
    })

state["WagerMarket"] = {
    "address": WAGER,
    "owner": cast_addr(WAGER, "owner()(address)"),
    "devRecipient": cast_addr(WAGER, "devRecipient()(address)"),
    "stakingRecipient": cast_addr(WAGER, "stakingRecipient()(address)"),
    "plsBalance": str(cast_bal(WAGER)),
    "publicWagering": cast_bool(WAGER, "publicWagering()(bool)"),
    "wagerCount": wm_wcount,
    "openWagers": cast_call(WAGER, "getOpenWagers()(uint256[])"),
    "activeArbitrations": cast_int(WAGER, "activeArbitrations()(uint256)"),
    "arbitratorList": wm_arbs,
    "totalVolume": str(cast_int(WAGER, "totalVolume()(uint256)")),
    "totalResolved": cast_int(WAGER, "totalResolved()(uint256)"),
    "totalVoided": cast_int(WAGER, "totalVoided()(uint256)"),
    "totalFeeAccrued": str(cast_int(WAGER, "totalFeeAccrued()(uint256)")),
    "totalProtocolFees": str(cast_int(WAGER, "totalProtocolFees()(uint256)")),
    "totalStakerFees": str(cast_int(WAGER, "totalStakerFees()(uint256)")),
    "totalReferralLiabilities": str(cast_int(WAGER, "totalReferralLiabilities()(uint256)")),
    "wagers": wm_wagers,
}

with open(f"evidence/state_{PIN}.json", "w") as f:
    json.dump(state, f, indent=2)

# Write Markdown summary
with open("evidence/state_summary.md", "w") as f:
    f.write(f"# Live State Snapshot (PulseChain Mainnet, Block `{PIN}`)\n\n")
    f.write("## Balances & Core Parameters\n\n")
    f.write(f"- **OPUS** (`{OPUS}`): {fmt(int(state['OPUS']['plsBalance']))} PLS | Self-token bal: {fmt(int(state['OPUS']['selfTokenBalance']))} OPUS | SwapThreshold: {fmt(int(state['OPUS']['swapThreshold']))} | Distributor PLS: {fmt(int(state['OPUS']['distributor']['plsBalance']))} | Shareholders: {state['OPUS']['distributor']['shareholderCount']}\n")
    f.write(f"- **CODA** (`{CODA}`): {fmt(int(state['CODA']['plsBalance']))} PLS | Self-token bal: {fmt(int(state['CODA']['selfTokenBalance']))} CODA | SwapThreshold: {fmt(int(state['CODA']['swapThreshold']))} | Distributor PLSX: {fmt(int(state['CODA']['distributor']['plsxBalance']))} | Shareholders: {state['CODA']['distributor']['shareholderCount']}\n")
    f.write(f"- **SMAUG** (`{SMAUG}`): {fmt(int(state['SMAUG']['plsBalance']))} PLS | Self-token bal: {fmt(int(state['SMAUG']['selfTokenBalance']))} SMAUG | SwapThreshold: {fmt(int(state['SMAUG']['currentSwapThreshold']))} | Burned (`0x...369`): {fmt(int(state['SMAUG']['deadBalance']))} | Circulating: {fmt(int(state['SMAUG']['circulatingSupply']))}\n")
    f.write(f"- **SmaugStaking** (`{STAKING}`): {fmt(int(state['SmaugStaking']['plsBalance']))} PLS | SMAUG bal: {fmt(int(state['SmaugStaking']['smaugBalance']))} | TotalStaked: {fmt(int(state['SmaugStaking']['totalStaked']))} | TotalWeighted: {fmt(int(state['SmaugStaking']['totalWeightedStake']))} | MinStake: {fmt(int(state['SmaugStaking']['minStakeAmount']))}\n")
    f.write(f"- **ProbabilityShop** (`{PSHOP}`): {fmt(int(state['ProbabilityShop']['plsBalance']))} PLS | PoolLiab: {fmt(int(state['ProbabilityShop']['totalPoolLiabilities']))} | BondLiab: {fmt(int(state['ProbabilityShop']['totalBondLiabilities']))} | Surplus over Pool+Bond: {fmt(int(state['ProbabilityShop']['surplusOverPoolAndBond']))} PLS | Markets: {ps_mcount}\n")
    f.write(f"- **WagerMarket** (`{WAGER}`): {fmt(int(state['WagerMarket']['plsBalance']))} PLS | Wagers: {wm_wcount} | ActiveArbitrations: {state['WagerMarket']['activeArbitrations']} | PublicWagering: {state['WagerMarket']['publicWagering']} | ReferralLiab: {fmt(int(state['WagerMarket']['totalReferralLiabilities']))} PLS\n")

print(f"Wrote evidence/state_{PIN}.json and evidence/state_summary.md")
PYEOF
