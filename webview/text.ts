import { baseKeymap, chainCommands, splitBlockKeepMarks } from 'prosemirror-commands';
import { closeHistory, history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Mark, Node as PMNode } from 'prosemirror-model';
import { EditorState, NodeSelection, Plugin, Selection, type Command, type Transaction } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { COLORS, fromLines, type Flag } from '../src/text/component.ts';
import { KINDS, readContent, type Kind } from '../src/text/contents.ts';
import type { EventKind } from '../src/text/events.ts';
import { layOut, type Layout } from '../src/text/format.ts';
import { AUTO_OUTPUT_LINES, MAX_OUTPUT_LINES, type FromTextWebview, type OutputLines, type ToTextWebview } from '../src/text/protocol.ts';
import { NO_SHADOW, readShadow, writeShadow } from '../src/text/shadow.ts';
import { followCaret } from './caret.ts';
import { openContentDialog } from './contentDialog.ts';
import { closeDialog, submitDialog } from './dialog.ts';
import { activeMarks, clearFormatting, cssColor, formattingKeys, lineRuns, pasteProps, schema, setValue, toDoc, toggle, writeText } from './document.ts';
import { el } from './dom.ts';
import { eventRanges, setEvent, sharedEvent } from './eventCommands.ts';
import { checkIcon, clipboardIcon } from './icons.ts';
import { openEventDialog } from './eventDialog.ts';
import { resizer } from './resizer.ts';
import { S } from './strings.ts';
import { openValueDialog } from './valueDialog.ts';

declare function acquireVsCodeApi(): { postMessage(message: FromTextWebview): void };

const vscode = acquireVsCodeApi();
const DRAFT_DELAY = 100;

/** The page as one text component, or as a list with one per line. */
function write(doc: PMNode): string {
  return asLines ? fromLines(lineRuns(doc)) : writeText(doc);
}

// ---------- commands ----------

const setColor = (value: string | null) => setValue('color', value);

