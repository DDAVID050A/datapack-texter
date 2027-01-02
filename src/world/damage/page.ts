/** The page of DamagER. */
import { tr } from '../../item/core/i18n.ts';
import type { Obj, Val } from '../../item/core/value.ts';
import { h } from '../../item/webview/dom.ts';
import { icon } from '../webview/icons.ts';
import { presetPicker } from '../webview/presetPick.ts';
import { named, type Shell, worldPage } from '../webview/shell.ts';
import { slider } from '../webview/slider.ts';
import { preset } from '../presets.ts';
import { type Changes, changesFor, type Difficulty, type Group, GROUPS, hit, type Hit, icons, isOwn, memberOf, TAGS, type TagFiles, TYPES } from './core.ts';

function keep(key: string, value?: string): string | null {
  try { if (value !== undefined) localStorage.setItem('damage.' + key, value); return localStorage.getItem('damage.' + key); } catch { return null; }
}
let page: Shell, files: TagFiles = {}, hud: Partial<Record<'heart' | 'heartHalf' | 'heartEmpty' | 'armor' | 'armorHalf' | 'armorEmpty', string>> = {}, asked = '', told = '';
const blow: Hit = { base: 10, armor: 20, toughness: 8, resistance: 0, protection: 0, difficulty: 'normal' };
try { const was = JSON.parse(keep('hit') ?? '{}'); for (const k of Object.keys(blow) as (keyof Hit)[]) if (typeof was[k] === typeof blow[k]) (blow as unknown as Obj)[k] = was[k]; } catch { /* As it is at first. */ }

/** With the file is what is to change in its tags, so that undo and saving have both; it is not of the JSON. */
const changes = (): Changes => (page.draft.$ ?? {}) as unknown as Changes;
const json = ({ $: _, ...rest }: Obj): Obj => rest;
const member = (tag: string) => memberOf(tag, page.id, page.version, files, changes());
const is = (name: string) => member('minecraft:' + name) !== undefined;

const left = h('section', { class: 'dm-left' }), right = h('section', { class: 'dm-right' }), card = h('div', { class: 'dm-card' });
const picker = presetPicker({ files: () => TYPES, version: () => page.version, json: () => json(page.draft), choose: (to, name) => page.change(withTags(to, changesFor(name, page.id, page.version, files, changes()))) });
const withTags = (to: Obj, next: Changes): Obj => ({ ...to, ...(Object.keys(next).length ? { $: next as unknown as Val } : {}) });

// ---- the values --------------------------------------------------------------------------------------------

const field = (name: string, key: string, control: HTMLElement, ...below: HTMLElement[]) => h('label', { class: 'dm-field' }, h('span', {}, name, h('code', {}, key)), control, ...below);
const messageKey = h('small', { title: '' });
/** What the game calls the text of a death, by what is in the file. */
function keyOf(): string {
  const id = String(page.draft.message_id ?? '');
  return !id ? '' : page.draft.death_message_type === 'intentional_game_design' ? `death.attack.${id}.link` : `death.attack.${id}`;
}
function choice(key: string, or: string | undefined, options: [string, string][]): HTMLSelectElement {
  const now = page.draft[key], pick = h('select', { class: 'pill', 'data-path': JSON.stringify([key]), onchange: () => page.set([key], pick.value === or ? undefined : pick.value) }, ...options.map(([v, text]) => h('option', { value: v }, text)));
  pick.value = typeof now === 'string' && options.some(([v]) => v === now) ? now : or ?? '';
  return pick;
}
function values(): HTMLElement {
  const d = page.draft, id = h('input', { type: 'text', spellcheck: false, value: typeof d.message_id === 'string' ? d.message_id : '', 'data-path': '["message_id"]', oninput: () => page.set(['message_id'], id.value, false) });
  const hunger = h('input', { type: 'text', inputMode: 'decimal', value: typeof d.exhaustion === 'number' ? String(d.exhaustion) : '', 'data-path': '["exhaustion"]', oninput: () => { const v = Number(hunger.value), ok = hunger.value.trim() !== '' && Number.isFinite(v) && v >= 0; hunger.classList.toggle('invalid', !ok); if (ok) page.set(['exhaustion'], v, false); } });
  return h('div', { class: 'dm-values' }, h('h2', {}, tr('damage.values')),
    field(tr('damage.messageId'), 'message_id', id, messageKey), field(tr('damage.exhaustion'), 'exhaustion', hunger),
    field(tr('damage.scaling'), 'scaling', choice('scaling', undefined, [['never', tr('damage.never')], ['when_caused_by_living_non_player', tr('damage.byMobs')], ['always', tr('damage.always')]])),
    field(tr('damage.effects'), 'effects', choice('effects', 'hurt', ['hurt', 'thorns', 'drowning', 'burning', 'poking', 'freezing'].map((x) => [x, x]))),
    field(tr('damage.deathMessage'), 'death_message_type', choice('death_message_type', 'default', ['default', 'fall_variants', 'intentional_game_design'].map((x) => [x, x]))));
}

