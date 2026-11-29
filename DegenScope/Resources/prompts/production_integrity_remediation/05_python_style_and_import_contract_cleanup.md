# Python Style and Import Contract Cleanup

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_05`
- **Finding coverage:** `F-11`, `REM-10`
- **Depends on:** prompts 01 through 04
- **Primary output:** relative package import/re-export cleanup or documented
  narrow exception
- **Allowed production change:** Python imports, package re-exports, focused
  tests, prompt/runbook sync if style reality changes

## Objective and Business Context

Close the style debt left by the production-integrity audit. The repository's
local Python contract uses package-root absolute imports rooted at
`degenscope_v2`. Relative imports and re-exports should be converted unless a
specific live package boundary proves that a narrow documented exception is the
accepted repo rule.

This prompt is intentionally small. It should not refactor unrelated modules or
rewrite behavior.

## Codebase Anchors

- `Resources/audits/audit_report.md:657-694` - `F-11` relative import grep.
- `Resources/audits/audit_report.md:892-904` - `REM-10`.
- `AGENTS.md` - local import/style baseline: package-root absolute imports,
  Python 3.12, strict mypy, Black/Ruff, structured logging, and prompt-authoring
  enforcement.
- `pyproject.toml` - Python, Ruff, Black, mypy, and pytest configuration.
- `.cursor/rules/project-rules-and-memories.md` - Poetry execution environment
  and playground evidence location.
- `Resources/prompts/modern_degenscope_prompt_pack/39_python_style_baseline_extraction_and_prompt_alignment.md`
  - style baseline prompt.
- Live `src/degenscope_v2/` package files, especially `__init__.py` re-export
  surfaces and modules touched by prompts 01 through 04.

## Scope Contract

### In Scope

- Convert relative imports and package re-exports to absolute
  `degenscope_v2.*` imports where this is the repo rule.
- If a relative import is deliberately retained, document the exception in the
  smallest local comment or prompt/runbook note, with the exact reason and test
  coverage.
- Remove stale import comments or compatibility comments made false by the
  cleanup.
- Run focused import greps plus mandatory Python quality gates.
- Update prompt-pack wording only if the accepted style rule changes.

### Out of Scope

- Behavioral refactors.
- Moving modules.
- Changing public APIs unless required to preserve an existing import contract.
- Formatting churn outside files that need import cleanup.
- Remote deployment or live provider calls.

### Non-Goals

- Do not widen `Any` usage to make mypy pass.
- Do not suppress Ruff/mypy errors instead of fixing the import contract.
- Do not introduce `src.degenscope_v2` imports.
- Do not convert ordinary imports into function-local imports unless needed to
  avoid a real startup cycle or optional dependency boundary.

## Behavior Contract

1. New and changed package imports are absolute and rooted at `degenscope_v2`.
2. Public package re-exports continue to expose the same importable names unless
   the prompt records an intentional breaking change. Breaking changes should be
   avoided.
3. Test imports remain consistent with the installed package namespace.
4. Type checking remains strict and passing.
5. Formatting and linting pass through Poetry.

## Implementation Rules

- Re-open `AGENTS.md`, `pyproject.toml`, and the live files containing relative
  imports before editing.
- Use `rg` to identify all relative imports and classify them before changing
  anything.
- Keep edits mechanical and narrow.
- If a cycle appears after converting an import, inspect the dependency cycle and
  choose the smallest repo-consistent fix. Do not hide unrelated dependencies
  behind local imports.
- Update tests only where they import the old shape.
- Record any skipped file with exact reason.

## Verification Plan

Run:

```bash
rg -n "from \\.|import \\." src/degenscope_v2 tests
rg -n "src\\.degenscope_v2" src tests Resources/prompts
poetry run pytest tests/ -k "import or package or style or prompt or degenscope" -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
git diff --check
```

If the first grep remains non-zero, every remaining match must be documented in
the closeout and either:

- covered by a narrow accepted exception with reason and test; or
- logged as a residual blocker with owner and stop condition.

Save a small artifact:

```text
playground/out/python_style_import_cleanup/import_grep_summary.md
```

## Deliverables

- Narrow import/re-export cleanup.
- Focused tests where public import contracts are touched.
- Quality gate output.
- Import grep summary artifact.
- Discrepancy/runbook/prompt-pack update only if accepted style reality changes.
- Sibling scan covering `src/degenscope_v2/**/__init__.py`, tests, prompt-pack
  style wording, and any modules changed in prompts 01 through 04.

## Blocking Conditions

- Absolute import conversion reveals a real startup cycle that cannot be fixed
  narrowly.
- A public import contract would need a breaking change.
- Quality gates cannot run at all because the local environment is broken.
- Existing unrelated failures make it impossible to isolate this prompt's result;
  record the exact pre-existing failure and stop.

## Traceability Map

| Audit item | Implementation owner | Stop condition |
|---|---|---|
| `F-11` | import/style cleanup | Relative import grep is zero or every remaining match has an accepted narrow exception. |
| `REM-10` | Python style closure | `mypy`, `black --check`, `ruff`, focused tests, and import greps are recorded. |

## Mandatory Claim Verification Gate

Before completion, re-open `AGENTS.md`, `pyproject.toml`, the changed files, and
the import grep summary. State whether the repo now follows package-root
absolute imports, which exceptions remain if any, and the exact quality gate
results.
