#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

RPC="${RPC_URL:-https://rpc.pulsechain.com}"
PIN="${PIN:-28182196}"

echo "Scanning Approval events up to block $PIN via JSON-RPC..."

python3 - "$PIN" "$RPC" <<'PYEOF'
import json, subprocess, sys, time, urllib.request

PIN = int(sys.argv[1])
PIN_HEX = hex(PIN)
RPC_URL = sys.argv[2]
TOPIC_APPROVAL = "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925"

OPUS = "0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a"
CODA = "0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28"
SMAUG = "0xf4754Aa585caBf38537A68660469A17E203D8632"
STAKING = "0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D"
PSHOP = "0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392"
WAGER = "0x6FaE169714ba3BE839332785291f798d627BCE8c"
PLSX = "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab"
WPLS = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"

req_id = 0

LOGS_RPC_URL = "https://pulsechain-rpc.publicnode.com"

def rpc(method, params, url=RPC_URL):
    global req_id
    req_id += 1
    body = json.dumps({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params})
    for attempt in range(5):
        raw = ""
        try:
            raw = subprocess.check_output(
                ["curl", "-sS", "--max-time", "45", "-X", "POST", "-H", "Content-Type: application/json", "-d", body, url],
                text=True
            )
            data = json.loads(raw)
            if "error" in data:
                raise RuntimeError(data["error"])
            return data["result"]
        except Exception as e:
            if attempt == 4:
                print(f"RPC failed ({method}): {e}; raw={raw[:120]!r}", file=sys.stderr)
                raise
            time.sleep(0.5 * (attempt + 1))

def rpc_batch(calls, url=RPC_URL):
    global req_id
    if not calls:
        return []
    payload = []
    for method, params in calls:
        req_id += 1
        payload.append({"jsonrpc": "2.0", "id": req_id, "method": method, "params": params})
    body = json.dumps(payload).encode()
    for attempt in range(5):
        raw = ""
        try:
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json", "User-Agent": "curl/8.0"})
            with urllib.request.urlopen(req, timeout=45) as resp:
                raw = resp.read().decode()
            data = json.loads(raw)
            if isinstance(data, dict) and "error" in data:
                raise RuntimeError(data["error"])
            data.sort(key=lambda x: x["id"])
            for d in data:
                if "error" in d:
                    raise RuntimeError(d["error"])
            return [d["result"] for d in data]
        except Exception as e:
            if attempt == 4:
                print(f"RPC batch failed: {e}; raw={raw[:120]!r}", file=sys.stderr)
                raise
            time.sleep(0.5 * (attempt + 1))

def eth_call(to, data):
    return rpc("eth_call", [{"to": to, "data": data}, PIN_HEX])

def pad32(addr):
    return "0x" + addr.lower().replace("0x", "").zfill(64)

opus_dist = "0x" + eth_call(OPUS, "0xbfe10928")[-40:]
coda_dist = "0x" + eth_call(CODA, "0xbfe10928")[-40:]
ps_resolver = "0x" + eth_call(PSHOP, "0x04f3bcec")[-40:]

adm_topic = subprocess.check_output(["cast", "sig-event", "AdminAdded(address)"], text=True).strip().lower()
ps_logs = rpc("eth_getLogs", [{"address": PSHOP, "fromBlock": hex(27276678), "toBlock": PIN_HEX, "topics": [adm_topic]}])
ps_admins = []
for lg in ps_logs:
    cand = "0x" + lg["topics"][1][-40:]
    res = eth_call(PSHOP, "0x24d7806c" + cand.lower().replace("0x", "").zfill(64))
    if int(res, 16) == 1 and cand.lower() not in [a.lower() for a in ps_admins]:
        ps_admins.append(cand)

privileged_spenders = [
    ("Owner_OPUS_CODA", "0x6b03b895f0CF0f109e701204Aa89346E295075a3"),
    ("Owner_SMAUG_PS_WM_STK", "0x4B91FD8Acd49163Cf9Ecd68962c72415Dc6eca92"),
    ("Arbitrator_2", "0xa0E34a5b47Eb051179b9B98ff9E32153394071aE"),
    ("Arbitrator_3", "0xB7B4a555eEb5A2ffcBc130B718884e885C0C3C21"),
]
if ps_resolver.lower() not in [s[1].lower() for s in privileged_spenders]:
    privileged_spenders.append(("PS_Resolver", ps_resolver))
for idx, adm in enumerate(ps_admins):
    if adm.lower() not in [s[1].lower() for s in privileged_spenders]:
        privileged_spenders.append((f"PS_Admin_{idx}", adm))

protocol_spenders = [
    ("OPUS", OPUS),
    ("OPUS_Distributor", opus_dist),
    ("CODA", CODA),
    ("CODA_Distributor", coda_dist),
    ("SMAUG", SMAUG),
    ("SmaugStaking", STAKING),
    ("ProbabilityShop", PSHOP),
    ("WagerMarket", WAGER),
]

all_spenders = [(l, a, "privileged") for l, a in privileged_spenders] + [(l, a, "protocol") for l, a in protocol_spenders]
spender_by_topic = {pad32(a): (l, a, k) for l, a, k in all_spenders}
all_spender_topics = list(spender_by_topic.keys())

