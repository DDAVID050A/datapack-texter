import { baseKeymap, chainCommands, splitBlockKeepMarks, toggleMark } from 'prosemirror-commands';
import { closeHistory, history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Fragment, Mark, Node as PMNode, Schema, Slice, type MarkSpec, type StyleParseRule } from 'prosemirror-model';
import { EditorState, NodeSelection, Plugin, Selection, type Command, type Transaction } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { COLORS, FLAGS, fromLines, fromRuns, type Flag, type Run, type Style } from '../src/text/component.ts';
import { contentLabel, KINDS, readContent, type Kind } from '../src/text/contents.ts';
import { closeContentDialog, openContentDialog } from './contentDialog.ts';
import { el } from './dom.ts';
import { layOut, type Layout } from '../src/text/format.ts';
import { NO_SHADOW, readShadow, writeShadow } from '../src/text/shadow.ts';
import type { FromTextWebview, ToTextWebview } from '../src/text/protocol.ts';
import type { TextStrings } from '../src/text/strings.ts';

declare function acquireVsCodeApi(): { postMessage(message: FromTextWebview): void };

const vscode = acquireVsCodeApi();
const S = (window as unknown as { STRINGS: TextStrings }).STRINGS;
const DRAFT_DELAY = 100;

// ---------- document model ----------

const TAGS: Record<Flag, string[]> = {
  bold: ['strong', 'b'], italic: ['em', 'i'], underlined: ['u'], strikethrough: ['s', 'del'], obfuscated: ['span[data-obfuscated]'],
};
/** Inline CSS that means the same thing, for pasted text. */
const PASTED: Partial<Record<Flag, StyleParseRule>> = {
  bold: { style: 'font-weight', getAttrs: v => (/^(bold(er)?|[6-9]00)$/.test(v) ? null : false) },
  italic: { style: 'font-style=italic' },
  underlined: { style: 'text-decoration=underline' },
  strikethrough: { style: 'text-decoration=line-through' },
};
const marks: Record<string, MarkSpec> = {};
for (const flag of FLAGS) {
  marks[flag] = {
    parseDOM: [...TAGS[flag].map(tag => ({ tag })), ...(PASTED[flag] ? [PASTED[flag]] : [])],
    toDOM: () => (flag === 'obfuscated' ? ['span', { 'data-obfuscated': '', class: 'obfuscated' }, 0] : [TAGS[flag][0], 0]),
  };
}
// Only our own colors are pasted; other programs mark plain text as black.
marks.color = {
  attrs: { value: {} },
  parseDOM: [{ tag: 'span[data-color]', getAttrs: el => ({ value: (el as HTMLElement).dataset.color }) }],
  toDOM: mark => {
    const dom = document.createElement('span');
    dom.dataset.color = mark.attrs.value;
    dom.style.color = cssColor(mark.attrs.value);
    return { dom, contentDOM: dom };
  },
};
marks.shadow = {
  attrs: { value: {} },
  parseDOM: [{ tag: 'span[data-shadow]', getAttrs: el => ({ value: (el as HTMLElement).dataset.shadow }) }],
  toDOM: mark => {
    const dom = document.createElement('span');
    dom.dataset.shadow = mark.attrs.value;
    const rgba = readShadow(mark.attrs.value);
    if (rgba) dom.style.textShadow = rgba.alpha ? `.12em .12em 0 ${rgba.color}${rgba.alpha.toString(16).padStart(2, '0')}` : 'none';
    return { dom, contentDOM: dom };
  },
};
// Events, fonts and the like: carried along unchanged.
marks.rest = {
  attrs: { json: {} },
  inclusive: false,
  parseDOM: [{ tag: 'span[data-rest]', getAttrs: el => ({ json: (el as HTMLElement).dataset.rest }) }],
  toDOM: mark => ['span', { 'data-rest': mark.attrs.json, class: 'rest', title: S.other.replace('{0}', members(mark.attrs.json)) }, 0],
};

const schema = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'inline*', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
    text: { group: 'inline' },
    atom: {
      group: 'inline', inline: true, atom: true, attrs: { source: {} },
      parseDOM: [{ tag: 'span[data-atom]', getAttrs: el => ({ source: (el as HTMLElement).dataset.atom }) }],
      toDOM: node => ['span', { 'data-atom': node.attrs.source, class: 'atom', title: node.attrs.source + '\n' + S.editHint }, contentLabel(node.attrs.source)],
    },
  },
  marks,
});

const cssColor = (value: string) => COLORS[value] ?? value;

