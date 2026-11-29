import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { detect, fileKind } from '../src/text/detect.ts';
import { layOut } from '../src/text/format.ts';
import { Schema } from '../src/text/schema.ts';

const schema = new Schema(JSON.parse(fs.readFileSync('definitions/26.3.json', 'utf8')));
const fn = (s: string) => detect(s, 'function', schema).map(f => [f.label, s.slice(f.start, f.end), f.runs ? 'ok' : 'bad']);
const json = (path: string, value: unknown) => {
  const source = JSON.stringify(value, null, 2);
  const kind = fileKind(path, schema);
  return kind ? detect(source, kind, schema).map(f => [f.label, JSON.stringify(JSON.parse(source.slice(f.start, f.end))), f.inline]) : undefined;
};
const one = (label: string, text: string) => [[label, text, 'ok']];

test('tellraw and title', () => {
  assert.deepEqual(fn('tellraw @a {"text":"x"}'), one('tellraw', '{"text":"x"}'));
  assert.deepEqual(fn('tellraw @a[name="a b",tag=x]  "x"  '), one('tellraw', '"x"'));
  assert.deepEqual(fn('execute as @a at @s run title @s actionbar "run tellraw @a 1"'), one('title actionbar', '"run tellraw @a 1"'));
  assert.deepEqual(fn('execute if entity @e[name="run tellraw @a"] run say hi'), []);
  assert.deepEqual(fn('return run execute run minecraft:tellraw @a ["",{"text":"x"}]'), one('tellraw', '["",{"text":"x"}]'));
  assert.deepEqual(fn('$tellraw @a {"text":"$(v)"}'), one('tellraw', '{"text":"$(v)"}'));
  assert.deepEqual(fn('title @a times 1 2 3\ntitle @a clear\n# tellraw @a "x"\nsay tellraw @a "x"'), []);
  assert.deepEqual(fn('tellraw @a {"text":"x"'), [['tellraw', '{"text":"x"', 'bad']]);
  assert.deepEqual(fn('tellraw @a "x" y'), [['tellraw', '"x" y', 'bad']]);
  assert.deepEqual(fn('$tellraw @a $(whole)'), [['tellraw', '$(whole)', 'bad']]);
  assert.deepEqual(fn('tellraw @a \ntellraw @a'), one('tellraw', ''));
  assert.deepEqual(fn('say 1\r\ntitle @a subtitle "x"\r\n'), one('title subtitle', '"x"'));
});

test('continued lines', () => {
  const s = 'tellraw @a \\\n    ["", \\\r\n     {"text":"x"}]\nsay 1';
  assert.deepEqual(fn(s), one('tellraw', '["", \\\r\n     {"text":"x"}]'));
});

test('other commands with a component argument', () => {
  assert.deepEqual(fn('bossbar add a:b {"text":"x"}'), one('bossbar add', '{"text":"x"}'));
  assert.deepEqual(fn('bossbar set a:b name "x"'), one('bossbar set name', '"x"'));
  assert.deepEqual(fn('scoreboard objectives add a dummy {text:x}'), one('scoreboard objectives add', '{text:x}'));
  assert.deepEqual(fn('scoreboard objectives modify a displayname "x"'), one('scoreboard objectives modify displayname', '"x"'));
  assert.deepEqual(fn('scoreboard players display numberformat @s a fixed "x"'), one('scoreboard players display numberformat fixed', '"x"'));
  assert.deepEqual(fn('team add t "x"'), one('team add', '"x"'));
  assert.deepEqual(fn('team modify t prefix [{"text":"x"}]'), one('team modify prefix', '[{"text":"x"}]'));
  assert.deepEqual(fn('datapack create a "x"'), one('datapack create', '"x"'));
});

