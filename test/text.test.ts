import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { BASE, fromLines, fromRuns, linesToRuns, toRuns } from '../src/text/component.ts';
import { KINDS, contentLabel, readContent, writeContent, type Kind, type Values } from '../src/text/contents.ts';
import { characters, gradient, spread } from '../src/text/gradient.ts';
import { Jar } from '../src/text/jar.ts';
import { NO_SHADOW, readShadow, writeShadow } from '../src/text/shadow.ts';
import { checkEvent, eventLabel, EVENTS, readEvent, upgradeEvent, writeEvent, type EventKind, type EventValues } from '../src/text/events.ts';
import { parseValue } from '../src/text/snbt.ts';

const runs = (s: string) => toRuns(parseValue(s).value);
/** The tests below write the first element as "" for short. */
const short = (s: string) => s.replaceAll(BASE, '""');
const round = (s: string) => short(fromRuns(runs(s)));

test('the requested output format', () => {
  const base = '{"text":"","bold":false,"italic":false,"underlined":false,"strikethrough":false,"obfuscated":false,"color":"white"}';
  const full = `[${base},{"text":"abc"},{"text":"de","bold":true},{"text":"fgh"}]`;
  assert.equal(fromRuns([{ text: 'abc', style: {} }, { text: 'de', style: { bold: true } }, { text: 'fgh', style: {} }]), full);
  assert.equal(fromRuns(runs(full)), full);
  assert.equal(fromRuns(runs('[{"text":"a","bold":true},{"text":"b"}]')), `[${base},{"text":"ab","bold":true}]`);
  assert.equal(fromRuns([]), `[${base}]`);
  // White is what the first element gives, so it is neither shown nor written as a color.
  assert.deepEqual(runs(full).map(r => r.style.color), [undefined, undefined, undefined]);
  assert.equal(fromRuns([{ text: 'a', style: { color: 'white' } }, { text: 'b', style: {} }, { text: 'c', style: { color: 'red' } }]), `[${base},{"text":"ab"},{"text":"c","color":"red"}]`);
  assert.equal(fromRuns(runs('[{"text":"a","color":"red"},{"text":"b","color":"white"},"c"]')), `[${base},{"text":"a","color":"red"},{"text":"b"},{"text":"c","color":"red"}]`);
  assert.equal(fromLines([[{ text: 'a', style: {} }], []]), `[[${base},{"text":"a"}],[${base}]]`);
  const same = '["",{"text":"abc"},{"text":"de","bold":true},{"text":"fgh"}]';
  assert.equal(round(same), same);
});

test('simple shapes', () => {
  assert.equal(round('"hi"'), '["",{"text":"hi"}]');
  assert.equal(round('""'), '[""]');
  assert.equal(round('{"text":""}'), '[""]');
  assert.equal(round('["a","b"]'), '["",{"text":"ab"}]');
  assert.equal(round('"a\\n\\"b\\" 한글"'), '["",{"text":"a\\n\\"b\\" 한글"}]');
});

test('inheritance is resolved', () => {
  assert.equal(round('[{"text":"a","color":"red"},"b",{"text":"c","color":"blue"},"d"]'),
    '["",{"text":"ab","color":"red"},{"text":"c","color":"blue"},{"text":"d","color":"red"}]');
  assert.equal(round('{"text":"a","bold":true,"extra":[{"text":"b","bold":false},{"text":"c","italic":true},"d"]}'),
    '["",{"text":"a","bold":true},{"text":"b"},{"text":"c","bold":true,"italic":true},{"text":"d","bold":true}]');
  // Children of "extra" do not inherit from each other.
  assert.equal(round('{"text":"","extra":[{"text":"a","bold":true},"b"]}'), '["",{"text":"a","bold":true},{"text":"b"}]');
  // A nested list's style stays inside it.
  assert.equal(round('["",[{"text":"a","bold":true},"b"],"c"]'), '["",{"text":"ab","bold":true},{"text":"c"}]');
});