function insertContent(kind: Kind) {
  if (lost) return;
  openContentDialog({
    kind,
    keybinds,
    onClose: () => view.focus(),
    onDone: source => {
      const { state } = view;
      const { $from, $to } = state.selection;
      // Takes on the formatting at the cursor, or of the text being replaced.
      const around = state.storedMarks ?? (state.selection.empty ? $from.marks() : $from.marksAcross($to) ?? Mark.none);
      const set = around.filter(m => !['rest', 'click', 'hover', 'insertion'].includes(m.type.name));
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
  openContentDialog({
    kind: content.kind,
    keybinds,
    existing: { source: node.attrs.source, values: content.values },
    onClose: () => view.focus(),
    onRemove: () => view.dispatch(view.state.tr.deleteSelection()),
    onDone: source => view.dispatch(view.state.tr.setNodeAttribute(pos, 'source', source)),
  });
  return true;
}

function editEvent(kind: EventKind) {
  const ranges = eventRanges(view.state, kind);
  if (lost || !ranges.length) return;
  const { any, value } = sharedEvent(view.state, kind, ranges);
  openEventDialog({
    kind,
    source: value ?? undefined,
    json: !shown.inline,
    onClose: () => view.focus(),
    onRemove: any ? () => view.dispatch(setEvent(view.state, kind, ranges, null)) : undefined,
    onDone: source => view.dispatch(setEvent(view.state, kind, ranges, source)),
  });
}

function editValue(name: 'font' | 'insertion') {
  const ranges = eventRanges(view.state, name);
  if (lost || (name === 'insertion' && !ranges.length)) return;
  const typing = activeMarks(view.state).font;
  const { any, value } = ranges.length ? sharedEvent(view.state, name, ranges) : { any: !!typing, value: typing };
  // Without a selection, a font is for what is typed next.
  const apply = (to: string | null) => {
    if (ranges.length) view.dispatch(setEvent(view.state, name, ranges, to));
    else run(setValue('font', to));
  };
  openValueDialog({ name, value: value ?? undefined, onClose: () => view.focus(), onRemove: any ? () => apply(null) : undefined, onDone: apply });
}

const editSelected: Command = (state, dispatch) => {
  if (!(state.selection instanceof NodeSelection)) return false;
  return !dispatch || editContent(state.selection.from);
};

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
const copyButton = el('button', { type: 'button', className: 'copy', title: S.copy, 'aria-label': S.copy, onclick: () => vscode.postMessage({ type: 'copy', text: output.textContent ?? '' }) }, clipboardIcon());
const copyStatus = el('span', { className: 'copied', role: 'status' });
let copyTimer: number | undefined;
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

function eventButton(kind: EventKind, label: string) {
  const b = el('button', { type: 'button', className: 'tool', onmousedown: keepFocus, onclick: () => editEvent(kind) }, label);
  refreshToolbar.push(() => {
    const ranges = lost ? [] : eventRanges(view.state, kind);
    b.disabled = !ranges.length;
    b.title = ranges.length ? label : S.selectFirst;
    b.setAttribute('aria-pressed', String(ranges.length > 0 && sharedEvent(view.state, kind, ranges).any));
  });
  return b;
}

function valueButton(name: 'font' | 'insertion', label: string) {
  const b = el('button', { type: 'button', className: 'tool', onmousedown: keepFocus, onclick: () => editValue(name) }, label);
  refreshToolbar.push(() => {
    const ranges = lost ? [] : eventRanges(view.state, name);
    b.disabled = lost || (name === 'insertion' && !ranges.length);
    b.title = b.disabled ? S.selectFirst : label;
    b.setAttribute('aria-pressed', String(ranges.length ? sharedEvent(view.state, name, ranges).any : name === 'font' && !!activeMarks(view.state).font));
  });
  return b;
}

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
  el('div', { className: 'group insert', role: 'group', 'aria-label': S.events },
    el('span', { className: 'grouplabel' }, S.events),
    eventButton('click', S.clickEvent), eventButton('hover', S.hoverEvent)),
  el('div', { className: 'group insert', role: 'group', 'aria-label': S.otherGroup },
    el('span', { className: 'grouplabel' }, S.otherGroup),
    valueButton('font', S.font), valueButton('insertion', S.insertion)),
  el('div', { className: 'group insert', role: 'group', 'aria-label': S.insert },
    el('span', { className: 'grouplabel' }, S.insert),
    ...(Object.keys(KINDS) as Kind[]).map(kind => {
      const b = el('button', { type: 'button', className: 'tool', onmousedown: keepFocus, onclick: () => insertContent(kind) }, kind);
      refreshToolbar.push(() => { b.disabled = lost; });
      return b;
    })));

let outputLines: OutputLines = {};
const outputKind = () => (shown.inline ? 'inline' : 'json');
const outputResizer = resizer(output, S.resize, lines => {
  outputLines = { ...outputLines, [outputKind()]: lines };
  vscode.postMessage({ type: 'outputLines', outputLines });
});
function sizeOutput(lines = outputLines) {
  outputLines = lines;
  outputResizer.set(MAX_OUTPUT_LINES, AUTO_OUTPUT_LINES[outputKind()], lines[outputKind()]);
}

document.getElementById('app')!.append(
  el('header', {}, title, dot, detail), toolbar, banner, page,
  outputResizer.dom,
  el('footer', {}, el('div', { className: 'label' }, S.output, linesHint, copyStatus, copyButton), output));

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
        ...formattingKeys, 'Mod-\\': clearFormatting,
        'Enter': chainCommands(editSelected, splitBlockKeepMarks), 'Shift-Enter': splitBlockKeepMarks,
      }),
      keymap(baseKeymap),
      new Plugin({
        props: {
          attributes: { 'aria-label': S.page, role: 'textbox', 'aria-multiline': 'true', spellcheck: 'false' },
          editable: () => !lost,
          handleDoubleClickOn: (_view, _pos, node, nodePos) => node.type.name === 'atom' && editContent(nodePos),
          ...pasteProps,
        },
      }),
    ],
  });
}

view = new EditorView(page, { state: newState(toDoc([])), dispatchTransaction: dispatch });

const updateCaret = followCaret(() => view, page);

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
  updateCaret();
}

/** Tells the extension what is on the page, so it can ask before that is lost. Nothing is written to the file. */
function flush() {
  if (timer === undefined) return;
  clearTimeout(timer);
  timer = undefined;
  if (!lost) vscode.postMessage({ type: 'draft', revision, source: told = draft() });
}

function setLayout(layout: Layout) {
  shown = layout.inline ? layout : { ...layout, base: '', eol: '\n' };
  sizeOutput();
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
  if (message.type === 'layout') {
    setLayout(message.layout);
    // What is in the file stays as it is until it is saved again.
    if (content() !== saved) output.textContent = layOut(content(), shown);
    return;
  }
  if (message.type === 'outputLines') {
    sizeOutput(message.outputLines);
    return;
  }
  if (message.type === 'copied') {
    copyButton.replaceChildren(checkIcon());
    copyStatus.textContent = S.copied;
    clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyButton.replaceChildren(clipboardIcon());
      copyStatus.textContent = '';
    }, 1500);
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
  closeDialog();
  if (message.type === 'lost') {
    lost = true;
  } else {
    const { state } = message;
    revision = state.revision;
    lost = false;
    title.textContent = state.title;
    detail.textContent = state.detail;
    outputLines = state.outputLines;
    setLayout(state.layout);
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
    // In a dialog, Ctrl+S confirms it; what it changes is then saved by the next one.
    if (!submitDialog()) save();
  }
});

refresh();
vscode.postMessage({ type: 'ready' });
