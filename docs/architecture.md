# Symphony architecture

This document is the resident map of `src/symphony/`. It captures the
public package surface, the responsibility of each submodule, and the
import-order / monkeypatch indirection rules that the test suite relies
on. Update it whenever a public surface or one of those indirection
rules changes. Drift here costs other engineers, and your future self, hours
of greps.

## Top-level layout

```
src/symphony/
├── __init__.py          # __version__ + optional-component helpers (component_installed, install_hint)
├── __main__.py          # `python -m symphony` entry point
├── _shell.py            # safe subprocess wrappers
├── agent.py             # backwards-compat shim for symphony.backends
├── agent_modes.py       # qa/edit interaction-mode configs (cfg_for_mode)
├── errors.py            # typed exceptions
├── i18n.py              # message catalog (Korean + English)
├── issue.py             # Issue dataclass (canonical board card)
├── logging.py           # structured logger setup
├── mock_codex.py        # offline codex stub used in tests + demos
├── needs.py             # .symphony/needs.json + daily needs notifications
├── progress_md.py       # WORKFLOW-PROGRESS.md renderer
├── prompt.py            # symphony-prompts loader / variable expansion
├── server.py            # aiohttp app, state / health / refresh routes
├── service.py           # managed `symphony service` lifecycle
├── review.py            # evidence for a review: question, checks, changed files (pure)
├── skills.py            # SKILL.md discovery + prompt injection
├── stats.py             # append-only run stats store + aggregation
├── webapi/             # web board REST routes + static SPA serving — see below
├── workspace.py         # git-worktree lifecycle + commit_workspace_on_done
│
├── backends/            # agent CLI adapters (codex, claude, gemini, opencode, pi, prime_agent) + plain_cli / acp profiles
├── cli/                 # `symphony` argparse surface (board, doctor, eject, main, ...)
├── demo/                # `symphony demo`: scenario.py (pure script), agent.py (ACP stdio), project.py, texts.py
├── notifications/       # opt-in Slack dispatcher
├── orchestrator/        # state machine + run registry — see below
├── templates/project/   # project bootstrap files + defaults.yaml for `defaults: standard`
├── trackers/            # board adapters (file, jira, linear)
├── tui/                 # Textual Kanban UI — see "TUI package"
├── utils/               # archive, auto-merge, keep-awake, wiki-sweep
├── web/static/           # built-in browser board assets (board-rules.js: pure ticket rules, app.js: UI);
│                         # scripts/build_site.py also publishes them as the site's web demo
└── workflow/            # WORKFLOW.md loader + typed config — see below
```

The PM Workspace (`symphony.pm`), operator chat (`symphony.chat`), and app
release contracts (`symphony.release`) are optional distributions under
`packages/{pm,chat,release}/src/symphony/`; `symphony/__init__.py` extends
`__path__` so they join the same namespace.

The old single-file `workflow.py`, `tui.py`, and `orchestrator.py`
surfaces are now packages. Public imports are preserved through package
`__init__.py` re-exports, so existing `from symphony.X import Y` call
sites keep working. Later reliability work added `orchestrator/run_registry.py`
for SQLite run leases / issue flags, and the web revamp added `webapi.py`
plus packaged static assets.

## Workflow package (`symphony.workflow`)

Replaces the former single-file `workflow.py`. Modules are ordered the way a
reader scans the public surface: parser, coercion, config, builder, preflight,
and state.

| file | role |
| --- | --- |
| `constants.py` | defaults, env keys, `_VAR_PATTERN`, supported agent constants |
| `parser.py` | `WorkflowDefinition` + `parse_*` / `load_*` / `resolve_*` |
| `coercion.py` | `$VAR` / `~` expansion, `_as_*` / `normalize_*` helpers |
| `config.py` | every frozen config dataclass, including backend-specific blocks |
| `builder.py` | `build_service_config` + strict validators |
| `mutate.py` | comment-preserving `WORKFLOW.md` edits for web column / prompt / branch policy UI |
| `preflight.py` | `validate_for_dispatch` |
| `verify.py` | `verify:` gate config, `run_verify`, `.symphony/traces/<ID>.jsonl` |
| `state.py` | `WorkflowState` hot reload |
| `__init__.py` | re-exports the full surface from `symphony.workflow.*` |

