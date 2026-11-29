import { KINDS, writeContent, type Field, type Kind, type Values } from '../src/text/contents.ts';
import { el } from './dom.ts';
import type { TextStrings } from '../src/text/strings.ts';

export interface DialogRequest {
  kind: Kind;
  /** Offered for the Keybind content. */
  keybinds: string[];
  /** Present when changing an existing component. */
  existing?: { source: string; values: Values };
  onDone(source: string): void;
  onRemove?(): void;
  onClose(): void;
}

let current: HTMLDialogElement | undefined;

export function closeContentDialog() {
  current?.close();
}

export function openContentDialog(S: TextStrings, request: DialogRequest) {
  closeContentDialog();
  const { kind, existing } = request;
  const inputs = new Map<string, HTMLInputElement | HTMLTextAreaElement>();
  const hint = (f: Field) =>
    f.type === 'list' ? S.listHint : f.type === 'component' ? S.componentHint : '';
  const control = (f: Field, value: string | boolean | undefined) => {
    if (f.type === 'bool') return el('input', { type: 'checkbox', checked: value ?? f.default!, title: hint(f) });
    const common = { title: hint(f), required: !!f.required, spellcheck: false, placeholder: f.placeholder ?? '', value: value ?? '' };
    if (f.type === 'list') return el('textarea', { ...common, rows: 3 });
    return el('input', { ...common, type: 'text' });
  };
  const rows = KINDS[kind].map(field => {
    const input = control(field, existing?.values[field.name]);
    inputs.set(field.name, input);
    input.addEventListener('input', () => { for (const i of inputs.values()) i.setCustomValidity(''); });
    const label = S.fields[field.label];
    return field.type === 'bool'
      ? el('label', { className: 'check' }, input, label)
      : el('label', {}, el('span', {}, label, ...(field.required ? [el('b', { title: S.required }, ' *')] : [])), input);
  });

  const form = el('form', { method: 'dialog' },
    el('h2', {}, kind),
    ...rows,
    ...(kind === 'Keybind' ? [choices(inputs.get('keybind') as HTMLInputElement, request.keybinds)] : []),
    el('div', { className: 'buttons' },
      ...(request.onRemove ? [el('button', { type: 'button', className: 'secondary remove', onclick: () => { request.onRemove!(); dialog.close(); } }, S.remove)] : []),
      el('button', { type: 'button', className: 'secondary', onclick: () => dialog.close() }, S.cancel),
      el('button', { type: 'submit', className: 'primary' }, existing ? S.apply : S.insert)));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const plain = inputs.get('plain') as HTMLInputElement | undefined;
    if (plain?.checked && (inputs.get('interpret') as HTMLInputElement).checked) {
      plain.setCustomValidity(S.plainConflict);
      plain.reportValidity();
      return;
    }
    const values: Values = {};
    for (const [name, input] of inputs) values[name] = input.type === 'checkbox' ? (input as HTMLInputElement).checked : input.value;
    // Typed spaces around an identifier are never meant.
    for (const f of KINDS[kind]) if (f.required) values[f.name] = String(values[f.name]).trim();
    const empty = KINDS[kind].find(f => f.required && values[f.name] === '');
    if (empty) {
      const input = inputs.get(empty.name)!;
      input.setCustomValidity(S.required);
      input.reportValidity();
      return;
    }
    request.onDone(writeContent(kind, values, existing?.source));
    dialog.close();
  });

  const dialog = el('dialog', { 'aria-label': kind }, form);
  current = dialog;
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (current === dialog) current = undefined;
    request.onClose();
  });
  // Enter that finishes a Hangul syllable must not submit.
  dialog.addEventListener('keydown', e => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); });
  document.body.append(dialog);
  dialog.showModal();
}

/** A scrolling list under an input: typing narrows it, clicking or the arrow keys pick from it. */
function choices(input: HTMLInputElement, options: string[]): HTMLElement {
  const list = el('div', { className: 'choices', role: 'listbox', id: 'choices', tabIndex: -1, 'aria-label': input.ariaLabel ?? '' });
  const items = options.map((value, i) => el('div', {
    className: 'choice', role: 'option', id: 'choice' + i,
    // Keeps the focus in the input.
    onmousedown: (e: Event) => e.preventDefault(),
    onclick: () => pick(value),
  }, value));
  list.append(...items);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'choices');
  input.setAttribute('aria-expanded', 'true');
  input.autocomplete = 'off';

  const mark = () => {
    items.forEach((item, i) => item.setAttribute('aria-selected', String(options[i] === input.value)));
    const at = options.indexOf(input.value);
    if (at >= 0) {
      input.setAttribute('aria-activedescendant', 'choice' + at);
      items[at].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };
  const pick = (value: string) => {
    input.value = value;
    input.setCustomValidity('');
    mark();
  };
  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    items.forEach((item, i) => { item.hidden = !options[i].toLowerCase().includes(query); });
    mark();
  });
  input.addEventListener('keydown', e => {
    if (e.isComposing || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const shown = options.filter((_, i) => !items[i].hidden);
    if (!shown.length) return;
    const at = shown.indexOf(input.value);
    const next = at < 0 ? (e.key === 'ArrowDown' ? 0 : shown.length - 1) : at + (e.key === 'ArrowDown' ? 1 : -1);
    if (shown[next] !== undefined) pick(shown[next]);
  });
  requestAnimationFrame(mark);
  return list;
}
