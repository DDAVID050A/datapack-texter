import { el } from './dom.ts';

/** A scrolling list under an input: typing narrows it, clicking or the arrow keys pick from it. */
export function choices(input: HTMLInputElement, options: string[]): HTMLElement {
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
