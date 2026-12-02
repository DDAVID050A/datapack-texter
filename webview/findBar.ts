import { closeHistory } from 'prosemirror-history';
import { Fragment, Slice, type Node as PMNode } from 'prosemirror-model';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorView } from 'prosemirror-view';
import { escapeRegex, findIn, NOT_TEXT, replacementFor, type FindOptions, type Hit } from '../src/text/find.ts';
import type { Action } from '../src/text/shortcuts.ts';
import { el } from './dom.ts';
import { schema } from './document.ts';
import { arrowIcon, chevronIcon, closeIcon, replaceAllIcon, replaceIcon, selectionIcon } from './icons.ts';
import { isPressed, withShortcut } from './shortcuts.ts';
import { S } from './strings.ts';

/** Finding and replacing, in a widget like that of the text editor. The match that is current is the one that is selected. */

interface Match extends Hit { from: number; to: number }
interface Range { from: number; to: number }

export interface FindBar {
  dom: HTMLElement;
  plugin: Plugin;
  isOpen(): boolean;
  open(replacing: boolean): void;
  close(): void;
  refresh(): void;
}

/** Undefined when the regular expression is not written correctly. */
function findMatches(doc: PMNode, options: FindOptions, scope: Range | null): Match[] | undefined {
  const lines: string[] = [];
  // A chip is one position long, and so is its stand-in.
  doc.forEach(p => { lines.push(p.textBetween(0, p.content.size, undefined, NOT_TEXT)); });
  const hits = findIn(lines, options);
  if (!hits) return undefined;
  // Between two lines there are two positions, but one line break.
  const starts: number[] = [];
  let offset = 0;
  for (const l of lines) {
    starts.push(offset);
    offset += l.length + 1;
  }
  let line = 0;
  const position = (at: number) => {
    while (line > 0 && starts[line] > at) line--;
    while (line + 1 < starts.length && starts[line + 1] <= at) line++;
    return at + line + 1;
  };
  return hits.map(h => ({ ...h, from: position(h.start), to: position(h.end) }))
    .filter(m => !scope || (m.from >= scope.from && m.to <= scope.to));
}

