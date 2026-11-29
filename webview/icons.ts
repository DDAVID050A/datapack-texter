/** Icons are drawn in the text color, so they fit every theme. */

const NS = 'http://www.w3.org/2000/svg';

function svg(viewBox: string, ...paths: Record<string, string>[]): SVGSVGElement {
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('viewBox', viewBox);
  root.setAttribute('aria-hidden', 'true');
  for (const attributes of paths) {
    const path = document.createElementNS(NS, 'path');
    for (const [name, value] of Object.entries(attributes)) path.setAttribute(name, value);
    root.append(path);
  }
  return root;
}

const line = { fill: 'none', stroke: 'currentColor' };

export const clipboardIcon = () => svg('160 160 704 704',
  // The board, open at the top for the clip.
  { ...line, 'stroke-width': '47', d: 'M372 260H300a26 26 0 0 0-26 26V804a26 26 0 0 0 26 26H724a26 26 0 0 0 26-26V286a26 26 0 0 0-26-26H652' },
  // The clip with its hole.
  { fill: 'currentColor', 'fill-rule': 'evenodd', d: 'M409 217H465a47 47 0 0 1 94 0H616a14 14 0 0 1 14 14V296a14 14 0 0 1-14 14H409a14 14 0 0 1-14-14V231a14 14 0 0 1 14-14ZM512 197a20 20 0 1 0 0 40a20 20 0 1 0 0-40Z' },
  // The writing.
  { ...line, 'stroke-width': '24', 'stroke-linecap': 'round', d: 'M446 416H662M362 490H662M362 565H662M362 641H662M362 716H540' });

export const checkIcon = () => svg('160 160 704 704',
  { ...line, 'stroke-width': '70', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: 'M270 530L440 700L760 340' });
