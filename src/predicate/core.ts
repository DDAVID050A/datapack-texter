/**
 * Predicates as a tree of conditions: what is in it, and how it changes. Nothing of the page or VS Code here.
 * A predicate is one condition; before 26.3 it may be a list of them, which must all pass.
 */
import { short, written } from '../item/core/data.ts';
import type { Engine, Ref } from '../item/core/engine.ts';
import { clone, get, isObj, num, set, type Obj, type Path, type Val } from '../item/core/value.ts';

const CONDITION = '::java::data::loot::LootCondition';
const PREDICATE = '::java::data::predicate::Predicate';
const ITEM = '::java::data::advancement::predicate::ItemPredicate';
const COMPONENTS = '::java::world::component::DataComponentPredicate';
const PREDICATE_REF = '::java::data::predicate::PredicateRef';
const ref = (p: string): Ref => ({ n: { k: 'ref', p }, e: {} });
export const conditionRef = () => ref(CONDITION);
export const predicateRef = () => ref(PREDICATE);

/** What may stand where the predicate is: in a file a predicate; in another file also the ID of one, only a list, what an item has to be, or what its components have to be. */
export function rootRef(root?: 'predicate' | 'ref' | 'list' | 'item' | 'components' | 'modifier' | 'functions' | 'dialog' | 'loot'): Ref {
  if (root === 'list') return { n: { k: 'list', i: { k: 'ref', p: CONDITION } }, e: {} };
  return ref(root === 'ref' ? PREDICATE_REF : root === 'item' ? ITEM : root === 'components' ? COMPONENTS : PREDICATE);
}

/** Since 26.3, conditions are told apart by `type`, may be IDs of other predicates, and a predicate is no list. */
export const isNew = (e: Engine) => e.data.atLeast('26.3');
export const typeKey = (e: Engine) => (isNew(e) ? 'type' : 'condition');

/** What a condition is, without minecraft:; also when it is written as another version has it. */
export function typeOf(v: Val | undefined): string | undefined {
  if (!isObj(v)) return undefined;
  const t = v.type ?? v.condition;
  return typeof t === 'string' ? short(t) : undefined;
}

const GROUPS = new Set(['all_of', 'any_of', 'alternative']);
/** `list`: a list of conditions, which must all pass. `ref`: the ID of another predicate. */
export type Kind = 'list' | 'all' | 'any' | 'not' | 'ref' | 'leaf';
export function kindOf(v: Val | undefined): Kind {
  if (Array.isArray(v)) return 'list';
  if (typeof v === 'string') return 'ref';
  const t = typeOf(v);
  return t === 'all_of' ? 'all' : t && GROUPS.has(t) ? 'any' : t === 'inverted' ? 'not' : 'leaf';
}
export const isGroup = (k: Kind) => k === 'list' || k === 'all' || k === 'any';

/** The conditions in a condition, by their paths. */
export function childrenOf(v: Val | undefined, path: Path = []): Path[] {
  const kind = kindOf(v);
  if (kind === 'list') return (v as Val[]).map((_, i) => [...path, i]);
  if (kind === 'not') return (v as Obj).term === undefined ? [] : [[...path, 'term']];
  if (kind !== 'all' && kind !== 'any') return [];
  const terms = (v as Obj).terms;
  if (terms === undefined) return [];
  return Array.isArray(terms) ? terms.map((_, i) => [...path, 'terms', i]) : [[...path, 'terms']];
}
/** The keys of a condition that are drawn in the tree and not in the form. */
export const treeKeys = (v: Val | undefined) => new Set(['type', 'condition', ...(kindOf(v) === 'not' ? ['term'] : isGroup(kindOf(v)) ? ['terms'] : [])]);

export const samePath = (a: Path, b: Path) => a.length === b.length && a.every((x, i) => x === b[i]);
export const startsWith = (path: Path, start: Path) => path.length >= start.length && start.every((x, i) => x === path[i]);

/** The path of the condition a condition is in; undefined for the whole. */
export function parentOf(path: Path): Path | undefined {
  if (!path.length) return undefined;
  const up = path.slice(0, -1);
  return up.at(-1) === 'terms' ? up.slice(0, -1) : up;
}
/** All conditions from the top down, as they are shown. */
export function walk(v: Val | undefined, path: Path = [], depth = 0): { path: Path; depth: number }[] {
  if (v === undefined || v === null) return [];
  return [{ path, depth }, ...childrenOf(get(v, path), path).flatMap((p) => walk(v, p, depth + 1))];
}
/** The condition that has the value at a path. */
export function ownerOf(v: Val | undefined, path: Path): Path {
  return walk(v).filter((n) => startsWith(path, n.path)).at(-1)?.path ?? [];
}