test('item components', () => {
  assert.deepEqual(fn('give @s minecraft:item_frame[minecraft:custom_name=[{"text":"123"}]]'), one('give custom_name', '[{"text":"123"}]'));
  assert.deepEqual(fn('give @s stick[ custom_name = "a" , lore = ["b", {text: "c"}], !damage, item_name={text:"d"}] 3'),
    [['give custom_name', '"a"', 'ok'], ['give lore', '["b", {text: "c"}]', 'ok'], ['give item_name', '{text:"d"}', 'ok']]);
  assert.deepEqual(fn('item replace entity @s weapon with written_book[written_book_content={pages:["p1",{raw:"p2",filtered:"p3"}],title:"t",author:"a"}]'),
    [['item written_book_content.pages[0]', '"p1"', 'ok'], ['item written_book_content.pages[1].raw', '"p2"', 'ok'], ['item written_book_content.pages[1].filtered', '"p3"', 'ok']]);
  assert.deepEqual(fn('clear @a *[custom_name="x"|custom_name="y",written_book_content~{pages:{contains:["z"]}}]'),
    [['clear custom_name', '"x"', 'ok'], ['clear custom_name', '"y"', 'ok'], ['clear written_book_content.pages.contains[0]', '"z"', 'ok']]);
  assert.deepEqual(fn('give @s chest[container=[{slot:0,item:{id:"stick",components:{"minecraft:custom_name":"in"}}}]]'),
    one('give container[0].item.components.custom_name', '"in"'));
  assert.deepEqual(fn('execute if items entity @s weapon *[item_name="x"] run say'), one('execute item_name', '"x"'));
  assert.deepEqual(fn('give @s stick[custom_name={"text":"x"]'), [['give custom_name', '{"text":"x"', 'bad']]);
  assert.deepEqual(fn('give @s stick[custom_data={custom_name:"x"},item_model="a"]'), []);
});

test('entities, blocks and inline data', () => {
  assert.deepEqual(fn('summon zombie ~ ~ ~ {CustomName:"x",Tags:["a"]}'), one('summon CustomName', '"x"'));
  assert.deepEqual(fn('summon text_display ~ ~1 ~ {text:{text:"x"},Passengers:[{id:"minecraft:item_display",CustomName:"y"}]}'),
    [['summon text', '{text:"x"}', 'ok'], ['summon Passengers[0].CustomName', '"y"', 'ok']]);
  assert.deepEqual(fn('summon item ~ ~ ~ {Item:{id:"stone",count:1,components:{custom_name:"n"}}}'), one('summon Item.components.custom_name', '"n"'));
  assert.deepEqual(fn('setblock ~ ~ ~ oak_sign[rotation=1]{front_text:{messages:["a","b","",""]}}').map(x => x[0]),
    [0, 1, 2, 3].map(i => `setblock front_text.messages[${i}]`));
  assert.deepEqual(fn('data merge entity @s {CustomName:"x"}'), one('data CustomName', '"x"'));
  assert.deepEqual(fn('data modify entity @e[limit=1] CustomName set value {text:"x"}'), one('data', '{text:"x"}'));
  assert.deepEqual(fn('data modify entity @s Item.components."minecraft:lore" append value "x"'), one('data', '"x"'));
  assert.deepEqual(fn('data modify block ~ ~ ~ front_text.messages[0] set value "x"'), one('data', '"x"'));
  assert.deepEqual(fn('data modify storage a:b CustomName set value "x"'), []);
  assert.deepEqual(fn('kill @e[type=zombie,nbt={CustomName:"x"},name=!b]'), one('kill @nbt CustomName', '"x"'));
  assert.deepEqual(fn('dialog show @s {type:"minecraft:notice",title:"x",body:[{type:"plain_message",contents:{text:"y"}}]}'),
    [['dialog title', '"x"', 'ok'], ['dialog body[0].contents', '{text:"y"}', 'ok']]);
  assert.deepEqual(fn('item modify entity @s weapon {type:"minecraft:set_name",name:"x"}'), one('item name', '"x"'));
  assert.deepEqual(fn('item modify entity @s weapon [{type:"set_name",name:"x"}]'), one('item [0].name', '"x"'));
  assert.deepEqual(fn('tp @s 1 2 3\nteleport @s @p\ngive @s stick 3\nfunction a:b {CustomName:"x"}'), []);
});

