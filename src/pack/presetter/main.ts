/** PresettER: the namespaces of a data pack, and the folders that can be added to the chosen one. */
import { h } from '../../item/webview/dom.ts';
import { setTexts, tr } from '../../item/core/i18n.ts';
import { type Group, isNamespace, type Preset, textOf } from './core.ts';
import type { PackState, ToExtension, ToPage } from './protocol.ts';

declare function acquireVsCodeApi(): { postMessage(m: ToExtension): void; getState(): unknown; setState(s: unknown): void };
const vscode = acquireVsCodeApi(), send = (m: ToExtension) => vscode.postMessage(m);
/** VS Code may load the page anew when it was out of sight, or went to another window: all that one did in it is kept. */
let kept: { uri?: string; namespace?: string; picked?: string[]; find?: string; naming?: boolean; name?: string; scroll?: number } = { ...(vscode.getState() as object | undefined) };
const keep = (more: typeof kept) => { kept = { ...kept, ...more }; vscode.setState(kept); };
let pack: PackState | undefined, find = kept.find ?? '', naming = !!kept.naming, name = kept.name ?? '', busy = false, trouble = '', scroll = kept.scroll ?? 0;
/** What is chosen stays so for another namespace, for which it can be added as well. */
const picked = new Set<string>(kept.picked);

const app = document.getElementById('app')!, head = h('header', { id: 'top' }), side = h('aside', { id: 'side' }), tools = h('div', { class: 'tools' }), cards = h('div', { id: 'cards' }), bar = h('div', { class: 'bar' });
app.append(head, h('main', { id: 'body' }, side, h('section', { id: 'right' }, tools, cards, bar)));

// Out of sight it has no height, and would seem to be at its start.
let resting: ReturnType<typeof setTimeout> | undefined;
cards.onscroll = () => { if (!cards.clientHeight) return; scroll = cards.scrollTop; clearTimeout(resting); resting = setTimeout(() => keep({ scroll }), 150); };
new ResizeObserver(() => { if (cards.clientHeight && cards.scrollTop !== scroll) cards.scrollTop = scroll; }).observe(cards);

const GROUPS: Record<Group, () => string> = { basic: () => tr('pack.groupBasic'), tag: () => tr('pack.groupTag'), item: () => tr('pack.groupItem'), mob: () => tr('pack.groupMob'), world: () => tr('pack.groupWorld'), other: () => tr('pack.groupOther') };
const current = () => (kept.namespace !== undefined && pack && Object.hasOwn(pack.namespaces, kept.namespace) ? kept.namespace : undefined);
const isThere = (p: Preset) => { const has = pack!.namespaces[current() ?? ''] ?? []; return p.paths.every((x) => has.includes(x)); };
const shown = () => { const words = find.toLowerCase().split(/\s+/).filter(Boolean); return pack!.presets.filter((p) => words.every((w) => `${tr(textOf(p))} ${p.name} ${p.paths.join(' ')}`.toLowerCase().includes(w))); };
const chosen = () => pack!.presets.filter((p) => picked.has(p.id) && !isThere(p));

