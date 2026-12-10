/**
 * Every form of every trigger in every version: what clicking its chips, modes and types makes
 * must be what the game takes, as the definitions say (checked against them directly, not against the forms).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Json } from '../../src/advancement/core/model.ts';
import { caseValue, defaultOf, inVersion, makeChoice, resolve, type S } from '../../src/advancement/core/schema.ts';
import { newCriterion, triggerConditions, triggerIds } from '../../src/advancement/core/mcdoc.ts';
import { validateAdvancement, validateConditions } from '../../src/advancement/core/validate.ts';
import { TRIGGERS, fieldsFor, triggerFor, triggersFor } from '../../src/advancement/core/triggers.ts';
import { VERSIONS } from '../../src/advancement/core/versions.ts';
import { L, setTexts, tr } from '../../src/advancement/core/texts.ts';
import englishTexts from '../../lang/en_us.json';

// Problems are written in English, as the tests read them.
setTexts('en_us', englishTexts, englishTexts);

type Obj = { [k: string]: Json };

/** Values a form can make: its default, and that with each thing one can add (fields, keys, modes, types), `depth` levels down. */
function variants(s: S, version: string, depth: number): Json[] {
  const r = resolve(s, version);
  const base = defaultOf(r, version);
  const out: Json[] = [base];
  if (depth <= 0) return out;
  switch (r.k) {
    case 'struct':
      for (const f of r.fields) {
        if (!inVersion(version, f)) continue;
        for (const v of variants(f.s, version, depth - 1)) out.push({ ...(base as Obj), [f.key]: v });
      }
      break;
    case 'dispatch':
      for (const c of r.cases) {
        const value = caseValue(r.key, c, version) as Obj;
        out.push(value);
        for (const f of c.fields) if (!f.required && f.key !== r.key) for (const v of variants(f.s, version, depth - 1)) out.push({ ...value, [f.key]: v });
      }
      break;
    case 'choice':
      for (const o of r.options) {
        if ('raw' in o.label && o.label.raw === 'JSON') continue;
        out.push(makeChoice(o, version));
        if (!o.sub) out.push(...variants(o.s, version, depth - 1).slice(1));
      }
      break;
    case 'map':
      for (const k of [...(r.chips ?? []), ...(r.keyOptions ?? [])].slice(0, 40)) {
        const vs = r.valueFor ? r.valueFor(k, version) : r.value;
        for (const v of variants(vs, version, depth - 1)) out.push({ [k]: v });
      }
      break;
    case 'list':
      for (const v of variants(r.of, version, depth - 1)) out.push([v]);
      break;
    default: break;
  }
  return out;
}

const VERSIONS_TO_CHECK = VERSIONS;

/** Every issue but the empty values that a new form leaves to fill in. */
const notEmpty = (i: { message: unknown }) => !(typeof i.message === 'object' && i.message !== null && (i.message as { key?: string }).key === 'advancement.issue.empty');

test('every form of every trigger makes what the game takes', () => {
  const failures: string[] = [];
  let checked = 0;
  for (const version of VERSIONS_TO_CHECK) {
    for (const id of triggerIds(version)) {
      const s = triggerConditions(id, version);
      assert.ok(s, `${version} ${id}: no conditions form`);
      for (const v of variants(s!, version, 3)) {
        checked++;
        // A new form has its IDs and names still to fill in: said, but nothing else may be wrong.
        const issues = validateConditions(id, v, version).filter(notEmpty);
        if (issues.length) failures.push(`${version} ${id} ${JSON.stringify(v).slice(0, 160)} → ${issues.slice(0, 2).map(i => `${i.path}: ${tr(i.message)}`).join('; ')}`);
      }
    }
  }
  console.log(`checked ${checked} values`);
  assert.deepEqual(failures.slice(0, 30), [], `${failures.length} values the game would refuse`);
});

test('entity conditions in 26.3 and later use type, before that condition', () => {
  const player = (version: string) => {
    const s = resolve(triggerConditions('using_item', version)!, version);
    assert.equal(s.k, 'struct');
    const f = (s as { fields: { key: string; s: S }[] }).fields.find(x => x.key === 'player')!;
    return defaultOf(f.s, version) as Obj;
  };
  assert.deepEqual(player('26.4'), { type: 'minecraft:entity_properties', entity: 'this', predicate: {} });
  assert.deepEqual(player('26.3'), { type: 'minecraft:entity_properties', entity: 'this', predicate: {} });
  // Before 26.3 an entity in a criterion is the entity predicate itself.
  assert.deepEqual(player('1.21.4'), {});
  // What 0.7.1 wrote: refused in 26.4, as Spyglass says.
  const old = validateConditions('using_item', { player: { condition: 'minecraft:entity_properties', entity: 'this', predicate: {} } }, '26.4').map(i => tr(i.message));
  assert.equal(old[0], 'Missing key "type"');
  assert.deepEqual(validateConditions('using_item', { player: { condition: 'minecraft:entity_properties', entity: 'this', predicate: {} } }, '26.2'), []);
});

