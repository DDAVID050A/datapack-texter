import type { Node as PMNode } from 'prosemirror-model';
import type { NodeView } from 'prosemirror-view';
import { contentLabel, readContent } from '../src/text/contents.ts';
import { cssColor } from './document.ts';
import { el } from './dom.ts';
import { askImage, askList, DEFAULT_ATLAS, full, imageOf, key, knows, onSprites, spriteList } from './sprites.ts';
import { S } from './strings.ts';

/** The capsule that stands for a component on the page. A sprite is shown as its picture. */
export function chip(node: PMNode): NodeView {
  const dom = el('span', { className: 'atom' });
  let source: string;
  let color: string | undefined;
  let shown = '';
  let stop: (() => void) | undefined;

  function draw() {
    const content = readContent(source);
    const sprite = content?.kind === 'Atlas' ? { sprite: full(String(content.values.sprite)), atlas: full(String(content.values.atlas) || DEFAULT_ATLAS) } : undefined;
    let uri: string | undefined;
    let animated = false;
    let bad = false;
    if (sprite) {
      stop ??= onSprites(draw);
      askList(false);
      bad = knows(sprite) === false;
      const image = imageOf(key(sprite));
      if (image) ({ uri, animated } = image);
      else if (!bad && spriteList()?.images) askImage(key(sprite));
    } else {
      stop?.();
      stop = undefined;
    }
    // Other chips change far more often than this one.
    const now = JSON.stringify([source, uri, bad, color]);
    if (now === shown) return;
    shown = now;
    const label = contentLabel(source);
    dom.dataset.atom = source;
    dom.title = `${bad ? S.badSprite + '\n' : ''}${source}\n${S.editHint}`;
    dom.classList.toggle('bad', bad);
    // A picture shows no color, so a sprite has it behind; text there must stay readable on it.
    const behind = sprite && !bad ? color : undefined;
    dom.style.backgroundColor = behind ?? '';
    dom.style.color = behind ? readableOn(behind) : '';
    dom.replaceChildren(uri ? el('img', { src: uri, alt: label, draggable: false, className: animated ? 'animated' : '' }) : label);
  }
  function set(to: PMNode) {
    source = to.attrs.source;
    const value = to.marks.find(m => m.type.name === 'color')?.attrs.value as string | undefined;
    color = value && cssColor(value);
    draw();
  }
  set(node);

  return {
    dom,
    update: to => {
      if (to.type !== node.type) return false;
      set(to);
      return true;
    },
    ignoreMutation: () => true,
    destroy: () => stop?.(),
  };
}

function readableOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  return r * .299 + g * .587 + b * .114 > 140 ? '#000' : '#fff';
}

export const nodeViews = { atom: chip };