test('everything that is not formatting survives', () => {
  for (const s of [
    '["",{"selector":"@p","color":"red"},{"text":" x"}]',
    '{"translate":"a.b","with":["x",{"text":"y","bold":true}]}',
    '{"score":{"name":"@s","objective":"k"},"bold":true}',
    '{"text":"a","clickEvent":{"action":"run_command","value":"/say hi"}}',
    '{"text":"a","hover_event":{"action":"show_text","value":["",{"text":"z"}]}}',
    '{"text":"a","shadow_color":-12345678901}',
    '{"text":"a","font":"minecraft:alt","insertion":"b"}',
  ]) assert.equal(round(s), s.startsWith('[') ? s : `["",${s}]`);
});

test('SNBT input', () => {
  assert.equal(round(`{text:'it\\'s "ok"',bold:1b,italic:0b,color:red}`), '["",{"text":"it\'s \\"ok\\"","bold":true,"color":"red"}]');
  assert.equal(round(`[{text:a},'b',]`), '["",{"text":"ab"}]');
  assert.equal(round(String.raw`"\x41B\U0001F600"`), '["",{"text":"AB😀"}]');
});

test('content forms write the documented shapes', () => {
  const cases: [Kind, Values, string][] = [
    ['Translate', { translate: 'a.b', fallback: 'F', with: 'x\n{"text":"y","bold":true}\n{oops' }, '"translate":"a.b","fallback":"F","with":["x",{"text":"y","bold":true},"{oops"]'],
    ['Score', { 'score.name': '@s', 'score.objective': 'k' }, '"score":{"name":"@s","objective":"k"}'],
    ['Selector', { selector: '@a', separator: ' / ' }, '"selector":"@a","separator":" / "'],
    ['Keybind', { keybind: 'key.jump' }, '"keybind":"key.jump"'],
    ['Block', { block: '~ ~ ~', nbt: 'Items[0]', interpret: true, plain: false, separator: '' }, '"block":"~ ~ ~","nbt":"Items[0]","interpret":true'],
    ['Entity', { entity: '@s', nbt: 'Health', interpret: false, plain: true, separator: '{"text":","}' }, '"entity":"@s","nbt":"Health","plain":true,"separator":{"text":","}'],
    ['Storage', { storage: 'a:b', nbt: 'c', interpret: false, plain: false, separator: '' }, '"storage":"a:b","nbt":"c"'],
    ['Atlas', { sprite: 'block/stone', atlas: '' }, '"object":"atlas","sprite":"block/stone"'],
    ['Player', { player: 'Steve', hat: false }, '"object":"player","player":"Steve","hat":false'],
  ];
  for (const [kind, values, source] of cases) {
    assert.equal(writeContent(kind, values), source);
    const read = readContent(source)!;
    assert.equal(read.kind, kind);
    assert.equal(writeContent(read.kind, read.values, source), source, 'reading and writing changes nothing');
    assert.ok(contentLabel(source).startsWith(kind));
  }
  assert.equal(cases.length, Object.keys(KINDS).length);
});

test('editing keeps what the form does not show', () => {
  const edit = (source: string, change: Values) => {
    const { kind, values } = readContent(source)!;
    return writeContent(kind, { ...values, ...change }, source);
  };
  assert.equal(edit('"type":"score","score":{"name":"@s","objective":"k","value":"5"}', { 'score.name': '@p' }),
    '"score":{"value":"5","name":"@p","objective":"k"},"type":"score"');
  assert.equal(edit('"nbt":"a","source":"storage","storage":"x:y"', { nbt: 'b' }), '"storage":"x:y","nbt":"b","source":"storage"');
  assert.equal(edit('"player":{"name":"A","id":[I;1,2,3,4]}', { hat: false }), '"object":"player","player":{"name":"A","id":[I;1,2,3,4]},"hat":false');
  assert.equal(edit('"translate":"a","with":["","{\\"b\\":1}"]', { fallback: '' }), '"translate":"a","with":["","{\\"b\\":1}"]');
  assert.equal(readContent('"mystery":1'), undefined);
});