test('the list of triggers and their required conditions match the definitions', () => {
  for (const version of VERSIONS) {
    assert.deepEqual(triggersFor(version).map(t => 'minecraft:' + t.id).sort(), triggerIds(version), version);
    for (const t of TRIGGERS) {
      const def = triggerFor(version, t.id);
      if (!def || !triggerIds(version).includes('minecraft:' + t.id)) continue;
      const s = resolve(triggerConditions(t.id, version)!, version) as { fields?: { key: string; required?: boolean }[] };
      const mine = fieldsFor(version, def).filter(f => f.required).map(f => f.key).sort();
      const theirs = (s.fields ?? []).filter(f => f.required).map(f => f.key).sort();
      assert.deepEqual(mine, theirs, `${version} ${t.id}`);
    }
  }
});

test('a new criterion of every trigger is valid as it is', () => {
  for (const version of VERSIONS) for (const id of triggerIds(version)) {
    const c = newCriterion(id, version);
    assert.deepEqual(validateConditions(id, c.conditions, version).filter(notEmpty), [], `${version} ${id} ${JSON.stringify(c)}`);
  }
  assert.deepEqual(newCriterion('minecraft:recipe_unlocked', '26.3'), { trigger: 'minecraft:recipe_unlocked', conditions: { recipes: '' } });
  assert.deepEqual(newCriterion('minecraft:tick', '26.3'), { trigger: 'minecraft:tick' });
});

test('the sample pack is valid', () => {
  const root = path.resolve('test/advancement/pack/data/example/advancement');
  const files: string[] = [];
  (function walk(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } })(root);
  for (const f of files) assert.deepEqual(validateAdvancement(JSON.parse(fs.readFileSync(f, 'utf8')), '26.3'), [], f);
});

test('terms of all_of and any_of start as a list and take several conditions', () => {
  for (const version of ['26.4', '26.3', '1.21.4']) {
    const player = (resolve(triggerConditions('using_item', version)!, version) as { fields: { key: string; s: S }[] }).fields.find(f => f.key === 'player')!;
    // Find the all_of case of the loot conditions the player takes.
    const find = (s: S): { key: string; cases: { id: string; fields: { key: string; s: S }[] }[] } | undefined => {
      const r = resolve(s, version);
      if (r.k === 'dispatch') return r;
      if (r.k === 'choice') for (const o of r.options) { const x = find(o.s); if (x) return x; }
      if (r.k === 'list') return find(r.of);
      return undefined;
    };
    const lootCondition = find(player.s)!;
    const allOf = lootCondition.cases.find(c => c.id === 'minecraft:all_of')!;
    const terms = defaultOf(allOf.fields.find(f => f.key === 'terms')!.s, version) as Json[];
    assert.ok(Array.isArray(terms) && terms.length === 1, `${version} ${JSON.stringify(terms)}`);
    // A new term is a condition, as the player is: entity_properties of this.
    assert.equal((terms[0] as { [k: string]: Json })[version === '1.21.4' ? 'condition' : 'type'], 'minecraft:entity_properties', version);
    const key = version === '1.21.4' ? 'condition' : 'type';
    const two = { player: version === '1.21.4' ? [{ condition: 'minecraft:all_of', terms: [terms[0], terms[0]] }] : { type: 'minecraft:all_of', terms: [terms[0], { [key]: 'minecraft:random_chance', chance: 0.5 }, 'example:my_predicate'] } };
    assert.deepEqual(validateConditions('using_item', two, version), [], version);
  }
});

test('an empty ID is said', () => {
  const issues = validateConditions('allay_drop_item_on_block', { player: { type: 'minecraft:random_chance_with_enchanted_bonus', unenchanted_chance: 0, enchanted_chance: 0, enchantment: '' } } as never, '26.4');
  assert.ok(issues.some((i) => tr(i.message) === tr(L('advancement.issue.empty'))), issues.map((i) => i.path + ': ' + tr(i.message)).join('; '));
});