The package `__init__.py` re-exports every name that callers and tests
import from `symphony.workflow`. Adding a new public symbol means
adding it to both its leaf module and the re-export list.

## TUI package (`symphony.tui`)

Replaces the former single-file `tui.py`. A Textual app with focusable
lanes, first-class cards, and modal detail screens; CLI continues to do
`await KanbanTUI(orchestrator, workflow_state).run()`.

| file | role |
| --- | --- |
| `constants.py` | `STATE_COLOR` / `AGENT_COLOR`, density flags, lane widths |
| `helpers.py` | `_CardStatus` + pure runtime helpers (`_silent_seconds`, `_parse_iso`) |
| `screens.py` | ticket detail plus create/edit modal screens |
| `widgets.py` | `IssueCard` / `Lane` / `StatsBar` / `DetailPane` / `FilterBar` |
| `app.py` | `KanbanApp` + `KanbanTUI`, keyboard write actions, API/TUI coordination |
| `__init__.py` | re-exports the public surface |

### Monkeypatch indirection: `_tui_pkg` (removed)

The former parent-package indirection is gone (architecture-improvement
plan, initiative D). `app.py` imports `_fetch_candidates` /
`_fetch_terminals` directly from `.helpers` and resolves them through
its own module globals at call time, so tests patch the consumer's
reference:

- `symphony.tui.app._fetch_candidates`
- `symphony.tui.app._fetch_terminals`

The package still re-exports both names, but those bindings are no
longer load-bearing for tests.

## Web API package (`symphony.webapi`)

Replaces the former single-file `webapi.py`. Route modules register their
handlers through `_register_<resource>_routes(app, ctx, ...)`; the package
`__init__.register_web_routes` calls them in the original order (aiohttp
matches routes in registration order).

| file | role |
| --- | --- |
| `security.py` | constants, app keys, loopback / origin / token gates, `_api_guard`, `_read_json`, `_wrap` |
| `context.py` | `_Ctx`: per-request config, file tracker, stats, artifacts |
| `payloads.py` | issue card, schedule, column, and workflow JSON payloads |
| `validation.py` | request-body validators (`_check_*`, `_parse_*`) |
| `issue_routes.py` | board + issue routes |
| `workflow_routes.py` | columns, prompts, branch policy, continuous improvement |
| `git_routes.py` | host-repo history, task branches, manual merge |
| `project_routes.py` | project registry routes + `_create_or_adopt_registered_project` |
| `preview_routes.py` | product preview |
| `meta_routes.py` | stats, SPA index, static assets |
| `__init__.py` | re-exports + `register_web_routes` |

Tests patch the consumer module, e.g.
`symphony.webapi.git_routes.auto_merge_on_done_best_effort`,
`symphony.webapi.issue_routes.MAX_DEPENDENCY_NODES`, and
`ProjectRegistry` / `_create_or_adopt_registered_project` on both
`symphony.chat.routes` (optional `packages/chat`) and `project_routes`.

## Orchestrator package (`symphony.orchestrator`)

Replaces the former single-file `orchestrator.py`. The state machine
itself stayed a single class (`Orchestrator`), while helpers, parsers,
dataclasses, contract checks, and the SQLite run registry live in leaf
modules.

