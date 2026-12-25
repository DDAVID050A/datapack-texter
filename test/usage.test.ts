import test from 'node:test';
import assert from 'node:assert/strict';
import { readReport, type Report, Usage } from '../src/usage/core.ts';

function setup(answer: (r: Report) => boolean | Error = () => true) {
  const kept = new Map<string, unknown>(), sent: Report[] = [];
  const memory = { get: <T>(k: string, fallback: T) => (kept.has(k) ? structuredClone(kept.get(k)) as T : fallback), update: async (k: string, v: unknown) => { if (v === undefined) kept.delete(k); else kept.set(k, structuredClone(v)); } };
  const now = { day: '2026-12-25' };
  const usage = new Usage(memory, () => ({ version: '1.9.0', language: 'ko_kr' }), async (r) => { const a = answer(r); if (a instanceof Error) throw a; if (a) sent.push(r); return a; }, () => now.day);
  return { kept, sent, now, usage };
}

test('a day of use is sent once it is over, once, with nothing else in it', async () => {
  const { kept, sent, now, usage } = setup();
  await usage.add('text', 1, 0);
  await usage.add('text', 1, 60);
  await usage.add('text', 0, 100);
  await usage.add('recipes', 1, 0);
  await usage.sendPast();
  assert.deepEqual(sent, []);
  now.day = '2026-12-28';
  await Promise.all([usage.sendPast(), usage.sendPast()]);
  assert.deepEqual(sent, [{ version: '1.9.0', language: 'ko_kr', editors: { text: { opens: 2, minutes: 3 }, recipes: { opens: 1, minutes: 0 } } }]);
  await usage.sendPast();
  assert.equal(sent.length, 1);
  await usage.add('items', 1, 0);
  await usage.forget();
  assert.equal(kept.size, 0);
});

test('what could not be sent is kept, up to a week', async () => {
  let works = false;
  const { kept, sent, now, usage } = setup(() => works || new Error('offline'));
  for (let i = 10; i < 20; i++) { now.day = `2026-12-${i}`; await usage.add('text', i, 0); await usage.sendPast(); }
  assert.equal((kept.get('usage') as unknown[]).length, 7);
  works = true;
  now.day = '2026-12-20';
  await usage.sendPast();
  assert.deepEqual(sent.map((r) => r.editors.text!.opens).sort(), [13, 14, 15, 16, 17, 18, 19]);
});

test('the server takes only reports, with nothing else in them', () => {
  const good = { version: '1.9.0', language: 'ko_kr', editors: { text: { opens: 1, minutes: 2 } } };
  assert.ok(readReport(good));
  for (const bad of [null, [], 'x', { ...good, name: 'x' }, { ...good, version: '1.9' }, { ...good, language: 'Korean' }, { ...good, editors: {} }, { ...good, editors: { other: { opens: 1, minutes: 1 } } },
    { ...good, editors: { text: { opens: 1, minutes: 2, file: 'x' } } }, { ...good, editors: { text: { opens: -1, minutes: 2 } } }, { ...good, editors: { text: { opens: 1, minutes: 1441 } } }, { ...good, editors: { text: { opens: 1.5, minutes: 1 } } }, { ...good, editors: { text: null } }]) {
    assert.equal(readReport(bad), undefined, JSON.stringify(bad));
  }
});