function members(json: string): string {
  return Object.entries(JSON.parse(json) as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join('\n');
}

function toMarks(style: Style): Mark[] {
  let set: readonly Mark[] = Mark.none;
  for (const flag of FLAGS) if (style[flag]) set = schema.mark(flag).addToSet(set);
  if (style.color) set = schema.mark('color', { value: style.color }).addToSet(set);
  if (style.shadow !== undefined) set = schema.mark('shadow', { value: style.shadow }).addToSet(set);
  if (Object.keys(style.rest ?? {}).length) set = schema.mark('rest', { json: JSON.stringify(style.rest) }).addToSet(set);
  return [...set];
}

function toStyle(set: readonly Mark[]): Style {
  const style: Style = {};
  for (const mark of set) {
    if (mark.type.name === 'color') style.color = mark.attrs.value;
    else if (mark.type.name === 'shadow') style.shadow = mark.attrs.value;
    else if (mark.type.name === 'rest') style.rest = JSON.parse(mark.attrs.json);
    else style[mark.type.name as Flag] = true;
  }
  return style;
}

function toDoc(runs: Run[]): PMNode {
  const lines: PMNode[][] = [[]];
  for (const run of runs) {
    const set = toMarks(run.style);
    if (run.atom !== undefined) {
      lines[lines.length - 1].push(schema.node('atom', { source: run.atom }, undefined, set));
      continue;
    }
    run.text!.split('\n').forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1].push(schema.text(part, set));
    });
  }
  return schema.node('doc', null, lines.map(l => schema.node('paragraph', null, l)));
}

function lineRuns(doc: PMNode): Run[][] {
  const lines: Run[][] = [];
  doc.forEach(paragraph => {
    const runs: Run[] = [];
    paragraph.forEach(node => {
      const style = toStyle(node.marks);
      runs.push(node.isText ? { text: node.text!, style } : { atom: node.attrs.source, style });
    });
    lines.push(runs);
  });
  return lines;
}

/** The page as one text component, or as a list with one per line. */
function write(doc: PMNode): string {
  const lines = lineRuns(doc);
  if (asLines) return fromLines(lines);
  // A line break is invisible, so give it the style that splits the output least.
  return fromRuns(lines.reduce<Run[]>((all, line, i) =>
    (i ? [...all, { text: '\n', style: all[all.length - 1]?.style ?? {} }, ...line] : line), []));
}

// ---------- commands ----------

/** Sets or removes a mark that has a value. */
const setValue = (name: 'color' | 'shadow', value: string | null): Command => (state, dispatch) => {
  const { empty, ranges, $cursor } = state.selection as typeof state.selection & { $cursor?: unknown };
  if (!dispatch) return true;
  const tr = state.tr;
  const type = schema.marks[name];
  if (empty && $cursor) {
    tr.removeStoredMark(type);
    if (value) tr.addStoredMark(type.create({ value }));
  } else {
    for (const { $from, $to } of ranges) {
      tr.removeMark($from.pos, $to.pos, type);
      if (value) tr.addMark($from.pos, $to.pos, type.create({ value }));
    }
  }
  dispatch(tr);
  return true;
};

const setColor = (value: string | null) => setValue('color', value);

const clearFormatting: Command = (state, dispatch) => {
  if (!dispatch) return true;
  const tr = state.tr;
  for (const name of [...FLAGS, 'color', 'shadow']) {
    const type = schema.marks[name];
    if (state.selection.empty) tr.removeStoredMark(type);
    else for (const { $from, $to } of state.selection.ranges) tr.removeMark($from.pos, $to.pos, type);
  }
  dispatch(tr);
  return true;
};

function insertContent(kind: Kind) {
  if (lost) return;
  openContentDialog(S, {
    kind,
    keybinds,
    onClose: () => view.focus(),
    onDone: source => {
      const { state } = view;
      const { $from, $to } = state.selection;
      // Takes on the formatting at the cursor, or of the text being replaced.
      const around = state.storedMarks ?? (state.selection.empty ? $from.marks() : $from.marksAcross($to) ?? Mark.none);
      const set = around.filter(m => m.type.name !== 'rest');
      const atom = schema.node('atom', { source }, undefined, set);
      view.dispatch(state.tr.replaceSelectionWith(atom, false).setStoredMarks(set).scrollIntoView());
    },
  });
}

/** Opens the form for the chip at a position. */
function editContent(pos: number): boolean {
  const node = view.state.doc.nodeAt(pos);
  if (lost || node?.type.name !== 'atom') return false;
  const content = readContent(node.attrs.source);
  if (!content) return false;
  view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
  openContentDialog(S, {
    kind: content.kind,
    keybinds,
    existing: { source: node.attrs.source, values: content.values },
    onClose: () => view.focus(),
    onRemove: () => view.dispatch(view.state.tr.deleteSelection()),
    onDone: source => view.dispatch(view.state.tr.setNodeAttribute(pos, 'source', source)),
  });
  return true;
}

