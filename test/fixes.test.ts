import test from 'node:test';
import assert from 'node:assert/strict';
import { follow } from '../src/text/follow.ts';
import { findIn, speaksOfLineBreaks } from '../src/text/find.ts';
import { editJson } from '../src/computer/jsonEdit.ts';
import { ProjectIndex } from '../src/text/projectIndex.ts';
import { files, Uri } from './fakeVscode.ts';

const options = (query: string, regex = false) => ({ query, matchCase: false, wholeWord: false, regex });

test('a component put in right before the one being edited moves it along', () => {
  // [{"text":"a"},{"text":"b"}] with the second one open at 14.
  const ours = '{"text":"b"}';
  const put = '{"text":"new"},';
  assert.equal(follow(14, ours, [{ rangeOffset: 14, rangeLength: 0, text: put }]).start, 14 + put.length);
  // Typing in it, or replacing what it starts with, keeps it where it is.
  assert.equal(follow(14, ours, [{ rangeOffset: 15, rangeLength: 0, text: 'x' }]).start, 14);
  assert.equal(follow(14, ours, [{ rangeOffset: 14, rangeLength: 1, text: '{' }]).start, 14);
  // Before it, or deleted and put back.
  assert.equal(follow(14, ours, [{ rangeOffset: 2, rangeLength: 3, text: '' }]).start, 11);
  const gone = follow(14, ours, [{ rangeOffset: 13, rangeLength: 13, text: '' }]);
  assert.deepEqual(gone.deleted, { at: 13, inside: 1 });
  assert.equal(follow(gone.start, ours, [{ rangeOffset: 13, rangeLength: 0, text: ',' + ours }], gone.deleted).start, 14);
  // A line moves only for new lines put in at its start; other text there becomes part of it.
  assert.equal(follow(10, 'compute x', [{ rangeOffset: 10, rangeLength: 0, text: 'say hi\n' }], undefined, true).start, 17);
  assert.equal(follow(10, 'compute x', [{ rangeOffset: 10, rangeLength: 0, text: '$' }], undefined, true).start, 10);
});

test('the most matches counted are those in the selection searched in, and replacing all takes all', () => {
  const lines = ['a'.repeat(25_000), 'xx a a a'];
  const inLast = (start: number) => start > 25_000;
  assert.equal(findIn(lines, options('a'))!.length, 20_000);
  assert.equal(findIn(lines, options('a'), { keep: inLast })!.length, 3);
  assert.equal(findIn(lines, options('a'), { all: true })!.length, 25_003);
});

test('line breaks written as escapes make a regular expression go across lines', () => {
  for (const query of ['a\\x0Ab', 'a\\x0db', 'a\\u000Ab', 'a\\u{a}b', 'a\\cJb', 'a\\nb']) assert.ok(speaksOfLineBreaks(query), query);
  for (const query of ['a\\x41b', 'a\\\\x0Ab', 'a\\u0041b', 'a\\cAb']) assert.ok(!speaksOfLineBreaks(query), query);
  assert.equal(findIn(['a', 'b'], options('a\\x0Ab', true))!.length, 1);
});

test('the calculator keeps comments and trailing commas of a provider file', () => {
  const text = '{\n  // how much\n  "type": "minecraft:add",\n  "inputs": [1, 2,], /* two */\n}\n';
  const out = editJson(text, { type: 'minecraft:add', inputs: [1, 5] }, 2, '\n')!;
  assert.ok(out.includes('// how much') && out.includes('/* two */'), out);
  assert.ok(out.includes('[1, 5,]'), out);
  // Kinds that change, keys that come and go.
  const other = editJson(text, { type: 'minecraft:mul', inputs: [1, 2], extra: 3 }, 2, '\n')!;
  assert.ok(other.includes('// how much') && other.includes('"minecraft:mul"') && other.includes('"extra": 3'), other);
  assert.equal(editJson('{ not json', { a: 1 }, 2, '\n'), undefined);
});

test('a deleted file does not come back in the names of the datapack', async () => {
  const fn = Uri.file('/pack/data/n/function/old.mcfunction');
  files.all = [];
  const index = new ProjectIndex();
  assert.ok(!(await index.facts()).functions.includes('n:old'));
  // Being read when it is deleted: the read ends after.
  let finish!: (bytes: Uint8Array) => void;
  files.read = () => new Promise(resolve => { finish = resolve; });
  files.changed.fire(fn);
  await new Promise(r => setTimeout(r, 400));
  files.deleted.fire(fn);
  finish(new TextEncoder().encode('scoreboard objectives add old.score dummy\n'));
  await new Promise(r => setTimeout(r, 20));
  const facts = await index.facts();
  assert.ok(!facts.functions.includes('n:old'), 'function');
  assert.ok(!facts.objectives.includes('old.score'), 'objective');
  // Waiting to be read when it is deleted.
  files.read = async () => new TextEncoder().encode('');
  files.changed.fire(fn);
  files.deleted.fire(fn);
  await new Promise(r => setTimeout(r, 400));
  assert.ok(!(await index.facts()).functions.includes('n:old'), 'waiting');
  // Gone from the disk before it is read.
  files.read = async () => { throw new Error('not found'); };
  files.changed.fire(fn);
  await new Promise(r => setTimeout(r, 400));
  assert.ok(!(await index.facts()).functions.includes('n:old'), 'not found');
  index.dispose();
});
