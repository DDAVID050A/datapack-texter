import type { Field, Kind, Values } from './contents.ts';

/** What to ask Spyglass for, and what it answers. */

/** The command around what is being written. */
export interface Around { before: string; after: string }

/** `input` tells apart the inputs of one page. */
export interface Question extends Around { input: number; text: string; cursor: number }

export interface Completion {
  label: string;
  /** What to look for while typing; mostly the label. */
  filter: string;
  /** The part of the text that is replaced. */
  start: number;
  end: number;
  text: string;
  /** Where the cursor goes, counted from the start of the new text. */
  cursor: number;
}

export interface Completions { items: Completion[]; installed: boolean }

/** A command in which a field of a form means the same; undefined when there is none. */
export function commandFor(kind: Kind, field: Field, values: Values): Around | undefined {
  const value = (name: string, otherwise: string) => String(values[name] ?? '').trim() || otherwise;
  const own = String(values[field.name] ?? '');
  const command = (before: string): Around => ({ before: before + ' ', after: '' });
  const member = (before: string): Around | undefined => (/["\\]/.test(own) ? undefined : { before: `tellraw @a {${before}:"`, after: '"}' });
  switch (field.name) {
    case 'score.name': return command('scoreboard players set');
    case 'score.objective': return command('scoreboard players set @s');
    case 'selector': return command('kill');
    case 'entity': return command('data get entity');
    case 'block': return command('data get block');
    case 'storage': return command('data get storage');
    case 'nbt':
      if (kind === 'Entity') return command('data get entity ' + value('entity', '@s'));
      if (kind === 'Block') return command('data get block ' + value('block', '~ ~ ~'));
      return command('data get storage ' + value('storage', 'minecraft:a'));
    case 'translate': return member('"translate"');
    case 'sprite': return member(`"object":"atlas","atlas":${JSON.stringify(value('atlas', 'minecraft:blocks'))},"sprite"`);
    case 'atlas': return member('"object":"atlas","sprite":"a","atlas"');
  }
  // Plain words need no completing.
  return field.type === 'component' && /^\s*[{["]/.test(own) ? command('tellraw @a') : undefined;
}

/** The text of a snippet, and where its first stop is. */
export function plainSnippet(snippet: string): { text: string; cursor: number } {
  let text = '';
  let cursor: number | undefined;
  for (let i = 0; i < snippet.length;) {
    const rest = snippet.slice(i);
    const stop = /^\$(\d+)|^\$\{(\d+)(?::([^}]*)|\|([^,|]*)[^}]*\|)?\}/.exec(rest);
    if (rest[0] === '\\' && rest.length > 1) {
      text += rest[1];
      i += 2;
    } else if (stop) {
      const n = Number(stop[1] ?? stop[2]);
      if (n === 1 || (n === 0 && cursor === undefined)) cursor = text.length;
      text += stop[3] ?? stop[4] ?? '';
      i += stop[0].length;
    } else {
      text += rest[0];
      i++;
    }
  }
  return { text, cursor: cursor ?? text.length };
}

/** Those that fit what is written before the cursor, the ones that start with it first. */
export function fitting(items: Completion[], text: string, cursor: number): Completion[] {
  const rank = (item: Completion) => {
    const typed = text.slice(item.start, Math.max(item.start, cursor)).toLowerCase();
    const at = item.filter.toLowerCase().indexOf(typed);
    return at < 0 ? 2 : at > 0 ? 1 : 0;
  };
  return items.map(item => ({ item, rank: rank(item) }))
    // What would change nothing is no help.
    .filter(({ item, rank }) => rank < 2 && text.slice(item.start, item.end) !== item.text)
    .sort((a, b) => a.rank - b.rank).map(x => x.item);
}
