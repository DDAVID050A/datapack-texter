// Generates data/enchantment/schema.json from SpyglassMC/vanilla-mcdoc: the enchantment and the item modifier of a
// data pack (minecraft:resource[enchantment] and [item_modifier]) and everything they refer to, in the form of data/item/schema.json, so that
// the form engine of the item component editor draws it.
//   node tools/enchantment/build-schema.mjs [--mcdoc <checkout>]
// Without arguments the checkout of tools/item/build-data.mjs is used (.cache/item/vanilla-mcdoc).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMcdoc } from '../item/mcdoc.mjs';
import { nameSprites } from '../item/sprites.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? undefined : process.argv[i + 1]; };
let mcdocDir = arg('mcdoc');
if (!mcdocDir) {
	mcdocDir = path.join(root, '.cache', 'item', 'vanilla-mcdoc');
	if (!fs.existsSync(mcdocDir)) execFileSync('git', ['clone', '--depth', '1', '-q', 'https://github.com/SpyglassMC/vanilla-mcdoc', mcdocDir]);
}

const defs = new Map();
const disp = {};
(function walk(dir, mod) {
	// In the same order on every system, so that the file made is the same too.
	for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p, `${mod}::${e.name}`);
		else if (e.name.endsWith('.mcdoc')) {
			const base = e.name.slice(0, -6);
			const r = parseMcdoc(fs.readFileSync(p, 'utf8'), base === 'mod' ? mod : `${mod}::${base}`);
			for (const [k, v] of r.defs) defs.set(k, v);
			for (const d of r.dispatches)
				for (const key of d.ix) {
					const { r: reg, ix, ...rest } = d;
					((disp[reg] ??= {})[key] ??= []).push(rest);
				}
		}
	}
})(path.join(mcdocDir, 'java'), '::java');
nameSprites(defs);

// Everything the enchantment refers to.
const keepDefs = {};
const keepDisp = {};
const missing = new Set();
function visit(n) {
	if (!n || typeof n !== 'object') return;
	if (Array.isArray(n)) return n.forEach(visit);
	if (n.k === 'ref') {
		if (!defs.has(n.p)) missing.add(n.p);
		else if (!keepDefs[n.p]) { keepDefs[n.p] = defs.get(n.p); visit(keepDefs[n.p]); }
	}
	if (n.k === 'disp') {
		if (!disp[n.r]) missing.add(n.r);
		else if (n.ix.every((x) => x.st !== undefined && !x.st.startsWith('%'))) for (const x of n.ix) keepOne(n.r, x.st);
		else for (const key of Object.keys(disp[n.r])) keepOne(n.r, key);
	}
	if (n.at) visit(n.at.nbt);
	for (const [k, v] of Object.entries(n)) if (k !== 'at') visit(v);
}
function keepOne(r, key) {
	const e = disp[r][key];
	if (!e || keepDisp[r]?.[key]) return;
	(keepDisp[r] ??= {})[key] = e;
	visit(e);
}
keepOne('minecraft:resource', 'enchantment');
keepOne('minecraft:resource', 'item_modifier');

// Enchantments are data from 1.21; nothing from before the first version of the item data is kept.
const cmp = (a, b) => {
	const x = a.split('.').map(Number), y = b.split('.').map(Number);
	for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
	return 0;
};
const first = '1.20.5';
(function prune(n) {
	if (!n || typeof n !== 'object') return;
	for (const k of Object.keys(n)) {
		if (Array.isArray(n[k])) n[k] = n[k].filter((x) => !(typeof x?.u === 'string' && cmp(x.u, first) <= 0));
		prune(n[k]);
	}
	if (typeof n.s === 'string' && cmp(n.s, first) <= 0) delete n.s;
})([keepDefs, keepDisp]);

