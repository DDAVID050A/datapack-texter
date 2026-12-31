import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { isWanted, readCsv, readProfile, reportOf, slicesOf, summaryOf, typesOf } from '../src/perf/core.ts';
import { attribute, dominators, readFunction, type Node } from '../src/perf/functions.ts';
import { selectorOf, tipsOf } from '../src/perf/advice.ts';
import { worldOf } from '../src/perf/read.ts';
import { Schema } from '../src/text/schema.ts';

const TEXT = `---- Minecraft Profiler Results ----
// Hello

Version: 26.4
Time span: 5000 ms
Tick span: 100 ticks

--- BEGIN PROFILE DUMP ---

[00] tick(100/1) - 40.00%/40.00%
[01] |   commandFunctions(100/1) - 75.00%/30.00%
[02] |   |   minecraft:tick(100/1) - 100.00%/30.00%
[03] |   |   |   function a:main(100/1) - 100.00%/30.00%
[04] |   |   |   |   execute say big(100/1) - 50.00%/15.00%
[05] |   |   |   |   |   #getChunk 900/9
[04] |   |   |   |   prepare execute as @e[type=pig] run function a:pig(100/1) - 10.00%/3.00%
[04] |   |   |   |   execute say same(400/4) - 20.00%/6.00%
[04] |   |   |   |   execute give Steve stone(300/3) - 10.00%/3.00%
[04] |   |   |   |   unspecified(100/1) - 10.00%/3.00%
[01] |   levels(100/1) - 25.00%/10.00%
[02] |   |   ServerLevel[w] minecraft:overworld(100/1) - 100.00%/10.00%
[03] |   |   |   entities(100/1) - 100.00%/10.00%
[04] |   |   |   |   tick(500/5) - 100.00%/10.00%
[05] |   |   |   |   |   minecraft:pig(500/5) - 80.00%/8.00%
[05] |   |   |   |   |   unspecified(500/5) - 20.00%/2.00%
[00] nextTickWait(100/1) - 59.95%/59.95%
[00] unspecified(100/1) - 0.05%/0.05%
--- END PROFILE DUMP ---
`;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('a profile is read with what is below what, and the time of each alone', () => {
  const p = readProfile(TEXT)!, tick = p.roots[0], main = tick.kids[0].kids[0].kids[0];
  assert.deepEqual([p.version, p.span, p.ticks, p.roots.map((r) => r.name)], ['26.4', 5000, 100, ['tick', 'nextTickWait']]);
  near(main.total, 0.3); near(main.self, 0.03);
  assert.deepEqual([main.kids.length, main.kids[0].counts], [4, { getChunk: 900 }]);
  assert.equal(readProfile('no profile'), undefined);
  assert.deepEqual(slicesOf(p).map((s) => [s.name, Math.round(s.part * 100)]), [['Functions', 75], ['Entities', 25]]);
  near(typesOf(p, 'entities')['minecraft:pig'].total, 0.08);
});

test('a zip tells how long the work of each tick took, not the time from one to the next', () => {
  const r = reportOf('w', new Map([['server/profiling.txt', TEXT], ['server/stats.txt', 'pending_tasks: 0\ntick_times: [10000000, 20000000, 60000000]\n'], ['server/metrics/ticking.csv', '@tick,ticktime\n1,5.0E7\n2,5.0E7\n'], ['server/levels/minecraft/overworld/entities.csv', 'x,y,z,uuid,type,alive,display_name,custom_name\n1,2,3,u,minecraft:pig,true,"Pig, the",x\n'], ['system.txt', 'Minecraft Version: 26.4\nActive Data Packs: vanilla, file/a\n']]))!, s = summaryOf(r.parts[0]);
  assert.deepEqual([s.mspt, s.max, s.p99, s.tps, s.measured, r.packs, r.levels[0].entities], [20, 60, 60, 20, true, ['vanilla', 'file/a'], { 'minecraft:pig': 1 }]);
  assert.deepEqual(['server/profiling.txt', 'client/metrics/ticking.csv', 'server/threads.txt', 'server/levels/a/b/c/entities.csv'].map(isWanted), [true, true, false, true]);
  assert.deepEqual(readCsv('a,b\n"x, ""y""",2\n'), [{ a: 'x, "y"', b: '2' }]);
  assert.deepEqual([worldOf('/x/2026-12-30_21_25_42-My World-26_4.zip'), worldOf('other.zip')], ['My World', undefined]);
});

test('the time of a command goes to the function it is in, though the game names only the first one', () => {
  const files = [['a:main', 'function a:one\nfunction #a:more\nexecute as @e[type=pig] run function a:pig\n'], ['a:one', '# say big\nsay big\nfunction a:deep\n'], ['a:two', 'say same\nfunction a:deep\n'], ['a:pig', 'say \\\n  same\n$give $(who) stone\n'], ['a:deep', 'say deep'], ['a:other', 'say big']].map(([id, text]) => ({ id, text, file: `/${id}` }));
  const { roots: [main], found } = attribute(readProfile(TEXT)!.roots, files, { 'a:more': ['a:two'] }), of = (id: string, n: Node = main): Node | undefined => (n.id === id ? n : n.kids.map((k) => of(id, k)).find(Boolean));
  assert.equal(found, 1);
  near(main.total, 0.3); near(of('a:one')!.total, 0.15);
  // Found by the pattern of a macro, whose line is that in the file.
  assert.deepEqual(of('a:pig')!.costs.map((c) => [c.text, c.line]).sort(), [['give Steve stone', 2], ['say same', 0]]);
  // Two functions have it: it is shared by how often they ran, and that is said.
  assert.ok(of('a:pig')!.costs.find((c) => c.text === 'say same')!.shared);
  assert.equal(of('a:other'), undefined);
  assert.deepEqual(readFunction(files[3]).lines.map((l) => [l.line, l.text, l.macro]), [[0, 'say same', false], [2, 'give $(who) stone', true]]);
  // What two of them call is below neither.
  const next: Record<string, string[]> = { r: ['a', 'b'], a: ['c'], b: ['c', 'd'], c: ['e'], d: [], e: ['c'] };
  assert.deepEqual([...dominators('r', (x) => next[x])].sort(), [['a', 'r'], ['b', 'r'], ['c', 'r'], ['d', 'b'], ['e', 'c']]);
});

test('what makes a command slow is told by the command tree of the game', () => {
  const schema = new Schema(JSON.parse(fs.readFileSync('definitions/26.4.json', 'utf8'))), of = (c: string) => tipsOf(c, schema);
  assert.deepEqual(of('execute as @e[type=pig,nbt=!{Health:0f}] at @s run tp @s ~ ~ ~'), ['nbt']);
  assert.deepEqual(of('execute as @e[tag=a,type=!pig] run say @e'), ['type']);
  assert.deepEqual([of('execute store result score @s a run data get entity @s Motion[0] 1000'), of('execute if data entity @s {Health:0f} run say hi'), of('data modify storage a:b x set from entity @s Pos')], [['data'], ['data'], ['data']]);
  assert.deepEqual([of('kill @e[type=item]'), of('execute as @a run say hi'), of('data get storage a:b x')], [[], [], []]);
  assert.deepEqual(selectorOf('@e[nbt={a:"x,y]"},distance=..5]'), { kind: '@e', args: [['nbt', '{a:"x,y]"}'], ['distance', '..5']] });
});
