import { fieldsOf, writeContent, type Field, type Kind, type Values } from '../src/text/contents.ts';
import { choices } from './choices.ts';
import { openDialog, reject } from './dialog.ts';
import { el } from './dom.ts';
import { spritePicker } from './spritePicker.ts';
import { knows } from './sprites.ts';
import { S } from './strings.ts';
import { currentVersion } from './version.ts';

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
  const form = fieldsOf(kind, currentVersion());
  const inputs = new Map<string, HTMLInputElement | HTMLTextAreaElement>();
  const hint = (f: Field) =>
    f.type === 'list' ? S.listHint : f.type === 'component' ? S.componentHint : '';
  const control = (f: Field, value: string | boolean | undefined) => {
    if (f.type === 'bool') return el('input', { type: 'checkbox', checked: value ?? f.default!, title: hint(f) });
    const common = { title: hint(f), required: !!f.required, spellcheck: false, placeholder: f.placeholder ?? '', value: value ?? '' };
    if (f.type === 'list') return el('textarea', { ...common, rows: 3 });
    return el('input', { ...common, type: 'text' });
  };
  const rows = form.map(field => {
    const input = control(field, existing?.values[field.name]);
    inputs.set(field.name, input);
    input.addEventListener('input', () => { for (const i of inputs.values()) i.setCustomValidity(''); });
    const label = S.fields[field.label];
    return field.type === 'bool'
      ? el('label', { className: 'check' }, input, label)
      : el('label', {}, el('span', {}, label, ...(field.required ? [el('b', { title: S.required }, ' *')] : [])), input);
  });

  const sprites = kind === 'Atlas' ? spriteModes(inputs, rows, !!existing) : undefined;
  openDialog({
    title: kind,
    body: [...(sprites ? sprites.body : rows), ...(kind === 'Keybind' ? [choices(inputs.get('keybind') as HTMLInputElement, request.keybinds)] : [])],
    submitLabel: existing ? S.apply : S.insert,
    onRemove: request.onRemove,
    onClose: () => {
      sprites?.destroy();
      request.onClose();
    },
    onSubmit: () => {
      const plain = inputs.get('plain') as HTMLInputElement | undefined;
      if (plain?.checked && (inputs.get('interpret') as HTMLInputElement).checked) {
        reject(plain, S.plainConflict);
        return false;
      }
      const values: Values = {};
      for (const [name, input] of inputs) values[name] = input.type === 'checkbox' ? (input as HTMLInputElement).checked : input.value;
      // Typed spaces around an identifier are never meant.
      for (const f of form) if (f.required) values[f.name] = String(values[f.name]).trim();
      const empty = form.find(f => f.required && values[f.name] === '');
      if (empty && sprites?.choosing()) {
        sprites.missing();
        return false;
      }
      if (empty) {
        reject(inputs.get(empty.name)!, S.required);
        return false;
      }
      request.onDone(writeContent(kind, values, existing?.source, currentVersion()));
      return true;
    },
  });
  sprites?.focus();
}

/** The Atlas form: a list to choose from, or fields to write in. Both fill the same inputs. */
function spriteModes(inputs: Map<string, HTMLInputElement | HTMLTextAreaElement>, rows: HTMLElement[], editing: boolean) {
  const sprite = inputs.get('sprite')!, atlas = inputs.get('atlas')!;
  const [spriteRow, atlasRow, ...others] = rows;
  const problem = el('p', { className: 'problem', role: 'alert', hidden: true }, S.chooseSprite);
  let choosing = true;
  let touched = false;
  const picker = spritePicker({ sprite: sprite.value, atlas: atlas.value }, (picked, done) => {
    sprite.value = picked.sprite;
    atlas.value = picked.atlas;
    touched = true;
    problem.hidden = true;
    if (done) sprite.form!.requestSubmit();
  }, () => {
    // A sprite of a resource pack is not in the list, so it has to be written.
    if (editing && !touched && knows({ sprite: sprite.value, atlas: atlas.value }) === false) show(false);
  });
  const fields = el('div', { className: 'fields' }, spriteRow, atlasRow);
  const mode = (label: string, list: boolean) => el('button', { type: 'button', className: 'mode', onclick: () => { touched = true; show(list); } }, label);
  const fromList = mode(S.chooseFromList, true), written = mode(S.writeSprite, false);
  function show(list: boolean) {
    choosing = list;
    picker.dom.hidden = !list;
    fields.hidden = list;
    problem.hidden = true;
    // Fields that cannot be seen must not be checked by the browser.
    sprite.required = !list;
    fromList.setAttribute('aria-pressed', String(list));
    written.setAttribute('aria-pressed', String(!list));
    if (picker.dom.isConnected) (list ? picker : sprite).focus();
  }
  show(true);
  return {
    body: [el('div', { className: 'modes', role: 'group' }, fromList, written), picker.dom, fields, problem, ...others],
    focus: () => (choosing ? picker : sprite).focus(),
    choosing: () => choosing,
    missing: () => { problem.hidden = false; },
    destroy: () => picker.destroy(),
  };
}