function drawHead() {
  head.replaceChildren(h('div', { class: 'title-block' }, h('h1', {}, pack!.name), h('button', { type: 'button', class: 'idchip', title: tr('pack.reveal'), onclick: () => send({ type: 'reveal' }) }, pack!.file)), h('span', { class: 'grow' }), h('span', { class: 'version' }, `Minecraft ${pack!.version}`));
}
function drawSide() {
  const names = Object.keys(pack!.namespaces), count = (n: string) => pack!.presets.filter((p) => p.paths.every((x) => pack!.namespaces[n].includes(x))).length;
  const top = h('div', { class: 'side-head' }), typing = naming, at = side.querySelector('#side-list')?.scrollTop ?? 0;
  keep({ naming, name });
  if (naming) {
    const why = h('p', { class: 'why', hidden: true }), input = h('input', { type: 'text', placeholder: 'namespace', 'aria-label': tr('pack.newNamespace'), spellcheck: false, value: name, oninput: () => { name = input.value; keep({ name }); told(); } });
    const wrong = () => { const n = name.trim(); return !n ? '' : !isNamespace(n) ? tr('pack.badNamespace') : names.includes(n) ? tr('pack.takenNamespace') : undefined; };
    const told = () => { const w = wrong(); why.textContent = w ?? ''; why.hidden = !w; input.classList.toggle('invalid', !!w); };
    const stop = () => { naming = false; name = ''; drawSide(); };
    input.onkeydown = (e) => { if (e.isComposing) return; if (e.key === 'Enter' && wrong() === undefined) { const n = name.trim(); stop(); trouble = ''; send({ type: 'namespace', name: n }); } else if (e.key === 'Escape') stop(); };
    input.onblur = () => { if (!name.trim() && document.hasFocus()) setTimeout(() => { if (naming && !name.trim() && !side.querySelector('input:focus')) stop(); }); };
    top.append(input, why);
    told();
  } else top.append(h('button', { type: 'button', class: 'secondary', onclick: () => { naming = true; drawSide(); } }, `+ ${tr('pack.newNamespace')}`));
  side.replaceChildren(top, h('div', { id: 'side-list', role: 'listbox', 'aria-label': 'Namespace' }, ...names.map((n) => h('button', { type: 'button', class: 'ns', role: 'option', 'aria-selected': String(n === current()), 'data-ns': n, onclick: () => { keep({ namespace: n }); trouble = ''; draw(); } }, h('span', { title: n }, n), h('small', {}, String(count(n)))))));
  side.querySelector('#side-list')!.scrollTop = at;
  if (typing) side.querySelector('input')?.focus();
}
function drawTools() {
  const free = shown().filter((p) => !isThere(p)), on = free.filter((p) => picked.has(p.id)).length, typed = document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'search' ? document.activeElement.selectionStart : undefined;
  const all = h('input', { type: 'checkbox', checked: free.length > 0 && on === free.length, disabled: !current() || !free.length, onchange: () => { for (const p of free) if (all.checked) picked.add(p.id); else picked.delete(p.id); drawRight(); } });
  all.indeterminate = on > 0 && on < free.length;
  const search = h('input', { type: 'search', placeholder: tr('pack.search'), 'aria-label': tr('pack.search'), value: find, oninput: () => { find = search.value; scroll = 0; drawRight(); } });
  tools.replaceChildren(h('label', { class: 'round-check' }, all, tr('pack.selectAll')), h('span', { class: 'grow' }), search);
  if (typed !== undefined) { search.focus(); if (typed !== null) search.setSelectionRange(typed, typed); }
}
function drawCards() {
  const at = scroll, focused = (document.activeElement as HTMLElement | null)?.dataset.preset;
  const card = (p: Preset) => {
    const there = isThere(p), on = there || picked.has(p.id);
    return h('button', { type: 'button', class: 'preset', role: 'checkbox', 'aria-checked': String(on), disabled: there, 'data-preset': p.id, onclick: () => { if (picked.has(p.id)) picked.delete(p.id); else picked.add(p.id); drawRight(); } },
      h('span', { class: 'mark' }), h('span', { class: 'what' }, h('strong', { title: tr(textOf(p)) }, tr(textOf(p))), h('code', { title: p.paths.join(', ') }, p.paths.join(', '))), there ? h('small', {}, tr('pack.added')) : undefined);
  };
  const some = shown();
  if (!current()) cards.replaceChildren(h('p', { class: 'start' }, tr('pack.firstNamespace')));
  else if (!some.length) cards.replaceChildren(h('p', { class: 'start' }, tr('pack.noneFound')));
  else cards.replaceChildren(...(Object.keys(GROUPS) as Group[]).flatMap((g) => { const of = some.filter((p) => p.group === g); return of.length ? [h('h2', {}, GROUPS[g]()), h('div', { class: 'preset-grid' }, ...of.map(card))] : []; }));
  cards.scrollTop = at;
  if (focused) cards.querySelector<HTMLElement>(`[data-preset="${CSS.escape(focused)}"]`)?.focus();
}
function drawBar() {
  const now = chosen(), ns = current();
  bar.hidden = !ns;
  bar.replaceChildren(h('code', { class: 'hint' }, `data/${ns ?? ''}/`), ...(trouble ? [h('span', { class: 'trouble', role: 'alert' }, trouble)] : []), h('span', { class: 'grow' }), ...(now.length ? [h('span', { class: 'hint' }, tr('pack.picked', now.length))] : []),
    h('button', { type: 'button', class: 'primary', disabled: !now.length || busy, onclick: () => { busy = true; trouble = ''; send({ type: 'add', namespace: ns!, ids: now.map((p) => p.id) }); drawBar(); } }, tr('pack.add')));
}
function drawRight() { keep({ picked: [...picked], find, scroll }); tools.hidden = !current(); drawTools(); drawCards(); drawBar(); }
function draw() { drawHead(); drawSide(); drawRight(); }

addEventListener('message', ({ data: m }: MessageEvent<ToPage>) => {
  if (m.type === 'init') { setTexts(m.texts.lang, m.texts.own, m.texts.english); keep({ uri: m.uri }); }
  if (m.type === 'init' || m.type === 'state') {
    // Nothing is different when one only comes back to it.
    if (m.type === 'state' && !busy && !m.made && JSON.stringify(m.state) === JSON.stringify(pack)) return;
    const done = busy;
    pack = m.state;
    busy = false;
    if (m.type === 'state' && m.made) keep({ namespace: m.made });
    // `minecraft` is mostly there for a few tags only: one's own comes first.
    if (!current()) { const names = Object.keys(pack.namespaces); keep({ namespace: names.find((n) => n !== 'minecraft') ?? names[0] }); }
    // What was added is chosen no more, so that it is not when it gets deleted.
    for (const p of pack.presets) if ((done || m.type === 'init') && isThere(p)) picked.delete(p.id);
    draw();
  }
  if (m.type === 'failed') { busy = false; trouble = m.why; drawBar(); }
});
send({ type: 'ready' });
