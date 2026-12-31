/** What the profiler of the game writes (F3+L, /perf, /debug), read into numbers. Nothing of VS Code or the page here. */

/** A section of the profiler. `total` is its part of all the time, from 0 to 1, and `self` that of it alone. */
export interface Section { name: string; /** How often in all ticks. */ count: number; total: number; self: number; /** What was counted in it, such as getChunk, in all ticks. */ counts?: Record<string, number>; kids: Section[] }
export interface Profile { version: string; /** In ms. */ span: number; ticks: number; roots: Section[] }

const LINE = /^\[(\d+)\] ((?: *\|   )*)(.*)$/, SECTION = /^(.*)\((\d+)\/(-?\d+)\) - ([\d.,]+)%\/([\d.,]+)%$/, COUNT = /^#(\S+) (\d+)\/(-?\d+)$/;
const number = (s: string) => Number(s.replace(',', '.'));
/** The text of a profile, such as profiling.txt; nothing when it is none. */
export function readProfile(text: string): Profile | undefined {
  if (!text.includes('BEGIN PROFILE DUMP')) return undefined;
  const lines = text.split(/\r?\n/), about = (name: string) => new RegExp(`^${name}: (.*)$`, 'm').exec(text)?.[1].trim() ?? '';
  const roots: Section[] = [], open: Section[] = [], from = lines.findIndex((l) => l.includes('BEGIN PROFILE DUMP')), to = lines.findIndex((l) => l.includes('END PROFILE DUMP'));
  for (let i = from + 1; i < (to < 0 ? lines.length : to); i++) {
    // A command of a macro may have a line break in it: what follows belongs to it.
    let line = lines[i];
    while (LINE.test(line) && !SECTION.test(line) && !COUNT.test(LINE.exec(line)![3]) && i + 1 < lines.length && lines[i + 1] && !LINE.test(lines[i + 1])) line += '\n' + lines[++i];
    const m = LINE.exec(line.replace(/\n/g, ' '));
    if (!m) continue;
    const deep = Number(m[1]), up = open[deep - 1], count = COUNT.exec(m[3]);
    if (count) { if (up) (up.counts ??= {})[count[1]] = Number(count[2]); continue; }
    const s = SECTION.exec(m[3]);
    if (!s || (deep && !up)) continue;
    // Two numbers after the point are little for what is deep down: the part of the one above tells more.
    const total = Math.min(1, up ? (up.total * number(s[4])) / 100 : number(s[4]) / 100), is: Section = { name: s[1], count: Number(s[2]), total, self: 0, kids: [] };
    (up ? up.kids : roots).push(is);
    open.length = deep;
    open[deep] = is;
  }
  // What the game calls unspecified is that of a section alone.
  const close = (s: Section) => { const rest = s.kids.find((k) => k.name === 'unspecified'); s.kids = s.kids.filter((k) => k !== rest); s.kids.forEach(close); s.self = rest ? rest.total : Math.max(0, s.total - s.kids.reduce((n, k) => n + k.total, 0)); };
  const all = roots.filter((r) => r.name !== 'unspecified');
  all.forEach(close);
  return { version: about('Version'), span: Number(about('Time span').replace(/\D/g, '')), ticks: Number(about('Tick span').replace(/\D/g, '')), roots: all };
}

export function* sectionsOf(all: readonly Section[], path: string[] = []): Generator<{ is: Section; path: string[] }> { for (const s of all) { yield { is: s, path }; yield* sectionsOf(s.kids, [...path, s.name]); } }

/** A table of commas, where what has one in it is in quotes. */
export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += c; i++; } else if (c === '"') quoted = false; else cell += c; continue; }
    if (c === '"' && !cell) quoted = true;
    else if (c === ',') { rows.at(-1)!.push(cell); cell = ''; } else if (c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); } else cell += c;
  }
  if (cell || rows.at(-1)!.length) rows.at(-1)!.push(cell); else rows.pop();
  const head = rows.shift() ?? [];
  return rows.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ''])));
}