// ---- new conditions ---------------------------------------------------------------------------------------

/** Better starts than the least there can be. */
const STARTS: Record<string, Obj> = {
  random_chance: { chance: 0.5 },
  random_chance_with_looting: { chance: 0.5, looting_multiplier: 0.1 },
  random_chance_with_enchanted_bonus: { unenchanted_chance: 0.5, enchanted_chance: 0.5 },
  table_bonus: { chances: [0.1, 0.2, 0.3] },
  time_check: { value: { min: 0, max: 12000 }, period: 24000 },
  weather_check: { raining: true },
  value_check: { value: 1, range: { min: 1 } },
  int_value_check: { value: 1, test: { min: 1 } },
  float_value_check: { value: 1, test: { min: 1 } },
};

/** The types of conditions the version has. */
export function conditionTypes(e: Engine): string[] {
  const inSchema = Object.entries(e.data.raw.schema.disp['minecraft:loot_condition']).filter(([, ds]) => ds.some((d) => e.data.active(d))).map(([k]) => k);
  return [...(e.data.registry('loot_condition_type') ?? inSchema)];
}

/** Adds what is required and missing; an object of another type first needs its type. */
function complete(e: Engine, v: Obj): Obj {
  let out = v;
  // One field may ask for others.
  for (let pass = 0; pass < 4; pass++) {
    const r = e.resolve(conditionRef(), out);
    const todo = r.kind === 'struct' ? r.fields.filter((f) => !f.optional && !(f.key in out)) : [];
    if (!todo.length) break;
    for (const f of todo) out = { ...out, [f.key]: e.generate(f.type) };
  }
  return out;
}

/** Keeps a field only where the version takes it. */
function withFields(e: Engine, v: Obj, fields: Obj): Obj {
  let out = v;
  for (const [key, value] of Object.entries(fields)) {
    const r = e.resolve(conditionRef(), out);
    const f = r.kind === 'struct' ? r.fields.find((x) => x.key === key) : undefined;
    if (f && !e.validate(f.type, value).some((i) => i.severity === 'error')) out = { ...out, [key]: clone(value) };
  }
  return out;
}

export function newCondition(e: Engine, type: string): Obj {
  const start: Obj = { [typeKey(e)]: written(type) };
  // Empty until conditions are put into them.
  if (GROUPS.has(type)) return { ...start, terms: [] };
  if (type === 'inverted') return start;
  return complete(e, withFields(e, start, STARTS[type] ?? {}));
}

// ---- changes ----------------------------------------------------------------------------------------------
// Each gives the new predicate and the condition to show next.

export interface Changed { value: Val | undefined; at: Path }

const group = (e: Engine, type: string, terms: Val[]): Obj => ({ [typeKey(e)]: written(type), terms });

/** Adds a condition into a group, an empty NOT, or beside a condition. */
export function add(e: Engine, root: Val | undefined, at: Path, condition: Val): Changed {
  if (root === undefined || root === null) return { value: condition, at: [] };
  const target = get(root, at);
  const kind = kindOf(target);
  if (kind === 'list') return { value: set(root, [...at, (target as Val[]).length], condition), at: [...at, (target as Val[]).length] };
  if (kind === 'all' || kind === 'any') {
    const terms = (target as Obj).terms;
    // One condition, or a tag of predicates, may stand there without a list. A tag cannot be in one.
    const list = terms === undefined ? [] : Array.isArray(terms) ? terms : [typeof terms === 'string' && terms.startsWith('#') ? { [typeKey(e)]: written('all_of'), terms } : terms];
    return { value: set(root, [...at, 'terms'], [...list, condition]), at: [...at, 'terms', list.length] };
  }
  if (kind === 'not' && (target as Obj).term === undefined) return { value: set(root, [...at, 'term'], condition), at: [...at, 'term'] };
  const last = at.at(-1);
  if (typeof last === 'number') return insert(root, at.slice(0, -1), last + 1, condition);
  // The whole, or the one of a NOT: both go into an AND.
  return { value: set(root, at, group(e, 'all_of', [target as Val, condition])), at: [...at, 'terms', 1] };
}
function insert(root: Val, list: Path, index: number, condition: Val): Changed {
  const items = [...(get(root, list) as Val[])];
  items.splice(index, 0, condition);
  return { value: set(root, list, items), at: [...list, index] };
}

