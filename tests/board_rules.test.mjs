import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync('src/symphony/web/static/board-rules.js', 'utf8'), { window });
const rules = window.boardRules;

const columns = [
  { name: 'Todo', terminal: false },
  { name: 'In Progress', terminal: false },
  { name: 'Review', terminal: false },
  { name: 'Human Review', terminal: true },
  { name: 'Done', terminal: true },
];
const col = (name) => columns.find((c) => c.name === name);
const waiting = (state) => ({
  identifier: 'B',
  state: 'Todo',
  attention: { kind: 'blocked_dependency' },
  blocked_by: [{ identifier: 'A', state }],
});

test('a finished ticket with a finished dependency needs nobody', () => {
  const issue = { identifier: 'B', state: 'Done', blocked_by: [{ identifier: 'A', state: 'Done' }] };
  assert.equal(rules.issueNeedsHuman(issue, col('Done')), false);
  assert.equal(rules.inboxClassify(issue, col('Done'), null).group, 'done');
});

test('waiting for a moving dependency needs nobody, a dead one needs a person', () => {
  assert.equal(rules.issueNeedsHuman(waiting('In Progress'), col('Todo')), false);
  assert.equal(rules.issueNeedsHuman(waiting('Blocked'), col('Todo')), false);
  for (const state of ['Archive', 'Archived', 'Cancelled', 'canceled']) {
    assert.equal(rules.issueNeedsHuman(waiting(state), col('Todo')), true, state);
  }
});

test('attention needs a person unless it clears itself', () => {
  const issue = (kind) => ({ state: 'In Progress', attention: { kind } });
  assert.equal(rules.issueNeedsHuman(issue('retry_scheduled'), col('In Progress')), false);
  for (const kind of ['dangling_dependency', 'stalled', 'budget_exhausted', 'paused', 'a_future_kind']) {
    assert.equal(rules.issueNeedsHuman(issue(kind), col('In Progress')), true, kind);
  }
});

test('only sign-off lanes wait for a person', () => {
  assert.equal(rules.issueNeedsHuman({ state: 'Human Review' }, col('Human Review')), true);
  assert.equal(rules.issueNeedsHuman({ state: 'Review' }, col('Review')), false);
  assert.equal(rules.issueNeedsHuman({ state: 'Blocked' }, undefined), true);
  assert.equal(rules.issueNeedsHuman(null, undefined), false);
});

test('counts keep a ticket out of Done while it waits for a person', () => {
  const issues = [
    { identifier: 'A', state: 'Done' },
    { identifier: 'B', state: 'Human Review' },
    { identifier: 'C', state: 'In Progress' },
  ];
  const counts = rules.computeFactoryCounts({ columns, issues, live: { C: { paused: false } } });
  assert.deepEqual({ ...counts }, { needsYou: 1, working: 1, waiting: 0, done: 1 });
  assert.deepEqual({ ...rules.computeFactoryCounts(null) }, { needsYou: 0, working: 0, waiting: 0, done: 0 });
});

test('only a ticket with a running agent counts as working', () => {
  const issues = [
    { identifier: 'A', state: 'Verify' },
    { identifier: 'B', state: 'In Progress' },
    { identifier: 'C', state: 'Todo' },
    waiting('Verify'),
  ];
  const live = { A: { paused: false }, B: { paused: true } };
  const counts = rules.computeFactoryCounts({ columns, issues: issues.map((issue, i) => ({ ...issue, identifier: 'ABCD'[i] })), live });
  assert.deepEqual({ ...counts }, { needsYou: 0, working: 1, waiting: 3, done: 0 });
  assert.equal(rules.inboxClassify(issues[2], col('Todo'), null).group, 'waiting');
  assert.equal(rules.inboxClassify(issues[0], col('Verify'), live.A).group, 'working');
});

test('archived and cancelled tickets are not finished work', () => {
  const parked = [...columns, { name: 'Archive', terminal: true }, { name: 'Cancelled', terminal: true }];
  const issues = ['Done', 'Archive', 'Cancelled'].map((state) => ({ identifier: state, state }));
  assert.equal(rules.computeFactoryCounts({ columns: parked, issues, live: {} }).done, 1);
  assert.equal(rules.inboxClassify(issues[1], parked[5], null).group, 'archived');
});

test('approve and send back pick the right lanes', () => {
  assert.equal(rules.inboxShipState(columns), 'Done');
  assert.equal(rules.inboxReworkState(columns), 'In Progress');
  assert.equal(rules.inboxShipState([col('Human Review')]), null);
});