export interface Stats { average: number; median: number; p95: number; p99: number; max: number }
export function statsOf(all: readonly number[]): Stats {
  const s = [...all].sort((a, b) => a - b), at = (p: number) => s[Math.min(s.length - 1, Math.max(0, Math.ceil(s.length * p) - 1))] ?? 0;
  return { average: s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0, median: at(0.5), p95: at(0.95), p99: at(0.99), max: s.at(-1) ?? 0 };
}

/** What a dimension has, by type. */
export interface Level { id: string; entities: Record<string, number>; blockEntities: Record<string, number>; chunks: number; /** Of the chunks, those whose entities move. */ ticking: number }
export type Side = 'server' | 'client';
/** One profile of a side: that of all of the time, or of one slow tick. */
export interface Part { name: string; side: Side; profile: Profile; /** How long the work of each of the last ticks, or each frame, took, in ms. */ times: number[] }
export interface Report { name: string; version: string; parts: Part[]; levels: Level[]; packs: string[] }

const PROFILING = /^(?:.*\/)?(server|client)\/profiling\.txt$/, SLOW = /^(?:.*\/)?(server|client)\/deviations\/(.+)\.txt$/, LEVEL = /^(?:.*\/)?server\/levels\/([^/]+)\/(.+)\/(entities|block_entities|chunks)\.csv$/, FRAMES = /^(?:.*\/)?client\/metrics\/ticking\.csv$/, STATS = /^(?:.*\/)?server\/stats\.txt$/;
/** Which files of a zip tell something. */
export const isWanted = (name: string) => PROFILING.test(name) || SLOW.test(name) || LEVEL.test(name) || FRAMES.test(name) || /(^|\/)system\.txt$/.test(name) || STATS.test(name);
/** The report of some files, by their names in the zip; nothing when there is no profile among them. */
export function reportOf(name: string, files: ReadonlyMap<string, string>): Report | undefined {
  const parts: Part[] = [], levels = new Map<string, Level>(), system: Record<string, string> = {};
  let ticks: number[] = [], frames: number[] = [];
  const tally = (rows: Record<string, string>[]) => { const out: Record<string, number> = {}; for (const r of rows) if (r.type) out[r.type] = (out[r.type] ?? 0) + 1; return out; };
  for (const [f, text] of files) {
    const l = LEVEL.exec(f);
    if (FRAMES.test(f)) frames = readCsv(text).map((r) => Number(r.ticktime) / 1e6).filter((v) => v > 0);
    if (l) {
      const id = `${l[1]}:${l[2]}`, is = levels.get(id) ?? { id, entities: {}, blockEntities: {}, chunks: 0, ticking: 0 }, rows = readCsv(text);
      if (l[3] === 'entities') is.entities = tally(rows); else if (l[3] === 'block_entities') is.blockEntities = tally(rows); else { is.chunks = rows.filter((r) => r.in_memory !== 'false').length; is.ticking = rows.filter((r) => /ENTITY_TICKING/.test(r.full_status ?? '')).length; }
      levels.set(id, is);
    }
    // The table of ticks has the time from one to the next, with the waiting: how long the work took is told here, for the last hundred.
    if (STATS.test(f)) ticks = (/^tick_times: \[(.*)\]/m.exec(text)?.[1] ?? '').split(',').map((v) => Number(v) / 1e6).filter((v) => v > 0);
    if (/(^|\/)system\.txt$/.test(f)) for (const line of text.split(/\r?\n/)) { const [, k, v] = /^\s*([^:]+): (.*)$/.exec(line) ?? []; if (k && !(k in system)) system[k] = v; }
  }
  for (const [f, text] of files) {
    const p = PROFILING.exec(f), d = SLOW.exec(f), side = (p?.[1] ?? d?.[1] ?? 'server') as Side, profile = p || d || files.size === 1 ? readProfile(text) : undefined;
    if (!profile) continue;
    parts.push({ name: d ? d[2] : side, side: !p && !d && profile.roots.some((r) => r.name === 'frame') ? 'client' : side, profile, times: d ? [] : side === 'server' ? ticks : frames });
  }
  if (!parts.length) return undefined;
  const order = (p: Part) => (p.name === 'server' ? 0 : p.name === 'client' ? 1 : 2);
  parts.sort((a, b) => order(a) - order(b) || (a.name < b.name ? -1 : 1));
  return { name, version: parts[0].profile.version || system['Minecraft Version'] || '', parts, levels: [...levels.values()].filter((l) => l.chunks || Object.keys(l.entities).length).sort((a, b) => b.chunks - a.chunks), packs: (system['Active Data Packs'] ?? '').split(',').map((x) => x.trim()).filter(Boolean) };
}

