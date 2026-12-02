/**
 * Builds definitions/<version>.json: where text components can appear in that version.
 *
 *   node tools/update-definitions.mjs 26.3
 *
 * Sources:
 *   https://github.com/SpyglassMC/vanilla-mcdoc  (data formats; MIT, see definitions/NOTICE.md)
 *   https://github.com/misode/mcmeta             (the game's own command report)
 * Pass --symbols=<file> and --commands=<file> to use local copies.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = process.argv.slice(2).find(a => !a.startsWith('--'));
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if (!/^\d+(\.\d+)+$/.test(version ?? '')) throw new Error('Usage: node tools/update-definitions.mjs <release version>');

async function load(local, url) {
  if (local) return JSON.parse(fs.readFileSync(local, 'utf8'));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}
const symbols = await load(option('symbols'), 'https://raw.githubusercontent.com/SpyglassMC/vanilla-mcdoc/generated/symbols.json');
const commands = await load(option('commands'), `https://raw.githubusercontent.com/misode/mcmeta/${version}-summary/commands/data.json`);

// ---------- data formats ----------

const TEXT = '::java::util::text::Text';
const mcdoc = symbols.mcdoc;
const dispatchers = symbols['mcdoc/dispatcher'];

function compareVersions(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
/** "since" is inclusive, "until" exclusive. */
function present(attributes) {
  return (attributes ?? []).every(a => {
    const limit = a.value?.value?.value;
    if (a.name === 'since') return compareVersions(version, limit) >= 0;
    if (a.name === 'until') return compareVersions(version, limit) < 0;
    return true;
  });
}

/** Compiled named types. See src/text/schema.ts for the notation. */
const types = {};
/** Returns undefined for a type that does not exist in this version. */
function compile(type, env = {}) {
  if (!type || !present(type.attributes)) return undefined;
  switch (type.kind) {
    case 'reference': {
      if (type.path in env) return env[type.path];
      if (type.path === TEXT) return 'T';
      return named(type.path, [], env);
    }
    case 'concrete':
      return named(type.child.path, type.typeArgs.map(a => compile(a, env) ?? 0));
    case 'template': throw new Error('unapplied template');
    case 'struct':
      return { s: type.fields.flatMap(f => field(f, env)) };
    case 'list': {
      const item = compile(type.item, env);
      return item === undefined ? 0 : { l: item };
    }
    case 'tuple':
      return { l: { u: type.items.map(i => compile(i, env) ?? 0) } };
    case 'union': {
      const members = type.members.map(m => compile(m, env)).filter(m => m !== undefined);
      return members.length === 0 ? undefined : members.length === 1 ? members[0] : { u: members };
    }
    case 'dispatcher':
      return { d: type.registry.replace(/^minecraft:/, ''), i: indices(type.parallelIndices) };
    case 'indexed':
      return { x: compile(type.child, env), i: indices(type.parallelIndices) };
    case 'literal': return { v: type.value.value };
    // Before 1.21.5, data holds components as strings of JSON.
    case 'string': return type.attributes?.some(a => a.name === 'text_component') ? 'J' : 's';
    case 'boolean': case 'byte': case 'short': case 'int': case 'long': case 'float': case 'double': return 'n';
    case 'enum': return type.enumKind === 'string' ? 's' : 'n';
    default: return 0; // any, numeric arrays, ...
  }
}
function field(f, env) {
  if (!present(f.attributes)) return [];
  const type = compile(f.type, env);
  if (type === undefined) return [];
  if (f.kind === 'spread') return [['...', type]];
  if (typeof f.key === 'string') return [f.optional ? [f.key, type, 1] : [f.key, type]];
  return [[null, type]]; // any key
}
function indices(list) {
  return list.map(i => (i.kind === 'static' ? i.value : i.accessor.map(a => (typeof a === 'string' ? a : '%' + a.keyword))));
}
function named(name, args) {
  const definition = mcdoc[name];
  if (!definition) return 0;
  const key = args.length ? name + '<' + args.map(a => JSON.stringify(a)).join(',') + '>' : name;
  if (!(key in types)) {
    types[key] = 0; // for recursion
    const template = definition.kind === 'template';
    const env = template ? Object.fromEntries(definition.typeParams.map((p, i) => [p.path, args[i] ?? 0])) : {};
    types[key] = (present(definition.attributes) && compile(template ? definition.child : definition, env)) || 0;
  }
  return '#' + key;
}

