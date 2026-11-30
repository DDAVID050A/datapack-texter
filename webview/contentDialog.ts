import { KINDS, writeContent, type Field, type Kind, type Values } from '../src/text/contents.ts';
import { choices } from './choices.ts';
import { openDialog, reject } from './dialog.ts';
import { el } from './dom.ts';
import { S } from './strings.ts';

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

export function openContentDialog(request: DialogRequest) {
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

  openDialog({
    title: kind,
    body: [...rows, ...(kind === 'Keybind' ? [choices(inputs.get('keybind') as HTMLInputElement, request.keybinds)] : [])],
    submitLabel: existing ? S.apply : S.insert,
    onRemove: request.onRemove,
    onClose: request.onClose,
    onSubmit: () => {
      const plain = inputs.get('plain') as HTMLInputElement | undefined;
      if (plain?.checked && (inputs.get('interpret') as HTMLInputElement).checked) {
        reject(plain, S.plainConflict);
        return false;
      }
      const values: Values = {};
      for (const [name, input] of inputs) values[name] = input.type === 'checkbox' ? (input as HTMLInputElement).checked : input.value;
      // Typed spaces around an identifier are never meant.
      for (const f of KINDS[kind]) if (f.required) values[f.name] = String(values[f.name]).trim();
      const empty = KINDS[kind].find(f => f.required && values[f.name] === '');
      if (empty) {
        reject(inputs.get(empty.name)!, S.required);
        return false;
      }
      request.onDone(writeContent(kind, values, existing?.source));
      return true;
    },
  });
}