export function remove(root: Val | undefined, at: Path): Changed {
  if (!at.length) return { value: undefined, at: [] };
  const last = at.at(-1);
  if (last === 'terms') return { value: set(root, at, []), at: at.slice(0, -1) };
  const value = set(root, at, undefined);
  if (typeof last !== 'number') return { value, at: at.slice(0, -1) };
  // The one that took its place, the one before, or the group.
  const left = (get(value, at.slice(0, -1)) as Val[]).length;
  return { value, at: left ? [...at.slice(0, -1), Math.min(last, left - 1)] : parentOf(at)! };
}

export function duplicate(e: Engine, root: Val, at: Path): Changed {
  const copy = clone(get(root, at)) as Val;
  const last = at.at(-1);
  if (typeof last === 'number') return insert(root, at.slice(0, -1), last + 1, copy);
  if (last === 'terms') return { value: set(root, at, [get(root, at) as Val, copy]), at: [...at, 1] };
  return { value: set(root, at, group(e, 'all_of', [get(root, at) as Val, copy])), at: [...at, 'terms', 1] };
}

/** Puts a condition into a new AND, OR or NOT, which takes its place. */
export function wrap(e: Engine, root: Val, at: Path, type: 'all_of' | 'any_of' | 'inverted'): Changed {
  const v = get(root, at) as Val;
  // A list means AND already.
  const terms = Array.isArray(v) ? v : [v];
  // From 26.3 on, a NOT takes no list.
  const term = Array.isArray(v) && isNew(e) ? group(e, 'all_of', v) : v;
  return { value: set(root, at, type === 'inverted' ? { [typeKey(e)]: written(type), term } : group(e, type, terms)), at };
}
/** The only condition of a group or a NOT, which can take its place. */
export function onlyChild(v: Val | undefined): Path | undefined {
  const c = childrenOf(v);
  return c.length === 1 ? c[0] : undefined;
}
export function unwrap(root: Val, at: Path): Changed {
  const child = onlyChild(get(root, at));
  return child ? { value: set(root, at, get(root, [...at, ...child])), at } : { value: root, at };
}

/** One place up or down among its neighbours. */
export function shift(root: Val, at: Path, by: 1 | -1): Changed {
  const i = at.at(-1), list = at.slice(0, -1);
  const items = get(root, list);
  if (typeof i !== 'number' || !Array.isArray(items) || i + by < 0 || i + by >= items.length) return { value: root, at };
  const next = [...items];
  [next[i], next[i + by]] = [next[i + by], next[i]];
  return { value: set(root, list, next), at: [...list, i + by] };
}

/** Moves a condition into a group, before the one at `index`. */
export function move(e: Engine, root: Val, from: Path, to: Path, index: number): Changed {
  const same = { value: root, at: from };
  // Not into itself.
  if (!from.length || startsWith(to, from)) return same;
  const v = get(root, from) as Val;
  const target = get(root, to);
  if (kindOf(target) === 'not') { if ((target as Obj).term !== undefined) return same; } else if (!isGroup(kindOf(target))) return same;
  // Both places are marked, so that each is found wherever the other half of the move puts it.
  const old: Obj = { '%from': true }, mark: Obj = { '%to': true };
  const added = add(e, set(root, from, old), to, mark);
  let out = added.value as Val;
  if (typeof added.at.at(-1) === 'number') {
    const list = added.at.slice(0, -1);
    const items = (get(out, list) as Val[]).slice(0, -1);
    items.splice(Math.max(0, Math.min(index, items.length)), 0, mark);
    out = set(out, list, items);
  }
  const find = (key: string) => walk(out).map((n) => n.path).find((p) => { const x = get(out, p); return isObj(x) && x[key] === true; })!;
  out = remove(out, find('%from')).value as Val;
  const at = find('%to');
  return { value: set(out, at, v), at };
}