const editSelected: Command = (state, dispatch) => {
  if (!(state.selection instanceof NodeSelection)) return false;
  return !dispatch || editContent(state.selection.from);
};

const toggle = (flag: Flag) => toggleMark(schema.marks[flag]);

function only<T>(values: Set<T>): T | undefined {
  return values.size === 1 ? [...values][0] : undefined;
}

function activeMarks(state: EditorState): { has(flag: Flag): boolean; color: string | null | undefined; shadow: string | null | undefined } {
  const { empty, $from, ranges } = state.selection;
  if (empty) {
    const set = state.storedMarks ?? $from.marks();
    return {
      has: flag => !!schema.marks[flag].isInSet(set),
      color: schema.marks.color.isInSet(set)?.attrs.value ?? null,
      shadow: schema.marks.shadow.isInSet(set)?.attrs.value ?? null,
    };
  }
  const colors = new Set<string | null>();
  const shadows = new Set<string | null>();
  let all = new Set<string>(FLAGS);
  for (const r of ranges) {
    state.doc.nodesBetween(r.$from.pos, r.$to.pos, node => {
      if (!node.isInline) return;
      colors.add(schema.marks.color.isInSet(node.marks)?.attrs.value ?? null);
      shadows.add(schema.marks.shadow.isInSet(node.marks)?.attrs.value ?? null);
      all = new Set([...all].filter(f => schema.marks[f].isInSet(node.marks)));
    });
  }
  return { has: flag => all.has(flag), color: only(colors), shadow: only(shadows) };
}

// ---------- page ----------

let view: EditorView;
let revision = 0;
/** Layout of the output box: as in the file, but not indented as a whole. */
let shown: Layout = { inline: true };
let lost = true;
/** Each line of the page is an element of a list. */
let asLines = false;
let keybinds: string[] = [];
let timer: number | undefined;
/** The content that is in the file, as the page would write it. */
let saved = '';
/** The last draft the extension was told about; null when there is none. */
let told: string | null = null;
let refreshToolbar: (() => void)[] = [];

function save(): boolean {
  // A number still being typed counts.
  if (document.activeElement === shadowOpacity) applyShadow();
  clearTimeout(timer);
  timer = undefined;
  if (!lost) vscode.postMessage({ type: 'save', revision, source: told = draft() });
  return true;
}

function run(command: Command) {
  if (!lost) command(view.state, view.dispatch, view);
  view.focus();
}
/** Buttons must not take the selection away from the page. */
const keepFocus = (e: Event) => e.preventDefault();

function button(label: string, shortcut: string, command: Command, content: Node | string, className = '', pressed?: () => boolean) {
  const title = shortcut ? `${label} (${shortcut})` : label;
  const b = el('button', { type: 'button', title, 'aria-label': label, className: 'tool ' + className, onmousedown: keepFocus, onclick: () => run(command) }, content);
  refreshToolbar.push(() => {
    if (pressed) b.setAttribute('aria-pressed', String(pressed()));
    else b.disabled = lost || !command(view.state);
  });
  return b;
}

function flagButton(flag: Flag, shortcut: string, letter: string) {
  return button(S[flag], shortcut, toggle(flag), letter, flag, () => activeMarks(view.state).has(flag));
}

function colorButton(name: string | null) {
  const label = name ? S.colors[name] : S.noColor;
  const b = el('button', {
    type: 'button', title: label, 'aria-label': label, className: 'swatch' + (name ? '' : ' none'), onmousedown: keepFocus, onclick: () => run(setColor(name)),
  });
  if (name) b.style.backgroundColor = COLORS[name];
  refreshToolbar.push(() => b.setAttribute('aria-pressed', String(activeMarks(view.state).color === name)));
  return b;
}

