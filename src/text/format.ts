import { parseValue, type Value } from './snbt.ts';

/** How a component is laid out where it is written. */
export type Layout =
  | { inline: true }
  /** One member per line; `base` is the indentation of the line it starts on. */
  | { inline: false; indent: string; base: string; eol: string };

/** Lays out a component written on one line. */
export function layOut(source: string, layout: Layout): string {
  return layout.inline ? source : spread(parseValue(source).value, layout.base, layout);
}

function spread(value: Value, base: string, layout: Extract<Layout, { inline: false }>): string {
  const inner = base + layout.indent;
  const block = (open: string, close: string, parts: string[]) =>
    parts.length ? open + layout.eol + parts.map(p => inner + p).join(',' + layout.eol) + layout.eol + base + close : open + close;
  switch (value.t) {
    case 'string': return JSON.stringify(value.v);
    case 'raw': return value.raw;
    case 'list': return block('[', ']', value.items.map(i => spread(i, inner, layout)));
    case 'object': return block('{', '}', value.entries.map(([k, v]) => JSON.stringify(k) + ': ' + spread(v, inner, layout)));
  }
}