const registries = {};
for (const [name, cases] of Object.entries(dispatchers)) {
  const out = {};
  for (const [key, type] of Object.entries(cases)) {
    const compiled = type.kind === 'template' ? 0 : compile(type);
    if (compiled !== undefined) out[key] = compiled;
  }
  registries[name.replace(/^minecraft:/, '')] = out;
}
const PACK = compile({ kind: 'reference', path: '::java::pack::Pack' });
if (!PACK) throw new Error('The pack.mcmeta format was not found.');

const keybinds = mcdoc['::java::util::text::Keybind'].values.filter(v => present(v.attributes)).map(v => v.value)
  .sort((a, b) => a.startsWith('key.debug.') - b.startsWith('key.debug.'));

// Keep only what can lead to a text component.
const reaching = new Set(); // type names and "@registry"
function reaches(t) {
  if (t === 'T' || t === 'J') return true;
  if (typeof t === 'string') return t[0] === '#' && reaching.has(t.slice(1));
  if (!t) return false;
  if (t.s) return t.s.some(f => reaches(f[1]));
  if (t.l) return reaches(t.l);
  if (t.u) return t.u.some(reaches);
  if (t.d) return reaching.has('@' + t.d);
  if (t.x) return reaches(t.x);
  return false;
}
for (let changed = true; changed;) {
  changed = false;
  const mark = (name, yes) => { if (yes && !reaching.has(name)) { reaching.add(name); changed = true; } };
  for (const [name, t] of Object.entries(types)) mark(name, reaches(t));
  for (const [name, cases] of Object.entries(registries)) mark('@' + name, Object.values(cases).some(reaches));
}

/** The outline of a type that holds no text: enough to tell union members apart. */
function outline(t, depth = 0) {
  if (typeof t === 'string') return t[0] !== '#' ? t : depth > 3 ? 0 : outline(types[t.slice(1)], depth + 1);
  if (!t) return 0;
  if (t.s) return { s: t.s.map(([k, v, o]) => (k === '...' ? [k, outline(v, depth + 1)] : [k, v && v.v !== undefined ? v : 0, ...(o ? [1] : [])])) };
  if (t.l) return { l: 0 };
  if (t.u) return { u: t.u.map(m => outline(m, depth + 1)) };
  return t.v !== undefined ? t : 0;
}
function prune(t) {
  if (!reaches(t)) return t && t.v !== undefined ? t : 0;
  if (typeof t === 'string') return t;
  if (t.s) return { s: t.s.map(([k, v, o]) => [k, k === '...' && !reaches(v) ? outline(v) : prune(v), ...(o ? [1] : [])]) };
  if (t.l) return { l: prune(t.l) };
  if (t.u) return { u: t.u.map(m => (reaches(m) ? prune(m) : outline(m))) };
  return t;
}

// Short names, and only types that are used.
const outTypes = [];
const numbers = new Map();
function number(t) {
  if (typeof t === 'string' && t[0] === '#') {
    const name = t.slice(1);
    if (!numbers.has(name)) {
      numbers.set(name, outTypes.length);
      const at = outTypes.push(0) - 1;
      outTypes[at] = number(prune(types[name]));
    }
    return '#' + numbers.get(name);
  }
  if (Array.isArray(t)) return t.map(number);
  if (t && typeof t === 'object') return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === 'i' || k === 'v' || k === 'd' ? v : number(v)]));
  return t;
}
const outRegistries = {};
for (const [name, cases] of Object.entries(registries)) {
  if (!reaching.has('@' + name)) continue;
  outRegistries[name] = Object.fromEntries(Object.entries(cases).filter(([k, t]) => reaches(t) || k[0] === '%').map(([k, t]) => [k, number(prune(t))]));
}
const pack = number(prune(PACK));