const title = el('h1');
const detail = el('button', { type: 'button', className: 'detail', title: S.showSource, onclick: () => vscode.postMessage({ type: 'showSource' }) });
const dot = el('span', { className: 'dot', role: 'img', title: S.unsaved, 'aria-label': S.unsaved, hidden: true });
const banner = el('div', { className: 'banner', role: 'status', hidden: true });
const page = el('div', { className: 'page' });
const linesHint = el('span', { className: 'hint', hidden: true }, S.linesHint);
const output = el('output', { tabIndex: 0, 'aria-label': S.output });
const custom = el('input', {
  type: 'color', title: S.customColor, 'aria-label': S.customColor, value: '#ffffff',
  onchange: () => run(setColor(custom.value)),
});
refreshToolbar.push(() => {
  const color = activeMarks(view.state).color;
  if (color && /^#[\da-f]{6}$/i.test(cssColor(color))) custom.value = cssColor(color);
  custom.classList.toggle('active', !!color && !(color in COLORS));
});

function shadowButton(label: string, className: string, value: string | null) {
  const b = el('button', { type: 'button', title: label, 'aria-label': label, className: 'swatch ' + className, onmousedown: keepFocus, onclick: () => run(setValue('shadow', value)) });
  refreshToolbar.push(() => {
    const shadow = activeMarks(view.state).shadow;
    b.setAttribute('aria-pressed', String(value === null ? shadow === null : typeof shadow === 'string' && readShadow(shadow)?.alpha === 0));
  });
  return b;
}
const shadowColor = el('input', { type: 'color', title: S.shadowColor, 'aria-label': S.shadowColor, value: '#3f3f3f', onchange: () => applyShadow() });
const shadowOpacity = el('input', { type: 'number', className: 'opacity', min: '1', max: '100', value: '100', title: S.shadowOpacity, 'aria-label': S.shadowOpacity, onchange: () => applyShadow() });
function applyShadow() {
  const percent = Math.min(100, Math.max(1, Math.round(Number(shadowOpacity.value)) || 100));
  shadowOpacity.value = String(percent);
  run(setValue('shadow', writeShadow({ color: shadowColor.value, alpha: Math.round(percent * 2.55) })));
}
refreshToolbar.push(() => {
  const shadow = activeMarks(view.state).shadow;
  const rgba = typeof shadow === 'string' ? readShadow(shadow) : undefined;
  const on = !!rgba && rgba.alpha > 0;
  if (on) {
    shadowColor.value = rgba.color;
    shadowOpacity.value = String(Math.max(1, Math.round(rgba.alpha / 2.55)));
  }
  shadowColor.classList.toggle('active', on);
  for (const input of [shadowColor, shadowOpacity]) input.disabled = lost;
});

const saveButton = el('button', { type: 'button', className: 'tool save', title: `${S.save} (Ctrl+S)`, onmousedown: keepFocus, onclick: () => run(save) }, S.save);
refreshToolbar.push(() => {
  const dirty = !lost && content() !== saved;
  saveButton.disabled = !dirty;
  dot.hidden = !dirty;
});

const toolbar = el('div', { className: 'toolbar', role: 'toolbar', 'aria-label': S.formatting },
  el('div', { className: 'group' }, saveButton),
  el('div', { className: 'group' },
    button(S.undo, 'Ctrl+Z', undo, '↶'),
    button(S.redo, 'Ctrl+Y', redo, '↷')),
  el('div', { className: 'group' },
    flagButton('bold', 'Ctrl+B', 'B'),
    flagButton('italic', 'Ctrl+I', 'I'),
    flagButton('underlined', 'Ctrl+U', 'U'),
    flagButton('strikethrough', 'Ctrl+Shift+X', 'S'),
    flagButton('obfuscated', 'Ctrl+Shift+O', 'abc'),
    button(S.clear, 'Ctrl+\\', clearFormatting, 'Tx', 'clear', () => false)),
  el('div', { className: 'group colors', role: 'group', 'aria-label': S.color },
    colorButton(null), ...Object.keys(COLORS).map(colorButton), custom),
  el('div', { className: 'group colors', role: 'group', 'aria-label': S.shadow },
    el('span', { className: 'grouplabel' }, S.shadow),
    shadowButton(S.defaultShadow, 'default', null), shadowButton(S.noShadow, 'none', NO_SHADOW),
    shadowColor, shadowOpacity, el('span', {}, '%')),
  el('div', { className: 'group insert', role: 'group', 'aria-label': S.insert },
    el('span', { className: 'grouplabel' }, S.insert),
    ...(Object.keys(KINDS) as Kind[]).map(kind => {
      const b = el('button', { type: 'button', className: 'tool', onmousedown: keepFocus, onclick: () => insertContent(kind) }, kind);
      refreshToolbar.push(() => { b.disabled = lost; });
      return b;
    })));

document.getElementById('app')!.append(
  el('header', {}, title, dot, detail), toolbar, banner, page,
  el('footer', {}, el('div', { className: 'label' }, S.output, linesHint), output));

function content(): string {
  return write(view.state.doc);
}

function draft(): string | null {
  const now = content();
  return now === saved ? null : now;
}

function newState(doc: PMNode): EditorState {
  return EditorState.create({
    doc,
    plugins: [
      history(),
      keymap({
        'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo, 'Mod-s': save,
        'Mod-b': toggle('bold'), 'Mod-i': toggle('italic'), 'Mod-u': toggle('underlined'),
        'Mod-Shift-x': toggle('strikethrough'), 'Mod-Shift-o': toggle('obfuscated'), 'Mod-\\': clearFormatting,
        'Enter': chainCommands(editSelected, splitBlockKeepMarks), 'Shift-Enter': splitBlockKeepMarks,
      }),
      keymap(baseKeymap),
      new Plugin({
        props: {
          attributes: { 'aria-label': S.page, role: 'textbox', 'aria-multiline': 'true', spellcheck: 'false' },
          editable: () => !lost,
          handleDoubleClickOn: (_view, _pos, node, nodePos) => node.type.name === 'atom' && editContent(nodePos),
          // Keeps leading spaces and turns each pasted line into one line here.
          clipboardTextParser: (text, $context) => new Slice(Fragment.from(
            text.split(/\r\n?|\n/).map(l => schema.node('paragraph', null, l ? [schema.text(l, $context.marks())] : []))), 1, 1),
          clipboardTextSerializer: slice => slice.content.textBetween(0, slice.content.size, '\n', n => n.textContent),
        },
      }),
    ],
  });
}

view = new EditorView(page, { state: newState(toDoc([])), dispatchTransaction: dispatch });

function dispatch(tr: Transaction) {
  view.updateState(view.state.apply(tr));
  if (tr.docChanged) {
    output.textContent = layOut(content(), shown);
    clearTimeout(timer);
    timer = window.setTimeout(flush, DRAFT_DELAY);
    // The first change is reported at once, so closing right after it still asks.
    if (told === null) flush();
  }
  refresh();
}

function refresh() {
  for (const f of refreshToolbar) f();
}

/** Tells the extension what is on the page, so it can ask before that is lost. Nothing is written to the file. */
function flush() {
  if (timer === undefined) return;
  clearTimeout(timer);
  timer = undefined;
  if (!lost) vscode.postMessage({ type: 'draft', revision, source: told = draft() });
}

function setBanner(text: string) {
  banner.textContent = text;
  banner.hidden = !text;
}

function show(message: ToTextWebview) {
  if (message.type === 'moved') {
    detail.textContent = message.detail;
    return;
  }
  if (message.type === 'conflict') {
    setBanner(S.conflict);
    return;
  }
  if (message.type === 'saved') {
    saved = message.source;
    setBanner('');
    told = draft();
    refresh();
    return;
  }
  clearTimeout(timer);
  timer = undefined;
  // Its position may no longer be right.
  closeContentDialog();
  if (message.type === 'lost') {
    lost = true;
  } else {
    const { state } = message;
    revision = state.revision;
    lost = false;
    title.textContent = state.title;
    detail.textContent = state.detail;
    const { layout } = state;
    shown = layout.inline ? layout : { ...layout, base: '', eol: '\n' };
    asLines = state.lines;
    keybinds = state.keybinds;
    linesHint.hidden = !asLines;
    saved = write(toDoc(state.runs));
    told = null;
    output.textContent = state.source;
    const at = view.state.selection.from;
    view.updateState(newState(toDoc(state.draft ?? state.runs)));
    if (state.draft) {
      told = content();
      output.textContent = layOut(told, shown);
    }
    setBanner(state.conflict ? S.conflict : '');
    if (state.opened) {
      view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
      view.focus();
    } else {
      // Same place as before, as near as the new text allows.
      const $pos = view.state.doc.resolve(Math.min(at, view.state.doc.content.size));
      view.dispatch(view.state.tr.setSelection(Selection.near($pos)));
    }
  }
  if (lost) setBanner(S.lost);
  document.body.classList.toggle('lost', lost);
  view.setProps({});
  refresh();
}

window.addEventListener('message', (e: MessageEvent<ToTextWebview>) => show(e.data));
// The window may only become focused after the page has loaded.
window.addEventListener('focus', () => { if (document.activeElement === document.body) view.focus(); });
window.addEventListener('blur', () => {
  flush();
  // Typing after coming back is a separate undo step.
  if (!lost) view.dispatch(closeHistory(view.state.tr));
});
// VS Code also acts on keys the page did not stop, e.g. Ctrl+B toggles its sidebar.
document.addEventListener('keydown', e => {
  if (e.defaultPrevented && (e.ctrlKey || e.metaKey)) e.stopPropagation();
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    e.stopPropagation();
    save();
  }
});

refresh();
vscode.postMessage({ type: 'ready' });
