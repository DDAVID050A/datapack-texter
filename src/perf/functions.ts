/**
 * Which function a command of a profile belongs to. The game writes only the first function that is called: all commands of those that it
 * calls are below it, without their names. So they are looked up in the files of the data packs. Nothing of VS Code here.
 */
import type { Section } from './core.ts';

export interface FunctionFile { id: string; /** Where it is. */ file: string; text: string }
export interface Line { /** From 0. */ line: number; text: string; macro: boolean }
export interface Fn { id: string; file: string; lines: Line[]; /** The functions and #tags that it calls. */ calls: string[] }

const full = (id: string) => (id.startsWith('#') ? '#' + full0(id.slice(1)) : full0(id)), full0 = (id: string) => (id.includes(':') ? id : `minecraft:${id}`);
/** `execute … run function a:b` and `return run function a:b` too; one that is scheduled runs later, and by itself. */
const CALL = /(?:^|\s(?:run|if|unless)\s)function\s+(#?[a-z0-9_.:/-]+)/g;
export function readFunction({ id, file, text }: FunctionFile): Fn {
  const lines: Line[] = [], calls = new Set<string>(), all = text.split(/\r?\n/);
  for (let i = 0; i < all.length; i++) {
    const at = i;
    let t = all[i].trim();
    while (t.endsWith('\\') && i + 1 < all.length) t = t.slice(0, -1) + all[++i].trim();
    if (!t || t.startsWith('#')) continue;
    const macro = t.startsWith('$'), is = macro ? t.slice(1).trim() : t;
    lines.push({ line: at, text: is, macro });
    for (const m of is.matchAll(CALL)) if (!m[1].includes('$(')) calls.add(full(m[1]));
  }
  return { id: full0(id), file, lines, calls: [...calls] };
}

/** A command, and how long it takes: `prepare` is what comes before `run` in execute, or reading its selectors. */
export interface Cost { text: string; time: number; count: number; prepare: number; /** From 0; none when no file has it. */ line?: number; /** It is in other functions too, and its time was shared among them. */ shared?: boolean }
export interface Node { id: string; file?: string; /** Of all the time, from 0 to 1, with that of all functions that only this one leads to. */ total: number; self: number; /** How often it ran in all ticks, as far as it can be told. */ runs: number; /** So many functions call it. */ callers: number; costs: Cost[]; kids: Node[] }
export interface Attribution { roots: Node[]; /** Part of the time of all functions whose commands were found in a file. */ found: number }

const NAMED = /^function (#?[a-z0-9_.-]+:[a-z0-9_./-]+)$/, COMMAND = /^(execute|prepare) ([^]*)$/;
/** The first functions of a profile, wherever they are, with what is right below them. */
export function firstOf(roots: readonly Section[]): Section[] {
  const out: Section[] = [], walk = (s: Section, inside: boolean) => { const is = NAMED.test(s.name); if (is && !inside) out.push(s); for (const k of s.kids) walk(k, inside || is); };
  roots.forEach((r) => walk(r, false));
  return out;
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (s: string) => s.replace(/^\//, '').replace(/\s+/g, ' ').trim();

export function attribute(roots: readonly Section[], files: readonly FunctionFile[], tags: Readonly<Record<string, readonly string[]>> = {}): Attribution {
  const fns = new Map(files.map((f) => { const is = readFunction(f); return [is.id, is] as const; }));
  const open = (id: string, seen = new Set<string>()): string[] => (!id.startsWith('#') ? [id] : seen.has(id) ? [] : (tags[id.slice(1)] ?? []).flatMap((x) => open(full(x), seen.add(id))));
  const kidsOf = new Map([...fns].map(([id, f]) => [id, [...new Set(f.calls.flatMap((c) => open(c)))].filter((k) => fns.has(k))]));
  const callers = new Map<string, number>();
  for (const kids of kidsOf.values()) for (const k of kids) callers.set(k, (callers.get(k) ?? 0) + 1);
  // By their text; those of macros by a pattern.
  const byText = new Map<string, { fn: string; line: number }[]>(), macros: { is: RegExp; fn: string; line: number; long: number }[] = [];
  for (const f of fns.values()) for (const l of f.lines) {
    if (l.macro && l.text.includes('$(')) { const p = plain(l.text).split(/\$\([^)]*\)/); macros.push({ is: new RegExp(`^${p.map(escape).join('[^]*')}$`), fn: f.id, line: l.line, long: p.join('').length }); } else { const t = plain(l.text); (byText.get(t) ?? byText.set(t, []).get(t)!).push({ fn: f.id, line: l.line }); }
  }
  let all = 0, found = 0;
  const one = (s: Section): Node => {
    const root = NAMED.exec(s.name)![1], reach = new Set<string>([root]);
    for (const id of reach) for (const k of kidsOf.get(id) ?? []) reach.add(k);
    // What the game tells of each command, both parts of it together.
    const told = new Map<string, { time: number; prepare: number; count: number; prepared: number }>();
    for (const k of s.kids) {
      const m = COMMAND.exec(k.name);
      if (!m) { const o = told.get(k.name) ?? { time: 0, prepare: 0, count: 0, prepared: 0 }; o.time += k.total; o.count += k.count; told.set(k.name, o); continue; }
      const t = plain(m[2]), o = told.get(t) ?? { time: 0, prepare: 0, count: 0, prepared: 0 };
      if (m[1] === 'prepare') { o.prepare += k.total; o.prepared += k.count; } else { o.time += k.total; o.count += k.count; }
      told.set(t, o);
    }
    const spots = (t: string) => { const is = byText.get(t)?.filter((x) => reach.has(x.fn)); if (is?.length) return is; const m = macros.filter((x) => reach.has(x.fn) && x.is.test(t)), most = Math.max(...m.map((x) => x.long)); return m.filter((x) => x.long === most); };
    const where = new Map([...told.keys()].map((t) => [t, spots(t)]));
    // How often each function ran: a command is prepared once each time, and one without execute runs once.
    const runs = new Map<string, number>([[root, s.count]]);
    for (const [t, o] of told) { const w = where.get(t)!, fn = w[0]?.fn; if (!fn || w.some((x) => x.fn !== fn) || !(o.prepared || !t.startsWith('execute '))) continue; runs.set(fn, Math.max(runs.get(fn) ?? 0, (o.prepared || o.count) / w.length)); }
    // One of which nothing is told did not run, when it has a command that no other has; else it ran as often as the others do.
    const usual = [...runs.values()].reduce((a, b) => a + b, 0) / runs.size, silent = new Set([...reach].filter((id) => !runs.has(id) && fns.get(id)?.lines.some((l) => !l.macro && !told.has(plain(l.text)) && spots(plain(l.text)).every((x) => x.fn === id))));
    const own = new Map<string, Map<string, Cost>>(), left: Cost[] = [];
    for (const [t, o] of told) {
      const w = where.get(t)!, time = o.time + o.prepare, count = Math.max(o.count, o.prepared);
      all += time;
      if (!w.length) { left.push({ text: t, time, count, prepare: o.prepare }); continue; }
      found += time;
      const weight = (x: { fn: string }) => runs.get(x.fn) ?? (silent.has(x.fn) ? 0 : usual), sum = w.reduce((n, x) => n + weight(x), 0), names = new Set(w.map((x) => x.fn));
      for (const x of w) {
        const part = sum ? weight(x) / sum : 1 / w.length;
        if (!part) continue;
        const mine = own.get(x.fn) ?? own.set(x.fn, new Map()).get(x.fn)!;
        mine.set(`${x.line} ${t}`, { text: t, time: time * part, count: count * part, prepare: o.prepare * part, line: x.line, ...(names.size > 1 ? { shared: true } : {}) });
      }
    }
    // Each function is below the one that all ways to it lead through, so that no time counts twice.
    const above = dominators(root, (id) => kidsOf.get(id) ?? []), below = new Map<string, string[]>();
    for (const [id, up] of above) (below.get(up) ?? below.set(up, []).get(up)!).push(id);
    const node = (id: string): Node | undefined => {
      const costs = [...(own.get(id)?.values() ?? []), ...(id === root ? left : [])].sort((a, b) => b.time - a.time), kids = (below.get(id) ?? []).map(node).filter((k) => k !== undefined).sort((a, b) => b.total - a.total), self = costs.reduce((n, c) => n + c.time, 0) + (id === root ? s.self : 0);
      return costs.length || kids.length || id === root ? { id, file: fns.get(id)?.file, self, total: self + kids.reduce((n, k) => n + k.total, 0), runs: runs.get(id) ?? 0, callers: callers.get(id) ?? 0, costs, kids } : undefined;
    };
    return node(root)!;
  };
  const nodes = firstOf(roots).map(one), same = new Map<string, Node>();
  for (const n of nodes) { const was = same.get(n.id); if (was) join(was, n); else same.set(n.id, n); }
  return { roots: [...same.values()].sort((a, b) => b.total - a.total), found: all ? found / all : 0 };
}
/** The same function from another place of the profile, such as a command block. */
function join(a: Node, b: Node) {
  a.self += b.self; a.total += b.total; a.runs += b.runs;
  for (const c of b.costs) { const was = a.costs.find((x) => x.text === c.text && x.line === c.line); if (was) { was.time += c.time; was.count += c.count; was.prepare += c.prepare; } else a.costs.push(c); }
  for (const k of b.kids) { const was = a.kids.find((x) => x.id === k.id); if (was) join(was, k); else a.kids.push(k); }
  a.costs.sort((x, y) => y.time - x.time); a.kids.sort((x, y) => y.total - x.total);
}
/** For all that can be reached: the nearest one that every way from the root to it goes through. */
export function dominators(root: string, next: (id: string) => readonly string[]): Map<string, string> {
  const order: string[] = [], seen = new Set<string>([root]), stack: [string, number][] = [[root, 0]];
  while (stack.length) { const top = stack.at(-1)!, kid = next(top[0])[top[1]++]; if (kid === undefined) { order.push(top[0]); stack.pop(); } else if (!seen.has(kid)) { seen.add(kid); stack.push([kid, 0]); } }
  order.reverse();
  const rank = new Map(order.map((id, i) => [id, i])), before = new Map<string, string[]>();
  for (const id of order) for (const k of next(id)) (before.get(k) ?? before.set(k, []).get(k)!).push(id);
  const up = new Map<string, string>([[root, root]]);
  for (let changed = true; changed;) {
    changed = false;
    for (const id of order) {
      if (id === root) continue;
      let is: string | undefined;
      for (const p of before.get(id) ?? []) { if (!up.has(p)) continue; if (is === undefined) { is = p; continue; } let a = p, b = is; while (a !== b) { while (rank.get(a)! > rank.get(b)!) a = up.get(a)!; while (rank.get(b)! > rank.get(a)!) b = up.get(b)!; } is = a; }
      if (is !== undefined && up.get(id) !== is) { up.set(id, is); changed = true; }
    }
  }
  up.delete(root);
  return up;
}
