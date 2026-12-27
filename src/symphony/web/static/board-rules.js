/*
 * oh-my-symphony board: ticket rules shared by the Board and the Inbox.
 *
 * Pure functions over board JSON (no DOM, no fetch, no page state), so
 * tests/board_rules.test.mjs can run them in Node. Loads before app.js and
 * publishes `window.boardRules`.
 */
(function () {
  'use strict';

  function isDocumentState(name) {
    const state = String(name || '').trim().toLowerCase();
    // 'learn' is the legacy name of the Document lane (pre-rename boards).
    return state === 'document' || state === 'learn';
  }

  function isBlockedState(name) {
    return String(name || '').trim().toLowerCase() === 'blocked';
  }

  // Put away on purpose: not work, and not finished work either.
  function isArchivedState(name) {
    return /^(archived?|cancell?ed)$/i.test(String(name || '').trim());
  }

  function blockedByIds(issue) {
    if (!issue || !Array.isArray(issue.blocked_by)) return [];
    return issue.blocked_by
      .map((b) => (typeof b === 'string' ? b : (b && b.identifier) || ''))
      .filter(Boolean);
  }

  // Attention the orchestrator clears without a person: a scheduled retry, or
  // a dependency that is still moving. An archived or cancelled dependency
  // never finishes, so that one does need a person.
  function attentionClearsItself(issue) {
    const kind = issue.attention.kind;
    if (kind === 'retry_scheduled') return true;
    if (kind !== 'blocked_dependency') return false;
    return !(issue.blocked_by || []).some((b) => isArchivedState(b && b.state));
  }

  // A lane a person signs off in: "Human Review", "Approval", or a terminal
  // "Review" lane. An active agent-run "Review" lane is not a human gate.
  function isHumanReviewColumn(col) {
    if (!col || !col.name) return false;
    return /human|approval/i.test(col.name) || (Boolean(col.terminal) && /review/i.test(col.name));
  }

  // A person must act: the ticket is blocked, waits in a sign-off lane, or
  // raised attention that will not clear by itself.
  function issueNeedsHuman(issue, col) {
    if (!issue) return false;
    if (isBlockedState(issue.state) || isHumanReviewColumn(col)) return true;
    return Boolean(issue.attention) && !attentionClearsItself(issue);
  }

  function computeFactoryCounts(board) {
    const columns = (board && board.columns) || [];
    const issues = (board && board.issues) || [];
    const live = (board && board.live) || {};
    const colByName = new Map(columns.map((c) => [c.name, c]));
    const counts = { needs: 0, working: 0, waiting: 0, done: 0, archived: 0 };
    for (const issue of issues) {
      counts[inboxClassify(issue, colByName.get(issue.state), live[issue.identifier]).group] += 1;
    }
    return { needsYou: counts.needs, working: counts.working, waiting: counts.waiting, done: counts.done };
  }

  // "Approve & ship" moves to the board's terminal success lane: a terminal
  // column named Done/Shipped/Complete, else the first terminal column that is
  // not a review, blocked, or archive lane.
  function inboxShipState(columns) {
    const terminal = columns.filter((c) => c.terminal);
    const found = terminal.find((c) => /^(done|shipped|complete|completed)$/i.test(c.name))
      || terminal.find((c) => !/human|review|approval|blocked|archive/i.test(c.name));
    return found ? found.name : null;
  }

  // "Request changes" sends the ticket back to the active build lane.
  function inboxReworkState(columns) {
    const active = columns.filter((c) => !c.terminal);
    const found = active.find((c) => /in[\s_-]*progress/i.test(c.name))
      || active.find((c) => !/^(todo|triage|backlog|intake)$/i.test(c.name))
      || active[0];
    return found ? found.name : null;
  }

  // One classification for the queue group, the glyph, the callout, and the
  // Board tallies, so every number on screen agrees. "working" means an agent
  // runs right now; an open ticket without a running agent is "waiting".
  function inboxClassify(issue, col, liveEntry) {
    const needs = issueNeedsHuman(issue, col);
    let group = 'waiting';
    if (needs) group = 'needs';
    else if (liveEntry && !liveEntry.paused) group = 'working';
    else if (isArchivedState(issue.state)) group = 'archived';
    else if (col && col.terminal && !liveEntry) group = 'done';
    let tone = 'idle';
    if (isBlockedState(issue.state)) tone = 'blocked';
    else if (needs) tone = 'attention';
    else if (group === 'working' || group === 'done') tone = group;
    return { group, tone, needs };
  }

  window.boardRules = {
    isDocumentState,
    isBlockedState,
    blockedByIds,
    isHumanReviewColumn,
    issueNeedsHuman,
    computeFactoryCounts,
    inboxShipState,
    inboxReworkState,
    inboxClassify,
  };
})();