/** The section that is the work of one tick, or of one frame; the rest is waiting. */
export const workOf = (p: Profile) => p.roots.find((r) => r.name === 'tick' || r.name === 'frame') ?? [...p.roots].sort((a, b) => b.total - a.total).find((r) => !/wait/i.test(r.name)) ?? p.roots[0];
/** How many ms of a tick a part of all the time is. */
export const perTick = (p: Profile) => (p.ticks ? p.span / p.ticks : 0);
export interface Summary { mspt: number; median: number; p95: number; p99: number; max: number; tps: number; ticks: number; seconds: number; /** Whether the ticks were measured one by one. */ measured: boolean }
export function summaryOf({ profile: p, times, side }: Part): Summary {
  const work = (workOf(p)?.total ?? 0) * perTick(p), s = statsOf(times.length ? times : [work]), rate = p.span ? (p.ticks * 1000) / p.span : 0;
  return { mspt: side === 'server' || !times.length ? work : s.average, median: s.median, p95: s.p95, p99: s.p99, max: s.max, tps: side === 'server' ? Math.min(20, rate) : rate, ticks: p.ticks, seconds: p.span / 1000, measured: times.length > 0 };
}
/** What a tick is spent on, in the words of the mock-up: the larger parts of a tick by what they are. */
export type Slice = 'Entities' | 'Chunks' | 'Functions' | 'Block entities' | 'Scheduled ticks' | 'Commands' | 'Players' | 'Others';
export function slicesOf(p: Profile): { name: Slice; part: number }[] {
  const work = workOf(p), sum = new Map<Slice, number>();
  if (!work?.total) return [];
  const add = (n: Slice, v: number) => sum.set(n, (sum.get(n) ?? 0) + v), IS: [RegExp, Slice][] = [[/^(commandFunctions|function )/, 'Functions'], [/^entities$/, 'Entities'], [/^(chunkSource|entityManagement|chunk|send chunks)$/, 'Chunks'], [/^blockEntities$/, 'Block entities'], [/^(tickPending|blockEvents|raid)$/, 'Scheduled ticks'], [/^(players|connection|scheduledPacketProcessing)$/, 'Players'], [/^commandBlock|^execute /, 'Commands']];
  const walk = (s: Section) => { const is = IS.find(([r]) => r.test(s.name)); if (is) { add(is[1], s.total); return; } add('Others', s.self); s.kids.forEach(walk); };
  walk({ ...work, name: '' });
  return [...sum].map(([name, v]) => ({ name, part: v / work.total })).filter((x) => x.part > 0.0005).sort((a, b) => (a.name === 'Others' ? 1 : b.name === 'Others' ? -1 : b.part - a.part));
}
/** How long the entities, or block entities, of each type take, in parts of all the time. */
export function typesOf(p: Profile, of: 'entities' | 'blockEntities'): Record<string, { total: number; count: number }> {
  const out: Record<string, { total: number; count: number }> = {};
  const inside = (s: Section) => { if (/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(s.name)) { const o = (out[s.name] ??= { total: 0, count: 0 }); o.total += s.total; o.count += s.count; return; } s.kids.forEach(inside); };
  for (const { is } of sectionsOf(p.roots)) if (is.name === of) is.kids.forEach(inside);
  return out;
}