| file | role |
| --- | --- |
| `constants.py` | `AUTO_TRIAGE_*`, retry timing, stall / tick supervision constants |
| `parsing.py` | `_parse_touched_files`, `_parse_findings_rows` from markdown agent output |
| `entries.py` | `RunningEntry`, `RetryEntry`, `_CodexTotals`, `_IssueDebug` |
| `helpers.py` | pure helpers (`_sort_for_dispatch_fifo`, `_is_rewind_transition`, and related utilities) |
| `contracts.py` | stage-contract evaluation for pipeline headings and evidence gates |
| `run_registry.py` | SQLite WAL run leases, dead-owner reclaim, persisted retry / pause / budget flags |
| `attempt.py` | the worker body (`run_agent_attempt`): startup, backend start, session open, turn loop, cleanup, exit hand-off; phases pass state explicitly (`_AttemptState`, `_AttemptExit`, `_TurnFlow`) |
| `release_seam.py` | the only door to the optional app release contracts (`packages/release`, `symphony.release`): release vocabulary, `Orchestrator` delegates, and fail-closed parking with `install_hint("release")` when the package is absent |
| `worker_exit.py` | the worker-exit state machine (`handle_worker_exit`): exit accounting, Done post-processing, continuation / retry / escalation, `worker_exit` emit; takes the orchestrator explicitly |
| `core.py` | the `Orchestrator` class, tick loop, dispatch, health, pause/resume, Document skip |
| `__init__.py` | re-exports + monkeypatch-target bindings |

### Monkeypatch indirection: `_pkg` (removed)

The former parent-package indirection is gone (architecture-improvement
plan, initiative D). `core.py` imports its collaborators directly and
calls them through its own module globals, so tests patch the
consumer's reference:

- `symphony.orchestrator.core.build_backend`, which is also
  constructor-injectable: `Orchestrator(state, build_backend=factory)`
- `symphony.orchestrator.core.commit_workspace_on_done`
- `symphony.orchestrator.core.auto_merge_on_done_best_effort`

The package still re-exports all three names for the public API
surface, but those bindings are no longer load-bearing for tests. The
remaining import-order rule in `__init__.py` is only that constants,
parsing helpers, dataclasses, and pure helpers import before `core`
(which pulls them via `from .helpers import …` etc.).

## Invariants preserved bit-for-bit through the split

These were already enforced by tests, but they are listed here because
they are easy to regress and hard to spot in a diff:

- `Orchestrator._on_worker_task_done` keeps the **task-identity check**
  before mutating `_running` / `_retry`. A stale task callback must not pop a
  newer task off the queue.
- `Orchestrator._available_slots` subtracts **both `_running` and
  `_retry`** from the cap. Dropping `_retry` lets retries race the
  primary attempt.
- `Orchestrator._reconcile_running` waits the full
  **`STALL_FORCE_EJECT_GRACE_S` (30s)** between cancel and force-eject.
- `last_progress_timestamp` is filtered to **`type == "assistant"`**
  events. Tool-use events are not progress.
- Module-level helpers are re-exported through every package
  `__init__.py` so that `monkeypatch.setattr("symphony.<pkg>.helper", …)`
  in tests reaches the live name.
- `RunRegistry.acquire_run` is the durable single-issue claim when a registry
  is configured; dispatch must not start a worker without first owning the
  lease.
- File tracker writes go through the lock-and-compare-and-swap mutation path;
  new helpers should build on that path instead of rewriting ticket files
  directly.
- `Orchestrator.health()` stays cheap and counter-based so `/api/v1/health`
  remains available even when tracker refresh or run-registry cleanup is
  degraded.

## Continuous improvement heartbeat

A default-off scheduler that periodically re-verifies the integrated
baseline and files defects as normal Kanban tickets, instead of editing
product code itself. Full rubric and ticket contract live in
`docs/continuous-improvement/rubric.md` and
`docs/continuous-improvement/ticket-template.md`; this section only maps
the runtime surfaces.

- **Config.** The `continuous_improvement:` block in `WORKFLOW.md`
  (`ContinuousImprovementConfig` in `symphony.workflow.config`): `enabled`,
  `interval_ms`, `max_turns`, `agent_kind`, `ticket_prefix`,
  `max_tickets_per_run`, `require_idle_board`, plus the experimental
  `modes`, `mode_interval_hours`, and `max_improvement_tickets_per_run`.
  Only `enabled`, `interval_ms`, `max_turns`, `modes`, and `agent_kind` are
  browser-editable; the rest is trusted workflow configuration.
- **Web API.** `GET /api/v1/workflow` gains a `continuous_improvement`
  field; `PUT /api/v1/workflow/continuous-improvement` mutates
  `enabled` / `interval_ms` / `max_turns` / `agent_kind` through
  `symphony.workflow.mutate`; `POST
  /api/v1/workflow/continuous-improvement/reset-turns` zeroes the
  in-memory turn counter; `GET /api/v1/continuous-improvement/status`
  reports read-only run state (`turns_used`, `in_flight`,
  `last_result`, `next_due_at`, `skipped_reason`, etc.).
