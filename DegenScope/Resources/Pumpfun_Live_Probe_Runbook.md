# Pump.fun Live Probe Runbook

This runbook records the practical auth and live-stream acquisition flow used for the Pump.fun spike.

## What we verified

- The login/session token used by Pump.fun is the `auth_token` JWT cookie.
- `https://frontend-api-v3.pump.fun/coins/currently-live` is the current live discovery surface.
- `https://frontend-api-v3.pump.fun/coins/{mint}` is the verified live mint surface, and `https://advanced-api-v2.pump.fun/coins/metadata/{mint}` is the verified metadata companion.
- Creator profile and launch-history surfaces are also first-party and live: `https://frontend-api-v3.pump.fun/users/{id}`, `https://frontend-api-v3.pump.fun/following/followers/{id}`, `https://frontend-api-v3.pump.fun/following/{userId}`, and `https://frontend-api-v3.pump.fun/coins-v2/user-created-coins/{userId}`.
- The discovery payload exposes live stream fields directly: `is_currently_live`, `playlist_status`, `playlist_url`, `playlist_url_low`, `playlist_url_high`, `num_participants`, and `livestream_title`.
- The creator profile payload exposes `username`, `x_username`, `x_id`, `followers`, `following`, `likes_received`, `mentions_received`, and `profile_image`; the launch-history payload exposes `count`, `coins`, and per-token snapshots that can be ranked by live `ath_market_cap` and `market_cap` values.
- The mint payload also carries bonding-curve reserve context (`virtual_sol_reserves`, `real_sol_reserves`, `virtual_token_reserves`, `real_token_reserves`, `bonding_curve`, `associated_bonding_curve`, and `market_cap_quote`), and the metadata companion adds the higher-level graduation view (`progress`, `current_market_price`, and `graduation_date`).
- The direct `playlist_url*` values under `clips.pump.fun` return a live m3u8 and the media sequence advances on repeated fetches.
- The capture-named `/live` and `/livestream*` route guesses returned 404 in the bounded live probe, so they should be treated as stale until a live remap is found. The older `coins/user-created-coins` wording is also stale in the live path we probed; use `coins-v2/user-created-coins` for creator launch history.

## Acquisition flow

1. Log into `pump.fun` in the browser with an operator account.
2. Open DevTools and confirm the `POST /auth/login` response sets `auth_token=<JWT>`.
3. Copy the JWT value only, not the cookie attributes.
4. Place it in `.env` as `PUMPFUN_SPIKE_AUTH_TOKEN`.
5. Set `PUMPFUN_SPIKE_BASE_URL=https://frontend-api-v3.pump.fun` in the same `.env`.
6. Run the bounded probe:

```bash
set -a
source .env
set +a
poetry run python playground/tests/test_pumpfun_platform_contract_spike.py --mode live_authorized_bounded
```

## Practical checks

- Confirm `GET /coins/currently-live` returns `200`.
- Confirm `GET /coins/{mint}` returns `200` for the current mint and use it as the live mint payload.
- Confirm `GET /coins/metadata/{mint}` on `advanced-api-v2.pump.fun` returns `200` for the same mint if you need metadata enrichment.
- Confirm `GET /users/{id}` returns `200` for the creator wallet from the current mint and use it as the creator profile payload.
- Confirm `GET /following/followers/{id}` and `GET /following/{userId}` return `200` for the creator wallet if you need follower/following lists.
- Confirm `GET /coins-v2/user-created-coins/{userId}` returns `200` for the creator wallet and use it as the launch-history payload.
- Inspect the first live item for `playlist_url*`, `num_participants`, and `livestream_title`.
- Inspect the creator profile for `username`, `x_username`, `followers`, and `following`, then rank the creator launch list by `ath_market_cap` and `market_cap` snapshots to build the top-three launch summaries.
- Fetch the `playlist_url` twice about two seconds apart and confirm `#EXT-X-MEDIA-SEQUENCE` advances.
- Use the playlist URL as the stream-consumption surface until a live replacement for the capture-named routes is confirmed.

## Important details

- `auth_token` is the useful session credential; Cloudflare cookies are not the Pump auth token.
- Keep the JWT in `.env` only. Do not commit it to the repo.
- The live surface is enrichment data, not the direct-chain source of truth.
- The creator profile route is a snapshot, not a social-graph oracle. If `followers` or `following` comes back as a list instead of a count, treat `len(...)` as the metric and keep the raw preview separate.
- The launch-history route exposes first-party `complete` and `is_currently_live` flags; treat `complete=false` as the bonding curve still being open and `complete=true` as bonding-curve completion/graduation, rather than claiming explicit bonded/migrated fields that are not present.
- Use `progress` and reserve state to reason about how close a mint is to graduation; the boolean `complete` is the end-state flag, not the only useful bonding-curve signal.
- `market_cap` and `ath_market_cap` are live snapshots, so they must be re-read for each mint and should not be treated as fixed labels or copied as stable examples into downstream prompts.
- If the discovery payload changes shape, update the spike harness and this runbook together so the documented acquisition flow stays truthful.