// ---------- commands ----------

const nodes = [];
const ids = new Map();
/** Equal subtrees are stored once. */
function node(source) {
  const out = {};
  if (source.type === 'argument') {
    out.p = source.parser.replace(/^minecraft:/, '');
    if (source.properties?.type && out.p === 'brigadier:string') out.q = source.properties.type;
  }
  if (source.executable) out.x = 1;
  if (source.redirect) out.r = source.redirect;
  else if (source.type === 'literal' && !source.children && !source.executable) out.r = []; // "run": any command
  if (source.children) out.c = Object.fromEntries(Object.entries(source.children).map(([k, v]) => [k, node(v)]));
  const key = JSON.stringify(out);
  if (!ids.has(key)) ids.set(key, nodes.push(out) - 1);
  return ids.get(key);
}
const commandRoot = node(commands);

// ---------- sprites ----------

// Texts cannot hold sprites before.
if (compareVersions(version, '1.21.9') >= 0) {
  const mcmeta = `https://raw.githubusercontent.com/misode/mcmeta/${version}-`;
  const textures = await load(undefined, mcmeta + 'registries/texture/data.json');
  const strip = id => id.replace(/^minecraft:/, '');
  const sprites = {};
  for (const atlas of (await load(undefined, mcmeta + 'registries/atlas/data.json')).map(strip)) {
    const { sources } = await load(undefined, `${mcmeta}assets-json/assets/minecraft/atlases/${atlas}.json`);
    const groups = [];
    for (const source of sources) {
      switch (strip(source.type)) {
        case 'directory': {
          const folder = source.source + '/';
          groups.push([folder, source.prefix, textures.filter(t => t.startsWith(folder)).map(t => t.slice(folder.length))]);
          break;
        }
        case 'single': {
          const texture = strip(source.resource), sprite = strip(source.sprite ?? source.resource);
          // Told apart only by the end they share.
          groups.push(texture === sprite ? ['', '', [sprite]] : [null, '', [sprite]]);
          break;
        }
        case 'paletted_permutations': // made by the game, so there is no picture
          groups.push([null, '', source.textures.flatMap(t => Object.keys(source.permutations).map(p => strip(t) + (source.separator ?? '_') + p))]);
          break;
        default: console.warn(`${atlas}: ${source.type} is not supported`);
      }
    }
    sprites[atlas] = groups.filter(g => g[2].length);
  }
  const spriteFile = path.join(root, 'definitions', 'sprites', version + '.json');
  fs.mkdirSync(path.dirname(spriteFile), { recursive: true });
  fs.writeFileSync(spriteFile, JSON.stringify(sprites) + '\n');
  console.log(`${path.relative(root, spriteFile)}: ${(fs.statSync(spriteFile).size / 1024).toFixed(0)} KB, ` + Object.entries(sprites).map(([a, g]) => `${a} ${g.reduce((n, x) => n + x[2].length, 0)}`).join(', '));
}

// ---------- entity types ----------

const entityTypes = await load(undefined, `https://raw.githubusercontent.com/misode/mcmeta/${version}-registries/entity_type/data.json`);

// ---------- output ----------

const file = path.join(root, 'definitions', version + '.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify({ version, types: outTypes, registries: outRegistries, pack, keybinds, entityTypes, commands: { root: commandRoot, nodes } }) + '\n');

const manifestFile = path.join(root, 'package.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const setting = manifest.contributes.configuration.properties['datapackTexter.minecraftVersion'];
setting.enum = ['Auto', ...fs.readdirSync(path.dirname(file)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort((a, b) => compareVersions(b, a))];
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${path.relative(root, file)}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB, ${outTypes.length} types, ${nodes.length} command nodes`);
console.log('Also add a new version and its data pack format to src/text/versions.ts.');
console.log('Resources with text:', Object.keys(outRegistries.resource).join(', '));
