/* The practice board must behave like the board it stands in for.
   Run through tests/test_site_build.py, which builds the site first. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const DEMO = path.join(process.env.SYMPHONY_SITE, 'demo');

function open(lang = 'ko', store = new Map()) {
  let now = Date.parse('2026-12-25T00:00:00Z');
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  };
  const window = { i18n: { lang, onChange() {} }, fetch: async () => { throw new Error('left the tab'); } };
  const context = vm.createContext({
    window, Date: Clock, URL, Response, sessionStorage: storage, localStorage: storage, navigator: { language: lang },
    location: { href: 'https://example.test/demo/', origin: 'https://example.test' }, document: { addEventListener() {} },
  });
  for (const file of ['scenario.js', 'demo-api.js', 'static/board-rules.js']) {
    vm.runInContext(fs.readFileSync(path.join(DEMO, file), 'utf8'), context);
  }
  const call = async (method, url, body) => {
    const response = await window.fetch(`/api/v1${url}`, { method, body: body && JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  };
  const counts = async () => {
    const { data } = await call('GET', '/board');
    return { ...window.boardRules.computeFactoryCounts(data) };
  };
  return { call, counts, store, wait: (seconds) => { now += seconds * 1000; } };
}

test('opens with one finished, one waiting for a person and two running tickets', async () => {
  assert.deepEqual(await open().counts(), { needsYou: 1, working: 2, waiting: 0, done: 1 });
});

test('approval finishes the ticket and every count follows', async () => {
  const board = open();
  await board.call('PATCH', '/issues/DEMO-3', { state: 'Done' });
  assert.deepEqual(await board.counts(), { needsYou: 0, working: 2, waiting: 0, done: 2 });
  const { data } = await board.call('GET', '/issues/DEMO-3/review');
  assert.equal(data.changes.merged, true);
  board.wait(120);
  assert.deepEqual(await board.counts(), { needsYou: 0, working: 0, waiting: 0, done: 4 });
});

test('requested changes send the ticket back to a person with a new round', async () => {
  const board = open('en');
  const before = (await board.call('GET', '/issues/DEMO-3')).data.description;
  await board.call('PATCH', '/issues/DEMO-3', { state: 'In Progress', description: `${before}\n\n## Review feedback\n\nUse 7 days` });
  assert.equal((await board.counts()).needsYou, 0);
  board.wait(120);
  assert.equal((await board.counts()).needsYou, 1);
  const { data } = await board.call('GET', '/issues/DEMO-3/review');
  assert.match(data.handoff, /comment is saved[\s\S]*30 days/);
});

test('a new request waits for a free agent, then for a person', async () => {
  const board = open();
  const { data } = await board.call('POST', '/issues', { title: '메모 색 바꾸기' });
  assert.deepEqual(await board.counts(), { needsYou: 1, working: 2, waiting: 1, done: 1 });
  board.wait(180);
  assert.equal((await board.call('GET', `/issues/${data.identifier}`)).data.state, 'Human Review');
  const { data: diff } = await board.call('GET', `/git/diff?branch=symphony/${data.identifier}`);
  assert.match(diff.patch, /메모 색 바꾸기/);
  assert.doesNotMatch(diff.patch, /@(ID|TITLE|N)@/);
});

test('an empty request, an unknown ticket and an unsupported page are refused', async () => {
  const board = open();
  assert.equal((await board.call('POST', '/issues', { title: '  ' })).status, 400);
  assert.equal((await board.call('GET', '/issues/NOPE-1')).status, 404);
  assert.equal((await board.call('POST', '/git/push', {})).status, 409);
});

test('a reload keeps the board and broken saved data starts a fresh one', async () => {
  const board = open();
  await board.call('PATCH', '/issues/DEMO-3', { state: 'Done' });
  assert.equal((await open('ko', board.store).counts()).done, 2);
  assert.equal((await open('ko', new Map([['symphony.demo.v1', '{"old":1}']])).counts()).done, 1);
});

test('stats stays healthy when an unstarted ticket is moved directly to Done', async () => {
  const board = open('en');
  const { data: created } = await board.call('POST', '/issues', { title: 'Unrun done ticket' });
  const patched = await board.call('PATCH', `/issues/${created.identifier}`, { state: 'Done' });
  assert.equal(patched.status, 200);
  const { status, data } = await board.call('GET', '/stats?days=30');
  assert.equal(status, 200);
  assert.equal(data.totals.done, 2);
  assert.equal(Number.isFinite(data.cycle.avg_seconds), true);
});

test('review handoff returns empty string when a Human Review ticket has no handoff section', async () => {
  const board = open('en');
  const { data: created } = await board.call('POST', '/issues', {
    title: 'Manual review ticket',
    description: 'Plain body with no review marker.',
    state: 'Human Review',
  });
  const { status, data } = await board.call('GET', `/issues/${created.identifier}/review`);
  assert.equal(status, 200);
  assert.equal(data.handoff, '');
});