const commit = execFileSync('git', ['-C', mcdocDir, 'rev-parse', 'HEAD']).toString().trim();
const out = path.join(root, 'data', 'enchantment');
fs.mkdirSync(out, { recursive: true });
const s = JSON.stringify({ commit, defs: keepDefs, disp: keepDisp });
fs.writeFileSync(path.join(out, 'schema.json'), s);
console.log('schema.json', (s.length / 1024).toFixed(0) + ' KiB', 'defs', Object.keys(keepDefs).length,
	'effect components', Object.keys(keepDisp['minecraft:effect_component'] ?? {}).length, 'item functions', Object.keys(keepDisp['minecraft:loot_function'] ?? {}).length, 'unresolved:', [...missing].join(' ') || 'none');

// ---- registries ------------------------------------------------------------------------------------------
// The registries the enchantment refers to that the item data has not (the types of conditions, providers,
// effects; biomes, structures, …), from the registries of misode/mcmeta of each version of the item data, in
// its form: for each registry the versions it is in, and its entries by the versions that have them.
const itemRegistries = JSON.parse(fs.readFileSync(path.join(root, 'data', 'item', 'registries.json'), 'utf8'));
const metaDir = path.join(root, '.cache', 'item', 'mcmeta');
const used = new Set();
(function collect(n) {
	if (!n || typeof n !== 'object') return;
	if (Array.isArray(n)) return n.forEach(collect);
	const r = n.at?.id && n.at.id !== true ? n.at.id.registry : undefined;
	if (r) { const b = r.replace(/^tag\//, ''); used.add(b); used.add('tag/' + b); }
	for (const v of Object.values(n)) collect(v);
})([keepDefs, keepDisp]);
// The advancement and item component editors take these lists too: what their definitions use counts as well.
for (const other of ['advancement', 'item']) {
  const f = path.join(root, 'data', other, 'schema.json');
  if (fs.existsSync(f)) {
    const sch = JSON.parse(fs.readFileSync(f, 'utf8'));
    (function collect(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(collect);
      const r = n.at?.id && n.at.id !== true ? (typeof n.at.id === 'string' ? n.at.id : n.at.id.registry) : undefined;
      if (r) { const b = r.replace(/^tag\//, ''); used.add(b); used.add('tag/' + b); }
      for (const v of Object.values(n)) collect(v);
    })(sch);
  }
}
const versions = itemRegistries.versions;
const metas = versions.map((v) => {
	const f = path.join(metaDir, v.tag, 'registries.json');
	if (!fs.existsSync(f)) throw new Error(`missing ${f}: run tools/item/build-data.mjs first`);
	return JSON.parse(fs.readFileSync(f, 'utf8'));
});
/** Indexes as the item data writes them: 0-3,5. */
const ranges = (idx) => {
	const out = [];
	for (let i = 0; i < idx.length; i++) {
		let j = i;
		while (j + 1 < idx.length && idx[j + 1] === idx[j] + 1) j++;
		out.push(idx[i] === idx[j] ? `${idx[i]}` : `${idx[i]}-${idx[j]}`);
		i = j;
	}
	return out.join(',');
};
const reg = {};
const absent = [];
for (const name of [...used].sort()) {
	if (itemRegistries.reg[name]) continue;
	const where = new Map();
	const has = [];
	metas.forEach((m, i) => {
		const list = m[name];
		if (!Array.isArray(list)) return;
		has.push(i);
		for (const e of list) (where.get(e) ?? where.set(e, []).get(e)).push(i);
	});
	// Listed but empty in mcmeta (loot_number_provider_type): the editor takes the keys of its dispatch instead.
	if (!has.length || !where.size) { absent.push(name); continue; }
	const groups = {};
	for (const [e, idx] of where) (groups[ranges(idx)] ??= []).push(e);
	reg[name] = { v: ranges(has), g: Object.fromEntries(Object.entries(groups).map(([k, es]) => [k, es.sort().join(' ')])) };
}
const r2 = JSON.stringify({ reg });
fs.writeFileSync(path.join(out, 'registries.json'), r2);
console.log('registries.json', (r2.length / 1024).toFixed(0) + ' KiB', Object.keys(reg).length, 'registries; not in mcmeta:', absent.filter((a) => !a.startsWith('tag/')).join(' '));