test('lists of lines', () => {
  assert.equal(short(fromLines([[{ text: 'a', style: {} }], [], [{ text: 'b', style: { bold: true } }]])), '[["",{"text":"a"}],[""],["",{"text":"b","bold":true}]]');
  assert.equal(fromLines([[]]), '[]');
  assert.deepEqual(linesToRuns(parseValue('[["",{"text":"a"}],"b"]').value).map(r => r.text), ['a', '\n', 'b']);
});

test('shadow colors', () => {
  assert.equal(writeShadow({ color: '#ff0000', alpha: 255 }), '-65536');
  assert.equal(writeShadow({ color: '#00ff00', alpha: 127 }), String(0x7f00ff00));
  for (const c of [{ color: '#000000', alpha: 255 }, { color: '#12ab0f', alpha: 3 }, { color: '#ffffff', alpha: 128 }]) {
    assert.deepEqual(readShadow(writeShadow(c)), c);
  }
  assert.equal(readShadow(NO_SHADOW)!.alpha, 0);
  assert.deepEqual(readShadow('[1.0f,0,0.5d,1]'), { color: '#ff0080', alpha: 255 });
  assert.deepEqual(readShadow('4294901760'), { color: '#ff0000', alpha: 255 });
  assert.equal(readShadow('"red"'), undefined);
  assert.equal(readShadow('[1,2]'), undefined);

  const styled = '["",{"text":"a","color":"red","shadow_color":-65536},{"text":"b","shadow_color":0},{"text":"c"}]';
  assert.equal(round(styled), styled);
  assert.equal(round('[{"text":"a","shadow_color":-65536},"b"]'), '["",{"text":"ab","shadow_color":-65536}]');
  assert.equal(round('{"selector":"@s","shadow_color":[1f,0f,0f,1f]}'), '["",{"selector":"@s","shadow_color":[1f,0f,0f,1f]}]');
});

test('events write the documented shapes', () => {
  const cases: [EventKind, string, EventValues, string][] = [
    ['click', 'run_command', { command: 'say hi' }, '{"action":"run_command","command":"say hi"}'],
    ['click', 'suggest_command', { command: '/msg @p ' }, '{"action":"suggest_command","command":"/msg @p "}'],
    ['click', 'open_url', { url: 'https://a.b/c' }, '{"action":"open_url","url":"https://a.b/c"}'],
    ['click', 'copy_to_clipboard', { value: ' a"b ' }, '{"action":"copy_to_clipboard","value":" a\\"b "}'],
    ['click', 'change_page', { page: '3' }, '{"action":"change_page","page":3}'],
    ['click', 'show_dialog', { dialog: 'a:b' }, '{"action":"show_dialog","dialog":"a:b"}'],
    ['click', 'show_dialog', { dialog: '{"type":"minecraft:notice","title":"x"}' }, '{"action":"show_dialog","dialog":{"type":"minecraft:notice","title":"x"}}'],
    ['click', 'custom', { id: 'a:b', payload: '{"x":1b}' }, '{"action":"custom","id":"a:b","payload":{"x":1b}}'],
    ['click', 'custom', { id: 'a:b', payload: 'two words' }, '{"action":"custom","id":"a:b","payload":"two words"}'],
    ['hover', 'show_text', { value: '["",{"text":"x","bold":true}]' }, '{"action":"show_text","value":["",{"text":"x","bold":true}]}'],
    ['hover', 'show_item', { id: 'stone', count: '2', components: '{"minecraft:custom_name":"a"}' }, '{"action":"show_item","id":"stone","count":2,"components":{"minecraft:custom_name":"a"}}'],
    ['hover', 'show_entity', { id: 'pig', uuid: '0-0-0-0-1', name: '' }, '{"action":"show_entity","id":"pig","uuid":"0-0-0-0-1"}'],
    ['hover', 'show_entity', { id: 'pig', uuid: '[I;1,2,3,4]', name: '"x"' }, '{"action":"show_entity","id":"pig","uuid":[I;1,2,3,4],"name":"x"}'],
  ];
  for (const [kind, action, values, source] of cases) {
    for (const field of EVENTS[kind][action]) assert.equal(checkEvent(field, values[field.name] ?? ''), undefined, action);
    assert.equal(writeEvent(kind, action, values), source);
    const read = readEvent(kind, source)!;
    assert.equal(writeEvent(kind, read.action, read.values, source), source, 'reading and writing changes nothing');
    assert.ok(eventLabel(kind, source).startsWith(action));
  }
  const numeric = '{"action":"custom","id":"a:b","payload":"5"}';
  assert.equal(writeEvent('click', 'custom', readEvent('click', numeric)!.values), numeric);
  assert.equal(readEvent('click', '{"action":"open_file","path":"x"}'), undefined);
  assert.equal(readEvent('click', '{"action":"toString"}'), undefined);
  const extra = '{"action":"run_command","command":"a","future":1}';
  assert.equal(writeEvent('click', 'run_command', { command: 'b' }, extra), '{"action":"run_command","command":"b","future":1}');
  assert.equal(writeEvent('click', 'open_url', { url: 'https://a' }, extra), '{"action":"open_url","url":"https://a"}');
});

