# Local Soak Deploy and Lifecycle Operations

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_04`
- **Finding coverage:** `F-08`, `F-09`, `REM-07`, `REM-08`
- **Depends on:** prompts 01 through 03, 03a, and 04a
- **Primary output:** audited local soak evidence plus hardened deploy/stop
  lifecycle scripts
- **Allowed production change:** scripts, lifecycle observability, small
  source fixes for observed blockers, tests/spikes, runbook sync

## Objective and Business Context

Reframe live trading YAML from an audit failure into the intentional soak posture
the operator described, then prove that posture with local evidence. The live
settings can be open for an end-to-end soak because the wallet balance and
capital policy should prevent material loss. That claim must be proven through
logs, status snapshots, guard evidence, and fixed blockers.

This prompt also hardens DegenScope deploy/stop scripts using the battle-tested
TwitterFetcher operations standard: worker-state capture, rollback behavior,
log-event barriers, reverse-order shutdown, task health, and SQLite DB/WAL/SHM
handle checks. The prompt performs no remote production deployment and no push.

Run this prompt after the Argus/RAVN social-market response prompt and the
Redis/SQLite hot-path optimization prompt. The 15-minute local soak must
exercise the post-remediation product surface rather than only the pre-existing
runtime.

## Codebase Anchors

- `Resources/audits/audit_report.md:524-567` - `F-08` live soak guard
  evidence.
- `Resources/audits/audit_report.md:568-615` - `F-09` lifecycle/devops
  controls.
- `Resources/audits/audit_report.md:848-878` - `REM-07`, `REM-08`.
- `Resources/prompts/production_integrity_remediation/03a_argus_ravn_social_market_response_and_alert_latency.md`
  - social-market response surface that the soak must exercise where locally
  possible.
- `Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md`
  - hot-path changes and post-optimization checks that the soak must validate.
- `config/config.yaml:58`, `config/config.yaml:940` - live/manual trading
  settings cited by the audit; re-open current file before acting.
- `src/degenscope_v2/trading/capital_policy.py` - capital guard and reserve
  policy.
- `scripts/deploy_development.sh` - local dev deploy entry point and product-gate
  overlay.
- `scripts/deploy_production.sh` and `scripts/stop_production_services.sh` -
  production lifecycle scripts to harden.
- `src/degenscope_v2/web/main.py`, `src/degenscope_v2/shared/logging_config.py`,
  and lifecycle-owned worker modules - startup/cleanup/logging ownership.
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/deploy_production.sh`
  - worker-state, health, rollback, and log-barrier reference pattern only.
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/scripts/stop_production_services.sh`
  - reverse-order shutdown and process/handle checks reference pattern only.
- `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md`
  - final local gate and logging expectations.

## Scope Contract

### In Scope

- Delete old local logs outright before the soak.
- Clear cache before the soak.
- Run `scripts/deploy_development.sh` for local product-gate exercise.
- Soak locally for 15 minutes.
- Collect main logs, component logs, error logs, process status, worker health,
  route health, alert/trade guard evidence, SQLite DB/WAL/SHM handle status, and
  shutdown result.
- Include targeted status snapshots for prompt 03a social-market response and
  prompt 04a Redis/SQLite hot-path behavior where those surfaces are locally
  enabled.
- Review observed blockers and fix them within this prompt's scope when the fix
  is bounded and evidence-backed.
- Harden `scripts/deploy_production.sh` and
  `scripts/stop_production_services.sh` using DegenScope-owned logic inspired by
  TwitterFetcher patterns.
- Add focused tests or shell/static checks for script behavior where practical.
- Save sanitized artifacts under
  `playground/out/production_integrity_local_soak/`.

### Out of Scope

- Remote production deploy.
- Git push.
- Increasing wallet balance or disabling capital guards.
- Editing `.env` secret values.
- Broad product feature work unrelated to observed soak/deploy blockers.
- Copying TwitterFetcher scripts wholesale or importing TwitterFetcher runtime
  dependencies.

### Non-Goals

- Do not call local soak successful merely because the process starts.
- Do not hide errors by truncating logs or keeping only happy-path output.
- Do not preserve stale logs that make evidence ambiguous.
- Do not change `config/config.yaml` to make a failing soak disappear unless the
  config itself is a proven bug.

## Behavior Contract

1. Old local logs are deleted outright before the soak starts.
2. Cache is cleared before deployment.
3. `scripts/deploy_development.sh` is the local entry point unless current repo
   evidence proves it is obsolete.
4. The process must run for a full 15-minute soak window or record the exact
   startup/runtime blocker that ended it early.
5. Logs must prove component fanout, shared error sink behavior, startup,
   worker registration, route health, and graceful shutdown where applicable.
6. The soak must state whether Argus/RAVN social-market response, outbound
   TwitterFetcher search, ScopeWallet, ScopeDex, Pump, Redis, SQLite, and
   alert/update surfaces were enabled, disabled, degraded, or blocked.
7. Live/manual trading guard evidence must show the current wallet/capital
   posture cannot spend material funds during soak.
8. Production deploy hardening must include at least:
   - preflight environment and dependency checks;
   - worker-state capture before restart;
   - log-event barrier or startup evidence marker;
   - health/status snapshot after start;
   - rollback or restore instructions on failed start;
   - persisted PID/process ownership;
   - SQLite DB/WAL/SHM handle checks.
9. Stop script hardening must include reverse-order shutdown, timeout,
   escalation, task/process status, log snapshot, and SQLite handle checks.
10. All script changes must stay DegenScope-owned and compatible with current
   repo layout.
11. No remote production deploy or push is performed.

## Implementation Rules

- Re-open current scripts and logging/lifecycle code before editing.
- Use simple shell where scripts already use shell; do not introduce new
  dependencies without a clear need.
- Preserve executable bits and existing invocation paths.
- Keep output redacted. Do not dump `.env`, private keys, bearer tokens, or
  secret-bearing URLs.
- If local soak reveals a production-code blocker, fix only the bounded blocker
  and add focused tests. If the fix is larger than this prompt, record it as a
  blocking residual with owner and stop condition.
- If any quality command cannot run at all because the environment is broken,
  stop and report the environment failure. If it runs and fails, record exact
  failure output and continue with evidence collection where safe.
- Update runbook/discrepancy entries when the soak or script hardening changes
  operational reality.

## Verification Plan

Recommended local execution shape:

```bash
rm -rf logs/degenscope.log logs/errors.log logs/*.log logs/components/*
poetry run python scripts/clean_cache.py --all
./scripts/deploy_development.sh
```

Let the local process soak for 15 minutes. In another shell, collect status and
health snapshots without exposing secrets. After soak, stop the process through
the supported path and collect shutdown evidence.

Run focused and static checks:

```bash
bash -n scripts/deploy_development.sh
bash -n scripts/deploy_production.sh
bash -n scripts/stop_production_services.sh
rg -n "rollback|worker|health|log|reverse|WAL|SHM|sqlite|lsof|handle|PID|timeout" scripts/deploy_production.sh scripts/stop_production_services.sh scripts/deploy_development.sh
poetry run pytest tests/ -k "lifecycle or logging or config or deploy or capital_policy or coordinator" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Save artifacts:

```text
playground/out/production_integrity_local_soak/preflight.md
playground/out/production_integrity_local_soak/deleted_logs_manifest.md
playground/out/production_integrity_local_soak/cache_clear.md
playground/out/production_integrity_local_soak/soak_timeline.md
playground/out/production_integrity_local_soak/component_logs_summary.md
playground/out/production_integrity_local_soak/errors_summary.md
playground/out/production_integrity_local_soak/status_snapshots.json
playground/out/production_integrity_local_soak/product_surface_status.md
playground/out/production_integrity_local_soak/trading_guard_evidence.md
playground/out/production_integrity_local_soak/sqlite_handle_check.md
playground/out/production_integrity_local_soak/redis_hot_path_check.md
playground/out/production_integrity_local_soak/shutdown_summary.md
playground/out/production_integrity_local_soak/fixes_applied.md
```

## Deliverables

- Local 15-minute soak evidence or exact early-blocker evidence.
- Product-surface status covering prompt 03a and 04a outputs.
- Script hardening changes for production deploy and stop.
- Bounded fixes for observed local blockers where safe.
- Tests/static checks and source quality gate results.
- Sanitized artifacts.
- Runbook/discrepancy updates if operational reality changed.
- Sibling scan covering config loading, logging fanout, web startup, background
  worker registration, Pump runtime, ScopeDex worker, ScopeWallet worker,
  TwitterFetcher routes/workers, trading coordinator, capital policy, and
  SQLite lifecycle.

## Blocking Conditions

- `scripts/deploy_development.sh` cannot start because dependencies or
  configuration are missing.
- The soak would require funding a wallet beyond the accepted low-balance guard.
- A blocker requires remote production access.
- A fix would require broad feature work outside lifecycle/ops scope.
- Script hardening would expose secrets.
- Quality gates cannot run at all because the local environment is broken.

## Traceability Map

| Audit item | Implementation owner | Stop condition |
|---|---|---|
| `F-08` | local soak guard evidence | 15-minute local soak proves live toggles plus low-balance/capital guard posture, or records an exact blocker. |
| `F-09` | deploy/stop lifecycle scripts | Scripts include worker-state, rollback/log barrier, reverse shutdown, health, and SQLite handle checks. |
| `REM-07` | soak artifact closure | Saved artifacts show preflight, soak, guard, logs, errors, status, and shutdown. |
| `REM-08` | ops hardening closure | Production scripts are hardened without remote deployment. |
| `PD-ARGUS-RAVN` soak continuity | product-surface status | Social-market response surfaces are enabled/degraded/blocked explicitly in local evidence. |
| `PD-HOTPATH` soak continuity | Redis/SQLite hot-path check | Post-optimization Redis/SQLite behavior is visible during local evidence collection. |

## Mandatory Claim Verification Gate

Before completion, re-open the audit findings, changed scripts/source files, and
all local soak artifacts. State whether the soak completed the full 15 minutes,
which product surfaces were observed/enabled/degraded, what blockers were
observed, what was fixed, what remains, and why no remote production deploy or
push occurred.