// ---- the tags ----------------------------------------------------------------------------------------------

const GROUP: Record<Group, () => string> = { defense: () => tr('damage.groupDefense'), kind: () => tr('damage.groupKind'), reaction: () => tr('damage.groupReaction'), target: () => tr('damage.groupTarget') };
const nameOf = (tag: string) => (tag.startsWith('minecraft:') ? named('damage.tag.', tag.slice(10), tag.slice(10)) : tag);
function tagRow(tag: string): HTMLElement {
  const now = member(tag), by = typeof now === 'object' ? now.by : undefined, about = tag.startsWith('minecraft:') ? named('damage.about.', tag.slice(10), '') : '';
  const why = by === undefined ? '' : by === 'game' ? tr('damage.byGame') : by === 'pack' ? tr('damage.byPack') : tr('damage.byTag', nameOf(by.slice(1)));
  const box = h('input', { type: 'checkbox', checked: now !== undefined, disabled: by !== undefined, 'data-tag': tag, onchange: () => {
    const next = { ...changes() };
    // As the file has it already: nothing is to change.
    if (isOwn(tag, page.id, files) === box.checked) delete next[tag]; else next[tag] = box.checked;
    page.change(withTags(json(page.draft), next));
  } });
  const tip = tr('damage.editTag');
  return h('div', { class: 'dm-tag' }, h('label', { class: 'round-check', title: [about, `#${tag}`, why].filter(Boolean).join('\n') }, box, h('span', {}, nameOf(tag))), h('button', { type: 'button', class: 'icon', title: tip, 'aria-label': `${tip} ${tag}`, onclick: () => page.send({ type: 'openTag', id: tag }) }, icon('open')));
}
/** It alone is scrolled: the values stay in sight. */
const list = h('div', { class: 'dm-list' });
function tags(): HTMLElement {
  const here = Object.keys(TAGS).filter((n) => preset(TAGS, n, page.version)), known = new Set<string>(Object.values(GROUPS).flat()), rest = here.filter((n) => !known.has(n)).map((n) => 'minecraft:' + n);
  const own = [...new Set([...Object.keys(files), ...Object.keys(changes())])].filter((id) => !id.startsWith('minecraft:') || !preset(TAGS, id.slice(10), page.version)).sort();
  const group = (title: string, ids: string[]) => (ids.length ? [h('div', { class: 'dm-group' }, h('h3', {}, title), ...ids.map(tagRow))] : []);
  list.replaceChildren(...(Object.keys(GROUPS) as Group[]).flatMap((g) => group(GROUP[g](), [...GROUPS[g].filter((n) => here.includes(n)).map((n) => 'minecraft:' + n), ...(g === 'target' ? rest : [])])), ...group(tr('damage.groupPack'), own));
  return h('div', { class: 'dm-tags' }, h('h2', {}, tr('damage.tags')), list);
}

// ---- what gets through -------------------------------------------------------------------------------------