- **Scheduler.** Lives in `symphony.orchestrator.core.Orchestrator`,
  outside the tick loop: a bounded background task, gated by
  `require_idle_board` (never competes with normal dispatch for
  `max_concurrent_agents` slots) and by a durable cross-process lease
  (same family as `RunRegistry.acquire_run` in
  `orchestrator/run_registry.py`) so two orchestrator processes on the
  same workflow directory never run concurrent heartbeats.
- **Runner.** `src/symphony/continuous_improvement.py` (new module)
  proves the baseline with Git commands that never change the host
  checkout. If `agent.auto_merge_target_branch` differs from the host
  branch, the runner creates a temporary detached worktree for that
  target, verifies/removes it after the run, and reports unresolved
  targets as `not_proven`. It then runs predefined `argv` checks
  (`shell=False`, explicit timeouts, capped and redacted output): `pytest`,
  `ruff`, `pyright`, plus optional browser and DB probes that report
  `not_available` when unconfigured.
- **Report writer.** Rewrites only the `<!-- ci:auto:* -->` sections of
  `docs/continuous-improvement/latest.md`; everything outside those
  markers is operator content and is preserved. The machine-owned
  sections include summary, baseline, check table, evidence excerpts,
  created tickets, and run metadata.
- **Registrar.** Turns `failed` findings into tickets via
  `FileBoardTracker.create_with_next_identifier(prefix="CI")`,
  de-duplicated by a `CI Fingerprint: <hash>` line, capped at
  `max_tickets_per_run` new tickets per run, and stamped with
  `continuous_improvement.agent_kind` when configured. Trackers without a
  safe creation contract report `skipped_reason: unsupported_tracker`
  instead of crashing. The heartbeat never writes ticket Markdown
  directly. It goes through the tracker lock/compare-and-swap APIs, and it
  never edits files under `src/` or `tests/`.
- **Improvement modes (experimental, opt-in).** `modes:` extends the
  heartbeat past readiness into `blocked_fixes`, `security`,
  `market_research`, and `feature_improvements`. Per-mode cadence lives in
  `.symphony/continuous-improvement/mode-state.json`; the scheduler
  re-arms without spending a turn when nothing is due. Agent-driven modes
  need a backend turn, so the orchestrator injects an `AgentRunner`
  callable (bound as a keyword partial onto `default_improvement_runner`),
  because `continuous_improvement.py` must stay orchestrator-free. Their output
  is a JSON proposal file the registrar turns into normal tickets: capped,
  de-duplicated by the `CI Proposal:` marker and open-ticket titles,
  labelled `ci`, and grouped under one `REQ-CI-<date>-<n>` request. See
  `docs/continuous-improvement/rubric.md` ("Improvement modes").

## Adding a new public symbol

1. Place it in the most cohesive leaf module (not in `__init__.py`).
2. Add it to the package `__init__.py` re-export list **and** `__all__`.
3. If a test needs to stub it, prefer constructor injection or patch
   the consumer module's reference (e.g.
   `symphony.orchestrator.core.<name>` or `symphony.tui.app.<name>`),
   per CPython's "where to patch" guidance. The former `_pkg` /
   `_tui_pkg` indirections are gone (initiative D).
4. Run the relevant focused tests plus the full pytest suite before publishing
   runtime changes. For documentation-only edits, run stale-string/static
   checks and any affected contract tests.

## Historical split commits

The original package split came from these self-contained commits. Use them as
history when auditing the split; prefer scoped reverts or follow-up fixes over
resetting a working branch.

```
89bfbf8  .gitignore for .omc/ and WORKFLOW-PROGRESS.md
ec5881a  refactor(workflow): split into 8 submodules
d5c4477  refactor(tui): split into 6 submodules
3ec7aed  refactor(orchestrator): split into a package
39b4a59  chore(release): lockstep pyproject at 0.6.5
```
