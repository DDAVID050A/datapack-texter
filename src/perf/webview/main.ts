/** PerfER: what a profile of the game tells, from the whole tick down to a command of a function. */
import { h } from '../../item/webview/dom.ts';
import { setTexts, tr } from '../../item/core/i18n.ts';
import { icon } from '../../world/webview/icons.ts';
import { copyButton, copied } from '../../world/seeds/copy.ts';
import { perTick, slicesOf, summaryOf, typesOf, type Part, type Section, type Slice } from '../core.ts';
import type { Cost, Node } from '../functions.ts';
import type { Tip } from '../advice.ts';
import type { Opened, Recent, ToExtension, ToPage } from '../protocol.ts';

declare function acquireVsCodeApi(): { postMessage(m: ToExtension): void; getState(): unknown; setState(s: unknown): void };
const vscode = acquireVsCodeApi(), send = (m: ToExtension) => vscode.postMessage(m);
const TABS = ['Overview', 'Functions', 'Flame Graph', 'Call Tree', 'Hotspots', 'World', 'Advanced', 'Compare'] as const;
type Tab = (typeof TABS)[number];
interface State { file?: string; other?: string; tab: Tab; part: string; sort: 'total' | 'self' | 'runs'; /** The function that is looked at, and what was searched for: VS Code may load the page anew when it was out of sight. */ chosen?: string; find?: string }
let state: State = { tab: 'Overview', part: '', sort: 'total', ...(vscode.getState() as Partial<State> | undefined) };
const save = () => vscode.setState(state);
let recent: Recent[] = [], how = '', main: Opened | undefined, other: Opened | undefined, busy: { main?: boolean; other?: boolean } = {}, trouble = '';
const app = document.getElementById('app')!, head = h('header', { id: 'top' }), tabs = h('nav', { class: 'tabs', role: 'tablist' }), body = h('main', { id: 'body' }), tip = h('div', { class: 'perf-tip', hidden: true });
app.append(head, tabs, body, tip);

// ---- numbers -----------------------------------------------------------------------------------------------

const digits = (v: number, n: number) => v.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
const ms = (v: number) => (v >= 100 ? digits(v, 0) : v >= 10 ? digits(v, 1) : v >= 0.1 || !v ? digits(v, 2) : v >= 0.001 ? digits(v, 3) : '< 0.001');
const share = (v: number) => (v && v < 0.0005 ? '< 0.1%' : `${digits(v * 100, 1)}%`);
const often = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? digits(v, 1) : Number(v.toFixed(2)).toLocaleString('en-US'));
const partOf = (o: Opened): Part => o.report.parts.find((p) => p.name === state.part) ?? o.report.parts[0];
const functionsOf = (o: Opened) => o.functions[o.report.parts.indexOf(partOf(o))];
const isClient = (p: Part) => p.side === 'client';
/** All that is shown is of the part that is chosen; its time as ms of a tick, or of a frame. */
const scale = () => perTick(partOf(main!).profile);
const work = () => partOf(main!).profile.roots.find((r) => r.name === 'tick' || r.name === 'frame')?.total || 1;
const bar = (part: number, cls = '') => h('span', { class: `perf-bar ${cls}` }, Object.assign(h('i', {}), { style: `width: ${Math.min(100, Math.max(0, part * 100))}%` }));

