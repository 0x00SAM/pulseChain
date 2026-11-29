# ScopeWallet Fresh-Launch Eligibility Implementation

Implement the Phase 2 wallet gate and unknown-safe evidence foundation for
fresh-launch EVM candidates.

## Requirements

- Add `wallet_intelligence` eligibility and evidence models.
- Enforce fresh-launch EVM-only admission for `base`, `bsc`, and `ethereum`.
- Defer `ton` until a verified provider contract exists.
- Add the dedicated `wallet_evidence` SQLite table plus store helpers.
- Add config-backed chain and freshness policy in `config/config.yaml`.
- Add a real `playground/tests` contract spike that emits a sanitized success
  matrix for eligible, rejected, deferred, stale, and partial-fact cases.
- Keep provider adapters out of this prompt; Cielo/PulseChads belong to prompt 22.

## Verification

- `poetry run pytest tests/ playground/tests/ -k 'wallet_intelligence or scopewallet' -q`
- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`

## Assumption

- Fresh-launch defaults to 24 hours unless config overrides it.
