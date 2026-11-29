# DegenScope V2 - Production Deployment Manual

## Table of Contents

1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Domain & DNS Configuration](#domain--dns-configuration)
4. [Server Access & Initial Setup](#server-access--initial-setup)
5. [GitHub SSH Authentication](#github-ssh-authentication)
6. [Service User Setup](#service-user-setup)
7. [Directory Structure](#directory-structure)
8. [Code Deployment](#code-deployment)
9. [Production `.env` via Heredoc](#production-env-via-heredoc)
10. [Cloudflare WARP Sidecar (Contabo ScopeDex)](#cloudflare-warp-sidecar-contabo-scopedex)
11. [Verification and Monitoring](#verification-and-monitoring)
12. [Maintenance](#maintenance)
13. [Troubleshooting](#troubleshooting)

## Introduction

This manual documents production deployment of DegenScope V2 on Contabo VPS using:

- Service user: `degenscope`
- Root path: `/var/www/degenscope`
- Runtime: `degenscope-api.service` + `degenscope-pons.service` + `degenscope-warp.service` (WARP SOCKS sidecar)
- Deploy: `sudo ./scripts/deploy_production.sh` installs WARP, patches `.env`, and verifies ScopeDex transport
- Public endpoint: `https://scope.twitgram.xyz`
- Internal API bind: `127.0.0.1:8002`

Unlike Twitter-Fetcher, DegenScope V2 API runs as one monolithic process (`degenscope --serve`); the Pons sniper lane runs as a separate isolated process (`degenscope-pons.service`). Neither uses Supervisor for this deployment.

### Shared-server resource budget (Contabo)

DegenScope shares the Contabo VPS with TwitGram and Twitter-Fetcher. Systemd units mirror the reference stack's `StartLimitBurst=5` / `StartLimitInterval=120s` and cap memory so runaway processes return RAM to colocated services:

| Unit | MemoryMax | Notes |
| --- | --- | --- |
| `degenscope-api.service` | 3G | ScopeDex / enrichment / intelligence monolith |
| `degenscope-pons.service` | 1G | Isolated Pons lane (3 WSS + trader); lighter than API |

Both units also set `LimitNOFILE=65535` and `LimitNPROC=65535`. Tune after soak if OOM or headroom evidence warrants adjustment.

**Portable checkout paths:** application config defaults and tracked data files are
**repo-relative** (for example `config/config.yaml`,
`config/intelligence/author_dossiers_sanitized.json`). They resolve against the
process working directory (`WorkingDirectory=/var/www/degenscope` on Contabo).
Do not place `/home/<developer>/...` absolutes into `src/`, tracked `config/`, or
JSON provenance — see `AGENTS.md` § Portable paths.

## Prerequisites

Ensure you have:

- Root SSH access to Contabo VPS
- Repository access for DegenScope_V2
- Domain control for `twitgram.xyz`
- Production secrets prepared for `.env`

## Domain & DNS Configuration

Create an A record in Namecheap (or your DNS provider):

| Type | Host    | Value            | TTL   |
| :--- | :------ | :--------------- | :---- |
| A    | `scope` | `YOUR_SERVER_IP` | 5 min |

After propagation, verify:

```bash
dig +short scope.twitgram.xyz
```

## Server Setup

### 1) Connect and update server

```bash
ssh root@YOUR_SERVER_IP
apt update && apt upgrade -y
```

### 2) Install system dependencies

```bash
apt install -y git curl wget nginx logrotate redis-server certbot python3-certbot-nginx
apt install -y python3 python3-pip python3-venv build-essential
```

### 3) Install Poetry

```bash
curl -sSL https://install.python-poetry.org | python3 -
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### 4) Create service user and application directory

```bash
# Create dedicated service user
useradd -m -s /bin/bash degenscope

# Create base directory
mkdir -p /var/www/degenscope
chown -R degenscope:degenscope /var/www/degenscope
```

## GitHub SSH Authentication

To enable `git pull` without password prompts, set up SSH key authentication for the `degenscope` user by reusing existing production keys.

### 1) Setup SSH Directory

```bash
sudo -u degenscope mkdir -p /home/degenscope/.ssh
```

### 2) Reuse Existing ed25519 Keys

The server uses `id_ed25519` keys located in `/root/.ssh/` or `/home/twitter-fetcher/.ssh/`.

```bash
# Copy from root
cp /root/.ssh/id_ed25519 /home/degenscope/.ssh/id_ed25519
cp /root/.ssh/id_ed25519.pub /home/degenscope/.ssh/id_ed25519.pub
cp /root/.ssh/known_hosts /home/degenscope/.ssh/known_hosts
```

### 3) Configure SSH for degenscope

```bash
cat > /home/degenscope/.ssh/config << 'EOF'
Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
EOF

# Set owner and strict permissions
chown -R degenscope:degenscope /home/degenscope/.ssh
chmod 700 /home/degenscope/.ssh
chmod 600 /home/degenscope/.ssh/id_ed25519
chmod 644 /home/degenscope/.ssh/id_ed25519.pub
chmod 600 /home/degenscope/.ssh/config
```

### 4) Test Connection

```bash
sudo -u degenscope ssh -T git@github.com
# Expected: "Hi 0x00SAM! You've successfully authenticated..."
```

## Code Deployment

### 1) Clone repository as service user

Ensure you use the **SSH URL** to leverage the keys configured above.

```bash
sudo -u degenscope git clone git@github.com:0x00SAM/DegenScope-V2-Production.git /var/www/degenscope
```

### 2) Prepare environment file

Prefer the [heredoc workflow](#production-env-via-heredoc) for first-time setup and webhook
URL updates. For manual edits:

```bash
cd /var/www/degenscope
cp .env.production.example .env
nano .env
```

Mandatory checks in `.env`:

- `WEBHOOK_BASE_URL=https://scope.twitgram.xyz`
- `TWITTER_WEBHOOK_BASE_URL=https://scope.twitgram.xyz`
- `TELEGRAM_WEBHOOK_URL=https://scope.twitgram.xyz/webhook/telegram`
- `REDIS_URL=redis://localhost:6379/2`
- Contabo production: `SCOPEDEX_PROXY_URL=socks5://127.0.0.1:40000` (uniform WARP on all internal lanes)

## Production `.env` via Heredoc

Use a quoted heredoc delimiter (`<<'EOF'`) so the shell does not expand `$variables`
inside the file. Run on the VPS as **root** (then fix ownership) or as **`degenscope`**.

### Safety checklist (every time)

1. **Back up** the current file before overwriting.
2. Replace every `YOUR_*` placeholder with real production values — never commit `.env`.
3. Set ownership and permissions after write (`degenscope:degenscope`, mode `600`).
4. Restart the service and re-run Telegram webhook setup when webhook URLs change.

```bash
cd /var/www/degenscope
sudo cp -a .env ".env.bak.$(date -u +%Y%m%dT%H%M%SZ)" 2>/dev/null || true
```

### A) Full production `.env` template (first deploy)

Copy this block to the server, replace placeholders, then paste into SSH:

```bash
cd /var/www/degenscope
cat > .env <<'EOF'

EOF

sudo chown degenscope:degenscope .env
sudo chmod 600 .env
```

Generate `SECRET_KEY` locally if needed:

```bash
openssl rand -base64 32
```

### B) Webhook-only update (after ngrok → production cutover)

When only public URLs change, patch the three webhook lines without touching secrets:

```bash
cd /var/www/degenscope
PROD_BASE="https://scope.twitgram.xyz"

sudo cp -a .env ".env.bak.$(date -u +%Y%m%dT%H%M%SZ)"

python3 << PYEOF
from pathlib import Path
import re

env_path = Path(".env")
text = env_path.read_text()
base = "${PROD_BASE}"
replacements = {
    "WEBHOOK_BASE_URL": base,
    "TWITTER_WEBHOOK_BASE_URL": base,
    "TELEGRAM_WEBHOOK_URL": f"{base}/webhook/telegram",
}
for key, val in replacements.items():
    pattern = rf"^{key}=.*$"
    replacement = f'{key}="{val}"'
    if re.search(pattern, text, flags=re.M):
        text = re.sub(pattern, replacement, text, count=1, flags=re.M)
    else:
        text += f"\n{replacement}\n"
env_path.write_text(text)
print("Updated webhook URLs to", base)
PYEOF

sudo chown degenscope:degenscope .env
sudo chmod 600 .env
```

Or with pure shell heredoc (overwrite only if you maintain a small webhook snippet file):

```bash
cd /var/www/degenscope
PROD_BASE="https://scope.twitgram.xyz"

# Append/replace via grep -v then cat (simple but reorders keys)
grep -Ev '^(WEBHOOK_BASE_URL|TWITTER_WEBHOOK_BASE_URL|TELEGRAM_WEBHOOK_URL)=' .env > .env.tmp
cat >> .env.tmp <<EOF
WEBHOOK_BASE_URL=${PROD_BASE}
TWITTER_WEBHOOK_BASE_URL=${PROD_BASE}
TELEGRAM_WEBHOOK_URL=${PROD_BASE}/webhook/telegram
EOF
mv .env.tmp .env
chown degenscope:degenscope .env
chmod 600 .env
```

Note: the shell heredoc variant above **without** quotes on `EOF` expands `${PROD_BASE}` in
the shell — intentional for URL-only updates. Use `<<'EOF'` when the file must contain
literal `$` characters (for example `${WEBHOOK_BASE_URL}` interpolation in values).

### C) Apply changes and verify

After any `.env` change:

```bash
cd /var/www/degenscope

# Non-secret sanity checks
grep -E '^(WEBHOOK_BASE_URL|REDIS_URL|ENVIRONMENT)=' .env

# Redeploy / restart
sudo ./scripts/deploy_production.sh

# Or restart only when secrets did not change and deps are already installed:
# sudo systemctl restart degenscope-api

# Re-register Telegram webhook (required when URL changed)
sudo -u degenscope bash -c 'cd /var/www/degenscope && poetry run python scripts/setup_telegram_webhook.py'

# Health
curl -s http://127.0.0.1:8002/health
curl -sI https://scope.twitgram.xyz | head -5
```

### D) Roll back

```bash
cd /var/www/degenscope
ls -lt .env.bak.* | head -3
sudo cp -a .env.bak.YYYYMMDDTHHMMSSZ .env
sudo chown degenscope:degenscope .env
sudo chmod 600 .env
sudo systemctl restart degenscope-api
```

## Cloudflare WARP Sidecar (Contabo ScopeDex)

**Automated:** `sudo ./scripts/deploy_production.sh` installs the official
`cloudflare-warp` package, configures proxy mode on `socks5://127.0.0.1:40000`,
installs `degenscope-warp.service`, and verifies ScopeDex worker startup.
The proxy URL default lives in `config/config.yaml` — no `.env` patching at deploy time.

ScopeDex internal DexScreener transport (`dexscreener.com` browser prefetch,
`io.dexscreener.com` screener WebSocket, and pair-details) is blocked on Contabo
datacenter egress without a SOCKS proxy. Public `api.dexscreener.com` HTTP enrich
and boost/profile websockets remain **direct** — do not route them through WARP.

WARP provides **Cloudflare datacenter egress**, not residential identity rotation.

### What the deploy script does

1. Runs [`scripts/setup_warp_sidecar.sh`](../../scripts/setup_warp_sidecar.sh):
   - Adds Cloudflare apt repo and installs `cloudflare-warp` when absent
   - Enables `warp-svc`, registers consumer WARP, sets `mode proxy` / port `40000`
   - Verifies SOCKS listener on `127.0.0.1:40000`
2. Installs `config/systemd/degenscope-warp.service` and updates
   `degenscope-api.service` to `Requires=warp-svc` + `degenscope-warp`
3. Post-restart: fails deploy if `browser_transport_unavailable` appears or SOCKS is down

### Manual recovery (only if automated setup fails)

```bash
sudo /var/www/degenscope/scripts/setup_warp_sidecar.sh
sudo systemctl restart degenscope-warp degenscope-api
ss -lntp | grep 40000
sudo journalctl -u degenscope-api -n 200 --no-pager | \
  grep -E 'scopedex_proxy_configured|scopedex_browser_prefetch_complete|scopedex_worker_started|browser_transport_unavailable'
```

### Rollback

```bash
sudo systemctl stop degenscope-api
# Comment or remove SCOPEDEX_PROXY_URL in /var/www/degenscope/.env
sudo systemctl stop degenscope-warp
sudo systemctl disable degenscope-warp
sudo systemctl start degenscope-api
```

On non-Contabo egress where direct prefetch returns 200, use **development split
routing** instead of uniform WARP (residential prefetch fails through WARP).

### Development split routing (local / residential)

Copy `.env.development.example` or add to local `.env`:

```bash
SCOPEDEX_PREFETCH_PROXY_URL=
SCOPEDEX_IO_PROXY_URL=socks5://127.0.0.1:40000
# Leave SCOPEDEX_PROXY_URL unset when lane overrides are set
```

| Profile | Prefetch (`dexscreener.com`) | IO (`io.dexscreener.com`) |
| --- | --- | --- |
| Local dev (residential) | Direct | WARP `socks5://127.0.0.1:40000` |
| Contabo production | WARP (via `SCOPEDEX_PROXY_URL`) | WARP (via `SCOPEDEX_PROXY_URL`) |

`deploy_development.sh` prints resolved lane routing and warns when
`SCOPEDEX_IO_PROXY_URL` targets port `40000` but WARP SOCKS is not listening.
Start the sidecar with `sudo ./scripts/setup_warp_sidecar.sh` before local deploy.

Verify after startup:

```bash
grep -E 'scopedex_proxy_configured|scopedex_browser_prefetch_complete|scopedex_worker_started' logs/degenscope.log | tail -5
```

Expect `prefetch_proxy_enabled=false`, `io_proxy_enabled=true`, prefetch HTTP 200,
and `scopedex_worker_started` on residential dev with split routing.

### Launchpad filtering, Meteora gates, and Pump Attention exit (2026-07-08)

After deploy, confirm:

```bash
grep -E 'attention_exit_worker_started|scopedex_venue_gate_total|mint_suffix' logs/degenscope.log | tail -20
```

- Meteora pairs without launchpad proof should log `meteora_missing_launchpad_proof`
  or `blocked_dex_label` (not Young Launchpad primary alerts).
- Pump Attention entries show `Exit guidance (not automated)` in Telegram; automated
  exits use `PUMP_ATTENTION_EXIT_TP` / `PUMP_ATTENTION_EXIT_SL` headers when TP/SL
  triggers fire (`attention_exit_tp_fired` / `attention_exit_sl_fired` in logs).
- Catch-all launchpad preset no longer requires pair-details `launchpadIds`; suffix
  inference supplements `candidate_launchpad_ids` when enabled.

Rollback: see `03_discrepancy_log.md` §2026-07-08 Meteora venue gates.


## Server Configuration

### 1) Enable firewall (optional but recommended)

```bash
apt install -y ufw
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow http
ufw allow https
ufw enable
```

### 2) Issue SSL certificate

```bash
certbot --nginx -d scope.twitgram.xyz
certbot renew --dry-run
```

## DegenScope Deployment

### 1) Run production deployment script

```bash
cd /var/www/degenscope
chmod +x scripts/deploy_production.sh
sudo ./scripts/deploy_production.sh
```

The script performs:

- `git fetch` + `git reset --hard origin/main` as `degenscope` (mirrors remote; safe after force-push)
- `poetry install` as `degenscope`
- systemd/nginx/logrotate installation into `/etc/`
- `nginx -t` validation
- service restart and status report

### 2) Ensure data and logs permissions

```bash
sudo mkdir -p /var/www/degenscope/logs /var/www/degenscope/data
sudo chown -R degenscope:degenscope /var/www/degenscope/logs /var/www/degenscope/data
sudo chmod 750 /var/www/degenscope/logs
sudo chmod 700 /var/www/degenscope/data
```

## Verification and Monitoring

### Service health

```bash
sudo systemctl status degenscope-api --no-pager
sudo journalctl -u degenscope-api -f
```

### Nginx health

```bash
sudo nginx -t
sudo systemctl status nginx --no-pager
```

### Endpoint checks

```bash
curl -s http://127.0.0.1:8002/system/status
curl -I https://scope.twitgram.xyz
```

### Logrotate dry run

```bash
sudo logrotate -d /etc/logrotate.d/degenscope
```

### Service Management

| Action  | Command                               |
| :------ | :------------------------------------ |
| Start   | `sudo systemctl start degenscope-api` |
| Stop    | `sudo systemctl stop degenscope-api`  |
| Restart | `sudo systemctl restart degenscope-api` |
| Status  | `sudo systemctl status degenscope-api` |

### Update deployment

```bash
cd /var/www/degenscope
sudo ./scripts/deploy_production.sh
```

The script is non-destructive to SSL: if it detects `listen 443 ssl` in your active configuration, it will **not** overwrite it with the repository default.

### Certificate renewal

```bash
certbot renew --dry-run
```

## Troubleshooting SSL & Domain Conflicts

### Seeing "TwitGram" content on DegenScope URL
If `https://scope.twitgram.xyz` shows another app's info, it means Nginx is falling back to a default SSL host because the DegenScope SSL configuration is missing or invalid.
1. Run `sudo certbot --nginx -d scope.twitgram.xyz` to (re)issue the certificate.
2. Run `sudo grep -r "scope.twitgram.xyz" /etc/nginx/sites-enabled/` and ensure it ONLY appears in `degenscope.conf`.

### Telegram "SSL error" during setup
This is often transient. If the deployment script says "Telegram Webhook configured successfully" despite the error, it's likely working. Verify by sending `/start` to your bot.

## Troubleshooting

### `fatal: Need to specify how to reconcile divergent branches`

This happens when `origin/main` was force-pushed and the VPS checkout still has the old tip. Reset to remote, then redeploy:

```bash
cd /var/www/degenscope
sudo -u degenscope git fetch origin
sudo -u degenscope git reset --hard origin/main
sudo ./scripts/deploy_production.sh
```

Current `deploy_production.sh` does this automatically on each run.

### DegenScope service fails to start

```bash
sudo systemctl status degenscope-api --no-pager -l
sudo journalctl -u degenscope-api -n 100 --no-pager
```

### Nginx config error

```bash
sudo nginx -t
sudo ls -la /etc/nginx/sites-available/degenscope.conf
sudo ls -la /etc/nginx/sites-enabled/degenscope.conf
```

### Redis mismatch / collisions

```bash
grep '^REDIS_URL=' /var/www/degenscope/.env
```

Expected value:

`REDIS_URL=redis://localhost:6379/2`