/** Another type in its place; what both have stays. */
export function changeType(e: Engine, root: Val, at: Path, type: string): Changed {
  const old = get(root, at) as Val;
  if (typeOf(old) === type) return { value: root, at };
  const kids = childrenOf(old).map((p) => get(old, p) as Val);
  const made = newCondition(e, type);
  if (GROUPS.has(type)) return { value: set(root, at, { ...made, terms: kids.length ? kids : typeOf(old) === 'inverted' || isGroup(kindOf(old)) ? [] : [old] }), at };
  if (type === 'inverted') {
    if (kids.length > 1) return wrap(e, root, at, 'inverted');
    return { value: set(root, at, kids.length ? { ...made, term: kids[0] } : isGroup(kindOf(old)) ? made : { ...made, term: old }), at };
  }
  const fields = isObj(old) ? Object.fromEntries(Object.entries(old).filter(([k]) => !treeKeys(old).has(k))) : {};
  return { value: set(root, at, complete(e, withFields(e, made, fields))), at };
}

// ---- in short ---------------------------------------------------------------------------------------------

/** A value in a few characters; undefined when it is more than that. */
function brief(v: Val | undefined): string | undefined {
  if (typeof v === 'string') return short(v);
  if (typeof v === 'boolean') return String(v);
  if (num(v) !== undefined) return String(num(v));
  if (Array.isArray(v)) return v.length === 1 ? brief(v[0]) : undefined;
  if (isObj(v) && Object.keys(v).length && Object.keys(v).every((k) => k === 'min' || k === 'max')) {
    const min = brief(v.min), max = brief(v.max);
    return min !== undefined && max !== undefined ? `${min} ~ ${max}` : min !== undefined ? `≥ ${min}` : max !== undefined ? `≤ ${max}` : undefined;
  }
  return undefined;
}

/** What a condition asks for, for the tree: "this · player", "raining: true". */
export function summary(v: Val | undefined): string {
  if (typeof v === 'string') return v;
  if (!isObj(v)) return '';
  const skip = treeKeys(v);
  const parts: string[] = [];
  const tell = (o: Obj) => {
    for (const [key, x] of Object.entries(o)) {
      if (o === v && skip.has(key)) continue;
      const name = short(key);
      if (o === v && name === 'predicate' && isObj(x)) { tell(x); continue; }
      const b = brief(x);
      // Told by the value alone.
      if (b !== undefined && ['entity', 'type', 'entity_type', 'items', 'blocks', 'block', 'name', 'attribute'].includes(name)) parts.push(b);
      else parts.push(b === undefined ? name : `${name}: ${b}`);
    }
  };
  tell(v);
  return parts.slice(0, 3).join(' · ') + (parts.length > 3 ? ' …' : '');
}

// ---- another version --------------------------------------------------------------------------------------

/** Whether conditions are written as the version has them: `type` or `condition`, lists, IDs. */
export function isWrittenFor(e: Engine, root: Val | undefined): boolean {
  const key = typeKey(e), other = key === 'type' ? 'condition' : 'type';
  return walk(root).every(({ path }) => {
    const v = get(root, path);
    if (Array.isArray(v)) return !isNew(e);
    if (typeof v === 'string') return isNew(e);
    return !isObj(v) || !(other in v) || key in v;
  });
}

/** Writes the conditions of another version as this one has them. What is in their fields stays. */
export function rewrite(e: Engine, v: Val): Val {
  const key = typeKey(e);
  const all = (terms: Val) => (Array.isArray(terms) ? terms.map((x) => rewrite(e, x)) : rewrite(e, terms));
  if (Array.isArray(v)) return isNew(e) ? group(e, 'all_of', v.map((x) => rewrite(e, x))) : v.map((x) => rewrite(e, x));
  // A tag of predicates has no older form.
  if (typeof v === 'string') return isNew(e) || v.startsWith('#') ? v : { condition: written('reference'), name: v };
  if (!isObj(v)) return v;
  const type = typeOf(v);
  if (type === 'reference' && isNew(e) && typeof v.name === 'string') return v.name;
  const { type: _type, condition: _condition, ...rest } = v;
  let name = v.type ?? v.condition;
  const out: Obj = rest;
  if (isGroup(kindOf(v)) && out.terms !== undefined) out.terms = isNew(e) || Array.isArray(out.terms) ? all(out.terms) : [rewrite(e, out.terms)];
  if (type === 'inverted' && out.term !== undefined) out.term = rewrite(e, out.term);
  if (type === 'value_check' && isNew(e)) {
    name = written('int_value_check');
    if (out.range !== undefined) { out.test = out.range; delete out.range; }
  }
  if (type === 'block_state_property' && isNew(e)) {
    name = written('match_block');
    if (out.block !== undefined) { out.blocks = out.block; delete out.block; }
    if (out.properties !== undefined) { out.state = out.properties; delete out.properties; }
  }
  return name === undefined ? out : { [key]: name, ...out };
}
