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
    return !(issue.blocked_by || []).some((b) => /^(archived?|cancell?ed)$/i.test(String((b && b.state) || '').trim()));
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
    let needsYou = 0;
    let working = 0;
    let active = 0;
    let done = 0;
    for (const issue of issues) {
      const col = colByName.get(issue.state);
      const isTerminal = Boolean(col && col.terminal);
      if (live[issue.identifier] && !live[issue.identifier].paused) working += 1;
      if (!isTerminal) active += 1;
      if (issueNeedsHuman(issue, col)) needsYou += 1;
      else if (isTerminal) done += 1;
    }
    return { needsYou, working, active, done };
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

  // One classification for the queue group, the glyph, and the callout. The
  // needs-you test is the Board's own (issueNeedsHuman), so the Inbox count,
  // the sidebar badge, and #needs-you-toggle always agree.
  function inboxClassify(issue, col, liveEntry) {
    const needs = issueNeedsHuman(issue, col);
    let group = 'done';
    if (needs) group = 'needs';
    else if (liveEntry || (col && !col.terminal)) group = 'working';
    let tone = 'idle';
    if (isBlockedState(issue.state)) tone = 'blocked';
    else if (needs) tone = 'attention';
    else if (liveEntry && !liveEntry.paused) tone = 'working';
    else if (group === 'done') tone = 'done';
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