tokens = [
    ("OPUS", OPUS, 26584534),
    ("CODA", CODA, 26674993),
    ("SMAUG", SMAUG, 25770869),
    ("PLSX", PLSX, 25000000),
    ("WPLS", WPLS, 25000000),
]

def get_token_logs(t_addr, from_blk, to_blk):
    from concurrent.futures import ThreadPoolExecutor
    chunks = []
    step = 49999
    cur = from_blk
    while cur <= to_blk:
        end = min(cur + step - 1, to_blk)
        chunks.append((cur, end))
        cur = end + 1

    def fetch_chunk(pair):
        c_start, c_end = pair
        return rpc("eth_getLogs", [{"address": t_addr, "fromBlock": hex(c_start), "toBlock": hex(c_end), "topics": [TOPIC_APPROVAL, None, all_spender_topics]}], url=LOGS_RPC_URL)

    logs = []
    with ThreadPoolExecutor(max_workers=4) as ex:
        for res in ex.map(fetch_chunk, chunks):
            logs.extend(res)
    return logs

results = []
privileged_nonzero = []

for t_name, t_addr, deploy_blk in tokens:
    t_logs = get_token_logs(t_addr, deploy_blk, PIN)
    print(f"  {t_name}: {len(t_logs)} matching Approval logs", flush=True)
    by_spender = {}
    for lg in t_logs:
        sp_top = lg["topics"][2].lower()
        by_spender.setdefault(sp_top, []).append(lg)

    for sp_top, logs in by_spender.items():
        s_label, s_addr, s_kind = spender_by_topic[sp_top]
        owners = sorted(set("0x" + lg["topics"][1][-40:].lower() for lg in logs))
        live_nonzero = 0
        unlimited_cnt = 0
        total_exposure = 0
        holder_details = []
        s_pad = s_addr.lower().replace("0x", "").zfill(64)
        for i in range(0, len(owners), 10):
            chunk = owners[i:i+10]
            calls = []
            for ow in chunk:
                ow_pad = ow.replace("0x", "").zfill(64)
                calls.append(("eth_call", [{"to": t_addr, "data": "0xdd62ed3e" + ow_pad + s_pad}, PIN_HEX]))
                calls.append(("eth_call", [{"to": t_addr, "data": "0x70a08231" + ow_pad}, PIN_HEX]))
            res = rpc_batch(calls)
            for j, ow in enumerate(chunk):
                allow = int(res[2*j], 16)
                bal = int(res[2*j+1], 16)
                if allow > 0:
                    exp = min(allow, bal)
                    live_nonzero += 1
                    is_unlim = allow >= 2**255
                    if is_unlim:
                        unlimited_cnt += 1
                    total_exposure += exp
                    holder_details.append({
                        "owner": ow,
                        "allowance": str(allow),
                        "balance": str(bal),
                        "exposure": str(exp),
                        "unlimited": is_unlim,
                    })
                    if s_kind == "privileged" and ow != s_addr.lower():
                        privileged_nonzero.append((t_name, s_label, s_addr, ow, allow, bal, exp))
        results.append({
            "token": t_name,
            "tokenAddress": t_addr,
            "spenderLabel": s_label,
            "spenderAddress": s_addr,
            "spenderKind": s_kind,
            "approvalEvents": len(logs),
            "distinctOwners": len(owners),
            "liveNonZeroAllowances": live_nonzero,
            "unlimitedAllowances": unlimited_cnt,
            "totalExposureWei": str(total_exposure),
            "holders": holder_details,
        })

out_json = {
    "block": PIN,
    "psAdmins": ps_admins,
    "psResolver": ps_resolver,
    "privilegedNonZeroThirdPartyCount": len(privileged_nonzero),
    "rows": results,
}
with open(f"evidence/approvals_{PIN}.json", "w") as f:
    json.dump(out_json, f, indent=2)

with open("evidence/approvals_summary.md", "w") as f:
    f.write(f"# Approval & Allowance Exposure Summary (Block `{PIN}`)\n\n")
    f.write(f"Privileged third-party live non-zero allowances found: **{len(privileged_nonzero)}**\n\n")
    f.write("| Token | Spender | Kind | Events | Distinct Owners | Live Non-Zero | Unlimited | Total Exposure (tokens) |\n")
    f.write("|---|---|---|---:|---:|---:|---:|---:|\n")
    for r in results:
        exp_fmt = f"{int(r['totalExposureWei']) / 1e18:,.2f}"
        f.write(f"| {r['token']} | {r['spenderLabel']} (`{r['spenderAddress'][:8]}…`) | {r['spenderKind']} | {r['approvalEvents']} | {r['distinctOwners']} | {r['liveNonZeroAllowances']} | {r['unlimitedAllowances']} | {exp_fmt} |\n")
    if privileged_nonzero:
        f.write("\n## Privileged Spender Non-Zero Allowances\n\n")
        for item in privileged_nonzero:
            f.write(f"- {item[0]} | {item[1]} (`{item[2]}`) | owner `{item[3]}` | exposure: {item[6]/1e18:,.4f}\n")

print(f"Done. Rows with events: {len(results)}, privileged third-party non-zero: {len(privileged_nonzero)}")
PYEOF