/** Where files are tells the name of who plays: it may be hidden, as for a screenshot. Then only the end of a path is there, in all of the page. */
let hidden = false;
try { hidden = localStorage.getItem('perf.hidden') === '1'; } catch { /* It is there then. */ }
const pathOf = (file: string) => { if (!hidden) return file; const at = /[\\/]data[\\/]/.exec(file)?.index ?? Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')); return at < 0 ? file : `…${file.slice(at)}`; };
const hider = () => { const name = hidden ? tr('perf.showPath') : tr('perf.hidePath'); return h('button', { type: 'button', class: 'icon perf-eye', title: name, 'aria-label': name, 'aria-pressed': String(hidden), onclick: () => { hidden = !hidden; try { localStorage.setItem('perf.hidden', hidden ? '1' : '0'); } catch { /* Only for this page then. */ } drawHead(); drawBody(); head.querySelector<HTMLElement>('.perf-eye')?.focus(); } }, icon(hidden ? 'eye-off' : 'eye')); };

/** Beside the mouse, what is under it. */
function tell(e: MouseEvent, ...what: (Element | string)[]) {
  tip.replaceChildren(...what);
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(4, Math.min(innerWidth - r.width - 8, e.clientX + 14))}px`;
  tip.style.top = `${e.clientY + 18 + r.height > innerHeight ? Math.max(4, e.clientY - r.height - 10) : e.clientY + 18}px`;
}
const hush = () => { tip.hidden = true; };

// ---- one tree of sections, functions and commands ----------------------------------------------------------

interface Item { name: string; kind: 'section' | 'function' | 'command'; total: number; self: number; count: number; file?: string; line?: number; shared?: boolean; kids: Item[] }
const fromCost = (c: Cost, file?: string): Item => ({ name: c.text, kind: 'command', total: c.time, self: c.time, count: c.count, ...(c.line !== undefined && file ? { file, line: c.line } : {}), shared: c.shared, kids: [] });
const fromNode = (n: Node): Item => { const kids = [...n.kids.map(fromNode), ...n.costs.map((c) => fromCost(c, n.file))].sort((a, b) => b.total - a.total); return { name: n.id, kind: 'function', total: n.total, self: Math.max(0, n.total - kids.reduce((s, k) => s + k.total, 0)), count: n.runs, file: n.file, line: 0, kids }; };
let made: { of: Part; from: Opened; is: Item[] } | undefined;
/** The sections of the game, with the functions of the files in place of what it writes of the first one. */
function itemsOf(o: Opened): Item[] {
  const of = partOf(o);
  if (made?.of === of && made.from === o) return made.is;
  const roots = new Map(functionsOf(o).roots.map((r) => [`function ${r.id}`, r])), sum = new Map<string, number>(), count = (s: Section) => { if (roots.has(s.name)) sum.set(s.name, (sum.get(s.name) ?? 0) + s.total); else s.kids.forEach(count); };
  of.profile.roots.forEach(count);
  const walk = (s: Section): Item => {
    const fn = roots.get(s.name);
    // One that is called from several places is there once for all of them: here is its part.
    if (fn) { const part = s.total / (sum.get(s.name) || 1), cut = (x: Item): Item => (part > 0.9999 ? x : { ...x, total: x.total * part, self: x.self * part, count: x.count * part, kids: x.kids.map(cut) }); return cut(fromNode(fn)); }
    const m = /^(execute|prepare) ([^]*)$/.exec(s.name);
    return { name: m ? m[2] : s.name, kind: m ? 'command' : /^function /.test(s.name) ? 'function' : 'section', total: s.total, self: s.self, count: s.count, kids: s.kids.map(walk).sort((a, b) => b.total - a.total) };
  };
  made = { of, from: o, is: of.profile.roots.map(walk).filter((r) => r.name === 'tick' || r.name === 'frame' || of.profile.roots.length === 1 || !/wait/i.test(r.name)) };
  if (!made.is.length) made.is = of.profile.roots.map(walk);
  return made.is;
}
const goTo = (file: string | undefined, line = 0) => (file ? h('button', { type: 'button', class: 'icon perf-goto', title: `${tr('perf.goto')}\n${pathOf(file)}:${line + 1}`, 'aria-label': tr('perf.goto'), onclick: (e: Event) => { e.stopPropagation(); send({ type: 'goto', file: file!, line }); } }, '</>') : undefined);
const TIP: Record<Tip, () => [string, string]> = { type: () => ['@e', tr('perf.tipType')], nbt: () => ['nbt=', tr('perf.tipNbt')], data: () => ['data', tr('perf.tipData')] };
const tipsOf = (text: string) => (main!.tips[text] ?? []).map((k) => { const [name, why] = TIP[k](); return h('span', { class: 'perf-advice', title: why }, name); });
const adviceFor = (keys: Iterable<Tip>) => [...new Set(keys)].map((k) => { const [name, why] = TIP[k](); return h('li', {}, h('span', { class: 'perf-advice' }, name), ' ', why); });
const mark = (kind: Item['kind']) => h('span', { class: `perf-kind ${kind}`, title: kind }, kind === 'function' ? 'ƒ' : kind === 'command' ? '/' : '');

// ---- the parts of the page ---------------------------------------------------------------------------------

function drawHead() {
  const o = main;
  const parts = o && o.report.parts.length > 1 ? h('div', { class: 'segments', role: 'radiogroup' }, ...o.report.parts.slice(0, 2).filter((p) => p.name === 'server' || p.name === 'client').map((p) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(partOf(o) === p), 'data-part': p.name, onclick: () => { state.part = p.name; save(); draw(); } }, p.name === 'server' ? 'Server' : 'Client'))) : undefined;
  const slow = o?.report.parts.filter((p) => p.name !== 'server' && p.name !== 'client') ?? [];
  const pickSlow = slow.length && o ? h('select', { title: tr('perf.slow'), 'aria-label': tr('perf.slow'), onchange: () => { state.part = pickSlow!.value || o.report.parts[0].name; save(); draw(); } }, h('option', { value: '' }, tr('perf.all')), ...slow.map((p) => h('option', { value: p.name, selected: partOf(o) === p }, p.name))) : undefined;
  head.replaceChildren(
    h('div', { class: 'title-block' }, h('h1', {}, o ? o.name : 'PerfER'), o ? h('div', { class: 'perf-where' }, h('button', { type: 'button', class: 'idchip', title: tr('perf.reveal'), onclick: () => send({ type: 'reveal', file: o.file }) }, pathOf(o.file)), hider()) : h('span', { class: 'hint' }, tr('perf.about'))),
    h('span', { class: 'grow' }), ...(parts ? [parts] : []), ...(pickSlow ? [pickSlow] : []),
    ...(o ? [h('span', { class: 'hint perf-version' }, `Minecraft ${o.report.version}`), h('button', { type: 'button', class: 'secondary', onclick: () => { main = other = undefined; state.file = state.other = undefined; save(); draw(); } }, tr('perf.list'))] : []),
    h('button', { type: 'button', class: o ? 'secondary' : 'primary', onclick: () => send({ type: 'open', as: 'main' }) }, tr('perf.openFile')));
}
function drawTabs() {
  tabs.hidden = !main;
  head.hidden = !!main && state.tab === 'Advanced';
  tabs.replaceChildren(...TABS.map((t) => h('button', { type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(state.tab === t), 'data-tab': t, onclick: () => { state.tab = t; save(); draw(); } }, t)));
}
/** The profiles that there are, for when none is open or another one is chosen to compare. */
function listOf(as: 'main' | 'other'): HTMLElement {
  const all = recent.filter((r) => as === 'main' || r.file !== main?.file), date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'medium', timeStyle: 'short' });
  return h('div', { class: 'perf-list' }, ...(all.length ? all.map((r) => h('button', { type: 'button', class: 'perf-file', title: pathOf(r.file), onclick: () => send({ type: 'open', as, file: r.file }) }, h('strong', {}, r.name), h('span', { class: 'hint' }, date.format(r.time)), h('span', { class: 'hint' }, `${digits(r.size / 1024, 0)} KB`))) : [h('p', { class: 'hint' }, tr('perf.none'))]));
}
function start(): HTMLElement[] {
  return [h('h2', {}, tr('perf.recent')), listOf('main'), h('p', { class: 'hint perf-how' }, tr('perf.how'), h('br', {}), h('code', {}, pathOf(how)), ' ', hider())];
}

const GOOD = 'good', FAIR = 'fair', BAD = 'bad';
function cards(): HTMLElement {
  const p = partOf(main!), s = summaryOf(p), card = (name: string, value: string, about: string, cls = '', why = '') => h('div', { class: 'perf-card', title: why }, h('span', {}, name), h('strong', { class: cls }, value), h('small', {}, about)), grade = (v: number, most: number) => (v > most ? BAD : v > most * 0.8 ? FAIR : GOOD);
  if (isClient(p)) return h('div', { class: 'perf-cards' }, card('Average frame', ms(s.mspt), 'ms'), card('FPS', digits(s.tps, 0), 'frames / s'), card('P99 frame', ms(s.p99), s.measured ? 'Peak latency' : '—'), card('Samples', s.ticks.toLocaleString('en-US'), `${digits(s.seconds, 1)} s`));
  return h('div', { class: 'perf-cards' },
    card('Average MSPT', ms(s.mspt), 'Budget: 50 ms', grade(s.mspt, 50), tr('perf.msptTip')), card('TPS', digits(s.tps, 1), s.tps > 19.5 ? 'Stable' : 'Behind', s.tps > 19.5 ? GOOD : s.tps > 15 ? FAIR : BAD, tr('perf.tpsTip')),
    card('P99 MSPT', s.measured ? ms(s.p99) : '—', 'Peak latency', s.measured ? grade(s.p99, 50) : '', tr('perf.p99Tip')), card('Samples', s.ticks.toLocaleString('en-US'), `${digits(s.seconds, 1)} s`, '', tr('perf.samplesTip')));
}

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag: string, a: Record<string, string | number>, ...kids: Node_[]) => { const el = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v)); el.append(...kids); return el; };
type Node_ = globalThis.Node | string;
/** How long each tick took, with the time that it may take. */
function chart(times: readonly number[], budget: number | undefined, unit: string): HTMLElement {
  const box = h('div', { class: 'perf-chart' }), W = () => Math.max(320, box.clientWidth), H = 220, L = 44, R = 14, T = 14, B = 28;
  const paint = () => {
    const w = W(), most = Math.max(budget ? budget * 1.2 : 0, ...times) * 1.04, step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000].find((x) => most / x <= 5) ?? 5000, x = (i: number) => L + (times.length < 2 ? 0.5 : i / (times.length - 1)) * (w - L - R), y = (v: number) => H - B - (v / most) * (H - T - B);
    const el = svg('svg', { width: w, height: H, role: 'img', 'aria-label': `Tick duration, ${unit}` });
    for (let v = 0; v <= most; v += step) el.append(svg('line', { x1: L, x2: w - R, y1: y(v), y2: y(v), class: 'grid' }), svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
    if (budget) el.append(svg('line', { x1: L, x2: w - R, y1: y(budget), y2: y(budget), class: 'budget' }), svg('text', { x: w - R, y: y(budget) - 5, 'text-anchor': 'end', class: 'budget-name' }, `${budget} ms`));
    for (const at of [0, 0.5, 1]) { const i = Math.round(at * (times.length - 1)); el.append(svg('text', { x: x(i), y: H - 8, 'text-anchor': at === 0 ? 'start' : at === 1 ? 'end' : 'middle' }, String(i + 1))); }
    el.append(svg('path', { d: times.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), class: 'line' }));
    const cross = svg('line', { y1: T, y2: H - B, class: 'cross', visibility: 'hidden' }), dot = svg('circle', { r: 4, class: 'dot', visibility: 'hidden' });
    el.append(cross, dot);
    el.addEventListener('mousemove', (e) => { const i = Math.max(0, Math.min(times.length - 1, Math.round(((e as MouseEvent).offsetX - L) / (w - L - R) * (times.length - 1)))), v = times[i]; for (const q of [cross, dot]) q.setAttribute('visibility', 'visible'); cross.setAttribute('x1', String(x(i))); cross.setAttribute('x2', String(x(i))); dot.setAttribute('cx', String(x(i))); dot.setAttribute('cy', String(y(v))); tell(e as MouseEvent, h('strong', {}, `${ms(v)} ms`), h('span', {}, `${unit} ${i + 1}`)); });
    el.addEventListener('mouseleave', () => { hush(); for (const q of [cross, dot]) q.setAttribute('visibility', 'hidden'); });
    box.replaceChildren(el as unknown as HTMLElement);
  };
  new ResizeObserver(paint).observe(box);
  return box;
}
/** Each kind of work has its color, whatever its size; they are drawn in this order, in which neighbours are told apart by all. */
const SLICES: Slice[] = ['Functions', 'Entities', 'Chunks', 'Block entities', 'Scheduled ticks', 'Commands', 'Players', 'Others'];
function breakdown(): HTMLElement {
  const p = partOf(main!), all = slicesOf(p.profile), sorted = SLICES.map((n) => all.find((s) => s.name === n)).filter((s) => s !== undefined), r = 52, around = 2 * Math.PI * r, mspt = summaryOf(p).mspt;
  let at = 0;
  const ring = svg('svg', { viewBox: '0 0 140 140', class: 'perf-ring', role: 'img', 'aria-label': 'Server tick breakdown' });
  for (const s of sorted) { const long = s.part * around, gap = sorted.length > 1 ? Math.min(2, long / 2) : 0, arc = svg('circle', { cx: 70, cy: 70, r, class: `slice s${SLICES.indexOf(s.name)}`, 'stroke-dasharray': `${long - gap} ${around - long + gap}`, 'stroke-dashoffset': -at }); arc.addEventListener('mousemove', (e) => tell(e as MouseEvent, h('strong', {}, s.name), h('span', {}, `${ms(s.part * mspt)} ms · ${share(s.part)}`))); arc.addEventListener('mouseleave', hush); ring.append(arc); at += long; }
  ring.append(svg('text', { x: 70, y: 70, 'text-anchor': 'middle', class: 'middle' }, ms(mspt)), svg('text', { x: 70, y: 86, 'text-anchor': 'middle', class: 'under' }, 'ms/tick'));
  return h('div', { class: 'perf-break' }, ring as unknown as HTMLElement, h('div', { class: 'perf-legend' }, ...[...sorted].sort((a, b) => (a.name === 'Others' ? 1 : b.name === 'Others' ? -1 : b.part - a.part)).map((s) => h('div', {}, h('i', { class: `s${SLICES.indexOf(s.name)}` }), h('span', { class: 'grow' }, s.name), h('span', {}, `${ms(s.part * mspt)} ms`), h('span', { class: 'hint' }, share(s.part))))));
}
const NAMES: Record<string, string> = { goalSelector: 'Entity AI goals', targetSelector: 'Entity AI targets' };
/** Those that take the most by themselves, of all kinds. */
function spots(): Item[] {
  const all = new Map<string, Item>(), walk = (i: Item, above: Set<string>) => {
    const key = `${i.kind} ${i.name}`, is = all.get(key) ?? { ...i, total: 0, self: 0, count: 0, kids: [] };
    is.self += i.self; is.count += i.count;
    if (!above.has(key)) is.total += i.total;
    all.set(key, is);
    for (const k of i.kids) walk(k, new Set(above).add(key));
  };
  for (const r of itemsOf(main!)) for (const k of r.kids) walk(k, new Set());
  return [...all.values()];
}
let shownSpots = 60, find = state.find ?? '', kindOnly: Item['kind'] | '' = '', by: 'total' | 'self' | 'count' = 'self';
function spotTable(all: Item[], most: number, sortable: boolean): HTMLElement {
  const w = work(), top = Math.max(...all.slice(0, most).map((i) => i[by === 'count' ? 'self' : by]), 1e-9), ticks = partOf(main!).profile.ticks || 1;
  const th = (name: string, key: typeof by, why: string) => (sortable ? h('th', { 'aria-sort': by === key ? 'descending' : 'none' }, h('button', { type: 'button', title: why, class: by === key ? 'sorted' : '', onclick: () => { by = key; drawBody(); } }, name)) : h('th', { title: why }, name));
  return h('table', { class: 'perf-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Function / Section'), th('Total', 'total', tr('perf.totalTip')), th('Self', 'self', tr('perf.selfTip')), th('Per tick', 'count', tr('perf.countTip')))),
    h('tbody', {}, ...all.slice(0, most).map((i) => h('tr', {}, h('td', { class: 'perf-name' }, h('div', {}, mark(i.kind), h('span', { class: i.kind === 'section' ? '' : 'mono', title: i.name }, NAMES[i.name] ?? i.name), ...(i.kind === 'command' ? tipsOf(i.name) : []), goTo(i.file, i.line))),
      h('td', {}, `${ms(i.total * scale())} ms`, h('small', { class: 'hint' }, share(i.total / w)), bar(i[by === 'count' ? 'self' : by] / top)), h('td', {}, `${ms(i.self * scale())} ms`, h('small', { class: 'hint' }, share(i.self / w))), h('td', { class: 'num' }, often(i.count / ticks))))));
}
function overview(): HTMLElement[] {
  const p = partOf(main!), client = isClient(p), worst = spots().filter((s) => s.self > 0).sort((a, b) => b.self - a.self), was = by;
  by = 'self';
  const table = spotTable(worst, 8, false);
  by = was;
  return [
    h('div', { class: `perf-two${client ? ' one' : ''}` }, h('section', {}, h('h2', {}, client ? 'Frame duration · ms' : 'Tick duration · ms'), p.times.length ? chart(p.times, client ? undefined : 50, client ? 'Frame' : 'Tick') : h('p', { class: 'hint' }, tr('perf.noTimes'))),
      client ? undefined : h('section', {}, h('h2', {}, 'Server tick breakdown'), breakdown())),
    h('h2', {}, 'Top hotspots'), table,
  ];
}

// ---- functions ---------------------------------------------------------------------------------------------

const folded = new Set<string>(), opened_ = new Set<string>();
let chosen = state.chosen ?? '';
const at = (n: Node) => n.id;
/** A few levels are open at first: those that lead to where the time goes. */
function isOpen(n: Node, deep: number) { return opened_.has(at(n)) || (!folded.has(at(n)) && (deep < 1 || n.total / work() > 0.05)); }
function everyOf(): Map<string, Node> { const every = new Map<string, Node>(), gather = (n: Node) => { if (!every.has(n.id)) every.set(n.id, n); n.kids.forEach(gather); }; functionsOf(main!).roots.forEach(gather); return every; }
/** All functions, below those that call them. */
function explorer(): HTMLElement {
  const is = functionsOf(main!), roots = is.roots, key = (n: Node) => (state.sort === 'runs' ? n.runs : n[state.sort]);
  const top = Math.max(...roots.map((r) => r.total)), words = find.toLowerCase().split(/\s+/).filter(Boolean), fits = (n: Node): boolean => words.every((w) => n.id.toLowerCase().includes(w)), below = (n: Node): boolean => fits(n) || n.kids.some(below);
  const row = (n: Node, deep: number): HTMLElement[] => {
    if (words.length && !below(n)) return [];
    const open = words.length ? true : isOpen(n, deep), kids = [...n.kids].sort((a, b) => key(b) - key(a)), value = state.sort === 'runs' ? `${often(n.runs / (partOf(main!).profile.ticks || 1))} ×` : `${ms(n[state.sort] * scale())} ms`;
    const el = h('div', { class: `perf-fn${words.length && !fits(n) ? ' dim' : ''}`, role: 'treeitem', tabIndex: 0, 'aria-level': String(deep + 1), 'aria-selected': String(n.id === chosen), 'data-fn': n.id, style: `--deep: ${deep}`, onclick: () => { if (chosen !== n.id) trail.push(chosen); chosen = n.id; drawBody(); } },
      h('div', { class: 'perf-line' }, kids.length ? h('button', { type: 'button', class: 'icon fold-row', 'aria-expanded': String(open), 'aria-label': n.id, onclick: (e: Event) => { e.stopPropagation(); if (open) { folded.add(at(n)); opened_.delete(at(n)); } else { opened_.add(at(n)); folded.delete(at(n)); } drawBody(); } }, icon('chevron')) : h('span', { class: 'fold-row' }), h('span', { class: 'mono grow', title: n.id }, h('bdi', {}, n.id)), n.callers > 1 ? h('small', { class: 'hint', title: tr('perf.callers', n.callers) }, `×${n.callers}`) : undefined, h('span', { class: 'num' }, value), goTo(n.file)),
      bar((state.sort === 'self' ? n.self : n.total) / top));
    el.onkeydown = (e) => { if (e.target !== el) return; const all = [...body.querySelectorAll<HTMLElement>('.perf-fn')], i = all.indexOf(el); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const to = all[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (to) { chosen = to.dataset.fn!; drawBody(); body.querySelector<HTMLElement>(`[data-fn="${CSS.escape(chosen)}"]`)?.focus(); } } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { if (!kids.length) return; e.preventDefault(); if (e.key === 'ArrowRight') { opened_.add(at(n)); folded.delete(at(n)); } else { folded.add(at(n)); opened_.delete(at(n)); } drawBody(); body.querySelector<HTMLElement>(`[data-fn="${CSS.escape(n.id)}"]`)?.focus(); } else if (e.key === 'Enter' && n.file) send({ type: 'goto', file: n.file, line: 0 }); };
    return [el, ...(open ? kids.flatMap((k) => row(k, deep + 1)) : [])];
  };
  const search = h('input', { type: 'search', placeholder: tr('perf.search'), 'aria-label': tr('perf.search'), value: find, 'data-find': '', oninput: () => { find = search.value; drawBody(); } });
  return h('section', { class: 'perf-tree' }, h('div', { class: 'perf-tools' }, state.tab === 'Advanced' ? undefined : h('h2', { class: 'grow' }, 'Function Explorer'), search, h('div', { class: 'segments', role: 'radiogroup' }, ...([['total', 'Total time'], ['self', 'Self time'], ['runs', 'Runs']] as const).map(([k, text]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(state.sort === k), 'data-sort': k, onclick: () => { state.sort = k; save(); drawBody(); } }, text)))),
      is.found < 0.995 ? h('p', { class: 'hint' }, is.found < 0.02 ? tr('perf.notFound') : tr('perf.found', Math.floor(is.found * 100))) : undefined,
      h('div', { role: 'tree' }, ...[...roots].sort((a, b) => key(b) - key(a)).flatMap((r) => row(r, 0))));
}
function functionsTab(): HTMLElement[] {
  const every = everyOf();
  if (!every.size) return [h('p', { class: 'hint' }, tr('perf.noFunctions'))];
  if (!every.has(chosen)) { chosen = [...every.values()].sort((a, b) => b.self - a.self)[0].id; trail = []; }
  const n = every.get(chosen)!, ticks = partOf(main!).profile.ticks || 1, most = Math.max(...n.costs.map((c) => c.time), 1e-12), advice = n.costs.slice(0, 40).flatMap((c) => main!.tips[c.text] ?? []);
  return [h('div', { class: 'perf-split' }, explorer(),
    h('section', { class: 'perf-detail', 'data-of': chosen }, h('div', { class: 'perf-tools' }, h('h2', { class: 'mono grow' }, n.id), copyButton((m) => send(m), n.id, tr('perf.copy')), n.file ? h('button', { type: 'button', class: 'secondary', onclick: () => send({ type: 'goto', file: n.file!, line: 0 }) }, tr('perf.goto')) : undefined),
      h('div', { class: 'perf-facts' }, ...([['Total', `${ms(n.total * scale())} ms`], ['Self', `${ms(n.self * scale())} ms`], ['Of the tick', share(n.total / work())], ['Runs per tick', n.runs ? often(n.runs / ticks) : '—'], ['Per run', n.runs ? `${ms((n.total * scale() * ticks) / n.runs)} ms` : '—']] as const).map(([k, v]) => h('div', {}, h('small', {}, k), h('span', {}, v)))),
      n.callers > 1 ? h('p', { class: 'hint' }, tr('perf.callers', n.callers)) : undefined,
      advice.length ? h('ul', { class: 'perf-advices' }, ...adviceFor(advice)) : undefined,
      n.costs.length ? h('div', { class: 'perf-costs' }, ...n.costs.slice(0, 200).map((c) => h('div', { class: 'perf-cost' }, h('div', { class: 'perf-line' }, c.line === undefined ? h('small', { class: 'hint line-no' }, '?') : n.file ? h('button', { type: 'button', class: 'link line-no', title: tr('perf.goto'), onclick: () => send({ type: 'goto', file: n.file!, line: c.line! }) }, String(c.line + 1)) : h('small', { class: 'hint line-no' }, String(c.line + 1)), h('code', { class: 'grow', title: c.text }, c.text), ...tipsOf(c.text), h('span', { class: 'num', title: c.shared ? tr('perf.shared') : '' }, `${c.shared ? '≈ ' : ''}${ms(c.time * scale())} ms`), h('small', { class: 'num hint', title: tr('perf.countTip') }, `${often(c.count / ticks)} ×`)), bar(c.time / most)))) : h('p', { class: 'hint' }, tr('perf.onlyCalls'))))];
}

// ---- the code alone ----------------------------------------------------------------------------------------

const codes = new Map<string, string | undefined>();
let trail: string[] = [];
/** Another function takes the place of this one; Alt+Left goes back. */
function readCode(id: string) { trail.push(chosen); showCode(id); }
/** It is seen on the left as well, with those above it open. */
function showCode(id: string) {
  const open = (n: Node): boolean => { if (n.id === id) return true; if (!n.kids.some(open)) return false; opened_.add(at(n)); folded.delete(at(n)); return true; };
  functionsOf(main!).roots.some(open);
  chosen = id;
  drawBody();
  body.querySelector(`[data-fn="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
}
const TOKEN = /(\bfunction\s+)([a-z0-9_.-]+:[a-z0-9_./-]+)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(@[a-z]\b|#?[a-z0-9_.-]+:[a-z0-9_./-]+)|(\$\([^)]*\))|((?<![\w.])[-~^]?\d+(?:\.\d+)?[a-zA-Z]?\b)/g;
function codeLine(text: string): (Node_ | string)[] {
  if (/^\s*#/.test(text)) return [h('span', { class: 'c-comment' }, text)];
  const out: (Node_ | string)[] = [], first = /^\s*[$/]?[a-z_]+/.exec(text)?.[0].length ?? 0;
  if (first) out.push(h('span', { class: 'c-command' }, text.slice(0, first)));
  let at = first;
  for (const m of text.matchAll(TOKEN)) {
    // `function a:b` at the start of a line has its command in color already.
    const from = Math.max(at, m.index), whole = m[0].slice(from - m.index);
    if (m.index + m[0].length <= at) continue;
    out.push(text.slice(at, from));
    if (m[2]) { const id = m[2]; out.push(whole.slice(0, whole.length - id.length), h('span', { class: 'c-call', role: 'link', tabIndex: 0, onclick: () => readCode(id), onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') readCode(id); } }, id)); } else out.push(h('span', { class: m[3] ? 'c-string' : m[4] ? 'c-name' : m[5] ? 'c-macro' : 'c-number' }, whole));
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
}
/** What each line takes in a tick, with the functions that it calls and that are called from nowhere else. */
function lineTimes(n: Node | undefined, lines: string[]): Map<number, { time: number; about: boolean }> {
  const out = new Map<number, { time: number; about: boolean }>(), add = (i: number, time: number, about: boolean) => { const was = out.get(i); out.set(i, { time: (was?.time ?? 0) + time, about: !!was?.about || about }); };
  for (const c of n?.costs ?? []) if (c.line !== undefined) add(c.line, c.time, !!c.shared);
  const calls = lines.map((l) => (/^\s*#/.test(l) ? [] : [...l.matchAll(/\bfunction\s+(\S+)/g)].map((m) => m[1])));
  for (const k of n?.kids ?? []) {
    // By its name; else by a tag, or by a macro that makes the name. Of several lines, each has a part.
    const named = calls.flatMap((c, i) => (c.includes(k.id) ? [i] : [])), at = named.length ? named : calls.flatMap((c, i) => (c.some((x) => x.startsWith('#') || x.includes('$(')) ? [i] : []));
    for (const i of at) add(i, k.total / at.length, at.length > 1 || !named.length);
  }
  return out;
}
/** The functions, and the one that is chosen, or that takes the most, as it is written, with what each line takes. */
function advanced(): HTMLElement[] {
  const every = everyOf();
  if (!chosen) chosen = [...every.values()].filter((n) => n.file !== undefined).sort((a, b) => b.self - a.self)[0]?.id ?? '';
  if (!chosen) return [h('p', { class: 'hint' }, tr('perf.noFunctions'))];
  return [h('div', { class: 'perf-split' }, explorer(), h('section', { class: 'perf-detail', 'data-of': chosen }, ...codeOf(every)))];
}
function codeOf(every: Map<string, Node>): HTMLElement[] {
  if (!codes.has(chosen)) { send({ type: 'code', id: chosen }); return []; }
  const text = codes.get(chosen);
  if (text === undefined) return [h('p', { class: 'hint' }, tr('perf.noCode', chosen))];
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/), times = lineTimes(every.get(chosen), lines);
  return [h('pre', { class: 'perf-code' }, ...lines.map((line, i) => { const c = times.get(i), v = (c?.time ?? 0) * scale(); return h('div', {}, h('span', { class: `c-time ${v >= 1 ? BAD : v >= 0.2 ? FAIR : ''}` }, c ? `${c.about ? '≈ ' : ''}${ms(v)} ms` : ''), h('span', {}, ...codeLine(line), line ? '' : '\u200b')); }))];
}

// ---- flame graph -------------------------------------------------------------------------------------------

let zoom: Item[] = [];
function flame(): HTMLElement[] {
  const roots = itemsOf(main!), root = zoom.at(-1) ?? roots[0], box = h('div', { class: 'perf-flame' });
  if (!root) return [];
  const paint = () => {
    const w = box.clientWidth;
    if (!w) return;
    const out: HTMLElement[] = [];
    let rows = 0;
    /** `way`: those between the one that fills the width and this one. */
    const put = (i: Item, x: number, deep: number, way: Item[]) => {
      const wide = (i.total / root.total) * w;
      if (wide < 1.5 || deep > 60) return;
      rows = Math.max(rows, deep + 1);
      let hash = 0;
      for (const c of i.name) hash = (hash * 31 + c.charCodeAt(0)) | 0;
      const el = h('button', { type: 'button', class: `flame ${i.kind} f${Math.abs(hash) % 5}`, style: `left: ${x}px; top: ${deep * 23}px; width: ${Math.max(1, wide - 1)}px`, onclick: () => { hush(); if (deep) zoom = [...zoom, ...way]; else if (zoom.length) zoom = zoom.slice(0, -1); else return; drawBody(); }, onmousemove: (e: MouseEvent) => tell(e, h('strong', { class: i.kind === 'section' ? '' : 'mono' }, i.name), h('span', {}, `${ms(i.total * scale())} ms · ${share(i.total / work())}`), h('span', { class: 'hint' }, `Self ${ms(i.self * scale())} ms · ${often(i.count / (partOf(main!).profile.ticks || 1))} × / tick`)), onmouseleave: hush }, wide > 34 ? `${i.name}${wide > 120 ? ` · ${share(i.total / work())}` : ''}` : '');
      out.push(el);
      let from = x;
      for (const k of i.kids) { put(k, from, deep + 1, [...way, k]); from += (k.total / root.total) * w; }
    };
    put(root, 0, 0, []);
    box.style.height = `${rows * 23}px`;
    box.replaceChildren(...out);
  };
  new ResizeObserver(paint).observe(box);
  const path = [roots[0], ...zoom];
  return [h('div', { class: 'perf-tools' }, h('h2', {}, `CPU time · ${isClient(partOf(main!)) ? 'Render thread' : 'Server thread'}`), h('nav', { class: 'perf-path grow' }, ...(zoom.length ? path.flatMap((i, n) => [...(n ? [h('span', { class: 'hint' }, '›')] : []), h('button', { type: 'button', class: 'link', disabled: n === path.length - 1, title: i.name, onclick: () => { zoom = zoom.slice(0, n); drawBody(); } }, i.name)]) : [h('span', { class: 'hint' }, tr('perf.zoom'))]))), box];
}

// ---- call tree ---------------------------------------------------------------------------------------------

const branches = new Map<string, boolean>();
function callTree(): HTMLElement[] {
  const w = work(), ticks = partOf(main!).profile.ticks || 1, words = find.toLowerCase().split(/\s+/).filter(Boolean), fits = (i: Item) => words.every((x) => i.name.toLowerCase().includes(x)), below = (i: Item): boolean => fits(i) || i.kids.some(below), out: HTMLElement[] = [];
  const walk = (i: Item, key: string, deep: number) => {
    if (out.length > 3000 || (words.length && !below(i))) return;
    // The way to where the time goes is open.
    const open = words.length ? !fits(i) || branches.get(key) === true : branches.get(key) ?? (deep < 1 || i.total / w > 0.2);
    const flip = () => { branches.set(key, !open); drawBody(); body.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus(); };
    out.push(h('div', { class: `perf-branch${words.length && !fits(i) ? ' dim' : ''}`, role: 'treeitem', tabIndex: 0, 'aria-level': String(deep + 1), ...(i.kids.length ? { 'aria-expanded': String(open) } : {}), 'data-key': key, style: `--deep: ${deep}`, onclick: () => { if (i.kids.length) flip(); }, onkeydown: (e: KeyboardEvent) => { if (!i.kids.length) return; if ((e.key === 'ArrowRight' && !open) || (e.key === 'ArrowLeft' && open) || e.key === 'Enter') { e.preventDefault(); flip(); } } },
      h('span', { class: 'fold-row' }, i.kids.length ? icon('chevron') : undefined), mark(i.kind), h('span', { class: `grow${i.kind === 'section' ? '' : ' mono'}`, title: i.name }, i.name), ...(i.kind === 'command' ? tipsOf(i.name) : []), goTo(i.file, i.line), h('span', { class: 'num' }, `${i.shared ? '≈ ' : ''}${ms(i.total * scale())} ms`), h('span', { class: 'num hint' }, share(i.total / w)), h('span', { class: 'num hint', title: tr('perf.countTip') }, `${often(i.count / ticks)} ×`), bar(i.total / w)));
    if (open) i.kids.filter((k) => k.total / w > 0.00005 || words.length).forEach((k, n) => walk(k, `${key}/${n}`, deep + 1));
  };
  itemsOf(main!).forEach((r, n) => walk(r, String(n), 0));
  const search = h('input', { type: 'search', placeholder: tr('perf.search'), 'aria-label': tr('perf.search'), value: find, 'data-find': '', oninput: () => { find = search.value; drawBody(); } });
  return [h('div', { class: 'perf-tools' }, h('h2', { class: 'grow' }, 'Call hierarchy'), search), h('div', { class: 'perf-calls', role: 'tree' }, ...out)];
}

// ---- hotspots, the world, and two profiles beside each other -----------------------------------------------

function hotspots(): HTMLElement[] {
  const words = find.toLowerCase().split(/\s+/).filter(Boolean), all = spots().filter((i) => (!kindOnly || i.kind === kindOnly) && words.every((w) => i.name.toLowerCase().includes(w)) && i.total > 0).sort((a, b) => b[by] - a[by]);
  const search = h('input', { type: 'search', placeholder: tr('perf.search'), 'aria-label': tr('perf.search'), value: find, 'data-find': '', oninput: () => { find = search.value; drawBody(); } });
  return [h('div', { class: 'perf-tools' }, h('h2', { class: 'grow' }, 'Top hotspots'), search, h('div', { class: 'segments', role: 'radiogroup' }, ...([['', 'All'], ['function', 'Functions'], ['command', 'Commands'], ['section', 'Sections']] as const).map(([k, text]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(kindOnly === k), 'data-kind': k, onclick: () => { kindOnly = k; shownSpots = 60; drawBody(); } }, text)))),
    spotTable(all, shownSpots, true), ...(all.length > shownSpots ? [h('button', { type: 'button', class: 'secondary', onclick: () => { shownSpots += 200; drawBody(); } }, `+ ${Math.min(200, all.length - shownSpots)}`)] : [])];
}
function world(): HTMLElement[] {
  const o = main!, server = o.report.parts.find((p) => p.name === 'server'), one = server ? perTick(server.profile) : 0;
  if (!o.report.levels.length && !server) return [h('p', { class: 'hint' }, tr('perf.noWorld'))];
  const table = (title: string, of: 'entities' | 'blockEntities') => {
    const times = server ? typesOf(server.profile, of) : {}, many: Record<string, number> = {};
    for (const l of o.report.levels) for (const [k, n] of Object.entries(l[of])) many[k] = (many[k] ?? 0) + n;
    const all = [...new Set([...Object.keys(times), ...Object.keys(many)])].map((id) => ({ id, many: many[id] ?? 0, time: (times[id]?.total ?? 0) * one, each: times[id]?.count ? (times[id].total * one * (server!.profile.ticks || 1) * 1000) / times[id].count : 0 })).sort((a, b) => b.time - a.time || b.many - a.many), top = Math.max(...all.map((x) => x.time), 1e-9);
    return h('section', {}, h('h2', {}, `${title} · ${all.reduce((n, x) => n + x.many, 0).toLocaleString('en-US')}`), all.length ? h('table', { class: 'perf-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Type'), h('th', { title: tr('perf.manyTip') }, 'Count'), h('th', {}, 'Per tick'), h('th', { title: tr('perf.eachTip') }, 'Each'))), h('tbody', {}, ...all.slice(0, 60).map((x) => h('tr', {}, h('td', { class: 'mono' }, x.id.replace(/^minecraft:/, '')), h('td', { class: 'num' }, x.many.toLocaleString('en-US')), h('td', {}, x.time ? `${ms(x.time)} ms` : '—', bar(x.time / top)), h('td', { class: 'num' }, x.each ? `${digits(x.each, 1)} µs` : '—'))))) : h('p', { class: 'hint' }, '—'));
  };
  return [h('div', { class: 'perf-cards' }, ...o.report.levels.map((l) => h('div', { class: 'perf-card' }, h('span', { class: 'mono' }, l.id), h('strong', {}, l.chunks.toLocaleString('en-US')), h('small', { title: tr('perf.tickingTip') }, `chunks · ${l.ticking.toLocaleString('en-US')} ticking · ${Object.values(l.entities).reduce((a, b) => a + b, 0).toLocaleString('en-US')} entities`)))), h('div', { class: 'perf-two' }, table('Entities', 'entities'), table('Block entities', 'blockEntities'))];
}
function compare(): HTMLElement[] {
  if (!other) return [h('h2', {}, tr('perf.choose')), listOf('other'), h('button', { type: 'button', class: 'secondary', onclick: () => send({ type: 'open', as: 'other' }) }, tr('perf.openFile'))];
  // The older one is before.
  const [a, b] = other.time <= main!.time ? [other, main!] : [main!, other], side = partOf(main!).name, pa = a.report.parts.find((p) => p.name === side), pb = b.report.parts.find((p) => p.name === side);
  const heading = h('div', { class: 'perf-tools' }, h('h2', { class: 'grow' }, 'Profile comparison'), h('button', { type: 'button', class: 'secondary', onclick: () => { other = undefined; state.other = undefined; save(); drawBody(); } }, tr('perf.choose')));
  if (!pa || !pb) return [heading, h('p', { class: 'hint' }, tr('perf.noPart', side))];
  const sa = summaryOf(pa), sb = summaryOf(pb), date = new Intl.DateTimeFormat(document.documentElement.lang || 'en', { dateStyle: 'medium', timeStyle: 'short' });
  const change = (x: number, y: number, less = true) => { if (!x && !y) return h('td', { class: 'num' }, '—'); if (!x) return h('td', { class: `num ${less ? BAD : GOOD}` }, 'New'); const d = (y - x) / x; return h('td', { class: `num ${Math.abs(d) < 0.02 ? '' : (d < 0) === less ? GOOD : BAD}` }, `${d > 0 ? '+' : d < 0 ? '−' : ''}${digits(Math.abs(d) * 100, 1)}%`); };
  const row = (name: string, x: number, y: number, text: (v: number) => string, less = true, cls = '') => h('tr', {}, h('td', { class: cls, title: name }, name), h('td', { class: 'num' }, text(x)), h('td', { class: 'num' }, text(y)), change(x, y, less));
  const table = (first: string, rows: HTMLElement[]) => h('table', { class: 'perf-table perf-compare' }, h('thead', {}, h('tr', {}, h('th', {}, first), h('th', { class: 'num', title: pathOf(a.file) }, 'Before'), h('th', { class: 'num', title: pathOf(b.file) }, 'After'), h('th', { class: 'num' }, 'Change'))), h('tbody', {}, ...rows)), t = (v: number) => (v ? `${ms(v)} ms` : '—'), client = isClient(pa);
  const sum = (o: Opened, p: Part) => { const out = new Map<string, number>(), walk = (n: Node) => { out.set(n.id, (out.get(n.id) ?? 0) + n.self * perTick(p.profile)); n.kids.forEach(walk); }; o.functions[o.report.parts.indexOf(p)].roots.forEach(walk); return out; };
  const fa = sum(a, pa), fb = sum(b, pb), fns = [...new Set([...fa.keys(), ...fb.keys()])].map((id) => [id, fa.get(id) ?? 0, fb.get(id) ?? 0] as const).filter(([, x, y]) => Math.max(x, y) > 0.0005).sort((p, q) => Math.abs(q[2] - q[1]) - Math.abs(p[2] - p[1]));
  const parts = (p: Part, s: number) => new Map(slicesOf(p.profile).map((x) => [x.name, x.part * s] as const)), la = parts(pa, sa.mspt), lb = parts(pb, sb.mspt);
  return [heading, h('p', { class: 'hint' }, `${a.name} · ${date.format(a.time)}  →  ${b.name} · ${date.format(b.time)}`),
    table('Metric', [row(client ? 'Average frame' : 'Average MSPT', sa.mspt, sb.mspt, t), row(client ? 'P99 frame' : 'P99 MSPT', sa.p99, sb.p99, t), row(client ? 'FPS' : 'TPS', sa.tps, sb.tps, (v) => digits(v, 1), false), ...(client ? [] : SLICES.filter((n) => la.has(n) || lb.has(n)).map((n) => row(n, la.get(n) ?? 0, lb.get(n) ?? 0, t)))]),
    ...(fns.length ? [h('h2', {}, 'Functions · Self'), table('Function', fns.slice(0, 80).map(([id, x, y]) => row(id, x, y, t, true, 'mono')))] : [])];
}

// ---- all of it ---------------------------------------------------------------------------------------------

function drawBody() {
  // What is typed in, and where one has scrolled to, stay.
  const typed = document.activeElement instanceof HTMLInputElement && document.activeElement.dataset.find !== undefined ? document.activeElement.selectionStart : undefined, was = body.dataset.tab === state.tab ? [body.scrollTop, ...[...body.querySelectorAll('.perf-tree, .perf-detail')].map((e) => e.scrollTop)] : [], of = body.querySelector<HTMLElement>('.perf-detail')?.dataset.of;
  hush();
  body.dataset.tab = main ? state.tab : '';
  body.className = main && state.tab === 'Functions' ? 'still' : main && state.tab === 'Advanced' ? 'still bare' : '';
  const notes = [...(trouble ? [h('p', { class: 'perf-trouble', role: 'alert' }, trouble)] : []), ...(busy.main || busy.other ? [h('div', { class: 'perf-busy' }, h('progress', {}), tr('perf.reading'))] : [])];
  if (!main) body.replaceChildren(...notes, ...(busy.main ? [] : start()));
  else body.replaceChildren(...notes, ...(state.tab === 'Compare' || state.tab === 'Advanced' ? [] : [cards()]), ...{ Overview: overview, Functions: functionsTab, 'Flame Graph': flame, 'Call Tree': callTree, Hotspots: hotspots, World: world, Advanced: advanced, Compare: compare }[state.tab]());
  if (main && (state.chosen !== chosen || state.find !== find)) { state.chosen = chosen; state.find = find; save(); }
  if (typed !== undefined) { const f = body.querySelector<HTMLInputElement>('[data-find]'); f?.focus(); if (typed !== null) f?.setSelectionRange(typed, typed); }
  if (was.length) { body.scrollTop = was[0]; [...body.querySelectorAll('.perf-tree, .perf-detail')].forEach((e, i) => { e.scrollTop = e instanceof HTMLElement && e.dataset.of !== undefined && e.dataset.of !== of ? 0 : was[i + 1] ?? 0; }); }
}
function draw() { zoom = []; drawHead(); drawTabs(); drawBody(); }

addEventListener('message', ({ data: m }: MessageEvent<ToPage>) => {
  if (m.type === 'init') { setTexts(m.texts.lang, m.texts.own, m.texts.english); recent = m.recent; how = m.how; draw(); }
  if (m.type === 'recent') { recent = m.recent; if (!main || (state.tab === 'Compare' && !other)) drawBody(); }
  if (m.type === 'loading') { busy[m.as] = true; trouble = ''; if (m.as === 'main') { main = undefined; draw(); } else drawBody(); }
  if (m.type === 'failed') { busy[m.as] = false; trouble = m.why; if (m.as === 'main') { state.file = undefined; save(); } draw(); }
  if (m.type === 'opened') {
    busy[m.as] = false; trouble = '';
    if (m.as === 'main') { if (state.file !== m.is.file) { other = undefined; state.other = undefined; chosen = ''; trail = []; find = ''; branches.clear(); folded.clear(); opened_.clear(); } main = m.is; made = undefined; codes.clear(); state.file = m.is.file; if (!m.is.report.parts.some((p) => p.name === state.part)) state.part = m.is.report.parts[0].name; } else { other = m.is; state.other = m.is.file; state.tab = 'Compare'; }
    save();
    draw();
  }
  if (m.type === 'copied') copied();
  if (m.type === 'code') { codes.set(m.id, m.text); if (main && state.tab === 'Advanced' && chosen === m.id) drawBody(); }
});
/** Back to the function before, by Alt+Left or the button of the mouse for it. */
const back = () => { const was = trail.pop(); if (was) showCode(was); };
addEventListener('mouseup', (e) => { if (e.button === 3 && state.tab === 'Advanced') { e.preventDefault(); back(); } });
addEventListener('keydown', (e) => { if (state.tab === 'Advanced' && e.key === 'ArrowLeft' && e.altKey) { e.preventDefault(); back(); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && zoom.length && state.tab === 'Flame Graph') { zoom = zoom.slice(0, -1); drawBody(); } });
send({ type: 'ready', file: state.file, other: state.other });