test('event values are checked', () => {
  const check = (kind: EventKind, action: string, name: string, value: string) => checkEvent(EVENTS[kind][action].find(f => f.name === name)!, value);
  assert.equal(check('click', 'run_command', 'command', ''), 'required');
  assert.equal(check('click', 'open_url', 'url', 'example.com'), 'badUrl');
  assert.equal(check('click', 'open_url', 'url', 'javascript:alert(1)'), 'badUrl');
  assert.equal(check('click', 'change_page', 'page', '0'), 'badInteger');
  assert.equal(check('click', 'show_dialog', 'dialog', '{"a"'), 'badValue');
  assert.equal(check('hover', 'show_item', 'components', 'x'), 'badValue');
  assert.equal(check('hover', 'show_entity', 'uuid', 'x'), 'badValue');
  assert.equal(check('hover', 'show_item', 'count', ''), undefined);
});

test('events of the old format', () => {
  assert.equal(upgradeEvent('click', '{"action":"run_command","value":"/say hi"}'), '{"action":"run_command","command":"/say hi"}');
  assert.equal(upgradeEvent('click', '{"action":"change_page","value":"2"}'), '{"action":"change_page","page":2}');
  assert.equal(upgradeEvent('hover', '{"action":"show_text","contents":{"text":"a"}}'), '{"action":"show_text","value":{"text":"a"}}');
  assert.equal(upgradeEvent('hover', '{"action":"show_item","contents":{"id":"stone","count":1}}'), '{"action":"show_item","id":"stone","count":1}');
  assert.equal(upgradeEvent('hover', '{"action":"show_entity","contents":{"type":"pig","id":"0-0-0-0-1"}}'), '{"action":"show_entity","id":"pig","uuid":"0-0-0-0-1"}');
  assert.equal(upgradeEvent('click', '{"action":"run_command"}'), undefined);
  // Kept as it is until it is edited.
  const old = '{"text":"a","clickEvent":{"action":"run_command","value":"/say hi"}}';
  assert.equal(round(old), `["",${old}]`);
  const both = '["",{"text":"a","click_event":{"action":"open_url","url":"https://a"},"hover_event":{"action":"show_text","value":"x"}},{"text":"b"}]';
  assert.equal(round(both), both);
});

test('font and insertion', () => {
  const s = '["",{"text":"a","font":"minecraft:uniform","insertion":"x \\"y\\""},{"text":"b","font":"minecraft:uniform"},{"selector":"@s","insertion":"z"}]';
  assert.equal(round(s), s);
  assert.equal(round('[{"text":"a","font":"f","insertion":"i"},"b"]'), '["",{"text":"ab","font":"f","insertion":"i"}]');
  assert.deepEqual(runs(s)[0].style.insertion, 'x "y"');
  // An empty insertion is not the same as none.
  assert.equal(round('[{"text":"a","insertion":""},{"text":"b"}]'), '["",{"text":"ab","insertion":""}]');
  assert.equal(round('["",{"text":"a","insertion":""},{"text":"b"}]'), '["",{"text":"a","insertion":""},{"text":"b"}]');
});

