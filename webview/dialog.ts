import { el } from './dom.ts';
import { S } from './strings.ts';

export interface DialogOptions {
  title: string;
  body: Node[];
  submitLabel: string;
  /** Returns false to keep the dialog open. */
  onSubmit(): boolean;
  onRemove?(): void;
  onClose(): void;
}

let current: HTMLDialogElement | undefined;

export function closeDialog() {
  current?.close();
}

/** Submits the open dialog, if there is one. */
export function submitDialog(): boolean {
  if (!current) return false;
  current.querySelector('form')!.requestSubmit();
  return true;
}

export function openDialog(options: DialogOptions): HTMLDialogElement {
  closeDialog();
  const form = el('form', { method: 'dialog' },
    el('h2', {}, options.title),
    ...options.body,
    el('div', { className: 'buttons' },
      ...(options.onRemove ? [el('button', { type: 'button', className: 'secondary remove', onclick: () => { options.onRemove!(); dialog.close(); } }, S.remove)] : []),
      el('button', { type: 'button', className: 'secondary', onclick: () => dialog.close() }, S.cancel),
      el('button', { type: 'submit', className: 'primary' }, options.submitLabel)));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (options.onSubmit()) dialog.close();
  });
  const dialog = el('dialog', { 'aria-label': options.title }, form);
  current = dialog;
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (current === dialog) current = undefined;
    options.onClose();
  });
  // Enter that finishes a Hangul syllable must not submit.
  dialog.addEventListener('keydown', e => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export function reject(input: HTMLInputElement | HTMLTextAreaElement, message: string) {
  input.setCustomValidity(message);
  input.reportValidity();
}