/** Hearts and armor of nine by nine pixels, for when the game is not installed. */
const ART = { heart: ['.##...##.', '#oo#.#oo#', '#owooooo#', '#ooooooo#', '.#ooooo#.', '..#ooo#..', '...#o#...', '....#....', '.........'], armor: ['.##...##.', '#ww###ww#', '#wwwwwww#', '##wwwww##', '.#wwwww#.', '.#wwwww#.', '.#wwwww#.', '.#######.', '.........'] };
const drawn = new Map<string, string>();
function art(kind: 'heart' | 'armor', part: 0 | 1 | 2): string {
  const key = kind + part, had = drawn.get(key);
  if (had) return had;
  const c = h('canvas', { width: 9, height: 9 }), x = c.getContext('2d')!;
  ART[kind].forEach((row, j) => [...row].slice(0, 9).forEach((p, i) => { if (p === '.') return; const on = part === 2 || (part === 1 && i < 5); x.fillStyle = p === '#' ? '#000' : !on ? '#3b3b3b' : kind === 'armor' ? '#d6d6e0' : p === 'w' ? '#ffb3b3' : '#ff1313'; x.fillRect(i, j, 1, 1); }));
  const url = c.toDataURL();
  drawn.set(key, url);
  return url;
}
function bar(kind: 'heart' | 'armor', halves: number, label: string): HTMLElement {
  const empty = hud[`${kind}Empty`], game = hud[kind] && hud[`${kind}Half`] && empty, img = (src: string) => h('img', { src, alt: '' });
  return h('div', { class: 'dm-bar', role: 'img', 'aria-label': label }, ...icons(halves).map((n) => h('i', {}, ...(!game ? [img(art(kind, n))] : [...(kind === 'heart' || !n ? [img(empty!)] : []), ...(n ? [img((n === 2 ? hud[kind] : hud[`${kind}Half`])!)] : [])]))));
}
const two = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function showResult() {
  const r = hit(blow, page.draft.scaling, is), health = Math.max(0, 20 - r.final), row = (name: string, v: number, passed = false) => h('div', { class: 'dm-row' }, h('span', {}, name, ...(passed ? [' ', h('small', {}, tr('damage.passed'))] : [])), h('b', {}, two(v))), effects = is('bypasses_effects');
  card.replaceChildren(h('span', {}, tr('damage.final')), h('strong', { class: 'dm-final' }, `${two(r.final)} HP`), h('span', {}, tr('damage.hearts', two(r.final / 2))), h('br', {}),
    h('div', { class: 'dm-hud' }, bar('armor', Math.floor(Math.min(20, blow.armor)), `${tr('damage.armor')} ${blow.armor}`), bar('heart', Math.ceil(health), `${tr('damage.health')} ${two(health)}`)),
    h('span', { class: `dm-left-over${health <= 0 ? ' dead' : ''}` }, health <= 0 ? tr('damage.dead') : `${tr('damage.health')} ${two(health)} / 20`), h('hr', {}),
    row(tr('damage.base'), blow.base), ...(r.scaled !== Math.fround(blow.base) ? [row(tr('damage.afterDifficulty'), r.scaled)] : []),
    row(tr('damage.afterArmor'), r.armor, is('bypasses_armor')), row(tr('damage.afterResistance'), r.resistance, effects || is('bypasses_resistance')), row(tr('damage.afterEnchantments'), r.final, effects || is('bypasses_enchantments')), h('hr', {}),
    h('div', { class: 'dm-row' }, h('span', {}, tr('damage.less')), h('b', { class: 'dm-less' }, `${(r.less * 100).toFixed(1)}%`)));
  messageKey.textContent = keyOf();
}
function build() {
  const put = <K extends keyof Hit>(k: K, v: Hit[K]) => { blow[k] = v; keep('hit', JSON.stringify(blow)); showResult(); };
  const one = (name: string, k: 'base' | 'armor' | 'toughness' | 'protection', most: number, step: number) => slider(name, blow[k], [0, most, step], ['hit', k], (v) => { if (v >= 0) put(k, v); });
  const resistance = h('select', { class: 'pill', onchange: () => put('resistance', Number(resistance.value)) }, h('option', { value: '0' }, tr('damage.none')), ...['I', 'II', 'III', 'IV', 'V'].map((n, i) => h('option', { value: String(i + 1) }, n)));
  resistance.value = String(blow.resistance);
  const difficulty = h('select', { class: 'pill', title: tr('damage.difficultyTip'), 'aria-label': tr('damage.difficulty'), onchange: () => put('difficulty', difficulty.value as Difficulty) }, h('option', { value: 'easy' }, tr('damage.easy')), h('option', { value: 'normal' }, tr('damage.normal')), h('option', { value: 'hard' }, tr('damage.hard')));
  difficulty.value = blow.difficulty;
  right.replaceChildren(h('div', { class: 'dm-head' }, h('h2', {}, tr('damage.simulation')), difficulty),
    h('div', { class: 'dm-inputs' }, one(tr('damage.base'), 'base', 40, 0.5), one(tr('damage.armor'), 'armor', 30, 1), one(tr('damage.toughness'), 'toughness', 20, 1), one(tr('damage.protection'), 'protection', 20, 1), h('label', { class: 'dm-field' }, h('span', {}, tr('damage.resistance')), resistance)), card);
}

function draw(shell: Shell, body: HTMLElement) {
  page = shell;
  const at = list.scrollTop, focused = (document.activeElement as HTMLElement | null)?.dataset.tag;
  picker.show();
  if (!right.childElementCount) build();
  left.replaceChildren(picker.el, values(), tags());
  body.className = 'damage';
  if (left.parentElement !== body) body.replaceChildren(left, right);
  list.scrollTop = at;
  if (focused) left.querySelector<HTMLElement>(`[data-tag="${CSS.escape(focused)}"]`)?.focus();
  showResult();
  // The extension writes them when the file is saved, also after this page is gone.
  const now = JSON.stringify(shell.draft.$ ?? null);
  if (asked && now !== told) { told = now; shell.send({ type: 'changes', changes: shell.draft.$ }); }
  if (asked !== shell.version) { if (!asked) shell.send({ type: 'tags' }); asked = shell.version; shell.send({ type: 'hud', version: asked }); }
}
worldPage({
  resource: 'damage_type',
  start: (shell) => ({ message_id: shell.id.split(/[:/]/).at(-1)!, exhaustion: 0.1, scaling: 'never' }),
  inner: (v) => json(v),
  draw,
  follow: () => { picker.show(); showResult(); },
  receive(m, shell) {
    if (m.type === 'tags') {
      files = m.files;
      if (m.changes && !shell.draft.$) { told = JSON.stringify(m.changes); shell.change({ ...shell.draft, $: m.changes }); } else if (left.parentElement) draw(shell, left.parentElement);
    }
    if (m.type === 'hud') { hud = m.hud; if (left.parentElement) showResult(); }
    if (m.type === 'stale' && m.kind === 'damageTags') shell.send({ type: 'tags' });
  },
});