test('gradients', () => {
  const even = (...colors: string[]) => spread(colors.map((color, i) => ({ color, at: i / 100 })));
  assert.deepEqual(gradient(even('#000000', '#ffffff'), 3), ['#000000', '#808080', '#ffffff']);
  assert.deepEqual(gradient(even('#ff0000', '#00ff00', '#0000ff'), 5), ['#ff0000', '#808000', '#00ff00', '#008080', '#0000ff']);
  assert.deepEqual(gradient(even('#123456', '#ffffff'), 1), ['#123456']);
  assert.deepEqual(gradient(even('#123456', '#ffffff'), 0), []);
  // Placed freely, in any order; the outer colors go on to the ends.
  const free = [{ color: '#ffffff', at: .75 }, { color: '#000000', at: .25 }];
  assert.deepEqual(gradient(free, 5), ['#000000', '#000000', '#808080', '#ffffff', '#ffffff']);
  assert.deepEqual(gradient([{ color: '#000000', at: .5 }, { color: '#ffffff', at: .5 }], 3), ['#000000', '#ffffff', '#ffffff']);
  assert.deepEqual(spread(free), [{ color: '#000000', at: 0 }, { color: '#ffffff', at: 1 }]);
  assert.deepEqual(characters('a한👨‍👩‍👧e\u0301'), ['a', '한', '👨‍👩‍👧', 'e\u0301']);
});

test('reading files out of a jar', async () => {
  const entry = (name: string, data: Buffer, method: 0 | 8) => {
    const body = method ? zlib.deflateRawSync(data) : data, n = Buffer.from(name);
    const local = Buffer.alloc(30), central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(method, 8); local.writeUInt32LE(body.length, 18); local.writeUInt16LE(n.length, 26);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(method, 10); central.writeUInt32LE(body.length, 20); central.writeUInt16LE(n.length, 28);
    return { local: Buffer.concat([local, n, body]), central, n };
  };
  const all = [entry('a/stored.txt', Buffer.from('one'), 0), entry('b/packed.txt', Buffer.from('two'.repeat(500)), 8)];
  let offset = 0;
  const directory = Buffer.concat(all.flatMap(e => { e.central.writeUInt32LE(offset, 42); offset += e.local.length; return [e.central, e.n]; }));
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'texter-'));
  const file = path.join(folder, 'x.jar'), bad = path.join(folder, 'bad.jar');
  fs.writeFileSync(file, Buffer.concat([...all.map(e => e.local), directory, end, Buffer.from('a comment')]));
  fs.writeFileSync(bad, 'nothing');
  const jar = await Jar.open(file);
  assert.equal((await jar.read('a/stored.txt'))!.toString(), 'one');
  assert.equal((await jar.read('b/packed.txt'))!.toString(), 'two'.repeat(500));
  assert.equal(await jar.read('missing'), undefined);
  await jar.close();
  await assert.rejects(Jar.open(bad));
  await assert.rejects(Jar.open(path.join(folder, 'none.jar')));
});

test('the sprite list', () => {
  const sprites: Record<string, [string | null, string, string[]][]> = JSON.parse(fs.readFileSync('definitions/sprites/26.3.json', 'utf8'));
  const has = (atlas: string, sprite: string) => sprites[atlas].some(([, start, names]) => names.some(n => start + n === sprite));
  assert.ok(has('items', 'item/apple'));
  assert.ok(has('blocks', 'block/stone'));
  assert.ok(has('blocks', 'entity/bell/bell_body'));
  assert.ok(has('gui', 'mob_effect/speed'));
  assert.ok(!has('blocks', 'item/apple'));
});