test('JSON files', () => {
  const d = '/w/data/ns/';
  assert.deepEqual(json('/w/pack.mcmeta', { pack: { description: 'x', min_format: 121, max_format: 121 } }), [['pack.description', '"x"', false]]);
  assert.deepEqual(json(d + 'advancement/a/b.json', { display: { icon: { id: 'stone', components: { 'minecraft:custom_name': 'n' } }, title: { text: 't' }, description: ['', { text: 'd' }] }, criteria: {} }),
    [['display.icon.components.custom_name', '"n"', false], ['display.title', '{"text":"t"}', false], ['display.description', '["",{"text":"d"}]', false]]);
  assert.deepEqual(json(d + 'loot_table/a.json', { pools: [{ rolls: 1, entries: [{ type: 'minecraft:item', name: 'minecraft:stick', modifier: [{ type: 'minecraft:set_name', name: 'x' }, { type: 'set_lore', lore: ['y'], mode: 'append' }, { type: 'set_components', components: { 'minecraft:item_name': 'z' } }] }] }] }),
    [['pools[0].entries[0].modifier[0].name', '"x"', false], ['pools[0].entries[0].modifier[1].lore', '["y"]', false], ['pools[0].entries[0].modifier[2].components.item_name', '"z"', false]]);
  assert.deepEqual(json(d + 'item_modifier/a.json', { type: 'set_name', name: 'x' }), [['name', '"x"', false]]);
  assert.deepEqual(json(d + 'enchantment/a.json', { description: { translate: 'x' } }), [['description', '{"translate":"x"}', false]]);
  assert.deepEqual(json(d + 'jukebox_song/a.json', { description: 'x', sound_event: 'y' }), [['description', '"x"', false]]);
  assert.deepEqual(json(d + 'recipe/a.json', { type: 'minecraft:crafting_shapeless', ingredients: ['stone'], result: { id: 'stone', components: { custom_name: 'x' } } }),
    [['result.components.custom_name', '"x"', false]]);
  assert.deepEqual(json(d + 'dialog/a.json', { type: 'minecraft:multi_action', title: 't', actions: [{ label: 'l', tooltip: 'p', action: { type: 'run_command', command: 'x' } }] })!.map(x => x[0]),
    ['title', 'actions[0].label', 'actions[0].tooltip']);
  assert.equal(json(d + 'tags/block/a.json', { values: ['x'] }), undefined);
  assert.equal(json('/w/package.json', { description: 'x' }), undefined);
  assert.deepEqual(json('/data/x/y/data/ns/worldgen/biome/a.json', { temperature: 1 }), []);
});

test('an error elsewhere in a JSON file does not hide the rest', () => {
  const s = '{"display":{"title":"x","description":"y",},}';
  const kind = fileKind('/data/n/advancement/a.json', schema)!;
  assert.deepEqual(detect(s, kind, schema).map(f => [f.label, !!f.runs]), [['display.title', true], ['display.description', true]]);
  const bad = '{"display":{"title":{"text":"x",},"description":"y"}}';
  assert.deepEqual(detect(bad, kind, schema).map(f => [f.label, !!f.runs]), [['display.title', false], ['display.description', true]]);
});

test('layout', () => {
  const source = '["",{"text":"hello"},{"text":" test"}]';
  assert.equal(layOut(source, { inline: true }), source);
  const expected = '[\n  "",\n  {\n    "text": "hello"\n  },\n  {\n    "text": " test"\n  }\n]';
  assert.equal(layOut(source, { inline: false, indent: '  ', base: '', eol: '\n' }), expected);
  assert.equal(layOut(source, { inline: false, indent: '  ', base: '\t', eol: '\r\n' }), expected.replaceAll('\n', '\r\n\t'));
  assert.equal(layOut('["",{"text":"a","x":[],"n":12345678901234567890}]', { inline: false, indent: ' ', base: '', eol: '\n' }),
    '[\n "",\n {\n  "text": "a",\n  "x": [],\n  "n": 12345678901234567890\n }\n]');
});

test('lore is edited as a whole', () => {
  const lines = (s: string) => detect(s, 'function', schema).map(f => [f.label, s.slice(f.start, f.end), f.lines]);
  assert.deepEqual(lines('give @s stick[lore=[]]'), [['give lore', '[]', true]]);
  assert.deepEqual(lines('summon item ~ ~ ~ {Item:{id:"stone",components:{"minecraft:lore":["a","b"]}}}'), [['summon Item.components.lore', '["a","b"]', true]]);
  assert.deepEqual(lines('data modify entity @s Item.components."minecraft:lore" set value ["a","b"]'), [['data', '["a","b"]', true]]);
  assert.deepEqual(lines('data modify entity @s Item.components."minecraft:lore" append value "a"'), [['data', '"a"', false]]);
  assert.deepEqual(lines('give @s stick[custom_name=["a"]]'), [['give custom_name', '["a"]', false]]);
  const source = JSON.stringify({ type: 'minecraft:set_lore', lore: [['', { text: 'a' }], ['', { text: 'b' }, { text: 'c' }]], mode: 'replace_all' });
  const found = detect(source, fileKind('/data/n/item_modifier/a.json', schema)!, schema);
  assert.deepEqual(found.map(f => [f.label, f.lines]), [['lore', true]]);
  assert.deepEqual(found[0].runs!.map(r => r.text), ['a', '\n', 'bc']);
});
