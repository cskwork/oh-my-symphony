# Changelog

All notable changes to oh-my-symphony are documented in this file.
Full release notes (with verification steps and per-commit detail) live on
the [GitHub Releases page](https://github.com/cskwork/oh-my-symphony/releases);
this file is the in-repo summary.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning: [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Web demo on the project site:** `/demo/` is the board from this checkout with the `symphony demo` tickets, played by a script inside the browser tab. It opens in the language of the landing page and says that it is a practice board. `scripts/build_site.py` builds it together with `docs/`, so it cannot fall behind a release.
- **Decide from the Board:** a ticket that needs you now opens with the question, Approve and Request changes, and the checks at the top. A Blocked ticket opens with Open fix.
- **`symphony demo --verbose`** prints the full log. By default the terminal shows only the board address, which opens in the `--lang` language, and one line per ticket move; the log is kept in `demo.log`.
- **`symphony demo`:** creates a sample project and runs four tickets with a scripted agent, without an agent CLI, account, or model call. Worktrees, tests, the `verify:` gate, and merges are real. The board carries a "Demo board" note.
- **Review evidence in the Inbox:** a ticket that waits for you now shows the agent's question beside Approve and Request changes, the last result of every check Symphony ran, and the changed files. A file opens the diff at that file, and merged tickets keep their diff. A failed load says so and can be retried. Served by `GET /api/v1/issues/{id}/review`.
- **`SYMPHONY_WORKTREE_VENV=0`** skips the per-worktree virtual environment in the bundled setup script.

### Changed
- **Counts say what they mean:** "Working" counts only tickets with a running agent. Tickets that have not started, are paused, or wait for a dependency are in the new "Waiting" group, and archived or cancelled tickets are no longer "Done". The Board and the Inbox use the same counts.
- **Landing page:** explains the problem, a comparison, and who does what in plain words; the first command box is `symphony demo`; phones get readable pictures, wrapped commands, and one block per agent.
- **`symphony doctor`** names the agents that are installed, or `symphony demo`, when the configured agent is missing. `symphony project create` prints the next commands.

### Fixed
- **SQLite error on every opened ticket:** the budget read used the run registry from another thread, logged `run_registry_error`, and degraded health.
- **False "needs you":** finished tickets with a finished dependency, tickets that only wait for a moving dependency or a scheduled retry, and agent-run "Review" lanes no longer count as waiting for a person. "Done" no longer includes tickets in Human Review.
- **Stats missed finished tickets:** a ticket the agent moves to Done in its last turn now counts in Tickets done, Done per day, and cycle time.
- **Concurrent merges:** two tickets finishing together, or an approval during another merge, no longer send the second ticket to Blocked with `dirty_overlap`.
- **Upgrades:** the page asks for its scripts and styles by content version, so a copy cached from an earlier release is not used with the new page. Coming from 0.30.3 or earlier, reload the board once: those releases let the browser keep the old page itself.
- Dates follow the interface language, and zero values draw no bar in Stats.

## [0.30.3] - 2026-11-25 - Fix showToast Node VM Guard

### Fixed
- **Toast cap guard on minimal DOM stubs:** Guarded `container.children` and `container.firstElementChild` inside `showToast()` ([app.js](src/symphony/web/static/app.js)) so Node VM harness tests (`tests/pm_ui.test.mjs`) without `Element.children` pass cleanly while preserving the 2-toast cap in browsers.
- **Release packaging lockstep:** Bumped `oh-my-symphony` and companion `symphony-pm`, `symphony-chat`, `symphony-release` packages from `0.30.2` to `0.30.3` (including `uv.lock`, companion READMEs, and `docs/index.html`).

## [0.30.2] - 2026-11-25 - Mobile Bottom Bar, Inbox Triage Keys & Live Activity

### Added
- **Full-width mobile bottom bar (`<= 768px`) + `More` dialog:** Replaces the 72px phone rail with a 4-item bottom tab bar (`Inbox` with live badge, `Board`, `Chat`, `More`) paired with a `<dialog closedby="any">` `More` sheet holding Search (`⌘K`), project selector, secondary routes, connection status, and Keys.
- **Single-key Inbox triage shortcuts:** Added `a` (Approve & ship), `c` (Request changes), `d` (toggle Diff disclosure), and `b` (Open on Board) when viewing `#/inbox` outside text fields, plus `Keys` reference documentation.
- **Live activity timeline inside `#/inbox`:** Active (`In Progress`) tickets now render an expanded **Live activity** disclosure displaying status, turn/token progress, latest message, and run timeline events inline.
- **Extended Playwright E2E regression tests:** Added assertions in `test_inbox_command_palette_and_mobile_drilldown_e2e` covering `a`/`c`/`d`/`b` shortcuts, Live activity rendering, full-width mobile bottom bar, and `More` sheet routing.

### Fixed & Changed
- **Inline diff containment & coloring:** Bounded `.inbox-disclosure` / `.inbox-disclosure-body` (`grid-template-columns: minmax(0, 1fr)`) so long lines scroll cleanly inside `.inbox-diff`, and reused `#/git` semantic `+`/`-`/`@@` line styling (`diffLineClass`).
- **Release packaging lockstep:** Bumped `oh-my-symphony` and companion `symphony-pm`, `symphony-chat`, `symphony-release` packages from `0.30.1` to `0.30.2` (including `uv.lock`, companion READMEs, and `docs/index.html`).

## [0.30.1] - 2026-11-25 - Inbox Review Ergonomics & Command Discovery

### Added
- **Default Inbox launch & Start page setting:** Bare root navigation now opens `#/inbox` by default and adds a persistent **Start page** (`Inbox` / `Board`) preference in **Settings -> Interface**.
- **Inline diff & structured review feedback in `#/inbox`:** Added a lazy **Changes (diff)** disclosure inside the Inbox canvas and an inline Korean IME-safe feedback form on **Request changes** that appends `## Review feedback` notes before moving tickets back to active work.
- **Visible `⌘K` search button & `0` Settings shortcut:** Added a responsive `#cmd-open` search trigger in the sidebar header and mapped `0` to navigate directly to **Settings**.
- **Mobile `#/inbox` master-detail drill-down (`<= 768px`):** Mobile screens now toggle between the full-height queue and ticket detail canvas with a `>= 44px` `← Inbox` back control.
- **Playwright regression coverage:** Added `test_inbox_command_palette_and_mobile_drilldown_e2e` covering Inbox creation/reviews, `Cmd/Ctrl+K`, toast capping, and mobile drill-down.

### Changed
- **Non-blocking toast placement & cap:** Moved `.toast-container` to top-center (`pointer-events: none` container) and capped stacked active toasts at 2 so bottom-right CTAs remain unobstructed.
- **Visual consistency polish:** Updated `preview.eyebrow` to sentence case (`Release control · Live target`), replaced the Settings auto-save CSS `✓` glyph with an inline SVG check icon, and bumped all lockstep packages to `0.30.1`.

## [0.30.0] - 2026-11-25 - Design Baseline UI/UX & Inbox Workspace

### Added
- **`DESIGN.md` & `impeccable` Operate-mode UI/UX overhaul:** Established the `DESIGN.md` specification anchored to `cskwork/design-baseline` and refactored all 10 web workspace views (`Inbox`, `Board`, `Chat`, `Preview`, `Run history`, `Stats`, `Artifacts`, `Workflow`, `Git`, `Settings`) to use restrained flat hairline surfaces, `light dark` semantic tokens, inline SVG icons, and bilingual English/Korean localization.
- **Dedicated `#/inbox` workspace (`Inbox`):** Added a linear-style two-pane decision queue (`Needs your decision`, `Agents working`, `Recently shipped`), quick request composer with Korean IME Enter composition guards, filter chips, keyboard navigation, and inline review/approve/rework/diff canvas with progressive disclosure.
- **`Cmd/Ctrl+K` Command Palette (`#cmd-dialog`):** Native `<dialog closedby="any">` quick switcher and action runner across views, tickets, theme/language toggles, and refresh/create actions.

### Changed
- **Modern web platform ergonomics & mobile accessibility:** Standardized modal confirmations and dialogs on native `<dialog>` with `@starting-style` top-layer transitions, `overscroll-behavior: contain`, deferred `:user-invalid` validation with `aria-invalid`, dynamic `dvh` sizing, `1..9` primary workspace shortcuts, and `>= 44px` touch targets across mobile views (`390px`).
- **Release packaging lockstep:** Bumped `oh-my-symphony` core and companion `symphony-pm`, `symphony-chat`, and `symphony-release` packages from `0.29.0` to `0.30.0` (including `uv.lock`, companion READMEs, and `docs/index.html` release badge).

## [0.29.0] - 2026-10-28 - Lean and easy

### Added
- `defaults: standard` in `WORKFLOW.md` (opt-in): the package fills the four-lane tracker settings, stage prompts, worktree hooks, and every per-agent command block. Keys you write win, including partial `hooks:` and `prompts:` maps. Workflows without the key load the same settings as before, except that `codex.model` is no longer pinned (see Changed); any other value is a config error.
- `symphony eject [prompts|hooks|all] [WORKFLOW]` writes the package's prompts and/or `scripts/symphony-setup-worktree.sh` into the project and points `WORKFLOW.md` at them. It refuses to overwrite any existing file (or symlink) and rolls back on failure.
- Verify gates: a top-level `verify:` block with `timeout_ms` (default 600000) and `commands:` keyed by the lane being left. A forward move out of that lane, or one that jumps over it (for example In Progress straight to Done), runs the command; a worker that crashes or is cancelled for a stall or budget after a forward edit still faces the gate (a service shutdown runs no commands; the lane each turn started in is kept in `.symphony/verify-pending.json`, so the next dispatch gates the move, also after a host crash; a card that reached Done that way returns to the recorded lane with a `## Verify Pending` note). It runs with bash in the ticket workspace, with `SYMPHONY_ISSUE_ID`, `SYMPHONY_ISSUE_IDENTIFIER`, `SYMPHONY_FROM_STATE`, `SYMPHONY_TO_STATE`, and the usual hook variables. A non-zero exit or a timeout appends `## Verify Failure` (command, exit code or timeout, duration, last 60 lines of output) and rewinds the ticket to that lane. When stage contracts also apply, both must pass. Each run appends one JSON line to `.symphony/traces/<ID>.jsonl`. Verify runs even when `agent.stage_contracts` is off.
- `.symphony/needs.json` lists every ticket in a Blocked lane (and the budget-exhausted lane) with `state`, `since`, `reason`, and `action`, read from the last `## Verify Failure`, `## Environment Block`, `## Blocked`, or `## Contract Failure` section. Configured notifications go out once per reason group per UTC day. `symphony board show <ID>` prints the needs line.
- `symphony doctor` checks that each verify command's executable is on `$PATH`, and WARNs when an active Claude stage runs with `--permission-mode acceptEdits` and neither `.claude/settings.json` nor `.claude/settings.local.json` has a `permissions.allow` entry starting with `Bash` (a v0.25 live run lost a ticket to exactly this). `symphony doctor --run-verify` runs each verify command once in a temporary detached worktree of `HEAD`, which is always removed.
- `agent.profiles.<name>.format: acp` runs any Agent Client Protocol agent as one long-lived process and session per worker run (`backends/acp.py`), with no Python per agent. Verified live with `kiro-cli acp --trust-all-tools`. Permission requests are approved unattended except commands flagged dangerous.
- `symphony project create|add --with-skill` copies the operator skill (`skills/symphony-skill` and the `.claude/skills/symphony-skill` link).
- Optional in-repo distributions (not on PyPI): `oh-my-symphony-pm` (`packages/pm`), `oh-my-symphony-chat` (`packages/chat`), `oh-my-symphony-release` (`packages/release`). Import paths stay `symphony.pm`, `symphony.chat`, `symphony.release`. The board API payload reports them under `components`.

### Changed
- The zero-token telemetry warning is no longer raised for plain-text and ACP profiles, which cannot report per-turn tokens (agy and kiro boards stop showing it after every turn).
- `symphony project create|add` writes 3 tracked files: `WORKFLOW.md` (about 20 lines, `defaults: standard`), `AGENTS.md`, and `kanban/.gitkeep`. Prompts, the setup script, and the operator skill are no longer copied (use `symphony eject` or `--with-skill`). `server.port` in the new `WORKFLOW.md` is the registry-allocated port, so `symphony doctor` no longer FAILs when 9999 is busy.
- `symphony project create` works from a non-editable install (`uv tool install`); it used to require a Git checkout. Without an editable checkout, `--path` defaults to `./<id>` in the current directory.
- The Codex `model` is no longer pinned (`gpt-5.5` before). When unset, the Codex CLI's own default applies.
- Switching lane presets copies missing preset prompt files from the package instead of refusing.
- The PM Workspace, operator chat (`symphony.chat`, `symphony.chat.intent`, `symphony.chat.routes`), and app release contracts (`symphony.release.*`, formerly `orchestrator/release_*.py`) moved out of the core wheel into `packages/`. Core reaches release code only through `orchestrator/release_seam.py`; chat mode helpers moved to `symphony/agent_modes.py`.
- The operator skill and the project `AGENTS.md` now live only in `src/symphony/templates/project/` (`.claude/skills/symphony-skill` links there). The four-lane prompts and `scripts/symphony-setup-worktree.sh` stay at the repository root; `python -m symphony.templates.project._sync` keeps the package copies identical and a parity test checks them.
- The PM browser bundle is built from `packages/pm` (`npm ci && npm run build:pm-assets` there); the root `package.json` moved with it.
- Core wheel: 3,034,197 B / 477 files (v0.28.0) to 1,188,251 B / 360 files. Core `src/symphony` Python: 78,273 lines in 174 files to 60,490 lines in 153 files.

### Removed
- `examples/project/AGENTS.md` and the top-level `skills/` directory (moved to `src/symphony/templates/project/`).
- PM, chat, and release code from the core wheel. Without their package: `symphony pm` and `symphony release` print an install hint and exit 2; the web UI hides the PM and chat entries; enabling `pm:` capabilities is a config error naming the install command; a ticket labelled `app-release`, `app-release-finalizer`, or `release-cycle-verifier` is parked in `Blocked` with the hint and never merged (fail closed); `symphony doctor` FAILs on a board that uses app release delivery. Release tables stay in `state.db`, so the database stays valid with or without the package.

### Fixed
- `uv.lock` records the current version (it still listed 0.27.0).
- Claude workers can write their own ticket: the default `claude` command adds `--add-dir "$SYMPHONY_WORKFLOW_DIR/kanban"`. Before this, a live run burned 30 turns unable to update the ticket file.

### Upgrade notes
- **PM Workspace, operator chat, and app release contracts now need their package.** From a checkout:
  `git pull && python -m pip install -e . -e packages/pm -e packages/chat -e packages/release` (install only the ones you use). With uv, from the checkout: `uv tool install --force . --with ./packages/pm --with ./packages/chat --with ./packages/release`.
- Boards with `app-release` tickets must install `packages/release` before upgrading the running service; otherwise those tickets are parked in `Blocked`. Move them back after installing.
- Existing `WORKFLOW.md` files need no change. To slim one, add `defaults: standard` and delete the blocks that match the package defaults; keys you keep still win.
- If you relied on the `gpt-5.5` default, set `codex.model: gpt-5.5` explicitly.
- Claude boards: add a Bash allow rule to `.claude/settings.json`, for example `{"permissions":{"allow":["Bash(python -m pytest:*)","Bash(git merge-tree:*)"]}}`, then run `symphony doctor ./WORKFLOW.md`.
- Links to `skills/symphony-skill/...` now resolve under `src/symphony/templates/project/skills/symphony-skill/`.

### Known limitations
- PRD LR-4 (one engine, thin clients) is not done: the TUI still runs its own orchestrator. That is why this is 0.29.0, not 1.0.
- The optional packages are not on PyPI; install them from a checkout.
- ACP: the agent CLI must already be logged in; per-turn token counts are not reported (the ACP usage field is still a draft), while context size and cost are passed through as events; not verified on Windows. `gemini --acp` (license error at `session/new`) and `opencode acp` (local plugin load failure) did not work on the test machine because of account and plugin problems outside Symphony.
- The mock backend does not move cards.

## [0.28.0] - 2026-10-20 - Lean core

### Removed
- `tui-open.sh` and `tui-open.bat`. Run `symphony tui [WORKFLOW.md]`; it checks the agent CLI and `after_create` hook before starting and names the process holding the server port. `symphony project create|add` no longer copies the launchers.
- `GEMINI.md`, `GEMINI.project.md`, and `AGENTS.project.md`. Bootstrapped projects get one `AGENTS.md` from `examples/project/AGENTS.md`. Gemini CLI users set `context.fileName` to `AGENTS.md` in `.gemini/settings.json`.
- The printable manual (`docs/manual/`) and its PDF build (`scripts/build_manual_pdf.py`, `scripts/sync_manual_tables.py`, and the Pages PDF steps).
- Committed development records: `.sdlc/`, `.impeccable/`, `HANDOFF.md`, `CONTEXT.md`, `QUALITY-LEDGER.md`, `.quality.md`, `docs/plans/`, `docs/quality/`, `docs/spec/`, `docs/changelog/`, `docs/features/`, and `docs/handoffs/`. The `v0.27.0` tag keeps them; links now point there.

### Added
- `agent.profiles` in `WORKFLOW.md` declares plain-text agent CLIs as data (`command`, `format: text`, `unattended_flags`, `continuation_flag`, `continuation_position`, timeouts), selectable anywhere an agent kind is accepted (`agent.kind`, `stage_kinds`, `fallback_kinds`, per-ticket pins, chat, and the web API) and checked by `symphony doctor`; built-in `agy` and `kiro` now run as profiles with unchanged config.
- `docs/prd/v1.0-lean-core.md` and ADR 0006: v1.0 reduces bloat without removing shipped features.

### Changed
- The TUI ticket modals and `symphony board new|update --agent` accept the workflow's `agent.profiles` names; `symphony factory --agent` stays limited to built-in kinds.
- `symphony factory init --agent agy` writes the shipped default command `agy --print "$(cat)"` instead of `agy --print -`.
- Removed source helpers that only tests called (`dependency_waves`, `json_value`, `build_from_receipts`, `is_symphony_api_reachable`, `next_identifier`, `_adf_paragraphs`); the factory skill installer used by tests moved into `tests/`. Documented `append_note_once` and the `linear_graphql` passthrough `execute_raw` stay.
- PM planning cleanup no longer reports "could not be confirmed stopped" when the process group exits between the existence and identity checks; it confirms the group is gone with a read-only check and still never signals a group it cannot prove it owns.
- Workspace preserve tests no longer run the real venv/pip setup through a login shell, which timed them out under load.
- Internal split with no behavior change: `orchestrator/core.py` (10,474 lines) into 11 modules of at most 1,629 lines, `orchestrator/run_registry.py` (4,142) into 5 modules of at most 1,397, and `webapi.py` (3,448) into the `symphony.webapi` package of 12 modules of at most 727. Import paths and test patch targets stay valid. Unused helpers were removed.
- `symphony board show` explains that a Done ticket alone does not confirm target merge or workspace cleanup; ticket data and non-Done output remain unchanged.
- The factory guide provides copyable PowerShell recovery and delivery inspection, with explicit stops after failed native commands or HTTP requests and separate handling for an uncleared pause.

## [0.27.0] - 2026-10-17 - Autonomous factory, PM Workspace and Windows recovery

### Added
- `symphony factory init|sync|start` for the beginner Wayfinder -> Symphony ->
  Supergoal file-board path, with package-owned templates and Doctor-gated
  managed startup.
- Strict, graph-validated Wayfinder synchronization with stable provenance,
  dependency mapping, explicit skill overlays, and no post-dispatch rewrites.
- A factory-specific stage contract for `Build` evidence and independent
  `Verify` evidence.
- Add the default-off local PM Workspace: five planning artifacts, managed WBS, constrained XLSX exchange, pinned OpenSpec integration, proposal-only assistance, revision approval, native ticket handoff, evidence checks, and fenced actual-process dispatch authority. A trimmed OpenSpec 1.14.2 CLI ships inside Symphony and runs with the host's Node.js 20.19.0 or newer whenever `pm.openspec_executable` is absent; set that key only to use your own OpenSpec 1.14.2.
- Add `symphony pm demo [--path DIR] [--lang en|ko]`: a disposable, loopback-only PM Workspace with one validated sample change in English or Korean. It never starts an agent; Ctrl-C stops it and keeps the folder. Not verified on Windows. Each planning screen gains a "What do these buttons do?" guide (collapsed by default), `?lang=en|ko` sets the page language, and buttons that need a missing host tool are disabled up front with the reason: Approve revision and Preview archive without Node.js 20.19.0+, the planning assistant without a compatible installed Codex CLI and a Codex login. `symphony pm` now always runs this command, even when a `./pm` directory exists; run a workflow there with `symphony ./pm`.
- PM approval and handoff remain separate local actions. This change does not enable automatic merge/push, deployment, publication, or real-project archive.
- PM Workspace storyboard cards use structured server-owned fields and stable frame identities.
- PM assistance exposes all seven bounded planning actions with per-document diff review.
- No-run verification supports real host-executed native commands and immutable manual evidence through explicit acceptance.
- Requirement and scenario coverage shows independent partial states and non-authoritative waiver records.
- XLSX preview binds a plain `.xlsx` filename to the durable import snapshot and rejects hostile XML, duplicate IDs, active content, and unsupported containers before mutation.
- XLSX exports include a UTC export time, native execution snapshots/links and leaf-status summary, derived display numbers/dependency summaries/adjacent titles, frozen identifying columns, parent indentation, read-only shading, and advisory controlled-field dropdowns while retaining version 1 import compatibility and custom task values.

### Changed
- `symphony board new --skills` attaches ticket-local skills. Workflow-aware
  ticket creation defaults to the first configured active state; raw `--root`
  creation remains `Todo`.
- The documented beginner default is the factory CLI. Existing workflow files,
  prompts, lane defaults, and production contracts remain compatible.
- PM planning assistance uses the installed Codex CLI after shared binary-generated schema and strict initialize checks, with executable replacement invalidating compatibility admission. GPT-6.1 Sol at medium reasoning, isolation, read-only/tool-disabled/no-network execution, and no provider fallback remain required. No automatic upgrade or downgrade is performed.
- PM planning configuration rejects `pm.planning_codex_version`, `pm.planning_model`, and `pm.planning_reasoning_effort`; the dedicated planning client checks installed CLI capabilities and pins model and effort. Other unknown `pm.*` keys are still ignored, so use only documented settings.
- PM mutations refuse untrusted cross-origin requests with `403 forbidden_origin`. Reverse-proxy operators must declare the browser origin in `SYMPHONY_TRUSTED_ORIGINS`; the disposable demo remains loopback-only and ignores that setting. `X-Symphony-PM-Owner` is an audit claim, not authentication.
- CI runs the suite in parallel (`pytest-xdist`) and the wall-clock `timing` tests alone afterwards. Plain `python -m pytest -q` still runs everything serially.
- Every worker prompt and the PM planning assistant now carry one shared writing rule (lead with the result, no filler or repetition, keep every number and warning).
- Worker process cleanup is now confirmed per process group for every per-turn CLI backend (all backends except the Codex app-server). A turn whose agent leaves a background process running in its process group fails cleanup confirmation, and that backend refuses further turns until a stop confirms the group is gone.
- The bundled OpenSpec and any configured `pm.openspec_executable` move from 1.14.0 to exactly 1.14.2; Node.js 20.19.0+ and the six commands PM Workspace calls are unchanged. Strict validation treats upstream warnings as invalid, including applicable main-spec and new `ADDED` requirement descriptions over 500 characters and spec text archive does not carry; recognized artifact-output and `apply.tracks` globs nested more than 16 levels are refused. PM containment, ownership, and path refusals are unchanged, and the `symphony-pm` schema and owner or project custom schemas are not edited or migrated. The planning assistant is asked to write within these limits without truncating owner content.

### Fixed
- PM source drafts compare with saved content, so recovered drafts are immediately savable. Localized discard guards preserve edits on Cancel across planning tabs, nested Design views, and project switching.
- PM menus and drawers use the existing defined surface colors, narrow layouts wrap content and actions, and one owned overlay manages background interaction, keyboard focus, Escape/close and draft-safe storyboard dismissal. Empty optional assistance-review sections no longer render `nullnull`.
- PM snapshot/archive operations share stable per-change authority; synchronous PM transactions and manual evidence/report reads run off the event loop with owned registry connections. Read-only Git status disables optional index locking, evidence Git checks use the existing operation timeout, and registry-recognition errors stay within the fail-closed dispatch result.
- PM atomic writes, semantic-stage publication and recovery preserve existing regular-file modes while keeping new files at 0600. Archive recovery fsyncs its atomic writes and cleans temporary files after failure.
- Default pytest execution includes the required Node PM UI suite and fails when Node is missing or the suite fails.
- Korean Design source editors retain translated controls after opening from Storyboard, UX, or API. Repeated source/review toggles keep the selected language, existing source, focus behavior, and event handlers.
- Failed project and planning-change selection restores the prior selection, content, focus, and announced error instead of leaving mismatched UI state.
- PM planning assistance admits only a compatible installed Codex CLI, planning drafts are preserved, and planning cancellation is bound across admission, startup, and turn lifetime; further planning work is refused when cleanup is uncertain.
- PM planning screens put secondary controls in mobile disclosures, keep the active artifact tab visible, serialize WBS refreshes, and manage keyboard focus for overlays.
- Bundled OpenSpec 1.14.2 depends on `braces` 3.0.3, which [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) (HIGH, no patched release) lets deeply nested patterns crash Node with a stack overflow. The bundle now wraps `braces` with a guard that refuses patterns nested more than 16 levels (`scripts/openspec-bundle/stubs/braces.cjs`), so the bundled CLI is no longer byte-for-byte upstream there. OpenSpec's own 16-level guard already refused the comma-nested shape in schema output and `apply.tracks` globs. `tests/test_pm_openspec_bundle.py` pins both guards.
- PM request work (transactions, XLSX exchange, JSON parsing) runs on a dedicated 2-thread pool (`pm.exchange_concurrency` + 1 when that is higher) instead of the default executor. On a 4-CPU Linux host, serving a 1,000-task plan left the server 59.5 MiB above idle, over the 50 MiB budget, because glibc keeps freed memory in per-thread malloc arenas; with the pool two runs of the same benchmark measured 34.8 and 30.8 MiB with all 11 reference budgets passing. Verification, acceptance and host-tool probes stay on the default executor.
- Preserve factory work and explicit pause state after token cancellation, Git delivery failure, and Windows owner-only service interruption; recover only after an explicit resume and fresh Verify.
- Preserve shared host boards through advanced setup and cleanup, and remove owned deep Windows worktrees with a command-local long-path option. Recognized factory delivery diagnostics become resolved history only after durable host delivery.
- Route Human Review confirmation through host history and merge gates before cleanup, including the TUI and HTTP APIs. Windows Codex grants include linked-board targets on every turn.

### Known limitations
- Remaining PM findings include broad `ValueError` classification (`400 invalid_body`, unchanged pending separate contract approval), the test-only receipt builder, ignored unknown `pm.*` keys, and the runtime origin error omitting `SYMPHONY_TRUSTED_ORIGINS`. See the [finding IDs and operational effects](docs/pm-workspace-operations.md#accepted-findings-and-current-handling).
- On a host without `ps`, a surviving process-group member that ignores SIGTERM can escape the final SIGKILL after its leader exits; cleanup stays uncertain and `stop()` raises. Native Windows PM behavior and real provider quota fallback remain unverified. The [human review checklist](docs/pm-workspace.md#final-human-review) is separate from automated proof and merge approval.
- The independently assessed factory candidate scored **75% (FAIL against the >90% target)**. This release is explicitly authorized with those known limits; the score is historical candidate evidence, not a new score for the combined release. Native screen-reader/presentation, actual partial-write interruption, complete external-host/request-category evidence, and complete fresh-install comparisons remain unverified. A real-model recovery delivered preserved product bytes, but its original diagnostic text was absent afterward; the writer and timing are unknown. See the [assessment](https://github.com/cskwork/oh-my-symphony/blob/v0.27.0/docs/quality/factory-recovery/ASSESSMENT.md) and [verification boundaries](https://github.com/cskwork/oh-my-symphony/blob/v0.27.0/docs/quality/factory-recovery/VERIFICATION.md).
- Existing copied workflows and setup hooks require a reviewed refresh with the updated package. Legacy worker records with unknown ownership remain fenced. One low KaTeX/Mermaid advisory affects bundled PM assets; CLI exploitability is untested.

## [0.26.0] - 2026-09-22 - First-run experience: demo keeps the generated workflow, project-facing agent files, clean git status

### Fixed
- `symphony project create` and `project add` now copy project-facing `AGENTS.md` / `GEMINI.md` templates instead of Symphony's own repository instructions, which told Codex and Gemini that the user's project "is Symphony".
- Bootstrapped projects exclude `.symphony/` (state database, token EMA, stats) and `WORKFLOW-PROGRESS.md` through the local `info/exclude`, so the first run no longer leaves runtime files as untracked noise in `git status`.
- A refused orchestrator start (protected source repository, port in use) no longer toggles macOS keep-awake before failing, and the failure sentence no longer ends with a doubled period.
- Registry resource lookups no longer emit `stage_contracts_disabled` decision logs about other registered projects during `symphony project create`.

### Changed
- The "Try it in 60 seconds" demo writes `WORKFLOW.mock.md` beside the generated `WORKFLOW.md` instead of overwriting it, links the host board into each mock workspace so `symphony doctor` and the runtime report no board-reachability warnings, runs two concurrent mock workers so both the sample ticket and the new ticket move, and installs without the `[dev]` extras. README, README.ko, and the manual tutorial and cheatsheet carry the same steps.
- README (English and Korean) lists Install and the 60-second demo directly after the table of contents.
- `symphony --help` names every supported backend instead of only Codex, Claude Code, and Gemini.

## [0.25.0] - 2026-09-12 - Execution diagnostics and Deep workflow reliability

### Fixed
- Per-attempt turn exhaustion retains its budget guard when no terminal destination exists or tracker persistence fails.
- Startup preserves Human Review workspaces, and retry exhaustion prefers a configured Blocked lane over human review.
- Reopened Deep Build prompts retain the latest failure evidence. Shared Deep instructions remove a repeated diagram while preserving ordering and completion gates.
- Codex reports cached-input telemetry through the existing cache field without adding that subset to inclusive token totals.

### Added
- Ticket details explain the saved scheduler decision, link unresolved dependencies, and show known remaining execution limits. Missing usage stays unknown and disabled caps stay distinct from exhausted limits. Reloading this information is read-only.
- Recorded an isolated real GPT-6 Astra Deep run through two Build contracts, intentional QA failure, repair, independent re-QA, Verify, and Document. This is local library-workflow evidence, not app-release or all-backend certification.

## [0.24.0] - 2026-09-12 - Mechanical gates on every preset, reopen and quota budgets, learning loop

### Fixed
- Cancelled workers whose fresh tracker state is terminal no longer create a paused, slot-holding retry that blocks unrelated work. Reopened active tickets and unknown tracker state retain the existing cancellation recovery behavior.
- Boards with only terminal tickets no longer show the misleading first-ticket empty-state hint.
- Codex v2 token totals no longer count cached input and reasoning output twice; new dashboard usage and token budgets use the inclusive provider input/output totals. Historical stored totals are not migrated.
- Deep file-board dependency chains no longer overflow Python's recursion limit; topological ordering avoids rescanning every remaining ticket per wave.
- Prompt-write and turn-processing failures reap a live per-turn backend process before returning the error.
- Transient rate-limit wording no longer switches backends; explicit quota/billing failures retain configured fallback behavior.
- Gate-only history now appears on the stats page instead of the empty state.
- English/Korean manuals clarify automatic completion and the deep request/DAG split; the homepage lists Prime Agent once.

### Added
- **Deep preset stage contracts.** `agent.stage_contracts: auto` now enforces
  a contract set on the 8-lane deep preset too (`board_uses_shipped_contracts`).
  At every lane transition the orchestrator re-checks what the lane prompt's
  shell gate self-attests: the vault file exists (`brief.md`, `research.md`,
  `plan.md` + `contracts.md`, `review.md`, `claims.md`, `qa-report.md`,
  `verification.md`, `delivery.md`), its verdict line is present
  (`verdict: PASS` before a request ticket may reach Done, `Verdict:
  APPROVED|BLOCKED` for QA, `verdict: GREEN|RED` for Verify), the Build claim
  names the ticket, and the short ticket section was appended. A miss appends
  `## Contract Failure` and rewinds to the lane. `app-release` verifiers are
  exempt because the host release cycle already owns that gate.
- **Structured Jira notes.** `JiraClient.append_note` renders a Markdown
  subset (headings, `- ` bullets, inline code/strong) into ADF instead of
  flattening every line to a paragraph, so multi-section notes stay
  readable in Jira.
- **Idempotent Jira comment delivery.** `JiraClient.append_note_once(issue,
  heading, body, marker)` reuses an existing comment carrying the marker,
  raises `JiraCommentConflict` when that comment was edited, reads the post
  back, and raises `JiraCommentDeliveryUncertain` when the read-back is
  missing or differs, so a lost acknowledgement never turns into a
  duplicate. `fetch_comments` pages `GET /issue/{key}/comment` to `total`
  and refuses a truncated listing.
- **Read-only intent analysis lane (pattern).** `examples/WORKFLOW.jira.example.md`
  documents a pre-Intake analysis stage whose tracker note is a fixed
  three-section projection: intent for non-developers, an optional policy
  classification, then developer notes with a verdict.

- **`agent.max_reopens` bounds the Build ↔ Verify reopen loop.** A deep
  Verify RED / QA BLOCKED reopens a merged Build slice by moving it from Done
  back to Build; that is a fresh run with a fresh rewind counter, so
  `agent.max_attempts` never bounded the oscillation. The orchestrator now
  counts the ticket's prior Done runs in the run registry and, past the cap
  (default 3), appends `## Reopen Budget` and parks the ticket in Blocked
  instead of dispatching another cycle. A `## Reopen Approved` section on
  the ticket extends the budget by one; `0` disables.

- **Trip-wire scan on the intent card.** The chat intent gate now runs the
  sdlc-kit `tools/tripwire.sh` heuristics (migration/schema, data deletion,
  public API, security paths, infra/config) over every proposal. Hits are
  listed on the card, recorded as `## Trip-wires` on the request ticket and
  in `.sdlc/work/<slug>/intent.md`, force a `micro` track to `full`, and the
  deep Review prompt treats each as a mandatory objection candidate
  (AGENTS.md rule 3 for lazymode-waived gates).

- **`agent.fallback_kinds` — backend fallback on quota errors.** A worker
  that exits on a usage-limit / quota / billing error (not a transient 429)
  used to auto-pause until an operator re-pinned the ticket by hand (the
  2026-09-05 E2E lost ~20 minutes this way). With `fallback_kinds` set, the
  orchestrator force-pins the next untried kind onto the file-board ticket
  (`FileBoardTracker.record_agent_kind(..., force=True)`), appends
  `## Backend Fallback`, and schedules the normal retry. When every listed
  kind has hit its limit the ticket pauses as before. Remote trackers
  cannot carry the pin and keep the pause.
- **`symphony doctor` probes the agent binary.** `agent.kind=<kind>` now runs
  `<binary> --version` after the PATH lookup: a non-zero exit is a `warn`
  naming the stub's output (the E2E host's `~/.opencode/bin/opencode` was an
  npm postinstall stub), an exec failure is a `fail`.

- **Learning loop closed: gate stats feed the Document lane.** `stats.jsonl`
  gains `gate` events (contract failure with the missing items, reopen-budget
  hold, backend fallback) and the aggregate now derives rewinds from the
  board's lane order, exposing per-lane `rewinds_in/out`,
  `contract_failures`, and a `gates.top_contract_misses` list on
  `/api/v1/stats`, the web Stats page, and the TUI stats screen. The
  Document lane's first prompt receives `{{ board_health }}` — a few lines
  summarising the last 30 days — so recurring misses become `## Learnings`
  and wiki entries instead of being rediscovered; healthy boards render
  nothing.

### Changed
- **`core.py` extraction: `release_transition.py`.** The Verify-exit release
  gate (`_enforce_app_release_transition_inner`, ~420 lines) now lives in
  `orchestrator/release_transition.py` as a module-level function that takes
  the orchestrator explicitly, following the `worker_exit.py` / `attempt.py`
  convention; `core.py` keeps a one-call forward and the
  `validate_release_contract` / `resolve_target_release_identity` test seams.
  `core.py` is 9,822 → 9,680 lines.
- **Parallel test suite is load-tolerant.** The two tests that failed only
  under `pytest -n auto` (HANDOFF 2026-09-05 item 7) now wait long enough on
  a loaded host: the worktree-script subprocess timeout is 60 s (was 5 s) and
  the release-reconcile worker-start wait is 10 s (was 1 s).
- **The move into Done is contract-gated.** Terminal transitions never
  reached the phase handler, so the last gate of every board — `Document ->
  Done` on the default preset, every lane `-> Done` on the deep preset — was
  prompt-only, and `artifacts.require_for_done` could not fire on a board
  whose Done lane is terminal. `attempt._post_turn_refresh` now runs the
  producing lane's contract before accepting Done; a failure rewinds the
  ticket with `## Contract Failure` and counts against `agent.max_attempts`.
  Blocked, Cancelled, and Human Review stay ungated.

### Fixed
- **Empty `auto_merge_target_branch` no longer strands the release verifier.**
  `WORKFLOW.file.example.md` ships both branch keys empty (meaning "the
  current branch"), and the deep preset accepts that, but the release binder
  refused it every tick (`release_dispatch_refused ... resolvable local
  branch: ''`) while `VERIFY-1` waited in `Verify`. `resolve_configured_target_branch`
  now resolves the empty value to the checked-out branch for `validate_release_contract`,
  `inspect_release_contract`, and `resolve_target_release_identity`; a detached
  HEAD still fails the "resolvable local branch" check.
- **Symlink loops in project-setup paths.** Python 3.13+ `Path.resolve()`
  no longer raises on a self-referential symlink, so a chat project-setup
  marker pointing at one became a selectable action. `canonical_project_repo`
  now rejects any unresolvable symlink component with `ELOOP`.
- **Flaky release-reconcile test on slow hosts.** The lease-hold test waited
  1 s for cleanup to start, but the preceding release enforcement shells out
  to git a dozen-plus times and took ~1.05 s on macOS. The waits are now 10 s.

## [0.23.0] - 2026-09-06 - Printable manual, hardened web auth, honest service lifecycle

### Added
- **Printable manual on GitHub Pages.** `docs/manual/{en,ko}/{cheatsheet,tutorial}.html`
  plus a download section on the landing page. `pages.yml` renders the four
  PDFs with Chromium at deploy time (`scripts/build_manual_pdf.py`); the TUI
  key and CLI subcommand tables are generated from `HELP_SECTIONS` and
  `SUBCOMMANDS` by `scripts/sync_manual_tables.py`, and a test fails when
  they drift.

### Changed
- **TUI `?` help is a modal.** The one-line 8-second toast listing ~25
  bindings is now a scrollable `HelpScreen` grouped into Board / Navigate /
  Layout / Ticket; `?`, `esc`, or `q` closes it. A test asserts every
  `KanbanApp` binding appears in it.
- **`symphony --help` lists the subcommands.** `tui`, `doctor`, `board`,
  `service`, `project`, `hub`, `runs`, `release`, `wiki-sweep` were routed
  before argparse and so never appeared in the top-level help.
- **Mistyped subcommands fail fast.** `symphony servce start` now prints
  `unknown command 'servce'` plus the command list (exit 2) instead of
  resolving `./servce` as a workflow and reporting a missing WORKFLOW.md.
  Tokens with a dot, a path separator, or that exist on disk are still
  treated as the workflow path.
- README (en/ko) key tables now list every binding; the KO table had
  lagged behind by nine keys (`n`/`e`/`a`/`c`/`S`/`P`/`L`/`/`/`s`).

### Fixed
- **Stage-contract rewinds actually rewind.** When a poll tick refreshed the
  running entry to the *advanced* state while the turn was still in flight,
  the rewind was written with that state's casing and became a silent no-op
  (stats recorded `verify -> verify`; the ticket note still claimed a rewind).
  The producing state's casing is now taken from the turn-start snapshot,
  and `_transition_agent_phase` falls back to the workflow's spelling of the
  producing state whenever the raw label does not denote it. Found by the
  0.23.0 live end-to-end run with `pi` / `glm-5.3-flash`.
- **Verify contract accepts the heading the Verify prompt asks for.** The
  shipped prompt says to append `## Merge Status: preflight clean, …`, but
  the section matcher only recognised a bare `## Merge Status` line, so every
  prompt-compliant ticket failed the Verify contract. Headings may now carry
  an inline summary after the colon and that text counts as section content.
  Surfaced by the same live run once rewinds became real.
- **`service start` no longer reports success for an orchestrator that dies
  at once** (for example, port already bound). The 2s gate polled "is the pid
  alive?", which is true on the first poll, so the check never ran; a dead
  child is also a zombie that still answers `kill(pid, 0)`. Startup now reaps
  with `waitpid(WNOHANG)` for the whole window and fails if the child exits.
  `port_owner_hint` also stops naming the current process as the port owner.
- **`service stop` can signal an orchestrator that does not lead a process
  group.** `killpg` raises `ProcessLookupError` for such pids and the stop path
  returned `False`; it now falls back to `os.kill` while the process is alive.
- **A leftover `.symphony/run/*.lock` after a crash, SIGKILL, or reboot no
  longer blocks `service start` forever.** The lock owner pid is read back;
  a dead or unparsable owner is reclaimed once (logged as `reclaimed stale
  lock`), and a live owner's error now says which file to delete.
- **TUI `e` no longer re-queues a finished ticket.** A file-board ticket
  whose `state:` differed from WORKFLOW.md only by case (`done` vs `Done`)
  was prefilled with the first active state, so a title-only edit moved it
  back to `Todo`. The state Select now matches case-insensitively and offers
  an unknown state as an extra option.
- **TUI cards refresh their Issue in place.** Reused `IssueCard` widgets kept
  the pre-refresh ticket, so the detail pane, Enter modal and `e` prefill
  showed stale fields and a second edit reverted the first.
- **Orchestrator errors no longer crash the TUI.** `snapshot()`,
  `iter_running_issues()`, `find_running_issue_id()`, `is_paused()` and
  `stats.aggregate()` are guarded; the board keeps the last good snapshot and
  toasts each distinct failure at most once per 10s.
- **Body-less mutations can no longer bypass the JSON content-type gate.**
  `_api_guard` skipped the `application/json` check when a POST/PUT/PATCH/
  DELETE had no body, so a cross-origin HTML form could hit `pause`,
  `resume`, `refresh`, `skip-document`, and friends without a CORS preflight.
  A body-less mutation now returns 415 when the request carries any
  browser provenance header (`Origin`, `Referer`, `Sec-Fetch-Site`,
  `Sec-Fetch-Mode`) and no JSON type. Plain `curl -X POST` from a shell has
  none of those headers, is not a CSRF vector, and keeps working unchanged;
  the web app and `scripts/smoke_web_api.py` send `{}` regardless.
- **Loopback-only gates work behind a declared reverse proxy.** With
  `SYMPHONY_TRUSTED_ORIGINS` set, project management and `/_debug/tasks`
  read the client from `X-Forwarded-For` (first entry) or `Forwarded: for=`
  instead of trusting the proxy's loopback TCP peer; a missing, malformed,
  or non-loopback forwarded address is refused. Without trusted origins the
  headers are ignored, so a direct loopback caller cannot forge them.
- **Chat WebSocket rejects foreign origins on every bind.** The Origin check
  only ran when the server was loopback-bound, which is exactly the case that
  needed it least. `run_server` also logs a WARN when the bind is
  non-loopback and `SYMPHONY_API_TOKEN` is unset.


## [0.22.0] - 2026-09-05 - Chat intent gate and orchestrator extractions

### Added

- **Chat intent gate (dark-factory cycle).** Software requests typed into
  the web chat become a strict, server-owned intent card (Problem, Evidence,
  Success criteria, Out of scope, Constraints, Open questions, Track). One
  approval from the card or a bare `approve` reply makes the server file the
  request ticket and record `.sdlc/work/<slug>/intent.md`; the agent never
  files the request itself. Deep boards receive the ticket in `Intake`,
  default boards in the first active state. Works in Q&A and edit mode.
- Project-setup proposals accept `preset: deep`, so a new application asked
  for in chat is born on the eight-lane pipeline; the preset is applied
  before the initial commit.
- The deep `Intake` prompt consumes the approved intent instead of
  re-asking; `Track: micro` skips Research.

### Changed

- The chat board preamble teaches the intent protocol; `symphony board new`
  / `board update` remain for operator-directed edits to existing tickets.
- Per-dispatch environment (`SYMPHONY_TOKEN_EMA`, `SYMPHONY_TOKEN_BUDGET`,
  `SYMPHONY_REWIND_SCOPE`) travels in `BackendInit.env` and is overlaid at
  spawn time instead of mutating `os.environ` (#29).
- `orchestrator/core.py` shrinks from 11.3k to 9.8k lines: the worker-exit
  state machine moved to `orchestrator/worker_exit.py` and the
  `_run_agent_attempt` body to `orchestrator/attempt.py`, both as
  behavior-preserving extractions gated on the full suite.
- The claude and pi backends subclass the shared per-turn skeleton through
  `per_turn.JsonlStreamBackend` instead of carrying their own copies of the
  spawn, stream, reap, and emit lifecycle.

### Fixed

- Retry-pending tickets keep their `## Touched Files` snapshot, so the
  conflict pre-check no longer lets an overlapping candidate dispatch past a
  ticket waiting on a retry (#28).
- `.symphony/token_ema.json` and `done_count.json` renames retry on a held
  handle (Windows `WinError 32`) before logging, and are namespaced per
  workflow file so sibling workflows in one directory stop overwriting each
  other (#30, #32).

## [0.21.0] - 2026-08-24 - Authenticated boards and safer Windows orchestration

### Added

- **Optional board API authentication.** Set `SYMPHONY_API_TOKEN` to require
  bearer authentication on operator API requests. The web app keeps the token
  in session storage, attaches it centrally, and uses the query token only for
  the browser WebSocket handshake. `SYMPHONY_TRUSTED_ORIGINS` remains the
  separate control for public proxy and tunnel origins.
- **More usable board surfaces.** TUI quit confirmation protects active agents;
  compact cards show retry and backend context; web cards and commit rows gain
  keyboard operation, onboarding states, stale-board feedback, clearer request
  status, accessible labels, and complete English/Korean translations.

### Changed

- Extract run-attempt phase transitions behind one immutable transaction seam,
  preserving ownership, backend rebinding, tracker writes, and cleanup order
  while making the orchestration path easier to reason about and test.
- Consolidate duplicated per-turn backend lifecycle helpers, move blocking
  cleanup off the event loop, reuse one tracker HTTP client safely, and close
  it without racing in-flight work.

### Fixed

- **Reliable Windows shutdown.** Terminate full backend process trees, gate
  stored-PID kills by process identity where available, reclaim dead leases
  with a native liveness probe, and stop managed services through an exact
  workflow plus strong per-launch health capability. Weak, stale, or legacy
  identities fail closed and never authorize an automatic force-kill.
- **Windows filesystem and command behavior.** Use native ticket locks,
  machine-local skill junctions, safe long-command stdin, cross-platform path
  validation, preserved backslash argv parsing, and robust workspace-process
  discovery.
- Keep SPA keyboard actions disabled while board data is stale, preserve the
  WebSocket auth boundary, restrict `/api/v1/_debug/tasks` to loopback callers,
  and prevent internal exception details from leaking through HTTP 500
  responses.
- Make OneShot select a Python interpreter that actually executes instead of a
  broken Windows Store alias, and keep its Windows bootstrap E2E fully isolated
  under the temporary test home.
- Keep Linux type checking portable across guarded Windows-only `ctypes` APIs
  and make the migration concurrency test assert the real exactly-once schema
  invariant rather than one scheduling interleaving.

## [0.20.1] - 2026-08-13 - Proxied and tunnelled boards can manage projects

### Fixed

- **Project management behind a proxy or tunnel.** The project mutation
  guard and the chat WebSocket compared the browser `Origin` byte-for-byte
  against the `Host` header, so a board reached through cloudflared, ngrok,
  or a TLS-terminating proxy rejected its own UI with
  `project mutations require same-origin requests`. Loopback origins are now
  accepted whatever their scheme or port, the host the browser actually
  addressed is accepted, and the 403 names the environment variable to set.

### Added

- **`SYMPHONY_TRUSTED_ORIGINS`.** Comma-separated public front doors for a
  proxied board — full origins (`https://board.example.com`), bare
  hostnames (any scheme/port), or `*`. Declared hosts also satisfy the
  `/api/` Host allowlist, so proxies that forward the public `Host`
  verbatim work too. Opaque (`null`) and undeclared foreign origins are
  still rejected.

## [0.20.0] - 2026-08-13 - Ticket artifacts, runs explorer, and DAG scheduling

### Added

- Add host-owned ticket artifacts. Agents save deliverables (screenshots,
  reports, exports) to `.symphony-artifacts/` at their workspace root; after
  every turn Symphony copies new files to `.symphony/artifacts/<TICKET-ID>/`,
  lists them in the web board's ticket drawer with inline image previews, and
  writes an `## Artifacts` section on the ticket. Deliverables outlive the
  workspace, stay out of Git, and never reach the merge. Configured under
  `artifacts:` in `WORKFLOW.md`; `require_for_done: true` blocks Done until a
  ticket has one, and `ttl_days` drops artifacts for archived tickets.
- Add an attempt-centric Runs explorer with search/filter controls, polling,
  per-run lifecycle timelines, bounded/redacted failure diagnostics, token and
  Git/workspace references, and downloadable diagnostic JSON.
- Add the additive SQLite v7 diagnostic schema and run detail/download API.
  Persisted diagnostic events are allowlisted, redacted before storage, capped
  per string/event/run, and remain non-authoritative telemetry.
- Add durable crash continuation from private completed-turn checkpoints. A
  confirmed dead or managed-stopped predecessor is fenced and linked to one new
  Run attempt; exact supported backend sessions resume, unsupported or
  release-authority runs start fresh, and interrupted turns remain at-least-once.
- Add opt-in explainable DAG scheduling with `agent.scheduling_policy: dag`.
  Dispatch and read-only queue explanations consume one scheduler decision path;
  the Board Request view shows dependency execution order, deterministic waves,
  capacity/retry ownership, and final dispatch refusals for file boards.

## [0.19.1] - 2026-08-10 - Production-gated delivery and agent reliability

### Added

- Let operators choose any supported agent backend when starting each Chat
  session, while keeping the workflow's configured backend as the default.
- Add explicit local-only delivery with `agent.auto_merge_push_target: false`.
  Symphony keeps its dirty-tree, conflict, and merge checks while skipping
  remote publication and verification by policy.
- Add an opt-in, host-owned application release contract that binds strict
  browser/runtime evidence, implementation ancestry, and immutable runner
  sources to one exact local target commit. File-board RED cycles create
  idempotent repair groups and a fresh verifier before delivery can continue.

### Changed

- Enable configured Product Preview recipes by default while preserving an
  explicit opt-out and valid unconfigured workflows. Running previews now
  refresh readiness from successful or redirect health responses, expose an
  unhealthy state when a live process stops serving correctly, and recover
  when its health endpoint succeeds again.
- Bind release approval and finalization to durable cycle generations and exact
  active worker runs, including peer-fenced startup cleanup. The provenance
  migration backs up databases with existing release gates and safely returns
  legacy pending or approved gates to fresh verification.

### Fixed

- Reserve deterministic repair and verifier identities before file-board
  creation, fence RED lifecycle writes to the exact live verifier lease, and
  bind delivery completion to the exact host-observed terminal ticket version.
  Crashes, peer takeovers, label loss, and terminal-ticket replay now fail
  closed without duplicate repair work or inherited approval.
- Validate copied verifier workflows against the canonical host board: only a
  safe relative mount resolving exactly to the configured board is accepted;
  missing, traversing, wrong-target, and arbitrary external mounts fail closed.
- Retire verifiers after they durably hand off a RED repair cycle and discard
  their stale paused retries on restart, so repair tickets can dispatch without
  weakening lost-lease or unrelated release-generation safeguards.
- Respect configured file-board roots in rendered worker prompts and pass the
  configured Symphony environment to every workspace hook, so customized board
  layouts behave consistently across setup, execution, and verification.
- Safely refresh clean reused ticket worktrees when their feature branch has
  already been merged into the configured target. Dirty or divergent worktrees
  remain untouched, while unsafe or concurrently changing cases fail closed.
- Pass the rendered prompt to AGY as its required `--print` argument instead
  of the literal `-`, which AGY 1.1.x treats as prompt text rather than stdin.

## [0.19.0] - 2026-08-09 - Live multi-agent chat and reliable delivery

### Added

- Stream Codex, Pi, and Prime Agent replies into Chat as they arrive, while
  preserving complete final answers and filtering private thinking blocks.
- Open Chat with an immediately usable idle QA session when no live session
  exists; no agent turn starts and no tokens are consumed until a message is sent.
- Add the portable `symphony-pyright` command so local, CI, and continuous
  improvement checks use the active Python interpreter consistently.

### Fixed

- Replace cumulative agent snapshots instead of concatenating them, restore
  terminal assistant messages from provider transcripts, and keep resumable
  sessions visible when automatic idle-session initialization fails.
- Keep active tracked board cards from blocking automated merges through shared
  workspace links, then restore normal host Git tracking during cleanup.
- Preserve ruamel.yaml runtime behavior while satisfying full-project type
  checking without broad suppressions or environment-specific `.venv` paths.

## [0.18.2] - 2026-08-08 - Responsive settings and safer blocked recovery

### Added

- Manage local projects from both the Hub and each project board: show the
  canonical repository, workflow, and issue-board paths; create or adopt a path;
  and switch to another independently running project without retargeting active
  workers. Missing paths and existing non-Git directories are initialized as Git
  repositories, while existing Git metadata and files are preserved.
- Reorganize the web Settings page into workspace, workflow, and automation
  sections with clearer descriptions, responsive card sizing, visible save
  semantics, and English/Korean copy that remains readable down to phone widths.

### Fixed

- Replace newly generated blocked-recovery `RCA-*` cards with source-linked
  `FIX-*` tickets. Fix workers now clarify vague requests into concrete,
  testable acceptance criteria before retrying the source; the source depends
  on the fix, legacy RCA cards remain compatible, and an unproven fix is moved
  out of `Done` instead of leaving the parent silently Blocked.
- Keep the useful rightmost portion of long project paths visible and reveal the
  complete value on hover or keyboard focus without widening the sidebar.
- Adopt repositories whose ignore rules hide Symphony operator files by
  force-adding only files created by Symphony; unrelated ignored or modified
  project files remain untouched.
- Skip ports already occupied by unregistered local services when allocating a
  new project endpoint, so start-and-switch does not fail after registration.

## [0.18.1] - 2026-08-08 - Project workflow containment

### Fixed

- Require every registered or bootstrapped `WORKFLOW.md` path to be relative
  to, contained by, and backed by the same Git repository as its project.
  Absolute paths, `..` escapes, symlink escapes, and cross-repository workflow
  selection are rejected before any external file can be written.

## [0.18.0] - 2026-08-08 - Multi-project hub and isolated delivery

### Added

- **Central multi-project hub** — `symphony project create|add|list|start|stop|status`
  manages independent Git repositories and `symphony hub` provides one local
  switchboard while project services continue running in parallel. New projects
  are bootstrapped as sibling Git repositories with an initial commit; existing
  projects retain their own Git identity, workflow, board, branches, workspaces,
  merge target, and Product Preview.
- **Prime Agent backend** — select `agent.kind: prime-agent` alongside the other
  supported coding-agent CLIs, with configuration preflight, lifecycle handling,
  terminal-completion detection, and workflow examples.
- **Managed Product Preview** — start and stop the selected target branch from
  the admin UI using a preview-owned detached checkout, isolated per registered
  project service.
- Commit `uv.lock` so development and operator installs resolve the same tested
  dependency set, plus a regression test for broken Claude skill symlinks.

### Fixed

- Recover blocked integrations autonomously when delivery branches are present,
  while making the operator-only recovery boundary explicit when they are not.
- Render Markdown tables correctly in ticket details on the web board.
- Remove the stale `.claude/skills/symphony-oneshot` symlink left after operator
  routing was consolidated into `symphony-skill`.

### Security

- Refuse ticket dispatch, managed service startup, and doctor approval when a
  workflow points at the canonical `oh-my-symphony` source Git repository,
  including linked worktrees. Product work must run in a separately registered
  repository, preventing generated applications from modifying the orchestrator
  that launched them.

## [0.17.0] - 2026-08-08 - Minimal Symphony: chat-to-delivery ticket DAGs

The "minimal" line: delete duplicate machinery, keep every operator-facing
feature, and turn chat into a gated ticket-DAG pipeline.

### Removed

- **Governed per-ticket workflow engine** — the `symphony.flow` package, the
  `symphony workflow`/`symphony run`/`symphony approval` CLIs, the
  `workflow_engine:` config block, the flow run store, and the earlier
  Unreleased notes describing them (the feature never shipped in a release).
  Board-level `blocked_by` ticket DAGs are the one DAG substrate.
- **`tools/board-viewer/`** standalone web board and the service
  `--viewer-port` flag. The built-in admin UI on the orchestrator port is
  the only board.
- Repo debris: per-ticket dev archives under `docs/`, one-off screenshot and
  demo scripts, generated progress files, and empty packages.

### Added

- **Continuous-improvement modes (experimental, opt-in)** — the heartbeat
  grows from a product-readiness inspector into an autonomous application
  improvement engine. `continuous_improvement.modes` selects any of
  `readiness` (today's checks), `blocked_fixes` (triage Blocked / Human
  Review tickets into linked fix tickets with a root-cause note),
  `security` (optional `pip-audit` / `npm audit` scans into patch tickets),
  `market_research` and `feature_improvements` (an agent turn that proposes
  improvements with evidence). Everything stays opt-in: a missing or
  disabled block runs nothing, and `enabled: true` with no `modes:` is the
  old readiness-only behaviour. Proposals become **normal board tickets**
  (first active state, `Goal`/`Scope`/`Acceptance` body, `ci` label,
  `REQ-CI-<date>-<n>` request group, per-run cap, de-duplicated against open
  tickets) and flow through the ordinary pipeline — never a parallel
  execution path. Per-mode cadence via `mode_interval_hours` is durable
  across restarts; a heartbeat with nothing due re-arms without spending a
  turn. Agent-driven modes get a succinct prompt from
  `docs/symphony-prompts/ci/` (built-in default otherwise) and may write
  only their JSON proposal file — the orchestrator supplies the agent
  capability so `continuous_improvement.py` stays orchestrator-free. Modes
  are editable from the web settings card and
  `PUT /api/v1/workflow/continuous-improvement`.
- **Validated board tool** — `symphony board new` gains `--blocked-by`
  (repeatable), `--request REQ-<n>` grouping, `--label` (repeatable), and
  `--description-file PATH|-`. Creation — and the web API's issue
  create/update — validates unique id, legal state, existing blockers, and
  an acyclic dependency graph (violations print the cycle path).
  `symphony board graph [--request REQ-n]` prints the ticket DAG.
- **Per-stage backend routing** — `agent.stage_kinds` maps board states to
  agent kinds. Resolution per dispatch: ticket `agent_kind` pin >
  `agent.stage_kinds[state]` > `agent.kind`.
- **Lane presets** — a succinct 4-lane default (`Todo → In Progress →
  Verify → Document`) and an optional 8-lane deep pipeline (`Intake → Research
  → Plan → Review → Build → QA → Verify → Document`) ported from the
  OneShot template. Switchable from the admin UI settings page or
  `GET /api/v1/workflow/presets` + `POST /api/v1/workflow/presets/apply`,
  with comments preserved and removed-lane tickets migrated; boards stay
  fully customizable.
- **Chat board-intake protocol** — the chat agent files validated ticket
  DAGs instead of freehand ticket markdown: a simple request becomes one
  ticket; a complex request becomes a research → plan → plan-review →
  build → qa → document stage-ticket DAG under one `--request` group; a
  deep-preset board gets one Intake ticket and the pipeline decomposes.

### Changed

- **Default board: `Learn` lane renamed to `Document`** (existing boards with
  a `Learn` lane keep working — the orchestrator, contracts, rewinds, and the
  skip control all accept the legacy name, and `POST .../skip-learn` stays as
  a deprecated alias of `POST .../skip-document`).
- `symphony doctor` **loses two rows** (`viewer.board-viewer` and
  `workflow_engine`) with the subsystems they checked, and **gains six**:
  `board.reachable`, `board.deep_merge_contract`, `agent.stage_contracts`,
  `board.cli`, `board.dependencies`, plus the existing rows. Anything parsing
  doctor output should expect the new set.
- `WORKFLOW-PROGRESS.md`'s board URL now points at the orchestrator's
  `server.port` instead of the removed viewer's `:8765`.
- **One merge per ticket.** The Verify prompt runs a
  `git merge-tree --write-tree` preflight and records
  `## Merge Status: preflight clean, orchestrator will merge at Done`; the
  orchestrator's `auto_merge_on_done` creates the single `--no-ff` merge
  commit *after* the Document lane has written its docs and wiki entries.
  Previously both merged, producing two merge commits per ticket and landing
  code on the target branch before Document ran.
- **Document lane write scope** now matches its charter: `docs/llm-wiki/`,
  the user-facing docs the change touched (README / CHANGELOG / config and
  policy references), the ticket vault, and ticket comments. Read-only git
  history inspection (`git log`/`show`/`diff`) is explicitly expected; the
  commit/branch/push/merge boundary stays.
- `agent.stage_kinds` is now re-resolved at **every** stage change, including
  the in-run lane transitions one dispatch walks.
- The stall budget is resolved from the backend a ticket actually runs on
  (pin or stage route), not the workflow default.

### Added (hardening)

- `agent.stall_timeout_ms_by_state` — per-lane stall budget for heavy stages.
- `agent.stage_contracts: auto|on|off` — explicit control of the mechanical
  evidence floor, with a load-time `stage_contracts_disabled` log line, a
  doctor row, `agent.stage_contracts_enabled` on `GET /api/v1/workflow`, and
  a Settings-page hint when a renamed lane turns it off.
- `symphony board update <id> [--state] [--blocked-by] [--add-blocked-by]
  [--request]` — the validated write verb the stage prompts already assumed.
- `SYMPHONY_BOARD_ROOT` / `SYMPHONY_BOARD_ROOT_NAME` / `SYMPHONY_CLI` in the
  dispatch and hook environments.
- Ticket frontmatter `last_agent_kind` — audit-only record of the backend
  that last ran a ticket on a `stage_kinds`-routed board (never a pin).
- Web board cards render `⛓ blocked by …` and request chips, and both the
  create modal and the drawer can set `blocked_by` / `request`.

### Fixed

- Board identifiers are validated everywhere (`^[A-Za-z][A-Za-z0-9_-]{0,63}$`):
  `symphony board new "../../evil"` no longer writes outside the board root.
- The worktree setup hook links the **configured** `tracker.board_root`
  instead of a hardcoded `kanban`, and a workspace whose board is not the host
  board now fails the dispatch with a named error instead of looping forever.
- Transient backend stream faults (`stream unreadable`, `no result event`)
  schedule a bounded retry instead of auto-pausing the ticket. Tickets already
  paused for those reasons self-heal on restart, because
  `_is_retryable_auto_pause_reason` releases matching persisted pauses.
- A `blocked_by` id that is not on the board is reported as
  "blocker X is not on the board" (card + `board.dependencies` doctor row)
  instead of deadlocking silently.
- Applying a lane preset on a board without the preset's prompt files now
  refuses with the `cp -R docs/symphony-prompts` fix instead of writing
  placeholder prompts and reporting success.
- Continuous improvement: cadence is stamped only for modes that produced a
  real result; a `blocked_fixes` source returns to the pipeline once its fix
  is Done; request ids are unique across the whole board; proposal dedupe no
  longer collapses two proposals sharing a 60-char title prefix; an agent turn
  that writes outside its proposal file is discarded and recorded
  `not_proven`.
- `scripts/check_i18n.py` understands template-literal key prefixes (it was
  failing on a clean tree) and now runs in CI and in the test suite.

Suite: 1718 passed, 7 skipped; ruff clean.

## [0.16.1] - 2026-08-06 - Delivery commits survive the agent's sandbox

### Fixed

- A ticket can no longer be parked in `Blocked` because its agent lacked
  permission to write git objects. The default workspace is a linked git
  worktree, which keeps the object database in the host repo's `.git` while
  the per-worktree admin dir lives in `.git/worktrees/<ID>`. Symphony granted
  only the latter, so its grant covered the index lock but not the blob
  write that reports `failed to insert into database`. Both directories are
  now granted. (Measured afterwards: codex 0.146.0 grants a worktree's git
  dirs on its own, so the injection is belt-and-braces there; the gap was
  real for anything that does not.)
- Continuous improvement now actually runs its checks. They were spawned as
  `python -m pytest` (and `ruff`, `pyright`) with no shell, so on any machine
  without a real `python` executable on PATH — macOS ships none, most Linux
  distros ship only `python3`, and a shell alias does not apply to a
  subprocess — every check returned `command not found`. That is reported as
  `not_proven` rather than `failed`, so the heartbeat completed every phase,
  proved nothing and opened no tickets, silently. Checks now run under
  `sys.executable`, which is also the environment Symphony's own `pytest`,
  `ruff` and `pyright` are installed into.
- The `Blocked` recovery loop no longer dead-ends. An RCA ticket inherits the
  same sandbox as the ticket it is rescuing and cannot open a further RCA, so
  a permission failure stopped the board permanently. Symphony now re-checks a
  blocked ticket's history against the real repository first, and reopens it
  for one automated retry when the delivery commit is actually present.

### Changed

- The Final History Gate moved from the agent to the orchestrator. The agent
  writes artefacts and sets state; the host commits the workspace, publishes
  the branch when it has an upstream, and re-reads the remote tip with
  `git ls-remote`. The host runs unsandboxed, so the delivery record is
  recorded whatever the agent's CLI is allowed to do. A commit that cannot be
  verified on the remote moves the card to `Human Review` — never `Blocked`,
  since the work is committed and only publishing is outstanding.
- The web board's type and spacing scale is `rem`-based and larger, with the
  responsive rules cleaned up so lanes, modals and the Git and Chat pages hold
  their layout down to mobile widths.

### Added

- Every backend (`agy`, `claude`, `codex`, `gemini`, `kiro`, `opencode`,
  `pi`) exports `SYMPHONY_GIT_WRITABLE_ROOTS` so wrapper scripts can widen
  their own sandbox; `codex` and `claude` additionally receive the roots as
  CLI flags when Symphony can see the CLI token.
- `symphony doctor` gained `git history writable`, which probes the object
  database the host-side gate depends on, and `agent git grant`, which warns
  when a wrapper-script command hides the CLI token that flag injection needs.
- The web board is available in English and Korean. User-facing copy moved out
  of `app.js` into an `i18n.js` catalogue, and `scripts/check_i18n.py` guards
  the two locales against drift.

## [0.16.0] - 2026-08-06 - Streaming chat, concurrent sessions, branch actions

### Added

- Chat answers now stream token by token. The Claude CLI already emitted
  `--include-partial-messages` deltas; chat parses them and pushes them to the
  focused socket only, without a sequence number, transcript row or JSONL line,
  so a turn's hundreds of chunks cannot evict the conversation history.
- Chat sessions carry an advisory turn and token budget chosen when the session
  starts. Crossing a limit warns once and shows a red chip; it never blocks a
  turn, because only the operator can judge when a conversation is finished.
- Up to three chat sessions now run at once, each with its own turn lock,
  sequence counter and transcript. `/api/v1/chat/sessions` is the new plural
  surface; the singular `/api/v1/chat/session` routes stay as an alias for the
  active session and still allow only one session at a time.
- Chat sessions survive a server restart. Session metadata is mirrored into
  `.symphony/chat/index.json` after every state change, and
  `POST /api/v1/chat/sessions/{id}/reattach` rebuilds the backend — resuming the
  agent-side conversation by id with Claude, and reintroducing the repository
  through the preamble with backends that cannot resume.
- The Git page can delete, push and open a pull request for a task branch.
  Deleting refuses unmerged branches unless forced, pushing covers
  `symphony/*` plus the merge target (which requires retyping its name) and is
  never a force push, and `POST /api/v1/git/pr` shells out to `gh` and reports
  a missing CLI, an unpushed branch or a non-GitHub remote distinctly.
  `GET /api/v1/git/remote-status` tells the UI which actions are usable.

### Fixed

- The `turn_completed` chat frame reported a turn count one behind, because the
  event is emitted while the turn is still running. Turns are now counted when
  the message is sent, so the budget snapshot on that frame is current.
- Stopping a chat session now flushes its JSONL transcript before the session is
  released, so an immediate reattach cannot replay a truncated conversation.

### Verified

- Full suite: 1,494 passed, 5 skipped, with browser E2E enabled; Ruff clean and
  Pyright at the unchanged 27-error environment baseline. The single failure,
  `test_run_continuous_improvement_real_git_target_worktree_e2e`, reproduces
  identically on the release base commit with none of this work applied.
- Browser E2E now drives the Git and Chat pages end to end: a push to a local
  bare remote, a delete refused while unmerged and accepted once forced, a
  target push rejected until its name is retyped, token deltas rendering into a
  live bubble and being replaced by the finished markdown, an advisory budget
  warning that leaves the composer usable, two concurrent sessions, and a
  stopped session reattached from its transcript.
- Streaming, budget accounting and the session index were additionally checked
  against a real Claude CLI turn: deltas arrive unnumbered, never reach the
  JSONL, and a session over its limit still runs.

## [0.15.0] - 2026-07-18 - Production boundary hardening

### Fixed

- Auto-merge now checks excluded roots with literal Git path boundaries and
  stages only the exact untracked, non-ignored capture files. Partial staging
  and commit-hook failures restore repository state without losing captured
  file bytes or staging unrelated tracked edits.
- Retry waits now distinguish agent failures from capacity, dependency, lease,
  continuous-improvement, and blocker contention. Non-agent waits preserve
  duplicate-prevention ownership without consuming a worker slot or retry
  attempt.
- Server startup now uses one typed aiohttp application key, eliminating the
  startup warning while preserving existing host-guard behavior.

### Changed

- File-board TUI refreshes now scan and parse each ticket once while preserving
  ticket order and the existing Jira and Linear query behavior.
- Distribution metadata now declares the SPDX `Apache-2.0` license expression,
  includes `LICENSE` and `NOTICE`, and uses the PEP 639-capable Setuptools 77
  build floor.

### Verified

- Full suite: 1,415 passed, 6 skipped with 84.18% coverage; Ruff and Pyright
  clean.
- The frozen 1,000- and 5,000-card file-board benchmark preserved ordering and
  parse counts while running at 50.56% and 53.44% of the prior two-scan
  baseline.
- Isolated wheel and sdist checks passed, including installed CLI and static
  resources, SPDX/legal-file metadata, warning rejection, and source-tree
  cleanliness.
- Installed-artifact lifecycle testing passed `symphony doctor`, exact health,
  all nine API smoke checks, graceful shutdown, closed-port and zero-active-run
  checks, cleanup, and original-board integrity.

### Verification limits

- The lifecycle test used an empty disposable file board and did not exercise a
  real worker dispatch, managed service/viewer, browser/TUI interaction, or live
  Jira and Linear adapters.
- The existing registry-error fail-open policy and non-atomic Jira/Linear
  multi-query snapshots remain unchanged.

## [0.14.0] - 2026-07-17 - Auto-merge retry and restart safety

### Fixed

- Auto-merge retries now synchronize and verify the configured upstream even
  when the feature branch is already merged locally. A rejected target push can
  be retried without creating a duplicate merge commit or reporting success
  while the remote target remains stale.
- Startup cleanup now preserves `Blocked` workspaces and their diagnostic files,
  allowing a rejected-push recovery to continue after a clean Symphony restart.
  Cleanup behavior for `Done` and other terminal states is unchanged.

### Added

- Regression coverage for repeated push rejection, recovery with and without
  capture directories, remote SHA verification, and repeated blocked-workspace
  restarts.

### Verified

- Full suite: 1,385 passed, 5 skipped; Ruff and Pyright clean; `symphony doctor`
  passed.
- A real Codex/Git lifecycle reached Done after a rejected target push, a clean
  orchestrator restart, and recovery. The original merge was reused, the
  diagnostic workspace survived until recovery, and local and remote target
  SHAs matched afterward.

## [0.13.0] - 2026-07-10 - Agent-flow reliability hardening

### Fixed

- Closed the AF-01 through AF-16 reliability audit across worker identity,
  process-group cleanup, leases, retry timing, tracker refresh, prompt budgets,
  and terminal dispatch state.
- Preserved merged lineage during Done squashes and aligned Verify evidence
  validation with the shipped contract.
- Hardened OpenCode telemetry and worktree setup.

### Verified

- Full suite: 1,371 passed, 5 skipped; Ruff and Pyright clean.
- Three real OpenCode lifecycle runs exercised Todo through Done with the merge
  gate enabled.

## [0.12.0] - 2026-07-06 - Continuous improvement and blocked recovery

### Added

- Continuous-improvement heartbeat checks that file follow-up work through the
  normal Kanban flow.
- Root Cause Analysis recovery tickets for blocked work, with guarded reopening
  of the source ticket after successful recovery.

### Changed

- Human Review became intervention-only in prompts and contracts.
- File-board recovery, backend retry handling, and dispatch preflight checks
  were hardened.

### Verified

- A real OpenCode end-to-end run passed; the release push gate completed with
  1,279 passed and 2 skipped.

## [0.11.0] - 2026-07-05 - OpenCode terminal cleanup

### Fixed

- Terminal reconciliation now bounds the natural-exit grace window by the first
  poll tick that observes a running card in a terminal lane. OpenCode liveness
  heartbeats can no longer refresh the 60 second grace window forever and leave
  `Human Review` cards stuck in `/api/v1/state` as `running: 1`.
- Checked-in SMA-20 QA smoke evidence now passes the repository `ruff check .`
  gate.
- The local pre-push quality gate now strips Git hook environment variables
  before running the test suite, so tests that create temporary repositories do
  not inherit the parent repo's `GIT_DIR`.

### Added

- Regression coverage for terminal-state cleanup with recent backend
  heartbeats:
  `tests/test_orchestrator_dispatch.py::test_reconcile_terminal_grace_expires_despite_recent_heartbeat`.

### Verified

- Real OpenCode file-board E2E on `dev` reached `Human Review`, logged
  `reconcile_terminate_terminal` at `terminal_state_age_s=61.1`, and drained
  `/api/v1/state` to `running: 0`, `retrying: 0`.

## [0.10.1] - 2026-07-05 - Prompt compaction default-on

### Changed

- Prompt context compaction now defaults on for new workflows. Workflows that
  need the full raw ticket history in every first-turn prompt can set
  `agent.compact_issue_context: false`.

## [0.10.0] - 2026-07-05 - Codex E2E reliability hardening

### Added

- State-local same-state turn watchdogs via `agent.max_state_turns_by_state`,
  with budget notes that report the effective per-state limit.
- Token attention signals via `agent.token_attention_threshold_by_state`; high
  token use stays telemetry unless an explicit hard cap is configured.
- Stage-aware prompt context compaction behind
  `agent.compact_issue_context: true`, including full-ticket path links for file
  workflows so workers can audit the raw card when needed.
- Workspace owner sidecars and hook-output manifests under the workspace root,
  so reused `TASK-*` paths and failed `after_create` setup are diagnosable.
- Structured contract-failure rows and scoped rewind prompts for Verify evidence
  failures, including row numbers and expected artifact path shapes.

### Changed

- OpenCode token accounting now follows the 1.17 `step_finish.part.tokens`
  schema, including nested cache and reasoning fields without double-counting
  explicit cache totals.
- `symphony doctor` now reports masked setup commands such as `|| true` and
  piped `tail` as warnings by default, with
  `hooks.fail_on_warning_patterns: true` available when a workflow wants those
  checks to fail.
- Workflow state renames carry the new per-state turn-cap map along with the
  existing concurrency and token maps.
- Public docs now lead with the built-in 9999 browser admin UI and a sanitized
  screenshot, while still keeping the terminal TUI visible.

### Fixed

- `GET /api/v1/issues/<ID>` now serializes raw YAML frontmatter `date` and
  `datetime` values before returning JSON, fixing the `CODEX-E2E-001` detail
  drawer load failure.
- File tickets auto-heal shallow accidental indentation on canonical top-level
  metadata keys such as `updated_at`, preventing post-turn refresh failures from
  malformed agent-authored YAML.
- Verify contract checks reject placeholder or prose-only evidence cells, so
  quality gates require durable artifacts rather than hollow table entries.
- File-board dependency blockers now apply beyond `Todo`; unresolved dependency
  IDs stay visible through `blocked_dependency` instead of letting held work run.

### Verification

- `rtk pytest -q` -> 1,108 passed, 2 skipped during the reliability hardening
  pass.
- `pytest tests/test_webapi.py tests/test_web_api_smoke_script.py -q` -> 24
  passed for the issue-detail serialization fix.
- Fresh remote-clone Codex E2E rerun reached `Human Review` on `CODEX-E2E-002`
  with `worker_exit reason=normal` and the issue detail API returning string
  timestamps.
- Copied-board prompt measurement showed compact Verify context reducing
  `TASK-005` from 5,453 to 3,944 `o200k_base` tokens, a 27.7% reduction.

## [0.9.3] - 2026-07-04 - OpenCode telemetry and refresh hardening

### Fixed

- OpenCode 1.17 JSONL text extraction now reads `type=="text"` frames under
  `part.text`, preventing productive OpenCode turns from being counted as empty.
- OpenCode 1.17 token usage now reads `step_finish.part.tokens`, restoring
  token telemetry for `max_total_tokens` and operator visibility.
- File-tracker ticket parsing auto-heals the observed shallow `updated_at`
  indentation issue before normal tracker writes serialize canonical YAML.

## [0.9.2] - 2026-07-04 - OpenCode empty-turn preview

### Fixed

- OpenCode completed-turn events now emit the response under the `message`
  preview key so the orchestrator can reset the empty-response-loop guard.

## [0.9.1] - 2026-07-03 - Landing page version sync

### Changed

- Synchronized source version and public landing-page badge after the v0.9.1
  release closeout.

## [0.9.0] — 4-stage pipeline simplification

### Changed

- Default active workflow is now `Todo -> In Progress -> Verify -> Learn`,
  followed by `Human Review` and `Done`. `Plan`, `Critic`, `Review`, and `QA`
  are folded into In Progress and Verify contracts.
- Verify owns Review, QA, and Merge Gate, and is never skipped. Learn is
  lightweight wiki write-back and can be operator-skipped to Human Review with
  a `## Learn Skipped` audit note.
- Root examples now keep only the current workflow files; demo/smoke/Jira
  workflow examples and demo boards live under `examples/`.

### Added

- TUI stage badges (`[n/4]`), multiline ticket creation, focused-ticket edit
  modal (`e`), and Learn skip hotkey (`S`).
- Web and API Learn skip controls:
  `POST /api/v1/{identifier}/skip-learn` and
  `POST /api/v1/issues/{identifier}/skip-learn`.

### Removed

- Dedicated skills UI surfaces (web route/nav/forms and TUI create/detail
  fields). `skills:` frontmatter, `Issue.skills`, and prompt injection remain
  for power users and backward compatibility.

### Breaking

- Existing custom `WORKFLOW.md` files that still name `Explore`, `Plan`,
  `Critic`, `Review`, or `QA` must migrate their active states and prompt stage
  mapping to the 4-stage layout before using the new default prompts.

## [0.8.0] — built-in web Kanban app (multica/Archon-style revamp)

The orchestrator port now serves a full web app: the board is no longer
read-only. Everything the operator previously edited by hand in WORKFLOW.md —
kanban columns, per-stage prompts, branch policy — is editable from the
browser (comment-preservingly, via ruamel.yaml round-trip), and issues are
registered from the UI or the TUI with skills attached per ticket.

### Added

- **Web app at `/`** (`symphony --port 9999`, `symphony service start`):
  Linear-style board with issue create/edit/delete, drag-and-drop state
  moves, per-column "+", live run badges (turn count, tokens, pause/resume).
  Vanilla HTML/CSS/JS served by the existing aiohttp server — no build step,
  no CDN, no signup.
- **User-editable workflow**: add / delete / rename / reorder kanban columns
  and edit each column's stage prompt from the Workflow page. Writes go back
  into WORKFLOW.md frontmatter with comments preserved; tickets in renamed or
  removed columns migrate automatically; a column with a running worker
  refuses edits (409).
- **Skills**: drop `skills/<name>/SKILL.md` next to WORKFLOW.md, attach
  skills to a ticket (web modal, TUI form, or `skills:` frontmatter), and the
  orchestrator appends the skill bodies to that ticket's first-turn prompt.
- **Stats page** + TUI `s` screen: tokens/day, done/day, per-column dwell
  time, per-agent totals, avg cycle time — aggregated from a new append-only
  `.symphony/stats.jsonl` event store (turns, transitions, run outcomes).
- **TUI `n`**: register a new ticket without leaving the terminal.
- REST API: `GET/POST/PATCH/DELETE /api/v1/issues*`, `GET /api/v1/board`,
  `PUT /api/v1/workflow/states`, `GET/PUT /api/v1/workflow/prompts/<state>`,
  `PUT /api/v1/workflow/branch-policy`, `GET /api/v1/skills`,
  `GET /api/v1/stats`, `GET /api/v1/git/branches`.

### Changed

- `GET /` serves the web app instead of a plain-text hint (API endpoints are
  unchanged). Mutating endpoints require `Content-Type: application/json`
  and a loopback Host header (cross-origin form / DNS-rebinding guard).
- `tools/board-viewer/` is deprecated in place; the built-in app replaces it.
- New dependency: `ruamel.yaml` (comment-preserving WORKFLOW.md edits).

### Verification discipline and hardening

Ports the `supergoal` skill's verification discipline into Symphony's per-stage
pipeline, then hardens it so every promised mechanism is honest and enforced: a
new independent Critic stage turns the prose spec into failing tests before
review, content-checking gates assert artefacts are real (not just that headings
are present), and a difficulty gate keeps the heavy loop off trivial tickets.
Backward-compatible: the new gates no-op on existing non-bug / clean-Critic
boards, and a ticket without `## Difficulty` keeps the full loop.

### Added

- **Critic stage** between In Progress and Review (data-driven `active_states`
  addition, no `core.py` rewrite): a fresh-context agent enumerates required
  behaviors the builder's tests miss and writes one failing test per gap,
  recording them in a durable `docs/<id>/critic/surfaced-requirements.md` ledger
  before rewinding to In Progress for the fix.
- **Content-checking contract gates** (`evaluate_contract`): cited evidence
  paths in the QA scorecard / Review security audit must exist on disk; a `fail`
  security-audit row cannot coexist with a clean Review; a bug ticket's populated
  `reproduce/` dir must be closed by `qa/repro-after.log`; a Critic rewind must
  persist its ledger file. Missing artefacts rewind the producing stage instead
  of passing on a hollow heading.
- **Difficulty gate**: Plan declares `## Difficulty: trivial|standard|complex`;
  a `trivial` non-bug ticket with no runtime change skips Critic and QA, and the
  route is always recorded in `## Pipeline Route` (never silent).
- **Skill contract tests** (`tests/skills/`) and a **scenario-proof suite**
  (`tests/test_supergoal_hardening_loop.py`) that walks a bug ticket through the
  full critic → fix → review → QA loop, asserting each gate fires and clears.

### Changed

- **Bug reproduction is language-agnostic**: the reproduction authored at Todo
  and re-run at QA is the project's own test framework (pytest / go test / …),
  not a hardcoded Playwright `.spec.ts`.
- **QA confirms a runner exists before trusting it**: before running playwright /
  a boot command / a non-Python runner, QA verifies availability and fails with
  `## QA Failure` rather than recording a scorecard pass it never executed.

### Fixed

- **Critic bounded-loop claim corrected**: the prompt and spec said the 3-cycle
  cap was "enforced by S2's gate counting `## Critic` rewinds" — it was not (the
  gate counts nothing). The Critic now counts prior `## Surfaced Requirements`
  cycles itself and escalates to `Blocked` with `## Critic Cap` on the 3rd, with
  the shared `cfg.agent.max_attempts` budget as the hard backstop.

### Added

- **`symphony --version`** prints the package version and exits 0. Previously
  the flag errored with `unrecognized arguments: --version`. (`cli/main.py`,
  regression test in `test_cli_main_routing.py`.)

### Fixed

- **Symphony OneShot bootstrap test failed on CI** (`test_symphony_oneshot_bootstrap.py::test_bootstrap_creates_vault_skeleton`).
  The hermetic run asserts `bootstrap.sh` exits 0, but the script's final
  `symphony doctor` preflight fails (exit 1) when no agent CLI is on `$PATH` —
  and CI installs `symphony` without `claude`, so doctor's `check_agent_cli`
  failed and bootstrap exited 1. The test now honors its own "no agent CLI"
  contract by putting a never-invoked `claude` stub on `$PATH` (doctor only
  `shutil.which`-es it). bootstrap.sh's strict preflight is intentionally
  unchanged. Also hardened the test's bash invocation for the Windows
  maintainer box (`resolve_bash()` to dodge the WSL launcher, `as_posix()` to
  stop bash collapsing a backslash script path) — both no-ops on Linux/CI.
- **Launcher install hint** in `tui-open.sh` suggested `python3.11 -m venv`,
  which fails `command not found` on hosts that ship only the declared 3.12+
  floor (pyproject, CI matrix, README badge, and bootstrapping docs are all
  3.12). Changed the hint to `python3`.
- **README key-binding docs** were missing the load-bearing `c` (confirm a
  Done-gated card) and `P` (pause/resume) bindings in both the key table and
  the footer mockup — `c` clears the manual Done gate, so its absence could
  strand a reader. The `doctor` "five first-run failures" summary also
  enumerated only four. Both now match the running app (`tui/app.py`) and the
  doctor's own later enumeration.
- **Double-dispatch race on per-attempt `max_turns` exhaustion** (found by the
  live run-path smoke, root-caused in
  `docs/improvements/dispatch-double-dispatch-race-2026-06-28.md`). The
  worker-exit handler popped the worker from `_running` and then `await`ed
  auto-commit and the async `budget_exhausted_state` persist; a poll tick
  firing in that window pruned the in-tick `_claimed` lock and re-dispatched
  the still-active ticket, producing a second worker and a `git index.lock`
  collision. `_on_worker_exit` now holds the ticket in a
  `_terminal_persist_pending` in-flight set for its whole duration, so it stays
  ineligible until its terminal state is durably written. The live smoke now
  shows exactly one dispatch and one worker exit. (`orchestrator/core.py`,
  regression test in `test_orchestrator_dispatch.py`.)

### Changed

- **Auto-archive sweep throttled** to a 5-minute cadence
  (`ARCHIVE_SWEEP_INTERVAL_SEC`) instead of a full terminal-board rescan on
  every poll tick. Archivability is day-granular (`archive_after_days`,
  default 30), so the per-tick rescan was wasted work; the `archive_after_days
  <= 0` disable still wins and the first tick after start always sweeps once.
  (`orchestrator/core.py`, regression test in `test_orchestrator_archive.py`.)

## [0.7.2] — 2026-06-10 — agent-terse workflow prompts + token-budget directive

Prompt-cost release. All 18 stage templates under
`docs/symphony-prompts/{file,linear}/` rewritten as terse agent-directives:
rendered dispatch prompts shrink ~12% (282,009 → 247,942 chars across the
28 tracker × language × stage combinations) with every section anchor,
transition rule, command, table spec, and liquid branch preserved —
verified by the 51-test prompt contract suite plus an independent
old-vs-new rule audit. Human-facing artefact templates (Plain-language
header, caps table, wiki entry, As-Is→To-Be report, Human Review handoff)
are untouched.

### Added

- **Soft token-budget directive** in both `base.md` templates: when
  `agent.max_total_tokens_by_state` sets a budget, the prompt now renders
  `Token budget: keep this turn under N completion tokens` from the
  previously unused C3 `token_ema` / `token_budget` env vars. Off by
  default (budget 0). Regression tests pin both states.
- **Chore short-circuits on linear boards**: the file tracker's
  Explore/Plan/Review/Learn `chore`-label fast paths are now ported to the
  linear prompt set, so metadata-only tickets skip the full stage
  contracts there too.

### Changed

- **linear Learn delegates bulk wiki sweeping** to `symphony wiki-sweep`
  (the orchestrator already runs it every `wiki.sweep_every_n` Done
  transitions regardless of tracker kind); the per-ticket invalidated-entry
  update, beginner-block shape check, and `Wiki Conflict` flag stay in the
  prompt.
- **linear wiki entry template gains the Observability hooks block**, so
  file- and linear-authored `docs/llm-wiki/` entries share one schema.

## [0.7.0] — 2026-05-20 — TUI import hotfix + contract-validation hydration + viewer doctor

Follow-up release after v0.6.7 contract enforcement. Fixes a TUI startup
regression introduced when `symphony.tui` was split from a single module
into a package, plus a hydration gap in stage-contract validation where
the validator could read a stale in-memory ticket body and falsely mark
freshly written sections as missing. Also lands the long-tail board-viewer
doctor improvements that surfaced silent viewer-launch failures.

### Fixed

- **TUI startup crash** (`src/symphony/cli/main.py`): `symphony --tui` exited
  immediately with `ModuleNotFoundError: No module named 'symphony.cli.tui'`
  because commit `d5c4477` moved `KanbanTUI` from `src/symphony/tui.py` to the
  `src/symphony/tui/` package but the relative `from .tui import KanbanTUI`
  in `cli/main.py` still resolved against `symphony.cli`. Switched to the
  absolute `from symphony.tui import KanbanTUI`.
- **Contract validation reads fresh ticket body** (PR #51, `720ce4f`).
  Stage-contract validator now hydrates the ticket description before each
  check so producer-stage sections written in the current turn cannot be
  reported as missing on the very next dispatch.

### Added

- **File-tracker contract regression test** (PR #50, `ee6ca9d`) plus an
  xfail covering the v0.6.7 hotfix gap so the contract path is locked
  against future stale-snapshot regressions.
- **Board-viewer doctor improvements** (`fd70379`): doctor now emits a
  WARN rather than silently skipping when the board-viewer launcher is
  missing or the configured `--viewer-port` cannot be honored.

### Changed

- **Documentation** (`e58f989`): the Symphony skill now documents that
  `--viewer-port` is silently skipped when the `board-viewer/` directory
  is absent, so operators stop chasing phantom 8765 listeners.

## [0.6.7] — 2026-05-19 — Stage-contract enforcement + escalation + tool advisories

Hardens the autonomous loop for weak models (Haiku, GPT-4o-mini, open).
Stage prompts already encoded contracts (Plan must have Acceptance Tests,
Review must produce a Security Audit, QA an AC Scorecard, Done an
artefact-backed report) — strong models obey from prose, weak models
skipped silently. v0.6.7 turns those prose contracts into machine-checkable
gates: on a forward phase transition where the producing stage's required
sections are missing, the orchestrator writes the tracker state back, posts
a `## Contract Failure` note, and lets the existing rewind machinery
rebuild the backend for another attempt.

### Added

- **Stage-contract validator** (`src/symphony/orchestrator/contracts.py`)
  parses the ticket body before each forward transition. Plan must produce
  `## Plan`, `## Acceptance Tests`, `## Done Signals`; Review must produce
  a `## Security Audit` plus either `## Review` or `## Review Findings`;
  QA must produce `## QA Evidence` and `## AC Scorecard`; Done must produce
  `## As-Is -> To-Be Report` and `## Merge Status`, AND the artefact
  directories `docs/{id}/qa/` and `docs/{id}/work/` must actually contain
  files. Explore, In Progress, and Learn pass through.
- **`agent.max_retries`** config (default `3`) caps the number of auto-retries
  Symphony schedules after a worker exits with a non-normal outcome
  (timeout, crash, transient backend error). On exhaustion the orchestrator
  appends an `## Escalation` note explaining what failed and moves the
  ticket to a terminal state — preferring a configured `Needs Human` /
  `Blocked` state. `0` disables the cap (legacy: retry forever with
  backoff).
- **Allowed-tools advisory section** on every stage prompt (file/ and
  linear/, 16 files). Each stage names its expected READ/WRITE/RUN surface
  and explicitly forbids writes outside its scope. Advisory only — does not
  change tool dispatch in 0.6.7; informs the agent and reviewers.

### Changed

- Forward phase transitions now consult the producing stage's contract
  before allowing the new stage to dispatch. Existing `max_attempts` rewind
  budget applies to contract-driven rewinds.

### Verified

- `pytest -q`: 582+ tests green, 17 new contract tests, 5 new max_retries
  tests.

## [0.6.5] — 2026-05-18 — Slack notifications on state transitions

Opt-in notification channel for tracker state transitions. The orchestrator
posts one Slack message per successful state write when a webhook URL is
configured; omit the new `notifications.slack` block and the feature stays
dormant. No behavior change for existing workflows.

### Added
- **Slack notifications on tracker state transitions** — opt-in via a new
  `notifications.slack` block in `WORKFLOW.md`. When configured, every
  successful tracker write fires one message to the supplied incoming-webhook
  URL. Default behaviour with the block present is to notify on every
  transition; populate `notify_on_states` to subscribe selectively (e.g.
  `[Done, Blocked]` for PMs). Per-state `templates` override the default
  message; placeholders include `${identifier} ${title} ${prev_state}
  ${next_state} ${workflow}`. Webhook URL accepts `$VAR` indirection so
  secrets stay out of the workflow file. Network/HTTP failures are logged
  and never block the orchestrator's transition path. Module:
  `src/symphony/notifications/`. Tests: `tests/test_notifications.py`
  (19 new tests). Docs: README, `WORKFLOW.example.md`,
  `skills/using-symphony/reference/workflow-config.md`.

## [0.6.4] — 2026-05-18 — Package reorganization (no behavior change)

Pure structural cleanup of the `symphony` package on top of v0.6.3. No
signature, behavior, or CLI surface changes; the published console script,
`python -m symphony`, `python -m symphony.cli`, and
`python -m symphony.mock_codex` entry points all resolve unchanged. No
migration required.

### Changed
- **`trackers/` subpackage** — `tracker.py`, `tracker_file.py`, and
  `tracker_linear.py` consolidated into `symphony.trackers.{__init__,
  file, linear}`, mirroring the existing `backends/` layout. Callers and
  tests now import from the canonical `symphony.trackers.*` path.
- **`utils/` subpackage** — four self-contained helpers grouped under
  `symphony.utils`: `archive`, `auto_merge`, `keep_awake`, `wiki_sweep`.
  Each module is functionally unchanged; only its dotted path moved.
- **`cli/` subpackage** — `cli.py`, `board_cli.py`, and `doctor.py`
  consolidated into `symphony.cli.{main, board, doctor}`. New
  `cli/__init__.py` re-exports `main` so the
  `symphony = "symphony.cli:main"` console script keeps resolving; new
  `cli/__main__.py` preserves `python -m symphony.cli`, which
  `symphony.service` launches as a managed subprocess.
- **Package `__init__.py` module index** — top-level docstring now lists
  every module / subpackage with a one-line role, so the layout is
  greppable from the package root.

### Notes
- Test imports under `tests/` updated to the new paths;
  `tests/test_keep_awake.py` `monkeypatch.setattr` dotted-path strings
  also migrated to `symphony.utils.keep_awake.*`.
- Full pytest suite stays at 525 passed / 15 pre-existing Windows
  symlink failures — identical pre/post on the same host.
- Cross-platform: the move is purely Python module structure; no
  platform-specific code (`sys.platform`, `_shell`, symlink logic) was
  touched.

## [0.6.3] — 2026-05-18 — Monorepo bootstrap, multi-orchestrator board, bigger turn budget

Quality-of-life release on top of v0.6.2. Three feature additions (none
breaking), two reliability fixes, and a README rewrite aimed at first-time
visitors. No signature changes; no migration required.

### Added
- **`symphony-monorepo` bootstrap skill** — generic recipe that wires
  Symphony into an existing monorepo (or polyrepo): each ticket lands in
  an isolated git worktree under `.symphony/workspaces/<id>`, the
  upstream 7-stage prompts are installed, and Claude Code permissions
  are wired bidirectionally between host repo and worktree. Companion
  to `using-symphony` (operator-level) and `symphony-oneshot`
  (one-shot dispatch). Files: `skills/symphony-monorepo/SKILL.md`,
  `references/workflow-template.md`, `scripts/setup-monorepo.sh`.
- **board-viewer aggregates multiple orchestrators** —
  `tools/board-viewer/` now accepts multiple `--symphony URL` values
  and surfaces them as named, per-source toggleable pills in the UI.
  CLI accepts `--symphony URL1,URL2` (auto names `s1`, `s2`) or
  `--symphony api=URL1,web=URL2` (explicit names); same syntax works
  via `SYMPHONY_BASE`. New endpoints:
  `GET /api/symphony/sources`, source-routed
  `GET /api/symphony/<id>` and pause/resume, `POST /api/symphony/refresh`
  fan-out. Single-URL invocations remain backward compatible; toggle
  state persists in `localStorage` under `boardViewer.sourceToggles`.

### Changed
- **Default per-ticket turn budget raised 5×** — `DEFAULT_MAX_TURNS`
  20 → 100, `DEFAULT_MAX_TOTAL_TURNS` 60 → 200. Long QA / Learn phases
  on sandboxed build tooling were budget-exhausting before the worker
  could resolve transient blockers. `WORKFLOW.md`, `WORKFLOW.example.md`,
  and `WORKFLOW.file.example.md` updated so freshly copied workflows
  inherit the new ceiling; `WORKFLOW.smoke.md` keeps its intentionally
  small budget (3 / 6) to exercise the budget-exhaustion path in tests.

### Fixed
- **Claude `--add-dir` widened to project root** — narrowing
  `--add-dir` to a sub-path (e.g. `./kanban`) let state transitions
  write back but silently blocked Read/Grep into sibling directories
  under the project root, so Claude agents could not verify
  cross-service code and stalled in `Blocked`. The flag now points at
  `$SYMPHONY_WORKFLOW_DIR` so reads (any sibling) and writes (kanban)
  both work. Codex (workspace-write), Gemini (`--skip-trust`), and Pi
  already permit reads outside cwd; an inline comment documents that
  to prevent the same narrowing in other backends.
- **Backend session boundaries** — session cleanup at backend
  teardown no longer leaks across orchestrator restarts.

### Docs
- **README intro restructured for first-time visitors** (#40, #41):
  punchier tagline, "Stop juggling AI coding CLIs" value-prop paragraph,
  CTA to the 60-second mock demo, "Why Symphony?" with six concrete
  benefits, "Who is this for?" self-identification block, GitHub stars
  badge for social proof, and TUI screenshot moved above the fold with
  a one-line caption. No structural changes below the fold.
- **TUI + JSON API combined startup recipe documented** —
  this fork's TUI is the operator view and the JSON API is the
  programmatic view. README now shows the recommended single-process
  launch (`--tui` + `server.port` pinned in `WORKFLOW.md`) plus
  override notes (`--port`, dropping the `server` block).
- **Removed inaccurate "no HTML dashboard" claim** —
  `tools/board-viewer/` is the in-browser kanban (separate from the
  upstream server-rendered `/` route, which was removed). README now
  points readers at board-viewer instead of asserting no dashboard
  exists.

### Internal
- `.gitignore` housekeeping.

## [0.6.0] — 2026-05-17 — Workflow accuracy + harness upgrade

Eleven coordinated changes across the agent prompts and the orchestrator
to make ticket outcomes more predictable and the system observable. Plan
doc lives at `docs/improvements/workflow-v0.5.2.md`.

### Added — Prompt contracts (agent-visible)
- **Plan emits a Definition of Done** (`A1`): `plan.md` now requires two
  new sections — `## Acceptance Tests` (test signatures, one per AC) and
  `## Done Signals` (observable file paths, stdout substrings, exit
  codes, HTTP shapes). `qa.md` scores them in a new `## AC Scorecard`
  sub-block; missing rows fail QA. No more guessing what "done" means.
- **Rewinds scope to flagged items** (`A2` — prompt half): when the
  orchestrator dispatches a Review → In Progress or QA → In Progress
  rewind, it injects `SYMPHONY_REWIND_SCOPE` as JSON. `in-progress.md`
  step 2 instructs the agent to touch only those files; touching others
  appends a `## Scope Expansion` rationale (non-blocking).
- **Explore emits a scored reuse inventory** (`A3`):
  `reuse-inventory.md` becomes a required output with a
  `candidate | path:line | reuse_fit | adapt_cost | notes` table.
  `plan.md` gains a `reuse_from` column and requires `## Plan Rationale`
  when any `reuse_fit >= 0.7` row is rejected.
- **Review emits a dedicated Security Audit** (`B2`): `review.md` adds a
  `## Security Audit` section with exactly 7 rows (secrets,
  input-validation, sql-injection, xss, csrf, authz, rate-limit). Any
  `fail` row auto-promotes to a CRITICAL row in `## Review Findings`
  and triggers rewind.
- **Wiki entries record observability hooks** (`B3`): the Learn wiki
  template adds an `**Observability hooks:**` block under
  `## Technical Reference` (log / metric / trace anchors with
  `path:line`). `plan.md` candidate table gains an `observability`
  column so Plan declares intent up front. Both KO and EN templates
  updated.

### Added — Harness (orchestrator / hooks)
- **System-side conflict pre-check at dispatch** (`C1`): the orchestrator
  parses `## Touched Files` from every in-flight ticket and refuses to
  dispatch a candidate whose touched paths overlap. The candidate is
  moved to `Blocked` with an auto-generated `## Conflict` section. The
  agent-side conflict pre-check in `in-progress.md` step 1 is removed.
- **Adaptive token budget feedback to prompts** (`C3`): per-state EMA
  (alpha 0.3) of completion tokens persists to `.symphony/token_ema.json`
  across orchestrator restarts. Dispatch injects `SYMPHONY_TOKEN_EMA`
  and `SYMPHONY_TOKEN_BUDGET` so the agent sees both the historical
  per-stage cost and the hard cap.
- **TDD enforcement marker in after_run hook** (`B1`): the per-turn
  commit subject is prefixed `[no-test]` when the diff has production
  code outside `tests/ docs/ kanban/ .symphony/` and no paired test
  file. `review.md` step 3 scans for the marker and promotes each
  occurrence to a HIGH severity finding (docs-only turns exempted).
- **Backend stall-progress predicate is abstract** (`C2`): the meta-event
  filter that fixed OLV-002 lives on a `BaseAgentBackend` superclass via
  `is_progress_event(event)`. `ClaudeCodeBackend` and
  `CodexAppServerBackend` override; `pi.py` and `gemini.py` inherit the
  conservative default (every event counts as progress). New backends
  opt in by overriding one method.
- **`after_create` hook extracted to a versioned script** (`C4`): the
  200-line bash heredoc previously embedded in WORKFLOW.md is now
  `scripts/symphony-setup-worktree.sh`. The hook is a one-liner that
  invokes the script. Cross-platform behaviour (Git Bash on Windows
  with `mklink /J`) preserved.
- **`symphony wiki-sweep` CLI + scheduled invocation** (`C5`): new
  subcommand scans `docs/llm-wiki/` for duplicate slugs, INDEX↔file
  orphans, missing files, and entries older than 90 days. Exit code is
  non-zero on duplicate / orphan / missing-file findings. The
  orchestrator runs the sweep after every Nth `Done` transition
  (default `wiki.sweep_every_n: 10`; set 0 to disable). The Learn
  prompt is reduced to per-ticket integrity updates plus the sweep
  delegation, saving model tokens.

### Fixed
- `after_run` hook now uses a POSIX-portable `IFS=` trick
  (`NL=$(printf '\nx'); NL=${NL%x}`) so the YAML literal block parses
  cleanly. The previous `IFS='\n'` literal terminated the YAML block
  prematurely on the bare closing quote at column 0.

### Note
- This release ships the eleven items as one logical bundle because the
  prompt contracts depend on the harness-injected env vars (`A2` ↔
  orchestrator, `B1` prompt half ↔ `after_run` marker). Partial rollout
  is not supported — upgrade `WORKFLOW.md` and the package together.

## [Pre-0.6.0]

### Added
- macOS host wake-lock: while the orchestrator (and the `service start`
  detached child) is running, Symphony spawns `caffeinate -d -i -w <pid>`
  so the display and system stay awake, preventing the screen lock from
  cancelling long unattended runs. Disable with `--no-keep-awake` or set
  `system.keep_awake: false` in WORKFLOW.md. Non-macOS hosts are no-ops.

## [0.4.8] — 2026-05-16

Workspace review handoff hardening for long-running file-board workflows.
This release is a drop-in patch over 0.4.7 and is aimed at preventing
Review loops caused by stale workspace symlinks, missing per-turn commits,
and token-budget exhaustion edge cases.

### Added
- `workspace.reuse_policy` with `preserve` (default) and `refresh`.
  File-board workflows can opt into `refresh` so reused workspaces rerun
  `after_create` and repair host-backed `kanban/`, `docs/`, or `prompt/`
  links before the next agent turn.
- Example hooks now support an agent-authored commit subject via
  `.symphony/commit-message.txt`; per-turn snapshots are still stored as
  `wip:` commits so Review can inspect the latest implementation diff.

### Changed
- Successful turns now run `after_run` immediately, not only when the
  whole attempt exits. This guarantees a Review turn can see the preceding
  In Progress wip commit with `git show`.
- File-board examples hide host-owned symlink/junction roots from the
  workspace branch using `skip-worktree`, worktree-local `info/exclude`,
  and `git add -A` pathspec excludes.
- Default token budgets now use a 10M global cap with a larger 100M
  `In Progress` budget, matching the agentic workflow profile observed in
  the dograh-demo run.
- Review prompts stay concise but clarify that docs are reviewable
  deliverables; only root symlink/junction metadata for host-backed
  workflow plumbing should be ignored.

### Fixed
- Prevents Review from misclassifying host-board/docs/prompt symlink roots
  as product-code deletes or `120000` symlink blobs.
- Token-budget exhaustion no longer needs to be treated as a failure when
  the worker already advanced to the next stage.

## [0.4.7] — 2026-05-16

Board viewer gains runtime controls and the codex backend stops burning
turns on workspace-write sandbox symlink traps.

### Added
- `tools/board-viewer/` now mirrors the TUI's most-used runtime controls:
  per-card **Pause / Resume** buttons on running tickets, and the header
  refresh button now triggers an `orchestrator refresh` (poll +
  reconcile) before the local poll. `server.py` whitelists three POST
  proxies under `/api/symphony/*` (`refresh`, `<id>/pause`,
  `<id>/resume`); everything else stays read-only. Paused cards get a
  yellow-toned badge and stopped pulse dot for at-a-glance status.

### Fixed
- `codex` backend auto-injects `sandbox_workspace_write.writable_roots`
  for symlinked host paths so workers no longer burn turns repeating
  "쓰기 불가" when `hooks.after_create` symlinks repo dirs (kanban/,
  docs/, …) into the workspace. Targets are also exported as
  `SYMPHONY_CODEX_WRITABLE_ROOTS` so wrapper scripts can forward the
  same override. No-op when the sandbox is not `workspace-write`.

## [0.4.3] — 2026-05-16

Managed background service launch, stricter default run serialization, and
cleaner repo-local learning docs. Drop-in over 0.4.2; existing `symphony
./WORKFLOW.md --port ...` and `symphony tui` flows still work, while normal
headless operation can now use `symphony service ...`.

### Added
- `agent.auto_merge_capture_untracked` (default `[]`, **opt-in**) — list
  of host-repo paths whose currently-untracked files are folded into the
  same auto-merge commit on Done. Closes the gap where
  `hooks.after_create` installs host directories as **symlinks inside
  the agent workspace**: the agent writes files via the symlink (so
  they land in the host repo's real directories), but the
  `symphony/<ID>` branch only sees the symlink as a single blob, so the
  branch diff never reports the agent's per-ticket notes (e.g.
  `docs/<ID>/*`). Listing those host paths here lets auto-merge
  `git add` them alongside the branch-side checkout, producing one
  cohesive commit. Distinct from `auto_merge_exclude_paths` (which
  controls what is *skipped from branch-side checkout*); capture is
  *additive on the host side*. Default empty so existing deployments
  are unchanged.
- `symphony service start/status/stop/restart/logs` — a managed background
  launcher for the orchestrator plus `tools/board-viewer/`, with per-workflow
  run-state under `.symphony/run/<workflow-hash>.json`. It refuses to start the
  same `WORKFLOW.md` a second time on another port, runs without shell/batch
  wrappers, and uses platform-aware process cleanup for macOS/Linux/Windows.

### Changed
- Default Symphony runs now serialize by default with
  `agent.max_concurrent: 1`, keeping dispatch FIFO unless the operator
  explicitly raises the concurrency cap.
- The llm-wiki reference set now lives under `docs/llm-wiki/`, matching the
  prompt and gitignore guidance used by Explore/Learn stages.

## [0.4.2] — 2026-05-16

Builtin auto-merge on Done, board-viewer launcher integration, and a
StreamReader limit fix that unblocks long agent turns. Drop-in over
0.4.1; auto-merge is ON by default but safe-by-default (dirty host or
missing branch skips silently).

### Added
- `agent.auto_merge_on_done` (default **true**) — when a ticket reaches
  Done, fold the `symphony/<ID>` branch into the host repo's
  development branch as one selective-apply commit. Paths in
  `agent.auto_merge_exclude_paths` (default
  `kanban/llm-wiki/prompt/docs`) are stripped first so the workspace
  symlinks that `hooks.after_create` installs never reach the host
  repo. `agent.auto_merge_target_branch` defaults to `""` = the host
  repo's currently-checked-out branch.
- `tui-open.sh` now auto-starts `tools/board-viewer/server.py` in the
  background at `http://127.0.0.1:8765/` when the workflow ships one.
  Skipped silently if the port is held or the file is absent.
- `src/symphony/auto_merge.py` — new module owning the selective-apply
  flow with five outcome events: `auto_merge_completed`,
  `auto_merge_skipped_dirty`, `auto_merge_skipped_missing_branch`,
  `auto_merge_nothing_to_apply`, `auto_merge_failed`.
- Learn-stage wiki entries now open with a **beginner explainer block**
  (`## 감 잡기` in Korean, `## Getting the Feel` in English) ahead of
  the existing Summary / Invariants / Files / Decision-log technical
  reference. Same file, two layered audiences — PMs and 기획자 land on
  the beginner block, engineers scroll past it. The prompt enforces the
  tutor shape: 3-5 step core flow, exactly five plain-language terms,
  one realistic scenario, one-sentence takeaway, and a "ready to go
  deeper" pointer. Branch is `{% if language == 'ko' %}` keyed on the
  same `{{ language }}` env that drives the chrome/doc directive, so
  switching the TUI language (or `SYMPHONY_LANG`) flips both halves of
  the wiki entry in lockstep. Both `docs/symphony-prompts/file/stages/learn.md`
  and `docs/symphony-prompts/linear/stages/learn.md` updated.

### Fixed
- `claude_code`, `pi`, `gemini` backends now spawn their subprocess with
  `limit=10 MiB` on the asyncio `StreamReader`, matching `codex`. The
  asyncio default of 64 KiB was raising `LimitOverrunError` on
  stream-json events whose `result`/tool-use payload exceeded that on a
  single line, dropping the rest of the turn into `stalled_session`
  recovery. Caught on a live IB-002 turn before the fix landed.
- `_on_worker_exit(reason="normal")` at Done now fires
  `auto_merge_on_done`, `after_done` user hook, and `workspace.remove`
  inline. Previously those only ran on the reconcile-driven termination
  path; a worker that finished cleanly at Done was popped from
  `_running` *before* the next reconcile cycle, so the entire
  terminal-state post-processing was silently skipped — the host repo
  never saw the auto-merge commit and the workspace lingered.
  `_reconcile_running` remains the safety net for stale workers.

### Tests
- `tests/test_auto_merge.py` — five scenarios: happy path,
  dirty host, missing branch, implicit current-branch target,
  all-paths-excluded. Full suite: **353 passed, 6 skipped**.

## [0.4.1] — 2026-05-16

Browser HUD for headless operators, plus i18n cleanup for the
prompt-base templates. No breaking changes — drop-in over 0.4.0.

### Added
- `tools/board-viewer/` — vanilla HTML/CSS/JS + Python-stdlib browser
  HUD for Symphony kanban boards. Read-only, runs alongside the
  headless orchestrator and the textual TUI without conflict. Two
  modes: **live** proxies `/api/v1/state` every 5s (setTimeout-recursive
  polling avoids overlapping cycles); **file-only** scans `kanban/*.md`
  when Symphony is down.
- `tools/board-viewer/board-viewer-open.sh` — launcher with kanban
  auto-discovery (`$CWD/kanban` → env → CLI flag) and python3.11+
  selection.
- Progress mirror (`WORKFLOW-PROGRESS.md`) now advertises a clickable
  board-viewer URL header. Defaults to `http://127.0.0.1:8765/`
  (board-viewer-open.sh default port); override with the
  `SYMPHONY_BOARD_URL` env var; disable with `SYMPHONY_BOARD_URL=""`.

### Changed
- `docs/symphony-prompts/{file,linear}/base.md` now branch the
  "Audience & writing style" block on `{{ language }}`. English operators
  (the default) see a `**What** / **Why** / **As-Is → To-Be**` Plain-language
  header; Korean operators (`tui.language: ko`, `SYMPHONY_LANG=ko`, or `L`
  hotkey) keep the existing `**무엇** / **왜** / **As-Is → To-Be**` block.
  The doc-language preamble and the prompt body are now consistent under
  both defaults.

### Docs
- Add `CHANGELOG.md` mirroring GitHub Releases through v0.4.0.
- `llm-wiki/agent-observability.md`: drop the dated "fixed in 0.3.3"
  parenthetical from the stall-signature table — the behavior is now
  baseline, not historical.

### Security
- Board viewer sanitizes ticket markdown via DOMPurify before insertion
  (kanban .md is agent-authored, prompt-injection surface). `<script>`,
  `<iframe>`, `on*=` handlers are explicitly forbidden.
- Path-traversal defense on both static and kanban routes in
  `tools/board-viewer/server.py`.

## [0.4.0] — 2026-05-16

First release with day-one Windows support, a lifecycle hook surface, and
a per-ticket git workspace model. The 7-stage workflow becomes the
supported default; headless runs leave a human-readable progress trail.

### Added
- Cross-platform Windows support: dispatch pipeline, hooks, and host-board
  sync via directory junction + `claude --add-dir`.
- `after_done` lifecycle hook plus `qa.boot` and `qa.regression_budget`
  config keys, all surfaced in `WORKFLOW.md`.
- Per-ticket workspaces default to a git worktree of the host repo,
  with a one-commit-per-ticket guarantee on the issue branch.
- `WORKFLOW-PROGRESS.md` mirror so headless runs can be tailed without
  attaching a TUI.
- `docs/skills/` cross-platform compatibility reference.

### Changed
- 7-stage prompts (Todo / Explore / In Progress / Review / QA / Learn /
  Done) become the supported default.
- Review now rewinds to In Progress on MEDIUM findings, not just
  HIGH/CRITICAL.
- Operator skills (`using-symphony`, `symphony-oneshot`) resolve from
  any working directory.

### Fixed
- Windows hook execution and test isolation.
- `claude` backend: success-result parsing; continuation turn budget cap.
- Hook failure output surfaced instead of swallowed.
- Operator pause (Shift+P) persists across worker exits.
- Auto-commit and `basesha` scoped to the workspace.

## [0.3.4] — 2026-05-11

Turns the ticket-order rule from an implementation detail into an
operator-visible contract.

### Added
- Shift+P TUI hotkey to pause/resume the focused running worker.
- Stage-specific prompt loading from `docs/symphony-prompts/{tracker}/stages/*.md`.

### Fixed
- Dispatch sorts candidates by stable ticket registration suffix with
  `created_at` fallback, so newer or higher-priority work cannot jump
  ahead of earlier tickets in single-slot workflows.
- Hydrates blocker state from current ticket files so stale `blocked_by`
  metadata cannot let dependent work outrun its blocker.

## [0.3.3] — 2026-05-11

Safer long-running workflows: phase isolation, stricter retry/slot
handling, clearer TUI state, stronger stall detection.

### Added
- Workspace snapshot at Done: `agent.auto_commit_on_done` (default `true`)
  produces a single commit named `<identifier>: <title>`.
- Review → In Progress rewind for CRITICAL/HIGH review findings, parallel
  to the existing QA → In Progress failure loop.
- `is_rewind` prompt context so agents can distinguish a workflow rewind
  from a normal retry.

### Changed
- Rebuilds the agent backend on each phase transition so stages do not
  silently inherit prior conversation context.

### Fixed
- Worker cleanup races that could leak a running slot or let a stale
  done callback eject a live replacement worker.
- Stall timer no longer reset by claude API tool-result echoes or
  keepalive-style events; only real model progress advances the clock.
- Retry-pending tickets count against capacity, preventing a sibling
  ticket from starting during the continuation retry delay window.
- macOS/Textual child-process hangs reduced via a safer process-wait
  helper.

## [0.3.0] — 2026-05-10 — TUI quality of life + auto-archive

First release after the Textual TUI rewrite.

### Added
- Textual rewrite of the Kanban board: real focus, modals, mouse handling.
- Dense defaults: compact one-line cards, lane pagination (`t`/`T`),
  always-on detail pane.
- `L` hotkey: toggle TUI chrome language (en ↔ ko) without restart.
- `a` hotkey: archive the focused terminal-state card.
- `[` / `]` hotkey: park focus inside the detail pane.
- Auto-archive sweep: terminal-state tickets older than
  `tracker.archive_after_days` (default 30, `0` disables) move to
  `tracker.archive_state` on each poll tick. Works on Linear and file
  trackers.
- `TrackerClient.update_state(issue, target_state)` — first mutation
  method on the tracker protocol.
- Doctor: pi-auth preflight check.
- Plain-Korean header policy with stage-specific length caps (overflow
  → `docs/<id>/<stage>/details.md`).

### Changed
- File-tracker workspaces symlink `kanban/` `docs/` `llm-wiki/` back to
  the host so agent edits land in the right place.
- `SYMPHONY_WORKFLOW_DIR` env var injected into hooks so cloned workspaces
  can resolve back to the host repo.

## [0.1.0] — 2026-05-09 — symphony-multi-agent

First public release of the multi-agent fork.

### Added
- Four agent backends behind one Protocol: `agent.kind: codex | claude |
  gemini | pi`.
- Seven-stage production pipeline baked into the default prompt: Todo →
  Explore → In Progress → Review → QA → Learn → Done.
- CLI Kanban TUI on `rich`: live status indicators, per-stage column
  descriptions, per-card token breakdown, EN/KO chrome via `SYMPHONY_LANG`.
- File-based tracker — no Linear or external board required.
- Mock backend (`python -m symphony.mock_codex`) for zero-install demos.
- Per-state concurrency caps, `$VAR`/`~` expansion, dynamic WORKFLOW
  reload, structured stderr logging, `symphony doctor`.

[Unreleased]: https://github.com/cskwork/oh-my-symphony/compare/v0.21.0...HEAD
[0.21.0]: https://github.com/cskwork/oh-my-symphony/compare/v0.20.1...v0.21.0
[0.20.1]: https://github.com/cskwork/oh-my-symphony/compare/v0.20.0...v0.20.1
[0.20.0]: https://github.com/cskwork/oh-my-symphony/compare/v0.19.1...v0.20.0
[0.19.1]: https://github.com/cskwork/oh-my-symphony/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/cskwork/oh-my-symphony/compare/v0.18.2...v0.19.0
[0.18.2]: https://github.com/cskwork/oh-my-symphony/compare/v0.18.1...v0.18.2
[0.18.1]: https://github.com/cskwork/oh-my-symphony/compare/v0.18.0...v0.18.1
[0.18.0]: https://github.com/cskwork/oh-my-symphony/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/cskwork/oh-my-symphony/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.16.0
[0.15.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.15.0
[0.14.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.14.0
[0.13.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.13.0
[0.12.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.12.0
[0.11.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.11.0
[0.10.1]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.10.1
[0.10.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.10.0
[0.9.3]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.9.3
[0.9.2]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.9.2
[0.9.1]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.9.1
[0.9.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.9.0
[0.4.8]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.8
[0.4.7]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.7
[0.4.3]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.3
[0.4.2]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.2
[0.4.1]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.1
[0.4.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.4.0
[0.3.4]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.3.4
[0.3.3]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.3.3
[0.3.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.3.0
[0.1.0]: https://github.com/cskwork/oh-my-symphony/releases/tag/v0.1.0
