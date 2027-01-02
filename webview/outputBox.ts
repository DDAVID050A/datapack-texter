import { el } from './dom.ts';
import { checkIcon, copyIcon } from './icons.ts';
import { resizer } from './resizer.ts';

export interface OutputTexts { copy: string; copied: string; resize: string }
export interface OutputBox {
  dom: HTMLElement;
  /** `about`: what is beside its name, such as the file; `name`: what it is, when not JSON; `end`: what is at the right. */
  set(text: string | (() => string), about?: string | Node[], name?: string, end?: Node[]): void;
}

/** The name of an output, which is all there is of it until it is clicked. `box` has all of the output. */
export function foldButton(box: HTMLElement, name: string, opened?: () => void): HTMLButtonElement {
  const b = el('button', { type: 'button', className: 'outfold', 'aria-expanded': 'false', onclick: () => {
    const open = !box.classList.toggle('folded');
    b.setAttribute('aria-expanded', String(open));
    if (open) opened?.();
  } }, name);
  box.classList.add('folded');
  return b;
}

const KEY = 'output.lines';
/** How far it grows with its text while no height is chosen. */
export const AUTO_LINES = 12;
/** Milliseconds between two drawings, as while something is dragged. */
const PAUSE = 150;

/** What an editor writes, below it: one line with its name and the button that copies it, until the name is clicked. A height that was chosen is kept for all editors. */
export function outputBox(textsOf: () => OutputTexts, copy: (text: string) => void = (text) => void navigator.clipboard.writeText(text)): OutputBox {
  const pre = el('pre', { className: 'output', tabIndex: 0 }), beside = el('span', { className: 'about' }), right = el('span', { className: 'end' });
  // The last, so that nothing else moves when it comes and goes.
  const status = el('span', { className: 'copied', role: 'status' });
  let get = () => '', last = -PAUSE, later: ReturnType<typeof setTimeout> | undefined, back: ReturnType<typeof setTimeout> | undefined, lines: number | undefined;
  try { lines = Number(localStorage.getItem(KEY)) || undefined; } catch { /* As high as its text then. */ }

  const button = el('button', { type: 'button', className: 'copy', onclick: () => {
    copy(get());
    button.replaceChildren(checkIcon());
    status.textContent = textsOf().copied;
    clearTimeout(back);
    back = setTimeout(() => { button.replaceChildren(copyIcon()); status.textContent = ''; }, 1500);
  } }, copyIcon());
  const sizer = resizer(pre, '', (chosen) => {
    lines = chosen;
    try { if (chosen === undefined) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(chosen)); } catch { /* Only for this page then. */ }
  });
  const dom = el('footer', { className: 'outbox' }), name = foldButton(dom, 'JSON', () => { draw(); fit(); });
  dom.append(sizer.dom, el('div', { className: 'outhead' }, name, button, beside, status, right), pre);

  function draw() {
    clearTimeout(later);
    later = undefined;
    // A large one takes longer than all else: not while nobody sees it.
    if (dom.classList.contains('folded')) return;
    last = performance.now();
    const text = get();
    if (pre.textContent !== text) pre.textContent = text;
  }
  const fit = () => { const line = parseFloat(getComputedStyle(pre).lineHeight); if (line) sizer.set(Math.max(3, Math.floor(innerHeight * 0.6 / line)), AUTO_LINES, lines); };
  addEventListener('resize', fit);

  return {
    dom,
    set(text, about, called = 'JSON', end) {
      // The texts are there only once the page was told its language.
      const t = textsOf();
      for (const [x, title] of [[button, t.copy], [sizer.dom, t.resize]] as const) if (x.title !== title) { x.title = title; x.setAttribute('aria-label', title); }
      if (name.textContent !== called) { name.textContent = called; pre.setAttribute('aria-label', called); }
      get = typeof text === 'string' ? () => text : text;
      if (about !== undefined) beside.replaceChildren(...(typeof about === 'string' ? [about] : about));
      if (end) right.replaceChildren(...end);
      if (later) return;
      const wait = last + PAUSE - performance.now();
      if (wait <= 0) draw(); else later = setTimeout(draw, wait);
    },
  };
}
