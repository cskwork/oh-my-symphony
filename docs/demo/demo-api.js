/*
 * The practice board's back end, inside the browser tab.
 *
 * `scripts/build_site.py` publishes the real web board next to this file and
 * writes `scenario.js` (sample tickets, scripted turns, patches) from
 * `symphony.demo`. This script answers the board's `/api/v1` calls from that
 * scenario: tickets move on a clock, two at a time, the way `symphony demo`
 * runs them. Nothing leaves the tab. State lives in sessionStorage, so a
 * reload keeps the board and a new tab starts fresh.
 */
(function () {
  'use strict';

  const API = '/api/v1';
  const STORE = 'symphony.demo.v1';
  const STEP_MS = 2500;
  const CAPACITY = 2;
  const { tickets: SPECS, custom: CUSTOM, turnDone } = window.SYMPHONY_DEMO;
  const LANGS = Object.keys(turnDone);
  const COLUMNS = [
    ['Todo', false, 'Triage; route to In Progress'],
    ['In Progress', false, 'Plan + TDD implementation + self-critique'],
    ['Verify', false, 'Review + QA + Merge Gate'],
    ['Document', false, 'Docs + wiki write-back; Done unless intervention'],
    ['Human Review', true, 'Manual intervention or explicit review before Done'],
    ['Done', true, 'Verified complete'],
    ['Blocked', true, ''],
    ['Archive', true, 'Auto-archived after 30 days idle'],
  ].map(([name, terminal, description]) => ({ name, terminal, description, has_prompt: false }));
  const ACTIVE = COLUMNS.filter((c) => !c.terminal).map((c) => c.name);

  // A Korean browser starts in Korean; `?lang=` and an earlier choice win.
  try {
    if (!localStorage.getItem('symphony.lang') && /^ko/i.test(navigator.language || '')) {
      localStorage.setItem('symphony.lang', 'ko');
    }
  } catch (_err) { /* storage blocked: the board starts in English */ }

  const lang = () => (window.i18n && LANGS.includes(window.i18n.lang) ? window.i18n.lang : 'en');
  const iso = (ms) => (ms == null ? null : new Date(ms).toISOString());
  const both = (fn) => Object.fromEntries(LANGS.map((code) => [code, fn(code)]));

  class Refusal extends Error {
    constructor(status, code, message) {
      super(message);
      this.status = status;
      this.code = code;
    }
  }
  const notHere = () => new Refusal(409, 'practice_board', lang() === 'ko'
    ? '연습용 화면에서는 사용할 수 없습니다. 설치한 보드에서는 사용할 수 있습니다.'
    : 'Not available on the practice board. It works on an installed board.');
  const unknown = (id) => new Refusal(404, 'issue_not_found', `unknown issue ${id}`);

  // ---------- Tickets ----------

  let db = null;

  // Replace the stand-ins of the visitor's own ticket.
  function fill(ticket, code, text, round) {
    return String(text)
      .replaceAll(CUSTOM.id, ticket.id)
      .replaceAll(CUSTOM.title, ticket.title[code])
      .replaceAll(CUSTOM.round, String(round || 1));
  }

  const specOf = (ticket) => SPECS[ticket.id] || SPECS[CUSTOM.id];
  const copyOf = (ticket, code) => specOf(ticket).copy[code];
  const find = (id) => db.tickets.find((t) => t.id === id);
  const isActive = (state) => ACTIVE.includes(state);

  function seedTicket(id, now) {
    const spec = SPECS[id];
    return {
      id,
      title: both((code) => spec.copy[code].title),
      body: both((code) => spec.copy[code].description),
      state: 'Todo',
      priority: spec.priority,
      labels: ['demo'],
      blockedBy: spec.blocked_by,
      request: '',
      agent: 'demo',
      created: now,
      updated: now,
      rounds: 0,
      roundsDone: 0,
      failed: 0,
      checks: null,
      paused: false,
      turn: null,
      runs: [],
    };
  }

  function turnFor(ticket) {
    if (ticket.state === 'Todo') return 'todo';
    if (ticket.state === 'Verify') return 'verify';
    if (ticket.state === 'Document') return ticket.rounds ? 'document_again' : 'document';
    if (ticket.failed === 1 && !ticket.checks) return 'fix';
    if (ticket.rounds > ticket.roundsDone) return 'feedback';
    return 'build';
  }

  function startTurn(ticket, now) {
    const key = turnFor(ticket);
    if (!ticket.runs.length || ticket.runs[0].end) {
      ticket.runs.unshift({ id: `practice-${ticket.id}-${ticket.runs.length + 1}`, start: now, end: null, turns: [], state: ticket.state });
    }
    const run = ticket.runs[0];
    run.turns.push({ key, lane: ticket.state, start: now, end: null });
    ticket.turn = { key, start: now, end: now + copyOf(ticket, 'en').turns[key].steps.length * STEP_MS };
  }

  function finishTurn(ticket) {
    const { key, end } = ticket.turn;
    const run = ticket.runs[0];
    run.turns[run.turns.length - 1].end = end;
    const plan = copyOf(ticket, 'en').turns[key];
    const failing = key === 'build' && plan.failure && !ticket.failed;
    for (const code of LANGS) {
      const turn = copyOf(ticket, code).turns[key];
      ticket.body[code] += `\n\n${fill(ticket, code, turn.sections, ticket.rounds).trim()}`;
      if (failing) ticket.body[code] += `\n\n${turn.failure.trim()}`;
    }
    if (key === 'feedback') ticket.roundsDone = ticket.rounds;
    if (failing) ticket.failed = 1;
    else {
      if (ticket.state === 'In Progress') ticket.checks = { at: end };
      ticket.state = plan.next;
    }
    ticket.turn = null;
    ticket.updated = end;
    run.state = ticket.state;
    if (isActive(ticket.state)) startTurn(ticket, end);
    else {
      run.end = end;
      if (ticket.state === 'Done') ticket.merged = end;
    }
  }

  function stopRun(ticket, now) {
    if (!ticket.turn) return;
    ticket.turn = null;
    Object.assign(ticket.runs[0], { end: now, state: ticket.state });
  }

  const openBlockers = (ticket) => ticket.blockedBy.filter((id) => {
    const other = find(id);
    return !other || other.state !== 'Done';
  });

  // Hand free agents the next ready tickets.
  function dispatch(at) {
    let running = db.tickets.filter((t) => t.turn).length;
    const ready = db.tickets.filter((t) => isActive(t.state) && !t.turn && !openBlockers(t).length);
    ready.sort((a, b) => (a.priority ?? 9) - (b.priority ?? 9));
    for (const ticket of ready) {
      if (running >= CAPACITY) break;
      startTurn(ticket, Math.max(at, ticket.updated));
      running += 1;
    }
  }

  // Catch the board up with the clock, one finished turn after another.
  function tick() {
    const now = Date.now();
    for (;;) {
      const due = db.tickets.filter((t) => t.turn && !t.paused && t.turn.end <= now);
      if (!due.length) break;
      due.sort((a, b) => a.turn.end - b.turn.end);
      const at = due[0].turn.end;
      finishTurn(due[0]);
      dispatch(at);
    }
    dispatch(now);
    save();
  }

  // The visitor arrives a moment into the work: one ticket is merged, one waits
  // for a decision, and two agents are busy.
  function seed() {
    const now = Date.now();
    db = { seq: 0, tickets: Object.keys(SPECS).filter((id) => id !== CUSTOM.id).map((id) => seedTicket(id, now - 60000)) };
    const playTo = (ticket, stop, at) => {
      startTurn(ticket, at);
      while (ticket.turn && ticket.state !== stop) finishTurn(ticket);
    };
    playTo(find('DEMO-1'), null, now - 58000);
    playTo(find('DEMO-3'), null, now - 32000);
    tick();
  }

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(db)); } catch (_err) { /* the tab keeps its copy */ }
  }

  function load() {
    try { db = JSON.parse(sessionStorage.getItem(STORE)); } catch (_err) { db = null; }
    if (!db || !Array.isArray(db.tickets)) seed();
  }

  // ---------- Payloads ----------

  function liveOf(ticket) {
    if (!ticket.turn) return null;
    const { key, start } = ticket.turn;
    const steps = copyOf(ticket, lang()).turns[key].steps;
    const step = Math.max(0, Math.min(steps.length - 1, Math.floor((Date.now() - start) / STEP_MS)));
    return {
      status: 'running',
      issue_id: ticket.id,
      issue_identifier: ticket.id,
      state: ticket.state,
      agent_kind: 'demo',
      turn_count: ticket.runs[0].turns.length,
      tokens: { input_tokens: 0, output_tokens: 0, total_tokens: 0 },
      last_message: steps[step],
      last_event_at: iso(start + step * STEP_MS),
      paused: ticket.paused,
      started_at: iso(ticket.runs[0].start),
    };
  }

  function attentionOf(ticket) {
    if (ticket.paused) return { kind: 'paused', label: 'Paused', message: null };
    if (isActive(ticket.state) && !ticket.turn && openBlockers(ticket).length) {
      return { kind: 'blocked_dependency', label: 'Blocked dependency', message: openBlockers(ticket).join(', ') };
    }
    return null;
  }

  const blockersOf = (ticket) => ticket.blockedBy.map((id) => ({ identifier: id, state: find(id) ? find(id).state : null }));

  function card(ticket) {
    return {
      identifier: ticket.id,
      title: ticket.title[lang()],
      state: ticket.state,
      priority: ticket.priority,
      labels: ticket.labels,
      skills: [],
      agent_kind: ticket.agent,
      last_agent_kind: '',
      request: ticket.request,
      blocked_by: blockersOf(ticket),
      attention: attentionOf(ticket),
      created_at: iso(ticket.created),
      updated_at: iso(ticket.updated),
    };
  }

  function board() {
    const live = {};
    for (const ticket of db.tickets) if (ticket.turn) live[ticket.id] = liveOf(ticket);
    return {
      board: {
        name: lang() === 'ko' ? '메모 앱 (예시)' : 'Notes app (sample)',
        tracker_kind: 'file',
        read_only: false,
        default_agent_kind: 'demo',
        demo: 'browser',
        demo_home: '../',
        agent_kinds: ['demo'],
        pm_available: false,
        components: { pm: false, release: false, chat: false },
      },
      columns: COLUMNS,
      issues: db.tickets.map(card),
      live,
    };
  }

  function decisionOf(ticket) {
    if (ticket.turn) return { status: 'running', code: 'running' };
    if (ticket.state === 'Done') return { status: 'successful', code: 'terminal_success' };
    if (!isActive(ticket.state)) return { status: 'needs_action', code: 'terminal_needs_action' };
    if (openBlockers(ticket).length) return { status: 'waiting', code: 'waiting_dependency' };
    return { status: 'waiting', code: 'waiting_global_capacity' };
  }

  function scheduleNode(ticket) {
    return {
      identifier: ticket.id,
      title: ticket.title[lang()],
      exists: true,
      state: ticket.state,
      priority: ticket.priority,
      scope: 'request',
      cycle: false,
      decision_drifted: false,
      blocked_by: blockersOf(ticket).map((b) => ({ ...b, resolved: b.state === 'Done' })),
      unlocks: db.tickets.filter((t) => t.blockedBy.includes(ticket.id)).map((t) => t.id),
      decision: decisionOf(ticket),
      queue_rank: null,
      wave: null,
      starvation_promoted: false,
      retry: null,
    };
  }

  function detail(ticket) {
    return {
      ...card(ticket),
      description: ticket.body[lang()],
      frontmatter: {},
      live: liveOf(ticket),
      scheduling: { available: true, stale: false, generated_at: iso(Date.now()), node: scheduleNode(ticket) },
      budgets: { available: false, items: [] },
      artifacts: [],
    };
  }

  function handoffNote(body) {
    const raw = String(body || '');
    const matches = [...raw.matchAll(/^##\s+Human Review\s*$/gim)];
    if (!matches.length) return '';
    const last = matches[matches.length - 1];
    const rest = raw.slice(last.index + last[0].length);
    const next = rest.search(/^##\s/m);
    const section = (next === -1 ? rest : rest.slice(0, next)).trim();
    return section.replace(/^###\s+Intervention Required\s*\n+/i, '').trim();
  }

  function review(ticket) {
    const copy = copyOf(ticket, lang());
    const done = Boolean(ticket.merged) && ticket.state === 'Done';
    const ready = Boolean(ticket.checks) && copy.files.length;
    const sum = (key) => copy.files.reduce((total, file) => total + file[key], 0);
    return {
      identifier: ticket.id,
      // What the last turn asked, as the server reads it from the ticket.
      handoff: ticket.state === 'Human Review' ? handoffNote(ticket.body[lang()]) : '',
      checks: ticket.checks ? [{
        lane: 'in progress',
        command: 'python -m unittest discover -s tests',
        passed: true,
        timed_out: false,
        exit_code: 0,
        duration_ms: null,
        at: iso(ticket.checks.at),
        failed_before: ticket.failed,
      }] : [],
      changes: ready ? {
        branch: `symphony/${ticket.id}`,
        target: 'main',
        base: 'main',
        merged: done,
        total: { files: copy.files.length, insertions: sum('insertions'), deletions: sum('deletions') },
        files: copy.files.map((file) => ({ ...file, path: fill(ticket, lang(), file.path) })),
      } : null,
    };
  }

  function runRow(ticket, run) {
    const status = run.end ? 'normal' : 'active';
    return {
      run_id: run.id,
      issue_id: ticket.id,
      identifier: ticket.id,
      title: ticket.title[lang()],
      state: run.state,
      attempt: null,
      attempt_kind: 'initial',
      agent_kind: 'demo',
      status,
      started_at: iso(run.start),
      updated_at: iso(run.end || ticket.updated),
      completed_at: iso(run.end),
      workspace_path: `workspaces/${ticket.id}`,
      branch_name: `symphony/${ticket.id}`,
      commit_sha: null,
      tokens: { input: 0, cache: 0, output: 0, total: 0 },
      failure_class: null,
      failure_message: null,
    };
  }

  const allRuns = () => db.tickets
    .flatMap((ticket) => ticket.runs.map((run) => ({ ticket, run })))
    .sort((a, b) => b.run.start - a.run.start);

  function runDetail(id) {
    const found = allRuns().find(({ run }) => run.id === id);
    if (!found) throw new Refusal(404, 'run_not_found', `unknown run ${id}`);
    const { ticket, run } = found;
    const events = [];
    const add = (event_type, at, payload) => events.push({ event_id: events.length + 1, event_type, created_at: iso(at), payload });
    add('run_started', run.start, { state: run.turns[0].lane });
    run.turns.forEach((turn, index) => {
      if (index) add('phase_transition', turn.start, { from_state: run.turns[index - 1].lane, to_state: turn.lane, is_rewind: turn.key === 'fix', turn: index + 1 });
      add('turn_started', turn.start, { state: turn.lane, turn: index + 1 });
      if (turn.end) add('turn_completed', turn.end, { turn: index + 1 });
    });
    if (run.end) add('run_completed', run.end, { state: run.state, status: 'normal' });
    return { run: runRow(ticket, run), events };
  }

  function stats(days) {
    const runs = allRuns();
    const turns = runs.flatMap(({ run }) => run.turns);
    const done = db.tickets.filter((t) => t.state === 'Done');
    const mean = (values) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length / 100) / 10 : 0);
    const today = new Date();
    const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    return {
      days,
      totals: { in: 0, cache: 0, out: 0, total: 0, turns: turns.length, runs: runs.filter(({ run }) => run.end).length, done: done.length },
      by_day: [{ date, total: 0, turns: turns.length, done: done.length }],
      by_state: ACTIVE.map((lane) => {
        const here = turns.filter((turn) => turn.lane === lane);
        return {
          state: lane.toLowerCase(),
          total_tokens: 0,
          turns: here.length,
          runs: 0,
          avg_run_seconds: 0,
          avg_dwell_seconds: mean(here.filter((turn) => turn.end).map((turn) => turn.end - turn.start)),
          rewinds_in: lane === 'In Progress' ? here.filter((turn) => turn.key === 'fix').length : 0,
          rewinds_out: lane === 'Verify' ? turns.filter((turn) => turn.key === 'fix').length : 0,
          contract_failures: 0,
        };
      }),
      gates: { contract_failure: 0, reopen_budget: 0, backend_fallback: 0, rewinds: turns.filter((turn) => turn.key === 'fix').length, top_contract_misses: [] },
      by_agent: [{ agent: 'demo', total_tokens: 0, turns: turns.length, runs: runs.length }],
      cycle: { done_tickets: done.length, avg_seconds: mean(done.filter((t) => t.merged && t.runs.length).map((t) => t.merged - t.runs[t.runs.length - 1].start)) },
      live: {
        running: db.tickets.filter((t) => t.turn).length,
        retrying: 0,
        session_totals: { input_tokens: 0, cache_input_tokens: 0, output_tokens: 0, total_tokens: 0, seconds_running: 0 },
      },
    };
  }

  // ---------- Git page ----------

  const commitId = (ticket) => {
    let hash = 7;
    for (const char of ticket.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return hash.toString(16).padStart(8, '0').repeat(5);
  };
  const withBranch = () => db.tickets.filter((t) => t.checks);

  function commitOf(ticket) {
    const sha = commitId(ticket);
    return {
      sha,
      short_sha: sha.slice(0, 7),
      author: 'Symphony demo',
      date: iso(ticket.merged || ticket.updated),
      refs: [`symphony/${ticket.id}`],
      subject: `${ticket.id}: ${ticket.title[lang()]}`,
    };
  }

  function taskBranches() {
    return {
      target_branch: 'main',
      auto_merge_enabled: true,
      auto_merge_push_target: false,
      merge_delivery: 'local-only',
      branches: withBranch().map((ticket) => ({
        branch: `symphony/${ticket.id}`,
        identifier: ticket.id,
        merged: ticket.state === 'Done',
        ahead: ticket.state === 'Done' ? 0 : 1,
        behind: 0,
        last_commit: commitOf(ticket),
        ticket: { identifier: ticket.id, title: ticket.title[lang()], state: ticket.state },
        running: Boolean(ticket.turn),
      })),
      note: null,
    };
  }

  function byBranch(branch) {
    const ticket = withBranch().find((t) => `symphony/${t.id}` === branch);
    if (!ticket) throw new Refusal(404, 'branch_not_found', `unknown branch ${branch}`);
    return ticket;
  }

  function diff(params) {
    const commit = params.get('commit');
    const ticket = commit ? withBranch().find((t) => commitId(t) === commit) : byBranch(params.get('branch'));
    if (!ticket) throw new Refusal(404, 'commit_not_found', `unknown commit ${commit}`);
    let patch = fill(ticket, lang(), copyOf(ticket, lang()).patch);
    const path = params.get('path');
    if (path) patch = patch.split(/^(?=diff --git )/m).filter((part) => part.startsWith(`diff --git a/${path} `)).join('');
    return { branch: `symphony/${ticket.id}`, target: 'main', commit, patch, truncated: false };
  }

  function compare(params) {
    const ticket = byBranch(params.get('branch'));
    const { files, total } = review(ticket).changes;
    return {
      branch: `symphony/${ticket.id}`,
      target: params.get('target') || 'main',
      ahead: ticket.state === 'Done' ? 0 : 1,
      behind: 0,
      merged: ticket.state === 'Done',
      commits: [commitOf(ticket)],
      commits_truncated: false,
      stat: { files, total },
    };
  }

  // ---------- Changes the visitor makes ----------

  function text(value, name) {
    if (typeof value !== 'string' || !value.trim()) throw new Refusal(400, 'invalid_request', `${name} must not be empty`);
    return value.trim();
  }

  function create(body) {
    const title = text(body.title, 'title');
    let id = body.identifier;
    if (!id) do { db.seq += 1; id = `TASK-${db.seq}`; } while (find(id));
    if (find(id)) throw new Refusal(409, 'issue_exists', `${id} already exists`);
    const now = Date.now();
    const ticket = {
      ...seedTicket(CUSTOM.id, now),
      id,
      title: both(() => title),
      body: both(() => String(body.description || '')),
      labels: body.labels || [],
      priority: body.priority ?? null,
      blockedBy: body.blocked_by || [],
      request: body.request || '',
      state: body.state || 'Todo',
      agent: '',
    };
    db.tickets.push(ticket);
    tick();
    return { identifier: id, state: ticket.state };
  }

  function patch(ticket, body) {
    const now = Date.now();
    if ('title' in body) {
      const title = text(body.title, 'title');
      ticket.title = both(() => title);
    }
    if ('description' in body) {
      const before = ticket.body[lang()].replace(/\s+$/, '');
      const after = String(body.description);
      if (after.startsWith(before)) {
        const added = after.slice(before.length);
        for (const code of LANGS) ticket.body[code] += added;
        if (/^## Review feedback$/m.test(added)) ticket.rounds += 1;
      } else ticket.body = both(() => after);
    }
    if ('priority' in body) ticket.priority = body.priority;
    if ('labels' in body) ticket.labels = body.labels;
    if ('blocked_by' in body) ticket.blockedBy = body.blocked_by;
    if ('request' in body) ticket.request = body.request;
    if ('agent_kind' in body) ticket.agent = body.agent_kind;
    if ('state' in body && body.state !== ticket.state) {
      if (!COLUMNS.some((c) => c.name === body.state)) throw new Refusal(400, 'invalid_state', `unknown state ${body.state}`);
      ticket.state = body.state;
      ticket.paused = false;
      stopRun(ticket, now);
      ticket.merged = body.state === 'Done' ? now : null;
    }
    ticket.updated = now;
    tick();
    return detail(ticket);
  }

  function pause(ticket, paused) {
    const now = Date.now();
    if (ticket.turn && paused && !ticket.paused) ticket.pausedAt = now;
    if (ticket.turn && !paused && ticket.paused) {
      ticket.turn.start += now - ticket.pausedAt;
      ticket.turn.end += now - ticket.pausedAt;
    }
    ticket.paused = paused;
    save();
    return { ok: true };
  }

  // ---------- Routes ----------

  const agentPolicy = {
    kind: 'demo', max_concurrent_agents: CAPACITY, max_turns: 100, max_attempts: 3, scheduling_policy: 'fifo',
    feature_base_branch: '', auto_merge_target_branch: '', auto_merge_on_done: true, auto_merge_push_target: false,
    merge_delivery: 'local-only', stage_contracts: 'auto', stage_contracts_enabled: true,
  };

  const routes = [
    ['GET', /^\/board$/, board],
    ['GET', /^\/projects$/, () => ({ projects: [], current: { id: null, name: board().board.name, repo_path: 'notes-app', workflow_path: 'notes-app/WORKFLOW.md', board_path: 'notes-app/kanban', registered: false } })],
    ['GET', /^\/requests$/, () => ({
      available: true, reason: null, tracker_kind: 'file', generated_at: iso(Date.now()), stale: false, decision_drifted: false, policy: 'fifo',
      requests: db.tickets.map((ticket) => ({
        kind: 'ticket', id: ticket.id, node_count: 1, longest_unresolved_chain_nodes: null,
        counts: { running: 0, ready: 0, waiting: 0, retrying: 0, successful: 0, needs_action: 0, [decisionOf(ticket).status]: 1 },
      })),
    })],
    ['GET', /^\/requests\/schedule$/, (_m, _b, params) => {
      const ticket = find(params.get('id'));
      if (!ticket) throw unknown(params.get('id'));
      const node = scheduleNode(ticket);
      return {
        available: true, reason: null, stale: false, decision_drifted: false, generated_at: iso(Date.now()), policy: 'fifo',
        request: { kind: 'ticket', id: ticket.id }, nodes: [node], edges: [], cycles: [],
        summary: { counts: { [node.decision.status]: 1 }, longest_unresolved_chain_nodes: null },
      };
    }],
    ['POST', /^\/issues$/, (_m, body) => create(body)],
    ['GET', /^\/issues\/([^/]+)$/, (m) => detail(m)],
    ['PATCH', /^\/issues\/([^/]+)$/, (m, body) => patch(m, body)],
    ['DELETE', /^\/issues\/([^/]+)$/, (m) => { db.tickets = db.tickets.filter((t) => t !== m); tick(); return { deleted: m.id }; }],
    ['GET', /^\/issues\/([^/]+)\/review$/, (m) => review(m)],
    ['POST', /^\/([^/]+)\/pause$/, (m) => pause(m, true)],
    ['POST', /^\/([^/]+)\/resume$/, (m) => pause(m, false)],
    ['POST', /^\/([^/]+)\/skip-document$/, (m) => patch(m, { state: 'Done' })],
    ['POST', /^\/refresh$/, () => ({ ok: true })],
    ['GET', /^\/runs$/, (_m, _b, params) => {
      const query = (params.get('query') || '').toLowerCase();
      const issue = params.get('issue');
      const rows = allRuns().map(({ ticket, run }) => runRow(ticket, run))
        .filter((row) => !issue || row.identifier === issue)
        .filter((row) => !query || `${row.identifier} ${row.title}`.toLowerCase().includes(query))
        .filter((row) => !params.get('status') || row.status === params.get('status'))
        .filter((row) => !params.get('agent') || row.agent_kind === params.get('agent'));
      return { runs: rows.slice(0, Number(params.get('limit')) || 50) };
    }],
    ['GET', /^\/runs\/([^/]+)$/, (_m, _b, _p, id) => runDetail(id)],
    ['GET', /^\/stats$/, (_m, _b, params) => stats(Number(params.get('days')) || 30)],
    ['GET', /^\/git\/branches$/, () => ({ branches: ['main', ...withBranch().map((t) => `symphony/${t.id}`)] })],
    ['GET', /^\/git\/log$/, (_m, _b, params) => {
      const branch = params.get('branch');
      const shown = withBranch().filter((t) => (!branch || branch === 'main' ? t.state === 'Done' || !branch : `symphony/${t.id}` === branch));
      return { branch, commits: shown.map(commitOf).sort((a, b) => b.date.localeCompare(a.date)), note: null };
    }],
    ['GET', /^\/git\/task-branches$/, taskBranches],
    ['GET', /^\/git\/remote-status$/, () => ({ remotes: [], default_remote: null, current_branch: 'main', target_branch: 'main', note: null, gh_available: false })],
    ['GET', /^\/git\/compare$/, (_m, _b, params) => compare(params)],
    ['GET', /^\/git\/diff$/, (_m, _b, params) => diff(params)],
    ['GET', /^\/preview$/, () => ({
      configured: false, enabled: false, phase: 'disabled', running: false, healthy: false, ready: false, url: null, port: null, pid: null,
      target_branch: null, target_sha: null, started_at: null, last_error: null, logs: [],
      release_gate: { ticket: '', state: null, ready: true, reason: '' }, acceptance: [],
    })],
    ['GET', /^\/workflow$/, () => ({
      workflow_path: 'notes-app/WORKFLOW.md', columns: COLUMNS, agent: agentPolicy, agent_kinds: ['demo'], polling_interval_ms: 1000,
      continuous_improvement: {
        enabled: false, interval_ms: 1800000, max_turns: 48, agent_kind: '', ticket_prefix: 'CI', max_tickets_per_run: 5, require_idle_board: true,
        modes: [], resolved_modes: [], supported_modes: ['readiness', 'blocked_fixes', 'security', 'market_research', 'feature_improvements'],
        mode_interval_hours: { readiness: 0, blocked_fixes: 0, security: 24, market_research: 168, feature_improvements: 72 },
        max_improvement_tickets_per_run: 3,
      },
      preview: { enabled: false, cwd: '.', health_path: '/', url_path: '/', release_ticket: '', acceptance: [] },
    })],
    ['GET', /^\/workflow\/presets$/, () => ({
      current: 'default',
      presets: [{
        name: 'default', label: '4-lane default (Todo → In Progress → Verify → Document)',
        active_states: ACTIVE, terminal_states: COLUMNS.filter((c) => c.terminal).map((c) => c.name),
      }],
    })],
    ['GET', /^\/continuous-improvement\/status$/, () => ({ enabled: false, in_flight: false, modes: [], last_mode_results: [], turns_used: 0, max_turns: 48, tickets_created: 0 })],
  ];

  function answer(method, url, rawBody) {
    tick();
    const path = decodeURIComponent(url.pathname.slice(API.length));
    for (const [verb, pattern, handle] of routes) {
      const match = verb === method && path.match(pattern);
      if (!match) continue;
      let subject = null;
      if (/issues|pause|resume|skip/.test(pattern.source) && match[1]) {
        subject = find(match[1]);
        if (!subject) throw unknown(match[1]);
      }
      return handle(subject, rawBody ? JSON.parse(rawBody) : {}, url.searchParams, match[1]);
    }
    throw notHere();
  }

  const respond = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(`${API}/`)) return realFetch(input, init);
    try {
      return respond(200, answer((init.method || 'GET').toUpperCase(), url, init.body));
    } catch (err) {
      if (!(err instanceof Refusal)) throw err;
      return respond(err.status, { error: { code: err.code, message: err.message } });
    }
  };

  load();

  // Ticket copy exists in both languages, but the board keeps what it fetched:
  // start it again when the visitor switches. The state survives a reload.
  document.addEventListener('DOMContentLoaded', () => window.i18n.onChange(() => location.reload()));
})();