export function findBar(view: () => EditorView, locked: () => boolean): FindBar {
  let cache: { doc: PMNode; key: string; matches: Match[] | undefined } | undefined;
  let shown = false;
  const on = { matchCase: false, wholeWord: false, regex: false, preserveCase: false };

  const actions: { button: HTMLButtonElement; label: string; action: Action }[] = [];
  function action(name: Action, label: string, content: Node | string, className: string, onclick: () => void) {
    const button = el('button', { type: 'button', className, 'aria-label': label, onclick }, content);
    actions.push({ button, label, action: name });
    return button;
  }
  function option(name: keyof typeof on, label: string, text: string, changed: () => void) {
    const button = action(name, label, el('span', {}, text), 'findoption ' + name, () => toggle());
    const toggle = () => {
      on[name] = !on[name];
      button.setAttribute('aria-pressed', String(on[name]));
      changed();
    };
    button.setAttribute('aria-pressed', 'false');
    return { button, toggle };
  }
  const queryChanged = () => select(matches()[0]);

  const find = el('input', { type: 'text', spellcheck: false, placeholder: S.find, 'aria-label': S.find, oninput: queryChanged, onkeydown: (e: KeyboardEvent) => onKey(e, false) });
  const matchCase = option('matchCase', S.matchCase, 'Aa', queryChanged);
  const wholeWord = option('wholeWord', S.wholeWord, 'ab', queryChanged);
  const regex = option('regex', S.regex, '.*', queryChanged);
  const count = el('span', { className: 'count', role: 'status' });
  const previous = action('findPrevious', S.previousMatch, arrowIcon('up'), 'findbutton', () => step(-1));
  const next = action('findNext', S.nextMatch, arrowIcon('down'), 'findbutton', () => step(1));
  const inSelection = action('findInSelection', S.findInSelection, selectionIcon(), 'findbutton', () => toggleScope());
  const closeButton = action('closeFind', S.close, closeIcon(), 'findbutton', () => close());

  const replacement = el('input', { type: 'text', spellcheck: false, placeholder: S.replace, 'aria-label': S.replaceWith, onkeydown: (e: KeyboardEvent) => onKey(e, true) });
  const preserveCase = option('preserveCase', S.preserveCase, 'AB', () => {});
  const one = action('replaceOne', S.replace, replaceIcon(), 'findbutton', () => replaceOne());
  const all = action('replaceAll', S.replaceAll, replaceAllIcon(), 'findbutton', () => replaceAll());
  const replaceRow = el('div', { className: 'findrow', hidden: true }, el('div', { className: 'findbox' }, replacement, preserveCase.button), one, all);
  const expand = action('replace', S.toggleReplace, chevronIcon(), 'findexpand', () => {
    showReplace(replaceRow.hidden);
    (replaceRow.hidden ? find : replacement).focus();
  });
  expand.setAttribute('aria-expanded', 'false');
  const dom = el('div', { className: 'findbar', role: 'search', hidden: true, onkeydown: (e: KeyboardEvent) => {
    // For the buttons; the fields have done so before.
    if (e.defaultPrevented) return;
    if (isPressed('closeFind', e)) close();
    else return;
    e.preventDefault();
  } },
    expand,
    el('div', { className: 'findrows' },
      el('div', { className: 'findrow' },
        el('div', { className: 'findbox' }, find, matchCase.button, wholeWord.button, regex.button),
        count, previous, next, inSelection, closeButton),
      replaceRow));

  // ---------- matches ----------

  /** Where to search; null for everywhere. It moves along with changes of the text. */
  const scopeKey = new PluginKey<Range | null>('find');
  const scopeOf = (state: EditorState): Range | null => scopeKey.getState(state) ?? null;
  const options = (): FindOptions => ({ query: find.value, matchCase: on.matchCase, wholeWord: on.wholeWord, regex: on.regex });

  function search(state: EditorState): Match[] | undefined {
    if (!shown) return [];
    const scope = scopeOf(state);
    const key = JSON.stringify([options(), scope]);
    if (cache?.doc !== state.doc || cache.key !== key) cache = { doc: state.doc, key, matches: findMatches(state.doc, options(), scope) };
    return cache.matches;
  }
  const matches = (state: EditorState = view().state): Match[] => search(state) ?? [];
  function currentOf(state: EditorState): number {
    const { from, to } = state.selection;
    return matches(state).findIndex(m => m.from === from && m.to === to);
  }
  function selecting(tr: Transaction, match: Range | undefined): Transaction {
    return match ? tr.setSelection(TextSelection.create(tr.doc, match.from, match.to)).scrollIntoView() : tr;
  }
  /** Also draws the matches anew. */
  function select(match: Range | undefined) {
    view().dispatch(selecting(view().state.tr, match));
    if (match) uncover(match);
  }
  /** Moves the text down when the widget lies over a match. */
  function uncover(match: Range) {
    const { top, right } = view().coordsAtPos(match.to);
    const box = dom.getBoundingClientRect();
    if (top < box.bottom && right > box.left - 20) {
      view().dom.style.paddingTop = `${dom.offsetHeight + 8}px`;
      view().dispatch(view().state.tr.scrollIntoView());
    }
  }

  function step(by: 1 | -1) {
    const { state } = view();
    const found = matches();
    const at = currentOf(state);
    const { from, to } = state.selection;
    if (at >= 0) select(found[(at + by + found.length) % found.length]);
    else if (by > 0) select(found.find(m => m.from >= to) ?? found[0]);
    else select(found.filter(m => m.to <= from).pop() ?? found[found.length - 1]);
  }

  function toggleScope() {
    const { state } = view();
    const { from, to, empty } = state.selection;
    if (!scopeOf(state) && empty) return;
    view().dispatch(state.tr.setMeta(scopeKey, scopeOf(state) ? null : { from, to }));
    if (matches().length && currentOf(view().state) < 0) select(matches()[0]);
  }

  // ---------- replacing ----------

  /** The text takes on the formatting of the first letter it replaces. */
  function put(tr: Transaction, match: Match) {
    const { from, to } = match;
    const text = replacementFor(replacement.value, match, on);
    const marks = to > from ? tr.doc.nodeAt(from)?.marks ?? [] : tr.doc.resolve(from).marks();
    const lines = text.split('\n').map(l => (l ? schema.text(l, marks) : undefined));
    if (lines.length > 1) tr.replaceRange(from, to, new Slice(Fragment.from(lines.map(l => schema.node('paragraph', null, l))), 1, 1));
    else if (lines[0]) tr.replaceWith(from, to, lines[0]);
    else tr.delete(from, to);
  }
  function replaceOne() {
    const { state } = view();
    const match = matches()[Math.max(0, currentOf(state))];
    if (locked() || !match) return;
    const tr = closeHistory(state.tr);
    put(tr, match);
    // Not in what has just been put there.
    const after = tr.mapping.map(match.to, 1);
    const scope = scopeOf(state);
    const left = findMatches(tr.doc, options(), scope && { from: tr.mapping.map(scope.from, -1), to: tr.mapping.map(scope.to, 1) }) ?? [];
    const following = left.find(m => m.from >= after) ?? left[0];
    view().dispatch(selecting(tr, following));
    if (following) uncover(following);
  }
  function replaceAll() {
    const found = matches();
    if (locked() || !found.length) return;
    const tr = closeHistory(view().state.tr);
    // From the end, so that the places before stay right.
    for (const match of [...found].reverse()) put(tr, match);
    view().dispatch(tr.scrollIntoView());
  }

  // ---------- keys and state ----------

  function onKey(e: KeyboardEvent, replacing: boolean) {
    const keys: [Action, () => void][] = [
      ...(replacing
        ? [['replaceOne', replaceOne], ['replaceAll', replaceAll]] as [Action, () => void][]
        : [['findNext', () => step(1)], ['findPrevious', () => step(-1)],
          // As in VS Code, replacing also works from the find box, but not by keys that move between matches there.
          ...(e.ctrlKey || e.altKey || e.metaKey ? [['replaceOne', replaceOne], ['replaceAll', replaceAll]] as [Action, () => void][] : [])] as [Action, () => void][]),
      ['closeFind', close], ['find', () => open(false)], ['replace', () => open(true)],
      ['matchCase', matchCase.toggle], ['wholeWord', wholeWord.toggle], ['regex', regex.toggle], ['preserveCase', preserveCase.toggle], ['findInSelection', toggleScope],
    ];
    const hit = keys.find(([name]) => isPressed(name, e));
    if (hit) hit[1]();
    // In a dialog, Enter would confirm the dialog.
    else if (e.key !== 'Enter') return;
    e.preventDefault();
  }

  function showReplace(show: boolean) {
    replaceRow.hidden = !show;
    expand.setAttribute('aria-expanded', String(show));
  }
  function open(replacing: boolean) {
    const { state } = view();
    const { $from, $to, from, to, empty } = state.selection;
    const fromText = view().hasFocus() || !shown;
    shown = true;
    dom.hidden = false;
    // What is selected is looked for.
    const text = !empty && $from.sameParent($to) ? state.doc.textBetween(from, to, undefined, NOT_TEXT) : '';
    if (replacing) showReplace(true);
    if (fromText && text && !text.includes(NOT_TEXT) && currentOf(state) < 0) {
      find.value = on.regex ? escapeRegex(text) : text;
      select(undefined);
    } else if (fromText) select(currentOf(state) < 0 ? matches()[0] : undefined);
    const field = replacing && find.value ? replacement : find;
    field.focus();
    field.select();
    refresh();
  }
  function close() {
    shown = false;
    dom.hidden = true;
    if (view().isDestroyed) return;
    view().dom.style.paddingTop = '';
    view().dispatch(view().state.tr.setMeta(scopeKey, null));
    view().focus();
  }

  function refresh() {
    if (!shown) return;
    const { state } = view();
    const found = search(state), at = currentOf(state), any = !!found?.length;
    count.textContent = !find.value || !found ? (found ? '' : S.badRegex) : !any ? S.noMatches : `${at < 0 ? '?' : at + 1}/${found.length}`;
    dom.classList.toggle('nothing', !!find.value && !any);
    find.setAttribute('aria-invalid', String(!found));
    for (const b of [previous, next]) b.disabled = !any;
    for (const b of [one, all]) b.disabled = locked() || !any;
    inSelection.disabled = state.selection.empty && !scopeOf(state);
    inSelection.setAttribute('aria-pressed', String(!!scopeOf(state)));
    for (const { button, label, action } of actions) button.title = withShortcut(label, action);
  }

  const plugin = new Plugin<Range | null>({
    key: scopeKey,
    state: {
      init: () => null,
      apply: (tr, scope) => {
        const set = tr.getMeta(scopeKey) as Range | null | undefined;
        if (set !== undefined) return set;
        return scope && tr.docChanged ? { from: tr.mapping.map(scope.from, -1), to: tr.mapping.map(scope.to, 1) } : scope;
      },
    },
    props: {
      decorations: state => {
        if (!shown) return null;
        const scope = scopeOf(state), at = currentOf(state);
        return DecorationSet.create(state.doc, [
          ...(scope ? [Decoration.inline(scope.from, scope.to, { class: 'findscope' })] : []),
          ...matches(state).flatMap((m, i) => (m.to > m.from ? [Decoration.inline(m.from, m.to, { class: i === at ? 'match current' : 'match' })] : [])),
        ]);
      },
    },
  });

  return { dom, plugin, isOpen: () => shown, open, close, refresh };
}
