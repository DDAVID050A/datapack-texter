/** The files that PerfER reads: a profile, and the functions of data packs, from folders or zips. They are only read. Nothing of VS Code here. */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as jsonc from 'jsonc-parser';
import { Jar } from '../text/jar.ts';
import { savesIn } from '../world/real/save.ts';
import { isWanted, reportOf, type Report } from './core.ts';
import type { FunctionFile } from './functions.ts';
import type { Recent } from './protocol.ts';

const MOST = 64 * 2 ** 20;
/** `2026-12-30_21_25_42-My World-26_4.zip`: the world, as the game wrote it into the name. */
export const worldOf = (file: string) => /^\d{4}-\d\d-\d\d_\d\d[_.]\d\d[_.]\d\d-(.+)-[^-]+\.zip$/.exec(path.basename(file))?.[1];
export async function readReport(file: string): Promise<Report | undefined> {
  const name = worldOf(file) ?? path.basename(file).replace(/\.(zip|txt)$/, '');
  if (!/\.zip$/i.test(file)) return reportOf(name, new Map([[path.basename(file), await fs.readFile(file, 'utf8')]]));
  const jar = await Jar.open(file), files = new Map<string, string>();
  try { for (const n of jar.names('')) if (isWanted(n)) { const b = await jar.read(n, MOST); if (b) files.set(n, b.toString('utf8')); } } finally { await jar.close(); }
  return reportOf(name, files);
}

export interface Pack { files: FunctionFile[]; tags: Record<string, string[]> }
const FUNCTION = /(?:^|\/)data\/([a-z0-9_.-]+)\/functions?\/(.+)\.mcfunction$/, TAG = /(?:^|\/)data\/([a-z0-9_.-]+)\/tags\/functions?\/(.+)\.json$/;
export const isFunction = (name: string) => FUNCTION.test(name) || TAG.test(name);
/** Puts a file, by its name from the pack on, where it belongs. `file` is where it can be opened, if it can. */
export function put(to: Pack, name: string, file: string, text: string) {
  const f = FUNCTION.exec(name), t = TAG.exec(name);
  // A pack that is there twice is the same function.
  if (f && !to.files.some((x) => x.id === `${f[1]}:${f[2]}`)) to.files.push({ id: `${f[1]}:${f[2]}`, file, text });
  if (!t) return;
  const json = jsonc.parse(text, [], { allowTrailingComma: true }) as { values?: unknown[] } | undefined, values = (Array.isArray(json?.values) ? json.values : []).map((v) => (typeof v === 'string' ? v : (v as { id?: unknown } | null)?.id)).filter((v): v is string => typeof v === 'string');
  (to.tags[`${t[1]}:${t[2]}`] ??= []).push(...values);
}
/** The data packs of the world that a profile was made in, beside the folder of the profile: saves of the game, or the world of a server. */
export async function packsBeside(file: string): Promise<Pack> {
  const out: Pack = { files: [], tags: {} }, at = path.dirname(file), root = path.basename(at) === 'profiling' ? path.dirname(path.dirname(at)) : path.dirname(at), world = worldOf(file);
  if (!world) return out;
  const plain = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '_'), saves = await savesIn(path.join(root, 'saves')), is = saves.find((s) => plain(s.name) === plain(world)) ?? saves.find((s) => plain(path.basename(s.folder)) === plain(world)), folder = is?.folder ?? path.join(root, world), packs = path.join(folder, 'datapacks');
  const walk = async (from: string, rel: string, deep: number): Promise<void> => {
    for (const e of await fs.readdir(path.join(from, rel), { withFileTypes: true }).catch(() => [])) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.name.startsWith('.') || e.name === 'node_modules' || out.files.length > 40000) continue;
      if (e.isDirectory()) { if (deep < 24) await walk(from, r, deep + 1); } else if (isFunction(r)) put(out, r, path.join(from, r), await fs.readFile(path.join(from, r), 'utf8').catch(() => ''));
    }
  };
  for (const e of await fs.readdir(packs, { withFileTypes: true }).catch(() => [])) {
    const from = path.join(packs, e.name);
    if (/\.zip$/i.test(e.name)) { try { const jar = await Jar.open(from); try { for (const n of jar.names('').filter(isFunction)) { const b = await jar.read(n); if (b) put(out, n, '', b.toString('utf8')); } } finally { await jar.close(); } } catch { /* one that cannot be read is no pack */ } } else if (await fs.stat(from).then((s) => s.isDirectory(), () => false)) await walk(from, '', 0);
  }
  return out;
}

/** The profiles of some folders, the newest first: those of F3+L and /perf in `debug/profiling`, and those of /debug in `debug`. */
export async function recentIn(roots: readonly string[], most = 60): Promise<Recent[]> {
  const out = new Map<string, Recent>();
  for (const root of roots) for (const [folder, is] of [[path.join(root, 'debug', 'profiling'), /\.zip$/i], [path.join(root, 'debug'), /^profile-results.*\.txt$/i]] as const) {
    for (const n of await fs.readdir(folder).catch(() => [])) if (is.test(n)) { const file = path.join(folder, n), s = await fs.stat(file).catch(() => undefined); if (s?.isFile()) out.set(file, { file, name: worldOf(file) ?? n.replace(/\.(zip|txt)$/i, ''), time: s.mtimeMs, size: s.size }); }
  }
  return [...out.values()].sort((a, b) => b.time - a.time).slice(0, most);
}
/** A folder and those around it. */
export function above(folder: string, most = 6): string[] { const out = [folder]; while (out.length < most && path.dirname(out.at(-1)!) !== out.at(-1)) out.push(path.dirname(out.at(-1)!)); return out; }
