import test from 'node:test';
import assert from 'node:assert/strict';
import { readReport, type Report, Usage } from '../src/usage/core.ts';

const MINUTE = 60_000, T0 = Date.parse('2026-12-25T10:07:00Z');
function setup(answer: (r: Report) => boolean | Error = () => true) {
  const kept = new Map<string, unknown>(), sent: Report[] = [];
  const memory = { get: <T>(k: string, fallback: T) => (kept.has(k) ? structuredClone(kept.get(k)) as T : fallback), update: async (k: string, v: unknown) => { if (v === undefined) kept.delete(k); else kept.set(k, structuredClone(v)); } };
  const now = { at: T0 };
  const usage = new Usage(memory, () => ({ version: '1.11.2', language: 'ko_kr' }), async (r) => { const a = answer(r); if (a instanceof Error) throw a; if (a) sent.push(r); return a; }, () => now.at);
  return { kept, sent, now, usage };
}

test('half an hour of use is sent once it is over, once, with nothing else in it', async () => {
  const { kept, sent, now, usage } = setup();
  await usage.add('text', 1, 0);
  await usage.add('text', 1, 60);
  now.at += 29 * MINUTE;
  await usage.add('text', 0, 100);
  await usage.add('dialogs', 1, 0);
  await usage.sendPast();
  assert.deepEqual(sent, []);
  now.at += MINUTE;
  await Promise.all([usage.sendPast(), usage.sendPast()]);
  assert.deepEqual(sent, [{ version: '1.11.2', language: 'ko_kr', first: true, editors: { text: { opens: 2, minutes: 3, first: true }, dialogs: { opens: 1, minutes: 0, first: true } } }]);
  // Not used since: nothing to send.
  now.at += 60 * MINUTE;
  await usage.sendPast();
  assert.equal(sent.length, 1);
  await usage.add('items', 1, 0);
  await usage.forget();
  assert.equal(kept.size, 0);
});

test('a day counts once, and once for each editor', async () => {
  const { sent, now, usage } = setup();
  const use = async (...editors: ('text' | 'items')[]) => { for (const e of editors) await usage.add(e, 1, 0); now.at += 30 * MINUTE; await usage.sendPast(); };
  await use('text');
  await use('text', 'items');
  await use('items');
  now.at = Date.parse('2026-12-26T01:00:00Z');
  await use('text');
  assert.deepEqual(sent.map((r) => [r.first, ...Object.entries(r.editors).map(([k, u]) => k + ' ' + u.first)]), [[true, 'text true'], [false, 'text false', 'items true'], [false, 'items false'], [true, 'text true']]);
});

test('what could not be sent goes with the next, up to a week; also a day kept by an older version', async () => {
  let works = false;
  const { kept, sent, now, usage } = setup(() => works || new Error('offline'));
  kept.set('usage', [{ day: '2026-12-24', editors: { recipes: { opens: 1, seconds: 600 } } }, { day: '2026-12-10', editors: { recipes: { opens: 50, seconds: 0 } } }]);
  for (let i = 0; i < 5; i++) { await usage.add('text', 1, 60); now.at += 30 * MINUTE; await usage.sendPast(); }
  assert.equal((kept.get('usage') as unknown[]).length, 1);
  works = true;
  await usage.sendPast();
  assert.deepEqual(sent.map((r) => r.editors), [{ recipes: { opens: 1, minutes: 10, first: true }, text: { opens: 5, minutes: 5, first: true } }]);
  assert.deepEqual(kept.get('usage'), []);
});

test('the server takes only reports, with nothing else in them', () => {
  const good = { version: '1.9.0', language: 'ko_kr', editors: { text: { opens: 1, minutes: 2 } } };
  assert.ok(readReport(good));
  assert.ok(readReport({ ...good, first: false, editors: { filters: { opens: 1, minutes: 2, first: true } } }));
  for (const bad of [null, [], 'x', { ...good, name: 'x' }, { ...good, first: 1 }, { ...good, version: '1.9' }, { ...good, language: 'Korean' }, { ...good, editors: {} }, { ...good, editors: { other: { opens: 1, minutes: 1 } } },
    { ...good, editors: { text: { opens: 1, minutes: 2, first: 'x' } } }, { ...good, editors: { text: { opens: 1, minutes: 2, file: 'x' } } }, { ...good, editors: { text: { opens: -1, minutes: 2 } } }, { ...good, editors: { text: { opens: 1, minutes: 1441 } } }, { ...good, editors: { text: { opens: 1.5, minutes: 1 } } }, { ...good, editors: { text: null } }]) {
    assert.equal(readReport(bad), undefined, JSON.stringify(bad));
  }
});
