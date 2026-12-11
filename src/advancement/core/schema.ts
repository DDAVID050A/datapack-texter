/**
 * The shapes the forms draw (made from the definitions of the game by shared/mcdoc.ts),
 * their defaults, and reading and writing values by path.
 */
import { type Text } from './texts.ts';
import type { Json } from './model.ts';
import { atLeast } from './versions.ts';

export type S =
  | { k: 'struct'; fields: F[] }
  /** Keys chosen from a registry or a list, each with the same kind of value. */
  | {
    k: 'map'; keyRegistry?: string; keyOptions?: string[]; keyLabel: Text; value: S;
    /** Keys offered as "+ key" chips, as fields are; others are typed. */
    chips?: string[];
    /** A value of its own for each key, such as each component. */
    valueFor?: (key: string, version: string) => S;
    docOf?: (key: string) => string | undefined;
  }
  /** One of fixed values (strings or numbers). */
  | { k: 'enum'; values: { value: string | number; doc?: string }[] }
  | { k: 'string'; registry?: string; options?: string[]; placeholder?: string }
  | { k: 'int'; min?: number }
  | { k: 'float' }
  | { k: 'bool' }
  /** A number, or {min, max}. */
  | { k: 'range'; int: boolean }
  | { k: 'list'; of: S; /** Fewest items the game takes. */ min?: number }
  /** An ID, a #tag, or a list of IDs. */
  | { k: 'ids'; registry: string; tags?: boolean }
  /** One of several forms; the one in use is told by `test`. */
  | { k: 'choice'; options: Choice[] }
  /** A struct whose fields depend on its `type`. */
  | { k: 'dispatch'; key: string; /** The dispatcher, as minecraft:loot_condition. */ registry?: string; cases: { id: string; fields: F[] }[]; /** The case a new value takes. */ prefer?: string }
  | { k: 'json'; placeholder?: string }
  /** A value of any kind, chosen as it is written: true/false, a number, text, a list, an object (custom data). */
  | { k: 'free' }
  /** Made when needed: for recursion and for what differs by version. */
  | { k: 'lazy'; get: (version: string) => S };

export interface F { key: string; s: S; doc?: Text; since?: string; until?: string; required?: boolean }
export interface Choice { label: Text; s: S; test: (v: Json | undefined) => boolean; /** A new value; null for the default of `s`. */ make: (version: string) => Json | null; sub?: string[] }

export const inVersion = (version: string, x: { since?: string; until?: string }) =>
  (!x.since || atLeast(version, x.since)) && (!x.until || !atLeast(version, x.until));

export function resolve(s: S, version: string): S {
  let r = s;
  for (let i = 0; i < 8 && r.k === 'lazy'; i++) r = r.get(version);
  return r;
}

const isObj = (v: Json | undefined): v is { [k: string]: Json } => typeof v === 'object' && v !== null && !Array.isArray(v);

/** What a field holds when it is added. */
export function defaultOf(s: S, version: string): Json {
  const r = resolve(s, version);
  switch (r.k) {
    case 'struct': {
      const o: { [k: string]: Json } = {};
      for (const f of r.fields) if (f.required && inVersion(version, f)) o[f.key] = defaultOf(f.s, version);
      return o;
    }
    case 'map': case 'json': case 'free': return {};
    case 'string': return r.options?.[0] ?? '';
    case 'int': return r.min ?? 0;
    case 'float': return 0;
    case 'bool': return true;
    case 'range': return {};
    case 'list': return Array.from({ length: r.min ?? 0 }, () => defaultOf(r.of, version));
    case 'ids': return '';
    case 'choice': return makeChoice(r.options[0], version);
    case 'enum': return r.values[0]?.value ?? '';
    case 'dispatch': {
      const c = r.cases.find(x => x.id === r.prefer) ?? r.cases[0];
      return c ? caseValue(r.key, c, version) : { [r.key]: '' };
    }
    default: return {};
  }
}

/** The value a choice starts with. */
export function makeChoice(o: Choice, version: string): Json {
  const v = o.make(version);
  return v === null ? defaultOf(o.s, version) : v;
}

/** A new value of one case of a dispatch: its key and the fields it needs. */
export function caseValue(key: string, c: { id: string; fields: F[] }, version: string): Json {
  const o: { [k: string]: Json } = { [key]: c.id };
  for (const f of c.fields) if (f.required && f.key !== key && inVersion(version, f)) o[f.key] = defaultOf(f.s, version);
  return o;
}

// ---------- reading and writing by path ----------

export type Path = (string | number)[];

export function getAt(root: Json | undefined, path: Path): Json | undefined {
  let v = root;
  for (const p of path) {
    if (Array.isArray(v)) v = v[Number(p)];
    else if (isObj(v)) v = v[String(p)];
    else return undefined;
  }
  return v;
}

/** Sets a value deep inside `root`, making the objects on the way; undefined removes it. */
export function setAt(root: { [k: string]: Json }, path: Path, value: Json | undefined): void {
  let v: Json = root;
  for (let i = 0; i < path.length - 1; i++) {
    const p = path[i];
    const next: Json | undefined = Array.isArray(v) ? v[Number(p)] : (v as { [k: string]: Json })[String(p)];
    if (typeof next !== 'object' || next === null) {
      const made: Json = typeof path[i + 1] === 'number' ? [] : {};
      if (Array.isArray(v)) v[Number(p)] = made; else (v as { [k: string]: Json })[String(p)] = made;
      v = made;
    } else v = next;
  }
  const last = path[path.length - 1];
  if (Array.isArray(v)) {
    if (value === undefined) v.splice(Number(last), 1); else v[Number(last)] = value;
  } else if (value === undefined) delete (v as { [k: string]: Json })[String(last)];
  else (v as { [k: string]: Json })[String(last)] = value;
}
