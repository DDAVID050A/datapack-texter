import { baseKeymap, splitBlockKeepMarks } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { EditorState, Plugin, type Command } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { COLORS, FLAGS, toRuns, type Flag } from '../src/text/component.ts';
import { parseValue } from '../src/text/snbt.ts';
import { followCaret } from './caret.ts';
import { activeMarks, clearFormatting, cssColor, formattingKeys, pasteProps, setValue, toDoc, toggle, writeText } from './document.ts';
import { el } from './dom.ts';
import { S } from './strings.ts';

/** A small text component editor for use inside a dialog. */
export interface MiniEditor {
  dom: HTMLElement;
  /** The component's source; empty when nothing is written. */
  value(): string;
  isEmpty(): boolean;
  focus(): void;
  destroy(): void;
}

const LETTERS: Record<Flag, string> = { bold: 'B', italic: 'I', underlined: 'U', strikethrough: 'S', obfuscated: 'abc' };

export function miniEditor(source: string, label: string, onChange: () => void): MiniEditor {
  const refreshers: (() => void)[] = [];
  const keepFocus = (e: Event) => e.preventDefault();
  const run = (command: Command) => {
    command(view.state, view.dispatch, view);
    view.focus();
  };
  const pressable = (props: Record<string, unknown>, content: string[], command: Command, pressed: () => boolean) => {
    const b = el('button', { type: 'button', onmousedown: keepFocus, onclick: () => run(command), ...props }, ...content);
    refreshers.push(() => b.setAttribute('aria-pressed', String(pressed())));
    return b;
  };
  const swatch = (name: string | null) => {
    const title = name ? S.colors[name] : S.noColor;
    const b = pressable({ className: 'swatch' + (name ? '' : ' none'), title, 'aria-label': title }, [], setValue('color', name), () => activeMarks(view.state).color === name);
    if (name) b.style.backgroundColor = COLORS[name];
    return b;
  };
  const custom = el('input', { type: 'color', title: S.customColor, 'aria-label': S.customColor, value: '#ffffff', onchange: () => run(setValue('color', custom.value)) });
  refreshers.push(() => {
    const color = activeMarks(view.state).color;
    if (color && /^#[\da-f]{6}$/i.test(cssColor(color))) custom.value = cssColor(color);
  });

  const bar = el('div', { className: 'minibar', role: 'toolbar', 'aria-label': S.formatting },
    ...FLAGS.map(flag => pressable({ className: 'tool ' + flag, title: S[flag], 'aria-label': S[flag] }, [LETTERS[flag]], toggle(flag), () => activeMarks(view.state).has(flag))),
    swatch(null), ...Object.keys(COLORS).map(swatch), custom);
  const page = el('div', { className: 'page mini' });

  let doc;
  try {
    doc = toDoc(source ? toRuns(parseValue(source).value) : []);
  } catch {
    doc = toDoc([]);
  }
  const view = new EditorView(page, {
    state: EditorState.create({
      doc,
      plugins: [
        history(),
        keymap({ 'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo, ...formattingKeys, 'Mod-\\': clearFormatting, 'Enter': splitBlockKeepMarks, 'Shift-Enter': splitBlockKeepMarks }),
        keymap(baseKeymap),
        new Plugin({ props: { attributes: { 'aria-label': label, role: 'textbox', 'aria-multiline': 'true', spellcheck: 'false' }, ...pasteProps } }),
      ],
    }),
    dispatchTransaction: tr => {
      view.updateState(view.state.apply(tr));
      if (tr.docChanged) onChange();
      for (const r of refreshers) r();
    },
  });
  refreshers.push(followCaret(() => view, page));
  for (const r of refreshers) r();

  const isEmpty = () => view.state.doc.childCount === 1 && view.state.doc.firstChild!.childCount === 0;
  return {
    dom: el('div', { className: 'minieditor' }, bar, page),
    value: () => (isEmpty() ? '' : writeText(view.state.doc)),
    isEmpty,
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
